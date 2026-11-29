import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import logoMark from "../assets/logo-mark.svg";
import { MENU } from "../menu";
import { getSource, onSource } from "../api/client";

export const fmt = (n) => (n == null ? "–" : Number(n).toLocaleString("en-GB"));
export const compact = (n) =>
  n == null ? "–" : Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);

// Severity scale: light blue (low) -> amber -> red (high). No green.
// Scores are percentiles, so each band holds about a fifth of countries.
export function sevColor(score) {
  if (score == null) return "var(--map-nodata)";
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

/* Photo slot: shows /images/<name>.jpg; until that file exists, a designed blue fallback. */
export function Photo({ name, alt = "", className = "", style }) {
  const [ok, setOk] = useState(true);
  return (
    <div className={`photo ${className}`} style={style}>
      {ok ? <img src={`/images/${name}.jpg`} alt={alt} loading="lazy" onError={() => setOk(false)} /> : <div className="photo-fallback" role="img" aria-label={alt} />}
    </div>
  );
}

export function Logo({ size = 44 }) {
  return (
    <Link to="/" className="logo" aria-label="EduCycle home">
      <img src={logoMark} alt="" style={{ width: size, height: size }} />
      <span className="logo-word"><span className="edu">Edu</span><span className="cycle">Cycle</span></span>
    </Link>
  );
}

/* Light / dark theme. Light is the default for everyone. */
function readTheme() {
  try { return localStorage.getItem("ec-theme") || "light"; } catch { return "light"; }
}
export function useTheme() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("ec-theme", theme); } catch { /* storage blocked */ }
  }, [theme]);
  return [theme, setTheme];
}

function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const dark = theme === "dark";
  return (
    <button className="icon-btn" onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
      {dark ? (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" /></svg>
      )}
    </button>
  );
}

const LINKS = [
  ["/", "Overview"],
  ["/map", "Map"],
  ["/country/NER", "Countries"],
  ["/planner", "Kit Planner"],
  ["/method", "Method"],
];

function MenuSheet({ onClose }) {
  const [openIdx, setOpenIdx] = useState(0);
  const { pathname } = useLocation();
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div className="mobile-menu" role="dialog" aria-label="Menu">
      <button className="close" aria-label="Close menu" onClick={onClose}>×</button>
      <div className="menu-scroll">
        {MENU.map((sec, i) => sec.to ? (
          <Link key={sec.label} to={sec.to} className="menu-sec" onClick={onClose}>{sec.label}</Link>
        ) : (
          <div key={sec.label} className={`menu-group ${openIdx === i ? "open" : ""}`}>
            <button className={`menu-sec ${sec.items.some((x) => x.to.split("#")[0] === pathname) ? "here" : ""}`}
              aria-expanded={openIdx === i} onClick={() => setOpenIdx(openIdx === i ? -1 : i)}>
              {sec.label}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
            {openIdx === i && (
              <div className="menu-items">
                {sec.items.map((it) => (
                  <Link key={it.label} to={it.to} className={it.heading ? "head" : ""} onClick={onClose}>{it.label}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="bottom">
        <Link to="/map" className="btn solid" onClick={onClose}>Open the Leak Map</Link>
      </div>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <header className="header">
      <div className="wrap header-row">
        <Logo />
        <div className="header-right">
          <nav className="nav" aria-label="Main">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"}
                className={({ isActive }) => (isActive || (label === "Countries" && pathname.startsWith("/country")) ? "active" : "")}>
                {label}
              </NavLink>
            ))}
          </nav>
          <ThemeToggle />
          <Link to="/map" className="icon-btn" aria-label="Search countries">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
          <button className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <span /><span />
          </button>
        </div>
      </div>
      {open && <MenuSheet onClose={() => setOpen(false)} />}
    </header>
  );
}

const SOCIALS = [
  ["X", <path key="x" d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />],
  ["YouTube", <g key="y"><rect x="2.5" y="6" width="19" height="12" rx="4" fill="currentColor" /><path d="M10 9.5v5l4.5-2.5z" fill="var(--ink)" /></g>],
  ["LinkedIn", <g key="l" fill="currentColor"><rect x="4" y="9" width="3.4" height="11" /><circle cx="5.7" cy="5.5" r="2" /><path d="M10 9h3.2v1.6c.6-1 1.8-1.9 3.6-1.9 3 0 3.7 2 3.7 4.6V20h-3.4v-6c0-1.4-.3-2.6-1.8-2.6s-2 1.1-2 2.6v6H10z" /></g>],
  ["Instagram", <g key="i" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r=".6" fill="currentColor" /></g>],
];

export function Footer() {
  const [joining, setJoining] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <footer className="footer">
      <div className="wrap stack" style={{ gap: 28 }}>
        <Logo size={56} />
        <h2>Stay connected with EduCycle</h2>
        {!joining && !done && <div><button className="btn" onClick={() => setJoining(true)}>Join the Newsletter</button></div>}
        {joining && !done && (
          <form className="news-form" onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
            <label className="sr-only" htmlFor="news-email">Email address</label>
            <input id="news-email" type="email" required placeholder="Email address" />
            <button className="btn solid" type="submit">Subscribe</button>
          </form>
        )}
        {done && <p role="status">Thanks! This is a demo, so no email was sent. Newsletters are coming soon.</p>}
        <div className="stack" style={{ gap: 14 }}>
          <span>Follow us on</span>
          <div className="socials">
            {SOCIALS.map(([label, icon]) => (
              <a key={label} href="#" aria-label={`${label} (coming soon)`} onClick={(e) => e.preventDefault()}>
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
              </a>
            ))}
          </div>
        </div>
        <nav className="foot-links" aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/map">Map</Link>
          <Link to="/planner">Kit Planner</Link>
          <Link to="/method">Method</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/our-story">Our Story</Link>
          <Link to="/contact">Contact us</Link>
        </nav>
        <SourceBadge />
        <p className="small muted" style={{ textAlign: "center" }}>
          Data: Our World in Data, from UNESCO Institute for Statistics, World Bank and OECD. 10Alytics Global Hackathon 2026, Education track.
        </p>
      </div>
    </footer>
  );
}

function SourceBadge() {
  const [s, setS] = useState(getSource());
  useEffect(() => onSource(setS), []);
  const live = s === "live";
  return (
    <p className="small muted" style={{ textAlign: "center" }}>
      <span className="src-dot" style={{ background: live ? "var(--blue)" : "var(--sev-4)" }} />
      {live ? "Live data from the EduCycle API" : "Showing the built-in copy of the data (the live API could not be reached)"}
    </p>
  );
}

export function StatPanel({ title, rows }) {
  return (
    <div className="stat-panel">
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
