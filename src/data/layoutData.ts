import type {
  PlotBlock,
  PlotDefinition,
  PlotFacing,
  PlotStatus,
  Point2D,
  RoadSegment,
  ZoneArea,
} from '../types';

/**
 * Growth Town – Phase 2 (Near Padalam Junction)
 * Coordinate system in FEET (1 Three.js unit = 1 ft):
 *   X = East (+), West (-)
 *   Z = South (+), North (-)
 */

function rect(x1: number, z1: number, x2: number, z2: number): Point2D[] {
  return [
    { x: x1, z: z1 },
    { x: x2, z: z1 },
    { x: x2, z: z2 },
    { x: x1, z: z2 },
  ];
}

function polygonAreaSqFt(poly: Point2D[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return Math.round(Math.abs(sum) * 0.5);
}

/** Format quick W × D label from polygon bounds */
function autoDimensions(poly: Point2D[]): string {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const w = Math.round(maxX - minX);
  const d = Math.round(maxZ - minZ);
  return `${w}' × ${d}'`;
}

/** Exact brochure status derived from handwritten marks on Growth Town Phase 2 sheet:
 *  both circled plots (thin & thick) and underlined plots are AVAILABLE; unmarked plots are SOLD. */
const AVAILABLE_IDS = new Set<number>([
  // Circled plots
  2, 3, 4, 5, 6,
  9, 10, 11, 14,
  20, 21, 25, 36,
  38, 42, 43, 44, 46, 47, 48,
  49, 52, 57, 61, 62,
  95,
  108, 109, 110,
  119, 120, 122,
  123, 125,
  139, 146, 147, 148, 154,
  159, 167,
  // Underlined plots
  29, 34, 40,
  54, 60, 65, 67, 69, 70,
  78, 80, 86, 87, 92, 93,
  102, 103,
  129, 132, 133,
  150, 151, 156, 157,
  160, 161, 166, 170, 173,
]);

function brochureStatus(id: number): PlotStatus {
  return AVAILABLE_IDS.has(id) ? 'available' : 'sold';
}

/** North outer boundary height Z (negative = north) as a function of X */
function northSlopeZ(x: number): number {
  if (x <= -238) return -372;
  if (x <= -33) {
    // linear from (-238, -372) to (-33, -304)
    const t = (x - -238) / (-33 - -238);
    return -372 + t * (-304 - -372);
  }
  // from (-33, -304) to (68, -268)
  const t = (x - -33) / (68 - -33);
  return -304 + t * (-268 - -304);
}

/** South outer boundary of South-West block (x from -290 to -66) */
function swSouthZ(x: number): number {
  const t = (x - -290) / (-66 - -290);
  return 268 + t * (246 - 268);
}

/** East slanted boundary X as a function of Z for the main middle & south-east islands */
function eastMainEdgeX(z: number): number {
  if (z <= -180) {
    const t = (z - -268) / (-180 - -268);
    return 68 + t * (162 - 68);
  }
  if (z <= -76) {
    const t = (z - -180) / (-76 - -180);
    return 162 + t * (224 - 162);
  }
  if (z <= 30) {
    const t = (z - -76) / (30 - -76);
    return 224 + t * (258 - 224);
  }
  if (z <= 70) {
    const t = (z - 30) / (70 - 30);
    return 258 + t * (272 - 258);
  }
  if (z <= 155) {
    const t = (z - 70) / (155 - 70);
    return 272 + t * (302 - 272);
  }
  const t = (z - 155) / (198 - 155);
  return 302 + t * (314 - 302);
}

/** Exact official block & area (sq.ft) per plot from Growth Town Phase 2 PDF sheet (Total = 157,519 sq.ft) */
const EXACT_PLOT_DATA: Record<number, [PlotBlock, number]> = {
  1: ['PREMIUM', 781.5], 2: ['A-BLOCK', 747], 3: ['A-BLOCK', 701], 4: ['A-BLOCK', 653],
  5: ['A-BLOCK', 605], 6: ['A-BLOCK', 557.5], 7: ['A-BLOCK', 522], 8: ['B-BLOCK', 756],
  9: ['B-BLOCK', 600], 10: ['B-BLOCK', 600], 11: ['B-BLOCK', 600], 12: ['B-BLOCK', 600],
  13: ['B-BLOCK', 600], 14: ['B-BLOCK', 600], 15: ['PREMIUM', 888.5], 16: ['PREMIUM', 888.5],
  17: ['A-BLOCK', 600], 18: ['A-BLOCK', 600], 19: ['A-BLOCK', 600], 20: ['A-BLOCK', 600],
  21: ['A-BLOCK', 600], 22: ['A-BLOCK', 600], 23: ['A-BLOCK', 334], 24: ['B-BLOCK', 321],
  25: ['B-BLOCK', 600], 26: ['B-BLOCK', 600], 27: ['B-BLOCK', 600], 28: ['B-BLOCK', 600],
  29: ['B-BLOCK', 600], 30: ['B-BLOCK', 600], 31: ['PREMIUM', 888.5], 32: ['PREMIUM', 1189],
  33: ['A-BLOCK', 1041], 34: ['A-BLOCK', 1041], 35: ['A-BLOCK', 1041], 36: ['A-BLOCK', 1041],
  37: ['A-BLOCK', 895], 38: ['PREMIUM', 1811.5], 39: ['A-BLOCK', 945], 40: ['A-BLOCK', 945],
  41: ['PREMIUM', 1670], 42: ['A-BLOCK', 1584.5], 43: ['B-BLOCK', 911], 44: ['B-BLOCK', 991],
  45: ['PREMIUM', 1192], 46: ['A-BLOCK', 746.5], 47: ['A-BLOCK', 678], 48: ['A-BLOCK', 606],
  49: ['B-BLOCK', 1225.5], 50: ['B-BLOCK', 800], 51: ['B-BLOCK', 800], 52: ['B-BLOCK', 1041],
  53: ['B-BLOCK', 1041], 54: ['B-BLOCK', 1041], 55: ['B-BLOCK', 1041], 56: ['B-BLOCK', 1041],
  57: ['B-BLOCK', 1041], 58: ['B-BLOCK', 1041], 59: ['B-BLOCK', 1041], 60: ['B-BLOCK', 1041],
  61: ['PREMIUM', 1660], 62: ['PREMIUM', 1868.5], 63: ['A-BLOCK', 1171], 64: ['A-BLOCK', 1171],
  65: ['A-BLOCK', 1171], 66: ['A-BLOCK', 1171], 67: ['A-BLOCK', 1171], 68: ['A-BLOCK', 1171],
  69: ['A-BLOCK', 1171], 70: ['A-BLOCK', 1171], 71: ['A-BLOCK', 1171], 72: ['A-BLOCK', 1171],
  73: ['A-BLOCK', 1490], 74: ['PREMIUM', 1628], 75: ['A-BLOCK', 910.5], 76: ['A-BLOCK', 910.5],
  77: ['A-BLOCK', 910.5], 78: ['A-BLOCK', 910.5], 79: ['A-BLOCK', 910.5], 80: ['A-BLOCK', 910.5],
  81: ['A-BLOCK', 910.5], 82: ['A-BLOCK', 910.5], 83: ['PREMIUM', 1323], 84: ['PREMIUM', 1432.5],
  85: ['A-BLOCK', 750], 86: ['A-BLOCK', 600], 87: ['A-BLOCK', 600], 88: ['A-BLOCK', 600],
  89: ['A-BLOCK', 600], 90: ['A-BLOCK', 600], 91: ['A-BLOCK', 600], 92: ['A-BLOCK', 600],
  93: ['A-BLOCK', 600], 94: ['A-BLOCK', 600], 95: ['PREMIUM', 1183.5], 96: ['B-BLOCK', 806],
  97: ['B-BLOCK', 806], 98: ['B-BLOCK', 806], 99: ['B-BLOCK', 806], 100: ['B-BLOCK', 806],
  101: ['B-BLOCK', 806], 102: ['B-BLOCK', 806], 103: ['B-BLOCK', 806], 104: ['PREMIUM', 1500.5],
  105: ['PREMIUM', 1500.5], 106: ['B-BLOCK', 1082], 107: ['B-BLOCK', 806], 108: ['B-BLOCK', 806],
  109: ['B-BLOCK', 806], 110: ['B-BLOCK', 806], 111: ['B-BLOCK', 806], 112: ['C-BLOCK', 507],
  113: ['A-BLOCK', 548], 114: ['PREMIUM', 616], 115: ['B-BLOCK', 1170], 116: ['PREMIUM', 1189],
  117: ['A-BLOCK', 1041], 118: ['A-BLOCK', 989], 119: ['A-BLOCK', 1070.5], 120: ['A-BLOCK', 1169],
  121: ['A-BLOCK', 1120], 122: ['PREMIUM', 1219.5], 123: ['A-BLOCK', 970], 124: ['A-BLOCK', 857.5],
  125: ['A-BLOCK', 857.5], 126: ['A-BLOCK', 857.5], 127: ['A-BLOCK', 857.5], 128: ['A-BLOCK', 857.5],
  129: ['A-BLOCK', 857.5], 130: ['PREMIUM', 1404.5], 131: ['PREMIUM', 1404.5], 132: ['B-BLOCK', 857.5],
  133: ['B-BLOCK', 857.5], 134: ['B-BLOCK', 857.5], 135: ['B-BLOCK', 857.5], 136: ['B-BLOCK', 857.5],
  137: ['B-BLOCK', 857.5], 138: ['B-BLOCK', 894], 139: ['A-BLOCK', 979], 140: ['A-BLOCK', 806],
  141: ['A-BLOCK', 806], 142: ['A-BLOCK', 806], 143: ['A-BLOCK', 806], 144: ['A-BLOCK', 806],
  145: ['A-BLOCK', 806], 146: ['A-BLOCK', 806], 147: ['A-BLOCK', 806], 148: ['PREMIUM', 1519],
  149: ['PREMIUM', 1519], 150: ['B-BLOCK', 806], 151: ['B-BLOCK', 806], 152: ['B-BLOCK', 806],
  153: ['B-BLOCK', 806], 154: ['B-BLOCK', 806], 155: ['B-BLOCK', 806], 156: ['B-BLOCK', 806],
  157: ['B-BLOCK', 806], 158: ['B-BLOCK', 866.5], 159: ['A-BLOCK', 706], 160: ['A-BLOCK', 600],
  161: ['A-BLOCK', 600], 162: ['A-BLOCK', 600], 163: ['A-BLOCK', 600], 164: ['A-BLOCK', 600],
  165: ['A-BLOCK', 600], 166: ['A-BLOCK', 600], 167: ['A-BLOCK', 600], 168: ['PREMIUM', 940],
  169: ['PREMIUM', 1098], 170: ['A-BLOCK', 910.5], 171: ['A-BLOCK', 910.5], 172: ['A-BLOCK', 910.5],
  173: ['A-BLOCK', 910.5], 174: ['A-BLOCK', 910.5], 175: ['A-BLOCK', 910.5], 176: ['A-BLOCK', 873.5],
};

function makePlot(
  id: number,
  block: PlotBlock,
  facing: PlotFacing,
  roadWidthFt: number,
  polygon: Point2D[],
  opts?: {
    isCorner?: boolean;
    secondaryRoadWidthFt?: number;
    dimensions?: string;
    highlight?: string;
  }
): PlotDefinition {
  const isCorner = opts?.isCorner ?? false;
  const secondaryRoadWidthFt = opts?.secondaryRoadWidthFt;
  const isMainRoad =
    roadWidthFt >= 33 || (secondaryRoadWidthFt !== undefined && secondaryRoadWidthFt >= 33);
  const exact = EXACT_PLOT_DATA[id];
  return {
    id,
    block: exact ? exact[0] : block,
    defaultStatus: brochureStatus(id),
    facing,
    roadWidthFt,
    secondaryRoadWidthFt,
    isCorner,
    isMainRoad,
    polygon,
    dimensions: opts?.dimensions ?? autoDimensions(polygon),
    areaSqFt: exact ? exact[1] : polygonAreaSqFt(polygon),
    highlight: opts?.highlight,
  };
}

function buildPlots(): PlotDefinition[] {
  const plots: PlotDefinition[] = [];

  // =========================================================
  // 1. SOUTH-WEST BLOCK (Plots 1 - 37)
  // =========================================================

  // SW-1 (far west, tapered outer edge, East-facing onto 24ft Rd SW-1)
  // Outer west edge runs from (-286, 70) to (-276, 266) — narrows slightly like brochure
  const sw1WestX = (z: number) => -286 + ((z - 70) / 196) * 14;
  const sw1ZBreaks = [70, 100, 128, 156, 183, 210, 238, 266];
  const sw1Ids = [1, 2, 3, 4, 5, 6, 7];
  sw1Ids.forEach((id, idx) => {
    const z1 = sw1ZBreaks[idx];
    const z2 = sw1ZBreaks[idx + 1];
    const isLast = idx === sw1Ids.length - 1;
    const z2Right = isLast ? swSouthZ(-254) : z2;
    const z2Left = isLast ? swSouthZ(sw1WestX(z2)) : z2;
    plots.push(
      makePlot(
        id,
        idx === 0 ? 'PREMIUM' : 'A-BLOCK',
        'East',
        24,
        [
          { x: sw1WestX(z1), z: z1 },
          { x: -254, z: z1 },
          { x: -254, z: z2Right },
          { x: sw1WestX(z2Left), z: z2Left },
        ],
        {
          isCorner: idx === 0,
          secondaryRoadWidthFt: idx === 0 ? 40 : undefined,
          highlight: idx === 0 ? '40ft × 24ft Corner · Main Entrance Avenue' : undefined,
        }
      )
    );
  });

  // SW-2 West half (15 down to 8, West-facing onto 24ft Rd SW-1)
  const sw2ZBreaks = [70, 100, 122, 144, 166, 188, 210, 232];
  const sw2WIds = [15, 14, 13, 12, 11, 10, 9, 8];
  sw2WIds.forEach((id, idx) => {
    const z1 = sw2ZBreaks[idx];
    const isLast = idx === sw2WIds.length - 1;
    const poly = isLast
      ? [
          { x: -230, z: z1 },
          { x: -195, z: z1 },
          { x: -195, z: swSouthZ(-195) },
          { x: -230, z: swSouthZ(-230) },
        ]
      : rect(-230, z1, -195, sw2ZBreaks[idx + 1]);
    plots.push(
      makePlot(id, idx === 0 ? 'PREMIUM' : 'B-BLOCK', 'West', 24, poly, {
        isCorner: idx === 0,
        secondaryRoadWidthFt: idx === 0 ? 40 : undefined,
        highlight: idx === 0 ? '40ft Main Road Corner' : undefined,
      })
    );
  });

  // SW-2 East half (16 down to 23, East-facing onto 24ft Rd SW-2)
  const sw2EIds = [16, 17, 18, 19, 20, 21, 22, 23];
  sw2EIds.forEach((id, idx) => {
    const z1 = sw2ZBreaks[idx];
    const isLast = idx === sw2EIds.length - 1;
    const poly = isLast
      ? [
          { x: -195, z: z1 },
          { x: -160, z: z1 },
          { x: -160, z: swSouthZ(-160) },
          { x: -195, z: swSouthZ(-195) },
        ]
      : rect(-195, z1, -160, sw2ZBreaks[idx + 1]);
    plots.push(
      makePlot(id, idx === 0 ? 'PREMIUM' : 'A-BLOCK', 'East', 24, poly, {
        isCorner: idx === 0,
        secondaryRoadWidthFt: idx === 0 ? 40 : undefined,
        highlight: idx === 0 ? '40ft Main Road Corner' : undefined,
      })
    );
  });

  // SW-3 West half (31 down to 24, West-facing onto 24ft Rd SW-2)
  const sw3WZBreaks = [70, 100, 121, 142, 163, 184, 205, 226];
  const sw3WIds = [31, 30, 29, 28, 27, 26, 25, 24];
  sw3WIds.forEach((id, idx) => {
    const z1 = sw3WZBreaks[idx];
    const isLast = idx === sw3WIds.length - 1;
    const poly = isLast
      ? [
          { x: -136, z: z1 },
          { x: -106, z: z1 },
          { x: -106, z: swSouthZ(-106) },
          { x: -136, z: swSouthZ(-136) },
        ]
      : rect(-136, z1, -106, sw3WZBreaks[idx + 1]);
    plots.push(
      makePlot(id, idx === 0 ? 'PREMIUM' : 'B-BLOCK', 'West', 24, poly, {
        isCorner: idx === 0,
        secondaryRoadWidthFt: idx === 0 ? 40 : undefined,
        highlight: idx === 0 ? '40ft Main Road Corner' : undefined,
      })
    );
  });

  // SW-3 East half (32 down to 37, East-facing onto 33ft MAIN ROAD!)
  const sw3EZBreaks = [70, 102, 130, 158, 186, 214];
  const sw3EIds = [32, 33, 34, 35, 36, 37];
  sw3EIds.forEach((id, idx) => {
    const z1 = sw3EZBreaks[idx];
    const isLast = idx === sw3EIds.length - 1;
    const poly = isLast
      ? [
          { x: -106, z: z1 },
          { x: -66, z: z1 },
          { x: -66, z: swSouthZ(-66) },
          { x: -106, z: swSouthZ(-106) },
        ]
      : rect(-106, z1, -66, sw3EZBreaks[idx + 1]);
    plots.push(
      makePlot(id, idx === 0 ? 'PREMIUM' : 'A-BLOCK', 'East', 33, poly, {
        isCorner: idx === 0,
        secondaryRoadWidthFt: idx === 0 ? 40 : undefined,
        highlight:
          idx === 0
            ? 'Prime 40ft × 33ft Junction Corner'
            : '33ft Main Spine Road Facing',
      })
    );
  });

  // =========================================================
  // 2. SOUTH-EAST BOTTOM STRIP (Plots 38 - 48)
  // =========================================================
  plots.push(
    makePlot(38, 'PREMIUM', 'North', 24, [
      { x: -33, z: 179 },
      { x: 5, z: 179 },
      { x: 5, z: 217 },
      { x: -33, z: 221 },
    ], {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  plots.push(makePlot(39, 'A-BLOCK', 'North', 24, rect(5, 179, 29, 215)));
  plots.push(makePlot(40, 'A-BLOCK', 'North', 24, rect(29, 179, 53, 213)));
  plots.push(
    makePlot(41, 'PREMIUM', 'North', 24, rect(53, 179, 99, 211), {
      isCorner: true,
      secondaryRoadWidthFt: 24,
      highlight: 'Dual 24ft Road Corner',
    })
  );
  plots.push(
    makePlot(42, 'A-BLOCK', 'East', 24, [
      { x: 53, z: 211 },
      { x: 99, z: 211 },
      { x: 99, z: 256 },
      { x: 53, z: 242 },
    ])
  );
  plots.push(
    makePlot(45, 'PREMIUM', 'North', 24, rect(123, 179, 159, 211), {
      isCorner: true,
      secondaryRoadWidthFt: 24,
      highlight: 'Dual 24ft Road Corner',
    })
  );
  plots.push(makePlot(44, 'B-BLOCK', 'West', 24, rect(123, 211, 159, 236)));
  plots.push(
    makePlot(43, 'B-BLOCK', 'West', 24, [
      { x: 123, z: 236 },
      { x: 159, z: 236 },
      { x: 153, z: 271 },
      { x: 123, z: 263 },
    ])
  );
  plots.push(
    makePlot(46, 'A-BLOCK', 'North', 24, [
      { x: 159, z: 179 },
      { x: 185, z: 179 },
      { x: 185, z: 206 },
      { x: 159, z: 209 },
    ])
  );
  plots.push(
    makePlot(47, 'A-BLOCK', 'North', 24, [
      { x: 185, z: 179 },
      { x: 211, z: 179 },
      { x: 211, z: 203 },
      { x: 185, z: 206 },
    ])
  );
  plots.push(
    makePlot(48, 'A-BLOCK', 'North', 24, [
      { x: 211, z: 179 },
      { x: 237, z: 179 },
      { x: 237, z: 200 },
      { x: 211, z: 203 },
    ])
  );

  // =========================================================
  // 3. SOUTH-EAST MAIN ISLAND (Plots 49 - 73)
  // =========================================================
  // Bottom row: 61 (Premium corner), 60..50 (B-Block), 49 (B-Block East slanted next to buffer)
  plots.push(
    makePlot(61, 'PREMIUM', 'South', 24, rect(-33, 114, 3, 155), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Main Corner',
    })
  );
  for (let i = 0; i < 11; i++) {
    const id = 60 - i;
    const x1 = 3 + i * 20;
    plots.push(makePlot(id, 'B-BLOCK', 'South', 24, rect(x1, 114, x1 + 20, 155)));
  }
  plots.push(
    makePlot(49, 'B-BLOCK', 'South', 24, [
      { x: 223, z: 114 },
      { x: eastMainEdgeX(114) - 9, z: 114 },
      { x: eastMainEdgeX(155) - 9, z: 155 },
      { x: 223, z: 155 },
    ], { highlight: 'Adjacent to Green Buffer Strip' })
  );

  // Top row: 62 (Premium corner), 63..72 (A-Block), 73 (A-Block East slanted next to buffer)
  plots.push(
    makePlot(62, 'PREMIUM', 'North', 40, rect(-33, 70, 3, 114), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: 'Flagship 40ft × 33ft Corner',
    })
  );
  for (let i = 0; i < 10; i++) {
    const id = 63 + i;
    const x1 = 3 + i * 22;
    plots.push(
      makePlot(id, 'A-BLOCK', 'North', 40, rect(x1, 70, x1 + 22, 114), {
        highlight: '40ft Main Road Facing',
      })
    );
  }
  plots.push(
    makePlot(73, 'A-BLOCK', 'North', 40, [
      { x: 223, z: 70 },
      { x: eastMainEdgeX(70) - 9, z: 70 },
      { x: eastMainEdgeX(114) - 9, z: 114 },
      { x: 223, z: 114 },
    ], { highlight: '40ft Main Road · Green Buffer Side' })
  );

  // =========================================================
  // 4. SOUTH-EAST MIDDLE ISLAND (Plots 74 - 95)
  // =========================================================
  // Bottom row (40ft road): 83 (P), 82..75 (A-Block), 74 (P)
  plots.push(
    makePlot(83, 'PREMIUM', 'South', 40, rect(-33, -12, 2, 30), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: 'Flagship 40ft × 33ft Corner',
    })
  );
  for (let i = 0; i < 8; i++) {
    const id = 82 - i;
    const x1 = 2 + i * 22.5;
    plots.push(
      makePlot(id, 'A-BLOCK', 'South', 40, rect(x1, -12, x1 + 22.5, 30), {
        highlight: '40ft Main Road Facing',
      })
    );
  }
  plots.push(
    makePlot(74, 'PREMIUM', 'South', 40, [
      { x: 182, z: -12 },
      { x: eastMainEdgeX(-12) - 4, z: -12 },
      { x: eastMainEdgeX(30) - 4, z: 30 },
      { x: 182, z: 30 },
    ], {
      isCorner: true,
      highlight: 'Large 40ft Road Premium Plot',
    })
  );

  // Top row (24ft East-mid road): 84 (P), 85..94 (A-Block), 95 (P)
  plots.push(
    makePlot(84, 'PREMIUM', 'North', 24, rect(-33, -52, 2, -12), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  for (let i = 0; i < 10; i++) {
    const id = 85 + i;
    const x1 = 2 + i * 18;
    plots.push(makePlot(id, 'A-BLOCK', 'North', 24, rect(x1, -52, x1 + 18, -12)));
  }
  plots.push(
    makePlot(95, 'PREMIUM', 'North', 24, [
      { x: 182, z: -52 },
      { x: eastMainEdgeX(-52) - 4, z: -52 },
      { x: eastMainEdgeX(-12) - 4, z: -12 },
      { x: 182, z: -12 },
    ], {
      isCorner: true,
      highlight: 'Corner Park-Approach Plot',
    })
  );

  // =========================================================
  // 5. NORTH-EAST ISLAND (Plots 96 - 111)
  // =========================================================
  // Bottom row: 104 (P), 103..96 (B-Block)
  plots.push(
    makePlot(104, 'PREMIUM', 'South', 24, rect(-33, -116, 2, -76), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  for (let i = 0; i < 8; i++) {
    const id = 103 - i;
    const x1 = 2 + i * 20;
    plots.push(
      makePlot(id, 'B-BLOCK', 'South', 24, rect(x1, -116, x1 + 20, -76), {
        highlight: id <= 97 ? 'Adjacent to Park-1' : undefined,
      })
    );
  }

  // Top row: 105 (P), 106..111 (A-Block)
  plots.push(
    makePlot(105, 'PREMIUM', 'North', 24, rect(-33, -148, 2, -116), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner · Near Park-1',
    })
  );
  for (let i = 0; i < 6; i++) {
    const id = 106 + i;
    const x1 = 2 + i * 20;
    plots.push(
      makePlot(id, 'A-BLOCK', 'North', 24, rect(x1, -148, x1 + 20, -116), {
        highlight: id === 111 ? 'Park-1 Corner Plot' : undefined,
      })
    );
  }

  // =========================================================
  // 6. ABOVE OWNER'S USE (Plots 112 - 113)
  // =========================================================
  plots.push(
    makePlot(113, 'B-BLOCK', 'West', 33, [
      { x: -33, z: northSlopeZ(-33) + 6 },
      { x: 6, z: northSlopeZ(6) + 6 },
      { x: 6, z: -252 },
      { x: -33, z: -252 },
    ], {
      highlight: '33ft Main Road Facing · Near Park-1',
    })
  );
  plots.push(
    makePlot(112, 'C-BLOCK', 'East', 24, [
      { x: 6, z: northSlopeZ(6) + 6 },
      { x: 40, z: northSlopeZ(40) + 6 },
      { x: 40, z: -252 },
      { x: 6, z: -252 },
    ], {
      highlight: 'Exclusive C-Block · Opposite Park-1',
    })
  );

  // =========================================================
  // 7. NORTH-WEST TOP STRIP AROUND PARK-2 (Plots 114 - 122)
  // =========================================================
  plots.push(
    makePlot(114, 'PREMIUM', 'South', 24, [
      { x: -96, z: northSlopeZ(-96) + 6 },
      { x: -66, z: northSlopeZ(-66) + 6 },
      { x: -66, z: -274 },
      { x: -96, z: -274 },
    ], {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft North Corner',
    })
  );
  plots.push(
    makePlot(115, 'A-BLOCK', 'South', 24, [
      { x: -124, z: northSlopeZ(-124) + 6 },
      { x: -96, z: northSlopeZ(-96) + 6 },
      { x: -96, z: -274 },
      { x: -124, z: -274 },
    ], {
      highlight: 'Adjacent to Park-2',
    })
  );

  // West of Park-2: 116 (P bottom), 117 (A mid), 118 (A top sloped)
  plots.push(
    makePlot(116, 'PREMIUM', 'South', 24, rect(-226, -304, -190, -274), {
      isCorner: true,
      secondaryRoadWidthFt: 24,
      highlight: 'Adjacent to Park-2 · Corner',
    })
  );
  plots.push(
    makePlot(117, 'A-BLOCK', 'West', 24, rect(-226, -332, -190, -304), {
      highlight: 'Adjacent to Park-2',
    })
  );
  plots.push(
    makePlot(118, 'A-BLOCK', 'West', 24, [
      { x: -226, z: northSlopeZ(-226) + 6 },
      { x: -190, z: northSlopeZ(-190) + 6 },
      { x: -190, z: -332 },
      { x: -226, z: -332 },
    ], { highlight: 'Park-2 Edge Plot' })
  );

  // Far NW column (west of 24ft stub road): 119 (P bottom), 120, 121, 122 (A-Block)
  plots.push(
    makePlot(119, 'PREMIUM', 'South', 24, rect(-290, -298, -250, -274), {
      isCorner: true,
      secondaryRoadWidthFt: 24,
      highlight: 'Dual 24ft Road Corner',
    })
  );
  plots.push(makePlot(120, 'A-BLOCK', 'East', 24, rect(-290, -322, -250, -298)));
  plots.push(makePlot(121, 'A-BLOCK', 'East', 24, rect(-290, -346, -250, -322)));
  plots.push(makePlot(122, 'A-BLOCK', 'East', 24, rect(-290, -372, -250, -346)));

  // =========================================================
  // 8. NORTH-WEST ROW ISLAND 1 (Plots 123 - 138)
  // =========================================================
  const nw1W = 186 / 7;
  for (let i = 0; i < 7; i++) {
    const id = 123 + i;
    const x1 = -290 + i * nw1W;
    plots.push(
      makePlot(id, 'A-BLOCK', 'North', 24, rect(x1, -250, x1 + nw1W, -212))
    );
  }
  plots.push(
    makePlot(130, 'PREMIUM', 'North', 24, rect(-104, -250, -66, -212), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  plots.push(
    makePlot(131, 'PREMIUM', 'South', 24, rect(-104, -212, -66, -174), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  for (let i = 0; i < 7; i++) {
    const id = 132 + i;
    const x2 = -104 - i * nw1W;
    plots.push(
      makePlot(id, 'B-BLOCK', 'South', 24, rect(x2 - nw1W, -212, x2, -174))
    );
  }

  // =========================================================
  // 9. NORTH-WEST ROW ISLAND 2 (Plots 139 - 158)
  // =========================================================
  const nw2W = 186 / 9;
  for (let i = 0; i < 9; i++) {
    const id = 139 + i;
    const x1 = -290 + i * nw2W;
    plots.push(
      makePlot(id, 'A-BLOCK', 'North', 24, rect(x1, -150, x1 + nw2W, -110))
    );
  }
  plots.push(
    makePlot(148, 'PREMIUM', 'North', 24, rect(-104, -150, -66, -110), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  plots.push(
    makePlot(149, 'PREMIUM', 'South', 24, rect(-104, -110, -66, -70), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  for (let i = 0; i < 9; i++) {
    const id = 150 + i;
    const x2 = -104 - i * nw2W;
    plots.push(
      makePlot(id, 'B-BLOCK', 'South', 24, rect(x2 - nw2W, -110, x2, -70))
    );
  }

  // =========================================================
  // 10. NORTH-WEST ROW ISLAND 3 (Plots 159 - 176)
  // =========================================================
  for (let i = 0; i < 9; i++) {
    const id = 159 + i;
    const x1 = -290 + i * nw2W;
    plots.push(
      makePlot(id, 'A-BLOCK', 'North', 24, rect(x1, -46, x1 + nw2W, -10))
    );
  }
  plots.push(
    makePlot(168, 'PREMIUM', 'North', 24, rect(-104, -46, -66, -10), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: '33ft × 24ft Corner Plot',
    })
  );
  plots.push(
    makePlot(169, 'PREMIUM', 'South', 40, rect(-104, -10, -66, 30), {
      isCorner: true,
      secondaryRoadWidthFt: 33,
      highlight: 'Flagship 40ft × 33ft Corner',
    })
  );
  for (let i = 0; i < 7; i++) {
    const id = 170 + i;
    const x2 = -104 - i * nw1W;
    plots.push(
      makePlot(id, 'A-BLOCK', 'South', 40, rect(x2 - nw1W, -10, x2, 30), {
        highlight: '40ft Main Road Facing',
      })
    );
  }

  plots.sort((a, b) => a.id - b.id);
  return plots;
}

export const PLOTS: PlotDefinition[] = buildPlots();

export const ROADS: RoadSegment[] = [
  // Main 40ft horizontal road (with west entrance approach extension)
  {
    id: 'rd-40-main',
    label: '40 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 40,
    polygon: [
      { x: -378, z: 30 },
      { x: 258, z: 30 },
      { x: 272, z: 70 },
      { x: -378, z: 70 },
    ],
    centerLine: [
      { x: -368, z: 50 },
      { x: 252, z: 50 },
    ],
    dashLabelPos: { x: 105, z: 50 },
  },
  // Secondary label spot on West 40ft road
  {
    id: 'rd-40-west-label',
    label: '40 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 40,
    polygon: rect(-378, 30, -340, 70),
    dashLabelPos: { x: -190, z: 50 },
  },
  // West entrance connector road descending from 40ft road straight down to Padalam Junction Road (z = 325)
  {
    id: 'rd-40-stub',
    widthFt: 24,
    polygon: rect(-336, 70, -312, 339),
    centerLine: [
      { x: -324, z: 72 },
      { x: -324, z: 325 },
    ],
  },
  // Main 33ft vertical spine road
  {
    id: 'rd-33-spine',
    label: '33 FEET WIDE ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 33,
    polygon: [
      { x: -66, z: northSlopeZ(-66) + 2 },
      { x: -33, z: northSlopeZ(-33) + 2 },
      { x: -33, z: 243 },
      { x: -66, z: 246 },
    ],
    centerLine: [
      { x: -49.5, z: -298 },
      { x: -49.5, z: 238 },
    ],
    dashLabelPos: { x: -49.5, z: -30 },
  },
  // West 24ft roads
  {
    id: 'rd-nw-top',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: rect(-290, -274, -66, -250),
    centerLine: [
      { x: -282, z: -262 },
      { x: -72, z: -262 },
    ],
    dashLabelPos: { x: -178, z: -262 },
  },
  {
    id: 'rd-nw-1',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: rect(-290, -174, -66, -150),
    centerLine: [
      { x: -282, z: -162 },
      { x: -72, z: -162 },
    ],
    dashLabelPos: { x: -178, z: -162 },
  },
  {
    id: 'rd-nw-2',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: rect(-370, -70, -66, -46),
    centerLine: [
      { x: -360, z: -58 },
      { x: -72, z: -58 },
    ],
    dashLabelPos: { x: -178, z: -58 },
  },
  {
    id: 'rd-nw-stub',
    label: '24 FT ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 24,
    polygon: rect(-250, -372, -226, -274),
    centerLine: [
      { x: -238, z: -364 },
      { x: -238, z: -278 },
    ],
  },
  // SW 24ft vertical roads
  {
    id: 'rd-sw-1',
    label: '24 FEET WIDE ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 24,
    polygon: [
      { x: -254, z: 70 },
      { x: -230, z: 70 },
      { x: -230, z: swSouthZ(-230) },
      { x: -254, z: swSouthZ(-254) },
    ],
    centerLine: [
      { x: -242, z: 78 },
      { x: -242, z: 256 },
    ],
    dashLabelPos: { x: -242, z: 185 },
  },
  {
    id: 'rd-sw-2',
    label: '24 FEET WIDE ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 24,
    polygon: [
      { x: -160, z: 70 },
      { x: -136, z: 70 },
      { x: -136, z: swSouthZ(-136) },
      { x: -160, z: swSouthZ(-160) },
    ],
    centerLine: [
      { x: -148, z: 78 },
      { x: -148, z: 246 },
    ],
    dashLabelPos: { x: -148, z: 185 },
  },
  // East 24ft horizontal roads
  {
    id: 'rd-ne-top',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: rect(-33, -172, 122, -148),
    centerLine: [
      { x: -25, z: -160 },
      { x: 114, z: -160 },
    ],
    dashLabelPos: { x: 40, z: -160 },
  },
  {
    id: 'rd-ne-stub',
    label: '24 FEET WIDE ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 24,
    polygon: [
      { x: 40, z: northSlopeZ(40) + 2 },
      { x: 64, z: northSlopeZ(64) + 2 },
      { x: 64, z: -172 },
      { x: 40, z: -172 },
    ],
    centerLine: [
      { x: 52, z: -262 },
      { x: 52, z: -176 },
    ],
    dashLabelPos: { x: 52, z: -218 },
  },
  {
    id: 'rd-east-mid',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: [
      { x: -33, z: -76 },
      { x: eastMainEdgeX(-76), z: -76 },
      { x: eastMainEdgeX(-52), z: -52 },
      { x: -33, z: -52 },
    ],
    centerLine: [
      { x: -25, z: -64 },
      { x: 215, z: -64 },
    ],
    dashLabelPos: { x: 96, z: -64 },
  },
  {
    id: 'rd-east-bot',
    label: '24 FEET WIDE ROAD',
    labelAngle: 0,
    widthFt: 24,
    polygon: [
      { x: -33, z: 155 },
      { x: eastMainEdgeX(155), z: 155 },
      { x: eastMainEdgeX(179), z: 179 },
      { x: -33, z: 179 },
    ],
    centerLine: [
      { x: -25, z: 167 },
      { x: 298, z: 167 },
    ],
    dashLabelPos: { x: 112, z: 167 },
  },
  {
    id: 'rd-se-stub',
    label: '24 FT ROAD',
    labelAngle: Math.PI / 2,
    widthFt: 24,
    polygon: [
      { x: 99, z: 179 },
      { x: 123, z: 179 },
      { x: 123, z: 263 },
      { x: 99, z: 256 },
    ],
    centerLine: [
      { x: 111, z: 185 },
      { x: 111, z: 254 },
    ],
    dashLabelPos: { x: 111, z: 222 },
  },
];

export const ZONES: ZoneArea[] = [
  {
    id: 'park-1',
    label: 'PARK - 1',
    sublabel: 'Main Landscaped Park',
    kind: 'park',
    polygon: [
      { x: 64, z: northSlopeZ(64) + 6 },
      { x: 68, z: -268 },
      { x: 162, z: -180 },
      { x: 224, z: -76 },
      { x: 162, z: -76 },
      { x: 162, z: -116 },
      { x: 122, z: -116 },
      { x: 122, z: -172 },
      { x: 64, z: -172 },
    ],
  },
  {
    id: 'park-2',
    label: 'PARK - 2',
    sublabel: 'Avenue Park',
    kind: 'park',
    polygon: [
      { x: -190, z: northSlopeZ(-190) + 6 },
      { x: -124, z: northSlopeZ(-124) + 6 },
      { x: -124, z: -274 },
      { x: -190, z: -274 },
    ],
  },
  {
    id: 'owners-use',
    label: "OWNER'S USE",
    sublabel: 'Reserved Parcel',
    kind: 'owners',
    polygon: rect(-33, -248, 40, -172),
  },
  {
    id: 'tangedco',
    label: 'TANGEDCO',
    sublabel: 'EB Substation Space',
    kind: 'tangedco',
    polygon: [
      { x: -33, z: 221 },
      { x: 53, z: 213 },
      { x: 53, z: 242 },
      { x: 10, z: 235 },
      { x: -33, z: 243 },
    ],
  },
  {
    id: 'local-body',
    label: 'LOCAL BODY',
    sublabel: 'Public Utility Zone',
    kind: 'localbody',
    polygon: [
      { x: 237, z: 179 },
      { x: 302, z: 179 },
      { x: 308, z: 196 },
      { x: 237, z: 200 },
    ],
  },
  {
    id: 'east-green-buffer',
    label: '',
    kind: 'buffer',
    polygon: [
      { x: eastMainEdgeX(70) - 9, z: 70 },
      { x: eastMainEdgeX(70), z: 70 },
      { x: eastMainEdgeX(155), z: 155 },
      { x: eastMainEdgeX(155) - 9, z: 155 },
    ],
  },
  {
    id: 'east-corner-buffer',
    label: '',
    kind: 'buffer',
    polygon: [
      { x: 302, z: 179 },
      { x: 311, z: 179 },
      { x: 316, z: 195 },
      { x: 308, z: 196 },
    ],
  },
];

/** Compound wall outer perimeter polygon (with west entrance gap left open visually) */
export const PERIMETER_WALL: Point2D[] = [
  { x: -294, z: 27 },
  { x: -294, z: -376 },
  { x: -236, z: -376 },
  { x: -33, z: -306 },
  { x: 70, z: -270 },
  { x: 165, z: -182 },
  { x: 228, z: -76 },
  { x: 261, z: 30 },
  { x: 275, z: 70 },
  { x: 305, z: 155 },
  { x: 318, z: 198 },
  { x: 237, z: 203 },
  { x: 162, z: 209 },
  { x: 156, z: 275 },
  { x: 96, z: 259 },
  { x: 10, z: 238 },
  { x: -33, z: 246 },
  { x: -275, z: 270 },
  { x: -289, z: 73 },
];

export const SITE_CENTER = { x: -4, z: -42 };
export const ENTRANCE_ARCH_POS = { x: -302, z: 50 };
