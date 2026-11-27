const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function request(path, options = {}, token = null) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  getAuctions: (status) =>
    request(status ? `/auctions?status=${encodeURIComponent(status)}` : "/auctions"),
  getAuctionById: (id) => request(`/auctions/${id}`),
  getAuctionBids: (id) => request(`/auctions/${id}/bids`),
  getProducts: () => request("/products"),
  getCategories: () => request("/categories"),
  registerUser: (payload) =>
    request("/users/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  loginUser: (payload) =>
    request("/users/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getCurrentUser: (token) => request("/users/me", {}, token),
  createProduct: (payload, token) =>
    request(
      "/products",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
  createAuction: (payload, token) =>
    request(
      "/auctions",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
  placeBid: (payload, token) =>
    request(
      "/bids",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
};
