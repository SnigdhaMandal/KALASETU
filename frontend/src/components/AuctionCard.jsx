import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../api/client";
import { formatDateTime, formatStatusLabel, formatTimeRemaining } from "../utils/time";

export function AuctionCard({ auction }) {
  const imageSrc = resolveMediaUrl(auction.productImageUrl);
  const truncatedDesc =
    auction.productDescription && auction.productDescription.length > 95
      ? `${auction.productDescription.slice(0, 95)}...`
      : auction.productDescription;

  return (
    <article className="auction-card">
      <Link to={`/auctions/${auction.id}`} className="art-placeholder">
        {imageSrc ? (
          <img src={imageSrc} alt={auction.productTitle} />
        ) : (
          <img src="/crafts/madhubani.svg" alt={auction.productTitle} />
        )}
        <span className={`status-badge status-${auction.status.toLowerCase()}`}>
          {formatStatusLabel(auction.status)}
        </span>
      </Link>

      <div className="auction-meta">
        <span className="category-pill">{auction.categoryName}</span>
        <span className="time-pill">
          {formatTimeRemaining(
            auction.status === "UPCOMING" ? auction.startTime : auction.endTime,
            auction.status
          )}
        </span>
      </div>

      <Link to={`/auctions/${auction.id}`} className="clickable-title">
        <h3>{auction.productTitle}</h3>
      </Link>

      <p className="card-description">{truncatedDesc}</p>
      <p className="artist-byline">
        By <strong>{auction.sellerShopName || auction.sellerName}</strong>
      </p>

      <div className="price-row">
        <div>
          <span className="price-label">Starting Price</span>
          <strong>₹{auction.startingPrice}</strong>
        </div>
        <div>
          <span className="price-label">
            {auction.currentHighestBid != null ? "Highest Bid" : "Current Bid"}
          </span>
          <strong>
            {auction.currentHighestBid != null ? `₹${auction.currentHighestBid}` : "No bids yet"}
          </strong>
        </div>
        <div>
          <span className="price-label">Bids</span>
          <strong>{auction.bidCount}</strong>
        </div>
      </div>

      <div className="schedule-row">
        <span>Starts: {formatDateTime(auction.startTime)}</span>
        <span>Ends: {formatDateTime(auction.endTime)}</span>
      </div>

      {auction.status === "ENDED" && auction.winnerName && (
        <p className="winner-banner">Won by {auction.winnerName}</p>
      )}

      <Link to={`/auctions/${auction.id}`} className="details-btn">
        View Auction Details
      </Link>
    </article>
  );
}
