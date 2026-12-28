
import { Router } from 'express'
import { pool } from '../config/database'
import bcrypt from 'bcrypt'
import {
  authenticateToken,
  authorizeRoles,
} from '../middleware/auth'
import type { PoolClient } from 'pg'
import { checkDemoQuota } from '../utils/demoQuota'

const router = Router()

const validRoles = ['ADMIN', 'SUPPORT', 'REQUESTER']

// ==============================
// LISTAR USUÁRIOS
// Somente ADMIN
// ==============================

router.get(
  '/',
  authenticateToken,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    try {
      const demoId = req.user!.demoId

      const result = await pool.query(
        `
        SELECT
          u.id,
          u.name,
          u.email,
          r.name AS role,
          u.is_active AS "isActive",
          u.created_at AS "createdAt"
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.demo_id IS NOT DISTINCT FROM $1
        ORDER BY u.created_at DESC
        `,
        [demoId]
      )

      return res.status(200).json({
        status: 'success',
        total: result.rows.length,
        users: result.rows,
      })
    } catch (error) {
      console.error('Erro ao buscar usuários:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível buscar os usuários.',
      })
    }
  }
)

// ==============================
// CADASTRAR USUÁRIO
// Somente ADMIN
// ==============================

router.post(
  '/',
  authenticateToken,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    const client = await pool.connect()
    let transactionStarted = false

    try {
      const { name, email, password, role } = req.body ?? {}
      const demoId = req.user!.demoId

      if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        !password
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Nome, e-mail e senha são obrigatórios.',
        })
      }

      if (name.trim().length > 100) {
        return res.status(400).json({
          status: 'error',
          message: 'O nome deve ter no máximo 100 caracteres.',
        })
      }

      if (
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'A senha deve ter entre 8 caracteres e 72 bytes.',
        })
      }

      const normalizedEmail = email.trim().toLowerCase()
      const normalizedRole = role ?? 'REQUESTER'

      if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe um e-mail válido.',
        })
      }

      if (!validRoles.includes(normalizedRole)) {
        return res.status(400).json({
          status: 'error',
          message: 'Perfil inválido.',
        })
      }

      await client.query('BEGIN')
      transactionStarted = true

      const quota = await checkDemoQuota(
        client,
        demoId,
        'users'
      )

      if (quota === 'expired') {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(410).json({
          status: 'error',
          message: 'Esta demonstração expirou.',
        })
      }

      if (quota === 'limit') {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(429).json({
          status: 'error',
          message: 'Esta demonstração atingiu o limite de 5 usuários adicionais.',
        })
      }

      const passwordHash = await bcrypt.hash(password, 12)

      const result = await client.query(
        `
        INSERT INTO users (
          name,
          email,
          password_hash,
          role_id,
          demo_id
        )
        VALUES (
          $1,
          $2,
          $3,
          (SELECT id FROM roles WHERE name = $4),
          $5
        )
        RETURNING id
        `,
        [
          name.trim(),
          normalizedEmail,
          passwordHash,
          normalizedRole,
          demoId,
        ]
      )

      const userResult = await client.query(
        `
        SELECT
          u.id,
          u.name,
          u.email,
          r.name AS role,
          u.is_active AS "isActive",
          u.created_at AS "createdAt"
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.id = $1
          AND u.demo_id IS NOT DISTINCT FROM $2
        `,
        [result.rows[0].id, demoId]
      )

      await client.query('COMMIT')
      transactionStarted = false

      return res.status(201).json({
        status: 'success',
        message: 'Usuário cadastrado com sucesso!',
        user: userResult.rows[0],
      })
    } catch (error) {
      if (transactionStarted) {
        await client.query('ROLLBACK')
        transactionStarted = false
      }

      console.error('Erro ao cadastrar usuário:', error)

      if ((error as { code?: string }).code === '23505') {
        return res.status(409).json({
          status: 'error',
          message: 'Este e-mail já está cadastrado.',
        })
      }

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível cadastrar o usuário.',
      })
    } finally {
      client.release()
    }
  }
)

// ==============================
// REDEFINIR SENHA DE OUTRO USUÁRIO
// Somente ADMIN
// ==============================

router.patch(
  '/:id/reset-password',
  authenticateToken,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    try {
      const { id } = req.params
      const { newPassword, confirmPassword } = req.body ?? {}
      const demoId = req.user!.demoId
      const currentUserId = String(req.user!.userId)

      if (
        typeof newPassword !== 'string' ||
        typeof confirmPassword !== 'string' ||
        !newPassword ||
        !confirmPassword
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe e confirme a nova senha.',
        })
      }

      if (
        newPassword.length < 8 ||
        Buffer.byteLength(newPassword, 'utf8') > 72
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.',
        })
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          status: 'error',
          message: 'A confirmação da senha não corresponde.',
        })
      }

      if (String(id) === currentUserId) {
        return res.status(403).json({
          status: 'error',
          message: 'Para alterar sua própria senha, utilize a opção de alteração de senha do perfil.',
        })
      }

      const userResult = await pool.query(
        `
        SELECT id
        FROM users
        WHERE id = $1
          AND demo_id IS NOT DISTINCT FROM $2
        LIMIT 1
        `,
        [id, demoId]
      )

      if (userResult.rows.length === 0) {
        return res.status(404).json({
          status: 'error',
          message: 'Usuário não encontrado neste ambiente.',
        })
      }

      const passwordHash = await bcrypt.hash(newPassword, 12)

      await pool.query(
        `
        UPDATE users
        SET
          password_hash = $1,
          updated_at = NOW()
        WHERE id = $2
          AND demo_id IS NOT DISTINCT FROM $3
        `,
        [passwordHash, id, demoId]
      )

      return res.status(200).json({
        status: 'success',
        message: 'Senha do usuário redefinida com sucesso.',
      })
    } catch (error) {
      console.error('Erro ao redefinir senha:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível redefinir a senha.',
      })
    }
  }
)

