import * as THREE from 'three';
import {
  GROUND_ROAD_Y,
  NH_HIGHWAY_X,
  PADALAM_JUNCTION_Z,
  getNhFlyoverSurfaceY,
} from './buildJunctionRoad';

export interface TrafficSystem {
  group: THREE.Group;
  update: (dt: number) => void;
  setEvening: (isEvening: boolean) => void;
}

interface Pt {
  x: number;
  z: number;
}

/** Build an arc-length-sampled polyline with smooth rounded corners */
function buildSmoothPath(points: Pt[], cornerRadius = 7, sampleStep = 2.0): {
  pts: Pt[];
  cumLen: number[];
  totalLen: number;
} {
  if (points.length < 2) {
    return { pts: points, cumLen: [0], totalLen: 0 };
  }

  // Insert chamfer/arc fillets at interior corners
  const refined: Pt[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = prev.x - curr.x;
    const v1z = prev.z - curr.z;
    const v2x = next.x - curr.x;
    const v2z = next.z - curr.z;
    const l1 = Math.hypot(v1x, v1z);
    const l2 = Math.hypot(v2x, v2z);
    if (l1 < 0.1 || l2 < 0.1) {
      refined.push(curr);
      continue;
    }

    const r = Math.min(cornerRadius, l1 * 0.42, l2 * 0.42);
    const a: Pt = { x: curr.x + (v1x / l1) * r, z: curr.z + (v1z / l1) * r };
    const b: Pt = { x: curr.x + (v2x / l2) * r, z: curr.z + (v2z / l2) * r };

    const steps = 6;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      refined.push({
        x: omt * omt * a.x + 2 * omt * t * curr.x + t * t * b.x,
        z: omt * omt * a.z + 2 * omt * t * curr.z + t * t * b.z,
      });
    }
  }
  refined.push(points[points.length - 1]);

  // Resample at steady step size for uniform vehicle speed
  const out: Pt[] = [refined[0]];
  const cumLen: number[] = [0];
  let total = 0;

  for (let i = 1; i < refined.length; i++) {
    const p0 = refined[i - 1];
    const p1 = refined[i];
    const d = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (d < 0.01) continue;
    const divs = Math.max(1, Math.round(d / sampleStep));
    for (let k = 1; k <= divs; k++) {
      const t = k / divs;
      const np = { x: p0.x + (p1.x - p0.x) * t, z: p0.z + (p1.z - p0.z) * t };
      total += Math.hypot(np.x - out[out.length - 1].x, np.z - out[out.length - 1].z);
      out.push(np);
      cumLen.push(total);
    }
  }

  return { pts: out, cumLen, totalLen: total };
}

function samplePath(
  path: ReturnType<typeof buildSmoothPath>,
  dist: number,
  outPos: Pt
): void {
  const { pts, cumLen, totalLen } = path;
  if (totalLen <= 0.01 || pts.length < 2) {
    outPos.x = pts[0]?.x ?? 0;
    outPos.z = pts[0]?.z ?? 0;
    return;
  }
  const d = ((dist % totalLen) + totalLen) % totalLen;
  // Binary search segment
  let lo = 0;
  let hi = cumLen.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cumLen[mid] <= d) lo = mid;
    else hi = mid;
  }
  const l0 = cumLen[lo];
  const l1 = cumLen[hi];
  const t = l1 > l0 ? (d - l0) / (l1 - l0) : 0;
  outPos.x = pts[lo].x + (pts[hi].x - pts[lo].x) * t;
  outPos.z = pts[lo].z + (pts[hi].z - pts[lo].z) * t;
}

