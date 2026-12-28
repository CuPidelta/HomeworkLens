import emblem from '../../assets/auth/emblem.png'

function AuthBrand() {
  return (
    <section className="auth-brand">
      <img src={emblem} alt="" />
      <p className="auth-name">HomeworkLens</p>
      <p className="auth-tagline">“Let’s check your homework”</p>
    </section>
  )
}

export default AuthBrand
