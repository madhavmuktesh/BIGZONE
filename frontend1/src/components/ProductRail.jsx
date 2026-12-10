import ProductCard from "./ProductCard.jsx";
import { ProductCardSkeleton } from "./ProductGrid.jsx";

export const RailNav = ({ controls }) => (
  <div className="rail-nav">
    <button type="button" onClick={() => controls.scrollBy(-1)} disabled={controls.edge.start} aria-label="Scroll left">
      <i className="fas fa-chevron-left" aria-hidden="true" />
    </button>
    <button type="button" onClick={() => controls.scrollBy(1)} disabled={controls.edge.end} aria-label="Scroll right">
      <i className="fas fa-chevron-right" aria-hidden="true" />
    </button>
  </div>
);

export const ProductRailTrack = ({ controls, products, loading, skeletonCount = 6 }) => (
  <div className="rail">
    <div className="rail-track" ref={controls.trackRef} onScroll={controls.update}>
      {loading
        ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)
        : products.map((product) => <ProductCard key={product._id} product={product} />)}
    </div>
  </div>
);
