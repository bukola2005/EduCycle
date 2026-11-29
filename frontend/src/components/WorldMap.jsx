import { useState, memo } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import topo from "world-atlas/countries-110m.json";
import isoMap from "../mock/iso3_to_numeric.json";
import { sevColor } from "./ui";

// numeric map id -> ISO3 code
const NUM_TO_ISO3 = Object.fromEntries(Object.entries(isoMap).map(([iso3, num]) => [num, iso3]));

function WorldMap({ countries, metric = "priority", onSelect, height = 460, interactive = true }) {
  const [tip, setTip] = useState(null);
  const byCode = Object.fromEntries(countries.map((c) => [c.code, c]));

  return (
    <div className="map-shell" onMouseLeave={() => setTip(null)}>
      <ComposableMap projection="geoEqualEarth" projectionConfig={{ scale: 165 }} width={900} height={height}>
        <ZoomableGroup center={[15, 5]} zoom={1} minZoom={1} maxZoom={6} filterZoomEvent={() => interactive}>
          <Geographies geography={topo}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const code = NUM_TO_ISO3[geo.id];
                const c = code && byCode[code];
                const score = c ? c[metric] : null;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={sevColor(score)}
                    stroke="var(--map-stroke)"
                    strokeWidth={0.4}
                    tabIndex={c && interactive ? 0 : -1}
                    aria-label={c ? `${c.name}: ${score ?? "no data"}` : geo.properties.name}
                    onMouseMove={(e) => {
                      if (!interactive) return;
                      const box = e.currentTarget.ownerSVGElement.parentElement.getBoundingClientRect();
                      setTip({ x: e.clientX - box.left, y: e.clientY - box.top, name: c ? c.name : geo.properties.name, score });
                    }}
                    onClick={() => c && onSelect && onSelect(c.code)}
                    onKeyDown={(e) => e.key === "Enter" && c && onSelect && onSelect(c.code)}
                    style={{
                      default: { outline: "none" },
                      hover: { outline: "none", fill: c ? "var(--blue)" : sevColor(score), cursor: c ? "pointer" : "default" },
                      pressed: { outline: "none" },
                    }}
                  />
                );
              })
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
      {tip && (
        <div className="map-tip" style={{ left: tip.x, top: tip.y }}>
          <b>{tip.name}</b> · {tip.score == null ? "No data" : `worse than ${tip.score}% of countries`}
        </div>
      )}
    </div>
  );
}

export default memo(WorldMap);
