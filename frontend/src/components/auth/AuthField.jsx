function AuthField({ icon, label, ...inputProps }) {
  return (
    <label className="auth-field">
      <span className="auth-label">{label}</span>
      <span className="auth-control">
        <img src={icon} alt="" />
        <input required {...inputProps} />
      </span>
    </label>
  )
}

export default AuthField
