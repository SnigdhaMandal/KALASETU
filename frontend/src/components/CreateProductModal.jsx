import { useState } from "react";

export function CreateProductModal({ categories, onClose, onCreated, token, api }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState(
    categories.length > 0 ? String(categories[0].id) : "1"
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
      const created = await api.createProduct(
        {
          title,
          description,
          imageUrl: imageUrl.trim() || null,
          categoryId: Number(categoryId),
        },
        token
      );
      onCreated(created);
    } catch (err) {
      setIsError(true);
      setFeedback(err.message || "Product creation failed.");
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

        <h2>List Artwork or Craft</h2>
        <p>Share the story and details behind your creation.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Artwork / Craft Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />

          <textarea
            placeholder="Describe the piece, materials, and story..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={4}
            required
          />

          <input
            type="url"
            placeholder="Image URL (optional)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />

          <label className="field-label" htmlFor="product-category">
            Category
          </label>
          <select
            id="product-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.length > 0 ? (
              categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            ) : (
              <option value="1">Paintings</option>
            )}
          </select>

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create Product"}
          </button>

          {feedback && (
            <p className={isError ? "form-feedback error" : "form-feedback success"}>
              {feedback}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
