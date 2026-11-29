import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getCountries, getCountry, getPlanner, naivePlan } from "../api/client";
import { compact, fmt, Loading, useLoad } from "../components/ui";
import Blindspots from "../components/Blindspots";
import { COMBINED_AT, GIRLS_GAP_AT, GIRLS_PACK, needsGirlsPack, PACKAGES, packageFor, SDG_LESSON } from "../components/packages";

const HIGH = 80; // "high priority" threshold used in the comparison

function Compare({ label, naive, edu, unit = "", better = "higher", note }) {
  const win = better === "higher" ? edu > naive : edu < naive;
  return (
    <div className="cmp">
      <span className="cmp-label">{label}</span>
      <div className="cmp-vals">
        <div><span className="muted small">Equal split</span><b className="num">{naive}{unit}</b></div>
        <div className={win ? "win" : ""}><span className="small">EduCycle</span><b className="num">{edu}{unit}</b></div>
      </div>
      {note && <span className="small muted">{note}</span>}
    </div>
  );
}

export default function Planner() {
  const all = useLoad(getCountries, []);
  const [kits, setKits] = useState(100000);
  const [lifespan, setLifespan] = useState(4);
  const [picked, setPicked] = useState(null);
  const [plan, setPlan] = useState(null);
  const [err, setErr] = useState(null);
  const [view, setView] = useState("educycle");
  const [details, setDetails] = useState({});

  const candidates = all.data ? all.data.filter((c) => c.priority != null).slice(0, 48) : [];
  // Default: a spread of 8 countries from high to medium priority
  useEffect(() => { if (all.data && !picked) setPicked(candidates.filter((_, i) => i % 6 === 0).map((c) => c.code)); }, [all.data]); // eslint-disable-line

  useEffect(() => {
    if (!picked) return;
    if (!picked.length) { setPlan(null); setErr("Pick at least one country."); return; }
    getPlanner({ kits: Math.trunc(kits || 0), lifespan: Math.trunc(lifespan || 0), countries: picked })
      .then((p) => { setPlan(p); setErr(null); })
      .catch((e) => setErr(e.status === 422 ? "Kits must be a whole number above 0, and lifespan between 1 and 10 years." : `Could not plan: ${e.message}`));
  }, [kits, lifespan, picked]);

  useEffect(() => {
    (picked || []).filter((c) => !(c in details)).forEach((code) =>
      getCountry(code).then((d) => setDetails((x) => ({ ...x, [code]: d }))).catch(() => setDetails((x) => ({ ...x, [code]: null }))));
  }, [picked]); // eslint-disable-line

  const byCode = useMemo(() => Object.fromEntries((all.data || []).map((c) => [c.code, c])), [all.data]);
  const naive = useMemo(() => {
    if (!plan || !picked?.length) return null;
    return naivePlan({ kits: plan.totals.kits, lifespan: Math.trunc(lifespan || 1), countries: picked.map((c) => byCode[c]).filter(Boolean) });
  }, [plan, picked, lifespan, byCode]);

  if (!all.data || (!plan && !err)) return <Loading error={all.error} />;
  const toggle = (code) => setPicked((p) => (p.includes(code) ? p.filter((x) => x !== code) : [...p, code]));

  // Comparison numbers (computed from the two plans and the country data)
  let cmp = null;
  if (plan && naive) {
    const kitsHigh = (p) => p.allocation.filter((a) => (byCode[a.code]?.priority ?? 0) >= HIGH).reduce((s, a) => s + a.kits, 0);
    const n = plan.allocation.length;
    const mismatched = plan.allocation.filter((a) => packageFor(byCode[a.code] || {}) !== "textbooks");
    const girls = plan.allocation.filter((a) => needsGirlsPack(details[a.code]));
    const pct = (x) => Math.round((x / plan.totals.kits) * 100);
    cmp = {
      highNaive: pct(kitsHigh(naive)), highEdu: pct(kitsHigh(plan)),
      fitNaive: n - mismatched.length, fitEdu: n, n,
      mismatched, girls,
      kitsWrong: mismatched.reduce((s, a) => s + (naive.allocation.find((x) => x.code === a.code)?.kits || 0), 0),
    };
  }
  const shown = view === "naive" ? naive : plan;

  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "48px 40px" }}>
        <div className="wrap stack">
          <p className="eyebrow">Kit Planner</p>
          <h1>Where should your <span className="hl">reusable kits</span> go, and <span className="hl">what should be in them?</span></h1>
          <p className="lede">Enter how many kits you have. EduCycle shares them by each country's priority, picks the right package for each country's main leak, and shows how that compares with simply splitting them equally.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap stack" style={{ gap: 28 }}>
          <div className="form-grid">
            <label className="field">Kits available
              <input type="number" min="1" step="1000" value={kits} onChange={(e) => setKits(+e.target.value)} />
              <small>One reusable set per learner per school year.</small>
            </label>
            <label className="field">Kit lifespan (years)
              <input type="number" min="1" max="10" value={lifespan} onChange={(e) => setLifespan(+e.target.value)} />
              <small>Your assumption: how many school years one kit lasts.</small>
            </label>
          </div>

          <div className="stack" style={{ gap: 10 }}>
            <b>Countries ({picked.length} selected, highest priority first)</b>
            <div className="pick">
              {candidates.map((c) => (
                <button key={c.code} className={picked.includes(c.code) ? "on" : ""} aria-pressed={picked.includes(c.code)} onClick={() => toggle(c.code)}>
                  {c.name} · {c.priority}
                </button>
              ))}
            </div>
          </div>

          {err && <p className="note" role="alert">{err}</p>}

          {plan && cmp && (
            <>
              {/* Feature 1: naive vs EduCycle */}
              <div className="stack" style={{ gap: 14 }}>
                <h2 style={{ fontSize: "1.6rem" }}>Equal split vs EduCycle</h2>
                <p className="muted">The usual approach sends the same textbook kit to every country in equal amounts. EduCycle shares kits by priority and changes what goes in them.</p>
                <div className="cmp-grid">
                  <Compare label={`Kits going to high-priority countries (score ${HIGH}+)`} naive={cmp.highNaive} edu={cmp.highEdu} unit="%" />
                  <Compare label="Countries whose kit matches their main leak" naive={`${cmp.fitNaive}/${cmp.n}`} edu={`${cmp.fitEdu}/${cmp.n}`}
                    note={cmp.mismatched.length ? `In ${cmp.mismatched.length} of these countries the learning leak is bigger, or both leaks are severe. The equal split sends them ${fmt(cmp.kitsWrong)} textbook-only kits with no teacher support, so many could go unused.` : "Every selected country's main leak is access, so textbooks fit everywhere."} />
                  <Compare label="Countries getting girls' retention support" naive={0} edu={cmp.girls.length}
                    note={cmp.girls.length ? `Girls trail boys by ${GIRLS_GAP_AT}+ points in secondary school in: ${cmp.girls.map((a) => a.name).join(", ")}.` : `No selected country has a girls' gap of ${GIRLS_GAP_AT}+ points in our data.`} />
                </div>
              </div>

              <div className="stat-panel">
                <div style={{ paddingTop: 0 }}>
                  <div className="stat-row"><span className="v">{compact(plan.totals.learner_years)}</span><span className="k">Learner-years served</span></div>
                  <div className="stat-row"><span className="v">{compact(plan.totals.single_use_kits_saved)}</span><span className="k">Single-use kits not needed</span></div>
                  <div className="stat-row"><span className="v">{compact(plan.totals.kits)}</span><span className="k">Reusable kits shared</span></div>
                </div>
              </div>

              {/* Feature 2: package per country */}
              <div className="stack" style={{ gap: 12 }}>
                <div className="chart-tools">
                  <h2 style={{ fontSize: "1.6rem" }}>The plan</h2>
                  <div className="seg" role="tablist" aria-label="Which plan to show">
                    <button className={view === "educycle" ? "on" : ""} aria-pressed={view === "educycle"} onClick={() => setView("educycle")}>EduCycle</button>
                    <button className={view === "naive" ? "on" : ""} aria-pressed={view === "naive"} onClick={() => setView("naive")}>Equal split</button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Country</th><th className="r">Priority</th><th className="r">Kits</th><th className="r">Learner-years</th><th>What goes in the kit</th></tr></thead>
                    <tbody>
                      {shown.allocation.map((a) => {
                        const c = byCode[a.code] || {};
                        const pk = view === "naive" ? "textbooks" : packageFor(c);
                        const g = view === "educycle" && needsGirlsPack(details[a.code]);
                        const wrong = view === "naive" && packageFor(c) !== "textbooks";
                        return (
                          <tr key={a.code}>
                            <td><Link to={`/country/${a.code}`}>{a.name}</Link></td>
                            <td className="r">{c.priority ?? "–"}</td>
                            <td className="r">{fmt(a.kits)}</td>
                            <td className="r">{compact(a.learner_years)}</td>
                            <td>
                              <span className="pkg" style={{ "--c": PACKAGES[pk].color }}>{PACKAGES[pk].short}</span>
                              {g && <span className="pkg" style={{ "--c": GIRLS_PACK.color }}>+ Girls' pack</span>}
                              {wrong && <span className="small" style={{ color: "var(--sev-5)", fontWeight: 600 }}> Misses the learning leak</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="stack" style={{ gap: 12 }}>
                <h3>How EduCycle picks the package</h3>
                <div className="pkg-grid">
                  {[["textbooks", "Access leak is bigger"], ["teaching", "Learning leak is bigger"], ["combined", `Both scores ${COMBINED_AT} or more`]].map(([k, rule]) => (
                    <div key={k} className="pkg-card" style={{ "--c": PACKAGES[k].color }}>
                      <span className="small muted">{rule}</span><b>{PACKAGES[k].name}</b><p className="small">{PACKAGES[k].why}</p>
                    </div>
                  ))}
                  <div className="pkg-card" style={{ "--c": GIRLS_PACK.color }}>
                    <span className="small muted">Add-on: girls {GIRLS_GAP_AT}+ points behind boys</span><b>{GIRLS_PACK.name}</b><p className="small">{GIRLS_PACK.why}</p>
                  </div>
                </div>
                <p className="small muted">{SDG_LESSON} Kits are shared by priority, the same formula as our backend. Lifespan is your assumption, not measured data. These are suggestions to investigate, not prescriptions.</p>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section soft">
        <div className="wrap"><Blindspots /></div>
      </section>
    </>
  );
}

