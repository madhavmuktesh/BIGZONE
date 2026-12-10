import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Modal from "../../components/ui/Modal.jsx";
import { apiRequest } from "../../services/api.js";
import { FREE_SHIPPING_THRESHOLD } from "../../constants.js";
import { calcCosts, formatMoney, orderCode } from "./orderUtils.js";
import "../../styles/orders.css";

export const CostSummary = ({ subtotal, itemCount, children }) => {
  const costs = calcCosts(subtotal);
  const unlocked = subtotal > FREE_SHIPPING_THRESHOLD;
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="stack">
      <div className="stack-sm">
        <div className="summary-row">
          <span>
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
          <span>{formatMoney(costs.subtotal)}</span>
        </div>
        <div className="summary-row">
          <span>GST (18%)</span>
          <span>{formatMoney(costs.tax)}</span>
        </div>
        <div className="summary-row">
          <span>Shipping</span>
          <span className={costs.shipping === 0 ? "cart-free" : undefined}>
            {costs.shipping === 0 ? "Free" : formatMoney(costs.shipping)}
          </span>
        </div>
      </div>
      <hr className="divider ord-flush" />
      <div className="summary-row total">
        <span>Total</span>
        <span>{formatMoney(costs.total)}</span>
      </div>

      <div className="cart-free-box">
        <p className="text-sm">
          {unlocked ? (
            <>
              <i className="fas fa-circle-check" aria-hidden="true" /> You have unlocked free shipping.
            </>
          ) : (
            <>
              <i className="fas fa-truck" aria-hidden="true" />{" "}
              {remaining > 0
                ? `Add ${formatMoney(remaining)} more to get free shipping`
                : "Add a little more to get free shipping"}
            </>
          )}
        </p>
        <div
          className="progress mt-2"
          role="progressbar"
          aria-label="Progress towards free shipping"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="text-xs muted mt-2">Orders above {formatMoney(FREE_SHIPPING_THRESHOLD)} ship free.</p>
      </div>
      {children}
    </div>
  );
};

export const TrackingNumber = ({ value }) => {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Tracking number copied");
    } catch {
      toast.error("Could not copy. Select the number and copy it manually.");
    }
  };

  return (
    <span className="ord-track">
      <i className="fas fa-truck-fast" aria-hidden="true" />
      <span className="ord-track-label">Tracking</span>
      <code>{value}</code>
      <button type="button" className="btn btn-ghost btn-icon ord-track-copy" onClick={copy} aria-label="Copy tracking number">
        <i className="far fa-copy" aria-hidden="true" />
      </button>
    </span>
  );
};

export const CancelOrderModal = ({ order, onClose, onCancelled }) => {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!order) return null;

  const close = () => {
    if (busy) return;
    setReason("");
    setError("");
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest(`/orders/${order._id}/cancel`, {
        method: "POST",
        body: { reason: reason.trim() },
      });
      toast.success("Order cancelled");
      setReason("");
      onCancelled(data.order);
    } catch (err) {
      setError(err.message || "Could not cancel this order.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Cancel this order?"
      onClose={close}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>
            Keep order
          </button>
          <button type="submit" form="ord-cancel-form" className="btn btn-danger" disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : null}
            {busy ? "Cancelling" : "Cancel order"}
          </button>
        </>
      }
    >
      <form id="ord-cancel-form" className="stack" onSubmit={submit}>
        <p className="muted text-sm">
          Items in this order will be returned to stock. This cannot be undone.
        </p>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="ord-cancel-reason">
            Reason (optional)
          </label>
          <textarea
            id="ord-cancel-reason"
            className="textarea"
            maxLength={300}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Tell us why you are cancelling"
          />
          <span className="field-help">{reason.length}/300</span>
        </div>
      </form>
    </Modal>
  );
};

export const LineImage = ({ src, alt, className = "thumb" }) =>
  src ? (
    <img className={className} src={src} alt={alt} loading="lazy" />
  ) : (
    <span className={`${className} ord-noimg`} aria-hidden="true">
      <i className="fas fa-image" />
    </span>
  );

export const OrderConfirmation = ({ order }) => (
  <section className="ord-confirm" role="status">
    <span className="ord-confirm-icon" aria-hidden="true">
      <i className="fas fa-check" />
    </span>
    <div className="ord-confirm-body">
      <h2>Thank you, your order is confirmed</h2>
      <p>
        Order {orderCode(order)} has been sent to the seller. You pay {formatMoney(order.totalCost)} in cash when it
        is delivered.
      </p>
      <ol className="ord-confirm-steps">
        <li>The seller confirms your order</li>
        <li>It ships and the tracking number appears on this page</li>
        <li>You pay on delivery</li>
      </ol>
    </div>
    <Link to="/search" className="btn btn-primary ord-confirm-cta">
      Continue shopping
    </Link>
  </section>
);
