"""
Builds MOCK API responses for the frontend from the 4 hackathon CSVs.

The JSON files match the frontend/backend contract (/api/overview/,
/api/countries/, /api/countries/<code>/, /api/method/), so the React app can
be built before the Django API is ready. When the API is live, set
VITE_API_URL in frontend/.env and these files are no longer used.

Scoring here is a simple placeholder. The backend team owns the real scoring,
k-means groups and forecast.

Run from the repo root:  python data/make_mock.py
"""
from pathlib import Path
import json
import numpy as np
import pandas as pd
import pycountry

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
OUT = ROOT.parent / "frontend" / "src" / "mock"
OUT.mkdir(parents=True, exist_ok=True)


def r(v, n=1):
    return None if v is None or pd.isna(v) else round(float(v), n)


basic = pd.read_csv(RAW / "basic_edu_share.csv")
basic.columns = ["entity", "code", "year", "no_formal", "some_formal"]
lays = pd.read_csv(RAW / "learning_adjusted_years.csv")
lays.columns = ["entity", "code", "year", "lays"]
gender = pd.read_csv(RAW / "gender_edu_gap.csv")
gender.columns = ["entity", "code", "year", "ter_f", "ter_m", "sec_m", "sec_f", "pri_f", "pri_m"]
oos = pd.read_csv(RAW / "out_of_school_children.csv")
oos.columns = ["entity", "code", "year", "boys", "girls"]

is_country = lambda c: isinstance(c, str) and len(c) == 3
LAYS_BEST = lays[lays.code.apply(is_country)].lays.max()


def latest(df, cols, code):
    d = df[(df.code == code)].dropna(subset=cols).sort_values("year")
    return None if d.empty else d.iloc[-1]


codes = sorted(set().union(*[set(d[d.code.apply(is_country)].code) for d in (basic, lays, gender, oos)]))
names = {}
for d in (basic, lays, gender, oos):
    names.update(dict(zip(d.code, d.entity)))

ACTIONS = {
    "access": "Reach: shared reusable kit banks for children not yet in school",
    "learning": "Teach first: foundational reading and maths materials before new hardware",
}

countries, details = [], {}
for code in codes:
    b, l = latest(basic, ["no_formal"], code), latest(lays, ["lays"], code)
    g = latest(gender, ["sec_f", "sec_m"], code)
    o = latest(oos, ["boys", "girls"], code)

    access_parts = []
    if b is not None:
        access_parts.append(min(1, b.no_formal / 60))
    if g is not None:
        access_parts.append(1 - (g.sec_f + g.sec_m) / 200)
    access = round(100 * float(np.mean(access_parts))) if access_parts else None
    learning = round(100 * (1 - l.lays / LAYS_BEST)) if l is not None else None
    if access is None and learning is None:
        continue
    both = [s for s in (access, learning) if s is not None]
    priority = round(float(np.mean(both)))

    years = [int(x.year) for x in (b, l, g, o) if x is not None]
    n = sum(x is not None for x in (b, l, g, o))
    confidence = "high" if n == 4 and min(years) >= 2015 else "medium" if n >= 3 else "low"

    if access is not None and learning is not None:
        if access >= 40 and learning >= 40:
            group = "Both leaks"
        elif access >= 40:
            group = "Not enrolling"
        elif learning >= 40:
            group = "In school, not learning"
        else:
            group = "On track"
    else:
        group = "Not enough data"

    dominant = "access" if (access or 0) >= (learning or 0) else "learning"

    countries.append({"code": code, "name": names[code], "access_score": access,
                      "learning_score": learning, "priority": priority,
                      "confidence": confidence, "group": group})

    # Detail
    os_series = oos[oos.code == code].dropna(subset=["boys", "girls"]).sort_values("year")
    forecast = None
    recent = os_series[os_series.year >= 2008]
    if len(recent) >= 3:
        x, y = recent.year.values.astype(float), (recent.boys + recent.girls).values.astype(float)
        slope, icpt = np.polyfit(x, y, 1)
        forecast = {"value": int(max(0, slope * 2030 + icpt)), "trend_per_year": int(slope),
                    "from_year": int(x.min()), "to_year": int(x.max())}
    gs = gender[gender.code == code].dropna(subset=["sec_f", "sec_m", "pri_f", "pri_m"], how="all").sort_values("year")
    missing = []
    if b is None: missing.append("no_formal_pct")
    if l is None: missing.append("lays")
    if o is None: missing.append("out_of_school")
    if g is None: missing.append("girls_vs_boys")

    details[code] = {
        "code": code, "name": names[code], "access_score": access, "learning_score": learning,
        "priority": priority, "confidence": confidence, "group": group,
        "metrics": {
            "no_formal_pct": {"value": r(b.no_formal), "year": int(b.year)} if b is not None else None,
            "lays": {"value": r(l.lays, 2), "year": int(l.year)} if l is not None else None,
            "out_of_school": {"total": int(o.boys + o.girls), "girls": int(o.girls), "boys": int(o.boys),
                              "year": int(o.year)} if o is not None else None,
        },
        "girls_vs_boys": [{"year": int(row.year), "primary_girls": r(row.pri_f), "primary_boys": r(row.pri_m),
                           "secondary_girls": r(row.sec_f), "secondary_boys": r(row.sec_m)}
                          for row in gs.itertuples() if row.year >= 1990],
        "out_of_school_series": [{"year": int(row.year), "girls": int(row.girls), "boys": int(row.boys)}
                                 for row in os_series.itertuples()],
        "learning_series": [{"year": int(row.year), "lays": r(row.lays, 2)}
                            for row in lays[lays.code == code].sort_values("year").itertuples()],
        "forecast_2030": forecast,
        "suggested_action": ACTIONS[dominant],
        "missing": missing,
    }

