
import { useEffect, useState } from 'react'
import {
  getPendingCancellationRequests,
  reviewCancellationRequest,
} from '../services/api'
import type { PendingCancellationRequest } from '../services/api'
import './CancellationRequests.css'

function CancellationRequests() {
  const [requests, setRequests] = useState<PendingCancellationRequest[]>([])
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadRequests() {
    try {
      setError('')
      const data = await getPendingCancellationRequests()
      setRequests(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as solicitações.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function handleReview(
    request: PendingCancellationRequest,
    decision: 'APPROVED' | 'REJECTED'
  ) {
    const reviewNote = notes[request.id]?.trim() || ''

    if (decision === 'REJECTED' && !reviewNote) {
      setError('Informe o motivo da recusa.')
      return
    }

    try {
      setProcessingId(request.id)
      setError('')
      setSuccess('')

      await reviewCancellationRequest(
        request.ticketId,
        request.id,
        decision,
        reviewNote
      )

      setSuccess(
        decision === 'APPROVED'
          ? `Solicitação do chamado ${request.ticketNumber} aprovada.`
          : `Solicitação do chamado ${request.ticketNumber} recusada.`
      )

      setRequests((current) =>
        current.filter((item) => item.id !== request.id)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a solicitação.'
      )
    } finally {
      setProcessingId('')
    }
  }

  return (
    <main className="page-content cancellation-page">
      <header className="page-header">
        <div>
          <h1>Solicitações de cancelamento</h1>
          <p>
            Analise os pedidos de cancelamento enviados pelos solicitantes.
          </p>
        </div>
      </header>

      <section className="cancellation-panel">
        <div className="cancellation-panel-header">
          <div>
            <h2>Solicitações pendentes</h2>
            <p>
              {requests.length} solicitação(ões) aguardando análise.
            </p>
          </div>
        </div>

        {error && (
          <div className="cancellation-alert error">
            {error}
          </div>
        )}

        {success && (
          <div className="cancellation-alert success">
            {success}
          </div>
        )}

        {loading ? (
          <p className="cancellation-empty">Carregando solicitações...</p>
        ) : requests.length === 0 ? (
          <div className="cancellation-empty">
            <h3>Nenhuma solicitação pendente</h3>
            <p>
              Quando um solicitante pedir o cancelamento de um chamado,
              a solicitação aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="cancellation-request-list">
            {requests.map((request) => (
              <article className="cancellation-request-card" key={request.id}>
                <div className="cancellation-request-header">
                  <div>
                    <span className="cancellation-ticket-number">
                      {request.ticketNumber}
                    </span>
                    <h3>{request.ticketTitle}</h3>
                  </div>

                  <span className="cancellation-status pending">
                    Pendente
                  </span>
                </div>

                <div className="cancellation-request-info">
                  <p>
                    <strong>Solicitante:</strong> {request.requestedBy}
                  </p>

                  <p>
                    <strong>Status atual:</strong> {request.ticketStatus}
                  </p>

                  <p>
                    <strong>Data da solicitação:</strong>{' '}
                    {new Date(request.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>

                <div className="cancellation-reason">
                  <strong>Motivo do cancelamento</strong>
                  <p>{request.reason}</p>
                </div>

                <div className="cancellation-review">
                  <label htmlFor={`note-${request.id}`}>
                    Observação da análise
                  </label>

                  <textarea
                    id={`note-${request.id}`}
                    placeholder="Informe uma observação. Para recusar, este campo é obrigatório."
                    value={notes[request.id] || ''}
                    onChange={(event) =>
                      setNotes((current) => ({
                        ...current,
                        [request.id]: event.target.value,
                      }))
                    }
                    disabled={processingId === request.id}
                  />

                  <div className="cancellation-actions">
                    <button
                      type="button"
                      className="approve-button"
                      disabled={processingId === request.id}
                      onClick={() => handleReview(request, 'APPROVED')}
                    >
                      {processingId === request.id
                        ? 'Processando...'
                        : 'Aprovar cancelamento'}
                    </button>

                    <button
                      type="button"
                      className="reject-button"
                      disabled={processingId === request.id}
                      onClick={() => handleReview(request, 'REJECTED')}
                    >
                      Recusar solicitação
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default CancellationRequests
