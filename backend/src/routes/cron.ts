
import { Router } from 'express'
import { timingSafeEqual } from 'crypto'
import { cleanupDemoEnvironments } from '../scripts/cleanupDemoEnvironments'
import { pool } from '../config/database'

const router = Router()

router.get('/cleanup-demos', async (req, res) => {
  try {
    const cronSecret = process.env.CRON_SECRET

    if (!cronSecret || cronSecret.length < 32) {
      return res.status(500).json({
        status: 'error',
        message: 'Configuração da tarefa agendada inválida.',
      })
    }

    const authorization = req.headers.authorization
    const expected = Buffer.from(`Bearer ${cronSecret}`)
    const received = Buffer.from(authorization || '')

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return res.status(401).json({
        status: 'error',
        message: 'Não autorizado.',
      })
    }

    const deletedCount = await cleanupDemoEnvironments()

    const rateLimitCleanup = await pool.query(`
      DELETE FROM rate_limit_counters
      WHERE reset_at <= NOW()
    `)

    const deletedRateLimitCount = rateLimitCleanup.rowCount || 0

    return res.status(200).json({
      status: 'success',
      message: 'Limpeza de demonstrações e contadores concluída.',
      deletedCount,
      deletedRateLimitCount,
    })
  } catch (error) {
    console.error('Erro na limpeza agendada:', error)

    return res.status(500).json({
      status: 'error',
      message: 'Falha ao executar a limpeza agendada.',
    })
  }
})

export default router
