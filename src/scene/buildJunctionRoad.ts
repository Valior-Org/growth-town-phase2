import * as THREE from 'three';
import { createRoadTextTexture, createZoneLabelTexture } from './textures';

/**
 * Builds the NH-32 (GST Road) dual-carriageway highway, Padalam Junction roundabout,
 * and the connecting link road feeding into Growth Town Phase 2's West entrance stub.
 */
export function buildJunctionRoad(
  roadMat: THREE.MeshStandardMaterial,
  texturesToDispose: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'padalam-junction-road';

  const highwayX = -710;
  const junctionZ = 200;
  const nhZMin = -560;
  const nhZMax = 500;

  const kerbMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3cb,
    roughness: 0.85,
  });
  const medianGrassMat = new THREE.MeshStandardMaterial({
    color: 0x578f42,
    roughness: 0.92,
  });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  // 1. NH-32 Dual Carriageway (two 34ft asphalt lanes + 8ft raised central median)
  const laneW = 34;
  const medianW = 8;
  const leftLaneX = highwayX - medianW * 0.5 - laneW * 0.5;
  const rightLaneX = highwayX + medianW * 0.5 + laneW * 0.5;
  const nhLen = nhZMax - nhZMin;
  const nhMidZ = (nhZMin + nhZMax) * 0.5;

  for (const lx of [leftLaneX, rightLaneX]) {
    const laneMesh = new THREE.Mesh(
      new THREE.BoxGeometry(laneW, 0.8, nhLen),
      roadMat
    );
    laneMesh.position.set(lx, 0.15, nhMidZ);
    laneMesh.receiveShadow = true;
    group.add(laneMesh);

    // Subtle white dashed lane divider down center of each carriageway
    const step = 16;
    const count = Math.floor(nhLen / step);
    const dashGeo = new THREE.PlaneGeometry(0.75, 7.5);
    for (let i = 0; i < count; i++) {
      const z = nhZMin + (i + 0.5) * step;
      if (Math.abs(z - junctionZ) < 58) continue; // clear inside roundabout
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(lx, 0.62, z);
      group.add(dash);
    }
  }

  // Outer highway shoulders
  for (const sx of [
    highwayX - medianW * 0.5 - laneW - 1.2,
    highwayX + medianW * 0.5 + laneW + 1.2,
  ]) {
    const shoulder = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.9, nhLen),
      kerbMat
    );
    shoulder.position.set(sx, 0.15, nhMidZ);
    shoulder.receiveShadow = true;
    group.add(shoulder);
  }

  // Central Median (North segment + South segment, interrupted at roundabout)
  const medianSegments: Array<[number, number]> = [
    [nhZMin, junctionZ - 58],
    [junctionZ + 58, nhZMax],
  ];
  for (const [z1, z2] of medianSegments) {
    const segLen = z2 - z1;
    const segMid = (z1 + z2) * 0.5;
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(medianW, 1.35, segLen),
      kerbMat
    );
    curb.position.set(highwayX, 0.45, segMid);
    curb.receiveShadow = true;
    group.add(curb);

    const turf = new THREE.Mesh(
      new THREE.BoxGeometry(medianW - 2.2, 1.5, segLen - 2),
      medianGrassMat
    );
    turf.position.set(highwayX, 0.5, segMid);
    turf.receiveShadow = true;
    group.add(turf);
  }

  // 2. Padalam Junction Roundabout at (highwayX, junctionZ)
  const outerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(56, 56, 0.82, 48),
    roadMat
  );
  outerRing.position.set(highwayX, 0.15, junctionZ);
  outerRing.receiveShadow = true;
  group.add(outerRing);

  // Subtle dashed lane ring around the roundabout
  const ringStripe = new THREE.Mesh(
    new THREE.RingGeometry(38.5, 39.4, 48),
    dashMat
  );
  ringStripe.rotation.x = -Math.PI / 2;
  ringStripe.position.set(highwayX, 0.63, junctionZ);
  group.add(ringStripe);

  // Central raised roundabout island
  const islandCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(22, 23, 1.55, 36),
    kerbMat
  );
  islandCurb.position.set(highwayX, 0.65, junctionZ);
  islandCurb.receiveShadow = true;
  group.add(islandCurb);

  const islandGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(19.5, 19.5, 1.7, 36),
    medianGrassMat
  );
  islandGrass.position.set(highwayX, 0.72, junctionZ);
  islandGrass.receiveShadow = true;
  group.add(islandGrass);

  const jnTex = createZoneLabelTexture('PADALAM JN.', 'NH-32', '#ffffff');
  texturesToDispose.push(jnTex);
  const jnLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 11),
    new THREE.MeshBasicMaterial({ map: jnTex, transparent: true, depthWrite: false })
  );
  jnLabel.rotation.x = -Math.PI / 2;
  jnLabel.position.set(highwayX, 1.7, junctionZ);
  group.add(jnLabel);

  // 3. Connecting Link Road from Padalam Junction East to rd-40-stub (x = -336..-312)
  const linkStartX = highwayX + 46;
  const linkEndX = -312;
  const linkW = 28;
  const linkLen = linkEndX - linkStartX;
  const linkMidX = (linkStartX + linkEndX) * 0.5;

  const linkRoad = new THREE.Mesh(
    new THREE.BoxGeometry(linkLen, 0.8, linkW),
    roadMat
  );
  linkRoad.position.set(linkMidX, 0.15, junctionZ);
  linkRoad.receiveShadow = true;
  group.add(linkRoad);

  // Subtle concrete edge kerbs along link road
  for (const sz of [junctionZ - linkW * 0.5 - 0.7, junctionZ + linkW * 0.5 + 0.7]) {
    const k = new THREE.Mesh(
      new THREE.BoxGeometry(linkLen, 0.95, 1.4),
      kerbMat
    );
    k.position.set(linkMidX, 0.22, sz);
    k.receiveShadow = true;
    group.add(k);
  }

  // Dashed white center stripe along link road
  const linkStep = 14;
  const linkCount = Math.floor((linkLen - 28) / linkStep);
  const linkDashGeo = new THREE.PlaneGeometry(7.0, 0.75);
  for (let i = 0; i < linkCount; i++) {
    const x = linkStartX + 12 + (i + 0.5) * linkStep;
    if (Math.abs(x - -510) < 34) continue; // keep clear under text label
    const dash = new THREE.Mesh(linkDashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.62, junctionZ);
    group.add(dash);
  }

  // Subtle yellow turn guide into rd-40-stub (at x = -324, z = 200)
  const turnMark = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 0.8),
    yellowLineMat
  );
  turnMark.rotation.x = -Math.PI / 2;
  turnMark.position.set(-345, 0.63, junctionZ);
  group.add(turnMark);

  // Painted highway & link road labels
  const nhTex = createRoadTextTexture('NH-32  ·  GST ROAD');
  texturesToDispose.push(nhTex);
  for (const lz of [-90, 340]) {
    const nhLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(92, 17),
      new THREE.MeshBasicMaterial({ map: nhTex, transparent: true, depthWrite: false })
    );
    nhLabel.rotation.x = -Math.PI / 2;
    nhLabel.rotation.z = Math.PI / 2;
    nhLabel.position.set(rightLaneX, 0.68, lz);
    group.add(nhLabel);
  }

  const linkTex = createRoadTextTexture('PADALAM JUNCTION ROAD');
  texturesToDispose.push(linkTex);
  const linkLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 14),
    new THREE.MeshBasicMaterial({ map: linkTex, transparent: true, depthWrite: false })
  );
  linkLabel.rotation.x = -Math.PI / 2;
  linkLabel.position.set(-510, 0.68, junctionZ);
  group.add(linkLabel);

  return group;
}
