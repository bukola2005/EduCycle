import { useEffect, useState } from "react";

// Accessibility menu, modelled on the one on giga.global.
// Each option toggles a class on <html> (see the bottom of styles.css).
const S = { width: 34, height: 34, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
const OPTIONS = [
  ["read", "Read Aloud", <svg {...S}><path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 11v2M21 12h0" /></svg>],
  ["contrast", "Contrast +", <svg {...S}><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" /></svg>],
  ["links", "Highlight Links", <svg {...S}><path d="M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8 12h8" /></svg>],
  ["bigtext", "Bigger Text", <svg {...S}><path d="M3 7V5h8v2M7 5v14M13 9V7h8v2M17 7v12" /></svg>],
  ["spacing", "Text Spacing", <svg {...S}><path d="M7 8l-4 4 4 4M17 8l4 4-4 4M9 12h1M12 12h1M15 12h0" /></svg>],
  ["pause", "Pause Animations", <svg {...S}><path d="M10 9v6M14 9v6" /><circle cx="12" cy="12" r="9" strokeDasharray="2 2.4" /></svg>],
  ["hideimg", "Hide Images", <svg {...S}><rect x="3" y="5" width="15" height="14" rx="2" /><path d="M3 16l4-4 4 4 3-3 4 4M17 2l5 5M22 2l-5 5" /></svg>],
  ["dyslexia", "Dyslexia Friendly", <svg {...S} strokeWidth={2}><path d="M4 5v14h3a7 7 0 0 0 0-14zM16 19V9a3 3 0 0 1 3-3h1M14 11h6" /></svg>],
  ["lineheight", "Line Height", <svg {...S}><path d="M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2M10 6h11M10 10h11M10 14h11M10 18h11" /></svg>],
  ["align", "Text Align", <svg {...S}><path d="M4 6h16M4 10h11M4 14h16M4 18h11" /></svg>],
  ["saturation", "Saturation", <svg {...S}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /><path d="M12 3v17" /></svg>],
  ["structure", "Page Structure", <svg {...S}><path d="M12 3 3 8l9 5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></svg>],
];
const PANEL_ONLY = ["read", "structure"];

function load() {
  try { return JSON.parse(localStorage.getItem("ec-a11y")) || {}; } catch { return {}; }
}

export default function Accessibility() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(load);

  useEffect(() => {
    const root = document.documentElement;
    OPTIONS.forEach(([k]) => !PANEL_ONLY.includes(k) && root.classList.toggle(`a11y-${k}`, !!on[k]));
    try { localStorage.setItem("ec-a11y", JSON.stringify({ ...on, read: false, structure: false })); } catch { /* storage blocked */ }
  }, [on]);

  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  function toggle(k) {
    if (k === "read") {
      const synth = window.speechSynthesis;
      if (!synth) return;
      if (on.read) { synth.cancel(); setOn((o) => ({ ...o, read: false })); return; }
      const text = document.querySelector("main")?.innerText || "";
      const u = new SpeechSynthesisUtterance(text.slice(0, 4000));
      u.onend = () => setOn((o) => ({ ...o, read: false }));
      synth.cancel(); synth.speak(u);
      setOn((o) => ({ ...o, read: true }));
      return;
    }
    setOn((o) => ({ ...o, [k]: !o[k] }));
  }

  function headings() {
    return [...document.querySelectorAll("main h1, main h2, main h3")].map((h, i) => {
      if (!h.id) h.id = `section-${i}`;
      return { id: h.id, text: h.textContent, level: Number(h.tagName[1]) };
    });
  }

  function reset() {
    window.speechSynthesis?.cancel();
    setOn({});
  }

  return (
    <>
      <button className="a11y-fab" aria-label="Open accessibility menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="4.5" r="2" /><path d="M4 8.5c2.6.8 5.3 1.2 8 1.2s5.4-.4 8-1.2l.5 1.6c-2 .7-4.2 1.1-6.3 1.3v3l2.2 7-1.7.6-2.2-6.4h-1l-2.2 6.4-1.7-.6 2.2-7v-3c-2.1-.2-4.3-.6-6.3-1.3z" /></svg>
      </button>
      {open && (
        <div className="a11y-panel" role="dialog" aria-label="Accessibility menu">
          <div className="a11y-head">
            <span>Accessibility Menu</span>
            <button aria-label="Close accessibility menu" onClick={() => setOpen(false)}>✕</button>
          </div>
          <div className="a11y-body">
            <div className="a11y-grid">
              {OPTIONS.map(([k, label, icon]) => (
                <button key={k} className={`a11y-tile ${on[k] ? "on" : ""}`} aria-pressed={!!on[k]} onClick={() => toggle(k)}>
                  {icon}<span>{k === "read" && on.read ? "Stop Reading" : label}</span>
                </button>
              ))}
            </div>
            {on.structure && (
              <nav className="a11y-outline" aria-label="Page structure">
                <b>Headings on this page</b>
                {headings().map((h) => (
                  <a key={h.id} href={`#${h.id}`} style={{ paddingLeft: (h.level - 1) * 14 }}
                    onClick={(e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ behavior: "smooth" }); setOpen(false); }}>
                    {h.text}
                  </a>
                ))}
              </nav>
            )}
            <button className="btn solid a11y-reset" onClick={reset}>↻ Reset All Accessibility Settings</button>
          </div>
        </div>
      )}
    </>
  );
}
