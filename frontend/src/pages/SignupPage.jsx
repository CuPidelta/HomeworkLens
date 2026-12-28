import { useContext, useState } from "react";
import { api } from "../api.js";
import emailIcon from "../assets/auth/email.png";
import userIcon from "../assets/auth/user.png";
import { AuthContext } from "../AuthContext.js";
import AuthBrand from "../components/auth/AuthBrand.jsx";
import AuthField from "../components/auth/AuthField.jsx";
import PasswordField from "../components/auth/PasswordField.jsx";
import "../components/auth/auth.css";

function SignupPage() {
  const { setUser } = useContext(AuthContext);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    if (form.get("password") !== form.get("confirmPassword")) {
      setMessage("Passwords do not match.");
      return;
    }

    setMessage("");
    setSending(true);
    try {
      const data = await api("/signup", {
        username: form.get("username"),
        email: form.get("email"),
        password: form.get("password"),
        role: form.get("role"),
      });
      setUser(data.user);
    } catch (error) {
      setMessage(error.message);
      setSending(false);
    }
  }

  return (
    <main className="auth auth--signup">
      <AuthBrand />
      <section className="auth-form">
        <p className="auth-eyebrow">{"HOMEWORKLENS  /  ACCESS"}</p>
        <h1>Create your account</h1>
        <p className="auth-intro">
          Set up your HomeworkLens account to get started.
        </p>
        <form onSubmit={handleSubmit}>
          <fieldset className="auth-role">
            <legend className="auth-label">Role</legend>
            <label>
              <input type="radio" name="role" value="instructor" required />
              Instructor
            </label>
            <label>
              <input type="radio" name="role" value="student" required />
              Student
            </label>
          </fieldset>
          <AuthField
            icon={userIcon}
            label="Username"
            type="text"
            name="username"
            placeholder="Choose a username"
            maxLength={50}
            autoComplete="username"
          />
          <AuthField
            icon={emailIcon}
            label="Email"
            type="email"
            name="email"
            placeholder="Your Email"
            autoComplete="email"
          />
          <PasswordField
            label="Password"
            name="password"
            placeholder="Enter your password"
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirm password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
          />
          <button
            type="submit"
            className="button button--primary auth-submit"
            disabled={sending}
          >
            Create account
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <a href="#login">Sign in</a>
        </p>
        <p className="auth-message" role="status">
          {message}
        </p>
      </section>
    </main>
  );
}

export default SignupPage;
