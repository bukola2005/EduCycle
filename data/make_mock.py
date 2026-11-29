"""
Builds MOCK API responses for the frontend from the 4 hackathon CSVs.

The files match the frontend/backend contract (updated brief, FastAPI version):
  /api/overview/, /api/countries/, /api/countries/<code>/, /api/method/ (markdown)
The planner is mimicked in frontend/src/api/client.js.

These are stand-ins so the React app can be built before the API is live.
The backend team owns the real scoring, k-means groups and forecast.
When the API runs, set VITE_API_URL=http://127.0.0.1:8000 in frontend/.env.

Run from the repo root:  python data/make_mock.py   (needs pandas, numpy, pycountry)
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


def latest(df, cols, code):
    d = df[df.code == code].dropna(subset=cols).sort_values("year")
    return None if d.empty else d.iloc[-1]


codes = sorted(set().union(*[set(d[d.code.apply(is_country)].code) for d in (basic, lays, gender, oos)]))
names = {}
for d in (basic, lays, gender, oos):
    names.update(dict(zip(d.code, d.entity)))

# ---- raw leak values (higher = worse) --------------------------------------
raw = []
for code in codes:
    b, l = latest(basic, ["no_formal"], code), latest(lays, ["lays"], code)
    g = latest(gender, ["sec_f", "sec_m"], code)
    o = latest(oos, ["boys", "girls"], code)
    if l is None:                      # no Learning score -> not rankable
        continue
    parts = []
    if b is not None:
        parts.append(min(1, b.no_formal / 60))
    if g is not None:
        parts.append(1 - (g.sec_f + g.sec_m) / 200)
    if not parts:
        continue
    raw.append(dict(code=code, b=b, l=l, g=g, o=o, access_raw=float(np.mean(parts)), learning_raw=-float(l.lays)))

df = pd.DataFrame([{k: v for k, v in x.items() if k in ("code", "access_raw", "learning_raw")} for x in raw])
# Percentile scores: 96 = worse than 96% of rankable countries
df["access_score"] = (df.access_raw.rank(pct=True, method="max") * 100).round().astype(int).clip(0, 100)
df["learning_score"] = (df.learning_raw.rank(pct=True, method="max") * 100).round().astype(int).clip(0, 100)
df["priority"] = ((df.access_score + df.learning_score) / 2).round().astype(int)
scores = df.set_index("code")


def group_for(a, l):
    if a >= 60 and l >= 60:
        return "Compound crisis"
    if a >= 60:
        return "Access gap"
    if l >= 60:
        return "In school, not learning"
    return "On track"


ACTIONS = {
    "Compound crisis": "Reach + quality: shared reusable kit banks with teacher guides",
    "Access gap": "Reach: shared reusable kit banks for children not yet in school",
    "In school, not learning": "Quality: teacher guides and structured pedagogy",
    "On track": "Maintain: keep kits in circulation and track learning",
}

countries, details = [], {}
for x in raw:
    code, b, l, g, o = x["code"], x["b"], x["l"], x["g"], x["o"]
    s = scores.loc[code]
    a_s, l_s, pr = int(s.access_score), int(s.learning_score), int(s.priority)
    have = [b is not None, l is not None, g is not None, o is not None]
    years = [int(v.year) for v in (b, l, g, o) if v is not None]
    confidence = "high" if all(have) and min(years) >= 2015 else "medium" if sum(have) >= 3 else "low"
    group = group_for(a_s, l_s)
    countries.append({"code": code, "name": names[code], "access_score": a_s, "learning_score": l_s,
                      "priority": pr, "confidence": confidence, "group": group})

    os_series = oos[oos.code == code].dropna(subset=["boys", "girls"]).sort_values("year")
    forecast = None
    recent = os_series[os_series.year >= 2008]
    if len(recent) >= 3:
        xs, ys = recent.year.values.astype(float), (recent.boys + recent.girls).values.astype(float)
        slope, icpt = np.polyfit(xs, ys, 1)
        forecast = {"value": int(max(0, slope * 2030 + icpt)), "trend_per_year": int(round(slope)),
                    "from_year": int(xs.min()), "to_year": int(xs.max())}
    gs = gender[gender.code == code].dropna(subset=["sec_f", "sec_m"]).sort_values("year")
    missing = []
    if o is None: missing.append("out_of_school")
    if g is None: missing.append("secondary_enrolment")
    if b is None: missing.append("no_formal_pct")

    details[code] = {
        "code": code, "name": names[code], "access_score": a_s, "learning_score": l_s, "priority": pr,
        "confidence": confidence, "group": group,
        "metrics": {
            "no_formal_pct": {"value": r(b.no_formal), "year": int(b.year)} if b is not None else None,
            "lays": {"value": r(l.lays, 3), "year": int(l.year)},
            "out_of_school": {"total": int(o.boys + o.girls), "girls": int(o.girls), "boys": int(o.boys),
                              "year": int(o.year)} if o is not None else None,
        },
        "girls_vs_boys": [{"year": int(row.year), "secondary_girls": r(row.sec_f, 2), "secondary_boys": r(row.sec_m, 2)}
                          for row in gs.itertuples() if row.year >= 1990],
        "out_of_school_series": [{"year": int(row.year), "girls": int(row.girls), "boys": int(row.boys)}
                                 for row in os_series.itertuples()],
        "learning_series": [{"year": int(row.year), "lays": r(row.lays, 3)}
                            for row in lays[lays.code == code].sort_values("year").itertuples()],
        "forecast_2030": forecast,
        "suggested_action": ACTIONS[group],
        "missing": missing,
    }

ranked = sorted(countries, key=lambda c: -c["priority"])

REGIONS = ["East Asia and the Pacific", "Europe and Central Asia", "Latin America and Caribbean",
           "Middle East and North Africa", "North America", "South Asia", "Sub-Saharan Africa"]
regions = []
for name in REGIONS:
    s = oos[oos.entity == f"{name} (WB)"].dropna(subset=["boys", "girls"]).sort_values("year").iloc[-1]
    tot = int(s.boys) + int(s.girls)
    regions.append({"name": name, "out_of_school": tot, "female_share": round(float(s.girls / tot), 3), "year": int(s.year)})
regions.sort(key=lambda x: -x["out_of_school"])
world = basic[basic.entity == "World"].sort_values("year")

overview = {
    "headline": {"out_of_school_total": sum(x["out_of_school"] for x in regions), "out_of_school_year": 2019,
                 "countries_analysed": len(countries),
                 "world_no_formal_pct": r(world.no_formal.iloc[-1]), "world_no_formal_year": int(world.year.iloc[-1])},
    "regions": regions,
    "worst_access": [{"code": c["code"], "name": c["name"], "score": c["access_score"]}
                     for c in sorted(countries, key=lambda c: -c["access_score"])[:5]],
    "worst_learning": [{"code": c["code"], "name": c["name"], "score": c["learning_score"]}
                       for c in sorted(countries, key=lambda c: -c["learning_score"])[:5]],
}

method_md = f"""## Data sources

