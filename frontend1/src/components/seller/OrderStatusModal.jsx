import { useState } from "react";
import Modal from "../ui/Modal.jsx";
import { orderCode } from "./sellerUtils.js";

const MAX_REASON = 300;
const MAX_TRACKING = 60;

const OrderStatusModal = ({ mode, order, busy, onClose, onSubmit }) => {
  const isShip = mode === "ship";
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError(isShip ? "Enter the tracking number" : "Enter a reason for cancelling");
      return;
    }
    if (isShip) onSubmit({ status: "shipped", trackingNumber: trimmed });
    else onSubmit({ status: "cancelled", cancellationReason: trimmed });
  };

  const formId = `sd-status-form-${order._id}`;
  const limit = isShip ? MAX_TRACKING : MAX_REASON;

  return (
    <Modal
      open
      title={isShip ? "Mark order as shipped" : "Cancel this order"}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            {isShip ? "Back" : "Keep order"}
          </button>
          <button
            type="submit"
            form={formId}
            className={`btn ${isShip ? "btn-primary" : "btn-danger"}`}
            disabled={busy}
          >
            {busy ? "Saving..." : isShip ? "Mark as shipped" : "Cancel order"}
          </button>
        </>
      }
    >
      <form id={formId} className="stack" onSubmit={submit} noValidate>
        <p className="muted">
          Order <strong>{orderCode(order)}</strong>
          {isShip
            ? ". The buyer will see this tracking number on their order."
            : ". Stock for the items will be returned and the buyer will see the reason."}
        </p>
        <div className="field">
          <label className="label" htmlFor={`${formId}-input`}>
            {isShip ? "Tracking number" : "Reason for cancelling"} <span className="req">*</span>
          </label>
          {isShip ? (
            <input
              id={`${formId}-input`}
              className={`input ${error ? "is-invalid" : ""}`}
              value={value}
              maxLength={limit}
              autoFocus
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
            />
          ) : (
            <textarea
              id={`${formId}-input`}
              className={`textarea ${error ? "is-invalid" : ""}`}
              value={value}
              maxLength={limit}
              autoFocus
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
            />
          )}
          {error ? (
            <span className="field-error" role="alert">
              {error}
            </span>
          ) : (
            !isShip && (
              <span className="field-help">
                {value.length}/{limit}
              </span>
            )
          )}
        </div>
      </form>
    </Modal>
  );
};

export default OrderStatusModal;
