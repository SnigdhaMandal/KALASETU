import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { AuctionCard } from "../components/AuctionCard";
import { ProductCarousel } from "../components/ProductCarousel";

export function HomePage() {
  const [auctions, setAuctions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [statusTab, setStatusTab] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getAuctions(),
      api.getCategories(),
      api.getFeaturedSellers().catch(() => []),
    ])
      .then(([auctionsData, categoriesData, sellersData]) => {
        if (!active) return;
        setAuctions(auctionsData);
        setCategories(categoriesData);
        setSellers(sellersData);
        setError("");
      })
      .catch(() => {
        if (active) setError("Could not load marketplace data. Make sure the backend is running.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleAuctions = auctions
    .filter((a) => a.status !== "CANCELLED")
    .filter((a) => (statusTab === "ALL" ? true : a.status === statusTab))
    .slice(0, 6);

  return (
    <div className="page-shell">
      <section className="hero">
        <img
          src="/crafts/mandala-ring.svg"
          alt=""
          aria-hidden="true"
          className="hero-mandala hero-mandala-center"
        />
        <img
          src="/crafts/mandala-tree-core.svg"
          alt=""
          aria-hidden="true"
          className="hero-mandala hero-mandala-core"
        />
        <img
          src="/crafts/mandala-ring.svg"
          alt=""
          aria-hidden="true"
          className="hero-mandala hero-mandala-left"
        />
        <img
          src="/crafts/mandala-ring.svg"
          alt=""
          aria-hidden="true"
          className="hero-mandala hero-mandala-right"
        />
        <div className="hero-content">
          <p className="tagline">ART • CRAFT • HERITAGE</p>
          <h1>
            Discover Timeless Indian Art.
            <br />
            <span>Bid on Authentic Stories.</span>
          </h1>
          <p className="hero-text">
            Kalasetu connects India&apos;s master artisans, weavers, painters, and sculptors
            directly with collectors through transparent, live cultural auctions.
          </p>
          <div className="hero-actions">
            <Link to="/auctions" className="explore-btn">
              Explore Auctions
            </Link>
            <Link to="/register?role=seller" className="secondary-hero-btn">
              Become a Seller
            </Link>
          </div>
        </div>
      </section>

      <ProductCarousel />

      <section className="home-section">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">LIVE &amp; CURATED</span>
            <h2>Featured Auctions</h2>
            <p className="section-subtitle">
              Handpicked creations open for bidding or launching soon.
            </p>
          </div>
          <div className="filter-tabs">
            {[
              { key: "ALL", label: "All" },
              { key: "ACTIVE", label: "Live" },
              { key: "UPCOMING", label: "Upcoming" },
              { key: "ENDED", label: "Completed" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={statusTab === tab.key ? "filter-tab active" : "filter-tab"}
                onClick={() => setStatusTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="empty-state">Loading featured auctions...</p>
        ) : error ? (
          <p className="form-feedback error">{error}</p>
        ) : visibleAuctions.length === 0 ? (
          <div className="empty-box">
            <p>No auctions in this status yet. Check back soon or explore all auctions!</p>
          </div>
        ) : (
          <div className="auction-grid">
            {visibleAuctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )}

        <div className="center-cta">
          <Link to="/auctions" className="explore-btn">
            View All Auctions →
          </Link>
        </div>
      </section>

      <section className="home-section tinted-section">
        <div className="section-center-header">
          <span className="section-eyebrow">TRADITIONS</span>
          <h2>Categories of Indian Art &amp; Crafts</h2>
          <p className="section-subtitle">
            Browse auctions across diverse heritage disciplines.
          </p>
        </div>

        <div className="category-grid">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/auctions?category=${cat.id}`}
              className="category-card"
            >
              <h3>{cat.name}</h3>
              <p>{cat.description}</p>
              <span className="category-arrow">Browse →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-center-header">
          <span className="section-eyebrow">SIMPLE &amp; TRANSPARENT</span>
          <h2>How Kalasetu Works</h2>
        </div>

        <div className="steps-grid">
          <div className="step-card">
            <span className="step-num">01</span>
            <h3>Artisans Showcase</h3>
            <p>
              Verified local creators upload artwork photography, share the craft story, and
              schedule an auction with a starting price and minimum increment.
            </p>
          </div>
          <div className="step-card">
            <span className="step-num">02</span>
            <h3>Collectors Bid Live</h3>
            <p>
              Registered buyers inspect provenance, track countdown timers, and place validated
              real-time bids with instant bid history transparency.
            </p>
          </div>
          <div className="step-card">
            <span className="step-num">03</span>
            <h3>Fair Cultural Value</h3>
            <p>
              When the auction closes, the highest bidder wins and artisans earn direct, fair
              market value for their craftsmanship.
            </p>
          </div>
        </div>
      </section>

      <section className="home-section tinted-section">
        <div className="section-center-header">
          <span className="section-eyebrow">CREATORS</span>
          <h2>Local Artisans &amp; Sellers</h2>
          <p className="section-subtitle">
            Independent studios preserving generational craft skills across India.
          </p>
        </div>

        {sellers.length === 0 ? (
          <div className="empty-box">
            <p>
              Be among the first artisan studios to showcase your craft on Kalasetu!{" "}
              <Link to="/register?role=seller" className="inline-link">
                Register as a Seller
              </Link>
            </p>
          </div>
        ) : (
          <div className="artisan-grid">
            {sellers.map((seller) => (
              <div key={seller.sellerId} className="artisan-card">
                <div className="artisan-avatar">{seller.shopName.charAt(0).toUpperCase()}</div>
                <h3>{seller.shopName}</h3>
                <p className="artisan-owner">Led by {seller.artisanName}</p>
                <p className="artisan-desc">{seller.description}</p>
                <span className="category-pill">{seller.productCount} Creations Listed</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="cta-banner">
        <h2>Ready to Collect or Showcase Authentic Craft?</h2>
        <p>
          Join Kalasetu as a collector to bid on one-of-a-kind works, or open your artisan studio
          to reach art lovers nationwide.
        </p>
        <div className="hero-actions">
          <Link to="/register?role=buyer" className="explore-btn">
            Register as a Buyer
          </Link>
          <Link to="/register?role=seller" className="secondary-hero-btn light-outline">
            Register as a Seller
          </Link>
        </div>
      </section>
    </div>
  );
}
