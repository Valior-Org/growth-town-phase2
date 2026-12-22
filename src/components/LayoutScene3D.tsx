import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Hand,
  Minus,
  Move,
  Plus,
  Rotate3d,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ENTRANCE_ARCH_POS,
  PERIMETER_WALL,
  ROADS,
  ZONES,
} from '../data/layoutData';
import type {
  ColorMode,
  GraphicsMode,
  LightingMode,
  PlotEnriched,
  Point2D,
  ViewMode,
} from '../types';
import { BLOCK_META, STATUS_META, formatLakhs } from '../utils/format';
import {
  createArchSignTexture,
  createAsphaltTexture,
  createGlowPoolTexture,
  createGrassTexture,
  createPlotLabelTexture,
  createRoadTextTexture,
  createSkyTexture,
  createZoneLabelTexture,
} from '../scene/textures';
import { buildDreamVilla } from '../scene/buildDreamVilla';
import { buildJunctionRoad } from '../scene/buildJunctionRoad';
import { buildTrafficSystem, type TrafficSystem } from '../scene/traffic';

interface LayoutScene3DProps {
  plots: PlotEnriched[];
  matchedIds: Set<number>;
  selectedPlotId: number | null;
  onSelectPlot: (id: number | null) => void;
  viewMode: ViewMode;
  viewTrigger: number;
  lightingMode: LightingMode;
  colorMode: ColorMode;
  autoRotate: boolean;
  onAutoRotateCancel: () => void;
  graphicsMode: GraphicsMode;
  showDreamHome: boolean;
  onYawChange?: (yawDeg: number) => void;
}

function shapeFromPolygon(poly: Point2D[], inset = 0): THREE.Shape {
  let pts = poly;
  if (inset > 0) {
    let cx = 0,
      cz = 0;
    for (const p of poly) {
      cx += p.x;
      cz += p.z;
    }
    cx /= poly.length;
    cz /= poly.length;
    pts = poly.map((p) => {
      const dx = p.x - cx;
      const dz = p.z - cz;
      const len = Math.hypot(dx, dz) || 1;
      const shrink = Math.min(inset, len * 0.14);
      return {
        x: p.x - (dx / len) * shrink,
        z: p.z - (dz / len) * shrink,
      };
    });
  }

  const shape = new THREE.Shape();
  pts.forEach((p, idx) => {
    const sx = p.x;
    const sy = -p.z;
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();
  return shape;
}

function polygonCentroid(poly: Point2D[]): Point2D {
  let x = 0,
    z = 0;
  for (const p of poly) {
    x += p.x;
    z += p.z;
  }
  return { x: x / poly.length, z: z / poly.length };
}

function addTree(
  parent: THREE.Group,
  x: number,
  z: number,
  scale = 1,
  variant: 'neem' | 'palm' | 'shrub' = 'neem'
) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.92 });
  if (variant === 'shrub') {
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.2 * scale, 0),
      new THREE.MeshStandardMaterial({
        color: Math.random() > 0.3 ? 0x3b7a35 : 0x5c9c43,
        roughness: 0.88,
      })
    );
    bush.position.y = 1.6 * scale;
    bush.scale.set(1.2, 0.78, 1.15);
    bush.castShadow = true;
    g.add(bush);
  } else if (variant === 'palm') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45 * scale, 0.85 * scale, 16 * scale, 6),
      trunkMat
    );
    trunk.position.y = 8 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const frondMat = new THREE.MeshStandardMaterial({ color: 0x2f7036, roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(1.4 * scale, 8.5 * scale, 4), frondMat);
      frond.position.set(Math.cos(a) * 3.1 * scale, 15.6 * scale, Math.sin(a) * 3.1 * scale);
      frond.rotation.z = -Math.PI * 0.44;
      frond.rotation.y = -a;
      frond.castShadow = true;
      g.add(frond);
    }
  } else {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6 * scale, 1.0 * scale, 8.5 * scale, 6),
      trunkMat
    );
    trunk.position.y = 4.2 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const crown1 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(4.8 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.86 })
    );
    crown1.position.y = 10.6 * scale;
    crown1.scale.set(1.08, 0.82, 1.05);
    crown1.castShadow = true;
    g.add(crown1);

    const crown2 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.5 * scale, 0),
      new THREE.MeshStandardMaterial({ color: 0x529647, roughness: 0.84 })
    );
    crown2.position.set(1.6 * scale, 13.0 * scale, -0.8 * scale);
    crown2.castShadow = true;
    g.add(crown2);
  }
  g.position.set(x, 0, z);
  parent.add(g);
}

function addSolarStreetLight(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  lampHeads: THREE.MeshStandardMaterial[],
  glowPools: THREE.MeshBasicMaterial[],
  glowTex: THREE.CanvasTexture
) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.35,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 14, 6), poleMat);
  pole.position.y = 7;
  pole.castShadow = true;
  g.add(pole);

  // Solar panel on top
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.16, 1.8),
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.5,
      roughness: 0.25,
    })
  );
  panel.position.set(0, 14.3, 0);
  panel.rotation.x = 0.28;
  g.add(panel);

  // Arm & luminaire head
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 3.0), poleMat);
  arm.position.set(0, 12.6, 1.4);
  g.add(arm);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xffb84d,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  lampHeads.push(headMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 1.6), headMat);
  head.position.set(0, 12.42, 2.7);
  g.add(head);

  // Soft feathered radial ground light pool visible in evening
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffd782,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  glowPools.push(poolMat);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(20, 20), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.74, 3.4);
  g.add(pool);

  // Subtle overhead bulb halo visible from aerial/street views in evening
  const bulbHalo = new THREE.Mesh(new THREE.CircleGeometry(3.2, 12), poolMat);
  bulbHalo.rotation.x = -Math.PI / 2;
  bulbHalo.position.set(0, 12.15, 2.7);
  g.add(bulbHalo);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);
}

interface PlotMeshRef {
  id: number;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  edgeLine: THREE.LineSegments;
  edgeMaterial: THREE.LineBasicMaterial;
  labelMesh: THREE.Mesh;
  centroid: Point2D;
  baseY: number;
}

