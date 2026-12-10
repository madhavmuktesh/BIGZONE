const StatusBadge = ({ status }) => {
  const value = (status || "pending").toLowerCase();
  return <span className={`status status-${value}`}>{value}</span>;
};

export default StatusBadge;
