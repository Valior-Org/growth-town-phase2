import { useMemo } from 'react';
import { PERIMETER_WALL, ROADS, ZONES } from '../data/layoutData';
import type { ColorMode, PlotEnriched, Point2D } from '../types';
import { BLOCK_META, STATUS_META, formatLakhs } from '../utils/format';

interface LayoutMap2DProps {
  plots: PlotEnriched[];
  matchedIds: Set<number>;
  selectedPlotId: number | null;
  colorMode: ColorMode;
  onSelectPlot: (id: number) => void;
}

function pointsAttr(poly: Point2D[]): string {
  return poly.map((p) => `${p.x},${p.z}`).join(' ');
}

function centroid(poly: Point2D[]): Point2D {
  let x = 0;
  let z = 0;
  for (const p of poly) {
    x += p.x;
    z += p.z;
  }
  return { x: x / poly.length, z: z / poly.length };
}

/**
 * Instant, zero-WebGL interactive 2D SVG master plan map.
 * Serves both as the fast LCP/fallback before lazy-loading Three.js and as an
 * accessible keyboard-navigable 2D plot picker matching the brochure 1:1.
 */
export function LayoutMap2D({
  plots,
  matchedIds,
  selectedPlotId,
  colorMode,
  onSelectPlot,
}: LayoutMap2DProps) {
  // Include NH-32 Elevated Flyover + service roads + full Padalam Junction Road passing underneath
  const viewBox = '-930 -420 1430 840';

  const plotCentroids = useMemo(() => {
    const map = new Map<number, Point2D>();
    for (const p of plots) map.set(p.id, centroid(p.polygon));
    return map;
  }, [plots]);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-2xl border border-stone-200/90 bg-[#dde7d8]"
      role="region"
      aria-label="Interactive 2D plot layout map for Growth Town Phase 2"
    >
      <svg
        viewBox={viewBox}
        className="h-full w-full select-none"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Background lawn */}
        <rect x="-980" y="-450" width="1520" height="920" fill="#d9e5d1" />

        {/* Ground-level Padalam Junction Road + Flanking Service Roads + Elevated NH-32 Flyover */}
        <g aria-hidden="true">
          {/* West & East at-grade service roads */}
          <rect x="-772" y="-450" width="24" height="920" fill="#3a4048" />
          <rect x="-672" y="-450" width="24" height="920" fill="#3a4048" />

          {/* Continuous Padalam Junction Road passing UNDERNEATH the NH-32 flyover */}
          <rect x="-960" y="311" width="1440" height="28" fill="#2c3138" />
          <line
            x1="-950"
            y1="325"
            x2="468"
            y2="325"
            stroke="#e2e8f0"
            strokeWidth="1.2"
            strokeDasharray="10 10"
          />

          {/* Drop shadow beneath elevated bridge deck spanning Padalam Junction */}
          <rect x="-737" y="268" width="70" height="122" fill="rgba(15,23,42,0.28)" />

          {/* Elevated NH-32 Highway (GST Road) deck + parapet barriers */}
          <rect x="-743" y="-450" width="66" height="920" fill="#272b31" />
          <rect x="-743" y="-450" width="2.8" height="920" fill="#e2ded5" />
          <rect x="-679.8" y="-450" width="2.8" height="920" fill="#e2ded5" />
          <rect x="-712" y="-450" width="4" height="920" fill="#dcd7cd" />
          <line
            x1="-726"
            y1="-430"
            x2="-726"
            y2="450"
            stroke="#e2e8f0"
            strokeWidth="1.2"
            strokeDasharray="10 12"
          />
          <line
            x1="-694"
            y1="-430"
            x2="-694"
            y2="450"
            stroke="#e2e8f0"
            strokeWidth="1.2"
            strokeDasharray="10 12"
          />
          {/* Bridge deck abutment expansion joints (z = 265 & 385) */}
          <line x1="-743" y1="265" x2="-677" y2="265" stroke="#facc15" strokeWidth="2.2" />
          <line x1="-743" y1="385" x2="-677" y2="385" stroke="#facc15" strokeWidth="2.2" />

          {/* Flyover & ramp labels */}
          <text
            x="-694"
            y="-145"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#e2e8f0"
            transform="rotate(-90 -694 -145)"
          >
            NH-32 · GST ROAD
          </text>
          <text
            x="-694"
            y="325"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="800"
            fill="#fde68a"
            transform="rotate(-90 -694 325)"
          >
            FLYOVER BRIDGE
          </text>
          <text
            x="40"
            y="356"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#334155"
          >
            PADALAM JUNCTION ROAD
          </text>
          <text
            x="-860"
            y="356"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#475569"
          >
            TO VEDANTHANGAL
          </text>
        </g>

        {/* Internal layout base pad */}
        <polygon points={pointsAttr(PERIMETER_WALL)} fill="#ece9e0" stroke="#7c7d78" strokeWidth="2.5" />

        {/* Roads */}
        {ROADS.map((r) => (
          <g key={r.id}>
            {r.id !== 'rd-40-west-label' && (
              <polygon points={pointsAttr(r.polygon)} fill="#2c3138" />
            )}
            {r.centerLine && (
              <line
                x1={r.centerLine[0].x}
                y1={r.centerLine[0].z}
                x2={r.centerLine[1].x}
                y2={r.centerLine[1].z}
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeDasharray="7 8"
              />
            )}
          </g>
        ))}

        {/* Special Zones */}
        {ZONES.map((z) => {
          const fill =
            z.kind === 'park'
              ? '#5b9249'
              : z.kind === 'buffer'
              ? '#6aa84f'
              : z.kind === 'owners'
              ? '#d6c79c'
              : '#1e1d36';
          const c = centroid(z.polygon);
          const lx = z.id === 'park-1' ? 142 : z.id === 'park-2' ? -157 : c.x;
          const lz = z.id === 'park-1' ? -148 : z.id === 'park-2' ? -314 : z.id === 'tangedco' ? 227 : c.z;
          return (
            <g key={z.id}>
              <polygon points={pointsAttr(z.polygon)} fill={fill} stroke="#ffffff" strokeWidth="0.6" />
              {z.label && (
                <text
                  x={lx}
                  y={lz + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill={z.kind === 'owners' ? '#3b331d' : '#ffffff'}
                >
                  {z.label}
                </text>
              )}
            </g>
          );
        })}

        {/* All 176 Interactive Plots */}
        {plots.map((p) => {
          const isMatch = matchedIds.has(p.id);
          const isSel = p.id === selectedPlotId;
          const c = plotCentroids.get(p.id)!;
          const fill =
            colorMode === 'block' || p.status === 'available'
              ? BLOCK_META[p.block].swatch
              : p.status === 'booked'
              ? '#f4c430'
              : '#94a3b8';

          return (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={`Plot ${p.id}, ${BLOCK_META[p.block].label}, ${STATUS_META[p.status].label}, ${p.areaSqFt} square feet, ${p.facing} facing, ${formatLakhs(p.totalPrice)}`}
              onClick={() => onSelectPlot(p.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPlot(p.id);
                }
              }}
              className="cursor-pointer outline-none"
              opacity={isSel ? 1 : isMatch ? (colorMode === 'status' && p.status === 'sold' ? 0.72 : 1) : 0.25}
            >
              <polygon
                points={pointsAttr(p.polygon)}
                fill={fill}
                stroke={isSel ? '#f59e0b' : '#ffffff'}
                strokeWidth={isSel ? 3 : 0.9}
              />
              <text
                x={c.x}
                y={c.z + 2.6}
                textAnchor="middle"
                fontSize={p.id >= 100 ? '6.6' : '7.4'}
                fontWeight="800"
                fill="#0f172a"
                pointerEvents="none"
              >
                {p.id}
              </text>
            </g>
          );
        })}

        {/* Main road labels */}
        <text x="105" y="54" textAnchor="middle" fontSize="10" fontWeight="800" fill="#f8fafc" pointerEvents="none">
          40 FEET WIDE ROAD
        </text>
        <text
          x="-49.5"
          y="-30"
          textAnchor="middle"
          fontSize="9"
          fontWeight="800"
          fill="#f8fafc"
          transform="rotate(-90 -49.5 -30)"
          pointerEvents="none"
        >
          33 FEET WIDE ROAD
        </text>
      </svg>
    </div>
  );
}
