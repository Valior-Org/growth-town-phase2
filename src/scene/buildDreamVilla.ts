import * as THREE from 'three';
import type { PlotDefinition } from '../types';

/**
 * Generates a compact, modern 2-storey South Indian Dream Villa scaled cleanly
 * inside the given plot's footprint, oriented toward the plot's road facing.
 */
export function buildDreamVilla(
  plot: PlotDefinition,
  isEvening: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dream-villa-preview';

  // Compute centroid & bounding box
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const p of plot.polygon) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  // Determine facing rotation so front (+Z local) points toward the plot's road
  let yaw = 0;
  if (plot.facing === 'South') yaw = 0;
  else if (plot.facing === 'North') yaw = Math.PI;
  else if (plot.facing === 'East') yaw = Math.PI / 2;
  else if (plot.facing === 'West') yaw = -Math.PI / 2;

  const isSideways = plot.facing === 'East' || plot.facing === 'West';
  const plotW = (isSideways ? spanZ : spanX) * 0.78;
  const plotD = (isSideways ? spanX : spanZ) * 0.78;

  const bW = Math.max(10, Math.min(plotW * 0.86, 26));
  const bD = Math.max(11, Math.min(plotD * 0.68, 28));

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    roughness: 0.72,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x3b4958,
    roughness: 0.65,
    metalness: 0.12,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.7,
    metalness: 0.05,
  });
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xe6e2d8,
    roughness: 0.8,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x4f8c46,
    roughness: 0.92,
  });
  const drivewayMat = new THREE.MeshStandardMaterial({
    color: 0xaab0b8,
    roughness: 0.88,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isEvening ? 0xffd27d : 0x7db7db,
    emissive: isEvening ? 0xffa630 : 0x10283d,
    emissiveIntensity: isEvening ? 1.5 : 0.15,
    roughness: 0.15,
    metalness: 0.55,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x202830,
    metalness: 0.6,
    roughness: 0.3,
  });

  // Base pad (setback lawn + driveway)
  const yard = new THREE.Mesh(
    new THREE.BoxGeometry(plotW, 0.35, plotD),
    lawnMat
  );
  yard.position.y = 0.18;
  yard.receiveShadow = true;
  group.add(yard);

  const drive = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.42, 0.42, plotD * 0.34),
    drivewayMat
  );
  drive.position.set(bW * 0.24, 0.22, plotD * 0.31);
  drive.receiveShadow = true;
  group.add(drive);

  // Plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(bW + 0.8, 1.0, bD + 0.8),
    accentMat
  );
  plinth.position.set(0, 0.85, -plotD * 0.08);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Ground floor volume
  const gH = 8.2;
  const gFloor = new THREE.Mesh(
    new THREE.BoxGeometry(bW, gH, bD),
    wallMat
  );
  gFloor.position.set(0, 1.35 + gH * 0.5, -plotD * 0.08);
  gFloor.castShadow = true;
  gFloor.receiveShadow = true;
  group.add(gFloor);

  // Front wooden door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.2, 5.2, 0.4),
    woodMat
  );
  door.position.set(-bW * 0.18, 1.35 + 2.6, -plotD * 0.08 + bD * 0.5 + 0.08);
  group.add(door);

  // Ground floor front window
  const gWin = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.32, 3.6, 0.35),
    glassMat
  );
  gWin.position.set(bW * 0.22, 1.35 + 4.0, -plotD * 0.08 + bD * 0.5 + 0.08);
  group.add(gWin);

  // Ground floor side windows
  for (const dir of [-1, 1]) {
    const sWin = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 3.2, bD * 0.3),
      glassMat
    );
    sWin.position.set(
      dir * (bW * 0.5 + 0.08),
      1.35 + 4.0,
      -plotD * 0.08
    );
    group.add(sWin);
  }

  // First floor slab overhang (gives crisp modern architectural line)
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(bW + 1.6, 0.7, bD + 3.2),
    slabMat
  );
  slab.position.set(0, 1.35 + gH + 0.35, -plotD * 0.08 + 0.9);
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  // First floor main box (slightly recessed for balcony)
  const fH = 7.4;
  const fFloor = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.92, fH, bD * 0.8),
    wallMat
  );
  fFloor.position.set(-bW * 0.02, 1.35 + gH + 0.7 + fH * 0.5, -plotD * 0.08 - bD * 0.08);
  fFloor.castShadow = true;
  fFloor.receiveShadow = true;
  group.add(fFloor);

  // Accent vertical wood louver screen on first floor
  const louvers = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.22, fH + 0.6, 0.45),
    woodMat
  );
  louvers.position.set(
    -bW * 0.3,
    1.35 + gH + 0.7 + fH * 0.5,
    -plotD * 0.08 + bD * 0.34
  );
  louvers.castShadow = true;
  group.add(louvers);

  // First floor balcony sliding door / glass
  const fWin = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.42, 4.6, 0.35),
    glassMat
  );
  fWin.position.set(
    bW * 0.14,
    1.35 + gH + 0.7 + 2.8,
    -plotD * 0.08 + bD * 0.33
  );
  group.add(fWin);

  // Balcony railing
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.94, 2.0, 0.2),
    new THREE.MeshStandardMaterial({
      color: 0x8db6d1,
      transparent: true,
      opacity: 0.45,
      metalness: 0.5,
      roughness: 0.1,
    })
  );
  rail.position.set(
    0,
    1.35 + gH + 0.7 + 1.0,
    -plotD * 0.08 + bD * 0.5 + 2.2
  );
  group.add(rail);

  const railTop = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.96, 0.22, 0.3),
    railMat
  );
  railTop.position.set(
    0,
    1.35 + gH + 0.7 + 2.05,
    -plotD * 0.08 + bD * 0.5 + 2.2
  );
  group.add(railTop);

  // Roof slab + parapet
  const roofY = 1.35 + gH + 0.7 + fH;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.98, 0.65, bD * 0.88),
    accentMat
  );
  roof.position.set(-bW * 0.02, roofY + 0.32, -plotD * 0.08 - bD * 0.06);
  roof.castShadow = true;
  group.add(roof);

  // Terrace pergola beams
  const beamGeo = new THREE.BoxGeometry(bW * 0.55, 0.35, 0.45);
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(beamGeo, woodMat);
    beam.position.set(
      bW * 0.12,
      roofY + 2.8,
      -plotD * 0.08 + 0.6 - i * 1.8
    );
    beam.castShadow = true;
    group.add(beam);
  }
  const pergolaPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 2.5, 0.6),
    accentMat
  );
  pergolaPillar.position.set(bW * 0.36, roofY + 1.5, -plotD * 0.08 + 0.6);
  group.add(pergolaPillar);

  // Compact terrace stair headroom box + water tank
  const headRoom = new THREE.Mesh(
    new THREE.BoxGeometry(bW * 0.32, 4.4, bD * 0.32),
    wallMat
  );
  headRoom.position.set(-bW * 0.28, roofY + 2.5, -plotD * 0.08 - bD * 0.25);
  headRoom.castShadow = true;
  group.add(headRoom);

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 2.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  tank.position.set(-bW * 0.28, roofY + 5.9, -plotD * 0.08 - bD * 0.25);
  group.add(tank);

  // Subtle low compound fence + front pillars
  const fenceH = 2.0;
  const fMat = new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.85 });
  const pillarGeo = new THREE.BoxGeometry(1.0, fenceH + 0.8, 1.0);
  const gatePillarL = new THREE.Mesh(pillarGeo, accentMat);
  gatePillarL.position.set(-bW * 0.04, (fenceH + 0.8) * 0.5, plotD * 0.5 - 0.5);
  const gatePillarR = new THREE.Mesh(pillarGeo, accentMat);
  gatePillarR.position.set(bW * 0.44, (fenceH + 0.8) * 0.5, plotD * 0.5 - 0.5);
  group.add(gatePillarL, gatePillarR);

  const frontWallL = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(1.2, plotW * 0.44), fenceH, 0.55),
    fMat
  );
  frontWallL.position.set(-plotW * 0.26, fenceH * 0.5, plotD * 0.5 - 0.35);
  group.add(frontWallL);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(plotW, fenceH, 0.55),
    fMat
  );
  backWall.position.set(0, fenceH * 0.5, -plotD * 0.5 + 0.35);
  group.add(backWall);

  // Small ornamental front sapling
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6),
    woodMat
  );
  trunk.position.set(-plotW * 0.34, 1.4, plotD * 0.36);
  const crown = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.7, 0),
    new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.85 })
  );
  crown.position.set(-plotW * 0.34, 3.6, plotD * 0.36);
  crown.castShadow = true;
  group.add(trunk, crown);

  // Warm porch point light visible at evening
  if (isEvening) {
    const porchLight = new THREE.PointLight(0xffb55a, 16, 26, 1.5);
    porchLight.position.set(0, 6.5, bD * 0.6);
    group.add(porchLight);
  }

  group.position.set(cx, 1.4, cz);
  group.rotation.y = yaw;
  return group;
}
