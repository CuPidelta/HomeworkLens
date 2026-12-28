import { useState } from 'react'
import eyeOffIcon from '../../assets/auth/eye-off.png'
import lockIcon from '../../assets/auth/lock.png'

function PasswordField({ label, ...inputProps }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-field">
      <img src={lockIcon} alt="" />
      <input
        type={visible ? 'text' : 'password'}
        placeholder={label}
        aria-label={label}
        required
        {...inputProps}
      />
      <button
        type="button"
        className="auth-toggle"
        aria-label={`Show ${label.toLowerCase()}`}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        <img src={eyeOffIcon} alt="" />
      </button>
    </div>
  )
}

export default PasswordField
