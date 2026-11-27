import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <div className="page-shell">
      <section className="page-header">
        <span className="section-eyebrow">OUR STORY</span>
        <h1>About Kalasetu</h1>
        <p>
          A digital bridge celebrating India&apos;s living craft heritage and empowering local
          artisans through transparent auctions.
        </p>
      </section>

      <section className="home-section about-grid">
        <article className="about-card">
          <h2>What Is Kalasetu?</h2>
          <p>
            Kalasetu—meaning &ldquo;Bridge of Art&rdquo;—is a curated online auction marketplace
            dedicated to Indian traditional paintings, handloom textiles, pottery, metalcraft,
            wooden carvings, and regional cultural collectibles.
          </p>
        </article>

        <article className="about-card">
          <h2>Purpose of the Platform</h2>
          <p>
            Mass-produced marketplaces rarely reflect the weeks of skill behind handmade art.
            Kalasetu gives one-of-a-kind creations a dedicated stage where buyers compete fairly and
            value the story behind each piece.
          </p>
        </article>

        <article className="about-card">
          <h2>How Our Auction Marketplace Works</h2>
          <p>
            Artisans list original works with stories, photography, starting prices, and minimum bid
            increments. Scheduled auctions open automatically, accept validated real-time bids, and
            award each creation to the highest bidder when time closes.
          </p>
        </article>

        <article className="about-card">
          <h2>Supporting Local Artisans</h2>
          <p>
            Independent creators and regional craft studios get dedicated seller profiles and a
            complete dashboard to showcase their craft heritage, manage listings, and reach
            collectors across India without middlemen.
          </p>
        </article>

        <article className="about-card">
          <h2>Discovering Authentic Indian Art</h2>
          <p>
            Buyers can search by craft discipline, follow live countdowns, inspect full bid
            histories, bookmark favorite artworks, and track every bid from their Buyer Dashboard.
          </p>
        </article>

        <article className="about-card">
          <h2>Our Vision</h2>
          <p>
            We envision a future where generational Indian craftsmanship thrives alongside modern
            web technology—preserving heritage techniques while building sustainable livelihoods for
            local creators.
          </p>
        </article>
      </section>

      <section className="cta-banner">
        <h2>Experience Indian Craftsmanship Live</h2>
        <p>Explore ongoing auctions or join Kalasetu as a buyer or artisan seller today.</p>
        <div className="hero-actions">
          <Link to="/auctions" className="explore-btn">
            Explore Auctions
          </Link>
          <Link to="/register?role=seller" className="secondary-hero-btn light-outline">
            Join as an Artisan
          </Link>
        </div>
      </section>
    </div>
  );
}
