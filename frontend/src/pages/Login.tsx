
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, loginDemo } from '../services/api'
import './Login.css'

type Props = {
  onLogin: () => void
}

type DemoRole = 'REQUESTER' | 'SUPPORT' | 'ADMIN'

function Login({ onLogin }: Props) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [demoError, setDemoError] = useState('')
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState<DemoRole | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setDemoError('')
    setLoading(true)

    try {
      await login(email, password)
      onLogin()
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDemoLogin(role: DemoRole) {
    setError('')
    setDemoError('')
    setDemoLoading(role)

    try {
      await loginDemo(role)
      onLogin()
      navigate('/')
    } catch (err) {
      setDemoError(
        err instanceof Error
          ? err.message
          : 'Não foi possível acessar a demonstração.'
      )
    } finally {
      setDemoLoading(null)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <h1>HelpDesk Pro</h1>
          <p>Central de Suporte</p>
        </div>

        <div className="login-heading">
          <h2>Bem-vindo de volta!</h2>
          <p>Entre com suas credenciais para continuar.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="seu@email.com"
            required
          />

          <label htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Digite sua senha"
            required
          />

          {error && <div className="login-error">{error}</div>}

          <button type="submit" disabled={loading || demoLoading !== null}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div className="login-demo">
          <div className="login-demo-divider">
            <span>OU</span>
          </div>

          <div className="login-demo-heading">
            <h3>Conheça o sistema</h3>
            <p>Acesse uma conta de demonstração.</p>
          </div>

          {demoError && (
            <div className="login-error">{demoError}</div>
          )}

          <div className="login-demo-buttons">
            <button
              type="button"
              className="login-demo-button"
              disabled={loading || demoLoading !== null}
              onClick={() => handleDemoLogin('REQUESTER')}
            >
              {demoLoading === 'REQUESTER'
                ? 'Acessando...'
                : 'Entrar como solicitante'}
            </button>

            <button
              type="button"
              className="login-demo-button"
              disabled={loading || demoLoading !== null}
              onClick={() => handleDemoLogin('SUPPORT')}
            >
              {demoLoading === 'SUPPORT'
                ? 'Acessando...'
                : 'Entrar como suporte'}
            </button>

            <button
              type="button"
              className="login-demo-button"
              disabled={loading || demoLoading !== null}
              onClick={() => handleDemoLogin('ADMIN')}
            >
              {demoLoading === 'ADMIN'
                ? 'Acessando...'
                : 'Entrar como administrador'}
            </button>
          </div>
        </div>

        <span className="login-footer">
          HelpDesk Pro · Sistema de Gestão de Suporte
        </span>
      </section>
    </main>
  )
}

export default Login
