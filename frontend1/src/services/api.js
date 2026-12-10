import { API_BASE_URL } from "../config.js";

const request = async (path, { method = "GET", body, headers } = {}) => {
  const isForm = body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers: { ...(isForm || body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
    body: body === undefined || isForm ? body : JSON.stringify(body),
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const apiRequest = request;

export const fetchAllPages = async (path, key = "products", pageSize = 500) => {
  const items = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= 50) {
    const separator = path.includes("?") ? "&" : "?";
    const data = await request(`${path}${separator}page=${page}&limit=${pageSize}`);
    items.push(...(data[key] || []));
    hasNext = Boolean(data.pagination?.hasNextPage);
    page += 1;
  }
  return items;
};

export const loginAPI = (credentials) => request("/users/login", { method: "POST", body: credentials });
export const registerAPI = (userData) => request("/users/register", { method: "POST", body: userData });
export const logoutAPI = () => request("/users/logout", { method: "POST" });
export const getCurrentUserAPI = () => request("/users/profile");
export const updateUserProfileAPI = (profileData) => request("/users/profile", { method: "PUT", body: profileData });

export const fetchCartAPI = () => request("/cart");
export const addItemToCartAPI = (productId, quantity = 1) =>
  request("/cart/items", { method: "POST", body: { productId, quantity } });
export const updateItemQuantityAPI = (productId, quantity) =>
  request(`/cart/items/${productId}`, { method: "PUT", body: { quantity } });
export const removeItemFromCartAPI = (productId) => request(`/cart/items/${productId}`, { method: "DELETE" });
export const clearCartAPI = () => request("/cart", { method: "DELETE" });
