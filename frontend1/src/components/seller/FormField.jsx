const CONTROL_CLASS = { input: "input", select: "select", textarea: "textarea" };

const FormField = ({ id, label, required, error, help, as = "input", className = "", children, ...rest }) => {
  const Control = as;
  const describedBy = error ? `${id}-error` : help ? `${id}-help` : undefined;

  return (
    <div className={`field ${className}`}>
      <label className="label" htmlFor={id}>
        {label} {required && <span className="req" aria-hidden="true">*</span>}
      </label>
      <Control
        id={id}
        className={`${CONTROL_CLASS[as]} ${error ? "is-invalid" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        {...rest}
      >
        {children}
      </Control>
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      ) : (
        help && (
          <span id={`${id}-help`} className="field-help">
            {help}
          </span>
        )
      )}
    </div>
  );
};

export default FormField;
