import { API_BASE_URL } from "../../config.js";

export const sendProductForm = async (path, method, formData) => {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { method, body: formData, credentials: "include" });
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }

  const raw = await response.text();
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  return { ok: response.ok, status: response.status, data };
};
