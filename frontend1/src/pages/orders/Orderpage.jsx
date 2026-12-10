import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api.js";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import StatusBadge from "../../components/ui/StatusBadge.jsx";
import { CancelOrderModal, LineImage, TrackingNumber } from "./OrderParts.jsx";
import { formatDate, formatMoney, orderCode, productImage, useInvoiceDownload } from "./orderUtils.js";
import "../../styles/orders.css";

const PAGE_SIZE = 6;
const MAX_VISIBLE_ITEMS = 3;
const SEARCH_DELAY = 400;

const TABS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const OrdersSkeleton = () => (
  <div className="ord-grid" aria-busy="true" aria-label="Loading your orders">
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="card card-pad">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton ord-skel-body" />
      </div>
    ))}
  </div>
);

const OrderItems = ({ order }) => {
  const visible = order.products.slice(0, MAX_VISIBLE_ITEMS);
  const hidden = order.products.length - visible.length;

  return (
    <ul className="ord-items">
      {visible.map((item, index) => {
        const product = item.product;
        const name = product?.productname || "Product no longer available";
        return (
          <li key={`${product?._id || "removed"}-${index}`} className="ord-item">
            <LineImage src={productImage(product)} alt={product ? name : ""} className="thumb ord-thumb" />
            <div className="grow">
              {product ? (
                <Link to={`/products/${product._id}`} className="ord-item-name">
                  {name}
                </Link>
              ) : (
                <span className="ord-item-name">{name}</span>
              )}
              <p className="muted text-sm">
                Qty {item.quantity} x {formatMoney(item.priceAtPurchase)}
              </p>
            </div>
            <strong className="ord-item-total">{formatMoney(item.priceAtPurchase * item.quantity)}</strong>
          </li>
        );
      })}
      {hidden > 0 && (
        <li className="ord-more">
          + {hidden} more {hidden === 1 ? "item" : "items"}
        </li>
      )}
    </ul>
  );
};

const OrderCard = ({ order, invoiceBusy, onInvoice, onCancel }) => (
  <article className="card ord-card" aria-label={`Order ${orderCode(order)}`}>
    <header className="ord-card-head">
      <div>
        <p className="ord-code">Order {orderCode(order)}</p>
        <p className="muted text-sm">Placed on {formatDate(order.orderPlacedAt || order.createdAt)}</p>
      </div>
      <StatusBadge status={order.orderStatus} />
    </header>

    <div className="ord-card-body">
      <OrderItems order={order} />
    </div>

    <footer className="ord-card-foot">
      <div className="ord-card-sum">
        {order.trackingNumber ? <TrackingNumber value={order.trackingNumber} /> : <span />}
        <div className="ord-total">
          <span className="muted text-xs">Total</span>
          <strong>{formatMoney(order.totalCost)}</strong>
        </div>
      </div>
      <div className="ord-actions">
        <Link to={`/orders/${order._id}`} className="btn btn-dark btn-sm">
          View details
        </Link>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onInvoice(order)}
          disabled={invoiceBusy}
        >
          {invoiceBusy ? (
            <span className="spinner" aria-hidden="true" />
          ) : (
            <i className="fas fa-file-arrow-down" aria-hidden="true" />
          )}
          Invoice
        </button>
        {order.canBeCancelled && (
          <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => onCancel(order)}>
            Cancel
          </button>
        )}
      </div>
    </footer>
  </article>
);

const useDebounced = (value, delay) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

