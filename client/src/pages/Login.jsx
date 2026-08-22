import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../constants/roles";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(credentials);
      navigate(user.role === ROLES.ADMIN ? "/admin/dashboard" : "/employee/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return <main className="auth-page"><form className="auth-card" onSubmit={submit}>
    <h1>Sign in to Dayflow</h1><p>Use your work account to continue.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <label>Email<input type="email" required autoComplete="email" value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} /></label>
    <label>Password<input type="password" required minLength="8" autoComplete="current-password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} /></label>
    <button type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
    <p>New to Dayflow? <Link to="/register">Create an account</Link></p>
  </form></main>;
}
