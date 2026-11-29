# EduCycle frontend (React + Vite)

## Run it
```bash
cd frontend
npm install
npm run dev        # opens http://localhost:5173
```

## Data
- **Now:** the app uses mock JSON in `src/mock/`, built from the 4 hackathon CSVs in `data/raw/`
  by `python data/make_mock.py` (needs pandas, numpy, pycountry). They follow the updated frontend/backend brief. The numbers are real; the
  scoring is a placeholder until the backend is ready.
- **When the FastAPI backend is running:** copy `.env.example` to `.env`, set
  `VITE_API_URL=http://127.0.0.1:8000` and restart. All API calls live in `src/api/client.js`.

## Pages
| Route | Page | Inspired by |
|---|---|---|
| `/` | Overview: problem, where it is worst, what to do | UNESCO SCOPE, Giga |
| `/map` | Dark leak map with search and filters | GigaMaps |
| `/country/:code` | Scores, girls vs boys, 2030 outlook, line chart with country compare | WIDE, Our World in Data |
| `/planner` | Reusable kit allocation | EduCycle's own feature |
| `/method` | How scores work, limits, sources | |

## Design tokens (`src/styles.css`)
Blue `#0066FF`, navy `#1A293C`, access leak blue, learning leak orange `#FF8A00`,
girls `#E5487D`, boys navy. Severity: light blue → amber → red. No green.
Fonts: Manrope (headings), Open Sans (body).
