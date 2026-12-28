import { useContext, useState } from 'react'
import { api } from '../api.js'
import emailIcon from '../assets/auth/email.png'
import { AuthContext } from '../AuthContext.js'
import AuthBrand from '../components/auth/AuthBrand.jsx'
import AuthField from '../components/auth/AuthField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'
import '../components/auth/auth.css'

function LoginPage() {
  const { setUser } = useContext(AuthContext)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setMessage('')
    setSending(true)
    try {
      const data = await api('/login', {
        email: form.get('email'),
        password: form.get('password'),
      })
      setUser(data.user)
    } catch (error) {
      setMessage(error.message)
      setSending(false)
    }
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Log in to your Account</h1>
        <form onSubmit={handleSubmit}>
          <AuthField
            icon={emailIcon}
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
          />
          <button type="submit" className="auth-submit" disabled={sending}>
            Login
          </button>
        </form>
        <p className="auth-switch">
          Doesn’t have account yet? <a href="#signup">Signup</a>
        </p>
        <p className="auth-message" role="status">
          {message}
        </p>
      </section>
      <AuthBrand />
    </main>
  )
}

export default LoginPage
