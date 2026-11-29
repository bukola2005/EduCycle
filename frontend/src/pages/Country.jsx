import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getCountries, getCountry } from "../api/client";
import { compact, fmt, Loading, useLoad } from "../components/ui";

const LINE_COLORS = ["#4c6a9c", "#e5487d", "#ff8a00", "#0066ff"];
const DATASETS = {
  lays: {
    title: "Learning-adjusted years of school",
    sub: "Years of school a child gets, adjusted for how much they actually learn.",
    unit: " yrs",
    source: "World Bank, Human Capital Index (via Our World in Data)",
    series: (c) => c.learning_series.map((p) => ({ year: p.year, v: p.lays })),
  },
  oos: {
    title: "Out-of-school children",
    sub: "Children and youth of primary and secondary school age who are not in school.",
    unit: "",
    source: "UNESCO Institute for Statistics (via Our World in Data)",
    series: (c) => c.out_of_school_series.map((p) => ({ year: p.year, v: p.girls + p.boys })),
  },
};

function CompareBars({ title, girls, boys, year, unit = "%", max = 100 }) {
  const row = (label, v, color) => (
    <div className="bar-line">
      <span>{label}</span>
      <span className="bar-track"><i style={{ width: `${v == null ? 0 : Math.min(100, (v / max) * 100)}%`, background: color }} /></span>
      <span className="num" style={{ textAlign: "right" }}>{v == null ? "–" : unit === "%" ? `${v}%` : compact(v)}</span>
    </div>
  );
  return (
    <div className="compare-row">
      <div className="label"><span>{title}</span><span className="muted small">{year}</span></div>
      {row("Girls", girls, "var(--girls)")}
      {row("Boys", boys, "var(--boys)")}
    </div>
  );
}

