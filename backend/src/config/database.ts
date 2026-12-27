
import 'dotenv/config'
import { Pool } from 'pg'

const databaseUrl = process.env.DATABASE_URL

function createPool() {
  const poolConfig = {
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  }

  // Conexão com Neon
  if (databaseUrl) {
    return new Pool({
      connectionString: databaseUrl,
      ...poolConfig,
    })
  }

  // Conexão com PostgreSQL local
  const requiredEnv = [
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
  ]

  for (const key of requiredEnv) {
    if (!process.env[key]) {
      throw new Error(`Variável de ambiente ausente: ${key}`)
    }
  }

  const dbPort = Number(process.env.DB_PORT)

  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('DB_PORT possui um valor inválido.')
  }

  return new Pool({
    host: process.env.DB_HOST,
    port: dbPort,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ...poolConfig,
  })
}

export const pool = createPool()

pool.on('error', (error) => {
  console.error('Erro inesperado no PostgreSQL:', error)
})

