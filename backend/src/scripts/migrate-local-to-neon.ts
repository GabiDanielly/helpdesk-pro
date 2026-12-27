
import 'dotenv/config'
import { Pool } from 'pg'

const local = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
})

const neon = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

const tables = [
  'users',
  'tickets',
  'messages',
  'ticket_history',
  'ticket_cancellation_requests',
] as const

function quoteIdentifier(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

async function getColumns(table: string) {
  const result = await neon.query(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = $1`,
    [table]
  )

  return new Set(result.rows.map((row) => row.column_name))
}

async function insertRows(
  table: string,
  rows: any[],
  targetColumns: Set<string>
) {
  if (rows.length === 0) return

  const columns = Object.keys(rows[0]).filter(
    (column) => targetColumns.has(column) && column !== 'demo_id'
  )

  for (const row of rows) {
    const values = columns.map((column) => row[column])
    const placeholders = columns.map((_, index) => `$${index + 1}`)

    const sql = `
      INSERT INTO public.${quoteIdentifier(table)}
      (${columns.map(quoteIdentifier).join(', ')})
      VALUES (${placeholders.join(', ')})
    `

    await neon.query(sql, values)
  }

  console.log(`${table}: ${rows.length} registros transferidos.`)
}

async function migrate() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não encontrada.')
  }

  if (
    !process.env.DB_HOST ||
    !process.env.DB_NAME ||
    !process.env.DB_USER ||
    !process.env.DB_PASSWORD
  ) {
    throw new Error('Configuração do PostgreSQL local incompleta.')
  }

  await local.query('SELECT 1')
  await neon.query('SELECT 1')

  console.log('Conexões com os dois bancos estabelecidas.')

  const roles = await Promise.all([
    local.query('SELECT id, name FROM public.roles'),
    neon.query('SELECT id, name FROM public.roles'),
  ])

  const categories = await Promise.all([
    local.query('SELECT id, name FROM public.categories'),
    neon.query('SELECT id, name FROM public.categories'),
  ])

  const roleMap = new Map(
    roles[1].rows.map((target) => {
      const source = roles[0].rows.find(
        (item) => item.name === target.name
      )
      if (!source) return ['', '']
      return [source.id, target.id]
    })
  )

  const categoryMap = new Map(
    categories[1].rows.map((target) => {
      const source = categories[0].rows.find(
        (item) => item.name === target.name
      )
      if (!source) return ['', '']
      return [source.id, target.id]
    })
  )

  for (const role of roles[0].rows) {
    if (!roleMap.has(role.id)) {
      throw new Error(`Função não encontrada no Neon: ${role.name}`)
    }
  }

  for (const category of categories[0].rows) {
    if (!categoryMap.has(category.id)) {
      throw new Error(`Categoria não encontrada no Neon: ${category.name}`)
    }
  }

  const sourceData: Record<string, any[]> = {}

  for (const table of tables) {
    const result = await local.query(`SELECT * FROM public.${quoteIdentifier(table)}`)
    sourceData[table] = result.rows
  }

  console.log('Registros encontrados no PostgreSQL local:')
  for (const table of tables) {
    console.log(`${table}: ${sourceData[table].length}`)
  }

  await neon.query('BEGIN')

  try {
    // Impede duplicação de IDs.
    for (const table of tables) {
      const ids = sourceData[table].map((row) => row.id)

      if (ids.length === 0) continue

      const existing = await neon.query(
        `SELECT id FROM public.${quoteIdentifier(table)}
         WHERE id = ANY($1::uuid[])`,
        [ids]
      )

      if (existing.rows.length > 0) {
        throw new Error(
          `Existem IDs de ${table} que já estão no Neon. Nenhum dado foi transferido.`
        )
      }
    }

    // Impede conflito com e-mails de usuários reais.
    const emails = sourceData.users.map((user) => user.email)

    const existingEmails = await neon.query(
      `SELECT email FROM public.users
       WHERE email = ANY($1::text[])
         AND demo_id IS NULL`,
      [emails]
    )

    if (existingEmails.rows.length > 0) {
      throw new Error(
        'Já existem e-mails reais no Neon. Nenhum dado foi transferido.'
      )
    }

    // Prepara novos números somente quando houver colisão.
    const existingNumbers = await neon.query(
      'SELECT ticket_number FROM public.tickets'
    )

    const usedNumbers = new Set(
      existingNumbers.rows.map((row) => row.ticket_number)
    )

    let nextNumber = 13

    for (const ticket of sourceData.tickets) {
      if (usedNumbers.has(ticket.ticket_number)) {
        let newNumber = ''

        do {
          newNumber = `HD-${String(nextNumber).padStart(4, '0')}`
          nextNumber++
        } while (usedNumbers.has(newNumber))

        console.log(
          `${ticket.ticket_number} será transferido como ${newNumber}`
        )

        ticket.ticket_number = newNumber
      }

      usedNumbers.add(ticket.ticket_number)
    }

    // Ajusta IDs de funções e categorias para os IDs do Neon.
    for (const user of sourceData.users) {
      user.role_id = roleMap.get(user.role_id)
    }

    for (const ticket of sourceData.tickets) {
      ticket.category_id = categoryMap.get(ticket.category_id)
    }

    // Transfere na ordem correta para respeitar as chaves estrangeiras.
    for (const table of tables) {
      const columns = await getColumns(table)
      await insertRows(table, sourceData[table], columns)
    }

    // Atualiza a sequência para continuar a numeração sem colisões.
    const allNumbers = await neon.query(
      'SELECT ticket_number FROM public.tickets'
    )

    const normalNumbers = allNumbers.rows
      .map((row) => row.ticket_number.match(/^HD-(\d{4})$/))
      .filter(Boolean)
      .map((match) => Number(match![1]))

    const highestNumber = Math.max(1, ...normalNumbers)

    await neon.query(
      "SELECT setval('public.ticket_number_seq', $1, true)",
      [highestNumber]
    )

    await neon.query('COMMIT')

    console.log('')
    console.log('MIGRAÇÃO CONCLUÍDA COM SUCESSO.')

    for (const table of tables) {
      const result = await neon.query(
        `SELECT COUNT(*)::int AS total FROM public.${quoteIdentifier(table)}`
      )
      console.log(`Neon - ${table}: ${result.rows[0].total}`)
    }
  } catch (error) {
    await neon.query('ROLLBACK')
    throw error
  }
}

migrate()
  .catch((error) => {
    console.error('MIGRAÇÃO INTERROMPIDA:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await local.end()
    await neon.end()
  })
