
import { useState } from 'react'
import './Sidebar.css'
import { NavLink } from 'react-router-dom'
import type { AuthUser } from '../services/api'

type Props = {
  user: AuthUser
  onLogout: () => void
}

function BarIcon({ d }: { d: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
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

        <p className="nav-label">CONTA</p>

        <NavLink
          to="/perfil"
          className={({ isActive }) =>
            `nav-item ${isActive ? 'active' : ''}`
          }
        >
          Meu perfil
        </NavLink>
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
      {/* barra inferior: aparece só no celular */}
      <nav className="bottom-bar" aria-label="Navegação principal">
        <NavLink to="/" end>
          <BarIcon d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />
          Início
        </NavLink>
        <NavLink to="/chamados">
          <BarIcon d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM13 8v1M13 11.5v1M13 15v1" />
          Chamados
        </NavLink>
        <NavLink to="/novo-chamado">
          <BarIcon d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8" />
          Novo
        </NavLink>
                <button
          type="button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <BarIcon d="M4 6h16M4 12h16M4 18h16" />
          Menu
        </button>
      </nav>
    </aside>
  )
}

export default Sidebar
