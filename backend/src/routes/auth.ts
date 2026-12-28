
import { Router } from 'express'
import { pool } from '../config/database'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { randomBytes, createHash } from 'crypto'
import { authenticateToken, AuthRequest } from '../middleware/auth'
import { databaseRateLimit } from '../middleware/databaseRateLimit'
import { ipKeyGenerator } from 'express-rate-limit'

const router = Router()

// ==============================
// LIMITADORES DE REQUISIÇÕES
// ==============================

const loginIpLimiter = databaseRateLimit({
  limiterKey: 'login_ip',
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => ipKeyGenerator(req.ip || ''),
  message: 'Muitas tentativas. Tente novamente mais tarde.',
})

const loginAccountLimiter = databaseRateLimit({
  limiterKey: 'login_account_ip',
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : ''

    return `${email}:${ipKeyGenerator(req.ip || '')}`
  },
  message: 'Muitas tentativas para esta conta. Tente novamente mais tarde.',
})

const demoLoginLimiter = databaseRateLimit({
  limiterKey: 'demo_creation_ip',
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => ipKeyGenerator(req.ip || ''),
  skip: (req) => {
    const { demoAccessKey } = req.body ?? {}

    return (
      typeof demoAccessKey === 'string' &&
      demoAccessKey.length > 0
    )
  },
  message: 'Muitas tentativas de demonstração. Tente novamente mais tarde.',
})

// ==============================
// TIPOS E FUNÇÕES AUXILIARES
// ==============================

type UserTokenData = {
  id: string
  name: string
  email: string
  role: string
  demoId: string | null
}

function createToken(
  user: UserTokenData,
  expiresInSeconds = 86400
) {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET ausente ou inválida.')
  }

  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      demoId: user.demoId,
    },
    secret,
    { expiresIn: expiresInSeconds }
  )
}

function hashDemoKey(key: string) {
  return createHash('sha256').update(key).digest('hex')
}

// ==============================
// CRIAR AMBIENTE DE DEMONSTRAÇÃO
// ==============================

async function createDemoEnvironment() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const accessKey = randomBytes(32).toString('hex')
    const accessKeyHash = hashDemoKey(accessKey)

    const environmentResult = await client.query(
      `
      INSERT INTO demo_environments (
        access_key_hash,
        expires_at
      )
      VALUES ($1, NOW() + INTERVAL '24 hours')
      RETURNING id, expires_at
      `,
      [accessKeyHash]
    )

    const environment = environmentResult.rows[0]

    const rolesResult = await client.query(`
      SELECT id, name
      FROM roles
      WHERE name IN ('ADMIN', 'SUPPORT', 'REQUESTER')
    `)

    const roleIds = new Map(
      rolesResult.rows.map((role) => [role.name, role.id])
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

    for (const demoUser of demoUsers) {
      const roleId = roleIds.get(demoUser.role)

      if (!roleId) {
        throw new Error(`Papel não encontrado: ${demoUser.role}`)
      }

      const randomPassword = randomBytes(32).toString('hex')
      const passwordHash = await bcrypt.hash(randomPassword, 12)

      await client.query(
        `
        INSERT INTO users (
          name,
          email,
          password_hash,
          role_id,
          is_active,
          demo_id
        )
        VALUES ($1, $2, $3, $4, TRUE, $5)
        `,
        [
          demoUser.name,
          demoUser.email,
          passwordHash,
          roleId,
          environment.id,
        ]
      )
    }

    await client.query('COMMIT')

    return {
      demoId: environment.id,
      accessKey,
      expiresAt: environment.expires_at,
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

// ==============================
// LOGIN NORMAL
// ==============================

router.post(
  '/login',
  loginIpLimiter,
  loginAccountLimiter,
  async (req, res) => {
    try {
      const { email, password } = req.body ?? {}

      if (
        typeof email !== 'string' ||
        typeof password !== 'string'
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe e-mail e senha válidos.',
        })
      }

      const result = await pool.query(
        `
        SELECT
          u.id,
          u.name,
          u.email,
          u.password_hash,
          r.name AS role
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE LOWER(u.email) = LOWER($1)
          AND u.demo_id IS NULL
          AND u.is_active = TRUE
        LIMIT 1
        `,
        [email.trim()]
      )

      if (result.rows.length === 0) {
        return res.status(401).json({
          status: 'error',
          message: 'E-mail ou senha incorretos.',
        })
      }

      const user = result.rows[0]

      const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
      )

      if (!passwordMatches) {
        return res.status(401).json({
          status: 'error',
          message: 'E-mail ou senha incorretos.',
        })
      }

      const userData: UserTokenData = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        demoId: null,
      }

      const token = createToken(userData)

      return res.status(200).json({
        status: 'success',
        message: 'Login realizado com sucesso.',
        token,
        user: userData,
      })
    } catch (error) {
      console.error('Erro no login:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível realizar o login.',
      })
    }
  }
)

// ==============================
// LOGIN DE DEMONSTRAÇÃO
// ==============================

