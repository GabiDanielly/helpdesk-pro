
import type { Request, RequestHandler } from 'express'
import { createHmac } from 'crypto'
import { pool } from '../config/database'

type DatabaseRateLimitOptions = {
  limiterKey: string
  windowMs: number
  limit: number
  keyGenerator: (req: Request) => string
  skip?: (req: Request) => boolean
  message: string
}

export function databaseRateLimit(
  options: DatabaseRateLimitOptions
): RequestHandler {
  return async (req, res, next) => {
    try {
      if (options.skip?.(req)) {
        return next()
      }

      const secret = process.env.JWT_SECRET

      if (!secret || secret.length < 32) {
        throw new Error('JWT_SECRET inválida para o rate limit.')
      }

      const rawKey = options.keyGenerator(req)

      const clientKey = createHmac('sha256', secret)
        .update(rawKey)
        .digest('hex')

      const result = await pool.query(
        `
        INSERT INTO rate_limit_counters (
          limiter_key,
          client_key,
          hits,
          reset_at,
          updated_at
        )
        VALUES (
          $1,
          $2,
          1,
          NOW() + ($3 * INTERVAL '1 millisecond'),
          NOW()
        )
        ON CONFLICT (limiter_key, client_key)
        DO UPDATE SET
          hits = CASE
            WHEN rate_limit_counters.reset_at <= NOW()
            THEN 1
            ELSE rate_limit_counters.hits + 1
          END,
          reset_at = CASE
            WHEN rate_limit_counters.reset_at <= NOW()
            THEN NOW() + ($3 * INTERVAL '1 millisecond')
            ELSE rate_limit_counters.reset_at
          END,
          updated_at = NOW()
        RETURNING hits, reset_at
        `,
        [options.limiterKey, clientKey, options.windowMs]
      )

      const { hits, reset_at } = result.rows[0]
      const totalHits = Number(hits)

      const remaining = Math.max(0, options.limit - totalHits)

      res.setHeader('RateLimit-Limit', options.limit)
      res.setHeader('RateLimit-Remaining', remaining)
      res.setHeader(
        'RateLimit-Reset',
        Math.ceil(new Date(reset_at).getTime() / 1000)
      )

      if (totalHits > options.limit) {
        return res.status(429).json({
          status: 'error',
          message: options.message,
        })
      }

      return next()
    } catch (error) {
      console.error('Erro no controle de requisições:', error)

      return res.status(503).json({
        status: 'error',
        message: 'Serviço temporariamente indisponível. Tente novamente.',
      })
    }
  }
}
