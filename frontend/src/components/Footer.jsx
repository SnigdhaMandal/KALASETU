import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <h3 className="footer-brand">Kalasetu</h3>
          <p className="footer-tagline">
            Bridging India&apos;s traditional artisans with passionate collectors.
          </p>
        </div>
        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/auctions">Auctions</Link>
          <Link to="/about">About</Link>
          <Link to="/register?role=seller">Become a Seller</Link>
        </div>
      </div>
      <p className="footer-copy">© 2026 Kalasetu — Where Indian Art Finds Its Worth.</p>
    </footer>
  );
}
