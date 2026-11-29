import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCountries, getCountry, getOverview } from "../api/client";
import { compact, Loading, Photo, SEV_LEGEND, useLoad } from "../components/ui";
import WorldMap from "../components/WorldMap";

/* Photo slots: put a .jpg with this name in frontend/public/images/ to replace the blue placeholder. */
const SLIDES = [
  { img: "slide-map", title: "Explore the Education Leak Map", text: "See where children miss out on school, or on learning, country by country.", cta: "Start exploring", to: "/map" },
  { img: "slide-planner", title: "Plan Reusable Learning Kits", text: "Split a fixed stock of kits to reach the most learners and save single-use materials.", cta: "Open the planner", to: "/planner" },
  { img: "slide-country", title: "Look Inside a Country", text: "Girls vs boys, learning-adjusted years of school and a 2030 outlook for every country we rank.", cta: "See a country", to: "/country/NER" },
  { img: "slide-method", title: "Every Number Has a Source", text: "Four open datasets, transparent scores, and missing data shown as missing.", cta: "How we score", to: "/method" },
];

function Carousel() {
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const n = SLIDES.length;
  useEffect(() => {
    const t = setInterval(() => {
      const still = document.documentElement.classList.contains("a11y-pause") || matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!paused.current && !still) setI((x) => (x + 1) % n);
    }, 6500);
    return () => clearInterval(t);
  }, [n]);
  const s = SLIDES[i];
  return (
    <div className="carousel" aria-roledescription="carousel" aria-label="Explore EduCycle"
      onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)} onBlur={() => (paused.current = false)}>
      <div className="slide" aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${s.title}`}>
        <Photo key={s.img} name={s.img} alt="" />
        <div className="slide-shade" />
        <div className="slide-body">
          <h2>{s.title}</h2>
          <p>{s.text}</p>
          <div><Link to={s.to} className="btn solid">{s.cta}</Link></div>
        </div>
        <button className="car-arrow prev" aria-label="Previous slide" onClick={() => setI((i - 1 + n) % n)}>❮</button>
        <button className="car-arrow next" aria-label="Next slide" onClick={() => setI((i + 1) % n)}>❯</button>
      </div>
      <div className="dots">
        {SLIDES.map((x, k) => <button key={x.img} className={k === i ? "on" : ""} aria-label={`Show slide ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />)}
      </div>
    </div>
  );
}

function PillarIcon({ kind }) {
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
        <rect x="4" y="4" width="16" height="16" rx="4" fill="#0066ff" /><circle cx="32" cy="12" r="8" fill="#0066ff" />
        <rect x="44" y="4" width="16" height="16" rx="4" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
        <circle cx="12" cy="32" r="8" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
        <path d="M24 34 L32 26 L40 34 V42 H24Z" fill="#8db8ff" stroke="#0066ff" strokeWidth="2" />
        <circle cx="52" cy="32" r="8" fill="#0066ff" /><rect x="4" y="44" width="16" height="16" rx="4" fill="#0066ff" />
        <circle cx="32" cy="52" r="8" fill="#0066ff" /><rect x="44" y="44" width="16" height="16" rx="4" fill="#cfe0ff" stroke="#0066ff" strokeWidth="2" />
      </svg>
    );
  if (kind === "allocate")
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="24" cy="36" r="20" fill="#cfe0ff" stroke="#0066ff" strokeWidth="1.5" />
        <circle cx="34" cy="30" r="20" fill="#3d86ff" /><circle cx="40" cy="26" r="16" fill="#8db8ff" stroke="#0066ff" strokeWidth="1.5" />
        <path d="M34 22h12v14H34z" fill="#fff" /><path d="M36 26h8M36 30h8" stroke="#0066ff" strokeWidth="2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#8db8ff" stroke="#0066ff" strokeWidth="1.5" />
      <path d="M32 12a20 20 0 1 1-19 14" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M8 22l5 6 6-5" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 36c4-2 7-2 10 0v10c-3-2-6-2-10 0zM32 36c3-2 6-2 10 0v10c-4-2-7-2-10 0z" fill="#1a293c" />
    </svg>
  );
}

