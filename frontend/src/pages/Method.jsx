import Markdown from "react-markdown";
import { getMethod } from "../api/client";
import { Loading, useLoad } from "../components/ui";

export default function Method() {
  const m = useLoad(getMethod, []);
  if (!m.data) return <Loading error={m.error} />;
  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "48px 32px" }}>
        <div className="wrap stack">
          <p className="eyebrow">Method</p>
          <h1>How the scores work</h1>
          <p className="lede">Every number comes from four public datasets. Nothing is invented, and missing data stays missing.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <article className="prose"><Markdown>{m.data}</Markdown></article>
        </div>
      </section>
    </>
  );
}
