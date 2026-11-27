const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  if (url.startsWith("/")) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

async function request(path, options = {}, token = null) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(!isFormData && options.body ? { "Content-Type": "application/json" } : {}),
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
  getAuctions: ({ status, categoryId, query, sort } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== "ALL") params.set("status", status);
    if (categoryId) params.set("categoryId", String(categoryId));
    if (query && query.trim()) params.set("query", query.trim());
    if (sort) params.set("sort", sort);
    const qs = params.toString();
    return request(qs ? `/auctions?${qs}` : "/auctions");
  },
  getAuctionById: (id) => request(`/auctions/${id}`),
  getAuctionBids: (id) => request(`/auctions/${id}/bids`),
  getProducts: () => request("/products"),
  getCategories: () => request("/categories"),
  getFeaturedSellers: () => request("/sellers/featured"),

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
  updateProfile: (payload, token) =>
    request(
      "/users/me",
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      token
    ),
  forgotPassword: (email) =>
    request("/users/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload) =>
    request("/users/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  uploadImage: (file, token) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(
      "/uploads",
      {
        method: "POST",
        body: formData,
      },
      token
    );
  },

  createProduct: (payload, token) =>
    request(
      "/products",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
  updateProduct: (id, payload, token) =>
    request(
      `/products/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      token
    ),
  deleteProduct: (id, token) =>
    request(
      `/products/${id}`,
      {
        method: "DELETE",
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
  cancelAuction: (id, token) =>
    request(
      `/auctions/${id}/cancel`,
      {
        method: "POST",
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

  getBuyerDashboard: (token) => request("/dashboard/buyer", {}, token),
  getSellerDashboard: (token) => request("/dashboard/seller", {}, token),

  getSavedProducts: (token) => request("/saved-products", {}, token),
  saveProduct: (productId, token) =>
    request(`/saved-products/${productId}`, { method: "POST" }, token),
  removeSavedProduct: (productId, token) =>
    request(`/saved-products/${productId}`, { method: "DELETE" }, token),
};
