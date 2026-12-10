import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../../services/api.js";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import Pagination from "../ui/Pagination.jsx";
import OrderCard from "./OrderCard.jsx";
import OrderStatusModal from "./OrderStatusModal.jsx";
import { ORDER_STATUSES, mergeOrderUpdate, orderCode } from "./sellerUtils.js";

const PAGE_SIZE = 10;

const OrdersSkeleton = () => (
  <div className="sd-orders" aria-busy="true" aria-label="Loading orders">
    {[0, 1, 2].map((i) => (
      <div key={i} className="skeleton sd-order-skeleton" />
    ))}
  </div>
);

const OrdersTab = ({ onOrdersChanged }) => {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ orders: [], pagination: null, loading: true, error: "" });
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    let ignore = false;
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    const query = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (filter !== "all") query.set("status", filter);

    apiRequest(`/orders/seller-orders?${query}`)
      .then((data) => {
        if (ignore) return;
        if (!data.orders?.length && page > 1) {
          setPage(page - 1);
          return;
        }
        setState({ orders: data.orders || [], pagination: data.pagination || null, loading: false, error: "" });
      })
      .catch((error) => {
        if (ignore) return;
        setState((prev) => ({ ...prev, loading: false, error: error.message }));
      });

    return () => {
      ignore = true;
    };
  }, [filter, page, reloadKey]);

  const changeFilter = (next) => {
    setFilter(next);
    setPage(1);
  };

  const updateStatus = async (order, payload) => {
    setBusyId(order._id);
    try {
      const data = await apiRequest(`/orders/${order._id}/status`, { method: "PATCH", body: payload });
      if (filter !== "all" && payload.status !== filter) {
        setReloadKey((key) => key + 1);
      } else {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((row) => (row._id === order._id ? mergeOrderUpdate(row, data.order) : row)),
        }));
      }
      toast.success(`Order ${orderCode(order)} is now ${payload.status}`);
      setDialog(null);
      onOrdersChanged();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const advance = (order, next) => {
    if (next.status === "shipped") setDialog({ type: "ship", order });
    else if (next.status === "delivered") setDialog({ type: "deliver", order });
    else updateStatus(order, { status: next.status });
  };

  const { orders, pagination, loading, error } = state;
  const totalPages = pagination?.totalPages || 1;
  const modalBusy = dialog && busyId === dialog.order._id;

  return (
    <div className="stack">
      <div className="row row-wrap" role="group" aria-label="Filter orders by status">
        {["all", ...ORDER_STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            className={`chip ${filter === status ? "is-active" : ""}`}
            aria-pressed={filter === status}
            onClick={() => changeFilter(status)}
          >
            {status === "all" ? "All orders" : status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error sd-alert" role="alert">
          <i className="fas fa-circle-exclamation" aria-hidden="true" />
          <span className="grow">{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}

      {loading && orders.length === 0 && !error && <OrdersSkeleton />}

      {!loading && !error && orders.length === 0 && (
        <div className="card card-pad">
          <EmptyState
            icon="fa-receipt"
            title={filter === "all" ? "No orders yet" : `No ${filter} orders`}
            message={
              filter === "all"
                ? "When a buyer orders one of your products it will show up here."
                : "Try another status filter to see your other orders."
            }
          />
        </div>
      )}

      {orders.length > 0 && (
        <div className={`sd-orders ${loading ? "sd-dim" : ""}`} aria-busy={loading}>
          {orders.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              busy={busyId === order._id}
              onAdvance={advance}
              onCancel={(target) => setDialog({ type: "cancel", order: target })}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      {dialog && (dialog.type === "ship" || dialog.type === "cancel") && (
        <OrderStatusModal
          mode={dialog.type}
          order={dialog.order}
          busy={Boolean(modalBusy)}
          onClose={() => setDialog(null)}
          onSubmit={(payload) => updateStatus(dialog.order, payload)}
        />
      )}

      <ConfirmDialog
        open={dialog?.type === "deliver"}
        title="Mark order as delivered?"
        message={
          dialog?.type === "deliver"
            ? `Confirm that order ${orderCode(dialog.order)} reached the buyer. The payment will be marked as completed.`
            : ""
        }
        confirmLabel="Mark as delivered"
        loading={Boolean(modalBusy)}
        onConfirm={() => updateStatus(dialog.order, { status: "delivered" })}
        onCancel={() => !modalBusy && setDialog(null)}
      />
    </div>
  );
};

export default OrdersTab;
