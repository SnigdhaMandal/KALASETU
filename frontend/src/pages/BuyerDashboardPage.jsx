import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, resolveMediaUrl } from "../api/client";
import { AuctionCard } from "../components/AuctionCard";
import { useAuth } from "../context/useAuth";
import { formatDateTime } from "../utils/time";

export function BuyerDashboardPage() {
  const { user, token, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("participating");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");
  const [settingsError, setSettingsError] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getBuyerDashboard(token);
      setDashboard(data);
      setName(data.profile.name || "");
      setPhone(data.profile.phone || "");
      setError("");
    } catch (err) {
      setError(err.message || "Failed to load buyer dashboard.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (user.role === "SELLER") {
      navigate("/seller/dashboard", { replace: true });
      return;
    }
    let active = true;
    api
      .getBuyerDashboard(token)
      .then((data) => {
        if (!active) return;
        setDashboard(data);
        setName(data.profile.name || "");
        setPhone(data.profile.phone || "");
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load buyer dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, token, navigate]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsMsg("");
    setSettingsError(false);
    try {
      await api.updateProfile({ name, phone }, token);
      await refreshProfile();
      await loadDashboard();
      setSettingsMsg("Account settings updated.");
    } catch (err) {
      setSettingsError(true);
      setSettingsMsg(err.message || "Could not update profile.");
    }
  };

  const handleUnsave = async (productId) => {
    try {
      await api.removeSavedProduct(productId, token);
      await loadDashboard();
    } catch {
      // Ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="page-shell home-section">
        <p className="empty-state">Loading Buyer Dashboard...</p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="page-shell home-section">
        <p className="form-feedback error">{error || "Unable to load dashboard."}</p>
      </div>
    );
  }

  return (
    <div className="page-shell home-section">
      <div className="dashboard-header">
        <div>
          <span className="section-eyebrow">COLLECTOR DASHBOARD</span>
          <h1>Welcome, {dashboard.profile.name}</h1>
          <p className="section-subtitle">
            {dashboard.profile.email} • {dashboard.profile.phone || "No phone added"}
          </p>
        </div>
        <div className="dashboard-header-actions">
          <Link to="/auctions" className="explore-btn">
            Explore Auctions
          </Link>
          <button type="button" className="login-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Active Auctions</span>
          <strong>{dashboard.participatingAuctions.length}</strong>
        </div>
        <div className="kpi-card">
          <span>Bids Placed</span>
          <strong>{dashboard.bidsPlaced.length}</strong>
        </div>
        <div className="kpi-card">
          <span>Auctions Won</span>
          <strong>{dashboard.wonAuctions.length}</strong>
        </div>
        <div className="kpi-card">
          <span>Saved Artworks</span>
          <strong>{dashboard.savedProducts.length}</strong>
        </div>
      </div>

      <div className="filter-tabs left-aligned">
        {[
          { key: "participating", label: "Participating Auctions" },
          { key: "bids", label: "My Bids" },
          { key: "won", label: "Auctions Won" },
          { key: "history", label: "Auction History" },
          { key: "saved", label: "Saved Products" },
          { key: "settings", label: "Account Settings" },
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

      {activeTab === "participating" && (
        dashboard.participatingAuctions.length === 0 ? (
          <div className="empty-box">
            <p>You aren&apos;t participating in any live or upcoming auctions yet.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {dashboard.participatingAuctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )
      )}

      {activeTab === "bids" && (
        dashboard.bidsPlaced.length === 0 ? (
          <div className="empty-box">
            <p>You haven&apos;t placed any bids yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Artwork</th>
                  <th>Your Bid</th>
                  <th>Current Highest</th>
                  <th>Bid Status</th>
                  <th>Placed At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.bidsPlaced.map((bid) => (
                  <tr key={bid.bidId}>
                    <td>{bid.productTitle}</td>
                    <td>₹{bid.myBidAmount}</td>
                    <td>₹{bid.currentHighestBid}</td>
                    <td>
                      <span className={`bid-status-pill bid-${bid.bidStatus.toLowerCase()}`}>
                        {bid.bidStatus}
                      </span>
                    </td>
                    <td>{formatDateTime(bid.bidTime)}</td>
                    <td>
                      <Link to={`/auctions/${bid.auctionId}`} className="inline-link">
                        View Auction
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === "won" && (
        dashboard.wonAuctions.length === 0 ? (
          <div className="empty-box">
            <p>You haven&apos;t won an auction yet. Keep bidding on your favorite crafts!</p>
          </div>
        ) : (
          <div className="auction-grid">
            {dashboard.wonAuctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )
      )}

      {activeTab === "history" && (
        dashboard.auctionHistory.length === 0 ? (
          <div className="empty-box">
            <p>No completed auction history yet.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {dashboard.auctionHistory.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )
      )}

      {activeTab === "saved" && (
        dashboard.savedProducts.length === 0 ? (
          <div className="empty-box">
            <p>You haven&apos;t saved any favorite artworks yet.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {dashboard.savedProducts.map((product) => (
              <article key={product.id} className="auction-card">
                <div className="art-placeholder">
                  <img
                    src={resolveMediaUrl(product.imageUrl) || "/crafts/madhubani.svg"}
                    alt={product.title}
                  />
                </div>
                <span className="category-pill">{product.categoryName}</span>
                <h3>{product.title}</h3>
                <p className="artist-byline">By {product.sellerShopName || product.sellerName}</p>
                <p className="card-description">{product.description}</p>
                <div className="saved-card-actions">
                  <Link to={`/auctions?q=${encodeURIComponent(product.title)}`} className="details-btn">
                    Find Auction
                  </Link>
                  <button
                    type="button"
                    className="danger-outline-btn"
                    onClick={() => handleUnsave(product.id)}
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {activeTab === "settings" && (
        <div className="settings-card">
          <h2>Account Settings</h2>
          <form onSubmit={handleSaveSettings} className="stack-form">
            <label className="field-label" htmlFor="buyer-name">
              Full Name
            </label>
            <input
              id="buyer-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="buyer-phone">
              Phone Number
            </label>
            <input
              id="buyer-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            {settingsMsg && (
              <p className={settingsError ? "form-feedback error" : "form-feedback success"}>
                {settingsMsg}
              </p>
            )}

            <button type="submit" className="auth-submit">
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