export function LayoutScene3D({
  plots,
  matchedIds,
  selectedPlotId,
  onSelectPlot,
  viewMode,
  viewTrigger,
  lightingMode,
  colorMode,
  autoRotate,
  onAutoRotateCancel,
  graphicsMode,
  showDreamHome,
  onYawChange,
}: LayoutScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    plot: PlotEnriched;
    x: number;
    y: number;
  } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [pointerMode, setPointerMode] = useState<'rotate' | 'move'>('rotate');
  const [padOpen, setPadOpen] = useState(false);

  // Keep latest props accessible inside animation/event closures
  const plotsRef = useRef<PlotEnriched[]>(plots);
  plotsRef.current = plots;
  const matchedIdsRef = useRef<Set<number>>(matchedIds);
  matchedIdsRef.current = matchedIds;
  const onSelectPlotRef = useRef(onSelectPlot);
  onSelectPlotRef.current = onSelectPlot;
  const onAutoRotateCancelRef = useRef(onAutoRotateCancel);
  onAutoRotateCancelRef.current = onAutoRotateCancel;
  const onYawChangeRef = useRef(onYawChange);
  onYawChangeRef.current = onYawChange;
  const selectedIdRef = useRef<number | null>(selectedPlotId);
  selectedIdRef.current = selectedPlotId;

  // Refs to live Three.js objects updated reactively
  const sceneCtxRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    skyMat: THREE.MeshBasicMaterial;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    lampHeads: THREE.MeshStandardMaterial[];
    glowPools: THREE.MeshBasicMaterial[];
    archSpotMat: THREE.MeshStandardMaterial;
    plotRefs: Map<number, PlotMeshRef>;
    selectionRing: THREE.Mesh;
    villaSlot: THREE.Group;
    groundMat: THREE.MeshStandardMaterial;
    traffic: TrafficSystem;
    startFlyTo: (pos: THREE.Vector3, target: THREE.Vector3) => void;
    setPadMove: (dir: 'fwd' | 'back' | 'left' | 'right', active: boolean) => void;
    zoomBy: (factor: number) => void;
    texturesToDispose: THREE.Texture[];
  } | null>(null);

  const effectiveHighQuality = useMemo(() => {
    if (graphicsMode === 'high') return true;
    if (graphicsMode === 'low') return false;
    // auto: downgrade on very small touch screens or low cores
    if (typeof window !== 'undefined') {
      const lowCores =
        typeof navigator.hardwareConcurrency === 'number' &&
        navigator.hardwareConcurrency <= 4;
      const smallScreen = window.innerWidth < 640;
      return !(lowCores && smallScreen);
    }
    return true;
  }, [graphicsMode]);

  // Mount Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser. Please view the brochure layout instead.');
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcfe6fa);
    scene.fog = new THREE.FogExp2(0xd9e8f2, 0.00042);

    const camera = new THREE.PerspectiveCamera(42, width / height, 2, 12000);
    camera.position.set(-290, 440, 490);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-75, 0, -25);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.maxPolarAngle = Math.PI * 0.478;
    controls.minPolarAngle = 0.03;
    controls.minDistance = 42;
    controls.maxDistance = 1650;
    controls.autoRotateSpeed = 0.48;
    controls.update();

    const texturesToDispose: THREE.Texture[] = [];

    // Sky Dome
    const skyTex = createSkyTexture('day');
    texturesToDispose.push(skyTex);
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 32), skyMat);
    scene.add(skyDome);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x6b7f55, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4de, 1.55);
    sunLight.position.set(-260, 420, 280);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1400;
    const d = 480;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xb9d7ff, 0.38);
    rimLight.position.set(280, 180, -320);
    scene.add(rimLight);

    // Surrounding Ground Terrain
    const outerGrassTex = createGrassTexture('#7fa066');
    outerGrassTex.repeat.set(64, 64);
    texturesToDispose.push(outerGrassTex);
    const groundMat = new THREE.MeshStandardMaterial({
      map: outerGrassTex,
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4500, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle interior plot-platform concrete pad beneath perimeter
    const padShape = shapeFromPolygon(PERIMETER_WALL);
    const padGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: 0.6,
      bevelEnabled: false,
    });
    padGeo.rotateX(-Math.PI / 2);
    const padMesh = new THREE.Mesh(
      padGeo,
      new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.92 })
    );
    padMesh.position.y = -0.35;
    padMesh.receiveShadow = true;
    scene.add(padMesh);

    // Subtle road approach outside West compound wall
    const asphaltTex = createAsphaltTexture();
    texturesToDispose.push(asphaltTex);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      color: 0xd8dce3,
      roughness: 0.88,
      metalness: 0.04,
    });

    // Build all roads
    const roadGroup = new THREE.Group();
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    for (const road of ROADS) {
      if (road.id !== 'rd-40-west-label') {
        const rs = shapeFromPolygon(road.polygon);
        const rg = new THREE.ExtrudeGeometry(rs, { depth: 0.8, bevelEnabled: false });
        rg.rotateX(-Math.PI / 2);
        const rm = new THREE.Mesh(rg, roadMat);
        rm.position.y = -0.25;
        rm.receiveShadow = true;
        roadGroup.add(rm);
      }

      // Dashed white centerlines
      if (road.centerLine) {
        const [a, b] = road.centerLine;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        const angle = Math.atan2(dz, dx);
        const step = 13;
        const count = Math.floor(len / step);
        const dashGeo = new THREE.PlaneGeometry(6.5, 0.7);
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const px = a.x + dx * t;
          const pz = a.z + dz * t;
          // Skip centerline directly underneath road text labels
          if (
            road.dashLabelPos &&
            Math.hypot(px - road.dashLabelPos.x, pz - road.dashLabelPos.z) < 28
          ) {
            continue;
          }
          const dash = new THREE.Mesh(dashGeo, dashMat);
          dash.rotation.x = -Math.PI / 2;
          dash.rotation.z = -angle;
          dash.position.set(px, 0.62, pz);
          roadGroup.add(dash);
        }
      }

      // Painted road width text labels
      if (road.label && road.dashLabelPos) {
        const lTex = createRoadTextTexture(road.label);
        texturesToDispose.push(lTex);
        const labelW = road.widthFt >= 33 ? 72 : 56;
        const labelH = road.widthFt >= 33 ? 13 : 10.5;
        const lMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(labelW, labelH),
          new THREE.MeshBasicMaterial({
            map: lTex,
            transparent: true,
            depthWrite: false,
          })
        );
        lMesh.rotation.x = -Math.PI / 2;
        lMesh.rotation.z = road.labelAngle ?? 0;
        lMesh.position.set(road.dashLabelPos.x, 0.68, road.dashLabelPos.z);
        roadGroup.add(lMesh);
      }
    }
    scene.add(roadGroup);

    // Padalam Junction (NH-32 / GST Road + roundabout + approach road into West entrance)
    const junctionRoad = buildJunctionRoad(roadMat, texturesToDispose);
    scene.add(junctionRoad);

    // Build Special Zones (Parks, Owner's Use, TANGEDCO, Local Body, Green Buffers)
    const parkGrassTex = createGrassTexture('#4e8a3e');
    parkGrassTex.repeat.set(3, 3);
    texturesToDispose.push(parkGrassTex);
    const treesGroup = new THREE.Group();

    for (const zone of ZONES) {
      const zs = shapeFromPolygon(zone.polygon);
      const zg = new THREE.ExtrudeGeometry(zs, {
        depth: zone.kind === 'park' || zone.kind === 'buffer' ? 1.15 : 1.0,
        bevelEnabled: false,
      });
      zg.rotateX(-Math.PI / 2);

      let zMat: THREE.MeshStandardMaterial;
      if (zone.kind === 'park') {
        zMat = new THREE.MeshStandardMaterial({ map: parkGrassTex, roughness: 0.92 });
      } else if (zone.kind === 'buffer') {
        zMat = new THREE.MeshStandardMaterial({ color: 0x579e3b, roughness: 0.92 });
      } else if (zone.kind === 'owners') {
        zMat = new THREE.MeshStandardMaterial({ color: 0xd6c79c, roughness: 0.88 });
      } else {
        zMat = new THREE.MeshStandardMaterial({ color: 0x1e1d36, roughness: 0.82 });
      }

      const zm = new THREE.Mesh(zg, zMat);
      zm.position.y = -0.1;
      zm.receiveShadow = true;
      scene.add(zm);

      // Subtle border kerb for Owner's Use / TANGEDCO / Local Body
      if (zone.kind !== 'buffer') {
        const edge = new THREE.EdgesGeometry(zg);
        const line = new THREE.LineSegments(
          edge,
          new THREE.LineBasicMaterial({
            color: zone.kind === 'park' ? 0x2f5e24 : 0x5e5847,
            transparent: true,
            opacity: 0.65,
          })
        );
        line.position.y = -0.05;
        scene.add(line);
      }

      // Label plaque
      if (zone.label) {
        const center = polygonCentroid(zone.polygon);
        const labelPos =
          zone.id === 'park-1'
            ? { x: 142, z: -148 }
            : zone.id === 'park-2'
            ? { x: -157, z: -314 }
            : zone.id === 'tangedco'
            ? { x: 10, z: 227 }
            : center;
        const textColor = zone.kind === 'owners' ? '#332d1c' : '#ffffff';
        const t = createZoneLabelTexture(zone.label, zone.sublabel, textColor);
        texturesToDispose.push(t);
        const w = zone.kind === 'park' ? 56 : zone.kind === 'owners' ? 50 : 40;
        const h = w * 0.31;
        const lm = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
        );
        lm.rotation.x = -Math.PI / 2;
        lm.position.set(labelPos.x, 1.45, labelPos.z);
        scene.add(lm);
      }
    }

    // Park 1 Gazebo Pavilion & Walking Paths
    const gazebo = new THREE.Group();
    const gBase = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 13, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.85 })
    );
    gBase.position.y = 1.6;
    gBase.receiveShadow = true;
    gazebo.add(gBase);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 10, 8), pillarMat);
      p.position.set(Math.cos(a) * 9.5, 7, Math.sin(a) * 9.5);
      p.castShadow = true;
      gazebo.add(p);
    }
    const gRoof = new THREE.Mesh(
      new THREE.ConeGeometry(14.5, 7.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xa04d34, roughness: 0.72 })
    );
    gRoof.position.y = 15.2;
    gRoof.castShadow = true;
    gazebo.add(gRoof);
    gazebo.position.set(112, 0, -210);
    scene.add(gazebo);

    // Park 1 Walking path pad
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb4, roughness: 0.9 });
    const path1 = new THREE.Mesh(new THREE.RingGeometry(15, 20, 24), pathMat);
    path1.rotation.x = -Math.PI / 2;
    path1.position.set(112, 1.12, -210);
    scene.add(path1);

    // TANGEDCO Transformer Box detail
    const ebMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.5 });
    const ebBox1 = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 8), ebMat);
    ebBox1.position.set(-10, 4.4, 229);
    ebBox1.castShadow = true;
    const ebBox2 = new THREE.Mesh(new THREE.BoxGeometry(7, 5.5, 6), ebMat);
    ebBox2.position.set(6, 3.6, 223);
    ebBox2.castShadow = true;
    scene.add(ebBox1, ebBox2);

    // Park 1 Trees (carefully spaced around gazebo & corners so label stays legible)
    const p1Trees: Array<[number, number, number, 'neem' | 'palm' | 'shrub']> = [
      [78, -242, 1.15, 'neem'],
      [96, -240, 1.1, 'palm'],
      [138, -196, 1.2, 'neem'],
      [152, -184, 1.0, 'palm'],
      [178, -142, 1.15, 'neem'],
      [194, -110, 1.05, 'neem'],
      [174, -92, 0.95, 'shrub'],
      [208, -88, 1.05, 'palm'],
      [78, -186, 0.95, 'shrub'],
      [136, -128, 0.9, 'shrub'],
      [108, -184, 0.85, 'shrub'],
    ];
    p1Trees.forEach(([x, z, s, v]) => addTree(treesGroup, x, z, s, v));

    // Park 2 Trees
    const p2Trees: Array<[number, number, number, 'neem' | 'palm' | 'shrub']> = [
      [-176, -338, 1.1, 'neem'],
      [-140, -326, 1.05, 'palm'],
      [-174, -288, 0.9, 'shrub'],
      [-138, -286, 0.95, 'shrub'],
      [-156, -296, 0.72, 'shrub'],
    ];
    p2Trees.forEach(([x, z, s, v]) => addTree(treesGroup, x, z, s, v));

    // East green buffer trees along plots 73 & 49
    for (let i = 0; i < 6; i++) {
      const z = 78 + i * 14;
      const x = 272 + (z - 70) * ((302 - 272) / 85) - 4.5;
      addTree(treesGroup, x, z, 0.72, i % 2 === 0 ? 'shrub' : 'palm');
    }

    // Surrounding countryside backdrop trees outside the compound wall
    const outerSpots: Array<[number, number, number, 'neem' | 'palm']> = [
      [-355, -240, 1.4, 'palm'],
      [-342, -160, 1.5, 'neem'],
      [-348, -100, 1.25, 'palm'],
      [-355, 118, 1.4, 'neem'],
      [-355, 265, 1.5, 'palm'],
      [-260, 315, 1.45, 'neem'],
      [-170, 305, 1.35, 'palm'],
      [-60, 300, 1.5, 'neem'],
      [40, 295, 1.3, 'palm'],
      [215, 255, 1.45, 'neem'],
      [345, 165, 1.5, 'palm'],
      [335, 80, 1.4, 'neem'],
      [300, -10, 1.45, 'palm'],
      [270, -120, 1.5, 'neem'],
      [210, -210, 1.4, 'palm'],
      [120, -295, 1.5, 'neem'],
      [10, -345, 1.35, 'palm'],
      [-115, -385, 1.45, 'neem'],
      [-230, -415, 1.5, 'palm'],
      [-330, -365, 1.4, 'neem'],
    ];
    outerSpots.forEach(([x, z, s, v]) => addTree(treesGroup, x, z, s, v));
    scene.add(treesGroup);

    // Compound Wall (skip openings at 40ft main entrance z=[26..74] & 24ft west side road z=[-72..-44])
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.86 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.72 });
    const wallGroup = new THREE.Group();
    for (let i = 0; i < PERIMETER_WALL.length; i++) {
      const a = PERIMETER_WALL[i];
      const b = PERIMETER_WALL[(i + 1) % PERIMETER_WALL.length];

      // Skip the 40ft main entrance gap on west edge
      if (i === PERIMETER_WALL.length - 1) continue;

      // Split segment 0 (west wall running north from z=27 to z=-376) around 24ft road z=[-72..-44]
      const segments: Array<[Point2D, Point2D]> =
        i === 0
          ? [
              [{ x: -294, z: 27 }, { x: -294, z: -44 }],
              [{ x: -294, z: -72 }, { x: -294, z: -376 }],
            ]
          : [[a, b]];

      for (const [p1, p2] of segments) {
        const dx = p2.x - p1.x;
        const dz = p2.z - p1.z;
        const len = Math.hypot(dx, dz);
        if (len < 1) continue;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 6.2, 1.8), wallMat);
        wall.position.set((p1.x + p2.x) * 0.5, 3.1, (p1.z + p2.z) * 0.5);
        wall.rotation.y = -Math.atan2(dz, dx);
        wall.castShadow = true;
        wall.receiveShadow = true;
        wallGroup.add(wall);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.7, 2.3), wallCapMat);
        cap.position.set((p1.x + p2.x) * 0.5, 6.45, (p1.z + p2.z) * 0.5);
        cap.rotation.y = -Math.atan2(dz, dx);
        wallGroup.add(cap);
      }

      // Corner pillar
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.2, 3.2), wallMat);
      pillar.position.set(a.x, 4.1, a.z);
      pillar.castShadow = true;
      wallGroup.add(pillar);
    }
    scene.add(wallGroup);

    // Grand Entrance Arch at West 40ft Road
    const archGroup = new THREE.Group();
    const archDarkMat = new THREE.MeshStandardMaterial({
      color: 0x162229,
      roughness: 0.55,
      metalness: 0.25,
    });
    const archGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd9b15f,
      roughness: 0.35,
      metalness: 0.65,
    });

    for (const zOff of [-22, 22]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(7.5, 29, 7.5), archDarkMat);
      col.position.set(0, 14.5, zOff);
      col.castShadow = true;
      archGroup.add(col);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.0, 8.4), archGoldMat);
      trim.position.set(0, 22.5, zOff);
      archGroup.add(trim);

      const base = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.2, 9.2), archGoldMat);
      base.position.set(0, 1.6, zOff);
      archGroup.add(base);
    }

    // Security cabin beside entrance arch
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(10, 9.5, 9),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
    );
    cabin.position.set(-1, 4.75, 31.5);
    cabin.castShadow = true;
    archGroup.add(cabin);
    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 11), archDarkMat);
    cabinRoof.position.set(-1, 9.9, 31.5);
    archGroup.add(cabinRoof);

    // Fascia beam + illuminated sign boards (visible both West entrance & East inside)
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 12.2, 54), archDarkMat);
    beam.position.set(0, 28.5, 0);
    beam.castShadow = true;
    archGroup.add(beam);

    const beamCap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.4, 57), archGoldMat);
    beamCap.position.set(0, 35.1, 0);
    archGroup.add(beamCap);

    const archTex = createArchSignTexture();
    texturesToDispose.push(archTex);
    const archSpotMat = new THREE.MeshStandardMaterial({
      map: archTex,
      emissiveMap: archTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.08,
      roughness: 0.4,
    });
    const signGeo = new THREE.PlaneGeometry(46, 11.2);
    const signWest = new THREE.Mesh(signGeo, archSpotMat);
    signWest.rotation.y = -Math.PI / 2;
    signWest.position.set(-3.55, 28.5, 0);
    const signEast = new THREE.Mesh(signGeo, archSpotMat);
    signEast.rotation.y = Math.PI / 2;
    signEast.position.set(3.55, 28.5, 0);
    archGroup.add(signWest, signEast);

    archGroup.position.set(ENTRANCE_ARCH_POS.x, 0, ENTRANCE_ARCH_POS.z);
    scene.add(archGroup);

    // Solar Street Lights strictly inside Growth Town Phase 2 avenues & parks
    const lampHeads: THREE.MeshStandardMaterial[] = [];
    const glowPools: THREE.MeshBasicMaterial[] = [];
    const glowTex = createGlowPoolTexture();
    texturesToDispose.push(glowTex);
    const lightGroup = new THREE.Group();
    const roadLights: Array<[number, number, number]> = [
      // 40ft main boulevard (inside compound wall)
      [-265, 31, 0],
      [-210, 31, 0],
      [-155, 31, 0],
      [-100, 31, 0],
      [15, 31, 0],
      [75, 31, 0],
      [135, 31, 0],
      [195, 31, 0],
      [240, 31, 0],
      [-235, 69, Math.PI],
      [-175, 69, Math.PI],
      [-120, 69, Math.PI],
      [45, 69, Math.PI],
      [105, 69, Math.PI],
      [165, 69, Math.PI],
      [225, 69, Math.PI],
      // 33ft central spine (staggered both sides)
      [-65, -275, Math.PI / 2],
      [-34, -225, -Math.PI / 2],
      [-65, -180, Math.PI / 2],
      [-34, -130, -Math.PI / 2],
      [-65, -85, Math.PI / 2],
      [-34, -30, -Math.PI / 2],
      [-65, 10, Math.PI / 2],
      [-34, 95, -Math.PI / 2],
      [-65, 135, Math.PI / 2],
      [-34, 175, -Math.PI / 2],
      [-65, 220, Math.PI / 2],
      // NW 24ft roads & stub
      [-255, -273, 0],
      [-190, -251, Math.PI],
      [-125, -273, 0],
      [-80, -251, Math.PI],
      [-249, -315, Math.PI / 2],
      [-227, -345, -Math.PI / 2],
      [-265, -173, 0],
      [-205, -151, Math.PI],
      [-145, -173, 0],
      [-85, -151, Math.PI],
      [-275, -47, Math.PI],
      [-215, -69, 0],
      [-155, -47, Math.PI],
      [-95, -69, 0],
      // SW 24ft vertical roads
      [-253, 105, Math.PI / 2],
      [-231, 155, -Math.PI / 2],
      [-253, 205, Math.PI / 2],
      [-231, 245, -Math.PI / 2],
      [-159, 105, Math.PI / 2],
      [-137, 155, -Math.PI / 2],
      [-159, 205, Math.PI / 2],
      [-137, 238, -Math.PI / 2],
      // NE & East 24ft roads
      [41, -245, Math.PI / 2],
      [63, -205, -Math.PI / 2],
      [-10, -171, 0],
      [45, -149, Math.PI],
      [100, -171, 0],
      [0, -75, 0],
      [60, -53, Math.PI],
      [120, -75, 0],
      [180, -53, Math.PI],
      [5, 156, 0],
      [65, 178, Math.PI],
      [125, 156, 0],
      [185, 178, Math.PI],
      [245, 156, 0],
      [290, 178, Math.PI],
      [100, 205, Math.PI / 2],
      [122, 240, -Math.PI / 2],
      // Park-1 & Park-2 solar garden lights
      [95, -218, 0.7],
      [130, -200, -2.1],
      [150, -145, -1.2],
      [-156, -310, 0],
    ];
    roadLights.forEach(([x, z, ry]) =>
      addSolarStreetLight(lightGroup, x, z, ry, lampHeads, glowPools, glowTex)
    );
    scene.add(lightGroup);

    // Animated Cars & Bikes travelling in and out along the roads
    const traffic = buildTrafficSystem();
    scene.add(traffic.group);

    // Interactive 176 Plots
    const plotRefs = new Map<number, PlotMeshRef>();
    const plotGroup = new THREE.Group();
    const pickableMeshes: THREE.Object3D[] = [];

    for (const p of plotsRef.current) {
      const shape = shapeFromPolygon(p.polygon, 0.85);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 1.5,
        bevelEnabled: true,
        bevelThickness: 0.25,
        bevelSize: 0.22,
        bevelSegments: 1,
      });
      geo.rotateX(-Math.PI / 2);

      const initialHex =
        p.defaultStatus === 'available'
          ? BLOCK_META[p.block].brochureHex
          : STATUS_META[p.defaultStatus].hex;

      const mat = new THREE.MeshStandardMaterial({
        color: initialHex,
        roughness: 0.62,
        metalness: 0.04,
        transparent: true,
        opacity: 0.96,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 0;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { plotId: p.id };
      plotGroup.add(mesh);
      pickableMeshes.push(mesh);

      const edgeGeo = new THREE.EdgesGeometry(geo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
      });
      const edgeLine = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLine.position.y = 0.04;
      mesh.add(edgeLine);

      // Crisp floating plot number badge
      const centroid = polygonCentroid(p.polygon);
      const labelTex = createPlotLabelTexture(p.id, false);
      texturesToDispose.push(labelTex);
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const pt of p.polygon) {
        minX = Math.min(minX, pt.x);
        maxX = Math.max(maxX, pt.x);
        minZ = Math.min(minZ, pt.z);
        maxZ = Math.max(maxZ, pt.z);
      }
      const badgeSize = Math.max(10.5, Math.min(Math.min(maxX - minX, maxZ - minZ) * 0.68, 17.5));
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(badgeSize, badgeSize),
        new THREE.MeshBasicMaterial({
          map: labelTex,
          transparent: true,
          depthWrite: false,
        })
      );
      labelMesh.rotation.x = -Math.PI / 2;
      labelMesh.position.set(centroid.x, 1.92, centroid.z);
      mesh.add(labelMesh);

      plotRefs.set(p.id, {
        id: p.id,
        mesh,
        material: mat,
        edgeLine,
        edgeMaterial: edgeMat,
        labelMesh,
        centroid,
        baseY: 0,
      });
    }
    scene.add(plotGroup);

    // Selection glowing ring
    const ringGeo = new THREE.RingGeometry(11, 14.5, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 2.4;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Dream Home Villa container
    const villaSlot = new THREE.Group();
    scene.add(villaSlot);

    // Smooth camera flight state
    let flyState: {
      startPos: THREE.Vector3;
      endPos: THREE.Vector3;
      startTarget: THREE.Vector3;
      endTarget: THREE.Vector3;
      elapsed: number;
      duration: number;
    } | null = null;

    const startFlyTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
      flyState = {
        startPos: camera.position.clone(),
        endPos: pos.clone(),
        startTarget: controls.target.clone(),
        endTarget: target.clone(),
        elapsed: 0,
        duration: 0.85,
      };
    };

    // Cancel camera flight / autoRotate on user pointer interaction
    const handleControlsStart = () => {
      flyState = null;
      onAutoRotateCancelRef.current();
    };
    controls.addEventListener('start', handleControlsStart);

    // Keyboard & on-screen directional movement state (WASD / Arrow keys / Q-E)
    const keysDown = new Set<string>();
    const padMove = { fwd: false, back: false, left: false, right: false };
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const moveVec = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);

    const isEditableTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (isEditableTarget(ev.target)) return;
      const code = ev.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'KeyQ' ||
        code === 'KeyE' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight'
      ) {
        if (code.startsWith('Arrow')) ev.preventDefault();
        keysDown.add(code);
        flyState = null;
        onAutoRotateCancelRef.current();
      }
    };

    const handleKeyUp = (ev: KeyboardEvent) => {
      keysDown.delete(ev.code);
    };

    const handleWindowBlur = () => {
      keysDown.clear();
      padMove.fwd = false;
      padMove.back = false;
      padMove.left = false;
      padMove.right = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    const setPadMove = (dir: 'fwd' | 'back' | 'left' | 'right', active: boolean) => {
      padMove[dir] = active;
      if (active) {
        flyState = null;
        onAutoRotateCancelRef.current();
      }
    };

    const zoomBy = (factor: number) => {
      flyState = null;
      onAutoRotateCancelRef.current();
      const offset = camera.position.clone().sub(controls.target);
      const nextLen = THREE.MathUtils.clamp(
        offset.length() * factor,
        controls.minDistance,
        controls.maxDistance
      );
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };

    // Pointer raycasting for hover tooltip & click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredId: number | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return {
        localX: ev.clientX - rect.left,
        localY: ev.clientY - rect.top,
      };
    };

    const handlePointerMove = (ev: PointerEvent) => {
      // Skip hover tooltips on touch devices so tapping doesn't leave a sticky card
      if (ev.pointerType === 'touch') return;
      const { localX, localY } = updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.plotId as number;
        hoveredId = id;
        renderer.domElement.style.cursor = 'pointer';
        const plotObj = plotsRef.current.find((p) => p.id === id);
        if (plotObj) {
          setHoverInfo({ plot: plotObj, x: localX, y: localY });
        }
      } else {
        if (hoveredId !== null) {
          hoveredId = null;
          renderer.domElement.style.cursor = 'grab';
          setHoverInfo(null);
        }
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (moved > 6) return; // drag, not click
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.plotId as number;
        onSelectPlotRef.current(id);
      }
    };

    const handlePointerLeave = () => {
      hoveredId = null;
      setHoverInfo(null);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // Resize observer
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();
    let lastYawSent = 999;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (flyState) {
        flyState.elapsed += dt;
        const t = Math.min(flyState.elapsed / flyState.duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(flyState.startPos, flyState.endPos, eased);
        controls.target.lerpVectors(flyState.startTarget, flyState.endTarget, eased);
        if (t >= 1) flyState = null;
      }

      // Smooth ground-plane keyboard / D-pad movement (forward, backward, left, right, Q/E rotate)
      const fwdInput =
        (keysDown.has('KeyW') || keysDown.has('ArrowUp') || padMove.fwd ? 1 : 0) -
        (keysDown.has('KeyS') || keysDown.has('ArrowDown') || padMove.back ? 1 : 0);
      const rightInput =
        (keysDown.has('KeyD') || keysDown.has('ArrowRight') || padMove.right ? 1 : 0) -
        (keysDown.has('KeyA') || keysDown.has('ArrowLeft') || padMove.left ? 1 : 0);
      const rotInput =
        (keysDown.has('KeyQ') ? 1 : 0) - (keysDown.has('KeyE') ? 1 : 0);

      if (fwdInput !== 0 || rightInput !== 0) {
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() < 1e-6) forwardVec.set(0, 0, -1);
        forwardVec.normalize();
        rightVec.crossVectors(forwardVec, upAxis).normalize();

        moveVec
          .set(0, 0, 0)
          .addScaledVector(forwardVec, fwdInput)
          .addScaledVector(rightVec, rightInput);
        if (moveVec.lengthSq() > 1) moveVec.normalize();

        const dist = camera.position.distanceTo(controls.target);
        const baseSpeed = Math.max(85, Math.min(dist * 0.72, 340));
        const boost = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') ? 2.1 : 1;
        const step = baseSpeed * boost * dt;
        moveVec.multiplyScalar(step);

        const nextTargetX = THREE.MathUtils.clamp(controls.target.x + moveVec.x, -1050, 700);
        const nextTargetZ = THREE.MathUtils.clamp(controls.target.z + moveVec.z, -680, 680);
        const appliedX = nextTargetX - controls.target.x;
        const appliedZ = nextTargetZ - controls.target.z;

        controls.target.x += appliedX;
        controls.target.z += appliedZ;
        camera.position.x += appliedX;
        camera.position.z += appliedZ;
      }

      if (rotInput !== 0) {
        const angle = rotInput * 1.35 * dt;
        const ox = camera.position.x - controls.target.x;
        const oz = camera.position.z - controls.target.z;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        camera.position.x = controls.target.x + ox * cos - oz * sin;
        camera.position.z = controls.target.z + ox * sin + oz * cos;
      }

      controls.update();

      // Update subtle hover / selection lift + pulsing ring
      const selId = selectedIdRef.current;
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
      plotRefs.forEach((ref) => {
        const isSel = ref.id === selId;
        const isHov = ref.id === hoveredId;
        const targetY = isSel ? 2.4 : isHov ? 1.25 : 0;
        ref.mesh.position.y += (targetY - ref.mesh.position.y) * Math.min(dt * 12, 1);
      });

      if (selId !== null) {
        const ref = plotRefs.get(selId);
        if (ref) {
          selectionRing.visible = true;
          selectionRing.position.set(ref.centroid.x, ref.mesh.position.y + 2.1, ref.centroid.z);
          const s = 1 + pulse * 0.22;
          selectionRing.scale.set(s, s, s);
        }
      } else {
        selectionRing.visible = false;
      }

      // Update moving cars & bikes along roads
      traffic.update(dt);

      // Report compass yaw gently
      if (onYawChangeRef.current) {
        const dx = camera.position.x - controls.target.x;
        const dz = camera.position.z - controls.target.z;
        const yawDeg = (Math.atan2(dx, dz) * 180) / Math.PI;
        if (Math.abs(yawDeg - lastYawSent) > 0.8) {
          lastYawSent = yawDeg;
          onYawChangeRef.current(yawDeg);
        }
      }

      // Keep sky dome centered on camera so far-plane never clips sky into black void
      skyDome.position.set(camera.position.x, 0, camera.position.z);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    sceneCtxRef.current = {
      scene,
      camera,
      renderer,
      controls,
      skyMat,
      sunLight,
      hemiLight,
      rimLight,
      lampHeads,
      glowPools,
      archSpotMat,
      plotRefs,
      selectionRing,
      villaSlot,
      groundMat,
      traffic,
      startFlyTo,
      setPadMove,
      zoomBy,
      texturesToDispose,
    };

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      controls.removeEventListener('start', handleControlsStart);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      sceneCtxRef.current = null;
    };
  }, []);

  // Reactive: autoRotate
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  // Reactive: 1-finger / left-drag mode (Rotate vs Move across ground for phone POV)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    if (pointerMode === 'move') {
      ctx.controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      ctx.controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
    } else {
      ctx.controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      ctx.controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [pointerMode]);

  // Reactive: Graphics quality
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.renderer.shadowMap.enabled = effectiveHighQuality;
    ctx.sunLight.castShadow = effectiveHighQuality;
    ctx.renderer.setPixelRatio(
      effectiveHighQuality ? Math.min(window.devicePixelRatio || 1, 2) : 1
    );
  }, [effectiveHighQuality]);

  // Reactive: Day / Evening lighting
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    const isEve = lightingMode === 'evening';
    const nextSky = createSkyTexture(lightingMode);
    if (ctx.skyMat.map) ctx.skyMat.map.dispose();
    ctx.skyMat.map = nextSky;
    ctx.skyMat.needsUpdate = true;

    ctx.scene.background = new THREE.Color(isEve ? 0x2b3161 : 0xcfe6fa);
    ctx.scene.fog = new THREE.FogExp2(isEve ? 0x3b2c43 : 0xd9e8f2, isEve ? 0.00052 : 0.00042);
    ctx.hemiLight.color.setHex(isEve ? 0x8f74a8 : 0xdff0ff);
    ctx.hemiLight.groundColor.setHex(isEve ? 0x2d2a32 : 0x6b7f55);
    ctx.hemiLight.intensity = isEve ? 0.58 : 1.05;

    ctx.sunLight.color.setHex(isEve ? 0xffa666 : 0xfff4de);
    ctx.sunLight.intensity = isEve ? 0.92 : 1.55;
    ctx.sunLight.position.set(isEve ? -420 : -260, isEve ? 115 : 420, isEve ? -80 : 280);

    ctx.rimLight.intensity = isEve ? 0.25 : 0.38;
    ctx.renderer.toneMappingExposure = isEve ? 0.98 : 1.06;
    ctx.groundMat.color.setHex(isEve ? 0x6d7569 : 0xffffff);

    ctx.lampHeads.forEach((m) => {
      m.emissiveIntensity = isEve ? 4.2 : 0;
    });
    ctx.glowPools.forEach((m) => {
      m.opacity = isEve ? 0.72 : 0;
    });
    ctx.archSpotMat.emissiveIntensity = isEve ? 0.85 : 0.08;
    ctx.traffic.setEvening(isEve);
  }, [lightingMode]);

  // Reactive: Plot colors (status vs block), filter dimming, selection highlight
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    for (const p of plots) {
      const ref = ctx.plotRefs.get(p.id);
      if (!ref) continue;
      const isMatch = matchedIds.has(p.id);
      const isSel = p.id === selectedPlotId;

      // In 'status' mode: available plots use their brochure block colors (Premium, A, B, C),
      // booked plots are amber, and sold plots are grey.
      // In 'block' mode: every plot shows its brochure block color.
      const baseHex =
        colorMode === 'block' || p.status === 'available'
          ? BLOCK_META[p.block].brochureHex
          : STATUS_META[p.status].hex;

      const rimHex =
        colorMode === 'block' || p.status === 'available'
          ? BLOCK_META[p.block].rimHex
          : p.status === 'sold'
          ? 0x64748b
          : 0xffffff;

      ref.material.color.setHex(baseHex);
      if (isSel) {
        ref.material.emissive.setHex(0xf59e0b);
        ref.material.emissiveIntensity = 0.22;
        ref.material.opacity = 1;
        ref.edgeMaterial.color.setHex(0xfef08a);
        ref.edgeMaterial.opacity = 1;
      } else if (isMatch) {
        ref.material.emissive.setHex(0x000000);
        ref.material.emissiveIntensity = 0;
        ref.material.opacity =
          colorMode === 'status' && p.status === 'sold'
            ? 0.86
            : lightingMode === 'evening'
            ? 0.96
            : 0.98;
        ref.edgeMaterial.color.setHex(rimHex);
        ref.edgeMaterial.opacity = colorMode === 'status' && p.status === 'sold' ? 0.5 : 0.88;
      } else {
        // Softly ghost non-matching plots so matching plots jump out
        ref.material.color.lerp(new THREE.Color(0xcbd5e1), 0.72);
        ref.material.emissive.setHex(0x000000);
        ref.material.emissiveIntensity = 0;
        ref.material.opacity = 0.34;
        ref.edgeMaterial.color.setHex(0x94a3b8);
        ref.edgeMaterial.opacity = 0.25;
      }

      const lMat = ref.labelMesh.material as THREE.MeshBasicMaterial;
      lMat.opacity = isSel
        ? 1
        : isMatch
        ? colorMode === 'status' && p.status === 'sold'
          ? 0.62
          : 0.98
        : 0.25;
    }
  }, [plots, matchedIds, selectedPlotId, colorMode, lightingMode]);

  // Reactive: Camera view presets
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    if (viewMode === 'aerial') {
      ctx.startFlyTo(
        new THREE.Vector3(-290, 440, 490),
        new THREE.Vector3(-75, 0, -25)
      );
    } else if (viewMode === 'top') {
      ctx.startFlyTo(
        new THREE.Vector3(-165, 920, -30),
        new THREE.Vector3(-165, 0, -30)
      );
    } else if (viewMode === 'entrance') {
      ctx.startFlyTo(
        new THREE.Vector3(ENTRANCE_ARCH_POS.x - 125, 34, ENTRANCE_ARCH_POS.z + 14),
        new THREE.Vector3(ENTRANCE_ARCH_POS.x + 180, 12, ENTRANCE_ARCH_POS.z)
      );
    }
  }, [viewMode, viewTrigger]);

  // Reactive: Fly to selected plot
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || selectedPlotId === null) return;
    const ref = ctx.plotRefs.get(selectedPlotId);
    if (!ref) return;
    const { x, z } = ref.centroid;
    ctx.startFlyTo(new THREE.Vector3(x - 42, 92, z + 112), new THREE.Vector3(x, 2, z));
  }, [selectedPlotId]);

  // Reactive: Dream Home sample villa preview on selected plot
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    while (ctx.villaSlot.children.length > 0) {
      const child = ctx.villaSlot.children[0];
      ctx.villaSlot.remove(child);
    }

    if (showDreamHome && selectedPlotId !== null) {
      const plot = plots.find((p) => p.id === selectedPlotId);
      if (plot) {
        const villa = buildDreamVilla(plot, lightingMode === 'evening');
        ctx.villaSlot.add(villa);
      }
    }
  }, [showDreamHome, selectedPlotId, lightingMode, plots]);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
        <p className="font-semibold text-slate-900">{webglError}</p>
        <img
          src="/brochure.jpg"
          alt="Growth Town Phase 2 Brochure Layout"
          className="mt-4 max-h-[380px] rounded-xl border border-slate-200 object-contain shadow-sm"
        />
      </div>
    );
  }

  const padBind = (dir: 'fwd' | 'back' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      sceneCtxRef.current?.setPadMove(dir, true);
    },
    onPointerUp: () => sceneCtxRef.current?.setPadMove(dir, false),
    onPointerCancel: () => sceneCtxRef.current?.setPadMove(dir, false),
    onPointerLeave: () => sceneCtxRef.current?.setPadMove(dir, false),
  });

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#d9e8f2] shadow-sm">
      <div ref={containerRef} className="h-full w-full touch-none" />

      {/* Mobile: minimal 1-finger Rotate / Move pill in bottom-left */}
      <div
        className="pointer-events-auto absolute bottom-3 left-3 z-10 flex select-none items-center gap-0.5 rounded-full border border-white/70 bg-white/92 p-0.5 shadow-md backdrop-blur-md sm:hidden"
        style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      >
        <button
          type="button"
          onClick={() => setPointerMode('rotate')}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition ${
            pointerMode === 'rotate'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600'
          }`}
          title="1-finger rotates"
        >
          <Rotate3d className="h-3.5 w-3.5" />
          Rotate
        </button>
        <button
          type="button"
          onClick={() => setPointerMode('move')}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition ${
            pointerMode === 'move'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600'
          }`}
          title="1-finger moves across map"
        >
          <Hand className="h-3.5 w-3.5" />
          Move
        </button>
      </div>

      {/* Mobile: collapsible D-Pad + Zoom popover (starts collapsed so map stays clear!) */}
      <div
        className="pointer-events-auto absolute right-3 bottom-3 z-10 flex select-none flex-col items-end gap-1.5 sm:hidden"
        style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      >
        {padOpen && (
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/75 bg-white/92 p-2 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => sceneCtxRef.current?.zoomBy(0.78)}
                aria-label="Zoom in"
                className="flex h-8 w-10 touch-none items-center justify-center rounded-lg bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => sceneCtxRef.current?.zoomBy(1.28)}
                aria-label="Zoom out"
                className="flex h-8 w-10 touch-none items-center justify-center rounded-lg bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1" aria-label="Camera move pad">
              <div />
              <button
                type="button"
                aria-label="Move forward"
                className="flex h-9 w-9 touch-none items-center justify-center rounded-xl bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
                {...padBind('fwd')}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move left"
                className="flex h-9 w-9 touch-none items-center justify-center rounded-xl bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
                {...padBind('left')}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Move backward"
                className="flex h-9 w-9 touch-none items-center justify-center rounded-xl bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
                {...padBind('back')}
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Move right"
                className="flex h-9 w-9 touch-none items-center justify-center rounded-xl bg-slate-100 text-slate-800 active:bg-slate-900 active:text-white"
                {...padBind('right')}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setPadOpen((v) => !v)}
          aria-label={padOpen ? 'Hide move pad' : 'Show move pad and zoom'}
          title={padOpen ? 'Hide controls' : 'Move pad & zoom'}
          className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition active:scale-95 ${
            padOpen
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-white/70 bg-white/92 text-slate-800'
          }`}
        >
          {padOpen ? <X className="h-4 w-4" /> : <Move className="h-4 w-4" />}
        </button>
      </div>

      {/* Desktop: compact Move Pad + Rotate/Move Toggle + Zoom right above bottom-right legend */}
      <div
        className="pointer-events-auto absolute right-3 bottom-13 z-10 hidden select-none flex-col items-end gap-1.5 sm:flex"
        style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
        aria-label="Camera navigation controls"
      >
        <div className="flex items-center gap-1 rounded-xl border border-white/70 bg-white/90 p-1 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => setPointerMode('rotate')}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
              pointerMode === 'rotate'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Left-drag rotates"
          >
            <Rotate3d className="h-3.5 w-3.5" />
            Rotate
          </button>
          <button
            type="button"
            onClick={() => setPointerMode('move')}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
              pointerMode === 'move'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            title="Left-drag moves across the layout"
          >
            <Hand className="h-3.5 w-3.5" />
            Move
          </button>
          <div className="mx-0.5 h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={() => sceneCtxRef.current?.zoomBy(0.78)}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sceneCtxRef.current?.zoomBy(1.28)}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white active:scale-95"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className="grid grid-cols-3 gap-1 rounded-2xl border border-white/70 bg-white/90 p-1.5 shadow-md backdrop-blur-md"
          aria-label="Camera move pad"
        >
          <div />
          <button
            type="button"
            title="Move forward (W / ↑)"
            aria-label="Move forward"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 transition hover:bg-slate-900 hover:text-white active:scale-95"
            {...padBind('fwd')}
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <div />
          <button
            type="button"
            title="Move left (A / ←)"
            aria-label="Move left"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 transition hover:bg-slate-900 hover:text-white active:scale-95"
            {...padBind('left')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Move backward (S / ↓)"
            aria-label="Move backward"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 transition hover:bg-slate-900 hover:text-white active:scale-95"
            {...padBind('back')}
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Move right (D / →)"
            aria-label="Move right"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-800 transition hover:bg-slate-900 hover:text-white active:scale-95"
            {...padBind('right')}
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hoverInfo && (
        <div
          className="pointer-events-none absolute z-20 min-w-[170px] -translate-x-1/2 -translate-y-full rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur-md"
          style={{
            left: Math.min(Math.max(hoverInfo.x, 95), (containerRef.current?.clientWidth || 600) - 95),
            top: Math.max(hoverInfo.y - 12, 68),
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900">Plot #{hoverInfo.plot.id}</span>
            <span
              className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_META[hoverInfo.plot.status].pillClass}`}
            >
              {STATUS_META[hoverInfo.plot.status].label}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: BLOCK_META[hoverInfo.plot.block].swatch }}
            />
            <span>{BLOCK_META[hoverInfo.plot.block].shortLabel}</span>
            <span>·</span>
            <span>{hoverInfo.plot.facing} facing</span>
          </div>
          <div className="mt-1 flex items-center justify-between font-semibold text-slate-800">
            <span>{hoverInfo.plot.areaSqFt.toLocaleString('en-IN')} sq.ft</span>
            <span className="text-emerald-700">{formatLakhs(hoverInfo.plot.totalPrice)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
