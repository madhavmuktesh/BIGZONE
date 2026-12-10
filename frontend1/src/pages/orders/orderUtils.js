import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { API_BASE_URL } from "../../config.js";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, TAX_RATE } from "../../constants.js";

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatMoney = (value) => moneyFormatter.format(Number(value) || 0);

const round2 = (n) => Math.round(n * 100) / 100;

export const calcCosts = (subtotal) => {
  const safeSubtotal = Number(subtotal) || 0;
  const tax = round2(safeSubtotal * TAX_RATE);
  const shipping = safeSubtotal > 0 && safeSubtotal <= FREE_SHIPPING_THRESHOLD ? FLAT_SHIPPING_FEE : 0;
  return { subtotal: safeSubtotal, tax, shipping, total: round2(safeSubtotal + tax + shipping) };
};

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "-";

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "-";

export const orderCode = (order) => `#${String(order?._id || "").slice(-8).toUpperCase()}`;

export const productImage = (product) => product?.images?.[0]?.url || "";

const fileNameFromHeader = (header) => {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header || "");
  return match ? decodeURIComponent(match[1]) : "";
};

const downloadInvoiceFile = async (order) => {
  const response = await fetch(`${API_BASE_URL}/orders/${order._id}/invoice`, { credentials: "include" });

  if (!response.ok) {
    let message = "Could not download the invoice.";
    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      message = `Could not download the invoice (status ${response.status}).`;
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const fallbackName = `${order.invoiceNumber || `INV-${String(order._id).slice(-8).toUpperCase()}`}.pdf`;
  const fileName = fileNameFromHeader(response.headers.get("Content-Disposition")) || fallbackName;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const useInvoiceDownload = () => {
  const [busyId, setBusyId] = useState(null);

  const download = useCallback(async (order) => {
    setBusyId(order._id);
    try {
      await downloadInvoiceFile(order);
    } catch (error) {
      toast.error(error.message || "Could not download the invoice.");
    } finally {
      setBusyId(null);
    }
  }, []);

  return { download, busyId };
};
