import { useState } from "react";

const PasswordField = ({ id, label, value, onChange, error, autoComplete, help, children, required = true }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label} {required && <span className="req" aria-hidden="true">*</span>}
      </label>
      <div className="input-group">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          className={`input ${error ? "is-invalid" : ""}`}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="input-group-btn"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
      {!error && help && <span className="field-help">{help}</span>}
      {children}
    </div>
  );
};

export default PasswordField;
