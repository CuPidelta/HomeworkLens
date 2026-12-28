import { useContext, useState } from 'react'
import { api } from '../api.js'
import emailIcon from '../assets/auth/email.png'
import { AuthContext } from '../AuthContext.js'
import AuthBrand from '../components/auth/AuthBrand.jsx'
import AuthField from '../components/auth/AuthField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'
import '../components/auth/auth.css'

function LoginPage() {
  const { setUser, newEmail, setNewEmail } = useContext(AuthContext)
  const [message, setMessage] = useState('')
  const [created, setCreated] = useState(newEmail !== '')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setMessage('')
    setCreated(false)
    setSending(true)
    try {
      const data = await api('/login', {
        email: form.get('email'),
        password: form.get('password'),
      })
      setNewEmail('')
      setUser(data.user)
    } catch (error) {
      setMessage(error.message)
      setSending(false)
    }
  }

  return (
    <main className="auth auth--login">
      <section className="auth-form">
        <p className="auth-eyebrow">{'HOMEWORKLENS  /  ACCESS'}</p>
        <h1>
          Welcome <span>back</span>
        </h1>
        <p className="auth-intro">Sign in to your HomeworkLens workspace.</p>
        {created && (
          <p className="auth-success" role="alert">
            Your account was created. Sign in to continue.
          </p>
        )}
        <form onSubmit={handleSubmit}>
          <AuthField
            icon={emailIcon}
            label="Email"
            type="email"
            name="email"
            defaultValue={newEmail}
            placeholder="name@example.com"
            autoComplete="email"
          />
          <PasswordField
            label="Password"
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
          />
          <button
            type="submit"
            className="button button--primary auth-submit"
            disabled={sending}
          >
            Sign in
          </button>
        </form>
        <p className="auth-switch">
          Don’t have an account? <a href="#signup">Sign up</a>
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
