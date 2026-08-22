import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../constants/roles";

const REMEMBERED_EMAIL_KEY = "dayflow:remembered-email";

const getRememberedEmail = () => {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
};

const getErrorMessage = (error) => {
  if (error?.response?.status === 401) {
    return "The email or password you entered is incorrect.";
  }

  return error?.response?.data?.message || "We could not sign you in. Please try again.";
};

export default function Login() {
  const navigate = useNavigate();
  const { login, error: authError } = useAuth();
  const [email, setEmail] = useState(getRememberedEmail);
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(Boolean(getRememberedEmail()));
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError("");

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setValidationError("Enter a valid email address.");
      return;
    }

    if (!password) {
      setValidationError("Enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await login({ email: normalizedEmail, password });
      if (rememberEmail) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      navigate(
        loggedInUser?.role === ROLES.ADMIN ? "/admin/dashboard" : "/employee/dashboard",
        { replace: true }
      );
    } catch (error) {
      setValidationError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedError = validationError || authError;

  return (
    <main className="login-page">
      <section className="login-brand-panel" aria-label="About Dayflow">
        <div className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="brand-name">Dayflow</p>
        <div className="brand-copy">
          <p className="eyebrow">Human Resource Management System</p>
          <h1>Bring every workday into focus.</h1>
          <p>
            One calm, connected place for your people, attendance, leave, and payroll.
          </p>
        </div>
        <div className="brand-detail" aria-hidden="true">
          <span className="detail-line" />
          <span>People first. Work smarter.</span>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <div className="mobile-brand" aria-label="Dayflow">
            <div className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p className="brand-name">Dayflow</p>
          </div>
          <div className="login-heading">
            <p className="eyebrow">Secure workspace access</p>
            <h2>Welcome back</h2>
            <p>Sign in to continue to your Dayflow workspace.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {displayedError && (
              <div className="form-alert" role="alert">
                <span className="alert-icon" aria-hidden="true">!</span>
                {displayedError}
              </div>
            )}

            <div className="field-group">
              <label htmlFor="email">Work email</label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                autoFocus
                aria-invalid={Boolean(validationError && !email.trim())}
              />
            </div>

            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="password">Password</label>
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={Boolean(validationError && !password)}
              />
            </div>

            <label className="remember-option">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(event) => setRememberEmail(event.target.checked)}
              />
              <span>Remember my email</span>
            </label>

            <button className="login-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">&rarr;</span>}
            </button>
          </form>

          <p className="register-prompt">
            New to Dayflow? <Link to="/register">Create an account</Link>
          </p>
          <p className="security-note">
            <span aria-hidden="true">&#9679;</span> Your workspace is protected by secure access controls.
          </p>
        </div>
      </section>
    </main>
  );
}