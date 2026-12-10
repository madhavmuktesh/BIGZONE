import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api.js";
import AuthLayout from "./AuthLayout.jsx";
import { EMAIL_REGEX } from "./validators.js";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) {
      setFieldError(email.trim() ? "Enter a valid email address." : "Enter your email address.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      await apiRequest("/users/forgot-password", { method: "POST", body: { email: email.trim() } });
      setSent(true);
    } catch (error) {
      setFormError(error.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout>
        <div className="auth-success">
          <span className="auth-success-icon">
            <i className="fas fa-envelope-circle-check" aria-hidden="true" />
          </span>
          <h1>Check your inbox</h1>
          <p className="muted">
            If an account exists for <strong>{email.trim()}</strong>, a link to reset your password is on its way.
            The link expires shortly, so use it soon.
          </p>
          <div className="stack-sm" style={{ width: "100%" }}>
            <Link to="/login" className="btn btn-primary btn-block">
              Back to sign in
            </Link>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => setSent(false)}>
              Use a different email
            </button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="auth-head">
        <h1>Forgot your password?</h1>
        <p>Enter the email linked to your account and we will send you a reset link.</p>
      </div>

      <form className="stack" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="field">
          <label className="label" htmlFor="email">
            Email address <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            id="email"
            type="email"
            className={`input ${fieldError ? "is-invalid" : ""}`}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldError("");
              setFormError("");
            }}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? "email-error" : undefined}
          />
          {fieldError && (
            <span id="email-error" className="field-error" role="alert">
              {fieldError}
            </span>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? "Sending" : "Send reset link"}
        </button>
      </form>

      <p className="auth-foot">
        Remembered it? <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
