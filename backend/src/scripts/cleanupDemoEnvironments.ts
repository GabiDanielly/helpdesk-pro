
import { pool } from '../config/database'

export async function cleanupDemoEnvironments(): Promise<number> {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const environmentsResult = await client.query(`
      SELECT id
      FROM demo_environments
      WHERE expires_at <= NOW()
      FOR UPDATE SKIP LOCKED
    `)

    const demoIds = environmentsResult.rows.map((row) => row.id)

    if (demoIds.length === 0) {
      await client.query('COMMIT')
      return 0
    }

    await client.query(`
      DELETE FROM messages
      WHERE ticket_id IN (
        SELECT id FROM tickets WHERE demo_id = ANY($1::uuid[])
      )
      OR sender_id IN (
        SELECT id FROM users WHERE demo_id = ANY($1::uuid[])
      )
    `, [demoIds])

    await client.query(`
      DELETE FROM ticket_history
      WHERE ticket_id IN (
        SELECT id FROM tickets WHERE demo_id = ANY($1::uuid[])
      )
      OR changed_by IN (
        SELECT id FROM users WHERE demo_id = ANY($1::uuid[])
      )
    `, [demoIds])

    await client.query(`
      DELETE FROM ticket_cancellation_requests
      WHERE ticket_id IN (
        SELECT id FROM tickets WHERE demo_id = ANY($1::uuid[])
      )
      OR requested_by IN (
        SELECT id FROM users WHERE demo_id = ANY($1::uuid[])
      )
      OR reviewed_by IN (
        SELECT id FROM users WHERE demo_id = ANY($1::uuid[])
      )
    `, [demoIds])

    await client.query(`
      DELETE FROM tickets
      WHERE demo_id = ANY($1::uuid[])
    `, [demoIds])

    await client.query(`
      DELETE FROM users
      WHERE demo_id = ANY($1::uuid[])
    `, [demoIds])

    const deleted = await client.query(`
      DELETE FROM demo_environments
      WHERE id = ANY($1::uuid[])
    `, [demoIds])

    await client.query('COMMIT')

    return deleted.rowCount ?? 0
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

