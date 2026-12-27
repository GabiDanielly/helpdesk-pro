
import express from 'express'
import cors from 'cors'
import { pool } from './config/database'
import ticketsRoutes from './routes/tickets'
import usersRoutes from './routes/users'
import authRoutes from './routes/auth'
import cronRoutes from './routes/cron'
import helmet from 'helmet'
import type { Request, Response, NextFunction } from 'express'

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET ausente ou muito curta. Verifique as variáveis de ambiente.')
}

const app = express()
app.set('trust proxy', 1)

app.use(helmet())

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

app.use(cors({
  origin: frontendUrl,
}))

app.use(express.json({ limit: '10kb' }))

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'HelpDesk Pro API funcionando!',
  })
})

app.get('/api/health/db', async (req, res) => {
  try {
    await pool.query('SELECT NOW()')

    res.status(200).json({
      status: 'success',
      message: 'Conexão com PostgreSQL estabelecida!',
    })
  } catch (error) {
    console.error('Erro ao conectar ao banco:', error)

    res.status(500).json({
      status: 'error',
      message: 'Não foi possível conectar ao PostgreSQL.',
    })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/tickets', ticketsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/cron', cronRoutes)

// ROTA NÃO ENCONTRADA
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Rota não encontrada.',
  })
})

// TRATAMENTO GLOBAL DE ERROS
app.use((
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(error)
  }

  const err = error as {
    status?: number
    statusCode?: number
  }

  const statusCode = err.statusCode || err.status || 500

  if (statusCode >= 500) {
    console.error('Erro interno do servidor:', error)
  }

  if (statusCode === 413) {
    return res.status(413).json({
      status: 'error',
      message: 'O conteúdo enviado excede o tamanho permitido.',
    })
  }

  if (statusCode === 400) {
    return res.status(400).json({
      status: 'error',
      message: 'Requisição inválida.',
    })
  }

  return res.status(500).json({
    status: 'error',
    message: 'Erro interno do servidor.',
  })
})

// Inicialização local.
// Na Vercel, a aplicação será exportada como função.
export default app

if (process.env.VERCEL !== '1') {
  const PORT = process.env.PORT || 3000

  const server = app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`)
  })

  let isShuttingDown = false

  async function shutdown(signal: string) {
    if (isShuttingDown) return

    isShuttingDown = true

    console.log(`\n${signal} recebido. Encerrando servidor...`)

    server.close(async (error) => {
      if (error) {
        console.error('Erro ao encerrar o servidor:', error)
        process.exitCode = 1
      }

      try {
        await pool.end()
        console.log('Conexões com PostgreSQL encerradas.')
        console.log('Servidor finalizado com segurança.')
      } catch (dbError) {
        console.error('Erro ao encerrar conexões com PostgreSQL:', dbError)
        process.exitCode = 1
      }
    })
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })
}
