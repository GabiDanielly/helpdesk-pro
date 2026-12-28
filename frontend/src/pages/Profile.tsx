
import { useState } from 'react'
import { changePassword, type AuthUser } from '../services/api'
import './Profile.css'

type Props = {
  user: AuthUser
}

function Profile({ user }: Props) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const roleNames: Record<string, string> = {
    ADMIN: 'Administrador',
    SUPPORT: 'Equipe de suporte',
    REQUESTER: 'Solicitante',
  }

  async function handleChangePassword(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Preencha todos os campos.')
      return
    }

    if (newPassword.length < 8) {
      setError('A nova senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      setError('A nova senha ultrapassa o limite permitido.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('A confirmação da nova senha não corresponde.')
      return
    }

    if (currentPassword === newPassword) {
      setError('A nova senha deve ser diferente da senha atual.')
      return
    }

    try {
      setSaving(true)

      await changePassword({
        currentPassword,
        newPassword,
      })

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      setSuccess('Senha alterada com sucesso.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível alterar a senha.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="profile-page">
      <header className="profile-header">
        <div>
          <h1>Meu perfil</h1>
          <p>Visualize seus dados e gerencie sua senha.</p>
        </div>
      </header>

      <section className="profile-card">
        <div className="profile-section-header">
          <h2>Dados da conta</h2>
          <p>Informações do usuário autenticado.</p>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <span>Nome</span>
            <strong>{user.name}</strong>
          </div>

          <div className="profile-info-item">
            <span>E-mail</span>
            <strong>{user.email}</strong>
          </div>

          <div className="profile-info-item">
            <span>Perfil de acesso</span>
            <strong>{roleNames[user.role] || user.role}</strong>
          </div>
        </div>
      </section>

      <section className="profile-card">
        <div className="profile-section-header">
          <h2>Alterar senha</h2>
          <p>
            Informe sua senha atual e escolha uma nova senha
            para sua conta.
          </p>
        </div>

        <form
          className="profile-password-form"
          onSubmit={handleChangePassword}
        >
          <div className="profile-form-group">
            <label htmlFor="current-password">
              Senha atual
            </label>

            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) =>
                setCurrentPassword(event.target.value)
              }
              disabled={saving}
            />
          </div>

          <div className="profile-form-group">
            <label htmlFor="new-password">
              Nova senha
            </label>

            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) =>
                setNewPassword(event.target.value)
              }
              disabled={saving}
            />

            <small>
              A senha deve ter pelo menos 8 caracteres.
            </small>
          </div>

          <div className="profile-form-group">
            <label htmlFor="confirm-password">
              Confirmar nova senha
            </label>

            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              disabled={saving}
            />
          </div>

          {error && (
            <div className="profile-message profile-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div
              className="profile-message profile-success"
              role="status"
            >
              {success}
            </div>
          )}

          <div className="profile-form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Salvando...' : 'Alterar senha'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

export default Profile
