import { useState } from "react";

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export function CreateAuctionModal({ products, currentUser, onClose, onCreated, token, api }) {
  const myProducts = products.filter((p) => p.sellerId === currentUser?.id);
  const [productId, setProductId] = useState(
    myProducts.length > 0 ? String(myProducts[0].id) : ""
  );
  const [startingPrice, setStartingPrice] = useState("");
  const [startTime, setStartTime] = useState(() => toLocalDateTimeInput(new Date()));
  const [endTime, setEndTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [feedback, setFeedback] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback("");
    setIsError(false);

    try {
      const created = await api.createAuction(
        {
          productId: Number(productId),
          startingPrice: Number(startingPrice),
          startTime: startTime.length === 16 ? `${startTime}:00` : startTime,
          endTime: endTime.length === 16 ? `${endTime}:00` : endTime,
        },
        token
      );
      onCreated(created);
    } catch (err) {
      setIsError(true);
      setFeedback(err.message || "Auction creation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <h2>Launch Auction</h2>
        <p>Choose one of your listed pieces and set the bidding window.</p>

        {myProducts.length === 0 ? (
          <p className="form-feedback error">
            You haven't created any products yet. Create a product first before launching an auction.
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="auction-product">
              Your Artwork
            </label>
            <select
              id="auction-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              {myProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  #{product.id} — {product.title}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="1"
              step="1"
              placeholder="Starting Price (₹)"
              value={startingPrice}
              onChange={(e) => setStartingPrice(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="auction-start">
              Start Time
            </label>
            <input
              id="auction-start"
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />

            <label className="field-label" htmlFor="auction-end">
              End Time
            </label>
            <input
              id="auction-end"
              type="datetime-local"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Launching..." : "Create Auction"}
            </button>

            {feedback && (
              <p className={isError ? "form-feedback error" : "form-feedback success"}>
                {feedback}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
