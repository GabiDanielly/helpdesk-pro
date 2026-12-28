
import { useEffect, useState } from 'react'
import {
  getUsers,
  createUser,
  updateUser,
  resetUserPassword,
  type ApiUser,
} from '../services/api'
import './Users.css'

const roleLabels: Record<string, string> = {
  ADMIN: 'Administrador',
  SUPPORT: 'Suporte',
  REQUESTER: 'Solicitante',
}

type UserForm = {
  name: string
  email: string
  password: string
  role: string
}

type UserFilter = 'todos' | 'ativos' | 'inativos'

type ResetPasswordForm = {
  newPassword: string
  confirmPassword: string
}

const emptyForm: UserForm = {
  name: '',
  email: '',
  password: '',
  role: 'REQUESTER',
}

const emptyResetForm: ResetPasswordForm = {
  newPassword: '',
  confirmPassword: '',
}

function Users() {
  const [users, setUsers] = useState<ApiUser[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<UserFilter>('todos')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<ApiUser | null>(null)
  const [form, setForm] = useState<UserForm>(emptyForm)

  const [resetUser, setResetUser] = useState<ApiUser | null>(null)
  const [resetForm, setResetForm] =
    useState<ResetPasswordForm>(emptyResetForm)
  const [savingReset, setSavingReset] = useState(false)
  const [resetError, setResetError] = useState('')

  async function loadUsers() {
    try {
      setError('')
      const data = await getUsers()
      setUsers(data)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar os usuários.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  function openNewUser() {
    setEditingUser(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEditUser(user: ApiUser) {
    setEditingUser(user)
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
    })
    setModalOpen(true)
  }

  function openResetPassword(user: ApiUser) {
    setResetUser(user)
    setResetForm(emptyResetForm)
    setResetError('')
  }

  function closeResetPassword() {
    if (savingReset) return

    setResetUser(null)
    setResetForm(emptyResetForm)
    setResetError('')
  }

  async function handleResetPassword(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!resetUser) return

    if (resetForm.newPassword.length < 8) {
      setResetError('A nova senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (new TextEncoder().encode(resetForm.newPassword).length > 72) {
      setResetError('A nova senha não pode ultrapassar 72 bytes.')
      return
    }

    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setResetError('A confirmação da senha não corresponde.')
      return
    }

    try {
      setSavingReset(true)
      setResetError('')

      const result = await resetUserPassword(resetUser.id, {
        newPassword: resetForm.newPassword,
        confirmPassword: resetForm.confirmPassword,
      })

      alert(result.message || 'Senha redefinida com sucesso.')

      setResetUser(null)
      setResetForm(emptyResetForm)
    } catch (error) {
      setResetError(
        error instanceof Error
          ? error.message
          : 'Não foi possível redefinir a senha.'
      )
    } finally {
      setSavingReset(false)
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      setSaving(true)

      if (editingUser) {
        await updateUser(editingUser.id, {
          name: form.name,
          email: form.email,
          role: form.role,
          isActive: editingUser.isActive,
        })
      } else {
        await createUser({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
        })
      }

      setModalOpen(false)
      setForm(emptyForm)
      setEditingUser(null)
      await loadUsers()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o usuário.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(user: ApiUser) {
    const action = user.isActive ? 'desativar' : 'ativar'

    if (!window.confirm(`Deseja realmente ${action} ${user.name}?`)) {
      return
    }

    try {
      await updateUser(user.id, {
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: !user.isActive,
      })

      await loadUsers()
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível alterar a situação.'
      )
    }
  }

  const totalUsers = users.length
  const activeUsers = users.filter((user) => user.isActive).length
  const inactiveUsers = users.filter((user) => !user.isActive).length

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'todos' ||
      (filter === 'ativos' && user.isActive) ||
      (filter === 'inativos' && !user.isActive)

    return matchesSearch && matchesFilter
  })

  return (
    <main className="page-content users-page">
      <header className="page-header users-header">
        <div>
          <h1>Usuários</h1>
          <p>Consulte e gerencie os usuários do HelpDesk Pro.</p>
        </div>

        <button type="button" className="add-user-button" onClick={openNewUser}>
          + Novo usuário
        </button>
      </header>

      <section className="user-stats">
        <button
          type="button"
          className={`user-stat-card total-card ${
            filter === 'todos' ? 'selected' : ''
          }`}
          onClick={() => setFilter('todos')}
          aria-pressed={filter === 'todos'}
        >
          <span className="user-stat-label">Todos os usuários</span>
          <strong>{totalUsers}</strong>
          <span className="user-stat-description">Contas cadastradas</span>
        </button>

        <button
          type="button"
          className={`user-stat-card active-card ${
            filter === 'ativos' ? 'selected' : ''
          }`}
          onClick={() => setFilter('ativos')}
          aria-pressed={filter === 'ativos'}
        >
          <span className="user-stat-label">Usuários ativos</span>
          <strong>{activeUsers}</strong>
          <span className="user-stat-description">Contas habilitadas</span>
        </button>

        <button
          type="button"
          className={`user-stat-card inactive-card ${
            filter === 'inativos' ? 'selected' : ''
          }`}
          onClick={() => setFilter('inativos')}
          aria-pressed={filter === 'inativos'}
        >
          <span className="user-stat-label">Usuários inativos</span>
          <strong>{inactiveUsers}</strong>
          <span className="user-stat-description">Contas desativadas</span>
        </button>
      </section>

      <section className="users-panel">
        <div className="users-toolbar">
          <input
            type="search"
            placeholder="Buscar usuário por nome ou e-mail..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <span>
            {filteredUsers.length} de {totalUsers} usuários
          </span>
        </div>

        <div className="table-container">
          {loading ? (
            <p>Carregando usuários...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="user-name">{user.name}</td>
                    <td>{user.email}</td>
                    <td>{roleLabels[user.role] || user.role}</td>
                    <td>
                      <span
                        className={`user-status ${
                          user.isActive ? 'ativo' : 'inativo'
                        }`}
                      >
                        {user.isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="user-actions">
                        <button
                          type="button"
                          className="edit-user-button"
                          onClick={() => openEditUser(user)}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className="reset-user-password-button"
                          onClick={() => openResetPassword(user)}
                        >
                          Redefinir senha
                        </button>

                        <button
                          type="button"
                          className="toggle-user-button"
                          onClick={() => handleToggleStatus(user)}
                        >
                          {user.isActive ? 'Desativar' : 'Ativar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-results">
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {modalOpen && (
        <div className="user-modal-overlay">
          <section className="user-modal">
            <div className="user-modal-header">
              <div>
                <h2>
                  {editingUser ? 'Editar usuário' : 'Novo usuário'}
                </h2>
                <p>
                  {editingUser
                    ? 'Atualize os dados e o perfil do usuário.'
                    : 'Preencha os dados para cadastrar um novo usuário.'}
                </p>
              </div>

              <button
                type="button"
                className="close-modal-button"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="user-name">Nome completo</label>
              <input
                id="user-name"
                type="text"
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Nome do usuário"
              />

              <label htmlFor="user-email">E-mail</label>
              <input
                id="user-email"
                type="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                placeholder="usuario@empresa.com"
              />

              {!editingUser && (
                <>
                  <label htmlFor="user-password">Senha</label>
                  <input
                    id="user-password"
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(event) =>
                      setForm({ ...form, password: event.target.value })
                    }
                    placeholder="Mínimo de 8 caracteres"
                  />
                </>
              )}

              <label htmlFor="user-role">Perfil de acesso</label>
              <select
                id="user-role"
                value={form.role}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value })
                }
              >
                <option value="REQUESTER">Solicitante</option>
                <option value="SUPPORT">Suporte</option>
                <option value="ADMIN">Administrador</option>
              </select>

              <div className="user-modal-actions">
                <button
                  type="button"
                  className="cancel-user-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="save-user-button"
                  disabled={saving}
                >
                  {saving ? 'Salvando...' : 'Salvar usuário'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {resetUser && (
        <div className="user-modal-overlay">
          <section
            className="user-modal reset-password-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-password-title"
          >
            <div className="user-modal-header">
              <div>
                <h2 id="reset-password-title">Redefinir senha</h2>
                <p>
                  Defina uma nova senha para <strong>{resetUser.name}</strong>.
                </p>
              </div>

              <button
                type="button"
                className="close-modal-button"
                onClick={closeResetPassword}
                disabled={savingReset}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleResetPassword}>
              <label htmlFor="reset-new-password">Nova senha</label>
              <input
                id="reset-new-password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={resetForm.newPassword}
                onChange={(event) => {
                  setResetForm({
                    ...resetForm,
                    newPassword: event.target.value,
                  })
                  setResetError('')
                }}
                placeholder="Mínimo de 8 caracteres"
              />

              <label htmlFor="reset-confirm-password">
                Confirmar nova senha
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={resetForm.confirmPassword}
                onChange={(event) => {
                  setResetForm({
                    ...resetForm,
                    confirmPassword: event.target.value,
                  })
                  setResetError('')
                }}
                placeholder="Digite a senha novamente"
              />

              {resetError && (
                <p className="reset-password-error" role="alert">
                  {resetError}
                </p>
              )}

              <div className="user-modal-actions">
                <button
                  type="button"
                  className="cancel-user-button"
                  onClick={closeResetPassword}
                  disabled={savingReset}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="save-user-button"
                  disabled={savingReset}
                >
                  {savingReset ? 'Redefinindo...' : 'Redefinir senha'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default Users
