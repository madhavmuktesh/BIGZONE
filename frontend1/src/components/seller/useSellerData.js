import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../services/api.js";

const SUMMARY_PAGE_SIZE = 100;
const SUMMARY_MAX_PAGES = 50;

const fetchAllSellerOrders = async () => {
  const orders = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= SUMMARY_MAX_PAGES) {
    const data = await apiRequest(`/orders/seller-orders?page=${page}&limit=${SUMMARY_PAGE_SIZE}`);
    orders.push(...(data.orders || []));
    hasNext = Boolean(data.pagination?.hasNextPage);
    page += 1;
  }
  return orders;
};

const summarize = (orders) => ({
  total: orders.length,
  pending: orders.filter((order) => order.orderStatus === "pending").length,
  revenue: orders
    .filter((order) => order.orderStatus !== "cancelled")
    .reduce((sum, order) => sum + (Number(order.totalAmount) || 0), 0),
});

export const useMyProducts = () => {
  const [state, setState] = useState({ items: [], loading: true, error: "" });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await apiRequest("/products/my-products");
      setState({ items: data.products || [], loading: false, error: "" });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const removeLocal = useCallback((id) => {
    setState((prev) => ({ ...prev, items: prev.items.filter((item) => item._id !== id) }));
  }, []);

  return { ...state, reload: load, removeLocal };
};

export const useOrderSummary = () => {
  const [state, setState] = useState({ summary: null, loading: true, error: "" });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: prev.summary === null, error: "" }));
    try {
      const orders = await fetchAllSellerOrders();
      setState({ summary: summarize(orders), loading: false, error: "" });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
};
