import { Link, useNavigate } from "react-router-dom";
import { getCountries, getOverview } from "../api/client";
import { compact, Loading, SEV_LEGEND, StatPanel, useLoad } from "../components/ui";
import WorldMap from "../components/WorldMap";

function Icon({ kind }) {
  // Pillar icons in Giga's blue-tint style
  if (kind === "measure")
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#cfe0ff" />
        <path d="M2 40 L22 28 L34 44 L62 22 V48 Q62 62 48 62 H16 Q2 62 2 48Z" fill="#0066ff" />
        <circle cx="22" cy="20" r="6" fill="#fff" stroke="#1a293c" strokeWidth="2" />
        <circle cx="44" cy="32" r="6" fill="#fff" stroke="#1a293c" strokeWidth="2" />
      </svg>
    );
  if (kind === "group")
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4" fill="#0066ff" />
        <circle cx="32" cy="12" r="8" fill="#0066ff" />
        <rect x="44" y="4" width="16" height="16" rx="4" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
        <circle cx="12" cy="32" r="8" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
        <path d="M24 34 L32 26 L40 34 V42 H24Z" fill="#8db8ff" stroke="#0066ff" strokeWidth="2" />
        <circle cx="52" cy="32" r="8" fill="#0066ff" />
        <rect x="4" y="44" width="16" height="16" rx="4" fill="#0066ff" />
        <circle cx="32" cy="52" r="8" fill="#0066ff" />
        <rect x="44" y="44" width="16" height="16" rx="4" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#cfe0ff" />
      <path d="M14 22h36v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#0066ff" />
      <path d="M10 14h44v8H10z" fill="#1a293c" />
      <path d="M26 36a6 6 0 1 1 12 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M36 32l2 4 4-2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  const ov = useLoad(getOverview, []);
  const cs = useLoad(getCountries, []);
  const nav = useNavigate();
  if (!ov.data || !cs.data) return <Loading error={ov.error || cs.error} />;
  const h = ov.data.headline;
  const top = cs.data.slice(0, 5);

  return (
    <>
      {/* 1. The problem */}
      <section className="hero">
        <div className="wrap stack">
          <p className="eyebrow">Education · SDG 12</p>
          <h1>
            Find where education resources are leaking, and <span className="hl">where reusable kits help most.</span>
          </h1>
          <p className="lede">
            Textbooks, classrooms and devices are wasted when children never reach school, or sit in class without
            learning. EduCycle shows governments where that happens, and where to send learning materials next.
          </p>
          <div className="btn-row">
            <Link to="/map" className="btn solid">Explore the map</Link>
            <Link to="/planner" className="btn">Plan kit allocation</Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap grid-2">
          <div className="stack">
            <p className="eyebrow">The problem</p>
            <h2>One problem, two causes.</h2>
            <p className="muted">
              Like the World Bank's Learning Poverty measure, we split wasted education into two leaks. Each needs a
              different fix.
            </p>
          </div>
          <StatPanel
            title="At a glance"
            rows={[
              [compact(h.out_of_school_total), `Children and youth out of school (${h.out_of_school_year})`],
              [`${h.world_no_formal_pct}%`, `World population with no formal education (${h.world_no_formal_year})`],
              [h.countries_analysed, "Countries analysed"],
            ]}
          />
        </div>
        <div className="wrap grid-2" style={{ marginTop: 28 }}>
          <div className="cause">
            <span className="dot" style={{ background: "var(--access)" }}>A</span>
            <h3>Access leak</h3>
            <p>Children who are not in school: they never enrolled, or left before secondary school.</p>
            <p className="small muted">Worst: {ov.data.worst_access.slice(0, 3).map((c) => c.name).join(", ")}</p>
          </div>
          <div className="cause">
            <span className="dot" style={{ background: "var(--learning)" }}>L</span>
            <h3>Learning leak</h3>
            <p>Children who are in school but not learning, measured by learning-adjusted years of school.</p>
            <p className="small muted">Worst: {ov.data.worst_learning.slice(0, 3).map((c) => c.name).join(", ")}</p>
          </div>
        </div>
      </section>

      {/* 2. Where is it worst */}
      <section className="section soft">
        <div className="wrap stack" style={{ gap: 24 }}>
          <div className="stack">
            <p className="eyebrow">Where it is worst</p>
            <h2>The leaks are concentrated in a few regions.</h2>
          </div>
          <div className="grid-2">
            <div className="stack">
              <WorldMap countries={cs.data} height={430} interactive={false} />
              <div className="legend">
                {SEV_LEGEND.map(([l, c], i) => <span key={i}><i style={{ background: c }} />{l}</span>)}
                <span><i style={{ background: "#3b4b60" }} />No data</span>
              </div>
            </div>
            <div className="stat-panel" style={{ padding: "8px 22px 14px" }}>
              <h3 style={{ padding: "12px 0" }}>Highest priority</h3>
              {top.map((c, i) => (
                <Link key={c.code} to={`/country/${c.code}`} className="rank">
                  <span className="n">{i + 1}</span>
                  <span className="name">{c.name}</span>
                  <span className="score-pill" style={{ background: "#fde2e2" }}>{c.priority}</span>
                </Link>
              ))}
              <div style={{ paddingTop: 14 }}><Link to="/map" className="btn" style={{ width: "100%" }}>See all countries</Link></div>
            </div>
          </div>
          <p className="small muted">
            Sub-Saharan Africa and South Asia hold most out-of-school children. In Sub-Saharan Africa,{" "}
            {Math.round(ov.data.regions.find((r) => r.name === "Sub-Saharan Africa").female_share * 100)}% of them are girls.
          </p>
        </div>
      </section>

      {/* 3. What to do */}
      <section className="section">
        <div className="wrap stack" style={{ gap: 32 }}>
          <div className="stack">
            <p className="eyebrow">How it works</p>
            <h2>Measure. Group. Allocate.</h2>
          </div>
          <div className="grid-3">
            <div className="pillar"><Icon kind="measure" /><h3>Measure</h3><p>Score every country on the access leak and the learning leak, with girls and boys shown side by side.</p></div>
            <div className="pillar"><Icon kind="group" /><h3>Group</h3><p>Machine learning groups countries with the same pattern, so each group gets the fix that suits it.</p></div>
            <div className="pillar"><Icon kind="allocate" /><h3>Allocate</h3><p>Split a fixed stock of reusable learning kits to reach the most learners, and count the single-use kits saved.</p></div>
          </div>
        </div>
      </section>

      <section className="section cta-band">
        <div className="wrap stack">
          <h2>You have 100,000 reusable learning kits. <span className="hl">Where should they go?</span></h2>
          <div className="btn-row"><button className="btn solid" onClick={() => nav("/planner")}>Open the Kit Planner</button></div>
        </div>
      </section>
    </>
  );
}
