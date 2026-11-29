import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCountries, getCountry } from "../api/client";

// Feature 4: high-priority countries where key data is missing -> "collect data first".
const LABELS = {
  out_of_school: "out-of-school count",
  secondary_enrolment: "girls vs boys enrolment",
  no_formal_pct: "no-formal-education share",
  lays: "learning data",
};

export default function Blindspots({ top = 40, title = "Data blindspots: collect data before spending" }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let live = true;
    getCountries()
      .then((all) => Promise.all(all.slice(0, top).map((c) => getCountry(c.code).catch(() => null))))
      .then((ds) => live && setRows(ds.filter((d) => d && d.missing && d.missing.length)))
      .catch(() => live && setRows([]));
    return () => { live = false; };
  }, [top]);

  return (
    <div className="blind stack" style={{ gap: 14 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h2 style={{ fontSize: "1.6rem" }}>{title}</h2>
        <p className="muted">
          Among the {top} highest-priority countries, these are missing key data. Sending resources without it is guesswork.
          A short survey or census first can stop kits going to the wrong place.
        </p>
      </div>
      {rows === null ? <p className="muted">Checking data coverage…</p> : rows.length === 0 ? (
        <p className="muted">No gaps found among the top {top} countries.</p>
      ) : (
        <div className="blind-grid">
          {rows.map((d) => (
            <Link key={d.code} to={`/country/${d.code}`} className="blind-card">
              <div className="blind-top"><b>{d.name}</b><span className="score-pill" style={{ background: "#fde2e2" }}>{d.priority}</span></div>
              <span className="blind-tag">Collect data first</span>
              <span className="small muted">Missing: {d.missing.map((k) => LABELS[k] || k.replace(/_/g, " ")).join(", ")}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
