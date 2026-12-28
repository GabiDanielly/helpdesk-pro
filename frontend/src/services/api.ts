
const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// ==============================
// AUTENTICAÇÃO E SESSÃO
// ==============================

export type AuthUser = {
  id: string
  name: string
  email: string
  role: 'ADMIN' | 'SUPPORT' | 'REQUESTER'
}

export type AuthSession = {
  token: string
  user: AuthUser
}

const TOKEN_KEY = 'helpdesk_token'
const USER_KEY = 'helpdesk_user'
const DEMO_ACCESS_KEY = 'helpdesk_demo_access_key'

export function getSession(): AuthSession | null {
  const token = localStorage.getItem(TOKEN_KEY)
  const user = localStorage.getItem(USER_KEY)

  if (!token || !user) return null

  try {
    return {
      token,
      user: JSON.parse(user) as AuthUser,
    }
  } catch {
    logout()
    return null
  }
}

export async function validateSession(): Promise<AuthUser | null> {
  const session = getSession()

  if (!session) return null

  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    })

    if (!response.ok) {
      logout()
      return null
    }

    const data = await response.json()

    return data.user as AuthUser
  } catch {
    return null
  }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

function saveSession(data: {
  token: string
  user: AuthUser
}) {
  localStorage.setItem(TOKEN_KEY, data.token)
  localStorage.setItem(USER_KEY, JSON.stringify(data.user))
}

export async function login(email: string, password: string) {
  const data = await request<{
    status: string
    message: string
    token: string
    user: AuthUser
  }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })

  saveSession(data)
  return data
}

export async function loginDemo(
  role: 'ADMIN' | 'SUPPORT' | 'REQUESTER'
) {
  const demoAccessKey = localStorage.getItem(DEMO_ACCESS_KEY)

  const data = await request<{
    status: string
    message: string
    token: string
    user: AuthUser
    demoAccessKey?: string
  }>('/auth/login-demo', {
    method: 'POST',
    body: JSON.stringify({
      role,
      demoAccessKey: demoAccessKey || undefined,
    }),
  })

  saveSession(data)

  if (data.demoAccessKey) {
    localStorage.setItem(DEMO_ACCESS_KEY, data.demoAccessKey)
  }

  return data
}

// ==============================
// ALTERAR A PRÓPRIA SENHA
// ==============================

