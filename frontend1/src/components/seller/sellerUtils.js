export const LOW_STOCK_LIMIT = 5;

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export const NEXT_STEP = {
  pending: { status: "confirmed", label: "Confirm order", icon: "fa-check" },
  confirmed: { status: "processing", label: "Start processing", icon: "fa-box-open" },
  processing: { status: "shipped", label: "Mark as shipped", icon: "fa-truck" },
  shipped: { status: "delivered", label: "Mark as delivered", icon: "fa-circle-check" },
};

export const CANCELLABLE_STATUSES = ["pending", "confirmed", "processing"];

const MERGE_FIELDS = [
  "orderStatus",
  "trackingNumber",
  "cancellationReason",
  "statusHistory",
  "paymentStatus",
  "confirmedAt",
  "shippedAt",
  "deliveredAt",
  "cancelledAt",
  "actualDelivery",
];

export const stockOf = (product) => Number(product?.stock?.quantity) || 0;

export const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const orderCode = (order) => order.invoiceNumber || `#${String(order._id).slice(-8).toUpperCase()}`;

export const mergeOrderUpdate = (order, updated) => {
  const next = { ...order };
  MERGE_FIELDS.forEach((field) => {
    if (updated[field] !== undefined) next[field] = updated[field];
  });
  return next;
};
