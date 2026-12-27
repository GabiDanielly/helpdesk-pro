import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { pool } from '../config/database'

interface AuthenticatedUser {
  id: string
  userId: string
  role: string
  name: string
  email: string
  demoId: string | null
}

interface TokenPayload {
  id?: string
  userId?: string
  demoId?: string | null
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser
}

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Acesso não autorizado.',
      })
    }

    const token = authHeader.split(' ')[1]
    const secret = process.env.JWT_SECRET

    if (!secret) {
      return res.status(500).json({
        status: 'error',
        message: 'Configuração de autenticação inválida.',
      })
    }

    const decoded = jwt.verify(token, secret) as TokenPayload
    const userId = decoded.id || decoded.userId
    const demoId = decoded.demoId ?? null

    if (!userId) {
      return res.status(401).json({
        status: 'error',
        message: 'Token inválido.',
      })
    }

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        u.demo_id AS "demoId",
        r.name AS role,
        CASE
          WHEN u.demo_id IS NULL THEN TRUE
          ELSE EXISTS (
            SELECT 1
            FROM demo_environments de
            WHERE de.id = u.demo_id
              AND de.expires_at > NOW()
          )
        END AS "demoActive"
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE u.id = $1
        AND u.is_active = TRUE
        AND u.demo_id IS NOT DISTINCT FROM $2
      LIMIT 1
      `,
      [userId, demoId]
    )

    if (result.rows.length === 0 || !result.rows[0].demoActive) {
      return res.status(401).json({
        status: 'error',
        message: 'Sessão inválida ou expirada. Entre novamente.',
      })
    }

    const user = result.rows[0]

    req.user = {
      id: user.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      demoId: user.demoId,
    }

    return next()
  } catch {
    return res.status(401).json({
      status: 'error',
      message: 'Token inválido ou expirado.',
    })
  }
}

export function authorizeRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Você não tem permissão para realizar esta ação.',
      })
    }

    return next()
  }
}

