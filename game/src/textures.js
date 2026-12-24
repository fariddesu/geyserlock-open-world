// Procedural CanvasTexture generators for GEYSERLOCK (zero external assets, zero flat surfaces).
import * as THREE from '../vendor/three.min.js';
import { createRng } from './config.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function createTerrainDetailTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = createRng(401);
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, 512, 512);

  // Mineral strata ribbons & granular rock speckles
  for (let i = 0; i < 42; i++) {
    const y = rng() * 512;
    const h = 6 + rng() * 20;
    const v = Math.floor(195 + rng() * 50);
    ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.22)`;
    ctx.fillRect(0, y, 512, h);
  }
  for (let i = 0; i < 4200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 1 + rng() * 2.8;
    const shade = rng() > 0.5 ? 255 : 135;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
    ctx.fillRect(x, y, r, r);
  }
  // Fine sinter cracks
  ctx.strokeStyle = 'rgba(110, 102, 92, 0.22)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 55; i++) {
    let x = rng() * 512;
    let y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 38;
      y += (rng() - 0.5) * 38;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPrismPoolTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;
  const rng = createRng(902);

  // Vivid Grand-Prismatic concentric bacterial mat & silica terrace rings
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 250);
  grad.addColorStop(0.0, '#004b87');
  grad.addColorStop(0.24, '#008ec2');
  grad.addColorStop(0.46, '#00d4e0');
  grad.addColorStop(0.60, '#2be0b8');
  grad.addColorStop(0.71, '#f4c41c');
  grad.addColorStop(0.83, '#df6822');
  grad.addColorStop(0.93, '#a94822');
  grad.addColorStop(1.0, 'rgba(235,220,185,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Radial mineral channels & ripple caustics
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + (rng() - 0.5) * 0.08;
    const r0 = 135 + rng() * 35;
    const r1 = 225 + rng() * 22;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 118, 0.34)' : 'rgba(130, 42, 16, 0.28)';
    ctx.lineWidth = 2 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + 0.05) * r1, cy + Math.sin(a + 0.05) * r1);
    ctx.stroke();
  }
  for (let i = 0; i < 28; i++) {
    const rr = 34 + i * 7.2;
    ctx.strokeStyle = rr < 150 ? 'rgba(210, 255, 255, 0.22)' : 'rgba(255, 232, 175, 0.2)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodPlankTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rng = createRng(707);
  ctx.fillStyle = '#9c7148';
  ctx.fillRect(0, 0, 256, 256);

  const planks = 8;
  const ph = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const delta = Math.floor((rng() - 0.5) * 28);
    ctx.fillStyle = `rgb(${156 + delta},${112 + delta},${72 + Math.floor(delta * 0.7)})`;
    ctx.fillRect(0, y + 1, 256, ph - 2);
    ctx.fillStyle = '#4e3520';
    ctx.fillRect(0, y, 256, 2);
    // Grain streaks
    for (let g = 0; g < 16; g++) {
      ctx.fillStyle = 'rgba(72,46,24,0.18)';
      ctx.fillRect(0, y + 3 + rng() * (ph - 6), 256, 1.3);
    }
    // Bolt heads
    ctx.fillStyle = '#333942';
    ctx.fillRect(14, y + ph * 0.45, 4, 4);
    ctx.fillRect(236, y + ph * 0.45, 4, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBasaltTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rng = createRng(512);
  ctx.fillStyle = '#535863';
  ctx.fillRect(0, 0, 256, 256);

  // Columnar basalt vertical joints + warm mineral staining
  for (let x = 0; x < 256; x += 24) {
    const shade = 72 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 10})`;
    ctx.fillRect(x, 0, 22, 256);
    ctx.fillStyle = '#2d3139';
    ctx.fillRect(x + 22, 0, 2, 256);
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = rng() > 0.65 ? 'rgba(218, 168, 86, 0.16)' : 'rgba(25, 28, 35, 0.22)';
    ctx.fillRect(rng() * 256, rng() * 256, 18 + rng() * 30, 4 + rng() * 14);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardStripeTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffd21f';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#1b222c';
  for (let i = -256; i < 512; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i + 24 + 256, 256);
    ctx.lineTo(i + 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCopperRibTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c26f3e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(255, 215, 165, 0.25)';
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = 'rgba(65, 36, 20, 0.35)';
    ctx.fillRect(0, y + 28, 256, 4);
  }
  // Verdigris patina accents
  ctx.fillStyle = 'rgba(56, 186, 174, 0.26)';
  for (let x = 0; x < 256; x += 64) {
    ctx.fillRect(x + 8, 0, 12, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSteamPuffTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.45, 'rgba(240, 250, 255, 0.72)');
  g.addColorStop(0.8, 'rgba(210, 236, 248, 0.25)');
  g.addColorStop(1.0, 'rgba(200, 230, 245, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture() {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  const rng = createRng(2026);

  // Bright crisp alpine daylight sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#145aa2');
  grad.addColorStop(0.24, '#297ecc');
  grad.addColorStop(0.46, '#65b4ea');
  grad.addColorStop(0.58, '#bce2f7');
  grad.addColorStop(0.67, '#eef2e8');
  grad.addColorStop(1.0, '#c2d3de');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Warm upper-left sun glow
  const sunG = ctx.createRadialGradient(240, 118, 10, 240, 118, 130);
  sunG.addColorStop(0.0, 'rgba(255, 252, 232, 0.92)');
  sunG.addColorStop(0.3, 'rgba(255, 244, 198, 0.36)');
  sunG.addColorStop(1.0, 'rgba(255, 244, 198, 0.0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(90, 0, 300, 260);

  // Soft feathered horizontal alpine cumulus cloud banks (no flat cutout discs!)
  for (let i = 0; i < 44; i++) {
    const cx = rng() * 1024;
    const cy = 128 + rng() * 115;
    const w = 44 + rng() * 82;
    const h = 7 + rng() * 11;
    for (let k = -2; k <= 2; k++) {
      const px = cx + k * w * 0.24;
      const py = cy - (2 - Math.abs(k)) * 2.2;
      const pr = w * (0.42 - Math.abs(k) * 0.06);
      const cg = ctx.createRadialGradient(px, py, 1, px, py, pr);
      cg.addColorStop(0.0, 'rgba(255, 255, 255, 0.46)');
      cg.addColorStop(0.55, 'rgba(244, 250, 255, 0.22)');
      cg.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1.0, h / Math.max(12, pr));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextures() {
  return {
    terrainDetail: createTerrainDetailTexture(),
    prismPool: createPrismPoolTexture(),
    woodPlank: createWoodPlankTexture(),
    basalt: createBasaltTexture(),
    hazard: createHazardStripeTexture(),
    copper: createCopperRibTexture(),
    steamPuff: createSteamPuffTexture(),
    skyDome: createSkyDomeTexture(),
  };
}