ranked = sorted(countries, key=lambda c: -c["priority"])
ssa = oos[oos.entity == "Sub-Saharan Africa (WB)"].sort_values("year").iloc[-1]
regions = []
for e in oos[oos.entity.str.endswith("(WB)", na=False)].entity.unique():
    s = oos[oos.entity == e].dropna(subset=["boys", "girls"]).sort_values("year").iloc[-1]
    tot = s.boys + s.girls
    regions.append({"name": e.replace(" (WB)", ""), "out_of_school": int(tot),
                    "female_share": round(float(s.girls / tot), 3), "year": int(s.year)})
regions.sort(key=lambda x: -x["out_of_school"])
world = basic[basic.entity == "World"].sort_values("year")
world_oos = sum(x["out_of_school"] for x in regions if x["name"] in
                ("Sub-Saharan Africa", "South Asia", "East Asia and the Pacific", "Latin America and Caribbean",
                 "Middle East and North Africa", "Europe and Central Asia", "North America"))

overview = {
    "headline": {"out_of_school_total": int(world_oos), "out_of_school_year": 2019,
                 "countries_analysed": len(countries),
                 "world_no_formal_pct": r(world.no_formal.iloc[-1]), "world_no_formal_year": int(world.year.iloc[-1])},
    "regions": regions,
    "worst_access": [{"code": c["code"], "name": c["name"], "score": c["access_score"]}
                     for c in sorted([c for c in countries if c["access_score"] is not None], key=lambda c: -c["access_score"])[:5]],
    "worst_learning": [{"code": c["code"], "name": c["name"], "score": c["learning_score"]}
                       for c in sorted([c for c in countries if c["learning_score"] is not None], key=lambda c: -c["learning_score"])[:5]],
    "world_no_formal_series": [{"year": int(y), "value": r(v)} for y, v in zip(world.year, world.no_formal)],
}

method = {
    "scores": [
        {"key": "access_score", "name": "Access leak",
         "text": "How many children are not getting into school. Average of: share of people with no formal education (60% or more counts as the maximum) and share of secondary-age children not enrolled in secondary school."},
        {"key": "learning_score", "name": "Learning leak",
         "text": f"How much school time does not turn into learning. 1 minus a country's Learning-Adjusted Years of School divided by the best performer ({LAYS_BEST:.2f} years)."},
        {"key": "priority", "name": "Priority",
         "text": "The average of the two leak scores the country has data for."},
    ],
    "confidence": "High: all four datasets have a value and none is older than 2015. Medium: three datasets. Low: two or fewer.",
    "sources": ["Share of population with no formal education (OECD / Our World in Data)",
                "Learning-Adjusted Years of School (World Bank)",
                "Gender gap in enrolment, primary, secondary and tertiary (UNESCO UIS)",
                "Out-of-school children of primary and secondary age (UNESCO UIS)"],
    "limits": ["We do not measure spending on textbooks or buildings. A leak means children are missing out on learning, so resources are likely under-used.",
               "Our data has no wealth breakdown, so we compare girls and boys only.",
               "Missing data is shown as missing, never as zero."],
}

iso = {}
for c in countries:
    p = pycountry.countries.get(alpha_3=c["code"])
    if p:
        iso[c["code"]] = p.numeric

(OUT / "overview.json").write_text(json.dumps(overview))
(OUT / "countries.json").write_text(json.dumps(ranked))
(OUT / "country_details.json").write_text(json.dumps(details, separators=(",", ":")))
(OUT / "method.json").write_text(json.dumps(method))
(OUT / "iso3_to_numeric.json").write_text(json.dumps(iso))
print(f"{len(countries)} countries; top 5: {[c['name'] for c in ranked[:5]]}; mapped {len(iso)} to map ids")
print("overview headline:", overview["headline"])
