
import type { PoolClient } from 'pg'

type DemoResource = 'users' | 'tickets' | 'messages'

type DemoQuotaResult =
  | 'allowed'
  | 'limit'
  | 'expired'

const limits: Record<DemoResource, number> = {
  users: 8,
  tickets: 10,
  messages: 50,
}

export async function checkDemoQuota(
  client: PoolClient,
  demoId: string | null,
  resource: DemoResource
): Promise<DemoQuotaResult> {
  // Usuários reais não possuem limites de demonstração.
  if (!demoId) {
    return 'allowed'
  }

  // Bloqueia a demonstração durante a verificação
  // e impede ultrapassar o limite com requisições simultâneas.
  const demoResult = await client.query(
    `
    SELECT id
    FROM demo_environments
    WHERE id = $1
      AND expires_at > NOW()
    FOR UPDATE
    `,
    [demoId]
  )

  if (demoResult.rows.length === 0) {
    return 'expired'
  }

  let countResult

  if (resource === 'users') {
    countResult = await client.query(
      `
      SELECT COUNT(*)::int AS total
      FROM users
      WHERE demo_id = $1
      `,
      [demoId]
    )
  } else if (resource === 'tickets') {
    countResult = await client.query(
      `
      SELECT COUNT(*)::int AS total
      FROM tickets
      WHERE demo_id = $1
      `,
      [demoId]
    )
  } else {
    countResult = await client.query(
      `
      SELECT COUNT(*)::int AS total
      FROM messages m
      INNER JOIN tickets t ON t.id = m.ticket_id
      WHERE t.demo_id = $1
      `,
      [demoId]
    )
  }

  const total = Number(countResult.rows[0].total)

  if (total >= limits[resource]) {
    return 'limit'
  }

  return 'allowed'
}
