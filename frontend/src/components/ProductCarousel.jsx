import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const CAROUSEL_SLIDES = [
  {
    title: "Mithila & Madhubani",
    subtitle: "Natural pigment narratives from Bihar",
    category: "Folk & Tribal Art",
    image: "/crafts/madhubani.svg",
  },
  {
    title: "Jaipur Blue Pottery",
    subtitle: "Quartz-glazed stoneware with cobalt motifs",
    category: "Pottery & Ceramics",
    image: "/crafts/blue-pottery.svg",
  },
  {
    title: "Banarasi Handloom Silk",
    subtitle: "Heirloom zari brocades woven on pit looms",
    category: "Textiles & Weaving",
    image: "/crafts/banarasi-silk.svg",
  },
  {
    title: "Bastar Dhokra Bronze",
    subtitle: "Lost-wax tribal metal casting sculptures",
    category: "Woodcraft & Sculpture",
    image: "/crafts/dokra-bronze.svg",
  },
  {
    title: "Channapatna Woodcraft",
    subtitle: "Turned wooden toys with vegetable dyes",
    category: "Woodcraft & Sculpture",
    image: "/crafts/channapatna-wood.svg",
  },
  {
    title: "Kutch Mirror Embroidery",
    subtitle: "Hand-stitched desert heritage tapestries",
    category: "Textiles & Weaving",
    image: "/crafts/kutch-embroidery.svg",
  },
];

const REVOLVING_ITEMS = [...CAROUSEL_SLIDES, ...CAROUSEL_SLIDES];

export function ProductCarousel() {
  const viewportRef = useRef(null);
  const offsetRef = useRef(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || paused) return;

    let frameId;
    const step = () => {
      const halfWidth = el.scrollWidth / 2;
      if (halfWidth > 0) {
        offsetRef.current += 0.65;
        if (offsetRef.current >= halfWidth) {
          offsetRef.current -= halfWidth;
        }
        el.scrollLeft = offsetRef.current;
      }
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [paused]);

  const nudge = (direction) => {
    const el = viewportRef.current;
    if (!el) return;
    const halfWidth = el.scrollWidth / 2;
    let next = offsetRef.current + direction * 290;
    if (halfWidth > 0) {
      if (next < 0) next += halfWidth;
      if (next >= halfWidth) next -= halfWidth;
    }
    offsetRef.current = next;
    el.scrollTo({ left: next, behavior: "smooth" });
  };

  return (
    <section
      className="carousel-section"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="carousel-header">
        <div>
          <span className="section-eyebrow">CURATED HERITAGE</span>
          <h2>Craft Traditions Across India</h2>
        </div>
        <div className="carousel-controls">
          <button type="button" onClick={() => nudge(-1)} aria-label="Scroll left">
            ←
          </button>
          <button type="button" onClick={() => nudge(1)} aria-label="Scroll right">
            →
          </button>
        </div>
      </div>

      <div className="carousel-viewport" ref={viewportRef}>
        <div className="carousel-track">
          {REVOLVING_ITEMS.map((item, idx) => (
            <Link
              key={`${item.title}-${idx}`}
              to="/auctions"
              className="carousel-tile"
            >
              <div className="carousel-tile-media">
                <img src={item.image} alt={item.title} />
              </div>
              <div className="carousel-tile-body">
                <span className="category-pill">{item.category}</span>
                <h3>{item.title}</h3>
                <p>{item.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
