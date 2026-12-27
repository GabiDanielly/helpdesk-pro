import { Router } from 'express'
import { pool } from '../config/database'
import {
  AuthRequest,
  authenticateToken,
  authorizeRoles,
} from '../middleware/auth'
import { checkDemoQuota } from '../utils/demoQuota'


const router = Router()

// Listar chamados conforme o perfil
router.get('/', authenticateToken, async (req, res) => {
  try {
    const authReq = req as AuthRequest
    const user = authReq.user!

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.ticket_number AS "ticketNumber",
        t.title,
        t.description,
        t.status,
        t.priority,
        c.name AS category,
        requester.name AS "user",
        support.name AS "assignedTo",
        t.created_at AS "createdAt",
        t.updated_at AS "updatedAt"
      FROM tickets t
      INNER JOIN categories c ON t.category_id = c.id
      INNER JOIN users requester ON t.created_by = requester.id
      LEFT JOIN users support ON t.assigned_to = support.id
      WHERE ($1 <> 'REQUESTER' OR t.created_by = $2)
        AND t.demo_id IS NOT DISTINCT FROM $3
      ORDER BY t.created_at DESC
      `,
      [user.role, user.userId, user.demoId]
    )

    return res.status(200).json({
      status: 'success',
      total: result.rows.length,
      tickets: result.rows,
    })
  } catch (error) {
    console.error('Erro ao buscar chamados:', error)
    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível buscar os chamados.',
    })
  }
})

// Listar solicitações pendentes de cancelamento: ADMIN e SUPPORT
router.get(
  '/cancellation-requests/pending',
  authenticateToken,
  authorizeRoles('ADMIN', 'SUPPORT'),
  async (req, res) => {
    try {
      const authReq = req as AuthRequest
      const user = authReq.user!

      const result = await pool.query(
        `
        SELECT
          cr.id,
          cr.ticket_id AS "ticketId",
          cr.reason,
          cr.status,
          cr.created_at AS "createdAt",
          t.ticket_number AS "ticketNumber",
          t.title AS "ticketTitle",
          t.status AS "ticketStatus",
          requester.name AS "requestedBy"
        FROM ticket_cancellation_requests cr
        INNER JOIN tickets t ON cr.ticket_id = t.id
        INNER JOIN users requester ON cr.requested_by = requester.id
        WHERE cr.status = 'PENDING'
          AND t.demo_id IS NOT DISTINCT FROM $1
        ORDER BY cr.created_at ASC
        `,
        [user.demoId]
      )

      return res.status(200).json({
        status: 'success',
        total: result.rows.length,
        requests: result.rows,
      })
    } catch (error) {
      console.error('Erro ao buscar solicitações de cancelamento:', error)
      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível buscar as solicitações.',
      })
    }
  }
)

// Buscar detalhes de um chamado
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const authReq = req as AuthRequest
    const user = authReq.user!
    const { id } = req.params

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.ticket_number AS "ticketNumber",
        t.title,
        t.description,
        t.status,
        t.priority,
        c.name AS category,
        requester.name AS "user",
        requester.id AS "createdBy",
        support.name AS "assignedTo",
        t.created_at AS "createdAt",
        t.updated_at AS "updatedAt"
      FROM tickets t
      INNER JOIN categories c ON t.category_id = c.id
      INNER JOIN users requester ON t.created_by = requester.id
      LEFT JOIN users support ON t.assigned_to = support.id
      WHERE t.id = $1
        AND ($2 <> 'REQUESTER' OR t.created_by = $3)
        AND t.demo_id IS NOT DISTINCT FROM $4
      `,
      [id, user.role, user.userId, user.demoId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Chamado não encontrado.',
      })
    }

    const history = await pool.query(
      `
      SELECT
        h.id,
        h.field_changed AS action,
        h.old_value AS "oldValue",
        h.new_value AS "newValue",
        u.name AS "user",
        h.created_at AS date
      FROM ticket_history h
      INNER JOIN users u ON h.changed_by = u.id
      WHERE h.ticket_id = $1
      ORDER BY h.created_at DESC
      `,
      [id]
    )

    const messages = await pool.query(
      `
      SELECT
        m.id,
        m.content AS text,
        u.name AS author,
        r.name AS role,
        m.created_at AS date
      FROM messages m
      INNER JOIN users u ON m.sender_id = u.id
      INNER JOIN roles r ON u.role_id = r.id
      WHERE m.ticket_id = $1
      ORDER BY m.created_at ASC
      `,
      [id]
    )

    const cancellationRequests = await pool.query(
      `
      SELECT
        cr.id,
        cr.reason,
        cr.status,
        cr.review_note AS "reviewNote",
        cr.created_at AS "createdAt",
        cr.reviewed_at AS "reviewedAt",
        requester.name AS "requestedBy",
        reviewer.name AS "reviewedBy"
      FROM ticket_cancellation_requests cr
      INNER JOIN users requester ON cr.requested_by = requester.id
      LEFT JOIN users reviewer ON cr.reviewed_by = reviewer.id
      WHERE cr.ticket_id = $1
      ORDER BY cr.created_at DESC
      `,
      [id]
    )

    return res.status(200).json({
      status: 'success',
      ticket: {
        ...result.rows[0],
        history: history.rows,
        messages: messages.rows,
        cancellationRequests: cancellationRequests.rows,
      },
    })
  } catch (error) {
    console.error('Erro ao buscar detalhes do chamado:', error)
    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível buscar os detalhes do chamado.',
    })
  }
})


