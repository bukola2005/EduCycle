import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getCountries, getCountry, getOverview } from "../api/client";
import { compact, Loading, SEV_LEGEND, useLoad } from "../components/ui";
import WorldMap, { centroidOf, DEFAULT_VIEW } from "../components/WorldMap";

const METRICS = [
  ["priority", "Priority"],
  ["access_score", "Access leak"],
  ["learning_score", "Learning leak"],
];

export function CountrySearch({ countries, placeholder = "Search country, e.g. Nigeria", onPick }) {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const hits = q.trim() ? countries.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  const pick = (c) => { setQ(""); onPick ? onPick(c.code) : nav(`/country/${c.code}`); };
  return (
    <div style={{ position: "relative" }}>
      <div className="search">
        <input aria-label="Search country" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
          onKeyDown={(e) => e.key === "Enter" && hits[0] && pick(hits[0])} />
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 14 }} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </div>
      {hits.length > 0 && (
        <div className="results">
          {hits.map((c) => (
            <button key={c.code} onClick={() => pick(c)}>
              <span>{c.name}</span><span className="muted">{c.priority}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Mini({ label, value, color }) {
  return (
    <div className="mini">
      <span>{label}</span>
      <span className="mini-track"><i style={{ width: `${value ?? 0}%`, background: color }} /></span>
      <b className="num">{value ?? "–"}</b>
    </div>
  );
}

/* Small card shown on the map when a country is tapped. */
function CountryCard({ c, pos, box, onClose }) {
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); getCountry(c.code).then(setD).catch(() => setD(false)); }, [c.code]);
  const sec = d && d.girls_vs_boys.length ? d.girls_vs_boys[d.girls_vs_boys.length - 1] : null;
  const o = d && d.metrics.out_of_school;
  // keep the card inside the map; on phones it sits at the top instead
  const style = box.w > 700 ? { left: Math.min(Math.max(pos.x + 14, 12), box.w - 332), top: Math.min(Math.max(pos.y - 40, 130), box.h - 360) } : {};
  return (
    <div className="map-card" style={style} role="dialog" aria-label={`${c.name} summary`}>
      <button className="map-card-x" aria-label="Close" onClick={onClose}>×</button>
      <h3>{c.name}</h3>
      <p className="small muted">{c.group ? <>Group: <b>{c.group}</b> · </> : null}Confidence <span className={`badge ${c.confidence}`}>{c.confidence}</span></p>
      <Mini label="Priority" value={c.priority} color="var(--ink)" />
      <Mini label="Access" value={c.access_score} color="var(--access)" />
      <Mini label="Learning" value={c.learning_score} color="var(--learning)" />
      <p className="small muted">Scores: worse than X% of the countries we rank.</p>
      {d === null && <p className="small muted">Loading details…</p>}
      {d && (
        <div className="small" style={{ display: "grid", gap: 4 }}>
          <span>Out of school: <b>{o ? `${compact(o.total)} (${o.year})` : "no data"}</b></span>
          <span>Secondary enrolment: {sec ? <><b style={{ color: "var(--girls)" }}>girls {sec.secondary_girls}%</b> · <b>boys {sec.secondary_boys}%</b> ({sec.year})</> : <b>no data</b>}</span>
        </div>
      )}
      <Link to={`/country/${c.code}`} className="btn solid" style={{ padding: "10px 18px", fontSize: "0.95rem" }}>View full profile</Link>
    </div>
  );
}

export default function MapPage() {
  const cs = useLoad(getCountries, []);
  const ov = useLoad(getOverview, []);
  const [metric, setMetric] = useState("priority");
  const [group, setGroup] = useState("All");
  const [view, setView] = useState(DEFAULT_VIEW);
  const [sel, setSel] = useState(null); // { code, pos }
  const [sheet, setSheet] = useState(false);
  const [box, setBox] = useState({ w: 1000, h: 700 });
  const stage = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, [cs.data, ov.data]);

  const groups = useMemo(() => (cs.data ? ["All", ...[...new Set(cs.data.map((c) => c.group).filter(Boolean))].sort()] : ["All"]), [cs.data]);
  const dimmed = useMemo(() => (group === "All" || !cs.data ? null : new Set(cs.data.filter((c) => c.group !== group).map((c) => c.code))), [cs.data, group]);
  const list = useMemo(() => (cs.data ? cs.data.filter((c) => c[metric] != null && (group === "All" || c.group === group)).sort((a, b) => b[metric] - a[metric]) : []), [cs.data, metric, group]);

  if (!cs.data || !ov.data) return <Loading error={cs.error || ov.error} />;
  const h = ov.data.headline;
  const selC = sel && cs.data.find((c) => c.code === sel.code);
  const zoomBy = (f) => setView((v) => ({ ...v, zoom: Math.min(8, Math.max(1, v.zoom * f)) }));
  const pickFromList = (code) => {
    const c = centroidOf(code);
    if (c) setView({ center: c, zoom: 3 });
    // the country lands in the middle of the map; put the card just beside it
    setSel({ code, pos: { x: box.w / 2 + (box.w > 900 ? 190 : 0), y: box.h / 2 } });
    setSheet(false);
  };

  // Bottom sheet: tap the handle to open/close, or drag it
  const onDown = (e) => { drag.current = { y: e.clientY, moved: false }; };
  const onUp = (e) => {
    const d = drag.current; drag.current = null; if (!d) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) < 8) setSheet((s) => !s); else setSheet(dy < 0);
  };

  return (
    <div className="map-page">
      <div className="map-stage" ref={stage}>
        <WorldMap className="fill" countries={cs.data} metric={metric} dimmed={dimmed} selected={sel?.code}
          view={view} onMove={setView} height={560}
          onSelect={(code, pos) => setSel({ code, pos })} />

        {/* Top overlay: search + filter chips */}
        <div className="map-top">
          <CountrySearch countries={cs.data} onPick={pickFromList} />
          <div className="chips" role="group" aria-label="Colour the map by">
            {METRICS.map(([k, l]) => (
              <button key={k} className={`chip ${metric === k ? "on" : ""}`} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Filter by group">
            {groups.map((g) => (
              <button key={g} className={`chip sm ${group === g ? "on" : ""}`} aria-pressed={group === g} onClick={() => setGroup(g)}>{g === "All" ? "All groups" : g}</button>
            ))}
          </div>
        </div>

        {/* Zoom controls */}
        <div className="map-ctrls" role="group" aria-label="Map zoom">
          <button aria-label="Zoom in" onClick={() => zoomBy(1.6)}>+</button>
          <button aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)}>−</button>
          <button aria-label="Reset view" onClick={() => { setView(DEFAULT_VIEW); setSel(null); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
          </button>
        </div>

        <div className="map-legend legend">
          {SEV_LEGEND.map(([l, c], i) => <span key={i}><i style={{ background: c }} />{l}</span>)}
          <span><i style={{ background: "var(--map-nodata)" }} />No data</span>
        </div>

        {selC && !(dimmed && dimmed.has(selC.code)) && <CountryCard c={selC} pos={sel.pos} box={box} onClose={() => setSel(null)} />}

        {/* Side panel (laptop) / bottom sheet (phone) */}
        <aside className={`map-panel ${sheet ? "open" : ""}`} aria-label="Map summary">
          <div className="sheet-handle" onPointerDown={onDown} onPointerUp={onUp} role="button" tabIndex={0}
            aria-label={sheet ? "Collapse panel" : "Expand panel"} aria-expanded={sheet}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSheet((s) => !s)}>
            <span />
          </div>
          <div className="panel-body">
            <h2>Education leak map</h2>
            <p className="muted small">Where children miss out on school or on learning. A score of 90 means worse than 90% of the countries we rank. <Link to="/our-data">About our data</Link></p>
            <div className="stat-panel">
              <div className="stat-head">Worldwide</div>
              <div style={{ paddingTop: 8 }}>
                <div className="stat-row"><span className="v">{compact(h.out_of_school_total)}</span><span className="k">Out of school ({h.out_of_school_year})</span></div>
                <div className="stat-row"><span className="v">{h.countries_analysed}</span><span className="k">Countries ranked</span></div>
                <div className="stat-row"><span className="v">{cs.data.filter((c) => c.priority >= 80).length}</span><span className="k">High priority (80+)</span></div>
              </div>
            </div>
            <div className="stat-panel" style={{ padding: "6px 18px 10px" }}>
              <div className="stat-head" style={{ padding: "10px 0" }}>
                {METRICS.find((m) => m[0] === metric)[1]}{group !== "All" ? ` · ${group}` : ""}
                <span className="muted small" style={{ fontWeight: 400 }}> ({list.length})</span>
              </div>
              {list.slice(0, 12).map((c, i) => (
                <button key={c.code} className="rank rank-btn" onClick={() => pickFromList(c.code)}>
                  <span className="n">{i + 1}</span>
                  <span className="name">{c.name}</span>
                  <span className="score-pill" style={{ background: "#fde2e2" }}>{c[metric]}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
