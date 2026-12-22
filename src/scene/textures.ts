import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createAsphaltTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#272a30';
  ctx.fillRect(0, 0, 256, 256);

  // subtle aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture(baseHex = '#5f8f47'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? 'rgba(130, 185, 86, 0.22)' : 'rgba(54, 88, 36, 0.22)';
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlotLabelTexture(
  plotId: number,
  isDarkBg = false
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Crisp circular pill background for sharp readability on dark & grey plots
  ctx.fillStyle = isDarkBg ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.3)' : 'rgba(15,23,42,0.24)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = isDarkBg ? '#ffffff' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = plotId >= 100 ? 34 : 40;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Inter", system-ui, sans-serif`;
  ctx.fillText(String(plotId), 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRoadTextTexture(text: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 96);
  ctx.clearRect(0, 0, 512, 96);

  ctx.font = '800 36px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 4;
  ctx.fillText(text, 256, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createZoneLabelTexture(
  title: string,
  subtitle?: string,
  textColor = '#ffffff'
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 160);
  ctx.clearRect(0, 0, 512, 160);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = textColor;
  ctx.font = '800 50px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.fillText(title, 256, subtitle ? 64 : 84);

  if (subtitle) {
    ctx.shadowBlur = 6;
    ctx.font = '600 24px "Inter", system-ui, sans-serif';
    ctx.fillStyle = textColor === '#ffffff' ? 'rgba(255,255,255,0.88)' : 'rgba(30,41,59,0.85)';
    ctx.fillText(subtitle, 256, 118);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createArchSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 256);

  // Rich slate-emerald architectural fascia
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#0f1f24');
  grad.addColorStop(0.5, '#133530');
  grad.addColorStop(1, '#0f1f24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Gold accent border
  ctx.strokeStyle = '#d4af5f';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 988, 220);

  // Brand chevron emblem
  ctx.fillStyle = '#e8c475';
  ctx.beginPath();
  ctx.moveTo(512, 34);
  ctx.lineTo(548, 72);
  ctx.lineTo(532, 72);
  ctx.lineTo(512, 50);
  ctx.lineTo(492, 72);
  ctx.lineTo(476, 72);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 76px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.fillText('GROWTH TOWN', 512, 126);

  ctx.fillStyle = '#e8c475';
  ctx.font = '700 32px "Inter", system-ui, sans-serif';
  ctx.fillText('PHASE 2  ·  NEAR PADALAM JUNCTION', 512, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSkyTexture(mode: 'day' | 'evening'): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(32, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (mode === 'day') {
    grad.addColorStop(0.0, '#4f8fe3');
    grad.addColorStop(0.32, '#8cc0f4');
    grad.addColorStop(0.54, '#cfe6fa');
    grad.addColorStop(0.68, '#e8f1e6');
    grad.addColorStop(1.0, '#c8d6bd');
  } else {
    grad.addColorStop(0.0, '#131d3d');
    grad.addColorStop(0.28, '#2b3161');
    grad.addColorStop(0.46, '#874863');
    grad.addColorStop(0.58, '#e38d58');
    grad.addColorStop(0.66, '#f6be73');
    grad.addColorStop(1.0, '#2a2e38');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowPoolTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 224, 140, 0.95)');
  grad.addColorStop(0.32, 'rgba(255, 200, 95, 0.55)');
  grad.addColorStop(0.7, 'rgba(255, 180, 70, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Precast interlocking concrete RE (Reinforced Earth) retaining wall texture for NHAI flyover ramps */
export function createRetainingWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#c4c0b7';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concrete mottling
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 175 + Math.floor(Math.random() * 42);
    ctx.fillStyle = `rgba(${s}, ${s - 2}, ${s - 7}, 0.25)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Cruciform precast RE panel seams
  const rows = 4;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  ctx.strokeStyle = 'rgba(72, 74, 72, 0.48)';
  ctx.lineWidth = 2.5;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();

    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = 0; c <= cols; c++) {
      const x = c * cw + offset;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rh);
      ctx.stroke();
    }
  }

  // Subtle top-shadow weathering strip
  const shade = ctx.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, 'rgba(30, 34, 38, 0.16)');
  shade.addColorStop(0.18, 'rgba(30, 34, 38, 0)');
  shade.addColorStop(0.86, 'rgba(55, 48, 36, 0.08)');
  shade.addColorStop(1, 'rgba(42, 36, 28, 0.22)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Authentic Indian NHAI green overhead highway direction gantry sign texture */
export function createHighwayGantryTexture(
  primary: string,
  secondary: string
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(1024, 224);
  ctx.fillStyle = '#0e5a3b';
  ctx.fillRect(0, 0, 1024, 224);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 196);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
  ctx.fillText(primary, 512, 84);

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 32px "Inter", system-ui, sans-serif';
  ctx.fillText(secondary, 512, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
