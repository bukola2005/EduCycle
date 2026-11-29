import { useState, memo } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import topo from "world-atlas/countries-110m.json";
import { feature } from "topojson-client";
import { geoCentroid } from "d3-geo";
import isoMap from "../mock/iso3_to_numeric.json";
import { sevColor } from "./ui";

// numeric map id -> ISO3 code
const NUM_TO_ISO3 = Object.fromEntries(Object.entries(isoMap).map(([iso3, num]) => [num, iso3]));
export const DEFAULT_VIEW = { center: [15, 5], zoom: 1 };

// Centre point [lon, lat] of each country, used to fly the map to a country
const FEATURES = feature(topo, topo.objects.countries).features;
export function centroidOf(iso3) {
  const num = isoMap[iso3];
  const f = num && FEATURES.find((x) => x.id === num);
  return f ? geoCentroid(f) : null;
}

/*
  countries   list from /api/countries/
  metric      which score colours the map
  dimmed      optional Set of codes to fade out (group filter)
  selected    code of the selected country (outlined)
  view        optional { center, zoom } to control zoom from outside
  onMove      called with the new { center, zoom } after pan/zoom
  onSelect    called with (code, { x, y }) — x/y relative to the map box
*/
function WorldMap({ countries, metric = "priority", onSelect, height = 460, interactive = true, dimmed, selected, view, onMove, className = "" }) {
  const [tip, setTip] = useState(null);
  const byCode = Object.fromEntries(countries.map((c) => [c.code, c]));
  const v = view || DEFAULT_VIEW;

  return (
    <div className={`map-shell ${className}`} onMouseLeave={() => setTip(null)}>
      <ComposableMap projection="geoEqualEarth" projectionConfig={{ scale: 165 }} width={900} height={height}>
        <ZoomableGroup center={v.center} zoom={v.zoom} minZoom={1} maxZoom={8}
          filterZoomEvent={() => interactive}
          onMoveEnd={({ coordinates, zoom }) => onMove && onMove({ center: coordinates, zoom })}>
          <Geographies geography={topo}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const code = NUM_TO_ISO3[geo.id];
                const c = code && byCode[code];
                const faded = c && dimmed && dimmed.has(c.code);
                const score = c && !faded ? c[metric] : null;
                const isSel = c && selected === c.code;
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={sevColor(score)}
                    fillOpacity={faded ? 0.35 : 1}
                    stroke={isSel ? "var(--blue)" : "var(--map-stroke)"}
                    strokeWidth={isSel ? 1.6 / v.zoom + 0.6 : 0.4}
                    tabIndex={c && interactive && !faded ? 0 : -1}
                    aria-label={c ? `${c.name}: ${score == null ? "not in filter" : `priority ${c.priority}`}` : geo.properties.name}
                    onMouseMove={(e) => {
                      if (!interactive) return;
                      const box = e.currentTarget.ownerSVGElement.parentElement.getBoundingClientRect();
                      setTip({ x: e.clientX - box.left, y: e.clientY - box.top, name: c ? c.name : geo.properties.name, score });
                    }}
                    onClick={(e) => {
                      if (!c || faded || !onSelect) return;
                      const box = e.currentTarget.ownerSVGElement.parentElement.getBoundingClientRect();
                      setTip(null);
                      onSelect(c.code, { x: e.clientX - box.left, y: e.clientY - box.top });
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" || !c || faded || !onSelect) return;
                      const g = e.currentTarget.getBoundingClientRect(), box = e.currentTarget.ownerSVGElement.parentElement.getBoundingClientRect();
                      onSelect(c.code, { x: g.left + g.width / 2 - box.left, y: g.top + g.height / 2 - box.top });
                    }}
                    style={{
                      default: { outline: "none" },
                      hover: { outline: "none", fill: c && !faded ? "var(--blue)" : sevColor(score), cursor: c && !faded ? "pointer" : "default" },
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
