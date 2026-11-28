// One place for all data loading.
// If VITE_API_URL is set (e.g. http://localhost:8000), data comes from the Django API.
// If not, the app uses mock JSON built from the real CSVs (data/make_mock.py),
// so the frontend works before the backend is ready.

const API = import.meta.env.VITE_API_URL;

async function get(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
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
  if (API) return get(`/api/countries/${code}/`);
  const d = await mockDetails();
  if (!d[code]) throw new Error(`No data for ${code}`);
  return d[code];
}

export async function getMethod() {
  if (API) return get("/api/method/");
  return (await import("../mock/method.json")).default;
}

// Mirrors /api/planner/. The backend must return the same shape.
export async function getPlanner({ kits, lifespan, countries }) {
  if (API) {
    const q = new URLSearchParams({ kits, lifespan, countries: countries.join(",") });
    return get(`/api/planner/?${q}`);
  }
  const d = await mockDetails();
  const rows = countries
    .map((code) => d[code])
    .filter((c) => c && c.metrics.out_of_school)
    .map((c) => ({ c, weight: c.priority * c.metrics.out_of_school.total }));
  const total = rows.reduce((s, r) => s + r.weight, 0) || 1;
  const allocation = rows
    .map(({ c, weight }) => {
      const k = Math.round((weight / total) * kits);
      return {
        code: c.code, name: c.name, kits: k, learner_years: k * lifespan,
        out_of_school: c.metrics.out_of_school.total, out_of_school_year: c.metrics.out_of_school.year,
        focus: (c.access_score ?? 0) >= (c.learning_score ?? 0) ? "Access" : "Learning",
      };
    })
    .sort((a, b) => b.kits - a.kits);
  return {
    totals: { kits, learner_years: kits * lifespan, single_use_kits_saved: kits * (lifespan - 1) },
    allocation,
  };
}

export const usingMock = !API;
