import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../../services/api.js";
import AuthLayout from "./AuthLayout.jsx";
import PasswordField from "./PasswordField.jsx";
import { useAuthSuccess } from "./useAuthSuccess.js";
import { hasErrors } from "./validators.js";

const ResetPassword = () => {
  const { token } = useParams();
  const onAuthSuccess = useAuthSuccess();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (form.password.length < 6) next.password = "Password must be at least 6 characters.";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    if (hasErrors(next)) return;

    setSubmitting(true);
    setFormError("");
    try {
      const data = await apiRequest(`/users/reset-password/${encodeURIComponent(token)}`, {
        method: "POST",
        body: { password: form.password },
      });
      onAuthSuccess(data.user);
    } catch (error) {
      setFormError(error.message || "Could not reset your password.");
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-head">
        <h1>Set a new password</h1>
        <p>Choose a new password for your account. You will be signed in right after.</p>
      </div>

      <form className="stack" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>
              {formError} <Link to="/forgot-password">Request a new link</Link>
            </span>
          </div>
        )}

        <PasswordField
          id="password"
          label="New password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="new-password"
          help="At least 6 characters."
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? "Saving" : "Reset password"}
        </button>
      </form>

      <p className="auth-foot">
        <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default ResetPassword;
