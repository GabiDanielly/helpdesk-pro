
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getTickets, formatTicket } from '../services/api'
import type { ApiTicket } from '../services/api'
import './Tickets.css'

type TicketView = 'ativos' | 'resolvidos' | 'cancelados'

function Tickets() {
  const [searchParams] = useSearchParams()

  const initialView = searchParams.get('view')
  const initialStatus = searchParams.get('status')

  const validViews: TicketView[] = [
    'ativos',
    'resolvidos',
    'cancelados',
  ]

  const [tickets, setTickets] = useState<ApiTicket[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(
    initialStatus || 'Todos'
  )
  const [ticketView, setTicketView] = useState<TicketView>(
    validViews.includes(initialView as TicketView)
      ? (initialView as TicketView)
      : 'ativos'
  )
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

  const resolvedTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Resolvido'
  )

  const cancelledTickets = formattedTickets.filter(
    (ticket) => ticket.status === 'Cancelado'
  )

  const currentTickets =
    ticketView === 'ativos'
      ? activeTickets
      : ticketView === 'resolvidos'
        ? resolvedTickets
        : cancelledTickets

  const filteredTickets = currentTickets.filter((ticket) => {
    const searchTerm = search.toLowerCase()

    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm) ||
      ticket.ticketNumber.toLowerCase().includes(searchTerm) ||
      ticket.user.toLowerCase().includes(searchTerm)

    const matchesStatus =
      ticketView !== 'ativos' ||
      statusFilter === 'Todos' ||
      ticket.status === statusFilter

    return matchesSearch && matchesStatus
  })

  function changeView(view: TicketView) {
    setTicketView(view)
    setStatusFilter('Todos')
    setSearch('')
  }

  return (
    <main className="page-content tickets-page">
      <header className="page-header">
        <div>
          <h1>Chamados</h1>
          <p>Gerencie e acompanhe as solicitações de suporte.</p>
        </div>
      </header>

      <section className="tickets-panel">
        <div className="tickets-tabs">
          <button
            type="button"
            className={ticketView === 'ativos' ? 'active' : ''}
            onClick={() => changeView('ativos')}
          >
            Chamados ativos ({activeTickets.length})
          </button>

          <button
            type="button"
            className={ticketView === 'resolvidos' ? 'active' : ''}
            onClick={() => changeView('resolvidos')}
          >
            Resolvidos ({resolvedTickets.length})
          </button>

          <button
            type="button"
            className={ticketView === 'cancelados' ? 'active' : ''}
            onClick={() => changeView('cancelados')}
          >
            Cancelados ({cancelledTickets.length})
          </button>
        </div>

        <div className="tickets-toolbar">
          <input
            type="search"
            placeholder="Buscar por chamado, título ou solicitante..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {ticketView === 'ativos' && (
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>Todos</option>
              <option>Aberto</option>
              <option>Em andamento</option>
              <option>Aguardando solicitante</option>
            </select>
          )}
        </div>

        <div className="table-container">
          {loading ? (
            <p>Carregando chamados...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Chamado</th>
                  <th>Título</th>
                  <th>Solicitante</th>
                  <th>Categoria</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <Link
                        to={`/chamados/${ticket.id}`}
                        className="ticket-link ticket-number-link"
                      >
                        {ticket.ticketNumber}
                      </Link>
                    </td>

                    <td>
                      <Link
                        to={`/chamados/${ticket.id}`}
                        className="ticket-link ticket-title-link"
                      >
                        {ticket.title}
                      </Link>
                    </td>

                    <td>{ticket.user}</td>
                    <td>{ticket.category}</td>

                    <td>
                      <span
                        className={`priority-badge ${ticket.priority.toLowerCase()}`}
                      >
                        {ticket.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status-badge ${
                          ticket.status === 'Em andamento'
                            ? 'in-progress'
                            : ticket.status === 'Resolvido'
                              ? 'resolved'
                              : ticket.status === 'Aguardando solicitante'
                                ? 'waiting'
                                : ticket.status === 'Cancelado'
                                  ? 'cancelled'
                                  : 'open'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="empty-results">
                      {ticketView === 'resolvidos'
                        ? 'Nenhum chamado resolvido encontrado.'
                        : ticketView === 'cancelados'
                          ? 'Nenhum chamado cancelado encontrado.'
                          : 'Nenhum chamado ativo encontrado.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="tickets-footer">
          Exibindo {filteredTickets.length} de {currentTickets.length} chamados
        </div>
      </section>
    </main>
  )
}

export default Tickets
