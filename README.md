# EduCycle
**Find where education resources are leaking, and where reusable learning kits help most.**

10Alytics Global Hackathon 2026 · Education track · SDG 12 (Responsible Consumption and Production)

🔗 **Live demo:** https://edu-cycle-iota.vercel.app

---

## The problem

Governments and NGOs spend heavily on textbooks, classrooms and learning materials. That money is wasted when:

- **children never reach school**, or drop out before secondary school, or
- **children sit in class but do not learn.**

Decision-makers rarely see both problems in one place, so they struggle to tell where limited resources would do the most good.

## Our solution

EduCycle splits wasted education into **two leaks**, an idea taken from the World Bank's Learning Poverty measure:

| Leak | What it means |
|---|---|
| 🔵 **Access leak** | Children who are not in school |
| 🟠 **Learning leak** | Children who are in school but not learning |

Every view also compares **girls and boys**.

EduCycle then works in three steps:

1. **Measure:** score every country on both leaks.
2. **Group:** put countries with the same pattern together, so each group gets the right kind of help.
3. **Allocate:** the **Kit Planner** splits a fixed number of reusable learning kits across countries and shows how many learners they reach and how many single-use kits are saved.

## Pages

| Page | What you can do |
|---|---|
| **Overview** | See the problem, where it is worst, and what to do |
| **Map** | World map coloured by leak size; search any country |
| **Country** | Leak scores, girls vs boys, 2030 outlook, suggested focus, comparison chart |
| **Kit Planner** | Enter the number of kits and get an allocation plan |
| **Method** | How every score is calculated, its limits, and the sources |

## Data

We only use the four datasets provided by the hackathon (Our World in Data, from UNESCO, the World Bank and the OECD):

1. Share of population with no formal education
2. Learning-Adjusted Years of School
3. Gender gap in primary, secondary and tertiary enrolment
4. Out-of-school children of primary and secondary age

The raw files are in [`data/raw/`](data/raw). Missing data is shown as missing, never as zero.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React, Vite, Recharts, react-simple-maps |
| Backend | Python, FastAPI, PostgreSQL (in progress) |
| Data analysis | pandas, NumPy, scikit-learn |
| Hosting | Vercel |

No large language model is used. All results come from our own calculations on the data.

## Run it locally

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. More detail is in [`frontend/README.md`](frontend/README.md).

## Repository structure

```
EduCycle/
├── data/
│   ├── raw/            # the 4 hackathon CSV files
│   └── make_mock.py    # builds sample data for the frontend
└── frontend/           # React app
```

## What we do not claim

- We do not measure spending on textbooks or buildings. A "leak" means children are missing out on school or learning, so resources are likely under-used.
- The datasets have no wealth breakdown, so we compare girls and boys only.
- Suggested actions are starting points for decision-makers, not prescriptions.
