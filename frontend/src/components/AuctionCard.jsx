import { useState } from "react";
import { formatTimeRemaining } from "../utils/time";

export function AuctionCard({ auction, currentUser, onPlaceBid, onSelectAuction, onRequireLogin }) {
  const [bidAmount, setBidAmount] = useState("");
  const [bidFeedback, setBidFeedback] = useState("");
  const [bidError, setBidError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isSeller = currentUser && currentUser.id === auction.sellerId;
  const minimumBid =
    auction.currentHighestBid != null
      ? Number(auction.currentHighestBid) + 1
      : Number(auction.startingPrice);

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    if (!bidAmount || Number(bidAmount) <= 0) {
      setBidError(true);
      setBidFeedback("Enter a valid bid amount.");
      return;
    }

    setSubmitting(true);
    setBidFeedback("");
    setBidError(false);

    try {
      await onPlaceBid(auction.id, Number(bidAmount));
      setBidFeedback("Bid placed!");
      setBidAmount("");
    } catch (err) {
      setBidError(true);
      setBidFeedback(err.message || "Bid failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="auction-card">
      <div className="art-placeholder" onClick={() => onSelectAuction(auction)}>
        {auction.productImageUrl ? (
          <img src={auction.productImageUrl} alt={auction.productTitle} />
        ) : (
          <span>🎨</span>
        )}
        <span className={`status-badge status-${auction.status.toLowerCase()}`}>
          {auction.status}
        </span>
      </div>

      <div className="auction-meta">
        <span className="category-pill">{auction.categoryName}</span>
        <span className="time-pill">
          {formatTimeRemaining(
            auction.status === "UPCOMING" ? auction.startTime : auction.endTime,
            auction.status
          )}
        </span>
      </div>

      <h3 onClick={() => onSelectAuction(auction)} className="clickable-title">
        {auction.productTitle}
      </h3>
      <p className="artist-byline">By {auction.sellerName}</p>

      <div className="price-row">
        <div>
          <span className="price-label">Starting</span>
          <strong>₹{auction.startingPrice}</strong>
        </div>
        <div>
          <span className="price-label">
            {auction.currentHighestBid != null ? "Highest Bid" : "No bids yet"}
          </span>
          <strong>
            ₹{auction.currentHighestBid != null ? auction.currentHighestBid : auction.startingPrice}
          </strong>
        </div>
        <div>
          <span className="price-label">Bids</span>
          <strong>{auction.bidCount}</strong>
        </div>
      </div>

      {auction.status === "ENDED" && auction.winnerName && (
        <p className="winner-banner">Won by {auction.winnerName}</p>
      )}

      {auction.status === "ACTIVE" && !isSeller && (
        <form className="bid-section" onSubmit={handleBidSubmit}>
          <input
            type="number"
            min={minimumBid}
            step="1"
            placeholder={`Min ₹${minimumBid}`}
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
          />
          <button type="submit" disabled={submitting}>
            {submitting ? "Bidding..." : "Place Bid"}
          </button>
        </form>
      )}

      {auction.status === "ACTIVE" && isSeller && (
        <p className="seller-note">Your listing — live bidding in progress</p>
      )}

      {bidFeedback && (
        <p className={bidError ? "form-feedback error" : "form-feedback success"}>
          {bidFeedback}
        </p>
      )}

      <button
        type="button"
        className="details-btn"
        onClick={() => onSelectAuction(auction)}
      >
        View Story &amp; Bids
      </button>
    </article>
  );
}
