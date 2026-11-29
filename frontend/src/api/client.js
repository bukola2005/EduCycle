// One place for all data loading.
// If VITE_API_URL is set (e.g. http://127.0.0.1:8000), data comes from the FastAPI backend.
// If not, the app uses mock data built from the real CSVs (data/make_mock.py),
// so the frontend works before the backend is ready.

const API = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

async function get(path, { text = false } = {}) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) {
    let detail = `${res.status}`;
    try { const j = await res.json(); if (j.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch { /* not JSON */ }
    const err = new Error(detail);
    err.status = res.status;
    throw err;
  }
  return text ? res.text() : res.json();
}

let detailsCache = null;
async function mockDetails() {
  if (!detailsCache) detailsCache = (await import("../mock/country_details.json")).default;
  return detailsCache;
}

export async function getOverview() {
  if (API) return get("/api/overview/");
  return (await import("../mock/overview.json")).default;
}

export async function getCountries() {
  if (API) return get("/api/countries/");
  return (await import("../mock/countries.json")).default;
}

export async function getCountry(code) {
  const c = String(code).toUpperCase();
  if (API) return get(`/api/countries/${c}/`);
  const d = await mockDetails();
  if (!d[c]) { const err = new Error("Country not found"); err.status = 404; throw err; }
  return d[c];
}

// Returns markdown text
export async function getMethod() {
  if (API) return get("/api/method/", { text: true });
  return (await import("../mock/method.md?raw")).default;
}

// Mirrors GET /api/planner/?kits=&lifespan=&countries=
export async function getPlanner({ kits, lifespan, countries }) {
  if (API) {
    const q = new URLSearchParams({ kits, lifespan });
    if (countries?.length) q.set("countries", countries.join(","));
    return get(`/api/planner/?${q}`);
  }
  if (!Number.isInteger(kits) || kits <= 0 || !Number.isInteger(lifespan) || lifespan < 1 || lifespan > 10) {
    const err = new Error("kits must be a whole number above 0 and lifespan 1 to 10"); err.status = 422; throw err;
  }
  const d = await mockDetails();
  const rows = countries.map((code) => d[code]).filter((c) => c && c.metrics.out_of_school)
    .map((c) => ({ c, w: c.priority * c.metrics.out_of_school.total }));
  const W = rows.reduce((s, r) => s + r.w, 0);
  // Largest-remainder rounding so the allocation sums exactly to `kits`
  const exact = rows.map((r) => (W ? (r.w / W) * kits : 0));
  const base = exact.map(Math.floor);
  let left = W ? kits - base.reduce((a, b) => a + b, 0) : 0;
  exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
  const allocation = rows.map(({ c }, i) => ({
    code: c.code, name: c.name, kits: base[i], learner_years: base[i] * lifespan,
    focus: c.access_score >= c.learning_score ? "Access" : "Learning",
  })).sort((a, b) => b.kits - a.kits);
  const total = allocation.reduce((s, a) => s + a.kits, 0);
  return { totals: { kits: total, learner_years: total * lifespan, single_use_kits_saved: total * (lifespan - 1) }, allocation };
}

export const usingMock = !API;