router.post('/', authenticateToken, async (req, res) => {
  const client = await pool.connect()
  let transactionStarted = false

  try {
    const authReq = req as AuthRequest
    const user = authReq.user!
    const { title, description, category, priority } = req.body ?? {}

    if (
      typeof title !== 'string' ||
      typeof description !== 'string' ||
      typeof category !== 'string'
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Preencha os campos com valores válidos.',
      })
    }

    const normalizedTitle = title.trim()
    const normalizedDescription = description.trim()
    const normalizedCategory = category.trim().toUpperCase()

    if (!normalizedTitle || !normalizedDescription || !normalizedCategory) {
      return res.status(400).json({
        status: 'error',
        message: 'Preencha todos os campos obrigatórios.',
      })
    }

    if (normalizedTitle.length > 150) {
      return res.status(400).json({
        status: 'error',
        message: 'O título deve ter no máximo 150 caracteres.',
      })
    }

    if (normalizedDescription.length > 5000) {
      return res.status(400).json({
        status: 'error',
        message: 'A descrição deve ter no máximo 5000 caracteres.',
      })
    }

    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
    const selectedPriority = priority ?? 'MEDIUM'

    if (
      typeof selectedPriority !== 'string' ||
      !validPriorities.includes(selectedPriority)
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Prioridade inválida.',
      })
    }

    await client.query('BEGIN')
    transactionStarted = true

    const quota = await checkDemoQuota(
      client,
      user.demoId,
      'tickets'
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
        message: 'Esta demonstração atingiu o limite de 10 chamados.',
      })
    }

    const categoryResult = await client.query(
      'SELECT id FROM categories WHERE name = $1 AND is_active = TRUE',
      [normalizedCategory]
    )

    if (categoryResult.rows.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false

      return res.status(400).json({
        status: 'error',
        message: 'Categoria não encontrada ou inativa.',
      })
    }

    const userResult = await client.query(
      `
      SELECT id
      FROM users
      WHERE id = $1
        AND is_active = TRUE
        AND demo_id IS NOT DISTINCT FROM $2
      `,
      [user.userId, user.demoId]
    )

    if (userResult.rows.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false

      return res.status(401).json({
        status: 'error',
        message: 'Usuário não encontrado ou inativo.',
      })
    }

    const sequenceResult = await client.query(
      "SELECT nextval('ticket_number_seq') AS number"
    )

    const ticketNumber = `HD-${String(sequenceResult.rows[0].number).padStart(4, '0')}`

    const result = await client.query(
      `
      INSERT INTO tickets (
        ticket_number,
        title,
        description,
        priority,
        category_id,
        created_by,
        demo_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
      `,
      [
        ticketNumber,
        normalizedTitle,
        normalizedDescription,
        selectedPriority,
        categoryResult.rows[0].id,
        user.userId,
        user.demoId,
      ]
    )

    await client.query('COMMIT')
    transactionStarted = false

    return res.status(201).json({
      status: 'success',
      message: 'Chamado criado com sucesso!',
      ticket: result.rows[0],
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
      transactionStarted = false
    }

    console.error('Erro ao criar chamado:', error)

    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível criar o chamado.',
    })
  } finally {
    client.release()
  }
})