function OwidChart({ base, all }) {
  const [view, setView] = useState("line");
  const [dataset, setDataset] = useState("lays");
  const [extra, setExtra] = useState([]);
  const [extraData, setExtraData] = useState({});
  const [picking, setPicking] = useState(false);
  const ds = DATASETS[dataset];

  useEffect(() => { setExtra([]); }, [base.code]);
  useEffect(() => {
    extra.filter((c) => !extraData[c]).forEach((code) =>
      getCountry(code).then((d) => setExtraData((x) => ({ ...x, [code]: d }))).catch(() => {}));
  }, [extra, extraData]);

  const lines = [base, ...extra.map((c) => extraData[c]).filter(Boolean)];
  const rows = useMemo(() => {
    const m = {};
    lines.forEach((c) => ds.series(c).forEach(({ year, v }) => { (m[year] ||= { year })[c.code] = v; }));
    return Object.values(m).sort((a, b) => a.year - b.year);
  }, [lines, ds]);
  const hasData = rows.length > 0;

  const EndLabel = (code, name, color) => (props) => {
    const { x, y, index } = props;
    const lastIdx = rows.map((r) => r[code] != null).lastIndexOf(true);
    return index === lastIdx ? <text x={x + 6} y={y + 4} fill={color} fontSize={12}>{name}</text> : null;
  };

  return (
    <div className="chart-card">
      <div>
        <h3>{ds.title}</h3>
        <p className="small muted">{ds.sub}</p>
      </div>
      <div className="chart-tools">
        <div className="seg" role="tablist">
          <button className={view === "table" ? "on" : ""} onClick={() => setView("table")}>Table</button>
          <button className={view === "line" ? "on" : ""} onClick={() => setView("line")}>Line</button>
        </div>
        <div className="btn-row" style={{ gap: 8 }}>
          <div className="seg">
            <button className={dataset === "lays" ? "on" : ""} onClick={() => setDataset("lays")}>Learning</button>
            <button className={dataset === "oos" ? "on" : ""} onClick={() => setDataset("oos")}>Out of school</button>
          </div>
          <button className="tool-btn" onClick={() => setPicking((p) => !p)}>✎ Edit countries</button>
        </div>
      </div>

      <div className="picker">
        {lines.map((c, i) => (
          <span className="tag" key={c.code}>
            <i style={{ background: LINE_COLORS[i] }} />{c.name}
            {i > 0 && <button aria-label={`Remove ${c.name}`} onClick={() => setExtra((e) => e.filter((x) => x !== c.code))}>×</button>}
          </span>
        ))}
        {picking && extra.length < 3 && (
          <select className="country-select" style={{ width: "auto", padding: "6px 10px", fontSize: "0.9rem" }} value=""
            onChange={(e) => { if (e.target.value) { setExtra((x) => [...x, e.target.value]); setPicking(false); } }}>
            <option value="">Add a country…</option>
            {all.filter((c) => c.code !== base.code && !extra.includes(c.code)).sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        )}
      </div>

      {!hasData ? (
        <p className="note">No {ds.title.toLowerCase()} data for {base.name} in our datasets.</p>
      ) : view === "line" ? (
        <div className="chart-box">
          <ResponsiveContainer>
            <LineChart data={rows} margin={{ top: 10, right: 90, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)" />
              <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tick={{ fontSize: 12, fill: "var(--muted)" }} tickLine={false} allowDecimals={false} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={48}
                tickFormatter={(v) => (dataset === "oos" ? compact(v) : v)} />
              <Tooltip formatter={(v, code) => [dataset === "oos" ? fmt(v) : `${v}${ds.unit}`, lines.find((l) => l.code === code)?.name]} labelFormatter={(y) => y} />
              {lines.map((c, i) => (
                <Line key={c.code} dataKey={c.code} stroke={LINE_COLORS[i]} strokeWidth={1.8} connectNulls
                  dot={{ r: 2.5, fill: LINE_COLORS[i] }} isAnimationActive={false}
                  label={EndLabel(c.code, c.name, LINE_COLORS[i])} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Year</th>{lines.map((c) => <th key={c.code} className="r">{c.name}</th>)}</tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.year}><td>{r.year}</td>{lines.map((c) => <td key={c.code} className="r">{r[c.code] == null ? "–" : dataset === "oos" ? fmt(r[c.code]) : r[c.code]}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="chart-src"><b>Data source:</b> {ds.source}</p>
    </div>
  );
}

export default function Country() {
  const { code } = useParams();
  const nav = useNavigate();
  const all = useLoad(getCountries, []);
  const c = useLoad(() => getCountry(code), [code]);
  if (c.error?.status === 404) return (
    <section className="section"><div className="wrap stack">
      <h1>Country not found</h1>
      <p className="lede">We have no data for the code "{String(code).toUpperCase()}". Pick a country from the list below or search the map.</p>
      <div><Link to="/map" className="btn solid">Open the map</Link></div>
    </div></section>
  );
  if (!all.data || !c.data) return <Loading error={all.error || c.error} />;
  const d = c.data;
  const m = d.metrics;
  const gb = [...d.girls_vs_boys].reverse();
  const sec = gb.find((r) => r.secondary_girls != null && r.secondary_boys != null);
  const fc = d.forecast_2030;
  const LABELS = { no_formal_pct: "share with no formal education", lays: "learning-adjusted years of school", out_of_school: "out-of-school children", secondary_enrolment: "secondary enrolment for girls and boys" };

  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "32px 40px" }}>
        <div className="wrap stack" style={{ gap: 20 }}>
          <select className="country-select" aria-label="Choose a country" value={code} onChange={(e) => nav(`/country/${e.target.value}`)}>
            {[...all.data].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select>
          <h1>{d.name}</h1>
          <p className="lede">
            {d.group && <>Group: <b>{d.group}</b> · </>}Data confidence <span className={`badge ${d.confidence}`}>{d.confidence}</span>
          </p>
          <div className="score-cards">
            <div className="score-card" style={{ "--c": "var(--ink)" }}>
              <span className="muted">Priority</span><span className="big">{d.priority}</span>
              <div className="meter"><i style={{ width: `${d.priority}%` }} /></div>
              <span className="small muted">Worse than {d.priority}% of countries we rank. Higher means act sooner.</span>
            </div>
            <div className="score-card" style={{ "--c": "var(--access)" }}>
              <span className="muted">Access leak</span><span className="big">{d.access_score ?? "–"}</span>
              <div className="meter"><i style={{ width: `${d.access_score ?? 0}%` }} /></div>
              <span className="small muted">{d.access_score != null && `Worse than ${d.access_score}% of countries. `}{m.no_formal_pct ? `${m.no_formal_pct.value}% with no formal education (${m.no_formal_pct.year}).` : "No formal-education data."}</span>
            </div>
            <div className="score-card" style={{ "--c": "var(--learning)" }}>
              <span className="muted">Learning leak</span><span className="big">{d.learning_score ?? "–"}</span>
              <div className="meter"><i style={{ width: `${d.learning_score ?? 0}%` }} /></div>
              <span className="small muted">{d.learning_score != null && `Worse than ${d.learning_score}% of countries. `}{m.lays ? `${m.lays.value} learning-adjusted years (${m.lays.year}).` : "No learning data."}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap grid-2">
          <div className="stack" style={{ gap: 22 }}>
            <p className="eyebrow">Girls vs boys</p>
            <h2 style={{ fontSize: "1.6rem" }}>Who is being left behind?</h2>
            {sec || m.out_of_school ? (
              <div className="compare">
                {sec && <CompareBars title="In secondary school (net enrolment rate)" girls={sec.secondary_girls} boys={sec.secondary_boys} year={sec.year} />}
                {m.out_of_school && (
                  <CompareBars title="Out of school" unit="n" girls={m.out_of_school.girls} boys={m.out_of_school.boys}
                    max={Math.max(m.out_of_school.girls, m.out_of_school.boys)} year={m.out_of_school.year} />
                )}
              </div>
            ) : <p className="note">No girls vs boys data for {d.name} in our datasets.</p>}
            {sec && (
              <p className="small muted">
                Latest available secondary enrolment ({sec.year}). Girls are {sec.secondary_girls < sec.secondary_boys ? "behind boys" : "level with or ahead of boys"} by{" "}
                <b>{Math.abs(Math.round((sec.secondary_boys - sec.secondary_girls) * 10) / 10)} points</b>.
              </p>
            )}
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <div className="action">
              <p className="eyebrow">Suggested focus</p>
              <h3>{d.suggested_action}</h3>
              <p className="small">Every kit includes a short lesson on reducing waste, reuse and repair (SDG 12). This is a suggestion to investigate, not a prescription.</p>
              <div className="btn-row" style={{ marginTop: 6 }}>
                <Link to={`/country/${d.code}/brief`} className="btn solid">Download policy brief</Link>
                <Link to="/planner" className="btn">Plan kits</Link>
              </div>
            </div>
            {fc && (
              <div className="stat-panel">
                <div className="stat-head">2030 outlook if the trend continues</div>
                <div style={{ paddingTop: 8 }}>
                  <div className="stat-row"><span className="v">{compact(fc.value)}</span><span className="k">Out-of-school children in 2030</span></div>
                  <div className="stat-row"><span className="v">{fc.trend_per_year > 0 ? "+" : ""}{compact(fc.trend_per_year)}</span><span className="k">Change per year ({fc.from_year}–{fc.to_year})</span></div>
                </div>
              </div>
            )}
            {d.missing.length > 0 && (
              <p className="note">
                <b>Missing data:</b> {d.missing.map((k) => LABELS[k]).join(", ")}. Collecting it would make this profile more reliable.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap"><OwidChart base={d} all={all.data} /></div>
      </section>
    </>
  );
}
