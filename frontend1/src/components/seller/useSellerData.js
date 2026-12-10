import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../services/api.js";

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
      const data = await apiRequest("/orders/seller-summary");
      setState({ summary: data.summary, loading: false, error: "" });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
};