// Solicitar cancelamento: somente REQUESTER
router.post(
  '/:id/cancellation-requests',
  authenticateToken,
  authorizeRoles('REQUESTER'),
  async (req, res) => {
    const client = await pool.connect()
    let transactionStarted = false

    try {
      const authReq = req as AuthRequest
      const user = authReq.user!
      const { id } = req.params
      const { reason } = req.body ?? {}

      if (typeof reason !== 'string' || !reason.trim()) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe um motivo válido para a solicitação.',
        })
      }

      const normalizedReason = reason.trim()

      if (normalizedReason.length > 2000) {
        return res.status(400).json({
          status: 'error',
          message: 'O motivo deve ter no máximo 2000 caracteres.',
        })
      }

      await client.query('BEGIN')
      transactionStarted = true

      const ticketResult = await client.query(
        `
        SELECT id, created_by AS "createdBy", status
        FROM tickets
        WHERE id = $1
          AND demo_id IS NOT DISTINCT FROM $2
        FOR UPDATE
        `,
        [id, user.demoId]
      )

      if (ticketResult.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(404).json({
          status: 'error',
          message: 'Chamado não encontrado.',
        })
      }

      const ticket = ticketResult.rows[0]

      if (ticket.createdBy !== user.userId) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(403).json({
          status: 'error',
          message: 'Você não pode solicitar o cancelamento deste chamado.',
        })
      }

      if (['RESOLVED', 'CANCELLED'].includes(ticket.status)) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(400).json({
          status: 'error',
          message: 'Este chamado já foi encerrado e não pode receber uma solicitação de cancelamento.',
        })
      }

      const pendingRequest = await client.query(
        `
        SELECT id
        FROM ticket_cancellation_requests
        WHERE ticket_id = $1 AND status = 'PENDING'
        `,
        [id]
      )

      if (pendingRequest.rows.length > 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(409).json({
          status: 'error',
          message: 'Já existe uma solicitação de cancelamento pendente para este chamado.',
        })
      }


      const quota = await checkDemoQuota(
        client,
        user.demoId,
        'messages'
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
          message: 'Esta demonstração atingiu o limite de 50 mensagens.',
        })
      }


      const requestResult = await client.query(
        `
        INSERT INTO ticket_cancellation_requests (
          ticket_id,
          requested_by,
          reason
        )
        VALUES ($1, $2, $3)
        RETURNING
          id,
          ticket_id AS "ticketId",
          reason,
          status,
          created_at AS "createdAt"
        `,
        [id, user.userId, normalizedReason]
      )

      // A justificativa também fica visível na conversa do chamado.
      await client.query(
        `
        INSERT INTO messages (ticket_id, sender_id, content)
        VALUES ($1, $2, $3)
        `,
        [
          id,
          user.userId,
          `Solicitação de cancelamento: ${normalizedReason}`,
        ]
      )

      await client.query(
        `
        INSERT INTO ticket_history (
          ticket_id,
          changed_by,
          field_changed,
          old_value,
          new_value
        )
        VALUES ($1, $2, 'CANCELLATION', NULL, 'PENDING')
        `,
        [id, user.userId]
      )

      await client.query('COMMIT')
      transactionStarted = false

      return res.status(201).json({
        status: 'success',
        message: 'Solicitação de cancelamento enviada com sucesso!',
        request: requestResult.rows[0],
      })
    } catch (error) {
      if (transactionStarted) {
        await client.query('ROLLBACK')
      }

      console.error('Erro ao solicitar cancelamento:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível enviar a solicitação de cancelamento.',
      })
    } finally {
      client.release()
    }
  }
)

