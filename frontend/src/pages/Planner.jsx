import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCountries, getPlanner } from "../api/client";
import { compact, fmt, Loading, StatPanel, useLoad } from "../components/ui";

export default function Planner() {
  const all = useLoad(getCountries, []);
  const [kits, setKits] = useState(100000);
  const [lifespan, setLifespan] = useState(4);
  const [picked, setPicked] = useState(null);
  const [plan, setPlan] = useState(null);
  const [err, setErr] = useState(null);

  const candidates = all.data ? all.data.filter((c) => c.priority != null).slice(0, 20) : [];
  useEffect(() => { if (all.data && !picked) setPicked(candidates.slice(0, 6).map((c) => c.code)); }, [all.data]); // eslint-disable-line

  useEffect(() => {
    if (!picked) return;
    getPlanner({ kits: Math.trunc(kits || 0), lifespan: Math.trunc(lifespan || 0), countries: picked })
      .then((p) => { setPlan(p); setErr(null); })
      .catch((e) => setErr(e.status === 422 ? "Kits must be a whole number above 0, and lifespan between 1 and 10 years." : `Could not plan: ${e.message}`));
  }, [kits, lifespan, picked]);

  if (!all.data || (!plan && !err)) return <Loading error={all.error} />;
  const toggle = (code) => setPicked((p) => (p.includes(code) ? p.filter((x) => x !== code) : [...p, code]));
  const skipped = plan ? picked.filter((code) => !plan.allocation.find((a) => a.code === code)) : [];

  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "48px 40px" }}>
        <div className="wrap stack">
          <p className="eyebrow">Kit Planner</p>
          <h1>Where should your <span className="hl">reusable kits</span> go?</h1>
          <p className="lede">Enter how many kits you have. EduCycle splits them by each country's priority and number of out-of-school children.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="wrap stack" style={{ gap: 28 }}>
          <div className="form-grid">
            <label className="field">Kits available
              <input type="number" min="0" step="1000" value={kits} onChange={(e) => setKits(+e.target.value)} />
              <small>Textbooks, readers and a sustainability lesson, in one reusable set.</small>
            </label>
            <label className="field">Kit lifespan (years)
              <input type="number" min="1" max="10" value={lifespan} onChange={(e) => setLifespan(+e.target.value)} />
              <small>Your assumption: how many school years one kit lasts.</small>
            </label>
          </div>

          <div className="stack" style={{ gap: 10 }}>
            <b>Countries ({picked.length} selected)</b>
            <div className="pick">
              {candidates.map((c) => (
                <button key={c.code} className={picked.includes(c.code) ? "on" : ""} aria-pressed={picked.includes(c.code)} onClick={() => toggle(c.code)}>
                  {c.name} · {c.priority}
                </button>
              ))}
            </div>
          </div>

          {err && <p className="note" role="alert">{err}</p>}
          {plan && <>
          <StatPanel rows={[
            [compact(plan.totals.learner_years), "Learner-years served"],
            [compact(plan.totals.single_use_kits_saved), "Single-use kits not needed"],
            [compact(plan.totals.kits), "Reusable kits shared"],
          ]} />

          <div className="table-wrap">
            <table>
              <thead><tr><th>Country</th><th className="r">Kits</th><th className="r">Learner-years</th><th className="r">Priority</th><th>Focus</th></tr></thead>
              <tbody>
                {plan.allocation.map((a) => (
                  <tr key={a.code}>
                    <td><Link to={`/country/${a.code}`}>{a.name}</Link></td>
                    <td className="r">{fmt(a.kits)}</td>
                    <td className="r">{compact(a.learner_years)}</td>
                    <td className="r">{all.data.find((c) => c.code === a.code)?.priority ?? "–"}</td>
                    <td><span style={{ color: a.focus === "Access" ? "var(--access)" : "var(--learning)", fontWeight: 600 }}>{a.focus}</span></td>
                  </tr>
                ))}
                {plan.allocation.length === 0 && <tr><td colSpan="5" className="muted">Pick at least one country with out-of-school data.</td></tr>}
              </tbody>
            </table>
          </div>
          {skipped.length > 0 && (
            <p className="note">Not allocated (no out-of-school count in our data): {skipped.map((c) => all.data.find((x) => x.code === c)?.name).join(", ")}.</p>
          )}
          </>}
          <p className="small muted">One reusable kit serves one learner per school year for its lifespan. A single-use approach would need a new kit every year. Lifespan is your assumption, not measured data.</p>
        </div>
      </section>
    </>
  );
}
