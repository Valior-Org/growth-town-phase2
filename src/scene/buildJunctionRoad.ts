import * as THREE from 'three';
import {
  createHighwayGantryTexture,
  createRetainingWallTexture,
  createRoadTextTexture,
} from './textures';

export const NH_HIGHWAY_X = -710;
export const PADALAM_JUNCTION_Z = 325;
export const GROUND_ROAD_Y = 0.56;
export const FLYOVER_DECK_Y = 23.0; // ~5.6m clear underpass headroom beneath 4ft box girder
export const FLYOVER_DECK_NORTH_Z = 265;
export const FLYOVER_DECK_SOUTH_Z = 385;
export const FLYOVER_NORTH_RAMP_START_Z = -35;
export const FLYOVER_SOUTH_RAMP_END_Z = 685;

const NH_Z_MIN = -620;
const NH_Z_MAX = 820;

/**
 * Shared vertical elevation profile (in feet) for the elevated NH-32 (GST Road)
 * Padalam Junction Vehicular Underpass (VUP) flyover bridge.
 * Both the 3D bridge geometry and highway vehicles sample this exact curve.
 */
export function getNhFlyoverSurfaceY(z: number): number {
  if (z <= FLYOVER_NORTH_RAMP_START_Z || z >= FLYOVER_SOUTH_RAMP_END_Z) {
    return GROUND_ROAD_Y;
  }
  if (z >= FLYOVER_DECK_NORTH_Z && z <= FLYOVER_DECK_SOUTH_Z) {
    return FLYOVER_DECK_Y;
  }
  if (z < FLYOVER_DECK_NORTH_Z) {
    const t =
      (z - FLYOVER_NORTH_RAMP_START_Z) /
      (FLYOVER_DECK_NORTH_Z - FLYOVER_NORTH_RAMP_START_Z);
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return GROUND_ROAD_Y + (FLYOVER_DECK_Y - GROUND_ROAD_Y) * ease;
  }
  const t =
    (FLYOVER_SOUTH_RAMP_END_Z - z) /
    (FLYOVER_SOUTH_RAMP_END_Z - FLYOVER_DECK_SOUTH_Z);
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
  return GROUND_ROAD_Y + (FLYOVER_DECK_Y - GROUND_ROAD_Y) * ease;
}

