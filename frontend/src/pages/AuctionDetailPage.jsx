import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, resolveMediaUrl } from "../api/client";
import { useAuth } from "../context/useAuth";
import { formatDateTime, formatStatusLabel, formatTimeRemaining } from "../utils/time";

export function AuctionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [selectedImage, setSelectedImage] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [bidError, setBidError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [, setTick] = useState(0);

  const loadAuctionData = useCallback(async () => {
    try {
      const [auctionData, bidData] = await Promise.all([
        api.getAuctionById(id),
        api.getAuctionBids(id),
      ]);
      setAuction(auctionData);
      setBids(bidData);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load auction details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getAuctionById(id), api.getAuctionBids(id)])
      .then(([auctionData, bidData]) => {
        if (!active) return;
        setAuction(auctionData);
        setBids(bidData);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load auction details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const poll = setInterval(() => {
      loadAuctionData();
    }, 10000);
    const countdownTick = setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      active = false;
      clearInterval(poll);
      clearInterval(countdownTick);
    };
  }, [id, loadAuctionData]);

  useEffect(() => {
    if (!token || !auction?.productId) return;
    api
      .getSavedProducts(token)
      .then((saved) => {
        setIsSaved(saved.some((p) => p.id === auction.productId));
      })
      .catch(() => {});
  }, [token, auction?.productId]);

  if (loading) {
    return (
      <div className="page-shell home-section">
        <p className="empty-state">Loading auction details...</p>
      </div>
    );
  }

  if (error || !auction) {
    return (
      <div className="page-shell home-section">
        <div className="empty-box">
          <p className="form-feedback error">{error || "Auction not found."}</p>
          <Link to="/auctions" className="details-btn inline-btn">
            ← Back to Auctions
          </Link>
        </div>
      </div>
    );
  }

  const gallery = [
    ...(auction.productImageUrl ? [auction.productImageUrl] : []),
    ...(auction.galleryUrls || []),
  ].filter((url, index, arr) => url && arr.indexOf(url) === index);

  const activeImage = resolveMediaUrl(selectedImage || gallery[0] || "/crafts/madhubani.svg");
  const isSeller = user && user.id === auction.sellerId;
  const currentBaseline =
    auction.currentHighestBid != null
      ? Number(auction.currentHighestBid)
      : Number(auction.startingPrice);
  const minimumNextBid =
    auction.currentHighestBid != null
      ? currentBaseline + 1
      : currentBaseline;

  const handleToggleSave = async () => {
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      if (isSaved) {
        await api.removeSavedProduct(auction.productId, token);
        setIsSaved(false);
      } else {
        await api.saveProduct(auction.productId, token);
        setIsSaved(true);
      }
    } catch {
      // Ignore transient toggle errors
    }
  };

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    if (!user || !token) {
      navigate("/login");
      return;
    }

    setSubmitting(true);
    setBidMessage("");
    setBidError(false);

    try {
      await api.placeBid(
        {
          auctionId: auction.id,
          amount: Number(bidAmount),
        },
        token
      );
      setBidMessage("Your bid has been placed successfully!");
      setBidAmount("");
      await loadAuctionData();
    } catch (err) {
      setBidError(true);
      setBidMessage(err.message || "Unable to place bid.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell home-section">
      <div className="breadcrumb-row">
        <Link to="/auctions" className="inline-link">
          ← Back to Auctions
        </Link>
      </div>

      <div className="auction-detail-layout">
        <div className="gallery-column">
          <div className="detail-main-image">
            <img src={activeImage} alt={auction.productTitle} />
            <span className={`status-badge status-${auction.status.toLowerCase()}`}>
              {formatStatusLabel(auction.status)}
            </span>
          </div>

          {gallery.length > 1 && (
            <div className="thumbnail-strip">
              {gallery.map((imgUrl) => {
                const resolved = resolveMediaUrl(imgUrl);
                const isSelected = resolved === activeImage;
                return (
                  <button
                    key={imgUrl}
                    type="button"
                    className={isSelected ? "thumb-btn active" : "thumb-btn"}
                    onClick={() => setSelectedImage(imgUrl)}
                  >
                    <img src={resolved} alt={auction.productTitle} />
                  </button>
                );
              })}
            </div>
          )}

          <div className="seller-spotlight-box">
            <span className="section-eyebrow">ARTISAN &amp; STUDIO</span>
            <h3>{auction.sellerShopName || auction.sellerName}</h3>
            <p className="artisan-owner">Crafted by {auction.sellerName}</p>
            {auction.sellerDescription && <p>{auction.sellerDescription}</p>}
          </div>
        </div>

        <div className="detail-info-column">
          <div className="detail-top-meta">
            <span className="category-pill">{auction.categoryName}</span>
            {user?.role === "BUYER" && (
              <button type="button" className="save-heart-btn" onClick={handleToggleSave}>
                {isSaved ? "♥ Saved" : "♡ Save Artwork"}
              </button>
            )}
          </div>

          <h1>{auction.productTitle}</h1>
          <p className="detail-description">{auction.productDescription}</p>

          <div className="countdown-banner">
            <strong>
              {formatTimeRemaining(
                auction.status === "UPCOMING" ? auction.startTime : auction.endTime,
                auction.status,
                true
              )}
            </strong>
            <span>
              Starts: {formatDateTime(auction.startTime)} • Ends: {formatDateTime(auction.endTime)}
            </span>
          </div>

          <div className="detail-metrics-grid">
            <div className="metric-box">
              <span>Starting Bid</span>
              <strong>₹{auction.startingPrice}</strong>
            </div>
            <div className="metric-box highlight">
              <span>{auction.currentHighestBid != null ? "Current Highest Bid" : "Opening Bid"}</span>
              <strong>
                {auction.currentHighestBid != null
                  ? `₹${auction.currentHighestBid}`
                  : `₹${auction.startingPrice}`}
              </strong>
            </div>
            <div className="metric-box">
              <span>Total Bids</span>
              <strong>{auction.bidCount}</strong>
            </div>
          </div>

          {auction.status === "ENDED" && (
            <div className="winner-panel">
              {auction.winnerName
                ? `Auction Completed — Winning Collector: ${auction.winnerName} (₹${auction.currentHighestBid})`
                : "Auction Completed — No bids were placed."}
            </div>
          )}

          {auction.status === "UPCOMING" && (
            <div className="info-panel">
              Bidding opens on {formatDateTime(auction.startTime)}. Bookmark this artwork to stay ready!
            </div>
          )}

          {auction.status === "ACTIVE" && (
            <div className="bidding-panel">
              {isSeller ? (
                <p className="seller-note">
                  You are the seller of this creation. Sellers cannot bid on their own items.
                </p>
              ) : !user ? (
                <div className="login-prompt-box">
                  <p>Log in with a buyer account to place a bid on this live auction.</p>
                  <Link to="/login" className="explore-btn">
                    Login to Bid
                  </Link>
                </div>
              ) : (
                <form onSubmit={handlePlaceBid}>
                  <label className="field-label" htmlFor="bid-input">
                    Place Your Bid (Minimum ₹{minimumNextBid})
                  </label>
                  <div className="bid-section">
                    <input
                      id="bid-input"
                      type="number"
                      min={minimumNextBid}
                      step="1"
                      placeholder={`₹${minimumNextBid} or higher`}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      required
                    />
                    <button type="submit" disabled={submitting}>
                      {submitting ? "Placing Bid..." : "Place Bid"}
                    </button>
                  </div>
                  <div className="quick-bid-row">
                    {auction.currentHighestBid == null ? (
                      <button
                        type="button"
                        className="quick-bid-chip"
                        onClick={() => setBidAmount(String(currentBaseline))}
                      >
                        Start at ₹{currentBaseline}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="quick-bid-chip"
                        onClick={() => setBidAmount(String(currentBaseline + 50))}
                      >
                        +₹50 (₹{currentBaseline + 50})
                      </button>
                    )}
                    <button
                      type="button"
                      className="quick-bid-chip"
                      onClick={() => setBidAmount(String(currentBaseline + 100))}
                    >
                      +₹100 (₹{currentBaseline + 100})
                    </button>
                    <button
                      type="button"
                      className="quick-bid-chip"
                      onClick={() => setBidAmount(String(currentBaseline + 500))}
                    >
                      +₹500 (₹{currentBaseline + 500})
                    </button>
                  </div>
                </form>
              )}

              {bidMessage && (
                <p className={bidError ? "form-feedback error" : "form-feedback success"}>
                  {bidMessage}
                </p>
              )}
            </div>
          )}

          <div className="bid-history">
            <h3>Complete Bid History ({bids.length})</h3>
            {bids.length === 0 ? (
              <p className="muted-text">No bids placed yet. Be the first collector to bid!</p>
            ) : (
              <ul>
                {bids.map((bid, idx) => (
                  <li key={bid.id}>
                    <span>
                      <strong>
                        {bid.bidderName} {idx === 0 ? "★ Highest" : ""}
                      </strong>
                      <small>{formatDateTime(bid.bidTime)}</small>
                    </span>
                    <strong>₹{bid.amount}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
