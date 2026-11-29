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

export function CountrySearch({ countries, dark = true, placeholder = "Search country" }) {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const hits = q.trim() ? countries.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  return (
    <div style={{ position: "relative" }} className={dark ? "" : "light"}>
      <div className="search">
        <input aria-label="Search country" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
          onKeyDown={(e) => e.key === "Enter" && hits[0] && nav(`/country/${hits[0].code}`)} />
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={dark ? "#ddd" : "#333"} strokeWidth="2" style={{ marginRight: 14 }} aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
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
    <div className="dark-page">
      <div className="wrap" style={{ paddingBlock: 20, display: "grid", gap: 14 }}>
        <CountrySearch countries={cs.data} />
        <div className="chips" role="group" aria-label="Map colour">
          {METRICS.map(([k, l]) => (
            <button key={k} className={`chip ${metric === k ? "on" : ""}`} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>
          ))}
        </div>
        <WorldMap countries={cs.data} metric={metric} onSelect={(code) => nav(`/country/${code}`)} />
        <div className="legend" style={{ color: "#ccc" }}>
          {SEV_LEGEND.map(([l, c], i) => <span key={i}><i style={{ background: c }} />{l}</span>)}
          <span><i style={{ background: "#3b4b60" }} />No data</span>
          <span>· Tap a country for its profile. Pinch or scroll to zoom.</span>
        </div>

        <div className="grid-2" style={{ marginTop: 18 }}>
          <div className="stack">
            <h2 style={{ fontSize: "1.6rem" }}>Education leak map</h2>
            <p style={{ color: "#bbb" }}>Where children miss out on school or on learning. A score of 90 means worse than 90% of the countries we rank.</p>
            <StatPanel dark title="Worldwide" rows={[
              [compact(h.out_of_school_total), `Out of school (${h.out_of_school_year})`],
              [h.countries_analysed, "Countries analysed"],
              [cs.data.filter((c) => c.priority >= 80).length, "High-priority countries (score 80+)"],
            ]} />
          </div>
          <div className="stat-panel dark" style={{ padding: "8px 22px 14px" }}>
            <div className="stat-head" style={{ padding: "10px 0" }}>{METRICS.find((m) => m[0] === metric)[1]}: top 10</div>
            {sorted.slice(0, 10).map((c, i) => (
              <Link key={c.code} to={`/country/${c.code}`} className="rank">
                <span className="n">{i + 1}</span>
                <span className="name">{c.name}</span>
                <span className="score-pill" style={{ background: "#2a2a2a", color: "#fff" }}>{c[metric]}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
