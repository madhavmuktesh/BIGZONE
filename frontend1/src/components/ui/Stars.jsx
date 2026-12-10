const Stars = ({ rating = 0, count, size }) => (
  <span className="stars" style={size ? { fontSize: size } : undefined} aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => {
      if (rating >= i) return <i key={i} className="fas fa-star" aria-hidden="true" />;
      if (rating >= i - 0.5) return <i key={i} className="fas fa-star-half-alt" aria-hidden="true" />;
      return <i key={i} className="far fa-star" aria-hidden="true" />;
    })}
    {count !== undefined && <span className="muted text-xs" style={{ marginLeft: 6 }}>({count})</span>}
  </span>
);

export default Stars;
