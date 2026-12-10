import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { apiRequest } from "../../services/api.js";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import StatusBadge from "../../components/ui/StatusBadge.jsx";
import { CancelOrderModal, LineImage, OrderConfirmation, TrackingNumber } from "./OrderParts.jsx";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  orderCode,
  productImage,
  useInvoiceDownload,
} from "./orderUtils.js";
import "../../styles/orders.css";

const FLOW = [
  { status: "pending", label: "Placed", icon: "fa-clipboard-list" },
  { status: "confirmed", label: "Confirmed", icon: "fa-circle-check" },
  { status: "processing", label: "Processing", icon: "fa-gears" },
  { status: "shipped", label: "Shipped", icon: "fa-truck-fast" },
  { status: "delivered", label: "Delivered", icon: "fa-box-open" },
];

const PAYMENT_LABELS = { COD: "Cash on delivery" };

const classifyError = (message) => {
  if (/not authorized/i.test(message)) return "forbidden";
  if (/not found|invalid/i.test(message)) return "missing";
  return "failed";
};

const Stepper = ({ order }) => {
  const currentIndex = FLOW.findIndex((step) => step.status === order.orderStatus);
  const reachedAt = (status) => order.statusHistory?.find((entry) => entry.status === status)?.updatedAt;

  return (
    <ol className="ord-stepper" aria-label="Order progress">
      {FLOW.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        const date = reachedAt(step.status);
        return (
          <li
            key={step.status}
            className={`ord-step ${done ? "is-done" : ""} ${current ? "is-current" : ""}`}
            aria-current={current ? "step" : undefined}
          >
            <span className="ord-step-dot">
              <i className={`fas ${done ? "fa-check" : step.icon}`} aria-hidden="true" />
            </span>
            <span className="ord-step-label">{step.label}</span>
            {date && (done || current) && <span className="ord-step-date">{formatDate(date)}</span>}
          </li>
        );
      })}
    </ol>
  );
};

const CancelledBanner = ({ order }) => (
  <div className="alert alert-error ord-cancelled" role="status">
    <i className="fas fa-ban" aria-hidden="true" />
    <div>
      <strong>This order was cancelled{order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ""}.</strong>
      {order.cancellationReason && <p>Reason: {order.cancellationReason}</p>}
    </div>
  </div>
);

