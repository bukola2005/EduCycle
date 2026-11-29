// One place for all data loading.
//
// Live data comes from the team's FastAPI backend (VITE_API_URL, set in frontend/.env).
// If the API can't be reached (offline, server asleep, or blocked by the browser's
// CORS rules), each call falls back to a built-in copy made from the same four CSVs
// (data/make_mock.py), so the demo never breaks. `onSource` reports which one is in use.

// In development the Vite proxy (vite.config.js) forwards /api to the backend, so use same-origin paths.
const API = import.meta.env.DEV ? "" : import.meta.env.VITE_API_URL?.replace(/\/$/, "");
const HAS_API = import.meta.env.DEV || !!API;

let source = HAS_API ? "live" : "offline";
const listeners = new Set();
function setSource(s) { if (s !== source) { source = s; listeners.forEach((f) => f(s)); } }
export function getSource() { return source; }
export function onSource(f) { listeners.add(f); return () => listeners.delete(f); }

class ApiError extends Error {}

async function get(path) {
  let res;
  try {
    res = await fetch(`${API}${path}`);
  } catch (e) {
    throw Object.assign(new Error("API unreachable"), { network: true, cause: e });
  }
  if (!res.ok) {
    let detail = `${res.status}`;
    try { const j = await res.json(); if (j.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch { /* not JSON */ }
    throw Object.assign(new ApiError(detail), { status: res.status });
  }
  const type = res.headers.get("content-type") || "";
  return type.includes("json") ? res.json() : res.text();
}

// Try the live API; on a network failure (or a 5xx) use the offline copy instead.
async function live(path, offline) {
  if (!HAS_API || source === "offline-fallback") return offline();
  try {
    const data = await get(path);
    setSource("live");
    return data;
  } catch (e) {
    if (e.network || e.status >= 500) { setSource("offline-fallback"); return offline(); }
    throw e; // 404 / 422 are real answers
  }
}

let detailsCache = null;
async function mockDetails() {
  if (!detailsCache) detailsCache = (await import("../mock/country_details.json")).default;
  return detailsCache;
}

export function getOverview() {
  return live("/api/overview/", async () => (await import("../mock/overview.json")).default);
}

let countriesCache = null;
export function getCountries() {
  if (!countriesCache) {
    countriesCache = live("/api/countries/", async () => (await import("../mock/countries.json")).default);
    countriesCache.catch(() => { countriesCache = null; });
  }
  return countriesCache;
}

const detailCache = new Map();
export function getCountry(code) {
  const c = String(code).toUpperCase();
  if (!detailCache.has(c)) {
    const p = live(`/api/countries/${c}/`, async () => {
      const d = await mockDetails();
      if (!d[c]) throw Object.assign(new Error("Country not found"), { status: 404 });
      return d[c];
    });
    p.catch(() => detailCache.delete(c));
    detailCache.set(c, p);
  }
  return detailCache.get(c);
}

// Returns markdown text. The API sends JSON with a `markdown` field; older versions sent plain text.
export async function getMethod() {
  const m = await live("/api/method/", async () => (await import("../mock/method.md?raw")).default);
  return typeof m === "string" ? m : m.markdown || JSON.stringify(m, null, 2);
}

function validate(kits, lifespan) {
  if (!Number.isInteger(kits) || kits <= 0 || !Number.isInteger(lifespan) || lifespan < 1 || lifespan > 10) {
    throw Object.assign(new Error("kits must be a whole number above 0 and lifespan 1 to 10"), { status: 422 });
  }
}

// Same formula as the backend: kits shared by priority, largest-remainder rounding.
function sharePlan(rows, kits, lifespan) {
  const W = rows.reduce((s, r) => s + r.w, 0);
  const exact = rows.map((r) => (W ? (r.w / W) * kits : 0));
  const base = exact.map(Math.floor);
  let left = W ? kits - base.reduce((a, b) => a + b, 0) : 0;
  exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
  const allocation = rows.map((r, i) => ({ code: r.c.code, name: r.c.name, kits: base[i], learner_years: base[i] * lifespan, focus: r.focus }))
    .sort((a, b) => b.kits - a.kits);
  const total = allocation.reduce((s, a) => s + a.kits, 0);
  return { totals: { kits: total, learner_years: total * lifespan, single_use_kits_saved: total * (lifespan - 1) }, allocation };
}
const focusOf = (c) => ((c.access_score ?? -1) >= (c.learning_score ?? -1) ? "Access" : "Learning");

// GET /api/planner/?kits=&lifespan=&countries=
export async function getPlanner({ kits, lifespan, countries }) {
  validate(kits, lifespan);
  const q = new URLSearchParams({ kits, lifespan });
  if (countries?.length) q.set("countries", countries.join(","));
  return live(`/api/planner/?${q}`, async () => {
    const all = await getCountries();
    const rows = all.filter((c) => !countries?.length || countries.includes(c.code)).map((c) => ({ c, w: c.priority, focus: focusOf(c) }));
    return sharePlan(rows, kits, lifespan);
  });
}

// The "naive" plan: the same kits split equally, the usual default. Computed here only for comparison.
export function naivePlan({ kits, lifespan, countries }) {
  return sharePlan(countries.map((c) => ({ c, w: 1, focus: focusOf(c) })), kits, lifespan);
}

export const usingMock = !HAS_API;