function createCarMesh(
  colorHex: number,
  kind: 'sedan' | 'suv' | 'hatch',
  headLightMats: THREE.MeshStandardMaterial[],
  tailLightMats: THREE.MeshStandardMaterial[],
  beamMats: THREE.MeshBasicMaterial[]
): { group: THREE.Group; wheels: THREE.Mesh[] } {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const length = kind === 'suv' ? 11.4 : kind === 'sedan' ? 10.8 : 9.0;
  const width = kind === 'suv' ? 5.2 : 4.8;
  const bodyH = kind === 'suv' ? 2.2 : 1.75;
  const cabinH = kind === 'suv' ? 2.05 : 1.65;
  const cabinLen = kind === 'suv' ? 6.8 : kind === 'sedan' ? 5.4 : 5.2;
  const cabinOffsetZ = kind === 'suv' ? -0.55 : kind === 'hatch' ? -0.75 : -0.35;

  const paintMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.34,
    metalness: 0.28,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.14,
    metalness: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.6,
    roughness: 0.3,
  });

  // Lower chassis
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, bodyH, length),
    paintMat
  );
  body.position.y = 1.05 + bodyH * 0.5;
  body.castShadow = true;
  g.add(body);

  // Subtle bumpers
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.7 });
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.55, 0.45), bumperMat);
  frontBumper.position.set(0, 1.15, length * 0.5 - 0.1);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.55, 0.45), bumperMat);
  rearBumper.position.set(0, 1.15, -length * 0.5 + 0.1);
  g.add(frontBumper, rearBumper);

  // Upper cabin + roof
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.86, cabinH, cabinLen),
    paintMat
  );
  cabin.position.set(0, 1.05 + bodyH + cabinH * 0.46, cabinOffsetZ);
  cabin.castShadow = true;
  g.add(cabin);

  // Windshields (band wrapped neatly slightly outside cabin)
  const glassBand = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.88, cabinH * 0.62, cabinLen * 0.94),
    glassMat
  );
  glassBand.position.set(0, 1.05 + bodyH + cabinH * 0.46, cabinOffsetZ);
  g.add(glassBand);

  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.84, 0.24, cabinLen * 0.88),
    paintMat
  );
  roofCap.position.set(0, 1.05 + bodyH + cabinH * 0.92, cabinOffsetZ);
  g.add(roofCap);

  // SUV roof rails
  if (kind === 'suv') {
    for (const sx of [-width * 0.34, width * 0.34]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.2, cabinLen * 0.72),
        rimMat
      );
      rail.position.set(sx, 1.05 + bodyH + cabinH + 0.08, cabinOffsetZ);
      g.add(rail);
    }
  }

  // Wheels (local +Z is front)
  const wGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.62, 10);
  wGeo.rotateZ(Math.PI / 2);
  const wZ = length * 0.31;
  const wX = width * 0.5 - 0.05;
  for (const [wx, wz] of [
    [-wX, wZ],
    [wX, wZ],
    [-wX, -wZ],
    [wX, -wZ],
  ]) {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(wx, 0.92, wz);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.66, 8).rotateZ(Math.PI / 2),
      rimMat
    );
    w.add(hub);
    wheels.push(w);
    g.add(w);
  }

  // Headlights (+Z front)
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  headLightMats.push(hlMat);
  for (const sx of [-width * 0.33, width * 0.33]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.16), hlMat);
    hl.position.set(sx, 1.05 + bodyH * 0.52, length * 0.5 + 0.04);
    g.add(hl);
  }

  // Taillights (-Z rear)
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });
  tailLightMats.push(tlMat);
  for (const sx of [-width * 0.33, width * 0.33]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.4, 0.16), tlMat);
    tl.position.set(sx, 1.05 + bodyH * 0.55, -length * 0.5 - 0.04);
    g.add(tl);
  }

  // Soft ground headlight glow cone (visible in Evening mode)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  beamMats.push(beamMat);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.2, 16, 12, 1, true), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.34, length * 0.5 + 8.0);
  beam.scale.set(1, 1, 0.2);
  g.add(beam);

  return { group: g, wheels };
}

