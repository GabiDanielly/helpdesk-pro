
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  createTicket,
  getSession,
} from '../services/api'
import './NewTicket.css'

function NewTicket() {
  const currentUser = getSession()?.user

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Computadores e equipamentos')
  const [priority, setPriority] = useState('Média')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const [createdTicketNumber, setCreatedTicketNumber] = useState('')
  const [createdTicketTitle, setCreatedTicketTitle] = useState('')
  const [showModal, setShowModal] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!currentUser) {
      setError('Sua sessão não foi identificada. Faça login novamente.')
      return
    }

    if (!title.trim() || !description.trim()) {
      setError('Preencha todos os campos obrigatórios.')
      return
    }

    const categoryMap: Record<string, string> = {
      'Computadores e equipamentos': 'HARDWARE',
      'Sistemas e aplicativos': 'SOFTWARE',
      'Internet e conectividade': 'NETWORK',
      'Outros problemas': 'OTHER',
    }

    const priorityMap: Record<string, string> = {
      Baixa: 'LOW',
      Média: 'MEDIUM',
      Alta: 'HIGH',
      Urgente: 'URGENT',
    }

    setSubmitting(true)

    try {
      const response = await createTicket({
        title: title.trim(),
        description: description.trim(),
        category: categoryMap[category],
        priority: priorityMap[priority],
      })

      setCreatedTicketNumber(response.ticket.ticket_number)
      setCreatedTicketTitle(response.ticket.title)
      setShowModal(true)

      setTitle('')
      setDescription('')
      setCategory('Computadores e equipamentos')
      setPriority('Média')
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar o chamado.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="page-content new-ticket-page">
      <header className="page-header">
        <h1>Novo chamado</h1>
        <p>
          Preencha as informações para registrar uma solicitação de suporte.
        </p>
      </header>

      <section className="ticket-form-panel">
        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>Solicitante</label>

            <div className="requester-display">
              <strong>{currentUser?.name || 'Usuário não identificado'}</strong>
              <span>{currentUser?.email}</span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="title">Título do chamado</label>
            <input
              id="title"
              type="text"
              placeholder="Ex.: Computador não liga"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Categoria</label>
              <select
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option>Computadores e equipamentos</option>
                <option>Sistemas e aplicativos</option>
                <option>Internet e conectividade</option>
                <option>Outros problemas</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="priority">Prioridade</label>
              <select
                id="priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
              >
                <option>Baixa</option>
                <option>Média</option>
                <option>Alta</option>
                <option>Urgente</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Descrição</label>
            <textarea
              id="description"
              rows={6}
              placeholder="Descreva o problema e informe os detalhes necessários..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button
              type="submit"
              disabled={submitting || !currentUser}
            >
              {submitting ? 'Registrando...' : 'Registrar chamado'}
            </button>
          </div>

        </form>
      </section>

      {showModal && (
        <div className="modal-overlay">
          <div className="success-modal" role="dialog" aria-modal="true">
            <div className="success-icon">✓</div>

            <h2>Chamado aberto com sucesso!</h2>

            <p className="modal-description">
              Sua solicitação foi registrada e já está disponível
              para acompanhamento.
            </p>

            <div className="modal-ticket-info">
              <span>{createdTicketNumber}</span>
              <strong>{createdTicketTitle}</strong>
              <span className="modal-status">Aberto</span>
            </div>

            <Link to="/chamados" className="modal-primary-button">
              Ver chamados
            </Link>

            <button
              type="button"
              className="modal-secondary-button"
              onClick={() => setShowModal(false)}
            >
              Abrir outro chamado
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

export default NewTicket