const ItemsTable = ({ order }) => (
  <div className="table-wrap ord-table">
    <table className="table">
      <thead>
        <tr>
          <th scope="col">Product</th>
          <th scope="col">Price</th>
          <th scope="col">Qty</th>
          <th scope="col" className="text-right">
            Total
          </th>
        </tr>
      </thead>
      <tbody>
        {order.products.map((item, index) => {
          const product = item.product;
          const name = product?.productname || "Product no longer available";
          return (
            <tr key={`${product?._id || "removed"}-${index}`}>
              <td>
                <div className="ord-product-cell">
                  <LineImage src={productImage(product)} alt={product ? name : ""} className="thumb ord-thumb" />
                  {product ? (
                    <Link to={`/products/${product._id}`} className="ord-item-name">
                      {name}
                    </Link>
                  ) : (
                    <span className="ord-item-name">{name}</span>
                  )}
                </div>
              </td>
              <td data-label="Price">{formatMoney(item.priceAtPurchase)}</td>
              <td data-label="Qty">{item.quantity}</td>
              <td data-label="Total" className="text-right fw-700">
                {formatMoney(item.priceAtPurchase * item.quantity)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const History = ({ history }) => {
  const entries = [...(history || [])].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return (
    <ol className="timeline">
      {entries.map((entry, index) => (
        <li key={`${entry.status}-${entry.updatedAt}-${index}`}>
          <div className="row row-wrap">
            <StatusBadge status={entry.status} />
            <span className="muted text-sm">{formatDateTime(entry.updatedAt)}</span>
          </div>
          {entry.note && <p className="text-sm mt-1">{entry.note}</p>}
        </li>
      ))}
    </ol>
  );
};

const DetailsSkeleton = () => (
  <div className="stack" aria-busy="true" aria-label="Loading order">
    <div className="skeleton ord-skel-body" />
    <div className="ord-detail-grid">
      <div className="skeleton ord-skel-tall ord-d-items" />
      <div className="skeleton ord-skel-tall ord-d-side" />
    </div>
  </div>
);

const OrderDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const [state, setState] = useState({ loading: true, error: "", order: null });
  const [cancelOpen, setCancelOpen] = useState(false);
  const { download, busyId } = useInvoiceDownload();

  const load = useCallback(async () => {
    setState({ loading: true, error: "", order: null });
    try {
      const data = await apiRequest(`/orders/${id}`);
      setState({ loading: false, error: "", order: data.order });
    } catch (err) {
      setState({ loading: false, error: err.message || "Could not load this order.", order: null });
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const { loading, error, order } = state;
  const crumbs = [
    { label: "Home", to: "/" },
    { label: "My orders", to: "/orders" },
    { label: order ? orderCode(order) : "Order" },
  ];

  if (loading) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <DetailsSkeleton />
        </div>
      </main>
    );
  }

  if (error || !order) {
    const kind = classifyError(error);
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          {kind === "failed" ? (
            <div className="alert alert-error" role="alert">
              <span className="grow">{error}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
                Try again
              </button>
            </div>
          ) : (
            <EmptyState
              icon={kind === "forbidden" ? "fa-lock" : "fa-magnifying-glass"}
              title={kind === "forbidden" ? "You cannot view this order" : "Order not found"}
              message={
                kind === "forbidden"
                  ? "This order belongs to another account."
                  : "We could not find an order with this link. It may have been removed."
              }
              actionLabel="Back to my orders"
              actionTo="/orders"
            />
          )}
        </div>
      </main>
    );
  }

  const costs = order.costBreakdown || {};
  const address = order.shippingAddress || {};
  const cancelled = order.orderStatus === "cancelled";
  const justPlaced = Boolean(location.state?.justPlaced) && order.orderStatus === "pending";

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={crumbs} />

        {justPlaced && <OrderConfirmation order={order} />}

        <div className="page-header">
          <div>
            <div className="row row-wrap">
              <h1>Order {orderCode(order)}</h1>
              <StatusBadge status={order.orderStatus} />
            </div>
            <p>Placed on {formatDateTime(order.orderPlacedAt || order.createdAt)}</p>
          </div>
          <div className="page-header-actions">
            <Link to="/orders" className="btn btn-secondary">
              <i className="fas fa-arrow-left" aria-hidden="true" /> All orders
            </Link>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => download(order)}
              disabled={busyId === order._id}
            >
              {busyId === order._id ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <i className="fas fa-file-arrow-down" aria-hidden="true" />
              )}
              Download invoice
            </button>
            {order.canBeCancelled && (
              <button type="button" className="btn btn-danger-outline" onClick={() => setCancelOpen(true)}>
                Cancel order
              </button>
            )}
          </div>
        </div>

        <section className="card card-pad ord-progress" aria-label="Order status">
          {cancelled ? <CancelledBanner order={order} /> : <Stepper order={order} />}
          {(order.trackingNumber ||
            (!cancelled && order.estimatedDelivery && order.orderStatus !== "delivered") ||
            (order.orderStatus === "delivered" && (order.deliveredAt || order.actualDelivery))) && (
            <div className="ord-progress-meta">
              {!cancelled && order.estimatedDelivery && order.orderStatus !== "delivered" && (
                <p className="text-sm muted">
                  <i className="fas fa-calendar-day" aria-hidden="true" /> Estimated delivery{" "}
                  <strong>{formatDate(order.estimatedDelivery)}</strong>
                </p>
              )}
              {order.orderStatus === "delivered" && (order.deliveredAt || order.actualDelivery) && (
                <p className="text-sm muted">
                  <i className="fas fa-circle-check" aria-hidden="true" /> Delivered on{" "}
                  <strong>{formatDate(order.deliveredAt || order.actualDelivery)}</strong>
                </p>
              )}
              {order.trackingNumber && <TrackingNumber value={order.trackingNumber} />}
            </div>
          )}
        </section>

        <div className="ord-detail-grid mt-5">
          <section className="stack-sm ord-d-items" aria-labelledby="ord-items-title">
            <h2 id="ord-items-title" className="ord-section-title">
              Items ({order.products.length})
            </h2>
            <ItemsTable order={order} />
          </section>

          <section className="card card-pad ord-d-history" aria-labelledby="ord-history-title">
            <h2 id="ord-history-title" className="card-title">
              Status history
            </h2>
            {order.statusHistory?.length > 0 ? (
              <History history={order.statusHistory} />
            ) : (
              <p className="muted">No status updates yet.</p>
            )}
          </section>

          <aside className="ord-d-side" aria-label="Order information">
            <section className="card card-pad">
              <h2 className="card-title">Cost breakdown</h2>
              <div className="stack-sm">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatMoney(costs.subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>GST</span>
                  <span>{formatMoney(costs.tax)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>{costs.shipping > 0 ? formatMoney(costs.shipping) : "Free"}</span>
                </div>
                {costs.discount > 0 && (
                  <div className="summary-row">
                    <span>Discount</span>
                    <span>-{formatMoney(costs.discount)}</span>
                  </div>
                )}
                <hr className="divider" />
                <div className="summary-row total">
                  <span>Total</span>
                  <span>{formatMoney(order.totalCost)}</span>
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <h2 className="card-title">Payment</h2>
              <dl className="ord-kv">
                <div>
                  <dt>Method</dt>
                  <dd>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <span className={`badge ${order.paymentStatus === "completed" ? "badge-success" : "badge-warning"}`}>
                      {order.paymentStatus}
                    </span>
                  </dd>
                </div>
                {order.invoiceNumber && (
                  <div>
                    <dt>Invoice</dt>
                    <dd>{order.invoiceNumber}</dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="card card-pad">
              <h2 className="card-title">Shipping address</h2>
              <address className="ord-address">
                <strong>{address.fullName}</strong>
                <span>
                  {address.house}, {address.area}
                </span>
                <span>
                  {address.city}, {address.state} - {address.pincode}
                </span>
                <span>{address.country}</span>
                <span className="muted">
                  <i className="fas fa-phone" aria-hidden="true" /> {address.mobile}
                </span>
              </address>
            </section>
          </aside>
        </div>
      </div>

      {cancelOpen && (
        <CancelOrderModal
          order={order}
          onClose={() => setCancelOpen(false)}
          onCancelled={(updated) => {
            setCancelOpen(false);
            setState({ loading: false, error: "", order: updated });
          }}
        />
      )}
    </main>
  );
};

export default OrderDetailsPage;
