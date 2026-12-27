
import 'dotenv/config'
import { randomBytes } from 'crypto'
import bcrypt from 'bcrypt'
import { pool } from '../config/database'

async function createDemoUsers() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const roles = await client.query(`
      SELECT id, name
      FROM roles
      WHERE name IN ('ADMIN', 'SUPPORT', 'REQUESTER')
    `)

    const roleIds = new Map(
      roles.rows.map((role) => [role.name, role.id])
    )

    const demoUsers = [
      {
        name: 'Ana Demonstração',
        email: 'demo.solicitante@helpdeskpro.com',
        role: 'REQUESTER',
      },
      {
        name: 'Carlos Demonstração',
        email: 'demo.suporte@helpdeskpro.com',
        role: 'SUPPORT',
      },
      {
        name: 'Marina Demonstração',
        email: 'demo.admin@helpdeskpro.com',
        role: 'ADMIN',
      },
    ]

    for (const user of demoUsers) {
      const roleId = roleIds.get(user.role)

      if (!roleId) {
        throw new Error(`Papel não encontrado: ${user.role}`)
      }

      const password = randomBytes(32).toString('base64url')
      const passwordHash = await bcrypt.hash(password, 12)

      const result = await client.query(`
        INSERT INTO users (
          name,
          email,
          password_hash,
          role_id,
          is_active
        )
        VALUES ($1, $2, $3, $4, TRUE)
        ON CONFLICT (email) DO NOTHING
      `, [
        user.name,
        user.email,
        passwordHash,
        roleId,
      ])

      if (result.rowCount !== 1) {
        throw new Error(
          `O e-mail ${user.email} já existe. Nenhuma conta foi sobrescrita.`
        )
      }

      console.log(`Conta criada: ${user.email} (${user.role})`)
    }

    await client.query('COMMIT')

    console.log('\nContas de demonstração criadas com sucesso.')
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Erro ao criar contas de demonstração:', error)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

createDemoUsers()
