import "../styles/orders.css";

const ecoScoreOf = (item) => item.productDetails?.ecoScore || 0;

export default function EcoCartSummary({ items = [] }) {
  const ecoItems = (Array.isArray(items) ? items : []).filter((item) => ecoScoreOf(item) > 0);

  if (ecoItems.length === 0) return null;

  const totalUnits = ecoItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const averageScore = totalUnits
    ? Math.round(ecoItems.reduce((sum, item) => sum + ecoScoreOf(item) * (item.quantity || 0), 0) / totalUnits)
    : 0;
  const totalCo2 = ecoItems.reduce(
    (sum, item) => sum + (item.productDetails?.co2SavedKg || 0) * (item.quantity || 0),
    0
  );

  return (
    <section className="cart-eco" aria-label="Eco impact">
      <h3 className="cart-eco-title">
        <i className="fas fa-leaf" aria-hidden="true" /> Your eco impact
      </h3>
      <dl className="cart-eco-stats">
        <div>
          <dt>Avg eco score</dt>
          <dd>{averageScore}/100</dd>
        </div>
        <div>
          <dt>Eco items</dt>
          <dd>{ecoItems.length}</dd>
        </div>
        {totalCo2 > 0 && (
          <div>
            <dt>CO₂ saved</dt>
            <dd>{totalCo2.toFixed(2)} kg</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