// Aprovar ou recusar solicitação: ADMIN e SUPPORT
router.patch(
  '/:id/cancellation-requests/:requestId',
  authenticateToken,
  authorizeRoles('ADMIN', 'SUPPORT'),
  async (req, res) => {
    const client = await pool.connect()
    let transactionStarted = false

    try {
      const authReq = req as AuthRequest
      const user = authReq.user!
      const { id, requestId } = req.params
      const { decision, reviewNote } = req.body ?? {}

      if (!['APPROVED', 'REJECTED'].includes(decision)) {
        return res.status(400).json({
          status: 'error',
          message: 'Decisão inválida. Escolha aprovar ou recusar.',
        })
      }

      if (reviewNote !== undefined && typeof reviewNote !== 'string') {
        return res.status(400).json({
          status: 'error',
          message: 'A observação deve ser um texto válido.',
        })
      }

      const normalizedNote = (reviewNote ?? '').trim()

      if (normalizedNote.length > 2000) {
        return res.status(400).json({
          status: 'error',
          message: 'A observação deve ter no máximo 2000 caracteres.',
        })
      }

      if (decision === 'REJECTED' && !normalizedNote) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe o motivo da recusa.',
        })
      }

      await client.query('BEGIN')
      transactionStarted = true

      // Primeiro bloqueia o chamado
      const ticketResult = await client.query(
        `
        SELECT status
        FROM tickets
        WHERE id = $1
          AND demo_id IS NOT DISTINCT FROM $2
        FOR UPDATE
        `,
        [id, user.demoId]
      )

      if (ticketResult.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(404).json({
          status: 'error',
          message: 'Chamado não encontrado.',
        })
      }

      const currentTicketStatus = ticketResult.rows[0].status

      if (['RESOLVED', 'CANCELLED'].includes(currentTicketStatus)) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(409).json({
          status: 'error',
          message: 'O chamado já foi encerrado. Não é possível analisar esta solicitação.',
        })
      }

      // Depois bloqueia a solicitação de cancelamento
      const requestResult = await client.query(
        `
        SELECT
          id,
          ticket_id AS "ticketId",
          status
        FROM ticket_cancellation_requests
        WHERE id = $1 AND ticket_id = $2
        FOR UPDATE
        `,
        [requestId, id]
      )

      if (requestResult.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(404).json({
          status: 'error',
          message: 'Solicitação de cancelamento não encontrada.',
        })
      }

      const cancellationRequest = requestResult.rows[0]

      if (cancellationRequest.status !== 'PENDING') {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(409).json({
          status: 'error',
          message: 'Esta solicitação já foi analisada.',
        })
      }

      await client.query(
        `
        UPDATE ticket_cancellation_requests
        SET
          status = $1,
          reviewed_by = $2,
          review_note = $3,
          reviewed_at = NOW()
        WHERE id = $4
        `,
        [
          decision,
          user.userId,
          normalizedNote || null,
          requestId,
        ]
      )

      if (decision === 'APPROVED') {
        await client.query(
          `
          UPDATE tickets
          SET status = 'CANCELLED',
              updated_at = NOW()
          WHERE id = $1
          `,
          [id]
        )

        await client.query(
          `
          INSERT INTO ticket_history (
            ticket_id,
            changed_by,
            field_changed,
            old_value,
            new_value
          )
          VALUES ($1, $2, 'STATUS', $3, 'CANCELLED')
          `,
          [id, user.userId, currentTicketStatus]
        )
      }

      await client.query(
        `
        INSERT INTO ticket_history (
          ticket_id,
          changed_by,
          field_changed,
          old_value,
          new_value
        )
        VALUES ($1, $2, 'CANCELLATION', 'PENDING', $3)
        `,
        [id, user.userId, decision]
      )

      await client.query('COMMIT')
      transactionStarted = false

      return res.status(200).json({
        status: 'success',
        message:
          decision === 'APPROVED'
            ? 'Solicitação aprovada. O chamado foi cancelado.'
            : 'Solicitação recusada. O chamado permanece com o status anterior.',
        decision,
      })
    } catch (error) {
      if (transactionStarted) {
        await client.query('ROLLBACK')
      }

      console.error('Erro ao analisar solicitação de cancelamento:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível analisar a solicitação.',
      })
    } finally {
      client.release()
    }
  }
)

