import emblem from '../../assets/auth/emblem.png'
import ring from '../../assets/auth/ring.svg'

function AuthBrand() {
  return (
    <section className="auth-brand">
      <img className="auth-ring" src={ring} alt="" />
      <img className="auth-emblem" src={emblem} alt="" />
      <p className="auth-name">HomeworkLens</p>
      <p className="auth-tagline">Let’s check your homework</p>
    </section>
  )
}

export default AuthBrand
