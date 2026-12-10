import { useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../../services/api.js";
import PasswordField from "./PasswordField.jsx";
import { hasErrors } from "./validators.js";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

const ChangePasswordForm = () => {
  const [form, setForm] = useState(EMPTY);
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
    if (!form.currentPassword) next.currentPassword = "Enter your current password.";
    if (form.newPassword.length < 6) next.newPassword = "New password must be at least 6 characters.";
    else if (form.newPassword === form.currentPassword) next.newPassword = "Choose a password different from the current one.";
    if (form.confirmPassword !== form.newPassword) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    if (hasErrors(next)) return;

    setSubmitting(true);
    setFormError("");
    try {
      await apiRequest("/users/change-password", {
        method: "POST",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      toast.success("Password changed");
      setForm(EMPTY);
    } catch (error) {
      setFormError(error.message || "Could not change your password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="acc-pw-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="alert alert-error" role="alert">
          <i className="fas fa-circle-exclamation" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}
      <PasswordField
        id="currentPassword"
        label="Current password"
        value={form.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
        autoComplete="current-password"
      />
      <PasswordField
        id="newPassword"
        label="New password"
        value={form.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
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
      <div className="acc-pw-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? "Updating" : "Update password"}
        </button>
      </div>
    </form>
  );
};

export default ChangePasswordForm;
