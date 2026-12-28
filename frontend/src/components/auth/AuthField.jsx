function AuthField({ icon, label, ...inputProps }) {
  return (
    <label className="auth-field">
      <img src={icon} alt="" />
      <input placeholder={label} aria-label={label} required {...inputProps} />
    </label>
  )
}

export default AuthField
