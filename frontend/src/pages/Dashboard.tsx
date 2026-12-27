
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getTickets,
  formatTicket,
  getSession,
  type ApiTicket,
} from '../services/api'
import './Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()
  const currentUser = getSession()?.user
  const isRequester = currentUser?.role === 'REQUESTER'

  const [tickets, setTickets] = useState<ApiTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTickets() {
      try {
        const data = await getTickets()
        setTickets(data)
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os chamados.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadTickets()
  }, [])

  const formattedTickets = tickets.map(formatTicket)

  const activeTickets = formattedTickets.filter(
    (ticket) =>
      ticket.status !== 'Resolvido' &&
      ticket.status !== 'Cancelado'
  )

  const openTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Aberto'
  )

  const inProgressTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Em andamento'
  )

  const waitingTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Aguardando solicitante'
  )

  const resolvedTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Resolvido'
  )

  const cancelledTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Cancelado'
  )

  const latestTicket = [...tickets]
    .sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt).getTime()
      const dateB = new Date(b.updatedAt || b.createdAt).getTime()
      return dateB - dateA
    })[0]

  const formattedLatestTicket = latestTicket
    ? formatTicket(latestTicket)
    : null

  function openTicketsView(view: string) {
    navigate(`/chamados?view=${view}`)
  }

  function openStatusFilter(status: string) {
    navigate(`/chamados?status=${encodeURIComponent(status)}`)
  }

  return (
    <main className="dashboard-content">
      <header className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>
            {isRequester
              ? 'Acompanhe suas solicitações de suporte.'
              : 'Visão geral da operação de suporte.'}
          </p>
        </div>
      </header>

      <section className="dashboard-welcome">
        <h2>
          Olá, {currentUser?.name?.split(' ')[0] || 'usuário'}!
        </h2>

        <p>
          {isRequester
            ? 'Confira a situação dos seus chamados e acompanhe as atualizações.'
            : 'Veja o que precisa de atenção na operação de suporte.'}
        </p>
      </section>

      {loading ? (
        <p>Carregando informações do Dashboard...</p>
      ) : error ? (
        <p className="dashboard-error">{error}</p>
      ) : (
        <>
          {isRequester ? (
            <>
              <section className="stats-grid">
                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openTicketsView('ativos')}
                >
                  <span>Meus chamados ativos</span>
                  <h2 className="blue">{activeTickets.length}</h2>
                 
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() =>
                    openStatusFilter('Aguardando solicitante')
                  }
                >
                  <span>Aguardando minha resposta</span>
                  <h2 className="orange">{waitingTickets.length}</h2>
                  
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() =>
                    openStatusFilter('Em andamento')
                  }
                >
                  <span>Em atendimento</span>
                  <h2 className="purple">{inProgressTickets.length}</h2>
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openTicketsView('resolvidos')}
                >
                  <span>Resolvidos</span>
                  <h2 className="green">{resolvedTickets.length}</h2>
                  
                </button>
              </section>

              <section className="dashboard-action">
                <div>
                  <h2>Precisa de suporte?</h2>
                  <p>
                    Abra um novo chamado para solicitar ajuda à equipe de TI.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/novo-chamado')}
                >
                  + Abrir novo chamado
                </button>
              </section>
            </>
          ) : (
            <>
              <section className="stats-grid">
                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openStatusFilter('Aberto')}
                >
                  <span>Chamados abertos</span>
                  <h2 className="orange">{openTickets.length}</h2>
                  <small>Ver chamados →</small>
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openStatusFilter('Em andamento')}
                >
                  <span>Em andamento</span>
                  <h2 className="purple">{inProgressTickets.length}</h2>
                  <small>Ver chamados →</small>
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openTicketsView('resolvidos')}
                >
                  <span>Resolvidos</span>
                  <h2 className="green">{resolvedTickets.length}</h2>
                  <small>Ver histórico →</small>
                </button>

                <button
                  type="button"
                  className="stat-card stat-card-button"
                  onClick={() => openTicketsView('cancelados')}
                >
                  <span>Cancelados</span>
                  <h2 className="red">{cancelledTickets.length}</h2>
                  <small>Ver chamados →</small>
                </button>
              </section>

              <section className="dashboard-attention">
                <div className="section-header">
                  <div>
                    <h2>Atenção da equipe</h2>
                    <p>Chamados que podem exigir acompanhamento.</p>
                  </div>
                </div>

                <div className="attention-items">
                  <button
                    type="button"
                    className="attention-item"
                    onClick={() => openStatusFilter('Aberto')}
                  >
                    <span className="attention-indicator orange-bg" />
                    <span>
                      <strong>{openTickets.length} chamados abertos</strong>
                      <small>Aguardando início do atendimento</small>
                    </span>
                    <span className="attention-arrow">→</span>
                  </button>

                  <button
                    type="button"
                    className="attention-item"
                    onClick={() =>
                      openStatusFilter('Aguardando solicitante')
                    }
                  >
                    <span className="attention-indicator purple-bg" />
                    <span>
                      <strong>{waitingTickets.length} aguardando solicitante</strong>
                      <small>Dependem de retorno do usuário</small>
                    </span>
                    <span className="attention-arrow">→</span>
                  </button>
                </div>
              </section>
            </>
          )}

          <section className="dashboard-latest">
            <div className="section-header">
              <div>
                <h2>Última atualização</h2>
                <p>Chamado atualizado mais recentemente.</p>
              </div>
            </div>

            {formattedLatestTicket ? (
              <button
                type="button"
                className="latest-ticket"
                onClick={() =>
                  navigate(`/chamados/${latestTicket.id}`)
                }
              >
                <div>
                  <span className="latest-ticket-number">
                    {formattedLatestTicket.ticketNumber}
                  </span>
                  <strong>{formattedLatestTicket.title}</strong>
                  <small>
                    {formattedLatestTicket.user}
                  </small>
                </div>

                <div className="latest-ticket-status">
                  <span className={`status-badge ${
                    formattedLatestTicket.status === 'Em andamento'
                      ? 'in-progress'
                      : formattedLatestTicket.status === 'Resolvido'
                        ? 'resolved'
                        : formattedLatestTicket.status === 'Aguardando solicitante'
                          ? 'waiting'
                          : formattedLatestTicket.status === 'Cancelado'
                            ? 'cancelled'
                            : 'open'
                  }`}>
                    {formattedLatestTicket.status}
                  </span>
                  <span className="attention-arrow">→</span>
                </div>
              </button>
            ) : (
              <p className="dashboard-empty">
                Nenhum chamado registrado até o momento.
              </p>
            )}
          </section>

          <div className="dashboard-total">
            Total de chamados: <strong>{tickets.length}</strong>
            {' '}({cancelledTickets.length} cancelados)
          </div>
        </>
      )}
    </main>
  )
}

export default Dashboard

