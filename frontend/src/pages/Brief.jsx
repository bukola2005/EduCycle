import { Link, useParams } from "react-router-dom";
import { getCountry } from "../api/client";
import { compact, fmt, Loading, useLoad } from "../components/ui";
import logoMark from "../assets/logo-mark.svg";
import { GIRLS_PACK, girlsGap, needsGirlsPack, PACKAGES, packageFor, SDG_LESSON } from "../components/packages";

const MISSING = {
  out_of_school: "Out-of-school count",
  secondary_enrolment: "Girls vs boys secondary enrolment",
  no_formal_pct: "Share with no formal education",
  lays: "Learning-adjusted years of school",
};

function Row({ k, v, y }) {
  return (
    <tr><th scope="row">{k}</th><td>{v ?? <span className="muted">No data</span>}</td><td className="muted">{y ?? ""}</td></tr>
  );
}

/* One-page policy brief for a country. "Save as PDF" uses the browser's print dialog. */
export default function Brief() {
  const { code } = useParams();
  const c = useLoad(() => getCountry(code), [code]);
  if (!c.data) return <Loading error={c.error} />;
  const d = c.data, m = d.metrics;
  const pk = PACKAGES[packageFor(d)];
  const gg = girlsGap(d);
  const girls = needsGirlsPack(d);
  const f = d.forecast_2030;
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="brief-wrap">
      <div className="brief-tools no-print">
        <Link to={`/country/${d.code}`} className="btn">← Back to {d.name}</Link>
        <button className="btn solid" onClick={() => window.print()}>Save as PDF / Print</button>
        <span className="small muted">In the print window, choose "Save as PDF" as the printer.</span>
      </div>

      <article className="brief-page">
        <header className="brief-head">
          <div className="brief-logo"><img src={logoMark} alt="" /><span className="logo-word"><span className="edu">Edu</span><span className="cycle">Cycle</span></span></div>
          <div className="small muted" style={{ textAlign: "right" }}>Policy brief<br />{today}</div>
        </header>

        <h1>{d.name}</h1>
        <p className="brief-sub">
          {d.group ? <>Group: <b>{d.group}</b> · </> : null}Data confidence: <b>{d.confidence}</b>
        </p>

        <section className="brief-scores">
          {[["Priority", d.priority, "var(--ink)"], ["Access leak", d.access_score, "var(--access)"], ["Learning leak", d.learning_score, "var(--learning)"]].map(([k, v, col]) => (
            <div key={k} style={{ "--c": col }}>
              <span>{k}</span><b>{v ?? "–"}</b>
              <small>{v == null ? "No score" : `Worse than ${v}% of countries`}</small>
            </div>
          ))}
        </section>

        <section className="brief-cols">
          <div>
            <h2>Key figures (latest available)</h2>
            <table className="brief-table"><tbody>
              <Row k="No formal education" v={m.no_formal_pct && `${m.no_formal_pct.value}% of population`} y={m.no_formal_pct?.year} />
              <Row k="Learning-adjusted years of school" v={m.lays && `${Math.round(m.lays.value * 10) / 10} years`} y={m.lays?.year} />
              <Row k="Out-of-school children" v={m.out_of_school && `${fmt(m.out_of_school.total)} (${compact(m.out_of_school.girls)} girls, ${compact(m.out_of_school.boys)} boys)`} y={m.out_of_school?.year} />
              <Row k="Secondary enrolment, girls vs boys" v={gg && (() => { const s = d.girls_vs_boys[d.girls_vs_boys.length - 1]; return `${Math.round(s.secondary_girls)}% vs ${Math.round(s.secondary_boys)}%`; })()} y={gg?.year} />
              <Row k="2030 outlook (if the trend continues)" v={f && `${compact(f.value)} out of school (${f.trend_per_year > 0 ? "+" : ""}${compact(f.trend_per_year)} a year)`} y={f && `${f.from_year}–${f.to_year} trend`} />
            </tbody></table>
          </div>
          <div>
            <h2>Recommended action</h2>
            <div className="brief-reco" style={{ "--c": pk.color }}>
              <b>{pk.name}</b>
              <p>{pk.why}</p>
            </div>
            {girls && (
              <div className="brief-reco" style={{ "--c": GIRLS_PACK.color }}>
                <b>+ {GIRLS_PACK.name}</b>
                <p>Girls trail boys by {gg.gap} points in secondary school ({gg.year}).</p>
              </div>
            )}
            {d.suggested_action && <p className="small"><b>Backend suggestion:</b> {d.suggested_action}</p>}
            <p className="small">{SDG_LESSON}</p>
          </div>
        </section>

        <section>
          <h2>Before committing budget</h2>
          {d.missing && d.missing.length ? (
            <p><b>Collect data first.</b> Missing: {d.missing.map((k) => MISSING[k] || k.replace(/_/g, " ")).join(", ")}. A short survey or census would make this plan more reliable.</p>
          ) : (
            <p>All four core indicators are available for {d.name}. Check that the years shown are recent enough for your decision.</p>
          )}
        </section>

        <footer className="brief-foot small muted">
          Scores are percentiles among the countries EduCycle can rank: 0 is best, 100 is worst. EduCycle does not measure spending; a leak means children are missing school or learning, so resources there are likely under-used. Recommendations are starting points, not prescriptions.
          <br />Data: Our World in Data (UNESCO Institute for Statistics, World Bank, OECD). Generated by EduCycle · edu-cycle-iota.vercel.app
        </footer>
      </article>
    </div>
  );
}
