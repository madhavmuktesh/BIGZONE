import { Link } from "react-router-dom";

const Breadcrumbs = ({ items }) => (
  <nav className="breadcrumb" aria-label="Breadcrumb">
    {items.map((item, index) => {
      const isLast = index === items.length - 1;
      return (
        <span key={`${item.label}-${index}`} className="row" style={{ gap: 8 }}>
          {item.to && !isLast ? (
            <Link to={item.to}>{item.label}</Link>
          ) : (
            <span aria-current={isLast ? "page" : undefined}>{item.label}</span>
          )}
          {!isLast && <span className="sep">/</span>}
        </span>
      );
    })}
  </nav>
);

export default Breadcrumbs;