export async function changePassword(data: {
  currentPassword: string
  newPassword: string
}) {
  return request<{
    status: string
    message: string
  }>('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// ==============================
// TIPOS
// ==============================

export type ApiUser = {
  id: string
  name: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

export type ApiTicket = {
  id: string
  ticketNumber: string
  title: string
  description: string
  status: string
  priority: string
  category: string
  user: string
  assignedTo: string | null
  createdAt: string
  updatedAt: string
}

export type NewTicketData = {
  title: string
  description: string
  category: string
  priority: string
  createdBy?: string
}

export type NewUserData = {
  name: string
  email: string
  password: string
  role: string
}

export type UpdateUserData = {
  name: string
  email: string
  role: string
  isActive: boolean
}

export type ApiTicketMessage = {
  id: string
  text: string
  author: string
  role: string
  date: string
}

export type ApiTicketHistory = {
  id: string
  action: string
  oldValue: string | null
  newValue: string | null
  user: string
  date: string
}

// ==============================
// SOLICITAÇÕES DE CANCELAMENTO
// ==============================

export type CancellationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'

export type ApiCancellationRequest = {
  id: string
  reason: string
  status: CancellationStatus
  reviewNote: string | null
  createdAt: string
  reviewedAt: string | null
  requestedBy: string
  reviewedBy: string | null
}

export type PendingCancellationRequest = {
  id: string
  ticketId: string
  reason: string
  status: CancellationStatus
  createdAt: string
  ticketNumber: string
  ticketTitle: string
  ticketStatus: string
  requestedBy: string
}

export type ApiTicketDetails = ApiTicket & {
  createdBy: string
  history: ApiTicketHistory[]
  messages: ApiTicketMessage[]
  cancellationRequests: ApiCancellationRequest[]
}

// ==============================
// FUNÇÃO BASE DE REQUISIÇÕES
// ==============================

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  let data: any = null

  try {
    const text = await response.text()
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (
    response.status === 401 &&
    endpoint !== '/auth/login'
  ) {
    logout()
    window.location.href = '/login'
  }

  if (
    response.status === 410 &&
    endpoint === '/auth/login-demo'
  ) {
    logout()
    localStorage.removeItem(DEMO_ACCESS_KEY)
    window.location.href = '/login'
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      `Erro na requisição. Código: ${response.status}`
    )
  }

  return data as T
}

// ==============================
// TRADUÇÕES
// ==============================

export function translateStatus(status: string) {
  const statuses: Record<string, string> = {
    OPEN: 'Aberto',
    IN_PROGRESS: 'Em andamento',
    WAITING_USER: 'Aguardando solicitante',
    RESOLVED: 'Resolvido',
    CANCELLED: 'Cancelado',
  }

  return statuses[status] || status
}

export function translatePriority(priority: string) {
  const priorities: Record<string, string> = {
    LOW: 'Baixa',
    MEDIUM: 'Média',
    HIGH: 'Alta',
    URGENT: 'Urgente',
  }

  return priorities[priority] || priority
}

export function translateCategory(category: string) {
  const categories: Record<string, string> = {
    HARDWARE: 'Computadores e equipamentos',
    SOFTWARE: 'Sistemas e aplicativos',
    NETWORK: 'Internet e conectividade',
    OTHER: 'Outros problemas',
  }

  return categories[category] || category
}

export function translateCancellationStatus(status: string) {
  const statuses: Record<string, string> = {
    PENDING: 'Pendente',
    APPROVED: 'Aprovado',
    REJECTED: 'Recusado',
  }

  return statuses[status] || status
}

// ==============================
// USUÁRIOS
// ==============================

export async function getUsers(): Promise<ApiUser[]> {
  const data = await request<{ users: ApiUser[] }>('/users')
  return data.users
}

export async function createUser(user: NewUserData) {
  return request<{
    status: string
    message: string
    user: ApiUser
  }>('/users', {
    method: 'POST',
    body: JSON.stringify(user),
  })
}

export async function updateUser(
  id: string,
  user: UpdateUserData
) {
  return request<{
    status: string
    message: string
    user: ApiUser
  }>(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(user),
  })
}

// ==============================
// REDEFINIR SENHA DE OUTRO USUÁRIO
// ==============================

export async function resetUserPassword(
  id: string,
  data: {
    newPassword: string
    confirmPassword: string
  }
) {
  return request<{
    status: string
    message: string
  }>(`/users/${id}/reset-password`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// ==============================
// CHAMADOS
// ==============================

export async function getTickets(): Promise<ApiTicket[]> {
  const data = await request<{ tickets: ApiTicket[] }>('/tickets')
  return data.tickets
}

export async function createTicket(ticket: NewTicketData) {
  const { createdBy, ...ticketData } = ticket

  return request<{
    status: string
    message: string
    ticket: {
      id: string
      ticket_number: string
      title: string
    }
  }>('/tickets', {
    method: 'POST',
    body: JSON.stringify(ticketData),
  })
}

export function formatTicket(ticket: ApiTicket) {
  return {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    user: ticket.user,
    category: translateCategory(ticket.category),
    priority: translatePriority(ticket.priority),
    status: translateStatus(ticket.status),
    description: ticket.description,
  }
}

// ==============================
// DETALHES DO CHAMADO
// ==============================

export async function getTicketById(
  id: string
): Promise<ApiTicketDetails> {
  const data = await request<{ ticket: ApiTicketDetails }>(
    `/tickets/${id}`
  )

  return data.ticket
}

export async function updateTicket(
  id: string,
  data: {
    status?: string
    priority?: string
    changedBy?: string
  }
) {
  const { changedBy, ...ticketData } = data

  return request(`/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(ticketData),
  })
}

export async function sendTicketMessage(
  id: string,
  data: {
    senderId?: string
    content: string
  }
) {
  return request(`/tickets/${id}/messages`, {
    method: 'POST',
    body: JSON.stringify({
      content: data.content,
    }),
  })
}

// ==============================
// SOLICITAR CANCELAMENTO
// ==============================

export async function requestTicketCancellation(
  ticketId: string,
  reason: string
) {
  return request<{
    status: string
    message: string
    request: {
      id: string
      ticketId: string
      reason: string
      status: CancellationStatus
      createdAt: string
    }
  }>(`/tickets/${ticketId}/cancellation-requests`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

// ==============================
// CONSULTAR SOLICITAÇÕES PENDENTES
// ==============================

export async function getPendingCancellationRequests(): Promise<
  PendingCancellationRequest[]
> {
  const data = await request<{
    status: string
    total: number
    requests: PendingCancellationRequest[]
  }>('/tickets/cancellation-requests/pending')

  return data.requests
}

// ==============================
// APROVAR OU RECUSAR CANCELAMENTO
// ==============================

export async function reviewCancellationRequest(
  ticketId: string,
  requestId: string,
  decision: 'APPROVED' | 'REJECTED',
  reviewNote: string
) {
  return request<{
    status: string
    message: string
    decision: string
  }>(
    `/tickets/${ticketId}/cancellation-requests/${requestId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        decision,
        reviewNote,
      }),
    }
  )
}

// ==============================
// CONVERSÃO PARA O BANCO
// ==============================

export function statusToApi(status: string) {
  const statuses: Record<string, string> = {
    'Aberto': 'OPEN',
    'Em andamento': 'IN_PROGRESS',
    'Aguardando solicitante': 'WAITING_USER',
    'Resolvido': 'RESOLVED',
  }

  return statuses[status] || status
}

export function priorityToApi(priority: string) {
  const priorities: Record<string, string> = {
    'Baixa': 'LOW',
    'Média': 'MEDIUM',
    'Alta': 'HIGH',
    'Urgente': 'URGENT',
  }

  return priorities[priority] || priority
}
