import { useEffect, useState } from "react";
import { formatTimeRemaining } from "../utils/time";

export function AuctionDetailModal({
  auction,
  currentUser,
  onClose,
  onPlaceBid,
  onRequireLogin,
  api,
}) {
  const [bids, setBids] = useState([]);
  const [loadingBids, setLoadingBids] = useState(true);
  const [bidAmount, setBidAmount] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getAuctionBids(auction.id)
      .then((data) => {
        if (active) setBids(data);
      })
      .catch(() => {
        if (active) setBids([]);
      })
      .finally(() => {
        if (active) setLoadingBids(false);
      });
    return () => {
      active = false;
    };
  }, [api, auction.id, auction.bidCount]);

  const isSeller = currentUser && currentUser.id === auction.sellerId;
  const minimumBid =
    auction.currentHighestBid != null
      ? Number(auction.currentHighestBid) + 1
      : Number(auction.startingPrice);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireLogin();
      return;
    }

    setSubmitting(true);
    setFeedback("");
    setIsError(false);

    try {
      await onPlaceBid(auction.id, Number(bidAmount));
      setFeedback("Bid placed successfully!");
      setBidAmount("");
      const updated = await api.getAuctionBids(auction.id);
      setBids(updated);
    } catch (err) {
      setIsError(true);
      setFeedback(err.message || "Failed to place bid.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="detail-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="detail-header">
          <div className="detail-image">
            {auction.productImageUrl ? (
              <img src={auction.productImageUrl} alt={auction.productTitle} />
            ) : (
              <span>🎨</span>
            )}
          </div>

          <div className="detail-info">
            <div className="auction-meta">
              <span className="category-pill">{auction.categoryName}</span>
              <span className={`status-badge status-${auction.status.toLowerCase()}`}>
                {auction.status}
              </span>
            </div>
            <h2>{auction.productTitle}</h2>
            <p className="artist-byline">Created by {auction.sellerName}</p>
            <p className="detail-description">{auction.productDescription}</p>
            <p className="detail-timing">
              {formatTimeRemaining(
                auction.status === "UPCOMING" ? auction.startTime : auction.endTime,
                auction.status
              )}{" "}
              • Starts {new Date(auction.startTime).toLocaleString()} • Ends{" "}
              {new Date(auction.endTime).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="price-row detail-prices">
          <div>
            <span className="price-label">Starting Price</span>
            <strong>₹{auction.startingPrice}</strong>
          </div>
          <div>
            <span className="price-label">
              {auction.currentHighestBid != null ? "Current Highest Bid" : "Opening Bid"}
            </span>
            <strong>
              ₹{auction.currentHighestBid != null ? auction.currentHighestBid : auction.startingPrice}
            </strong>
          </div>
          <div>
            <span className="price-label">Total Bids</span>
            <strong>{auction.bidCount}</strong>
          </div>
        </div>

        {auction.status === "ACTIVE" && !isSeller && (
          <form className="bid-section detail-bid-form" onSubmit={handleSubmit}>
            <input
              type="number"
              min={minimumBid}
              step="1"
              placeholder={`Enter ₹${minimumBid} or more`}
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              required
            />
            <button type="submit" disabled={submitting}>
              {submitting ? "Placing..." : "Place Bid"}
            </button>
          </form>
        )}

        {feedback && (
          <p className={isError ? "form-feedback error" : "form-feedback success"}>{feedback}</p>
        )}

        <div className="bid-history">
          <h3>Bid History</h3>
          {loadingBids ? (
            <p className="muted-text">Loading bids...</p>
          ) : bids.length === 0 ? (
            <p className="muted-text">No bids placed yet. Be the first collector to bid!</p>
          ) : (
            <ul>
              {bids.map((bid) => (
                <li key={bid.id}>
                  <span>
                    <strong>{bid.bidderName}</strong>
                    <small>{new Date(bid.bidTime).toLocaleString()}</small>
                  </span>
                  <strong>₹{bid.amount}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
