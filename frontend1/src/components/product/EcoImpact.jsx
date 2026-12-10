const ecoTone = (score) => {
  if (score > 60) return "is-high";
  if (score > 30) return "is-mid";
  return "is-low";
};

const EcoImpact = ({ product }) => {
  const score = Math.round(product.ecoScore);
  const co2 = Number(product.co2SavedKg) || 0;

  return (
    <section className={`pd-eco ${ecoTone(score)}`} aria-labelledby="pd-eco-title">
      <div className="pd-eco-head">
        <div>
          <h2 id="pd-eco-title" className="pd-section-title">
            <i className="fas fa-leaf" aria-hidden="true" /> Eco impact
          </h2>
          <p className="muted text-sm">Estimated by AI from the product name, description, category and tags.</p>
        </div>
        <span className="pd-eco-ai">
          <i className="fas fa-wand-magic-sparkles" aria-hidden="true" /> AI-estimated
        </span>
      </div>

      <div className="pd-eco-metrics">
        <div className="pd-eco-metric">
          <span className="pd-eco-value">
            {score}
            <small>/100</small>
          </span>
          <span className="muted text-sm">Eco score</span>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score}
            aria-label="Eco score"
          >
            <span className="pd-eco-bar" style={{ width: `${score}%` }} />
          </div>
        </div>
        <div className="pd-eco-metric">
          <span className="pd-eco-value">
            {co2.toFixed(1)}
            <small> kg</small>
          </span>
          <span className="muted text-sm">CO2 saved vs. a conventional alternative</span>
        </div>
      </div>

      {product.ecoAnalysisJustification && (
        <p className="pd-eco-why">
          <strong>Why this score: </strong>
          {product.ecoAnalysisJustification}
        </p>
      )}
    </section>
  );
};

export default EcoImpact;