// Atualizar status e prioridade: ADMIN e SUPPORT
router.patch(
  '/:id',
  authenticateToken,
  authorizeRoles('ADMIN', 'SUPPORT'),
  async (req, res) => {
    const client = await pool.connect()
    let transactionStarted = false

    try {
      const authReq = req as AuthRequest
      const user = authReq.user!
      const { id } = req.params
      const { status, priority } = req.body ?? {}

      const validStatuses = [
        'OPEN',
        'IN_PROGRESS',
        'WAITING_USER',
        'RESOLVED',
      ]

      const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

      if (
        status !== undefined &&
        (typeof status !== 'string' || !validStatuses.includes(status))
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Status inválido.',
        })
      }

      if (
        priority !== undefined &&
        (typeof priority !== 'string' || !validPriorities.includes(priority))
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Prioridade inválida.',
        })
      }

      if (!status && !priority) {
        return res.status(400).json({
          status: 'error',
          message: 'Informe o status ou a prioridade para atualizar.',
        })
      }

      await client.query('BEGIN')
      transactionStarted = true

      const ticketResult = await client.query(
        `
        SELECT status, priority
        FROM tickets
        WHERE id = $1
          AND demo_id IS NOT DISTINCT FROM $2
        FOR UPDATE
        `,
        [id, user.demoId]
      )

      if (ticketResult.rows.length === 0) {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(404).json({
          status: 'error',
          message: 'Chamado não encontrado.',
        })
      }

      const currentTicket = ticketResult.rows[0]

      if (currentTicket.status === 'CANCELLED') {
        await client.query('ROLLBACK')
        transactionStarted = false

        return res.status(400).json({
          status: 'error',
          message: 'Chamados cancelados não podem ser alterados.',
        })
      }

      const newStatus = status || currentTicket.status
      const newPriority = priority || currentTicket.priority

      // Impedir resolução enquanto houver cancelamento pendente
      if (
        newStatus === 'RESOLVED' &&
        currentTicket.status !== 'RESOLVED'
      ) {
        const pendingRequest = await client.query(
          `
          SELECT id
          FROM ticket_cancellation_requests
          WHERE ticket_id = $1
            AND status = 'PENDING'
          LIMIT 1
          `,
          [id]
        )

        if (pendingRequest.rows.length > 0) {
          await client.query('ROLLBACK')
          transactionStarted = false

          return res.status(409).json({
            status: 'error',
            message: 'Este chamado possui uma solicitação de cancelamento pendente. Analise a solicitação antes de resolvê-lo.',
          })
        }
      }

      if (status && status !== currentTicket.status) {
        await client.query(
          `
          INSERT INTO ticket_history (
            ticket_id, changed_by, field_changed, old_value, new_value
          )
          VALUES ($1, $2, $3, $4, $5)
          `,
          [id, user.userId, 'STATUS', currentTicket.status, status]
        )
      }

      if (priority && priority !== currentTicket.priority) {
        await client.query(
          `
          INSERT INTO ticket_history (
            ticket_id, changed_by, field_changed, old_value, new_value
          )
          VALUES ($1, $2, $3, $4, $5)
          `,
          [id, user.userId, 'PRIORITY', currentTicket.priority, priority]
        )
      }

      const updatedTicket = await client.query(
        `
        UPDATE tickets
        SET status = $1,
            priority = $2,
            updated_at = NOW()
        WHERE id = $3
          AND demo_id IS NOT DISTINCT FROM $4
        RETURNING *
        `,
        [newStatus, newPriority, id, user.demoId]
      )

      await client.query('COMMIT')
      transactionStarted = false

      return res.status(200).json({
        status: 'success',
        message: 'Chamado atualizado com sucesso!',
        ticket: updatedTicket.rows[0],
      })
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK')
        } catch (rollbackError) {
          console.error('Erro ao reverter transação:', rollbackError)
        }
      }

      console.error('Erro ao atualizar chamado:', error)

      return res.status(500).json({
        status: 'error',
        message: 'Não foi possível atualizar o chamado.',
      })
    } finally {
      client.release()
    }
  }
)


