import { useState } from 'react'
import emailIcon from '../assets/auth/email.png'
import userIcon from '../assets/auth/user.png'
import AuthBrand from '../components/auth/AuthBrand.jsx'
import AuthField from '../components/auth/AuthField.jsx'
import PasswordField from '../components/auth/PasswordField.jsx'
import '../components/auth/auth.css'

function SignupPage() {
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    if (form.get('password') !== form.get('confirmPassword')) {
      setMessage('Passwords do not match.')
      return
    }

    // TODO: send the form to the backend once it has a signup route.
    setMessage('Sign up is not connected to the server yet.')
  }

  return (
    <main className="auth auth--signup">
      <AuthBrand />
      <section className="auth-card">
        <h1>Create your Account</h1>
        <form onSubmit={handleSubmit}>
          <AuthField
            icon={userIcon}
            label="Username"
            type="text"
            name="username"
            autoComplete="username"
          />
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
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirm Password"
            name="confirmPassword"
            autoComplete="new-password"
          />
          <button type="submit" className="auth-submit">
            Create account
          </button>
        </form>
        <p className="auth-switch">
          Already have account ? <a href="#login">Login</a>
        </p>
        <p className="auth-message" role="status">
          {message}
        </p>
      </section>
    </main>
  )
}

export default SignupPage
