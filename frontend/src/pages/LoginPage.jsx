import { useState } from 'react'
import emailIcon from '../assets/auth/email.png'
import AuthBrand from '../components/auth/AuthBrand.jsx'
import AuthField from '../components/auth/AuthField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'
import '../components/auth/auth.css'

function LoginPage() {
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    // TODO: send the form to the backend once it has a login route.
    setMessage('Login is not connected to the server yet.')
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
          <button type="submit" className="auth-submit">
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