router.post('/:id/messages', authenticateToken, async (req, res) => {
  const client = await pool.connect()
  let transactionStarted = false

  try {
    const authReq = req as AuthRequest
    const user = authReq.user!
    const { id } = req.params
    const { content } = req.body ?? {}

    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Informe o conteúdo da mensagem.',
      })
    }

    const normalizedContent = content.trim()

    if (normalizedContent.length > 5000) {
      return res.status(400).json({
        status: 'error',
        message: 'A mensagem deve ter no máximo 5000 caracteres.',
      })
    }

    await client.query('BEGIN')
    transactionStarted = true

    const ticketResult = await client.query(
      `
      SELECT id, created_by AS "createdBy", status
      FROM tickets
      WHERE id = $1
        AND demo_id IS NOT DISTINCT FROM $2
      `,
      [id, user.demoId]
    )

    if (ticketResult.rows.length === 0) {
      await client.query('ROLLBACK')
      transactionStarted = false

      return res.status(404).json({
        status: 'error',
        message: 'Chamado não encontrado.',
      })
    }

    const ticket = ticketResult.rows[0]

    if (
      user.role === 'REQUESTER' &&
      ticket.createdBy !== user.userId
    ) {
      await client.query('ROLLBACK')
      transactionStarted = false

      return res.status(403).json({
        status: 'error',
        message: 'Você não tem permissão para enviar mensagem neste chamado.',
      })
    }

    if (['RESOLVED', 'CANCELLED'].includes(ticket.status)) {
      await client.query('ROLLBACK')
      transactionStarted = false

      return res.status(400).json({
        status: 'error',
        message: 'Não é possível enviar mensagens em um chamado encerrado.',
      })
    }

    const quota = await checkDemoQuota(
      client,
      user.demoId,
      'messages'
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
        message: 'Esta demonstração atingiu o limite de 50 mensagens.',
      })
    }

    const result = await client.query(
      `
      INSERT INTO messages (ticket_id, sender_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [id, user.userId, normalizedContent]
    )

    await client.query('COMMIT')
    transactionStarted = false

    return res.status(201).json({
      status: 'success',
      message: 'Mensagem enviada com sucesso!',
      ticketMessage: result.rows[0],
    })
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK')
      transactionStarted = false
    }

    console.error('Erro ao enviar mensagem:', error)

    return res.status(500).json({
      status: 'error',
      message: 'Não foi possível enviar a mensagem.',
    })
  } finally {
    client.release()
  }
})


export default router