// ==============================
// EDITAR USUÁRIO
// Somente ADMIN
// ==============================

router.patch(
  '/:id',
  authenticateToken,
  authorizeRoles('ADMIN'),
  async (req, res) => {
    let client: PoolClient | undefined
    let transactionStarted = false

    try {
      client = await pool.connect()

      const { id } = req.params
      const { name, email, role, isActive } = req.body ?? {}
      const demoId = req.user!.demoId

      if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof role !== 'string' ||
        typeof isActive !== 'boolean' ||
        !name.trim() ||
        !email.trim() ||
        !id
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe nome, e-mail, perfil e situação.',
        })
      }

      if (name.trim().length > 100) {
        return res.status(400).json({
          status: 'error',
          message: 'O nome deve ter no máximo 100 caracteres.',
        })
      }

      const normalizedEmail = email.trim().toLowerCase()

      if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe um e-mail válido.',
        })
      }

      if (!validRoles.includes(role)) {
        return res.status(400).json({
          status: 'error',
          message: 'Perfil inválido.',
        })
      }

      const currentUserId = String(req.user!.userId)

      // Impede que o administrador altere o próprio perfil
      // ou desative a própria conta.
      if (
        String(id) === currentUserId &&
        (role !== 'ADMIN' || !isActive)
      ) {
        return res.status(403).json({
          status: 'error',
          message: 'Você não pode alterar seu próprio perfil ou desativar sua conta.',
        })
      }

      await client.query('BEGIN')
      transactionStarted = true

      // Serializa alterações administrativas.
      await client.query(
        'SELECT pg_advisory_xact_lock(731942)'
      )

      // Busca somente usuários do mesmo ambiente.
      const currentResult = await client.query(
        `
        SELECT
          u.id,
          u.email,
          u.is_active AS "isActive",
          r.name AS role
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.id = $1
          AND u.demo_id IS NOT DISTINCT FROM $2
        FOR UPDATE OF u
        `,
        [id, demoId]
      )

      if (currentResult.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(404).json({
          status: 'error',
          message: 'Usuário não encontrado.',
        })
      }

      const currentUser = currentResult.rows[0]

      // Proteção das contas em ambientes de demonstração.
      // Permite alterar somente o nome.
      if (
        demoId &&
        (
          normalizedEmail !== currentUser.email.toLowerCase() ||
          role !== currentUser.role ||
          isActive !== currentUser.isActive
        )
      ) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(403).json({
          status: 'error',
          message: 'Em demonstrações, não é permitido alterar o e-mail, o perfil ou a situação das contas.',
        })
      }

      const removingActiveAdmin =
        currentUser.role === 'ADMIN' &&
        currentUser.isActive &&
        (role !== 'ADMIN' || !isActive)

      if (removingActiveAdmin) {
        const adminsResult = await client.query(
          `
          SELECT COUNT(*)::int AS total
          FROM users u
          INNER JOIN roles r ON r.id = u.role_id
          WHERE r.name = 'ADMIN'
            AND u.is_active = TRUE
            AND u.demo_id IS NOT DISTINCT FROM $1
          `,
          [demoId]
        )

        if (adminsResult.rows[0].total <= 1) {
          await client.query('ROLLBACK')
          transactionStarted = false

          return res.status(409).json({
            status: 'error',
            message: 'Não é possível remover o último administrador ativo deste ambiente.',
          })
        }
      }

      const result = await client.query(
        `
        UPDATE users
        SET
          name = $1,
          email = $2,
          role_id = (SELECT id FROM roles WHERE name = $3),
          is_active = $4,
          updated_at = NOW()
        WHERE id = $5
          AND demo_id IS NOT DISTINCT FROM $6
        RETURNING id
        `,
        [
          name.trim(),
          normalizedEmail,
          role,
          isActive,
          id,
          demoId,
        ]
      )

      const userResult = await client.query(
        `
        SELECT
          u.id,
          u.name,
          u.email,
          r.name AS role,
          u.is_active AS "isActive",
          u.created_at AS "createdAt"
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.id = $1
          AND u.demo_id IS NOT DISTINCT FROM $2
        `,
        [result.rows[0].id, demoId]
      )

      await client.query('COMMIT')
      transactionStarted = false

      return res.status(200).json({
        status: 'success',
        message: 'Usuário atualizado com sucesso!',
        user: userResult.rows[0],
      })
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query('ROLLBACK')
          transactionStarted = false
        } catch (rollbackError) {
          console.error('Erro ao reverter transação:', rollbackError)
        }
      }

      console.error('Erro ao atualizar usuário:', error)

      if ((error as { code?: string }).code === '23505') {
        return res.status(409).json({
          status: 'error',
          message: 'Este e-mail já está cadastrado.',
        })
      }

      return res.status(500).json({
        status: 'error',
        message: 'Erro ao atualizar usuário.',
      })
    } finally {
      client?.release()
    }
  }
)

export default router