function createBikeMesh(
  bikeColor: number,
  jacketColor: number,
  headLightMats: THREE.MeshStandardMaterial[],
  tailLightMats: THREE.MeshStandardMaterial[],
  beamMats: THREE.MeshBasicMaterial[]
): { group: THREE.Group; wheels: THREE.Mesh[] } {
  const g = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bikeColor,
    roughness: 0.38,
    metalness: 0.32,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const riderMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.78 });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.18,
  });

  // Wheels
  const wGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.34, 10);
  wGeo.rotateZ(Math.PI / 2);
  for (const wz of [1.85, -1.8]) {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(0, 0.8, wz);
    wheels.push(w);
    g.add(w);
  }

  // Chassis + tank
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 3.8), bodyMat);
  frame.position.set(0, 1.55, -0.05);
  frame.castShadow = true;
  g.add(frame);

  // Front fork & handlebar
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.9, 0.28), tireMat);
  fork.position.set(0, 1.95, 1.5);
  fork.rotation.x = -0.22;
  g.add(fork);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.18), tireMat);
  handle.position.set(0, 2.75, 1.28);
  g.add(handle);

  // Rider torso + helmet (adds instant life & scale!)
  const legs = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.2, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  legs.position.set(0, 2.15, -0.2);
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 0.9), riderMat);
  torso.position.set(0, 3.25, -0.1);
  torso.rotation.x = 0.2;
  torso.castShadow = true;
  g.add(torso);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), helmetMat);
  helmet.position.set(0, 4.45, 0.18);
  helmet.castShadow = true;
  g.add(helmet);

  // Headlight
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.3,
  });
  headLightMats.push(hlMat);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.14), hlMat);
  hl.position.set(0, 2.38, 1.85);
  g.add(hl);

  // Taillight
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.3,
  });
  tailLightMats.push(tlMat);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), tlMat);
  tl.position.set(0, 2.02, -1.96);
  g.add(tl);

  // Soft headlight wedge for evening mode
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  beamMats.push(beamMat);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 10, 10, 1, true), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.34, 6.9);
  beam.scale.set(1, 1, 0.18);
  g.add(beam);

  return { group: g, wheels };
}

interface VehicleActor {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  path: ReturnType<typeof buildSmoothPath>;
  dist: number;
  speed: number;
  /** If true, hides briefly at end and re-enters cleanly at start (for open-ended road gates) */
  openLoop: boolean;
  /** If true, follows the elevated NH-32 flyover bridge vertical profile & pitch */
  elevatedNh: boolean;
  wheelRadius: number;
}

/**
 * Adds lively cars and motorbikes moving strictly along Growth Town Phase 2 roads,
 * entering and exiting through the 40ft Grand Entrance Arch and 24ft West gate.
 * Follows Indian left-hand traffic lanes!
 */
