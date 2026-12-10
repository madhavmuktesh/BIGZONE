import { useState } from "react";
import { Link } from "react-router-dom";
import { loginAPI } from "../../services/api.js";
import AuthLayout from "./AuthLayout.jsx";
import PasswordField from "./PasswordField.jsx";
import { useAuthSuccess } from "./useAuthSuccess.js";
import { EMAIL_REGEX, hasErrors } from "./validators.js";

const DEMO_ACCOUNT = { email: "buyer@demo.bigzone.dev", password: "Demo@1234" };

const SignIn = () => {
  const onAuthSuccess = useAuthSuccess();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const notice = sessionStorage.getItem("authNotice");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = "Enter your email address.";
    else if (!EMAIL_REGEX.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (!form.password) next.password = "Enter your password.";
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;

    setSubmitting(true);
    setFormError("");
    try {
      const data = await loginAPI({ email: form.email.trim(), password: form.password });
      onAuthSuccess(data.user);
    } catch (error) {
      setFormError(error.message || "Could not sign you in. Please try again.");
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setForm(DEMO_ACCOUNT);
    setErrors({});
    setFormError("");
  };

  return (
    <AuthLayout>
      <div className="auth-head">
        <h1>Welcome back</h1>
        <p>Sign in to continue to your BIGZONE account.</p>
      </div>
      {notice && (
        <div className="alert alert-info" role="status">
          <i className="fas fa-circle-info" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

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
            name="email"
            type="email"
            className={`input ${errors.email ? "is-invalid" : ""}`}
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <span id="email-error" className="field-error" role="alert">
              {errors.email}
            </span>
          )}
        </div>

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
        />

        <div className="auth-row">
          <span />
          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? "Signing in" : "Sign in"}
        </button>
      </form>

      {import.meta.env.DEV && (
        <div className="auth-demo">
          <button type="button" className="btn btn-soft btn-sm" onClick={fillDemo}>
            <i className="fas fa-wand-magic-sparkles" aria-hidden="true" />
            Use demo account ({DEMO_ACCOUNT.email} / {DEMO_ACCOUNT.password})
          </button>
        </div>
      )}

      <p className="auth-foot">
        New to BIGZONE? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
};

export default SignIn;
