
import { useState, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Tickets from './pages/Tickets'
import NewTicket from './pages/NewTicket'
import Users from './pages/Users'
import TicketDetails from './pages/TicketDetails'
import CancellationRequests from './pages/CancellationRequests'
import Profile from './pages/Profile'
import Login from './pages/Login'

import {
  getSession,
  validateSession,
  logout,
  type AuthUser,
} from './services/api'

function AppContent() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isCheckingSession, setIsCheckingSession] = useState(true)

  useEffect(() => {
    async function checkSession() {
      const validatedUser = await validateSession()
      setUser(validatedUser)
      setIsCheckingSession(false)
    }

    checkSession()
  }, [])

  function handleLogin() {
    setUser(getSession()?.user ?? null)
  }

  function handleLogout() {
    logout()
    setUser(null)
  }

  if (isCheckingSession) {
    return <div>Verificando sessão...</div>
  }

  if (!user) {
    return (
      <Routes>
        <Route
          path="/login"
          element={<Login onLogin={handleLogin} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  const canReviewCancellations =
    user.role === 'ADMIN' || user.role === 'SUPPORT'

  return (
    <div className="dashboard-layout">
      <Sidebar user={user} onLogout={handleLogout} />

      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/chamados" element={<Tickets />} />
        <Route path="/novo-chamado" element={<NewTicket />} />
        <Route path="/chamados/:id" element={<TicketDetails />} />
        <Route path="/perfil" element={<Profile user={user} />} />

        {user.role === 'ADMIN' && (
          <Route path="/usuarios" element={<Users />} />
        )}

        {canReviewCancellations && (
          <Route
            path="/solicitacoes-cancelamento"
            element={<CancellationRequests />}
          />
        )}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App
