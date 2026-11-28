import { getMethod } from "../api/client";
import { Loading, useLoad } from "../components/ui";

const COLORS = { access_score: "var(--access)", learning_score: "var(--learning)", priority: "var(--ink)" };

export default function Method() {
  const m = useLoad(getMethod, []);
  if (!m.data) return <Loading error={m.error} />;
  return (
    <>
      <section className="hero" style={{ paddingBlock: "48px 32px" }}>
        <div className="wrap stack">
          <p className="eyebrow">Method</p>
          <h1>How the scores work</h1>
          <p className="lede">Every number comes from four public datasets. Nothing is invented, and missing data stays missing.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 24 }}>
        <div className="wrap stack" style={{ gap: 28, maxWidth: 820, marginLeft: "auto", marginRight: "auto" }}>
          {m.data.scores.map((s) => (
            <div key={s.key} className="score-card" style={{ "--c": COLORS[s.key] }}>
              <h3>{s.name}</h3><p>{s.text}</p>
            </div>
          ))}
          <div className="stack"><h3>Data confidence</h3><p>{m.data.confidence}</p></div>
          <div className="stack"><h3>What we do not claim</h3><ul>{m.data.limits.map((l) => <li key={l}>{l}</li>)}</ul></div>
          <div className="stack"><h3>Sources</h3><ul>{m.data.sources.map((l) => <li key={l}>{l}</li>)}</ul></div>
        </div>
      </section>
    </>
  );
}
