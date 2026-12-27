export type Ticket = {
  id: string
  title: string
  user: string
  category: string
  priority: string
  status: string
  description: string
  history?: TicketHistoryEntry[]
  messages?: TicketMessage[]
}

export type TicketHistoryEntry = {
  id: string
  action: string
  description: string
  user: string
  date: string
}

export type TicketMessage = {
  id: string
  text: string
  author: string
  role: string
  date: string
}

export const tickets: Ticket[] = [
  {
    id: '1024',
    title: 'Computador não liga',
    user: 'Maria Silva',
    category: 'Hardware',
    priority: 'Alta',
    status: 'Aberto',
    description: 'O computador não liga ao pressionar o botão de energia.',
  },
  {
    id: '1023',
    title: 'Problema no acesso ao sistema',
    user: 'João Santos',
    category: 'Software',
    priority: 'Média',
    status: 'Em andamento',
    description: 'Não consigo acessar o sistema da empresa.',
  },
  {
    id: '1022',
    title: 'Instalação de software',
    user: 'Ana Costa',
    category: 'Software',
    priority: 'Baixa',
    status: 'Resolvido',
    description: 'Solicitação de instalação de um software.',
  },
  {
    id: '1021',
    title: 'Internet instável',
    user: 'Pedro Lima',
    category: 'Rede',
    priority: 'Urgente',
    status: 'Aberto',
    description: 'A conexão com a internet apresenta instabilidade.',
  },
  {
    id: '1020',
    title: 'Impressora não funciona',
    user: 'Carla Souza',
    category: 'Hardware',
    priority: 'Média',
    status: 'Aguardando solicitante',
    description: 'A impressora não está imprimindo os documentos.',
  },
]

export function getTickets(): Ticket[] {
  const savedTickets = localStorage.getItem('helpdesk-tickets')

  if (savedTickets) {
    return JSON.parse(savedTickets)
  }

  return tickets
}

export function saveTickets(updatedTickets: Ticket[]) {
  localStorage.setItem(
    'helpdesk-tickets',
    JSON.stringify(updatedTickets)
  )
}

export function addTicket(
  newTicket: Omit<Ticket, 'id' | 'status'>
): Ticket {
  const currentTickets = getTickets()

  const highestId = currentTickets.reduce((max, ticket) => {
    return Math.max(max, Number(ticket.id) || 0)
  }, 0)

  const ticketToAdd: Ticket = {
  ...newTicket,
  id: String(highestId + 1),
  status: 'Aberto',
  history: [
    {
      id: crypto.randomUUID(),
      action: 'Chamado criado',
      description: 'Solicitação registrada no sistema.',
      user: newTicket.user,
      date: new Date().toISOString(),
    },
  ],
}

  saveTickets([ticketToAdd, ...currentTickets])

  return ticketToAdd
}

export function addTicketMessage(
  ticketId: string,
  message: Omit<TicketMessage, 'id' | 'date'>
) {
  const currentTickets = getTickets()

  const updatedTickets = currentTickets.map((ticket) => {
    if (ticket.id !== ticketId) {
      return ticket
    }

    const newMessage: TicketMessage = {
      ...message,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
    }

    return {
      ...ticket,
      messages: [...(ticket.messages ?? []), newMessage],
    }
  })

  saveTickets(updatedTickets)
}