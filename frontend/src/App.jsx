import "./App.css";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api/client";
import { AuctionCard } from "./components/AuctionCard";
import { AuctionDetailModal } from "./components/AuctionDetailModal";
import { AuthModal } from "./components/AuthModal";
import { CreateAuctionModal } from "./components/CreateAuctionModal";
import { CreateProductModal } from "./components/CreateProductModal";

const AUTH_STORAGE_KEY = "kalasetu_auth";

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const [auth, setAuth] = useState(() => readStoredAuth());
  const [authModalMode, setAuthModalMode] = useState(null); // "login" | "register" | null
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [showCreateAuction, setShowCreateAuction] = useState(false);
  const [selectedAuctionId, setSelectedAuctionId] = useState(null);

  const [auctions, setAuctions] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [auctionError, setAuctionError] = useState("");
  const [bannerMessage, setBannerMessage] = useState("");

  const currentUser = auth ? { id: auth.id, name: auth.name, email: auth.email, role: auth.role } : null;
  const token = auth?.token || null;
  const canSell = currentUser && (currentUser.role === "SELLER" || currentUser.role === "ADMIN");

  const loadAuctions = useCallback(async () => {
    try {
      const filter = statusFilter === "ALL" ? null : statusFilter;
      const data = await api.getAuctions(filter);
      setAuctions(data);
      setAuctionError("");
    } catch {
      setAuctionError("Could not load auctions. Make sure the backend is running.");
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    const fetchAuctions = async () => {
      try {
        const filter = statusFilter === "ALL" ? null : statusFilter;
        const data = await api.getAuctions(filter);
        if (active) {
          setAuctions(data);
          setAuctionError("");
        }
      } catch {
        if (active) {
          setAuctionError("Could not load auctions. Make sure the backend is running.");
        }
      }
    };

    fetchAuctions();
    const timer = setInterval(fetchAuctions, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getProducts(), api.getCategories()])
      .then(([productsData, categoriesData]) => {
        if (active) {
          setProducts(productsData);
          setCategories(categoriesData);
        }
      })
      .catch(() => {
        // Initial load failure is surfaced via auctionError if backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    api.getCurrentUser(token).catch(() => {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setAuth(null);
    });
  }, [token]);

  const handleAuthSuccess = (authData) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
    setAuth(authData);
    setAuthModalMode(null);
    setBannerMessage(`Welcome back, ${authData.name}!`);
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
    setBannerMessage("You have been logged out.");
  };

  const handleOpenCreateProduct = () => {
    if (!currentUser) {
      setAuthModalMode("login");
      return;
    }
    if (!canSell) {
      setBannerMessage("Only Artist / Seller accounts can list artwork. Register an Artist account to list pieces.");
      return;
    }
    setShowCreateProduct(true);
  };

  const handleOpenCreateAuction = () => {
    if (!currentUser) {
      setAuthModalMode("login");
      return;
    }
    if (!canSell) {
      setBannerMessage("Only Artist / Seller accounts can launch auctions.");
      return;
    }
    setShowCreateAuction(true);
  };

  const handleProductCreated = (created) => {
    setProducts((prev) => [created, ...prev]);
    setShowCreateProduct(false);
    setBannerMessage(`"${created.title}" is now listed! You can launch an auction for it.`);
  };

  const handleAuctionCreated = async (created) => {
    setShowCreateAuction(false);
    setBannerMessage(`Auction #${created.id} for "${created.productTitle}" is live!`);
    await loadAuctions();
  };

  const handlePlaceBid = async (auctionId, amount) => {
    await api.placeBid({ auctionId, amount }, token);
    await loadAuctions();
  };

  const selectedAuction = auctions.find((a) => a.id === selectedAuctionId) || null;

  return (
    <div className="app">
      <nav className="navbar">
        <h2 className="logo">Kalasetu</h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#auctions">Auctions</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          {(!currentUser || canSell) && (
            <>
              <button type="button" className="nav-secondary-btn" onClick={handleOpenCreateProduct}>
                Create Product
              </button>
              <button type="button" className="nav-secondary-btn" onClick={handleOpenCreateAuction}>
                Create Auction
              </button>
            </>
          )}

          {currentUser ? (
            <div className="user-controls">
              <span className="user-chip">
                {currentUser.name} ({currentUser.role})
              </span>
              <button type="button" className="login-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="login-btn"
              onClick={() => setAuthModalMode("login")}
            >
              Login
            </button>
          )}
        </div>
      </nav>

      {bannerMessage && (
        <div className="banner-notice">
          <span>{bannerMessage}</span>
          <button type="button" onClick={() => setBannerMessage("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <section className="hero" id="home">
        <p className="tagline">ART • CRAFT • CULTURE</p>

        <h1>
          Discover Art.
          <br />
          <span>Bid on Stories.</span>
        </h1>

        <p className="hero-text">
          A curated marketplace for art, handmade creations, and unique collectibles.
        </p>

        <button
          type="button"
          className="explore-btn"
          onClick={() =>
            document.getElementById("auctions")?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Explore Auctions
        </button>
      </section>

      <section className="auctions" id="auctions">
        <h2>Featured Auctions</h2>
        <p>Discover unique creations from talented artists.</p>

        <div className="filter-tabs">
          {["ALL", "ACTIVE", "UPCOMING", "ENDED"].map((status) => (
            <button
              key={status}
              type="button"
              className={statusFilter === status ? "filter-tab active" : "filter-tab"}
              onClick={() => setStatusFilter(status)}
            >
              {status === "ALL" ? "All" : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {auctionError && <p className="form-feedback error">{auctionError}</p>}

        {auctions.length === 0 && !auctionError ? (
          <p className="empty-state">No auctions match this view yet.</p>
        ) : (
          <div className="auction-grid">
            {auctions.map((auction) => (
              <AuctionCard
                key={auction.id}
                auction={auction}
                currentUser={currentUser}
                onPlaceBid={handlePlaceBid}
                onSelectAuction={(item) => setSelectedAuctionId(item.id)}
                onRequireLogin={() => setAuthModalMode("login")}
              />
            ))}
          </div>
        )}
      </section>

      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSwitchMode={(nextMode) => setAuthModalMode(nextMode)}
          onAuthSuccess={handleAuthSuccess}
          api={api}
        />
      )}

      {showCreateProduct && (
        <CreateProductModal
          categories={categories}
          onClose={() => setShowCreateProduct(false)}
          onCreated={handleProductCreated}
          token={token}
          api={api}
        />
      )}

      {showCreateAuction && (
        <CreateAuctionModal
          products={products}
          currentUser={currentUser}
          onClose={() => setShowCreateAuction(false)}
          onCreated={handleAuctionCreated}
          token={token}
          api={api}
        />
      )}

      {selectedAuction && (
        <AuctionDetailModal
          auction={selectedAuction}
          currentUser={currentUser}
          onClose={() => setSelectedAuctionId(null)}
          onPlaceBid={handlePlaceBid}
          onRequireLogin={() => {
            setSelectedAuctionId(null);
            setAuthModalMode("login");
          }}
          api={api}
        />
      )}

      <footer id="about">
        <p>© 2026 Kalasetu — Where Art Finds Its Worth.</p>
      </footer>
    </div>
  );
}

export default App;
