import { pool } from './src/config/database'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

const rl = readline.createInterface({ input, output })

async function main() {
  try {
    const password = await rl.question('Digite a nova senha do PostgreSQL: ')

    if (password.length < 12) {
      throw new Error('Use uma senha com pelo menos 12 caracteres.')
    }

    const result = await pool.query(
      'SELECT quote_literal($1) AS password',
      [password]
    )

    await pool.query(
      `ALTER ROLE postgres WITH PASSWORD ${result.rows[0].password}`
    )

    console.log('Senha do PostgreSQL redefinida com sucesso.')
  } catch (error) {
    console.error('Não foi possível redefinir a senha:', error)
    process.exitCode = 1
  } finally {
    rl.close()
    await pool.end()
  }
}

main()
