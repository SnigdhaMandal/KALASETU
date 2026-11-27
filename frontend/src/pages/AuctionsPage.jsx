import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { AuctionCard } from "../components/AuctionCard";

export function AuctionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [auctions, setAuctions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(() => searchParams.get("category") || "");
  const [status, setStatus] = useState(() => searchParams.get("status") || "ALL");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "newest");

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const fetchList = () => {
      api
        .getAuctions({
          status,
          categoryId: categoryId || null,
          query,
          sort,
        })
        .then((data) => {
          if (active) {
            setAuctions(data.filter((a) => a.status !== "CANCELLED"));
            setError("");
          }
        })
        .catch(() => {
          if (active) setError("Unable to load auctions. Please ensure the backend is running.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    fetchList();
    const timer = setInterval(fetchList, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [status, categoryId, query, sort]);

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set("category", value);
    else next.delete("category");
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="page-shell">
      <section className="page-header">
        <span className="section-eyebrow">EXPLORE MARKETPLACE</span>
        <h1>All Craft &amp; Art Auctions</h1>
        <p>
          Filter live, upcoming, and completed auctions across Indian painting, pottery, weaving,
          and sculpture traditions.
        </p>
      </section>

      <section className="home-section">
        <div className="auctions-toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search artwork, craft, or artisan..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <select
            value={categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort auctions"
          >
            <option value="newest">Newest First</option>
            <option value="endingSoon">Ending Soonest</option>
            <option value="highestBid">Highest Bid</option>
            <option value="lowestPrice">Lowest Price</option>
            <option value="mostBids">Most Bids</option>
          </select>
        </div>

        <div className="filter-tabs left-aligned">
          {[
            { key: "ALL", label: "All Auctions" },
            { key: "ACTIVE", label: "Live Auctions" },
            { key: "UPCOMING", label: "Upcoming Auctions" },
            { key: "ENDED", label: "Completed Auctions" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={status === tab.key ? "filter-tab active" : "filter-tab"}
              onClick={() => setStatus(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="empty-state">Loading auctions...</p>
        ) : error ? (
          <p className="form-feedback error">{error}</p>
        ) : auctions.length === 0 ? (
          <div className="empty-box">
            <p>No auctions match your current search or filter criteria.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {auctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
