import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../constants/roles";

const getErrorMessage = (error) =>
  error?.response?.data?.message || "We could not create your account. Please try again.";

export default function Register() {
  const navigate = useNavigate();
  const { register, error: authError } = useAuth();
  const [form, setForm] = useState({ employeeId: "", name: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setValidationError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError("");

    const name = form.name.trim();
    const email = form.email.trim();
    const employeeId = form.employeeId.trim();

    if (!employeeId) {
      setValidationError("Enter your employee ID.");
      return;
    }
    if (!name) {
      setValidationError("Enter your full name.");
      return;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setValidationError("Enter a valid email address.");
      return;
    }
    if (!form.password) {
      setValidationError("Create a password.");
      return;
    }
    if (!form.confirmPassword) {
      setValidationError("Confirm your password.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const createdUser = await register({ employeeId, name, email, password: form.password });
      navigate(
        createdUser?.role === ROLES.ADMIN ? "/admin/dashboard" : "/employee/dashboard",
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
    <main className="login-page register-page">
      <section className="login-brand-panel" aria-label="About Dayflow">
        <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
        <p className="brand-name">Dayflow</p>
        <div className="brand-copy">
          <p className="eyebrow">Human Resource Management System</p>
          <h1>Make work feel more human.</h1>
          <p>Everything your people need to manage the day, from attendance and leave to payroll.</p>
        </div>
        <div className="brand-detail" aria-hidden="true">
          <span className="detail-line" />
          <span>People first. Work smarter.</span>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card register-card">
          <div className="mobile-brand" aria-label="Dayflow">
            <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
            <p className="brand-name">Dayflow</p>
          </div>
          <div className="login-heading">
            <p className="eyebrow">Start your journey</p>
            <h2>Create your account</h2>
            <p>Set up your workspace access in a few simple steps.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {displayedError && (
              <div className="form-alert" role="alert">
                <span className="alert-icon" aria-hidden="true">!</span>
                {displayedError}
              </div>
            )}

            <div className="register-fields-row">
              <div className="field-group">
                <label htmlFor="employeeId">Employee ID</label>
                <input id="employeeId" name="employeeId" value={form.employeeId} onChange={updateField} placeholder="e.g. DF-1024" autoComplete="off" autoFocus />
              </div>
              <div className="field-group">
                <label htmlFor="name">Full name</label>
                <input id="name" name="name" value={form.name} onChange={updateField} placeholder="Alex Morgan" autoComplete="name" />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="email">Work email</label>
              <input id="email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@company.com" autoComplete="email" />
            </div>

            <div className="register-fields-row">
              <div className="field-group">
                <div className="field-label-row"><label htmlFor="password">Password</label><button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? "Hide" : "Show"}</button></div>
                <input id="password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={updateField} placeholder="Create a password" autoComplete="new-password" />
              </div>
              <div className="field-group">
                <div className="field-label-row"><label htmlFor="confirmPassword">Confirm password</label><button type="button" className="password-toggle" onClick={() => setShowConfirmPassword((visible) => !visible)}>{showConfirmPassword ? "Hide" : "Show"}</button></div>
                <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={updateField} placeholder="Repeat password" autoComplete="new-password" />
              </div>
            </div>

            <button className="login-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating account..." : "Create account"}
              {!isSubmitting && <span aria-hidden="true">&rarr;</span>}
            </button>
          </form>

          <p className="register-prompt">Already have an account? <Link to="/login">Log in</Link></p>
          <p className="security-note"><span aria-hidden="true">&#9679;</span> Your workspace is protected by secure access controls.</p>
        </div>
      </section>
    </main>
  );
}