/* Short stories built from the data itself, so nothing is invented. */
function storyFor(d) {
  const o = d.metrics.out_of_school, f = d.forecast_2030;
  if (!o) return { title: `${d.name}: the data gap that hides out-of-school children`, tag: "Data gap" };
  if (f && f.trend_per_year > 0) return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, and the trend is rising`, tag: "Data story" };
  if (f && f.trend_per_year < 0) return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, and the trend is falling`, tag: "Data story" };
  return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, the latest count we have`, tag: "Data story" };
}
const STORY_CODES = [["NER", "story-niger"], ["NGA", "story-nigeria"], ["IND", "story-india"]];

export default function Home() {
  const ov = useLoad(getOverview, []);
  const cs = useLoad(getCountries, []);
  const st = useLoad(() => Promise.all(STORY_CODES.map(([c]) => getCountry(c).catch(() => null))), []);
  if (!ov.data || !cs.data) return <Loading error={ov.error || cs.error} />;
  const h = ov.data.headline;
  const top = cs.data.slice(0, 5);
  const ssa = ov.data.regions.find((r) => r.name === "Sub-Saharan Africa");

  return (
    <>
      {/* Hero + carousel */}
      <section className="hero">
        <div className="wrap stack" style={{ gap: 32 }}>
          <h1>Helping governments send learning resources <span className="hl">where children need them most.</span></h1>
          <p className="lede">EduCycle finds where education resources are wasted, because children are out of school or not learning, and plans where reusable learning kits do the most good.</p>
          <Carousel />
        </div>
      </section>

      {/* Statement */}
      <section className="section">
        <div className="wrap stack center" style={{ gap: 28 }}>
          <p className="statement">
            {compact(h.out_of_school_total)} children and youth were out of school in {h.out_of_school_year}. Millions more sit in class without learning. Every one is a textbook, a desk and a teacher's time that is not turning into learning.
          </p>
          <p className="muted" style={{ maxWidth: "60ch" }}>Built for the 10Alytics Global Hackathon 2026, EduCycle turns four open datasets into decisions for SDG 12: Responsible Consumption and Production.</p>
          <Link to="/method" className="btn">How it works</Link>
        </div>
      </section>

      {/* Pillars */}
      <section className="section soft">
        <div className="wrap stack" style={{ gap: 44 }}>
          <h2 style={{ maxWidth: "22ch" }}>Our approach is divided into three steps, all built on open data:</h2>
          <p className="muted" style={{ marginTop: -24 }}>measuring the leaks, grouping similar countries and allocating reusable kits.</p>
          <div className="grid-3">
            <div className="pillar"><PillarIcon kind="measure" /><h3>Measure</h3><p>Score every country on the access leak and the learning leak, with girls and boys side by side.</p></div>
            <div className="pillar"><PillarIcon kind="group" /><h3>Group</h3><p>Machine learning (k-means) groups countries with the same pattern, so each group gets the help that suits it.</p></div>
            <div className="pillar"><PillarIcon kind="allocate" /><h3>Allocate</h3><p>Split a fixed stock of reusable kits to reach the most learners, and count the single-use kits saved.</p></div>
          </div>
          <div className="wide-card">
            <Photo name="sdg-kit" alt="Pupils in school uniform walking to class" className="wide-photo" />
            <div className="stack" style={{ gap: 10 }}>
              <h3 style={{ fontSize: "1.8rem", fontWeight: 600 }}>Every kit teaches SDG 12</h3>
              <p>Each reusable kit carries a short lesson on reducing waste, reuse and repair, so the materials teach the habit they model.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Figures */}
      <section className="section">
        <div className="wrap stack" style={{ gap: 40 }}>
          <h2 style={{ maxWidth: "24ch" }}>What our data covers, from four open datasets.</h2>
          <div className="figures">
            <div className="figure"><div className="v">{compact(h.out_of_school_total)}+</div><p className="k">children and youth out of school ({h.out_of_school_year})</p></div>
            <div className="figure"><div className="v">{h.countries_analysed}</div><p className="k">countries ranked on both leaks</p></div>
            <div className="figure"><div className="v">{h.world_no_formal_pct}%</div><p className="k">of the world's population with no formal education ({h.world_no_formal_year})</p></div>
            <div className="figure"><div className="v">{Math.round(ssa.female_share * 100)}%</div><p className="k">of out-of-school children in Sub-Saharan Africa are girls ({ssa.year})</p></div>
          </div>
        </div>
      </section>

      {/* Two causes */}
      <section className="section soft">
        <div className="wrap stack" style={{ gap: 36 }}>
          <div className="stack">
            <p className="eyebrow">The problem</p>
            <h2>One problem, two causes.</h2>
            <p className="muted" style={{ maxWidth: "60ch" }}>Like the World Bank's Learning Poverty measure, we split wasted education into two leaks. Each needs a different fix.</p>
          </div>
          <div className="grid-2">
            {[
              ["cause-access", "var(--access)", "Access leak", "Children who are not in school: they never enrolled, or left before secondary school.", ov.data.worst_access],
              ["cause-learning", "var(--learning)", "Learning leak", "Children who are in school but not learning, measured by learning-adjusted years of school.", ov.data.worst_learning],
            ].map(([img, color, title, text, worst]) => (
              <div className="card" key={title}>
                <Photo name={img} alt="" />
                <span className="cause-tag"><i style={{ background: color }} />{title}</span>
                <h3>{text}</h3>
                <p className="small muted">Worst: {worst.slice(0, 3).map((c) => c.name).join(", ")}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Where it's worst */}
      <section className="section">
        <div className="wrap stack" style={{ gap: 28 }}>
          <div className="stack">
            <p className="eyebrow">Where it is worst</p>
            <h2>The leaks are concentrated in a few regions.</h2>
          </div>
          <div className="grid-2">
            <div className="stack">
              <WorldMap countries={cs.data} height={430} interactive={false} />
              <div className="legend">
                {SEV_LEGEND.map(([l, c], i) => <span key={i}><i style={{ background: c }} />{l}</span>)}
                <span><i style={{ background: "var(--map-nodata)" }} />No data</span>
              </div>
            </div>
            <div className="stat-panel" style={{ padding: "8px 22px 18px" }}>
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
        </div>
      </section>

      {/* Data stories (news style) */}
      <section className="section soft">
        <div className="wrap stack" style={{ gap: 36 }}>
          <h2>Latest data stories</h2>
          <div className="grid-3">
            {(st.data || []).map((d, k) => d && (
              <Link key={d.code} to={`/country/${d.code}`} className="card">
                <div style={{ position: "relative" }}>
                  <Photo name={STORY_CODES[k][1]} alt="" />
                  <span className="pill">{storyFor(d).tag}</span>
                </div>
                <h3>{storyFor(d).title}</h3>
              </Link>
            ))}
          </div>
          <div className="center stack"><Link to="/stories" className="btn">Read more stories</Link></div>
        </div>
      </section>

      {/* CTA with photo */}
      <section>
        <Photo name="cta-band" alt="" className="cta-photo" />
        <div className="cta-band">
          <div className="wrap stack">
            <h2 style={{ fontWeight: 500 }}>Let's build a <span className="hl">smarter, less wasteful</span> future for learning</h2>
            <div><Link to="/planner" className="btn solid">Open the Kit Planner</Link></div>
          </div>
        </div>
      </section>

      {/* Data sources (not partners) */}
      <section className="section">
        <div className="wrap stack center" style={{ gap: 32 }}>
          <p className="statement" style={{ fontSize: "1.4rem" }}>EduCycle is built on open data from these organisations.</p>
          <div className="logos">
            <span className="logo-chip">Our World in Data</span>
            <span className="logo-chip">UNESCO Institute for Statistics</span>
            <span className="logo-chip">World Bank</span>
            <span className="logo-chip">OECD</span>
            <span className="logo-chip ph">Your organisation here</span>
          </div>
          <p className="small muted">We use their public data. We are not partnered with or endorsed by them.</p>
        </div>
      </section>
    </>
  );
}
