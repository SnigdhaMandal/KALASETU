import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, resolveMediaUrl } from "../api/client";
import { useAuth } from "../context/useAuth";
import { formatDateTime, formatStatusLabel } from "../utils/time";

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export function SellerDashboardPage() {
  const { user, token, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("products");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  // Product create/edit form state
  const [editingProductId, setEditingProductId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryText, setGalleryText] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [uploading, setUploading] = useState(false);

  // Auction creation form state
  const [auctionProductId, setAuctionProductId] = useState("");
  const [startingPrice, setStartingPrice] = useState("");
  const [startTime, setStartTime] = useState(() => toLocalDateTimeInput(new Date()));
  const [endTime, setEndTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 48 * 60 * 60 * 1000))
  );

  // Profile settings state
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopDescription, setShopDescription] = useState("");

  const applySellerPayload = useCallback((dash, cats) => {
    setDashboard(dash);
    setCategories(cats);
    setCategoryId((prev) => prev || (cats[0] ? String(cats[0].id) : "1"));
    setProfileName(dash.profile.name || "");
    setProfilePhone(dash.profile.phone || "");
    setShopName(dash.profile.shopName || "");
    setShopDescription(dash.profile.shopDescription || "");

    const eligibleForAuction = dash.products.filter((p) => !p.hasOpenAuction);
    if (eligibleForAuction.length > 0) {
      setAuctionProductId((prev) => prev || String(eligibleForAuction[0].id));
    }
    setError("");
  }, []);

  const loadSellerData = useCallback(async () => {
    if (!token) return;
    try {
      const [dash, cats] = await Promise.all([
        api.getSellerDashboard(token),
        api.getCategories(),
      ]);
      applySellerPayload(dash, cats);
    } catch (err) {
      setError(err.message || "Failed to load seller dashboard.");
    } finally {
      setLoading(false);
    }
  }, [token, applySellerPayload]);

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (user.role !== "SELLER" && user.role !== "ADMIN") {
      navigate("/buyer/dashboard", { replace: true });
      return;
    }
    let active = true;
    Promise.all([api.getSellerDashboard(token), api.getCategories()])
      .then(([dash, cats]) => {
        if (active) applySellerPayload(dash, cats);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load seller dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, token, navigate, applySellerPayload]);

  const resetProductForm = () => {
    setEditingProductId(null);
    setTitle("");
    setDescription("");
    setImageUrl("");
    setGalleryText("");
    if (categories[0]) setCategoryId(String(categories[0].id));
  };

  const handleImageUpload = async (e, isPrimary) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice("");
    setNoticeError(false);

    try {
      const res = await api.uploadImage(file, token);
      if (isPrimary) {
        setImageUrl(res.url);
      } else {
        setGalleryText((prev) => (prev.trim() ? `${prev.trim()}\n${res.url}` : res.url));
      }
      setNotice("Image uploaded successfully.");
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setNotice("");
    setNoticeError(false);

    const galleryUrls = galleryText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title,
      description,
      imageUrl: imageUrl.trim() || null,
      galleryUrls,
      categoryId: Number(categoryId),
    };

    try {
      if (editingProductId) {
        await api.updateProduct(editingProductId, payload, token);
        setNotice("Product updated successfully.");
      } else {
        await api.createProduct(payload, token);
        setNotice("Product added to your studio catalog!");
      }
      resetProductForm();
      setActiveTab("products");
      await loadSellerData();
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Could not save product.");
    }
  };

  const handleEditProduct = (product) => {
    setEditingProductId(product.id);
    setTitle(product.title);
    setDescription(product.description);
    setImageUrl(product.imageUrl || "");
    setGalleryText((product.galleryUrls || []).join("\n"));
    setCategoryId(String(product.categoryId));
    setActiveTab("add-product");
  };

  const handleDeleteProduct = async (productId) => {
    setNotice("");
    setNoticeError(false);
    try {
      await api.deleteProduct(productId, token);
      setNotice("Product removed.");
      await loadSellerData();
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Could not delete product.");
    }
  };

  const handleCreateAuction = async (e) => {
    e.preventDefault();
    setNotice("");
    setNoticeError(false);
    try {
      await api.createAuction(
        {
          productId: Number(auctionProductId),
          startingPrice: Number(startingPrice),
          startTime: startTime.length === 16 ? `${startTime}:00` : startTime,
          endTime: endTime.length === 16 ? `${endTime}:00` : endTime,
        },
        token
      );
      setNotice("Auction launched successfully!");
      setStartingPrice("");
      setAuctionProductId("");
      setActiveTab("auctions");
      await loadSellerData();
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Could not create auction.");
    }
  };

  const handleCancelAuction = async (auctionId) => {
    setNotice("");
    setNoticeError(false);
    try {
      await api.cancelAuction(auctionId, token);
      setNotice("Auction cancelled.");
      await loadSellerData();
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Could not cancel auction.");
    }
  };

  const handleUpdateSellerProfile = async (e) => {
    e.preventDefault();
    setNotice("");
    setNoticeError(false);
    try {
      await api.updateProfile(
        {
          name: profileName,
          phone: profilePhone,
          shopName,
          shopDescription,
        },
        token
      );
      await refreshProfile();
      await loadSellerData();
      setNotice("Studio profile updated.");
    } catch (err) {
      setNoticeError(true);
      setNotice(err.message || "Could not update profile.");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="page-shell home-section">
        <p className="empty-state">Loading Seller Dashboard...</p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="page-shell home-section">
        <p className="form-feedback error">{error || "Unable to load seller dashboard."}</p>
      </div>
    );
  }

  const eligibleProducts = dashboard.products.filter((p) => !p.hasOpenAuction);

  return (
    <div className="page-shell home-section">
      <div className="dashboard-header">
        <div>
          <span className="section-eyebrow">ARTISAN STUDIO DASHBOARD</span>
          <h1>Welcome, {dashboard.profile.name}</h1>
          <p className="section-subtitle">
            {dashboard.profile.shopName} • {dashboard.profile.email} •{" "}
            {dashboard.profile.phone || "No phone"}
          </p>
        </div>
        <div className="dashboard-header-actions">
          <button
            type="button"
            className="explore-btn"
            onClick={() => {
              resetProductForm();
              setActiveTab("add-product");
            }}
          >
            + Add Product
          </button>
          <button type="button" className="login-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {notice && (
        <div className={noticeError ? "alert-banner error" : "alert-banner success"}>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <div className="kpi-grid five-cols">
        <div className="kpi-card">
          <span>Products Listed</span>
          <strong>{dashboard.totalProducts}</strong>
        </div>
        <div className="kpi-card">
          <span>Active Auctions</span>
          <strong>{dashboard.activeAuctions}</strong>
        </div>
        <div className="kpi-card">
          <span>Upcoming Auctions</span>
          <strong>{dashboard.upcomingAuctions}</strong>
        </div>
        <div className="kpi-card">
          <span>Completed Auctions</span>
          <strong>{dashboard.completedAuctions}</strong>
        </div>
        <div className="kpi-card">
          <span>Total Bids Received</span>
          <strong>{dashboard.totalBidsReceived}</strong>
        </div>
      </div>

      <div className="filter-tabs left-aligned">
        {[
          { key: "products", label: "My Products" },
          { key: "auctions", label: "My Auctions" },
          { key: "add-product", label: editingProductId ? "Edit Product" : "Add New Product" },
          { key: "launch-auction", label: "Launch Auction" },
          { key: "settings", label: "Studio Settings" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={activeTab === tab.key ? "filter-tab active" : "filter-tab"}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "products" && (
        dashboard.products.length === 0 ? (
          <div className="empty-box">
            <p>You haven&apos;t added any products yet. Click &ldquo;+ Add Product&rdquo; to get started.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {dashboard.products.map((product) => (
              <article key={product.id} className="auction-card">
                <div className="art-placeholder">
                  <img
                    src={resolveMediaUrl(product.imageUrl) || "/crafts/madhubani.svg"}
                    alt={product.title}
                  />
                </div>
                <span className="category-pill">{product.categoryName}</span>
                <h3>{product.title}</h3>
                <p className="card-description">{product.description}</p>
                <div className="seller-card-actions">
                  {!product.hasOpenAuction && (
                    <button
                      type="button"
                      className="nav-primary-btn"
                      onClick={() => {
                        setAuctionProductId(String(product.id));
                        setActiveTab("launch-auction");
                      }}
                    >
                      Launch Auction
                    </button>
                  )}
                  {product.canEdit && (
                    <button
                      type="button"
                      className="details-btn"
                      onClick={() => handleEditProduct(product)}
                    >
                      Edit
                    </button>
                  )}
                  {product.canDelete && (
                    <button
                      type="button"
                      className="danger-outline-btn"
                      onClick={() => handleDeleteProduct(product.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {activeTab === "auctions" && (
        dashboard.auctions.length === 0 ? (
          <div className="empty-box">
            <p>No auctions created yet. Select a product to launch your first auction.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Artwork</th>
                  <th>Status</th>
                  <th>Starting Bid</th>
                  <th>Highest Bid</th>
                  <th>Bids</th>
                  <th>End Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.auctions.map((auction) => (
                  <tr key={auction.id}>
                    <td>{auction.productTitle}</td>
                    <td>
                      <span className={`status-badge inline status-${auction.status.toLowerCase()}`}>
                        {formatStatusLabel(auction.status)}
                      </span>
                    </td>
                    <td>₹{auction.startingPrice}</td>
                    <td>
                      {auction.currentHighestBid != null ? `₹${auction.currentHighestBid}` : "No bids"}
                    </td>
                    <td>{auction.bidCount}</td>
                    <td>{formatDateTime(auction.endTime)}</td>
                    <td className="table-actions">
                      <Link to={`/auctions/${auction.id}`} className="inline-link">
                        View
                      </Link>
                      {(auction.status === "UPCOMING" || auction.status === "ACTIVE") &&
                        auction.bidCount === 0 && (
                          <button
                            type="button"
                            className="danger-text-btn"
                            onClick={() => handleCancelAuction(auction.id)}
                          >
                            Cancel
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === "add-product" && (
        <div className="settings-card">
          <h2>{editingProductId ? "Edit Product Listing" : "Add New Art or Craft Product"}</h2>
          <form onSubmit={handleProductSubmit} className="stack-form">
            <label className="field-label" htmlFor="prod-title">
              Product Name
            </label>
            <input
              id="prod-title"
              type="text"
              placeholder="e.g. Hand-Painted Madhubani Tree of Life"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
              required
            />

            <label className="field-label" htmlFor="prod-desc">
              Product Story &amp; Description
            </label>
            <textarea
              id="prod-desc"
              rows={4}
              placeholder="Describe the materials, dimensions, origin, and story..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              required
            />

            <label className="field-label" htmlFor="prod-cat">
              Category
            </label>
            <select
              id="prod-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <label className="field-label" htmlFor="prod-upload">
              Upload Primary Product Image
            </label>
            <input
              id="prod-upload"
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, true)}
              disabled={uploading}
            />

            <label className="field-label" htmlFor="prod-image-url">
              Or Primary Image URL
            </label>
            <input
              id="prod-image-url"
              type="text"
              placeholder="https://... or /uploads/..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />

            <label className="field-label" htmlFor="prod-gallery-upload">
              Upload Additional Gallery Image (Optional)
            </label>
            <input
              id="prod-gallery-upload"
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, false)}
              disabled={uploading}
            />

            <label className="field-label" htmlFor="prod-gallery-urls">
              Additional Gallery Image URLs (one per line)
            </label>
            <textarea
              id="prod-gallery-urls"
              rows={2}
              placeholder="/uploads/... or https://..."
              value={galleryText}
              onChange={(e) => setGalleryText(e.target.value)}
            />

            <div className="form-btn-row">
              <button type="submit" className="auth-submit" disabled={uploading}>
                {uploading
                  ? "Uploading Image..."
                  : editingProductId
                    ? "Save Product Changes"
                    : "Create Product"}
              </button>
              {editingProductId && (
                <button
                  type="button"
                  className="details-btn"
                  onClick={resetProductForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === "launch-auction" && (
        <div className="settings-card">
          <h2>Launch Auction for a Product</h2>
          {eligibleProducts.length === 0 ? (
            <p className="muted-text">
              All your listed products already have open auctions. Add a new product first.
            </p>
          ) : (
            <form onSubmit={handleCreateAuction} className="stack-form">
              <label className="field-label" htmlFor="auc-product">
                Select Product
              </label>
              <select
                id="auc-product"
                value={auctionProductId}
                onChange={(e) => setAuctionProductId(e.target.value)}
                required
              >
                {eligibleProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} — {p.title}
                  </option>
                ))}
              </select>

              <label className="field-label" htmlFor="auc-start-price">
                Starting Bid (₹)
              </label>
              <input
                id="auc-start-price"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 1500"
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                required
              />

              <label className="field-label" htmlFor="auc-start-time">
                Auction Start Date &amp; Time
              </label>
              <input
                id="auc-start-time"
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />

              <label className="field-label" htmlFor="auc-end-time">
                Auction End Date &amp; Time
              </label>
              <input
                id="auc-end-time"
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />

              <button type="submit" className="auth-submit">
                Launch Auction
              </button>
            </form>
          )}
        </div>
      )}

      {activeTab === "settings" && (
        <div className="settings-card">
          <h2>Studio &amp; Profile Information</h2>
          <form onSubmit={handleUpdateSellerProfile} className="stack-form">
            <label className="field-label" htmlFor="sel-name">
              Artisan Full Name
            </label>
            <input
              id="sel-name"
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="sel-phone">
              Phone Number
            </label>
            <input
              id="sel-phone"
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
            />

            <label className="field-label" htmlFor="sel-shop">
              Shop / Studio Name
            </label>
            <input
              id="sel-shop"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="sel-desc">
              Studio Description
            </label>
            <textarea
              id="sel-desc"
              rows={4}
              value={shopDescription}
              onChange={(e) => setShopDescription(e.target.value)}
              required
            />

            <button type="submit" className="auth-submit">
              Save Studio Settings
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