export function buildTrafficSystem(): TrafficSystem {
  const group = new THREE.Group();
  group.name = 'traffic-system';

  const headLightMats: THREE.MeshStandardMaterial[] = [];
  const tailLightMats: THREE.MeshStandardMaterial[] = [];
  const beamMats: THREE.MeshBasicMaterial[] = [];

  // Open route 1: IN through 40ft Main Arch → down 40ft road → turn onto East 24ft loop → OUT 40ft Arch
  const rMainInOut = buildSmoothPath(
    [
      { x: -374, z: 41.5 }, // enter west of arch (Eastbound keeps left = north lane)
      { x: 236, z: 41.5 },
      { x: 244, z: 50 },
      { x: 236, z: 58.5 },
      { x: -374, z: 58.5 }, // exit west through arch (Westbound keeps left = south lane)
    ],
    8
  );

  // Open route 2: IN 40ft Main Arch → LEFT onto 33ft North spine → LEFT onto 24ft West road → OUT West side gate
  const rArchToNorthExit = buildSmoothPath(
    [
      { x: -374, z: 41.5 },
      { x: -56.5, z: 41.5 },
      { x: -56.5, z: -52.5 },
      { x: -366, z: -52.5 },
    ],
    8
  );

  // Open route 3: IN West 24ft side gate → East across 33ft spine → East 24ft mid road → U-turn back → South on 33ft → OUT 40ft Arch
  const rSideGateToArch = buildSmoothPath(
    [
      { x: -366, z: -63.5 },
      { x: -49.5, z: -69.5 },
      { x: 196, z: -69.5 },
      { x: 204, z: -64 },
      { x: 196, z: -58.5 },
      { x: -42.5, z: -58.5 },
      { x: -42.5, z: 58.5 },
      { x: -374, z: 58.5 },
    ],
    7
  );

  // Open route 4: IN 40ft Arch → RIGHT (South) onto 33ft spine → LEFT onto East-bottom 24ft road → back & OUT 40ft Arch
  const rSouthEastVisit = buildSmoothPath(
    [
      { x: -374, z: 41.5 },
      { x: -42.5, z: 41.5 },
      { x: -42.5, z: 161.5 },
      { x: 274, z: 161.5 },
      { x: 282, z: 167 },
      { x: 274, z: 172.5 },
      { x: -56.5, z: 172.5 },
      { x: -56.5, z: 58.5 },
      { x: -374, z: 58.5 },
    ],
    7
  );

  // Open route 5: IN 40ft Arch → North spine all the way up past Owner's Use → turn into East-top road (Park 1) → return South
  const rPark1Scooter = buildSmoothPath(
    [
      { x: -374, z: 41.5 },
      { x: -56.5, z: 41.5 },
      { x: -56.5, z: -268 },
      { x: -49.5, z: -276 },
      { x: -42.5, z: -268 },
      { x: -42.5, z: -165.5 },
      { x: 102, z: -165.5 },
      { x: 110, z: -160 },
      { x: 102, z: -154.5 },
      { x: -42.5, z: -154.5 },
      { x: -42.5, z: 58.5 },
      { x: -374, z: 58.5 },
    ],
    6.5
  );

  // Local internal route: SW 24ft avenue loop via 40ft road (stays smoothly inside layout)
  const rSwBikeLoop = buildSmoothPath(
    [
      { x: -242, z: 236 },
      { x: -242, z: 58.5 },
      { x: -153, z: 58.5 },
      { x: -153, z: 226 },
      { x: -148, z: 233 },
      { x: -143, z: 226 },
      { x: -143, z: 41.5 },
      { x: -242, z: 41.5 },
      { x: -242, z: 236 },
    ],
    6.5
  );

  // NW internal bike loop (NW-1 & 33ft spine)
  const rNwBike = buildSmoothPath(
    [
      { x: -366, z: -63.5 },
      { x: -56.5, z: -63.5 },
      { x: -56.5, z: -167 },
      { x: -272, z: -167 },
      { x: -279, z: -161.5 },
      { x: -272, z: -156 },
      { x: -42.5, z: -156 },
      { x: -42.5, z: -52.5 },
      { x: -366, z: -52.5 },
    ],
    6
  );

  // External routes:
  // 1) Elevated NH-32 Highway (GST Road) Flyover over Padalam Junction
  //    Left-hand traffic: Northbound (-Z) keeps West (x = -726); Southbound (+Z) keeps East (x = -694)
  const rNhNorthbound = buildSmoothPath(
    [
      { x: NH_HIGHWAY_X - 16, z: 795 },
      { x: NH_HIGHWAY_X - 16, z: -595 },
    ],
    8
  );

  const rNhSouthbound = buildSmoothPath(
    [
      { x: NH_HIGHWAY_X + 16, z: -595 },
      { x: NH_HIGHWAY_X + 16, z: 795 },
    ],
    8
  );

  // 2) Ground-level flanking NH-32 Service Roads (local traffic & junction access)
  const rWestService = buildSmoothPath(
    [
      { x: NH_HIGHWAY_X - 50, z: -595 },
      { x: NH_HIGHWAY_X - 50, z: 795 },
    ],
    8
  );

  const rEastService = buildSmoothPath(
    [
      { x: NH_HIGHWAY_X + 50, z: 795 },
      { x: NH_HIGHWAY_X + 50, z: -595 },
    ],
    8
  );

  // 3) Ground-level Padalam Junction Road passing straight UNDERNEATH the elevated NH-32 bridge
  const rJunctionEastbound = buildSmoothPath(
    [
      { x: -935, z: PADALAM_JUNCTION_Z - 7 },
      { x: 468, z: PADALAM_JUNCTION_Z - 7 },
    ],
    8
  );

  const rJunctionWestbound = buildSmoothPath(
    [
      { x: 468, z: PADALAM_JUNCTION_Z + 7 },
      { x: -935, z: PADALAM_JUNCTION_Z + 7 },
    ],
    8
  );

  // 4) Connected route: from West underpass / Padalam Jn Road → UP rd-40-stub → INTO Growth Town 40ft Entrance → back OUT
  const rJunctionIntoTown = buildSmoothPath(
    [
      { x: -925, z: PADALAM_JUNCTION_Z - 7 },
      { x: -330, z: PADALAM_JUNCTION_Z - 7 },
      { x: -330, z: 41.5 },
      { x: -49.5, z: 41.5 },
      { x: -49.5, z: 58.5 },
      { x: -318, z: 58.5 },
      { x: -318, z: PADALAM_JUNCTION_Z + 7 },
      { x: -925, z: PADALAM_JUNCTION_Z + 7 },
    ],
    8
  );

  const specs: Array<{
    kind: 'sedan' | 'suv' | 'hatch' | 'bike';
    color: number;
    jacket?: number;
    path: ReturnType<typeof buildSmoothPath>;
    startFrac: number;
    speed: number;
    openLoop: boolean;
    elevatedNh?: boolean;
  }> = [
    // Internal Growth Town cars
    { kind: 'suv', color: 0xf8fafc, path: rMainInOut, startFrac: 0.08, speed: 30, openLoop: true },
    { kind: 'sedan', color: 0x334155, path: rMainInOut, startFrac: 0.56, speed: 27, openLoop: true },
    { kind: 'hatch', color: 0xd94848, path: rArchToNorthExit, startFrac: 0.28, speed: 25, openLoop: true },
    { kind: 'sedan', color: 0xcbd5e1, path: rSideGateToArch, startFrac: 0.14, speed: 24, openLoop: true },
    { kind: 'suv', color: 0x2a5a4c, path: rSouthEastVisit, startFrac: 0.44, speed: 26, openLoop: true },
    { kind: 'hatch', color: 0x2563eb, path: rSouthEastVisit, startFrac: 0.84, speed: 23, openLoop: true },
    // Internal Growth Town bikes / scooters
    { kind: 'bike', color: 0xea580c, jacket: 0x1e3a8a, path: rMainInOut, startFrac: 0.34, speed: 36, openLoop: true },
    { kind: 'bike', color: 0x0f172a, jacket: 0x15803d, path: rArchToNorthExit, startFrac: 0.72, speed: 32, openLoop: true },
    { kind: 'bike', color: 0xbe123c, jacket: 0xf59e0b, path: rPark1Scooter, startFrac: 0.36, speed: 28, openLoop: true },
    { kind: 'bike', color: 0x0284c7, jacket: 0x475569, path: rSideGateToArch, startFrac: 0.62, speed: 30, openLoop: true },
    { kind: 'bike', color: 0x475569, jacket: 0xd946ef, path: rSwBikeLoop, startFrac: 0.15, speed: 25, openLoop: false },
    { kind: 'bike', color: 0x16a34a, jacket: 0x1f2937, path: rNwBike, startFrac: 0.48, speed: 27, openLoop: true },
    // Elevated NH-32 Flyover highway traffic (climbing ramps & crossing bridge deck!)
    { kind: 'suv', color: 0xe2e8f0, path: rNhNorthbound, startFrac: 0.18, speed: 62, openLoop: true, elevatedNh: true },
    { kind: 'sedan', color: 0x1e3a8a, path: rNhNorthbound, startFrac: 0.42, speed: 58, openLoop: true, elevatedNh: true },
    { kind: 'bike', color: 0x0ea5e9, jacket: 0x0f172a, path: rNhNorthbound, startFrac: 0.72, speed: 56, openLoop: true, elevatedNh: true },
    { kind: 'sedan', color: 0xb91c1c, path: rNhSouthbound, startFrac: 0.22, speed: 60, openLoop: true, elevatedNh: true },
    { kind: 'suv', color: 0xf59e0b, path: rNhSouthbound, startFrac: 0.58, speed: 64, openLoop: true, elevatedNh: true },
    { kind: 'hatch', color: 0x0f766e, path: rNhSouthbound, startFrac: 0.84, speed: 54, openLoop: true, elevatedNh: true },
    // Ground-level flanking NH-32 service road traffic
    { kind: 'hatch', color: 0x64748b, path: rWestService, startFrac: 0.4, speed: 32, openLoop: true },
    { kind: 'bike', color: 0xd97706, jacket: 0x1e293b, path: rEastService, startFrac: 0.28, speed: 34, openLoop: true },
    // Padalam Junction Road (underneath the flyover & running south of Growth Town)
    { kind: 'sedan', color: 0xf59e0b, path: rJunctionEastbound, startFrac: 0.12, speed: 36, openLoop: true },
    { kind: 'bike', color: 0x1d4ed8, jacket: 0x334155, path: rJunctionEastbound, startFrac: 0.62, speed: 38, openLoop: true },
    { kind: 'suv', color: 0x475569, path: rJunctionWestbound, startFrac: 0.28, speed: 34, openLoop: true },
    { kind: 'bike', color: 0xdc2626, jacket: 0x1e293b, path: rJunctionWestbound, startFrac: 0.78, speed: 35, openLoop: true },
    { kind: 'hatch', color: 0xf8fafc, path: rJunctionIntoTown, startFrac: 0.12, speed: 29, openLoop: true },
    { kind: 'bike', color: 0x15803d, jacket: 0x0f172a, path: rJunctionIntoTown, startFrac: 0.62, speed: 31, openLoop: true },
  ];

  const actors: VehicleActor[] = specs.map((s) => {
    const built =
      s.kind === 'bike'
        ? createBikeMesh(s.color, s.jacket ?? 0x334155, headLightMats, tailLightMats, beamMats)
        : createCarMesh(s.color, s.kind, headLightMats, tailLightMats, beamMats);

    built.group.rotation.order = 'YXZ';
    group.add(built.group);
    return {
      group: built.group,
      wheels: built.wheels,
      path: s.path,
      dist: s.startFrac * s.path.totalLen,
      speed: s.speed,
      openLoop: s.openLoop,
      elevatedNh: s.elevatedNh ?? false,
      wheelRadius: s.kind === 'bike' ? 0.8 : 0.92,
    };
  });

  const curPos: Pt = { x: 0, z: 0 };
  const aheadPos: Pt = { x: 0, z: 0 };

  const update = (dt: number) => {
    for (const v of actors) {
      const len = v.path.totalLen;
      v.dist += v.speed * dt;
      if (v.dist >= len) {
        v.dist -= len;
      }

      samplePath(v.path, v.dist, curPos);
      // Look ahead slightly without wrapping past the start on open routes
      const lookDist = v.openLoop ? Math.min(v.dist + 5.5, len - 0.1) : v.dist + 5.5;
      samplePath(v.path, lookDist, aheadPos);

      const yCur = v.elevatedNh ? getNhFlyoverSurfaceY(curPos.z) : GROUND_ROAD_Y;
      const yAhead = v.elevatedNh ? getNhFlyoverSurfaceY(aheadPos.z) : GROUND_ROAD_Y;

      v.group.position.set(curPos.x, yCur, curPos.z);

      const dx = aheadPos.x - curPos.x;
      const dz = aheadPos.z - curPos.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist > 0.03) {
        v.group.rotation.y = Math.atan2(dx, dz);
        // Align vehicle nose pitch cleanly along the elevated flyover ramp grade
        v.group.rotation.x = v.elevatedNh ? -Math.atan2(yAhead - yCur, horizDist) : 0;
      }

      // Fade scale gently in/out when entering/exiting the open West gates
      if (v.openLoop) {
        const edgeDist = Math.min(v.dist, len - v.dist);
        const s = edgeDist < 16 ? Math.max(0.01, edgeDist / 16) : 1;
        v.group.scale.setScalar(s);
        v.group.visible = s > 0.05;
      }

      // Spin wheels proportional to road speed
      const spin = (v.speed * dt) / v.wheelRadius;
      for (const w of v.wheels) {
        w.rotation.x += spin;
      }
    }
  };

  const setEvening = (isEvening: boolean) => {
    for (const m of headLightMats) {
      m.emissiveIntensity = isEvening ? 3.5 : 0.25;
    }
    for (const m of tailLightMats) {
      m.emissiveIntensity = isEvening ? 2.8 : 0.25;
    }
    for (const m of beamMats) {
      m.opacity = isEvening ? 0.2 : 0;
    }
  };

  // Place vehicles cleanly on frame 0
  update(0);

  return { group, update, setEvening };
}
