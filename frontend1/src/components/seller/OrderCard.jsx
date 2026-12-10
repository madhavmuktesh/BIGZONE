import { Link } from "react-router-dom";
import { formatINR } from "../../utils/format.js";
import StatusBadge from "../ui/StatusBadge.jsx";
import { CANCELLABLE_STATUSES, NEXT_STEP, formatDate, orderCode } from "./sellerUtils.js";

const AddressBlock = ({ address }) => {
  if (!address) return <p className="muted text-sm">No address on file</p>;
  const lines = [
    address.house,
    address.area,
    `${address.city}, ${address.state} ${address.pincode}`,
    address.country,
  ].filter(Boolean);
  return (
    <address className="sd-address">
      <strong>{address.fullName}</strong>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
      {address.mobile && <span>Phone: {address.mobile}</span>}
    </address>
  );
};

const OrderCard = ({ order, busy, onAdvance, onCancel }) => {
  const next = NEXT_STEP[order.orderStatus];
  const canCancel = CANCELLABLE_STATUSES.includes(order.orderStatus);
  const buyer = order.userId || {};
  const breakdown = order.costBreakdown || {};

  return (
    <article className="card sd-order" aria-label={`Order ${orderCode(order)}`}>
      <header className="sd-order-head">
        <div>
          <h3 className="sd-order-code">{orderCode(order)}</h3>
          <span className="muted text-sm">Placed on {formatDate(order.orderPlacedAt)}</span>
        </div>
        <StatusBadge status={order.orderStatus} />
      </header>

      <div className="sd-order-body">
        <ul className="sd-order-items">
          {order.products.map((item, index) => {
            const product = item.product || {};
            return (
              <li key={`${product._id || index}-${index}`} className="row">
                <img
                  className="thumb"
                  src={product.images?.[0]?.url}
                  alt={product.productname || "Product"}
                  loading="lazy"
                />
                <div className="grow">
                  {product._id ? (
                    <Link to={`/products/${product._id}`} className="fw-600">
                      {product.productname}
                    </Link>
                  ) : (
                    <span className="fw-600">Product no longer available</span>
                  )}
                  <div className="muted text-sm">
                    {item.quantity} x {formatINR(item.priceAtPurchase)}
                  </div>
                </div>
                <span className="fw-700">{formatINR(item.quantity * item.priceAtPurchase)}</span>
              </li>
            );
          })}
        </ul>

        <div className="sd-order-side">
          <div>
            <h4 className="sd-label">Buyer</h4>
            <div className="fw-600">{buyer.fullname || "Unknown buyer"}</div>
            {buyer.phoneNumber && <div className="muted text-sm">{buyer.phoneNumber}</div>}
            {buyer.email && <div className="muted text-sm sd-break">{buyer.email}</div>}
          </div>
          <div>
            <h4 className="sd-label">Ship to</h4>
            <AddressBlock address={order.shippingAddress} />
          </div>
        </div>
      </div>

      {(order.trackingNumber || order.cancellationReason) && (
        <div className="sd-order-notes">
          {order.trackingNumber && (
            <span>
              <i className="fas fa-truck" aria-hidden="true" /> Tracking number:{" "}
              <strong>{order.trackingNumber}</strong>
            </span>
          )}
          {order.cancellationReason && (
            <span>
              <i className="fas fa-circle-info" aria-hidden="true" /> Cancellation reason:{" "}
              {order.cancellationReason}
            </span>
          )}
        </div>
      )}

      <footer className="sd-order-foot">
        <div className="sd-order-totals">
          <div className="summary-row text-sm">
            <span>Your items</span>
            <span>{formatINR(order.sellerSubtotal ?? breakdown.subtotal)}</span>
          </div>
          {breakdown.tax > 0 && (
            <div className="summary-row text-sm">
              <span>Tax</span>
              <span>{formatINR(breakdown.tax)}</span>
            </div>
          )}
          {breakdown.shipping > 0 && (
            <div className="summary-row text-sm">
              <span>Shipping</span>
              <span>{formatINR(breakdown.shipping)}</span>
            </div>
          )}
          {breakdown.discount > 0 && (
            <div className="summary-row text-sm">
              <span>Discount</span>
              <span>-{formatINR(breakdown.discount)}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>Order total</span>
            <span>{formatINR(order.totalAmount)}</span>
          </div>
        </div>

        {(next || canCancel) && (
          <div className="sd-order-actions">
            {canCancel && (
              <button
                type="button"
                className="btn btn-danger-outline"
                disabled={busy}
                onClick={() => onCancel(order)}
              >
                Cancel order
              </button>
            )}
            {next && (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onAdvance(order, next)}>
                {busy ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <i className={`fas ${next.icon}`} aria-hidden="true" />
                )}{" "}
                {next.label}
              </button>
            )}
          </div>
        )}
      </footer>
    </article>
  );
};

export default OrderCard;
