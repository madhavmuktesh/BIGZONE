import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const KG_PER_LEVEL = 10;

const formatKg = (value) => `${(Number(value) || 0).toFixed(1)} kg`;

const ImpactSkeleton = () => (
  <div className="eco-impact card card-pad" aria-busy="true" aria-label="Loading your impact">
    <div className="skeleton skeleton-line short" />
    <div className="skeleton" style={{ height: 56, marginBottom: 16 }} />
    <div className="skeleton" style={{ height: 8 }} />
  </div>
);

const EcoUserImpact = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <ImpactSkeleton />;

  if (!isAuthenticated) {
    return (
      <div className="eco-impact card card-pad">
        <h2 className="eco-impact-title">
          <i className="fas fa-seedling" aria-hidden="true" /> Your impact
        </h2>
        <p className="muted">
          Sign in to see the CO2 you have saved and the eco score of your orders.
        </p>
        <Link
          to="/login"
          className="btn btn-primary mt-4"
          onClick={() => sessionStorage.setItem("redirectAfterLogin", location.pathname)}
        >
          <i className="fas fa-right-to-bracket" aria-hidden="true" /> Sign in
        </Link>
      </div>
    );
  }

  const stats = user?.ecoStats || {};
  const co2 = Number(stats.totalCo2SavedKg) || 0;
  const orders = Number(stats.ecoOrderCount) || 0;
  const average = orders ? (Number(stats.totalEcoScore) || 0) / orders : 0;
  const level = Math.floor(co2 / KG_PER_LEVEL) + 1;
  const intoLevel = co2 % KG_PER_LEVEL;
  const toNext = KG_PER_LEVEL - intoLevel;

  return (
    <div className="eco-impact card card-pad">
      <div className="row row-between">
        <h2 className="eco-impact-title">
          <i className="fas fa-seedling" aria-hidden="true" /> Your impact
        </h2>
        <span className="badge badge-success">Level {level}</span>
      </div>

      <div className="eco-impact-stats">
        <div>
          <span className="eco-impact-value">{formatKg(co2)}</span>
          <span className="muted text-sm">CO2 saved</span>
        </div>
        <div>
          <span className="eco-impact-value">{orders}</span>
          <span className="muted text-sm">Eco orders</span>
        </div>
        <div>
          <span className="eco-impact-value">{orders ? average.toFixed(0) : "-"}</span>
          <span className="muted text-sm">Avg. eco score</span>
        </div>
      </div>

      <div
        className="progress"
        role="progressbar"
        aria-label={`Progress to level ${level + 1}`}
        aria-valuemin={0}
        aria-valuemax={KG_PER_LEVEL}
        aria-valuenow={Number(intoLevel.toFixed(1))}
      >
        <span style={{ width: `${(intoLevel / KG_PER_LEVEL) * 100}%` }} />
      </div>
      <p className="muted text-sm mt-2">
        {orders === 0
          ? `Buy eco-rated products to start saving CO2. Each ${KG_PER_LEVEL} kg saved unlocks the next level.`
          : `${toNext.toFixed(1)} kg more CO2 saved to reach level ${level + 1}.`}
      </p>
    </div>
  );
};

export default EcoUserImpact;