/** Build a smooth top surface ribbon following yFn(z) between x1..x2 */
function createSlopedSurface(
  x1: number,
  x2: number,
  zStart: number,
  zEnd: number,
  segments: number,
  yFn: (z: number) => number,
  yOffset = 0,
  uvRepeatZ = 1
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = zStart + (zEnd - zStart) * t;
    const y = yFn(z) + yOffset;
    positions.push(x1, y, z, x2, y, z);
    uvs.push(0, t * uvRepeatZ, 1, t * uvRepeatZ);
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a vertical wall extruded from bottomFn(z) up to topFn(z) along X = xPos */
function createVerticalWall(
  xPos: number,
  zStart: number,
  zEnd: number,
  segments: number,
  bottomFn: (z: number) => number,
  topFn: (z: number) => number,
  facingEast: boolean,
  uvScaleX = 36,
  uvScaleY = 22
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const totalZ = Math.abs(zEnd - zStart);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = zStart + (zEnd - zStart) * t;
    const yBot = bottomFn(z);
    const yTop = topFn(z);
    positions.push(xPos, yBot, z, xPos, yTop, z);
    const u = (t * totalZ) / uvScaleX;
    uvs.push(u, 0, u, Math.max(0.05, (yTop - yBot) / uvScaleY));
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (facingEast) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Solid prism barrier strip (parapet / central Jersey median) following yFn(z) */
function addSlopedBarrier(
  parent: THREE.Group,
  x1: number,
  x2: number,
  zStart: number,
  zEnd: number,
  segments: number,
  height: number,
  yFn: (z: number) => number,
  mat: THREE.Material
) {
  const topGeo = createSlopedSurface(x1, x2, zStart, zEnd, segments, yFn, height);
  const topMesh = new THREE.Mesh(topGeo, mat);
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  parent.add(topMesh);

  const westWall = new THREE.Mesh(
    createVerticalWall(x1, zStart, zEnd, segments, yFn, (z) => yFn(z) + height, false, 24, 6),
    mat
  );
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  parent.add(westWall);

  const eastWall = new THREE.Mesh(
    createVerticalWall(x2, zStart, zEnd, segments, yFn, (z) => yFn(z) + height, true, 24, 6),
    mat
  );
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  parent.add(eastWall);
}

/**
 * Builds a realistic elevated NH-32 (GST Road) Vehicular Underpass (VUP) Flyover
 * over Padalam Junction Road (z = 325), flanked by at-grade 2-lane service roads
 * and continuing Padalam Junction Road straight east underneath Growth Town Phase 2.
 * Note: intentionally places zero street lights outside Growth Town.
 */
export function buildJunctionRoad(
  roadMat: THREE.MeshStandardMaterial,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'padalam-junction-road';

  const highwayX = NH_HIGHWAY_X;
  const junctionZ = PADALAM_JUNCTION_Z;

  // Materials
  const reWallTex = createRetainingWallTexture();
  reWallTex.repeat.set(1, 1);
  texturesToDispose.push(reWallTex);

  const reWallMat = new THREE.MeshStandardMaterial({
    map: reWallTex,
    roughness: 0.9,
    metalness: 0.04,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd0ccc2,
    roughness: 0.84,
  });
  const parapetMat = new THREE.MeshStandardMaterial({
    color: 0xe3dfd6,
    roughness: 0.78,
  });
  const girderMat = new THREE.MeshStandardMaterial({
    color: 0xbcb7ac,
    roughness: 0.86,
  });
  const pierMat = new THREE.MeshStandardMaterial({
    color: 0xc5c0b6,
    roughness: 0.85,
  });
  const kerbMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cb,
    roughness: 0.85,
  });
  const darkSoffitMat = new THREE.MeshStandardMaterial({
    color: 0x6f7378,
    roughness: 0.94,
  });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.55,
    roughness: 0.35,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });

  // =========================================================================
  // 1. AT-GRADE MAIN NH-32 APPROACHES (North & South of flyover ramp toes)
  // =========================================================================
  const deckHalfW = 33; // 66ft total elevated highway deck (x = -743 .. -677)
  const deckMinX = highwayX - deckHalfW;
  const deckMaxX = highwayX + deckHalfW;
  const medianHalfW = 2.0; // 4ft central concrete Jersey median

  // Flat north & south NH-32 main carriageways outside ramps
  for (const [z1, z2] of [
    [NH_Z_MIN, FLYOVER_NORTH_RAMP_START_Z + 1],
    [FLYOVER_SOUTH_RAMP_END_Z - 1, NH_Z_MAX],
  ]) {
    const segLen = z2 - z1;
    const segMid = (z1 + z2) * 0.5;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(deckHalfW * 2, 0.8, segLen),
      roadMat
    );
    slab.position.set(highwayX, 0.16, segMid);
    slab.receiveShadow = true;
    group.add(slab);

    // Median barrier on flat approaches
    const med = new THREE.Mesh(
      new THREE.BoxGeometry(medianHalfW * 2, 2.2, segLen),
      parapetMat
    );
    med.position.set(highwayX, 1.35, segMid);
    med.receiveShadow = true;
    group.add(med);

    // Dashed lane dividers (two carriageways: NB center -726, SB center -694)
    const step = 18;
    const count = Math.floor(segLen / step);
    const dashGeo = new THREE.PlaneGeometry(0.7, 8.0);
    for (let i = 0; i < count; i++) {
      const z = z1 + (i + 0.5) * step;
      for (const lx of [highwayX - 16, highwayX + 16]) {
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(lx, 0.62, z);
        group.add(dash);
      }
    }
  }

  // =========================================================================
  // 2. GROUND-LEVEL 2-LANE SERVICE ROADS (West & East sides of the flyover)
  // =========================================================================
  const serviceW = 24;
  const westSvcX = highwayX - deckHalfW - 5 - serviceW * 0.5; // center -760 (-772..-748)
  const eastSvcX = highwayX + deckHalfW + 5 + serviceW * 0.5; // center -660 (-672..-648)
  const totalNhLen = NH_Z_MAX - NH_Z_MIN;
  const midNhZ = (NH_Z_MIN + NH_Z_MAX) * 0.5;

  for (const sx of [westSvcX, eastSvcX]) {
    const svcRoad = new THREE.Mesh(
      new THREE.BoxGeometry(serviceW, 0.8, totalNhLen),
      roadMat
    );
    svcRoad.position.set(sx, 0.16, midNhZ);
    svcRoad.receiveShadow = true;
    group.add(svcRoad);

    // Outer kerb along full length, broken cleanly at Padalam Junction Road (z = 311..339)
    const isEast = sx > highwayX;
    const outerKerbX = sx + (isEast ? serviceW * 0.5 + 0.7 : -serviceW * 0.5 - 0.7);
    for (const [z1, z2] of [
      [NH_Z_MIN, junctionZ - 14],
      [junctionZ + 14, NH_Z_MAX],
    ]) {
      const k = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.96, z2 - z1),
        kerbMat
      );
      k.position.set(outerKerbX, 0.24, (z1 + z2) * 0.5);
      k.receiveShadow = true;
      group.add(k);
    }

    // Center white dashed stripe on each service road
    const sStep = 16;
    const sCount = Math.floor(totalNhLen / sStep);
    const sDashGeo = new THREE.PlaneGeometry(0.6, 6.5);
    for (let i = 0; i < sCount; i++) {
      const z = NH_Z_MIN + (i + 0.5) * sStep;
      if (Math.abs(z - junctionZ) < 18) continue;
      const d = new THREE.Mesh(sDashGeo, dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(sx, 0.61, z);
      group.add(d);
    }
  }

  // Narrow concrete divider strip / kerb shoulder between service road and RE wall
  for (const dx of [highwayX - deckHalfW - 2.5, highwayX + deckHalfW + 2.5]) {
    // Split around the Padalam Junction Road crossing
    for (const [z1, z2] of [
      [NH_Z_MIN, junctionZ - 14],
      [junctionZ + 14, NH_Z_MAX],
    ]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.9, z2 - z1), kerbMat);
      seg.position.set(dx, 0.22, (z1 + z2) * 0.5);
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Ground asphalt underneath the central open VUP bridge span (connects north/south u-turns & junction)
  const underpassPad = new THREE.Mesh(
    new THREE.BoxGeometry(deckHalfW * 2 + 12, 0.78, FLYOVER_DECK_SOUTH_Z - FLYOVER_DECK_NORTH_Z + 10),
    roadMat
  );
  underpassPad.position.set(highwayX, 0.14, junctionZ);
  underpassPad.receiveShadow = true;
  group.add(underpassPad);

  // Soft cast shadow on ground under the elevated bridge deck so height reads unmistakably
  const deckShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(deckHalfW * 2 + 6, FLYOVER_DECK_SOUTH_Z - FLYOVER_DECK_NORTH_Z + 8),
    shadowMat
  );
  deckShadow.rotation.x = -Math.PI / 2;
  deckShadow.position.set(highwayX, 0.59, junctionZ);
  group.add(deckShadow);

  // =========================================================================
  // 3. ELEVATED FLYOVER: RE WALL RAMPS + CENTRAL BOX-GIRDER BRIDGE DECK
  // =========================================================================
  const rampSegments = 30;
  const fullTopMinZ = FLYOVER_NORTH_RAMP_START_Z;
  const fullTopMaxZ = FLYOVER_SOUTH_RAMP_END_Z;

  // Continuous smooth elevated asphalt driving surface across North ramp → Deck → South ramp
  const flyoverRoadGeo = createSlopedSurface(
    deckMinX + 2.5,
    deckMaxX - 2.5,
    fullTopMinZ,
    fullTopMaxZ,
    rampSegments * 2 + 8,
    getNhFlyoverSurfaceY,
    0,
    8
  );
  const flyoverRoad = new THREE.Mesh(flyoverRoadGeo, roadMat);
  flyoverRoad.receiveShadow = true;
  group.add(flyoverRoad);

  // Outer concrete crash barrier parapets + central Jersey median following exact bridge curve
  addSlopedBarrier(
    group,
    deckMinX,
    deckMinX + 2.5,
    fullTopMinZ,
    fullTopMaxZ,
    rampSegments * 2 + 8,
    3.1,
    getNhFlyoverSurfaceY,
    parapetMat
  );
  addSlopedBarrier(
    group,
    deckMaxX - 2.5,
    deckMaxX,
    fullTopMinZ,
    fullTopMaxZ,
    rampSegments * 2 + 8,
    3.1,
    getNhFlyoverSurfaceY,
    parapetMat
  );
  addSlopedBarrier(
    group,
    highwayX - medianHalfW,
    highwayX + medianHalfW,
    fullTopMinZ,
    fullTopMaxZ,
    rampSegments * 2 + 8,
    2.5,
    getNhFlyoverSurfaceY,
    parapetMat
  );

  // Yellow shoulder lines & dashed white center lane dividers on both elevated carriageways
  for (let z = fullTopMinZ + 12; z < fullTopMaxZ - 12; z += 18) {
    const z2 = Math.min(z + 8.5, fullTopMaxZ - 4);
    const y1 = getNhFlyoverSurfaceY(z) + 0.09;
    const y2 = getNhFlyoverSurfaceY(z2) + 0.09;
    const slopeAngle = -Math.atan2(y2 - y1, z2 - z);
    const segLen = Math.hypot(z2 - z, y2 - y1);
    const midZ = (z + z2) * 0.5;
    const midY = (y1 + y2) * 0.5;

    for (const lx of [highwayX - 16, highwayX + 16]) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.75, segLen), dashMat);
      dash.rotation.order = 'XYZ';
      dash.rotation.x = -Math.PI / 2 + slopeAngle;
      dash.position.set(lx, midY, midZ);
      group.add(dash);
    }
  }

  // Subtle yellow edge stripes along the flyover parapets
  for (const edgeX of [deckMinX + 3.4, deckMaxX - 3.4]) {
    const stripGeo = createSlopedSurface(
      edgeX - 0.3,
      edgeX + 0.3,
      fullTopMinZ,
      fullTopMaxZ,
      rampSegments * 2 + 8,
      getNhFlyoverSurfaceY,
      0.08,
      1
    );
    group.add(new THREE.Mesh(stripGeo, yellowLineMat));
  }

  // North & South RE (Reinforced Earth) retaining wall embankments under approach ramps
  for (const [rzStart, rzEnd] of [
    [FLYOVER_NORTH_RAMP_START_Z, FLYOVER_DECK_NORTH_Z],
    [FLYOVER_DECK_SOUTH_Z, FLYOVER_SOUTH_RAMP_END_Z],
  ]) {
    // West & East precast concrete panel RE walls
    const wWall = new THREE.Mesh(
      createVerticalWall(
        deckMinX,
        rzStart,
        rzEnd,
        rampSegments,
        () => 0,
        getNhFlyoverSurfaceY,
        false,
        34,
        20
      ),
      reWallMat
    );
    wWall.castShadow = true;
    wWall.receiveShadow = true;
    group.add(wWall);

    const eWall = new THREE.Mesh(
      createVerticalWall(
        deckMaxX,
        rzStart,
        rzEnd,
        rampSegments,
        () => 0,
        getNhFlyoverSurfaceY,
        true,
        34,
        20
      ),
      reWallMat
    );
    eWall.castShadow = true;
    eWall.receiveShadow = true;
    group.add(eWall);

    // Subtle concrete coping ledge right beneath parapet edge on each RE wall
    for (const cx of [deckMinX - 0.45, deckMaxX + 0.45]) {
      addSlopedBarrier(
        group,
        cx - 0.45,
        cx + 0.45,
        rzStart,
        rzEnd,
        rampSegments,
        1.2,
        (z) => getNhFlyoverSurfaceY(z) - 1.0,
        concreteMat
      );
    }
  }

  // Abutment end walls closing off the RE ramp ends cleanly below asphalt (top = 22.5)
  const abH = FLYOVER_DECK_Y - 0.5;
  for (const az of [FLYOVER_DECK_NORTH_Z, FLYOVER_DECK_SOUTH_Z]) {
    const abWall = new THREE.Mesh(
      new THREE.BoxGeometry(deckHalfW * 2 - 0.4, abH, 3.0),
      reWallMat
    );
    abWall.position.set(highwayX, abH * 0.5, az + (az === FLYOVER_DECK_NORTH_Z ? -1.5 : 1.5));
    abWall.castShadow = true;
    abWall.receiveShadow = true;
    group.add(abWall);
  }

  // Central Elevated Box-Girder Bridge Deck spanning Padalam Junction (z = 265..385)
  const deckSpanLen = FLYOVER_DECK_SOUTH_Z - FLYOVER_DECK_NORTH_Z;
  const boxGirder = new THREE.Mesh(
    new THREE.BoxGeometry(deckHalfW * 2 - 4, 3.8, deckSpanLen + 2),
    girderMat
  );
  boxGirder.position.set(highwayX, FLYOVER_DECK_Y - 2.65, junctionZ);
  boxGirder.castShadow = true;
  boxGirder.receiveShadow = true;
  group.add(boxGirder);

  // Cantilevered deck overhang slab seated cleanly BELOW the asphalt surface (zero z-fighting)
  const topSlab = new THREE.Mesh(
    new THREE.BoxGeometry(deckHalfW * 2 + 1.4, 1.1, deckSpanLen + 2.4),
    concreteMat
  );
  topSlab.position.set(highwayX, FLYOVER_DECK_Y - 0.85, junctionZ);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  group.add(topSlab);

  // Darker underside soffit plane so underpass depth reads sharply
  const soffit = new THREE.Mesh(
    new THREE.PlaneGeometry(deckHalfW * 2 - 4.2, deckSpanLen),
    darkSoffitMat
  );
  soffit.rotation.x = Math.PI / 2;
  soffit.position.set(highwayX, FLYOVER_DECK_Y - 4.58, junctionZ);
  group.add(soffit);

  // Yellow & black chevron hazard markers at the two underpass portal pier corners
  const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const darkHazardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  // Twin portal pier bents flanking Padalam Junction Road (clear span z = 297..353 = 56ft c/c!)
  for (const pz of [297, 353]) {
    // Wide chamfered pier cap beam
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(deckHalfW * 2 - 3, 2.5, 5.2),
      concreteMat
    );
    cap.position.set(highwayX, FLYOVER_DECK_Y - 5.4, pz);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);

    // 3 robust circular RCC columns per bent (clear of Padalam Junction Road & service roads)
    for (const px of [highwayX - 21, highwayX, highwayX + 21]) {
      const colH = FLYOVER_DECK_Y - 6.6;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(2.15, 2.45, colH, 16),
        pierMat
      );
      col.position.set(px, colH * 0.5, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      // Concrete plinth collar at road base
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(6.0, 1.5, 5.6),
        concreteMat
      );
      plinth.position.set(px, 0.75, pz);
      plinth.receiveShadow = true;
      group.add(plinth);

      // Safety warning bands on outer portal piers
      if (px !== highwayX) {
        const band1 = new THREE.Mesh(
          new THREE.CylinderGeometry(2.48, 2.52, 1.1, 16),
          hazardMat
        );
        band1.position.set(px, 3.2, pz);
        const band2 = new THREE.Mesh(
          new THREE.CylinderGeometry(2.45, 2.48, 0.9, 16),
          darkHazardMat
        );
        band2.position.set(px, 4.2, pz);
        group.add(band1, band2);
      }
    }
  }

  // Side bridge fascia label facing East toward Growth Town
  const fasciaTex = createRoadTextTexture('NH-32 FLYOVER  ·  PADALAM JN.');
  texturesToDispose.push(fasciaTex);
  const eastFasciaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(86, 4.2),
    new THREE.MeshBasicMaterial({ map: fasciaTex, transparent: true, depthWrite: false })
  );
  eastFasciaSign.rotation.y = Math.PI / 2;
  eastFasciaSign.position.set(deckMaxX - 1.9, FLYOVER_DECK_Y - 2.35, junctionZ);
  group.add(eastFasciaSign);

  // Subtle overhead NHAI green highway direction gantry on the south approach (facing northbound)
  const buildGantry = (gz: number, primary: string, secondary: string, faceSouth: boolean) => {
    const gy = getNhFlyoverSurfaceY(gz);
    const gantryGroup = new THREE.Group();
    const postH = 19.5;
    for (const gx of [deckMinX + 0.8, deckMaxX - 0.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, postH, 10), steelMat);
      post.position.set(gx, gy + postH * 0.5, gz);
      post.castShadow = true;
      gantryGroup.add(post);
    }
    const truss = new THREE.Mesh(
      new THREE.BoxGeometry(deckHalfW * 2 - 1.2, 1.1, 1.1),
      steelMat
    );
    truss.position.set(highwayX, gy + postH - 0.8, gz);
    truss.castShadow = true;
    gantryGroup.add(truss);

    const gTex = createHighwayGantryTexture(primary, secondary);
    texturesToDispose.push(gTex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(44, 8.8, 0.55),
      [
        steelMat,
        steelMat,
        steelMat,
        steelMat,
        new THREE.MeshBasicMaterial({ map: gTex }),
        new THREE.MeshBasicMaterial({ map: gTex }),
      ]
    );
    board.position.set(highwayX, gy + postH - 4.4, gz + (faceSouth ? 0.8 : -0.8));
    if (!faceSouth) board.rotation.y = Math.PI;
    gantryGroup.add(board);

    group.add(gantryGroup);
  };

  buildGantry(
    FLYOVER_DECK_SOUTH_Z - 4,
    '↑  CHENGALPATTU  ·  CHENNAI',
    '←  VEDANTHANGAL     PADALAM JN.  →',
    true
  );
  buildGantry(
    FLYOVER_DECK_NORTH_Z + 4,
    '↑  MADURANTAKAM  ·  TRICHY',
    'GROWTH TOWN  ←     NH-32 (GST RD)',
    false
  );

  // =========================================================================
  // 4. FULL-WIDTH PADALAM JUNCTION ROAD (passing straight under the flyover!)
  // =========================================================================
  const linkStartX = -960; // continues west toward Vedanthangal / Uthiramerur
  const linkEndX = 480; // runs east past Growth Town
  const linkW = 28;
  const linkLen = linkEndX - linkStartX;
  const linkMidX = (linkStartX + linkEndX) * 0.5;

  const linkRoad = new THREE.Mesh(
    new THREE.BoxGeometry(linkLen, 0.8, linkW),
    roadMat
  );
  linkRoad.position.set(linkMidX, 0.16, junctionZ);
  linkRoad.receiveShadow = true;
  group.add(linkRoad);

  // South kerb broken cleanly at West & East service roads
  for (const [x1, x2] of [
    [linkStartX, westSvcX - serviceW * 0.5],
    [eastSvcX + serviceW * 0.5, linkEndX],
  ]) {
    const sk = new THREE.Mesh(
      new THREE.BoxGeometry(x2 - x1, 0.95, 1.4),
      kerbMat
    );
    sk.position.set((x1 + x2) * 0.5, 0.22, junctionZ + linkW * 0.5 + 0.7);
    sk.receiveShadow = true;
    group.add(sk);
  }

  // North kerb broken cleanly at West & East service roads AND Growth Town rd-40-stub (-336..-312)
  for (const [x1, x2] of [
    [linkStartX, westSvcX - serviceW * 0.5],
    [eastSvcX + serviceW * 0.5, -336],
    [-312, linkEndX],
  ]) {
    const nk = new THREE.Mesh(
      new THREE.BoxGeometry(x2 - x1, 0.95, 1.4),
      kerbMat
    );
    nk.position.set((x1 + x2) * 0.5, 0.22, junctionZ - linkW * 0.5 - 0.7);
    nk.receiveShadow = true;
    group.add(nk);
  }

  // Dashed white centerline along Padalam Junction Road (skipped through crossings & labels)
  const linkStep = 14;
  const linkCount = Math.floor((linkLen - 28) / linkStep);
  const linkDashGeo = new THREE.PlaneGeometry(7.0, 0.75);
  for (let i = 0; i < linkCount; i++) {
    const x = linkStartX + 12 + (i + 0.5) * linkStep;
    if (
      Math.abs(x - highwayX) < 68 ||
      Math.abs(x - -510) < 38 ||
      Math.abs(x - 40) < 42 ||
      Math.abs(x - -324) < 16
    ) {
      continue;
    }
    const dash = new THREE.Mesh(linkDashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.62, junctionZ);
    group.add(dash);
  }

  // Zebra crossings flanking both sides of the Padalam Junction underpass portals
  for (const zx of [westSvcX - serviceW * 0.5 - 4.5, eastSvcX + serviceW * 0.5 + 4.5]) {
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.0), dashMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(zx, 0.625, junctionZ + i * 3.6);
      group.add(stripe);
    }
  }

  // Yellow turn guide at Growth Town entrance stub intersection (x = -324)
  const turnMark = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 0.8),
    yellowLineMat
  );
  turnMark.rotation.x = -Math.PI / 2;
  turnMark.position.set(-324, 0.63, junctionZ - 14.5);
  group.add(turnMark);

  // Painted road labels (on elevated highway flat deck & ground Padalam Junction Road)
  const nhTex = createRoadTextTexture('NH-32  ·  GST ROAD');
  texturesToDispose.push(nhTex);
  for (const lz of [-340, 745]) {
    const nhLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(92, 16),
      new THREE.MeshBasicMaterial({ map: nhTex, transparent: true, depthWrite: false })
    );
    nhLabel.rotation.x = -Math.PI / 2;
    nhLabel.rotation.z = Math.PI / 2;
    nhLabel.position.set(highwayX + 16, 0.66, lz);
    group.add(nhLabel);
  }

  const linkTex = createRoadTextTexture('PADALAM JUNCTION ROAD');
  texturesToDispose.push(linkTex);
  for (const lx of [-510, 40]) {
    const linkLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 14),
      new THREE.MeshBasicMaterial({ map: linkTex, transparent: true, depthWrite: false })
    );
    linkLabel.rotation.x = -Math.PI / 2;
    linkLabel.position.set(lx, 0.68, junctionZ);
    group.add(linkLabel);
  }

  return group;
}
