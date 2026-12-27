
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  getTicketById,
  updateTicket,
  sendTicketMessage,
  getSession,
  statusToApi,
  priorityToApi,
  translateCategory,
  requestTicketCancellation,
  translateCancellationStatus,
} from '../services/api'
import type { ApiTicketDetails } from '../services/api'
import './TicketDetails.css'

function translateHistoryValue(value: string | null) {
  if (!value) return '—'

  const translations: Record<string, string> = {
    OPEN: 'Aberto',
    IN_PROGRESS: 'Em andamento',
    WAITING_USER: 'Aguardando solicitante',
    RESOLVED: 'Resolvido',
    CANCELLED: 'Cancelado',
    LOW: 'Baixa',
    MEDIUM: 'Média',
    HIGH: 'Alta',
    URGENT: 'Urgente',
    PENDING: 'Pendente',
    APPROVED: 'Aprovado',
    REJECTED: 'Recusado',
  }

  return translations[value] || value
}

function translateRole(role: string) {
  const roles: Record<string, string> = {
    ADMIN: 'Administrador',
    SUPPORT: 'Suporte',
    REQUESTER: 'Solicitante',
  }

  return roles[role] || role
}

function TicketDetails() {
  const { id } = useParams()

  const currentUser = getSession()?.user
  const canManage =
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'SUPPORT'

  const isRequester = currentUser?.role === 'REQUESTER'

  const [ticket, setTicket] = useState<ApiTicketDetails | null>(null)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [messageText, setMessageText] = useState('')
  const [cancellationReason, setCancellationReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [requestingCancellation, setRequestingCancellation] = useState(false)
  const [error, setError] = useState('')

  async function loadTicket() {
    if (!id) return

    const data = await getTicketById(id)
    setTicket(data)

    const statuses: Record<string, string> = {
      OPEN: 'Aberto',
      IN_PROGRESS: 'Em andamento',
      WAITING_USER: 'Aguardando solicitante',
      RESOLVED: 'Resolvido',
      CANCELLED: 'Cancelado',
    }

    const priorities: Record<string, string> = {
      LOW: 'Baixa',
      MEDIUM: 'Média',
      HIGH: 'Alta',
      URGENT: 'Urgente',
    }

    setStatus(statuses[data.status] || data.status)
    setPriority(priorities[data.priority] || data.priority)
  }

  useEffect(() => {
    async function initialize() {
      try {
        await loadTicket()
      } catch (error) {
        console.error(error)
        setError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar o chamado.'
        )
      } finally {
        setLoading(false)
      }
    }

    initialize()
  }, [id])

  async function handleSave() {
    if (!ticket || !currentUser || !canManage) return

    if (ticket.status === 'CANCELLED') {
      alert('Chamados cancelados não podem ser alterados.')
      return
    }

    const newStatus = statusToApi(status)
    const newPriority = priorityToApi(priority)

    if (
      newStatus === ticket.status &&
      newPriority === ticket.priority
    ) {
      alert('Nenhuma alteração foi realizada.')
      return
    }

    try {
      setSaving(true)

      await updateTicket(ticket.id, {
        status: newStatus,
        priority: newPriority,
        changedBy: String(currentUser.id),
      })

      await loadTicket()
      alert('Chamado atualizado com sucesso!')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Erro ao atualizar chamado.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleSendMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    const content = messageText.trim()

    if (!content || !ticket || !currentUser) return

    try {
      await sendTicketMessage(ticket.id, {
        senderId: String(currentUser.id),
        content,
      })

      setMessageText('')
      await loadTicket()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Erro ao enviar mensagem.'
      )
    }
  }

  async function handleCancellationRequest(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!ticket || !isRequester) return

    const reason = cancellationReason.trim()

    if (!reason) {
      alert('Informe o motivo do cancelamento.')
      return
    }

    try {
      setRequestingCancellation(true)

      await requestTicketCancellation(ticket.id, reason)

      setCancellationReason('')
      await loadTicket()

      alert('Solicitação de cancelamento enviada com sucesso!')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível solicitar o cancelamento.'
      )
    } finally {
      setRequestingCancellation(false)
    }
  }

  if (loading) {
    return (
      <main className="page-content">
        <p>Carregando chamado...</p>
      </main>
    )
  }

  if (error || !ticket) {
    return (
      <main className="page-content">
        <h1>Não foi possível carregar o chamado</h1>
        <p>{error || 'Chamado não encontrado.'}</p>
        <Link to="/chamados">Voltar para chamados</Link>
      </main>
    )
  }

  const history = ticket.history ?? []
  const messages = ticket.messages ?? []
  const cancellationRequests = ticket.cancellationRequests ?? []

  const pendingCancellation = cancellationRequests.some(
    (request) => request.status === 'PENDING'
  )

  isRequester &&
    ticket.status !== 'RESOLVED' &&
    ticket.status !== 'CANCELLED' &&
    !pendingCancellation

  const isCancelled = ticket.status === 'CANCELLED'

  return (
    <main className="page-content ticket-details-page">
      <Link to="/chamados" className="back-link">
        ← Voltar para chamados
      </Link>

      <header className="details-header">
        <div>
          <span className="ticket-number">
            CHAMADO #{ticket.ticketNumber}
          </span>

          <h1>{ticket.title}</h1>

          <p>
            Visualize as informações e acompanhe a solicitação.
          </p>
        </div>

        <span
          className={`status-badge ${status === 'Em andamento'
              ? 'in-progress'
              : status === 'Resolvido'
                ? 'resolved'
                : status === 'Cancelado'
                  ? 'cancelled'
                  : status === 'Aguardando solicitante'
                    ? 'waiting'
                    : 'open'
            }`}
        >
          {status}
        </span>
      </header>

      <section className="details-grid">
        <article className="details-card">
          <h3>Informações do chamado</h3>

          <div className="detail-item">
            <span>Solicitante</span>
            <strong>{ticket.user}</strong>
          </div>

          <div className="detail-item">
            <span>Categoria</span>
            <strong>{translateCategory(ticket.category)}</strong>
          </div>

          <div className="detail-item">
            <span>Prioridade</span>

            {canManage && !isCancelled ? (
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
              >
                <option>Baixa</option>
                <option>Média</option>
                <option>Alta</option>
                <option>Urgente</option>
              </select>
            ) : (
              <strong>{priority}</strong>
            )}
          </div>

          <div className="detail-item">
            <span>Status</span>

            {canManage && !isCancelled ? (
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option>Aberto</option>
                <option>Em andamento</option>
                <option>Aguardando solicitante</option>
                <option>Resolvido</option>
              </select>
            ) : (
              <strong>{status}</strong>
            )}
          </div>
        </article>

        <article className="details-card description-card">
          <h3>Descrição do problema</h3>
          <p>{ticket.description}</p>
        </article>
      </section>

      {canManage && !isCancelled && (
        <div className="details-actions">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      )}

      {isRequester && (
        <section className="details-card cancellation-card">
          <h3>Solicitação de cancelamento</h3>

          {isCancelled ? (
            <p>Este chamado foi cancelado.</p>
          ) : ticket.status === 'RESOLVED' ? (
            <p>
              Este chamado já foi resolvido e não precisa de
              solicitação de cancelamento.
            </p>
          ) : pendingCancellation ? (
            <p>
              Sua solicitação está aguardando análise da equipe
              de suporte.
            </p>
          ) : (
            <>
              <p>
                Se não precisar mais do atendimento, você pode
                solicitar o cancelamento deste chamado.
              </p>

              <form
                className="cancellation-form"
                onSubmit={handleCancellationRequest}
              >
                <label htmlFor="cancellationReason">
                  Motivo da solicitação
                </label>

                <textarea
                  id="cancellationReason"
                  rows={4}
                  maxLength={2000}
                  placeholder="Explique por que deseja cancelar este chamado..."
                  value={cancellationReason}
                  onChange={(event) =>
                    setCancellationReason(event.target.value)
                  }
                />

                <button
                  type="submit"
                  disabled={
                    requestingCancellation ||
                    !cancellationReason.trim()
                  }
                >
                  {requestingCancellation
                    ? 'Enviando solicitação...'
                    : 'Solicitar cancelamento'}
                </button>
              </form>
            </>
          )}

          {cancellationRequests.length > 0 && (
            <div className="cancellation-history">
              <h4>Histórico de solicitações</h4>

              {cancellationRequests.map((request) => (
                <div
                  className="cancellation-item"
                  key={request.id}
                >
                  <strong>
                    {translateCancellationStatus(request.status)}
                  </strong>

                  <p>
                    <b>Motivo:</b> {request.reason}
                  </p>

                  {request.reviewNote && (
                    <p>
                      <b>Resposta da equipe:</b>{' '}
                      {request.reviewNote}
                    </p>
                  )}

                  <small>
                    Solicitado em{' '}
                    {new Date(request.createdAt).toLocaleString('pt-BR')}
                  </small>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {canManage && cancellationRequests.length > 0 && (
        <section className="details-card cancellation-history">
          <h3>Solicitações de cancelamento</h3>

          {cancellationRequests.map((request) => (
            <div className="cancellation-item" key={request.id}>
              <strong>
                {translateCancellationStatus(request.status)}
              </strong>

              <p>
                <b>Motivo do solicitante:</b> {request.reason}
              </p>

              {request.reviewNote && (
                <p>
                  <b>Observação da análise:</b> {request.reviewNote}
                </p>
              )}

              <small>
                {new Date(request.createdAt).toLocaleString('pt-BR')}
              </small>
            </div>
          ))}
        </section>
      )}

      <section className="details-card history-card">
        <h3>Histórico de atualizações</h3>

        {history.length === 0 ? (
          <p>Nenhuma atualização registrada ainda.</p>
        ) : (
          history.map((entry) => (
            <div className="history-item" key={entry.id}>
              <span className="history-dot"></span>

              <div>
                <strong>
                  {entry.action === 'STATUS'
                    ? 'Status alterado'
                    : entry.action === 'PRIORITY'
                      ? 'Prioridade alterada'
                      : entry.action === 'CANCELLATION'
                        ? 'Solicitação de cancelamento'
                        : entry.action}
                </strong>

                <p>
                  {translateHistoryValue(entry.oldValue)} →{' '}
                  {translateHistoryValue(entry.newValue)}
                </p>

                <span className="history-meta">
                  {entry.user} •{' '}
                  {new Date(entry.date).toLocaleString('pt-BR')}
                </span>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="details-card conversation-card">
        <h3>Mensagens do chamado</h3>

        <div className="messages-list">
          {messages.length === 0 ? (
            <p className="empty-messages">
              Nenhuma mensagem enviada ainda.
            </p>
          ) : (
            messages.map((message) => (
              <div className="message-item" key={message.id}>
                <div className="message-header">
                  <strong>{message.author}</strong>
                  <span>{translateRole(message.role)}</span>
                </div>

                <p>{message.text}</p>

                <small>
                  {new Date(message.date).toLocaleString('pt-BR')}
                </small>
              </div>
            ))
          )}
        </div>

        {ticket.status !== 'RESOLVED' &&
          ticket.status !== 'CANCELLED' && (
            <form
              className="message-form"
              onSubmit={handleSendMessage}
            >
              <label htmlFor="messageText">
                Nova mensagem
              </label>

              <textarea
                id="messageText"
                rows={4}
                placeholder="Escreva sua mensagem..."
                value={messageText}
                onChange={(event) =>
                  setMessageText(event.target.value)
                }
              />

              <button
                type="submit"
                disabled={!messageText.trim()}
              >
                Enviar mensagem
              </button>
            </form>
          )}
      </section>
    </main>
  )
}

export default TicketDetails