router.post('/login-demo', demoLoginLimiter, async (req, res) => {
  try {
    if (process.env.DEMO_ACCESS_ENABLED !== 'true') {
      return res.status(403).json({
        status: 'error',
        message: 'O acesso à demonstração está desativado.',
      })
    }

    const { role, demoAccessKey } = req.body ?? {}

    if (!['ADMIN', 'SUPPORT', 'REQUESTER'].includes(role)) {
      return res.status(400).json({
        status: 'error',
        message: 'Perfil de demonstração inválido.',
      })
    }

    let demoId: string
    let accessKey = ''
    let expiresAt: string
    let isNewEnvironment = false

    if (
      demoAccessKey === undefined ||
      demoAccessKey === null ||
      demoAccessKey === ''
    ) {
      const environment = await createDemoEnvironment()

      demoId = environment.demoId
      accessKey = environment.accessKey
      expiresAt = environment.expiresAt
      isNewEnvironment = true
    } else {
      if (
        typeof demoAccessKey !== 'string' ||
        demoAccessKey.length < 40 ||
        demoAccessKey.length > 200
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Chave de demonstração inválida.',
        })
      }

      const environmentResult = await pool.query(
        `
        SELECT id, expires_at
        FROM demo_environments
        WHERE access_key_hash = $1
          AND expires_at > NOW()
        LIMIT 1
        `,
        [hashDemoKey(demoAccessKey)]
      )

      if (environmentResult.rows.length === 0) {
        return res.status(410).json({
          status: 'error',
          message: 'Esta demonstração expirou. Inicie uma nova sessão.',
        })
      }

      demoId = environmentResult.rows[0].id
      expiresAt = environmentResult.rows[0].expires_at
    }

    const emails: Record<string, string> = {
      ADMIN: 'demo.admin@helpdeskpro.com',
      SUPPORT: 'demo.suporte@helpdeskpro.com',
      REQUESTER: 'demo.solicitante@helpdeskpro.com',
    }

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        r.name AS role
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE LOWER(u.email) = LOWER($1)
        AND u.demo_id = $2
        AND r.name = $3
        AND u.is_active = TRUE
      LIMIT 1
      `,
      [emails[role], demoId, role]
    )

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: 'error',
        message: 'Este perfil está indisponível nesta demonstração.',
      })
    }

    const user = result.rows[0]

    const secondsUntilExpiration = Math.max(
      1,
      Math.floor(
        (new Date(expiresAt).getTime() - Date.now()) / 1000
      )
    )

    const userData: UserTokenData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      demoId,
    }

    const token = createToken(userData, secondsUntilExpiration)

    return res.status(200).json({
      status: 'success',
      message: 'Acesso à demonstração liberado.',
      token,
      user: userData,
      ...(isNewEnvironment ? { demoAccessKey: accessKey } : {}),
    })
  } catch (error) {
    console.error('Erro no login de demonstração:', error)

    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível iniciar a demonstração.',
    })
  }
})

// ==============================
// ALTERAR A PRÓPRIA SENHA
// ==============================

router.patch(
  '/change-password',
  authenticateToken,
  async (req, res) => {
    try {
      const authReq = req as AuthRequest
      const user = authReq.user!

      const { currentPassword, newPassword } = req.body ?? {}

      if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        !currentPassword ||
        !newPassword
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe a senha atual e a nova senha.',
        })
      }

      if (
        newPassword.length < 8 ||
        Buffer.byteLength(newPassword, 'utf8') > 72
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'A nova senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.',
        })
      }

      const result = await pool.query(
        `
        SELECT password_hash
        FROM users
        WHERE id = $1
          AND demo_id IS NOT DISTINCT FROM $2
          AND is_active = TRUE
        LIMIT 1
        `,
        [user.userId, user.demoId]
      )

      if (result.rows.length === 0) {
        return res.status(401).json({
          status: 'error',
          message: 'Usuário não encontrado ou inativo.',
        })
      }

      const passwordMatches = await bcrypt.compare(
        currentPassword,
        result.rows[0].password_hash
      )

      if (!passwordMatches) {
        return res.status(401).json({
          status: 'error',
          message: 'A senha atual está incorreta.',
        })
      }

      const samePassword = await bcrypt.compare(
        newPassword,
        result.rows[0].password_hash
      )

      if (samePassword) {
        return res.status(400).json({
          status: 'error',
          message: 'A nova senha deve ser diferente da senha atual.',
        })
      }

      const newPasswordHash = await bcrypt.hash(newPassword, 12)

      await pool.query(
        `
        UPDATE users
        SET password_hash = $1
        WHERE id = $2
          AND demo_id IS NOT DISTINCT FROM $3
          AND is_active = TRUE
        `,
        [newPasswordHash, user.userId, user.demoId]
      )

      return res.status(200).json({
        status: 'success',
        message: 'Senha alterada com sucesso.',
      })
    } catch (error) {
      console.error('Erro ao alterar senha:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível alterar a senha.',
      })
    }
  }
)

// ==============================
// VALIDAR SESSÃO ATUAL
// ==============================

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const authReq = req as AuthRequest
    const user = authReq.user!

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        r.name AS role
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE u.id = $1
        AND u.demo_id IS NOT DISTINCT FROM $2
        AND u.is_active = TRUE
      LIMIT 1
      `,
      [user.userId, user.demoId]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Sessão inválida.',
      })
    }

    return res.status(200).json({
      status: 'success',
      user: result.rows[0],
    })
  } catch (error) {
    console.error('Erro ao validar sessão:', error)

    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível validar a sessão.',
    })
  }
})

export default router