We use only the four datasets provided by the hackathon, via Our World in Data:

- **Share of population with no formal education** (OECD), latest year 2020
- **Learning-Adjusted Years of School** (World Bank), 2010, 2017, 2018 and 2020
- **Gender gap in secondary enrolment** (UNESCO Institute for Statistics), latest year varies by country
- **Out-of-school children** of primary and secondary age (UNESCO Institute for Statistics), latest year up to 2019

Every number in EduCycle shows the year it comes from.

## Access leak

How many children are not getting into school. Combines the share of people with no formal education and the share of secondary-age children not enrolled in secondary school.

## Learning leak

How much school time does not turn into learning, based on Learning-Adjusted Years of School (LAYS).

## Scores are percentiles

Each score runs from 0 to 100, and higher is worse. A score of 96 means the country is **worse than 96% of the {len(countries)} countries we can rank**. It is not a percentage of children.

## Priority Index

The average of the Access and Learning scores.

## Data confidence

High: all four datasets have a value and none is older than 2015. Medium: three datasets. Low: two or fewer.

## Country groups

K-means clustering groups countries with similar Access and Learning scores, so each group can get the kind of help that suits it.

## 2030 forecast

A straight-line trend through out-of-school counts from 2008 onward, with at least three data points. It shows where the current trend leads if nothing changes.

## Kit Planner

Kits are split by each country's Priority Index and number of out-of-school children. Learner-years = kits × lifespan. Single-use kits saved = kits × (lifespan − 1).

## Limitations

- We do not measure spending on textbooks or buildings.
- Retention is not scored: the datasets are snapshots, not records that follow the same children over time.
- Gender is shown as a girls-vs-boys split in secondary enrolment, not as a separate score.
- {len(codes) - len(countries)} countries have no Learning score and are not ranked.
- Missing data is shown as missing, never as zero.
"""

iso = {}
for code in codes:
    p = pycountry.countries.get(alpha_3=code)
    if p:
        iso[code] = p.numeric

(OUT / "overview.json").write_text(json.dumps(overview))
(OUT / "countries.json").write_text(json.dumps(ranked))
(OUT / "country_details.json").write_text(json.dumps(details, separators=(",", ":")))
(OUT / "method.md").write_text(method_md)
(OUT / "method.json").unlink(missing_ok=True)
(OUT / "iso3_to_numeric.json").write_text(json.dumps(iso))
print(f"{len(countries)} rankable of {len(codes)}; headline {overview['headline']}")
print("top 5:", [(c['name'], c['priority']) for c in ranked[:5]])
for c in ("NER", "NGA", "IND"):
    d = details.get(c)
    print(c, d and {k: d[k] for k in ("access_score", "learning_score", "priority", "group", "missing", "forecast_2030")})
