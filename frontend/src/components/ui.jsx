import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import logoMark from "../assets/logo-mark.svg";

export const fmt = (n) => (n == null ? "–" : Number(n).toLocaleString("en-GB"));
export const compact = (n) =>
  n == null ? "–" : Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);

// Severity scale: light blue (low) -> amber -> red (high). No green.
export function sevColor(score) {
  if (score == null) return "#3b4b60";
  // Scores are percentiles, so each band holds about a fifth of countries
  if (score < 20) return "var(--sev-1)";
  if (score < 40) return "var(--sev-2)";
  if (score < 60) return "var(--sev-3)";
  if (score < 80) return "var(--sev-4)";
  return "var(--sev-5)";
}
export const SEV_LEGEND = [
  ["Low", "var(--sev-1)"], ["", "var(--sev-2)"], ["Medium", "var(--sev-3)"], ["", "var(--sev-4)"], ["High", "var(--sev-5)"],
];

export function useLoad(fn, deps) {
  const [state, set] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    set({ data: null, error: null });
    fn().then((data) => live && set({ data, error: null })).catch((error) => live && set({ data: null, error }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function Logo({ size = 40 }) {
  return (
    <Link to="/" className="logo" aria-label="EduCycle home">
      <img src={logoMark} alt="" style={{ width: size, height: size }} />
      <span className="logo-word"><span className="edu">Edu</span><span className="cycle">Cycle</span></span>
    </Link>
  );
}

const LINKS = [
  ["/", "Overview"],
  ["/map", "Map"],
  ["/country/NER", "Countries"],
  ["/planner", "Kit Planner"],
  ["/method", "Method"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <header className="header">
      <div className="wrap header-row">
        <Logo />
        <nav className="nav" aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}
              className={({ isActive }) => (isActive || (label === "Countries" && pathname.startsWith("/country")) ? "active" : "")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
          <span /><span />
        </button>
      </div>
      {open && (
        <div className="mobile-menu" role="dialog" aria-label="Menu">
          <button className="close" aria-label="Close menu" onClick={() => setOpen(false)}>×</button>
          {LINKS.map(([to, label]) => (
            <Link key={to} to={to} className="item" onClick={() => setOpen(false)}>
              {label} <span aria-hidden="true">›</span>
            </Link>
          ))}
          <div className="bottom">
            <Link to="/map" className="btn solid" onClick={() => setOpen(false)}>Open the map</Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap stack">
        <span className="logo-word" style={{ fontSize: "1.3rem" }}><span className="edu">Edu</span><span className="cycle">Cycle</span></span>
        <p>Finding where education resources leak, and where reusable learning kits help most. SDG 12: Responsible Consumption and Production.</p>
        <p className="small">Data: Our World in Data, from UNESCO Institute for Statistics, World Bank and OECD. 10Alytics Global Hackathon 2026, Education track.</p>
      </div>
    </footer>
  );
}

export function StatPanel({ title, rows, dark }) {
  return (
    <div className={`stat-panel ${dark ? "dark" : ""}`}>
      {title && <div className="stat-head">{title}</div>}
      <div style={{ paddingTop: title ? 8 : 0 }}>
        {rows.map(([v, k]) => (
          <div className="stat-row" key={k}><span className="v">{v}</span><span className="k">{k}</span></div>
        ))}
      </div>
    </div>
  );
}

export function Loading({ error }) {
  return <div className="loading wrap">{error ? `Could not load data: ${error.message}` : "Loading…"}</div>;
}
