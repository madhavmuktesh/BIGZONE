import { useState } from "react";
import { Link } from "react-router-dom";
import { registerAPI } from "../../services/api.js";
import AuthLayout from "./AuthLayout.jsx";
import PasswordField from "./PasswordField.jsx";
import { useAuthSuccess } from "./useAuthSuccess.js";
import { EMAIL_REGEX, PHONE_REGEX, passwordStrength, hasErrors } from "./validators.js";

const ROLES = [
  { value: "user", icon: "fa-bag-shopping", title: "Buyer", text: "Shop products and track orders" },
  { value: "seller", icon: "fa-store", title: "Seller", text: "List and sell your own products" },
];

const INITIAL = { fullname: "", email: "", phoneNumber: "", password: "", confirmPassword: "", role: "user" };

const validate = (form) => {
  const errors = {};
  if (!form.fullname.trim()) errors.fullname = "Enter your full name.";
  if (!form.email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_REGEX.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (!form.phoneNumber) errors.phoneNumber = "Enter your phone number.";
  else if (!PHONE_REGEX.test(form.phoneNumber)) errors.phoneNumber = "Phone number must be exactly 10 digits.";
  if (!form.password) errors.password = "Create a password.";
  else if (form.password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (!form.confirmPassword) errors.confirmPassword = "Confirm your password.";
  else if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords do not match.";
  return errors;
};

const RegisterPage = () => {
  const onAuthSuccess = useAuthSuccess();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const strength = passwordStrength(form.password);

  const handleChange = (event) => {
    const { name } = event.target;
    const value = name === "phoneNumber" ? event.target.value.replace(/\D/g, "").slice(0, 10) : event.target.value;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = validate(form);
    setErrors(next);
    if (hasErrors(next)) return;

    setSubmitting(true);
    setFormError("");
    try {
      const data = await registerAPI({
        fullname: form.fullname.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber,
        password: form.password,
        role: form.role,
      });
      onAuthSuccess(data.user);
    } catch (error) {
      setFormError(error.message || "Could not create your account. Please try again.");
      setSubmitting(false);
    }
  };

  const textField = (name, label, inputProps, span = false) => (
    <div className={`field ${span ? "span-2" : ""}`}>
      <label className="label" htmlFor={name}>
        {label} <span className="req" aria-hidden="true">*</span>
      </label>
      <input
        id={name}
        name={name}
        className={`input ${errors[name] ? "is-invalid" : ""}`}
        value={form[name]}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...inputProps}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="field-error" role="alert">
          {errors[name]}
        </span>
      )}
    </div>
  );

  return (
    <AuthLayout wide>
      <div className="auth-head">
        <h1>Create your account</h1>
        <p>Join BIGZONE to shop eco-friendly products or start selling.</p>
      </div>

      <form className="stack" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 6 }}>I want to</legend>
          <div className="auth-roles">
            {ROLES.map((role) => (
              <label key={role.value} className="auth-role">
                <input
                  type="radio"
                  name="role"
                  value={role.value}
                  checked={form.role === role.value}
                  onChange={handleChange}
                />
                <i className={`fas ${role.icon}`} aria-hidden="true" />
                <div>
                  <strong>{role.title}</strong>
                  <span>{role.text}</span>
                </div>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="form-grid">
          {textField("fullname", "Full name", { type: "text", autoComplete: "name" }, true)}
          {textField("email", "Email address", {
            type: "email",
            autoComplete: "email",
            placeholder: "you@example.com",
          })}
          {textField("phoneNumber", "Phone number", {
            type: "tel",
            inputMode: "numeric",
            autoComplete: "tel-national",
            placeholder: "10-digit number",
            maxLength: 10,
          })}
          <PasswordField
            id="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            autoComplete="new-password"
            help={form.password ? undefined : "At least 6 characters."}
          >
            {form.password && (
              <div className="auth-strength" data-level={strength.level} aria-live="polite">
                <div className="auth-strength-bar" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <span className="auth-strength-label">{strength.label}</span>
              </div>
            )}
          </PasswordField>
          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? "Creating account" : "Create account"}
        </button>
      </form>

      <p className="auth-foot">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default RegisterPage;
