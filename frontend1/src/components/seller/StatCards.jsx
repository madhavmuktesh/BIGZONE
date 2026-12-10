import { formatINR } from "../../utils/format.js";
import { LOW_STOCK_LIMIT, stockOf } from "./sellerUtils.js";

const StatCard = ({ icon, label, value, tone, loading }) => (
  <div className="card card-pad-sm sd-stat">
    <span className={`sd-stat-icon sd-tone-${tone}`} aria-hidden="true">
      <i className={`fas ${icon}`} />
    </span>
    <div className="sd-stat-body">
      <span className="sd-stat-label">{label}</span>
      {loading ? (
        <span className="skeleton sd-stat-skeleton" aria-hidden="true" />
      ) : (
        <strong className="sd-stat-value">{value}</strong>
      )}
    </div>
  </div>
);

const StatCards = ({ products, orderSummary }) => {
  const items = products.items;
  const lowStock = items.filter((p) => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK_LIMIT).length;
  const outOfStock = items.filter((p) => stockOf(p) === 0).length;
  const summary = orderSummary.summary;
  const ordersLoading = orderSummary.loading;
  const dash = "-";

  return (
    <section className="sd-stats" aria-label="Store overview">
      <StatCard
        icon="fa-boxes-stacked"
        label="Total products"
        value={products.error ? dash : items.length}
        tone="primary"
        loading={products.loading}
      />
      <StatCard
        icon="fa-triangle-exclamation"
        label={`Low stock (${LOW_STOCK_LIMIT} or fewer)`}
        value={products.error ? dash : lowStock}
        tone="warning"
        loading={products.loading}
      />
      <StatCard
        icon="fa-ban"
        label="Out of stock"
        value={products.error ? dash : outOfStock}
        tone="danger"
        loading={products.loading}
      />
      <StatCard
        icon="fa-receipt"
        label="Total orders"
        value={summary ? summary.total : dash}
        tone="info"
        loading={ordersLoading}
      />
      <StatCard
        icon="fa-hourglass-half"
        label="Pending orders"
        value={summary ? summary.pending : dash}
        tone="warning"
        loading={ordersLoading}
      />
      <StatCard
        icon="fa-indian-rupee-sign"
        label="Revenue (excl. cancelled)"
        value={summary ? formatINR(summary.revenue) : dash}
        tone="success"
        loading={ordersLoading}
      />
    </section>
  );
};

export default StatCards;
