import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserIcon, StarIcon, CheckCircleIcon, GlobeIcon, HeartIcon, RefreshIcon } from "./Icons";

const KG_PER_LEVEL = 10;

const StatCard = ({ icon, value, label }) => (
  <div className="stat-card">
    <div className="stat-icon">{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
  </div>
);

const Dashboard = () => {
  const { user, isAuthenticated } = useAuth();

  const stats = user?.ecoStats ?? {};
  const co2Saved = stats.totalCo2SavedKg || 0;
  const ecoOrders = stats.ecoOrderCount || 0;
  const avgScore = ecoOrders > 0 ? Math.round((stats.totalEcoScore || 0) / ecoOrders) : 0;

  const level = Math.floor(co2Saved / KG_PER_LEVEL) + 1;
  const progressKg = co2Saved % KG_PER_LEVEL;
  const progressPercent = Math.round((progressKg / KG_PER_LEVEL) * 100);

  const achievement =
    co2Saved > 0
      ? `Your eco orders have saved an estimated ${co2Saved.toFixed(1)} kg of CO₂.`
      : "Buy your first eco-friendly product to start saving CO₂.";

  return (
    <div className="dashboard">
      <div className="user-profile">
        <div className="profile-avatar-wrapper">
          <div className="profile-avatar">
            <UserIcon />
          </div>
          {isAuthenticated && (
            <div className="level-badge">
              <span>{level}</span>
            </div>
          )}
        </div>

        {isAuthenticated ? (
          <>
            <h3>
              {user.fullname?.split(" ")[0]} · Eco Level {level}
            </h3>
            <p className="subtitle">Every sustainable purchase moves you up a level</p>
            <div className="progress-bar-container">
              <div className="progress-labels">
                <span className="label-text">Progress to Level {level + 1}</span>
                <span className="label-value">
                  {progressKg.toFixed(1)}/{KG_PER_LEVEL} kg CO₂
                </span>
              </div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fg" style={{ width: `${progressPercent}%` }}></div>
              </div>
            </div>
          </>
        ) : (
          <>
            <h3>Track your eco impact</h3>
            <p className="subtitle">Sign in to see the CO₂ you save with every sustainable order</p>
            <div className="quick-actions-buttons">
              <Link to="/login" className="btn-reorder">
                Sign in
              </Link>
            </div>
          </>
        )}
      </div>

      <div className="quick-stats">
        <StatCard icon={<StarIcon />} value={stats.totalEcoScore || 0} label="Eco Points" />
        <StatCard icon={<HeartIcon />} value={avgScore || "–"} label="Avg Eco Score" />
        <StatCard icon={<CheckCircleIcon />} value={ecoOrders} label="Eco Orders" />
        <StatCard icon={<GlobeIcon />} value={`${co2Saved.toFixed(1)} kg`} label="CO₂ Saved" />
      </div>

      <div className="actions-container">
        <div className="action-card">
          <h4>
            <StarIcon /> Your Impact
          </h4>
          <p className="achievement-text">🌱 {achievement}</p>
        </div>
        <div className="action-card">
          <h4>
            <RefreshIcon /> Quick Actions
          </h4>
          <div className="quick-actions-buttons">
            <Link to="/orders" className="btn-reorder">
              My Orders
            </Link>
            <Link to="/search" className="btn-track">
              Browse All
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
