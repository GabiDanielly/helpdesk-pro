import { useState } from 'react'
import './Sidebar.css'
import { NavLink } from 'react-router-dom'
import type { AuthUser } from '../services/api'

type Props = {
  user: AuthUser
  onLogout: () => void
}

function Sidebar({ user, onLogout }: Props) {
  const isAdmin = user.role === 'ADMIN'
  const isSupport = user.role === 'SUPPORT'
  const canReviewCancellations = isAdmin || isSupport

  const [menuOpen, setMenuOpen] = useState(false)

  const roleNames: Record<string, string> = {
    ADMIN: 'Administrador',
    SUPPORT: 'Equipe de suporte',
    REQUESTER: 'Solicitante',
  }

  return (
    <aside
      className={`sidebar ${menuOpen ? 'open' : ''}`}
      onClick={(event) => {
        // fecha o menu ao escolher uma página
        if ((event.target as HTMLElement).closest('a')) setMenuOpen(false)
      }}
    >
      <div className="sidebar-brand">
        <h2>HelpDesk Pro</h2>
        <span>Central de Suporte</span>
      </div>

      <button
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? 'Fechar' : 'Menu'}
      </button>

      <nav className="sidebar-nav">
        <p className="nav-label">MENU PRINCIPAL</p>

        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `nav-item ${isActive ? 'active' : ''}`
          }
        >
          Dashboard
        </NavLink>

        <NavLink
          to="/chamados"
          className={({ isActive }) =>
            `nav-item ${isActive ? 'active' : ''}`
          }
        >
          {user.role === 'REQUESTER' ? 'Meus chamados' : 'Chamados'}
        </NavLink>

        <NavLink
          to="/novo-chamado"
          className={({ isActive }) =>
            `nav-item ${isActive ? 'active' : ''}`
          }
        >
          Novo chamado
        </NavLink>

        {isAdmin && (
          <>
            <p className="nav-label">GERENCIAMENTO</p>

            <NavLink
              to="/usuarios"
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              Usuários
            </NavLink>
          </>
        )}

        {canReviewCancellations && (
          <>
            <p className="nav-label">ATENDIMENTO</p>

            <NavLink
              to="/solicitacoes-cancelamento"
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              Solicitações de cancelamento
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-user">
        <strong>{user.name}</strong>
        <span>{roleNames[user.role] || user.role}</span>
        <span>{user.email}</span>

<button
  type="button"
  className="sidebar-logout"
  onClick={onLogout}
>
  <span className="sidebar-logout-icon">
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  </span>
  <span className="sidebar-logout-text">
    Sair da conta
  </span>
</button>

      </div>
    </aside>
  )
}

export default Sidebar