import { Link } from "react-router-dom";

const LETTERS = "BIGZONE".split("");

export const LogoMark = ({ size = 38 }) => (
  <span className="logo-mark" style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 48 48" width="76%" height="76%" fill="none">
      <path
        className="logo-b"
        d="M17 12v24M17 12h7.5a6 6 0 0 1 0 12H17m0 0h9a6 6 0 0 1 0 12h-9"
        stroke="#fff"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="logo-leaf" d="M29 11.5c4.2-1.8 9.4-.2 11 4.4-4.5 1.8-9.6.4-11-4.4z" fill="#c9fbd9" />
    </svg>
  </span>
);

const Logo = ({ light = false, to = "/", label = "BIGZONE home" }) => (
  <Link to={to} className={`logo ${light ? "logo-light" : ""}`} aria-label={label}>
    <LogoMark />
    <span className="logo-word" aria-hidden="true">
      {LETTERS.map((letter, index) => (
        <span key={index} className="logo-letter" style={{ "--i": index }}>
          {letter}
        </span>
      ))}
    </span>
  </Link>
);

export default Logo;