const OrdersPage = () => {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ loading: true, error: "", orders: [], pagination: null });
  const [cancelTarget, setCancelTarget] = useState(null);
  const { download, busyId } = useInvoiceDownload();

  const debouncedSearch = useDebounced(searchInput.trim(), SEARCH_DELAY);
  const searchTerm = debouncedSearch.length >= 2 ? debouncedSearch : "";
  const searchTooShort = searchInput.trim().length === 1;

  useEffect(() => {
    let active = true;

    const run = async () => {
      setState((prev) => ({ ...prev, loading: true, error: "" }));
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      let path;
      if (searchTerm) {
        params.set("name", searchTerm);
        path = `/orders/search?${params}`;
      } else {
        if (status) params.set("status", status);
        path = `/orders/my-orders?${params}`;
      }

      try {
        const data = await apiRequest(path);
        if (!active) return;
        const nextOrders = data.orders || [];
        const nextPagination = data.pagination || null;
        if (nextOrders.length === 0 && page > 1) {
          setPage(Math.max(1, nextPagination?.totalPages || 1));
          return;
        }
        setState({ loading: false, error: "", orders: nextOrders, pagination: nextPagination });
      } catch (err) {
        if (active) {
          setState({ loading: false, error: err.message || "Could not load your orders.", orders: [], pagination: null });
        }
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [status, page, searchTerm, reloadKey]);

  const selectStatus = (value) => {
    setStatus(value);
    setSearchInput("");
    setPage(1);
  };

  const changeSearch = (event) => {
    const value = event.target.value;
    setSearchInput(value);
    setStatus("");
    setPage(1);
  };

  const changePage = (next) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelled = () => {
    setCancelTarget(null);
    setReloadKey((key) => key + 1);
  };

  const { loading, error, orders, pagination } = state;
  const activeLabel = TABS.find((tab) => tab.value === status)?.label.toLowerCase();

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My orders" }]} />
        <div className="page-header">
          <div>
            <h1>My orders</h1>
            <p>Track, review and manage everything you have ordered.</p>
          </div>
        </div>

        <div className="ord-toolbar">
          <div className="ord-filters" role="group" aria-label="Filter orders by status">
            {TABS.map((tab) => (
              <button
                key={tab.value || "all"}
                type="button"
                aria-pressed={!searchTerm && status === tab.value}
                className={`chip ${!searchTerm && status === tab.value ? "is-active" : ""}`}
                onClick={() => selectStatus(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="field ord-search">
            <label className="label sr-only" htmlFor="ord-search-input">
              Search orders by product name
            </label>
            <div className="ord-search-box">
              <i className="fas fa-magnifying-glass" aria-hidden="true" />
              <input
                id="ord-search-input"
                type="search"
                className="input"
                placeholder="Search by product name"
                value={searchInput}
                onChange={changeSearch}
                autoComplete="off"
              />
            </div>
            {searchTooShort && <span className="field-help">Type at least 2 characters to search.</span>}
          </div>
        </div>

        <div className="ord-results" aria-live="polite">
          {loading && <OrdersSkeleton />}

          {!loading && error && (
            <div className="alert alert-error" role="alert">
              <span className="grow">{error}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <EmptyState
              icon="fa-box-open"
              title={
                searchTerm
                  ? `No orders found for "${searchTerm}"`
                  : status
                    ? `No ${activeLabel} orders`
                    : "You have not placed any orders yet"
              }
              message={
                searchTerm || status
                  ? "Try a different search or filter."
                  : "When you place an order it will show up here."
              }
              actionLabel={searchTerm || status ? undefined : "Start shopping"}
              actionTo={searchTerm || status ? undefined : "/search"}
            />
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="ord-grid">
              {orders.map((order) => (
                <OrderCard
                  key={order._id}
                  order={order}
                  invoiceBusy={busyId === order._id}
                  onInvoice={download}
                  onCancel={setCancelTarget}
                />
              ))}
            </div>
          )}
        </div>

        {!loading && !error && pagination && (
          <Pagination page={pagination.currentPage} totalPages={pagination.totalPages} onChange={changePage} />
        )}
      </div>

      <CancelOrderModal key={cancelTarget?._id} order={cancelTarget} onClose={() => setCancelTarget(null)} onCancelled={handleCancelled} />
    </main>
  );
};

export default OrdersPage;
