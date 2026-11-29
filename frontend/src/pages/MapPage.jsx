import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getCountries, getOverview } from "../api/client";
import { compact, Loading, SEV_LEGEND, StatPanel, useLoad } from "../components/ui";
import WorldMap from "../components/WorldMap";

const METRICS = [
  ["priority", "Priority"],
  ["access_score", "Access leak"],
  ["learning_score", "Learning leak"],
];

export function CountrySearch({ countries, placeholder = "Search country, e.g. Nigeria" }) {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const hits = q.trim() ? countries.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  return (
    <div style={{ position: "relative" }}>
      <div className="search">
        <input aria-label="Search country" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
          onKeyDown={(e) => e.key === "Enter" && hits[0] && nav(`/country/${hits[0].code}`)} />
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 14 }} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </div>
      {hits.length > 0 && (
        <div className="results">
          {hits.map((c) => (
            <button key={c.code} onClick={() => nav(`/country/${c.code}`)}>
              <span>{c.name}</span><span className="muted">{c.priority}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MapPage() {
  const cs = useLoad(getCountries, []);
  const ov = useLoad(getOverview, []);
  const [metric, setMetric] = useState("priority");
  const nav = useNavigate();
  const sorted = useMemo(
    () => (cs.data ? [...cs.data].filter((c) => c[metric] != null).sort((a, b) => b[metric] - a[metric]) : []),
    [cs.data, metric]
  );
  if (!cs.data || !ov.data) return <Loading error={cs.error || ov.error} />;
  const h = ov.data.headline;

  return (
    <div className="hero tinted" style={{ paddingBlock: 0 }}>
      <div className="wrap" style={{ paddingBlock: "28px 64px", display: "grid", gap: 16 }}>
        <h1 style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)" }}>Education <span className="hl">leak map</span></h1>
        <CountrySearch countries={cs.data} />
        <div className="chips" role="group" aria-label="Map colour">
          {METRICS.map(([k, l]) => (
            <button key={k} className={`chip ${metric === k ? "on" : ""}`} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>
          ))}
        </div>
        <WorldMap countries={cs.data} metric={metric} onSelect={(code) => nav(`/country/${code}`)} />
        <div className="legend">
          {SEV_LEGEND.map(([l, c], i) => <span key={i}><i style={{ background: c }} />{l}</span>)}
          <span><i style={{ background: "var(--map-nodata)" }} />No data</span>
          <span>· Tap a country for its profile. Pinch or scroll to zoom.</span>
        </div>

        <div className="grid-2" style={{ marginTop: 18 }}>
          <div className="stack">
                        <p className="muted">Where children miss out on school or on learning. A score of 90 means worse than 90% of the countries we rank.</p>
            <StatPanel title="Worldwide" rows={[
              [compact(h.out_of_school_total), `Out of school (${h.out_of_school_year})`],
              [h.countries_analysed, "Countries analysed"],
              [cs.data.filter((c) => c.priority >= 80).length, "High-priority countries (score 80+)"],
            ]} />
          </div>
          <div className="stat-panel" style={{ padding: "8px 22px 14px" }}>
            <div className="stat-head" style={{ padding: "10px 0" }}>{METRICS.find((m) => m[0] === metric)[1]}: top 10</div>
            {sorted.slice(0, 10).map((c, i) => (
              <Link key={c.code} to={`/country/${c.code}`} className="rank">
                <span className="n">{i + 1}</span>
                <span className="name">{c.name}</span>
                <span className="score-pill" style={{ background: "#fde2e2" }}>{c[metric]}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
