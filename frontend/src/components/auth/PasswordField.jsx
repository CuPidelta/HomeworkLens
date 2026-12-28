import { useId, useState } from 'react'
import eyeOffIcon from '../../assets/auth/eye-off.png'
import lockIcon from '../../assets/auth/lock.png'

function PasswordField({ label, ...inputProps }) {
  const id = useId()
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        {label}
      </label>
      <div className="auth-control">
        <img src={lockIcon} alt="" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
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
    </div>
  )
}

export default PasswordField
