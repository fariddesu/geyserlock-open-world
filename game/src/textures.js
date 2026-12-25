// High-craft procedural CanvasTexture generators for GEYSERLOCK v2 (zero external assets).
import * as THREE from '../vendor/three.min.js';
import { createRng } from './config.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// Hash-based smooth value noise for seamless organic mineral, bark, and cloud detail
function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function tileNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function tileFbm(u, v, basePeriod, seed) {
  let sum = 0;
  let amp = 0.52;
  let p = basePeriod;
  for (let o = 0; o < 4; o++) {
    sum += tileNoise(u * p, v * p, p, seed + o * 31) * amp;
    p *= 2;
    amp *= 0.5;
  }
  return sum;
}

export function createTerrainDetailTexture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Seamless organic micro-rock & travertine surface grain (zero checkerboard or banding)
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm(u, v, 8, 401);
      const fine = tileFbm(u, v, 24, 913);
      const val = Math.max(0, Math.min(255, Math.round(118 + n * 86 + (fine - 0.5) * 44)));
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = 8;
  return tex;
}

export function createPrismPoolTexture() {
  const size = 1024;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Sharp, terraced Grand-Prismatic mineral rings + sunlit water caustics (no blurry watercolor bleed!)
  for (let py = 0; py < size; py++) {
    const dy = (py - cy) / (size * 0.48);
    for (let px = 0; px < size; px++) {
      const dx = (px - cx) / (size * 0.48);
      const r0 = Math.hypot(dx, dy);
      if (r0 > 1.04) continue;
      const ang = Math.atan2(dy, dx);

      // Organic scalloped travertine terrace contour edge
      const wobble =
        0.026 * Math.sin(ang * 7 + 0.4) +
        0.015 * Math.cos(ang * 13 - 0.8) +
        0.022 * (tileFbm(px / size, py / size, 10, 777) - 0.5);
      const r = r0 + wobble;
      const fine = tileFbm(px / size, py / size, 28, 319);
      const vein = Math.pow(Math.abs(Math.sin(ang * 24 + fine * 5.2)), 6);

      let R = 0;
      let G = 0;
      let B = 0;
      let A = 255;

      if (r < 0.34) {
        // Deep volcanic sapphire-cobalt caldera vent core
        const t = r / 0.34;
        const caustic = Math.max(0, Math.sin(r * 42 + fine * 9) * 0.14);
        R = 2 + t * 10 + caustic * 35;
        G = 66 + t * 72 + caustic * 60;
        B = 128 + t * 62 + caustic * 45;
      } else if (r < 0.56) {
        // Vivid electric turquoise mineral pool with crisp caustic filaments
        const t = (r - 0.34) / 0.22;
        const caustic = Math.pow(Math.max(0, Math.sin(r * 58 + fine * 12)), 4) * 38;
        R = 12 + t * 24 + caustic;
        G = 178 + t * 38 + caustic;
        B = 204 + t * 22 + caustic * 0.6;
      } else if (r < 0.615) {
        // Sharp ivory-white calcified silica shelf rim (crisp edge between water & bacterial mat!)
        const ledge = 0.88 + fine * 0.18;
        R = 242 * ledge;
        G = 232 * ledge;
        B = 200 * ledge;
      } else if (r < 0.755) {
        // Crisp vivid turmeric/saffron thermophile shelf with radial mineral streamlets
        const shelfStep = Math.floor(((r - 0.615) / 0.14) * 3) / 3;
        const shade = 0.86 + fine * 0.24 - vein * 0.18;
        R = (246 - shelfStep * 12) * shade;
        G = (196 - shelfStep * 28) * shade;
        B = (20 + shelfStep * 10) * shade;
      } else if (r < 0.90) {
        // Rich textured burnt-sienna / copper-ochre travertine terrace with stepped ribs
        const t = (r - 0.755) / 0.145;
        const stepRib = Math.abs(Math.sin(t * Math.PI * 4 + fine * 2.5)) > 0.88 ? 1.16 : 0.94;
        const shade = (0.82 + fine * 0.28) * stepRib - vein * 0.14;
        R = (212 - t * 38) * shade;
        G = (92 - t * 22) * shade;
        B = (30 + t * 14) * shade;
      } else if (r < 0.985) {
        // Sun-baked pale travertine crust transition
        const t = (r - 0.90) / 0.085;
        const shade = 0.86 + fine * 0.22;
        R = 228 * shade;
        G = 208 * shade;
        B = 164 * shade;
        A = Math.round((1 - t * t) * 255);
      } else {
        A = 0;
      }

      const idx = (py * size + px) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(R)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(G)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(B)));
      d[idx + 3] = A;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createWoodPlankTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = createRng(707);
  ctx.fillStyle = '#8b5f3c';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 10;
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const delta = Math.floor((rng() - 0.5) * 32);
    ctx.fillStyle = `rgb(${152 + delta},${104 + Math.floor(delta * 0.8)},${64 + Math.floor(delta * 0.6)})`;
    ctx.fillRect(0, y + 2, 512, ph - 4);

    // Sunlit top bevel & dark seam groove
    ctx.fillStyle = 'rgba(245, 210, 165, 0.22)';
    ctx.fillRect(0, y + 2, 512, 3);
    ctx.fillStyle = '#3d2716';
    ctx.fillRect(0, y, 512, 3);

    // Rich cedar grain streaks & occasional wood knot
    for (let g = 0; g < 26; g++) {
      ctx.fillStyle = g % 3 === 0 ? 'rgba(62, 38, 18, 0.24)' : 'rgba(215, 172, 120, 0.14)';
      ctx.fillRect(0, y + 5 + rng() * (ph - 10), 512, 1.5 + rng() * 1.5);
    }
    if (rng() > 0.45) {
      const kx = 60 + rng() * 390;
      const ky = y + ph * 0.5;
      ctx.strokeStyle = 'rgba(58, 34, 16, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Iron bolt heads with washer rings
    for (const bx of [22, 256, 486]) {
      ctx.fillStyle = '#2d333b';
      ctx.beginPath();
      ctx.arc(bx, y + ph * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7e8894';
      ctx.beginPath();
      ctx.arc(bx - 1, y + ph * 0.5 - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPineBarkTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rng = createRng(1609);
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(0, 0, 256, 256);

  // Furrowed lodgepole/ponderosa bark plates
  for (let i = 0; i < 160; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const w = 6 + rng() * 14;
    const h = 24 + rng() * 58;
    const tone = Math.floor(rng() * 36);
    ctx.fillStyle = `rgb(${84 + tone},${52 + Math.floor(tone * 0.7)},${34 + Math.floor(tone * 0.5)})`;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(28, 16, 10, 0.55)';
    ctx.fillRect(x + w - 2, y, 2.5, h);
  }
  // Subtle pale sage lichen flecks
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = 'rgba(135, 162, 118, 0.25)';
    ctx.fillRect(rng() * 256, rng() * 256, 5 + rng() * 8, 4 + rng() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPineNeedleTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rng = createRng(2305);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#3a8652');
  grad.addColorStop(0.5, '#256440');
  grad.addColorStop(1.0, '#143c2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp dappled sunlit pine needle clusters
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const len = 10 + rng() * 18;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.1;
    ctx.strokeStyle =
      rng() > 0.55 ? 'rgba(104, 186, 106, 0.36)' : rng() > 0.3 ? 'rgba(22, 66, 44, 0.44)' : 'rgba(56, 134, 82, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBasaltTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rng = createRng(512);
  ctx.fillStyle = '#5b606c';
  ctx.fillRect(0, 0, 512, 512);

  // Fractured volcanic basalt columns with sunlit bevels and warm ochre mineral veins
  for (let x = 0; x < 512; x += 36) {
    const shade = 78 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 11})`;
    ctx.fillRect(x + 2, 0, 32, 512);
    ctx.fillStyle = 'rgba(210, 224, 240, 0.16)';
    ctx.fillRect(x + 3, 0, 4, 512);
    ctx.fillStyle = '#2c303a';
    ctx.fillRect(x, 0, 3, 512);

    // Cross-fractures along column
    for (let y = 24; y < 512; y += 52 + Math.floor(rng() * 48)) {
      ctx.fillStyle = 'rgba(30, 34, 42, 0.55)';
      ctx.fillRect(x, y, 36, 3);
      ctx.fillStyle = 'rgba(218, 178, 114, 0.16)';
      ctx.fillRect(x + 2, y + 3, 32, 4);
    }
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = rng() > 0.6 ? 'rgba(214, 152, 74, 0.18)' : 'rgba(26, 30, 38, 0.24)';
    ctx.fillRect(rng() * 512, rng() * 512, 16 + rng() * 34, 4 + rng() * 14);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createRoverBodyTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  // Rich canary-amber expedition enamel with crisp panel seams, rivets, and survey stripe
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#ffd93b');
  grad.addColorStop(0.55, '#f6be16');
  grad.addColorStop(1.0, '#db9b0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp ivory + teal + charcoal expedition racing/survey stripe along mid-hull
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 212, 512, 46);
  ctx.fillStyle = '#00b4c8';
  ctx.fillRect(0, 258, 512, 18);
  ctx.fillStyle = '#1f2833';
  ctx.fillRect(0, 276, 512, 10);

  // Stenciled expedition badge & unit code
  ctx.fillStyle = '#14222e';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText('GEYSERLOCK // 06', 44, 246);

  // Recessed armored panel seams, cooling louvers, and corner rivets
  ctx.strokeStyle = 'rgba(40, 32, 12, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 178);
  ctx.strokeRect(18, 304, 476, 188);

  // Cooling vent louvers
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = '#222b34';
    ctx.fillRect(360, 44 + i * 20, 106, 9);
    ctx.fillStyle = 'rgba(255, 245, 195, 0.35)';
    ctx.fillRect(360, 53 + i * 20, 106, 2);
  }
  for (const rx of [32, 256, 480]) {
    for (const ry of [32, 182, 318, 478]) {
      ctx.fillStyle = '#333b44';
      ctx.beginPath();
      ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createParkaTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  // Rich crimson weatherproof expedition shell with quilted baffles & high-vis reflective bands
  ctx.fillStyle = '#d92638';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#a81928';
  for (let y = 32; y < 256; y += 36) {
    ctx.fillRect(0, y, 256, 4);
  }
  // High-vis silver-gold expedition chest stripe & dark utility zipper
  ctx.fillStyle = '#ffd21f';
  ctx.fillRect(0, 134, 256, 16);
  ctx.fillStyle = '#f4f8fc';
  ctx.fillRect(0, 150, 256, 8);
  ctx.fillStyle = '#1e262e';
  ctx.fillRect(123, 0, 10, 256);
  // Chest pocket trim
  ctx.fillStyle = '#252f3a';
  ctx.fillRect(46, 68, 46, 36);
  ctx.fillRect(164, 68, 46, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCabinRoofTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rng = createRng(991);
  ctx.fillStyle = '#b93f28';
  ctx.fillRect(0, 0, 256, 256);
  // Standing-seam corrugated metal / cedar shingle rows
  for (let y = 0; y < 256; y += 24) {
    for (let x = 0; x < 256; x += 32) {
      const off = (y / 24) % 2 === 0 ? 0 : 16;
      const d = Math.floor((rng() - 0.5) * 26);
      ctx.fillStyle = `rgb(${188 + d},${64 + Math.floor(d * 0.5)},${42 + Math.floor(d * 0.4)})`;
      ctx.fillRect((x + off) % 256, y + 2, 30, 20);
    }
    ctx.fillStyle = 'rgba(42, 16, 10, 0.45)';
    ctx.fillRect(0, y, 256, 3);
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
  // Subtle industrial wear marks
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 0, 256, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCopperRibTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#bf6a39';
  ctx.fillRect(0, 0, 512, 512);
  // Riveted hammered copper plates + verdigris patina seams
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = 'rgba(255, 224, 178, 0.28)';
    ctx.fillRect(0, y + 3, 512, 6);
    ctx.fillStyle = 'rgba(56, 28, 14, 0.45)';
    ctx.fillRect(0, y, 512, 4);
    for (let x = 16; x < 512; x += 32) {
      ctx.fillStyle = '#4e2713';
      ctx.beginPath();
      ctx.arc(x, y + 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd8a8';
      ctx.beginPath();
      ctx.arc(x - 1, y + 13, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let x = 0; x < 512; x += 128) {
    ctx.fillStyle = 'rgba(56, 188, 176, 0.30)';
    ctx.fillRect(x + 6, 0, 14, 512);
    ctx.fillStyle = 'rgba(42, 22, 10, 0.38)';
    ctx.fillRect(x, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSteamPuffTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.94)');
  g.addColorStop(0.42, 'rgba(242, 251, 255, 0.68)');
  g.addColorStop(0.76, 'rgba(208, 236, 248, 0.22)');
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

  // Rich clear alpine midday sky with sunlit horizon warmth
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#104c92');
  grad.addColorStop(0.24, '#2474c6');
  grad.addColorStop(0.45, '#5caee8');
  grad.addColorStop(0.57, '#b7e0f7');
  grad.addColorStop(0.66, '#f2f0e4');
  grad.addColorStop(1.0, '#bdd0dd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Warm upper-left sun glow
  const sunG = ctx.createRadialGradient(240, 114, 10, 240, 114, 145);
  sunG.addColorStop(0.0, 'rgba(255, 252, 234, 0.94)');
  sunG.addColorStop(0.28, 'rgba(255, 244, 198, 0.36)');
  sunG.addColorStop(1.0, 'rgba(255, 244, 198, 0.0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(85, 0, 310, 270);

  // Soft sculpted high-altitude cirrus & distant cumulus streaks with subtle cool undersides
  for (let i = 0; i < 42; i++) {
    const cx = rng() * 1024;
    const cy = 122 + rng() * 116;
    const w = 48 + rng() * 88;
    const h = 6 + rng() * 10;
    for (let k = -2; k <= 2; k++) {
      const px = cx + k * w * 0.24;
      const py = cy - (2 - Math.abs(k)) * 2.0;
      const pr = w * (0.4 - Math.abs(k) * 0.06);
      const cg = ctx.createRadialGradient(px, py - 1, 1, px, py, pr);
      cg.addColorStop(0.0, 'rgba(255, 255, 255, 0.44)');
      cg.addColorStop(0.55, 'rgba(232, 244, 255, 0.20)');
      cg.addColorStop(1.0, 'rgba(220, 238, 255, 0.0)');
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
    pineBark: createPineBarkTexture(),
    pineNeedle: createPineNeedleTexture(),
    basalt: createBasaltTexture(),
    roverBody: createRoverBodyTexture(),
    parka: createParkaTexture(),
    cabinRoof: createCabinRoofTexture(),
    hazard: createHazardStripeTexture(),
    copper: createCopperRibTexture(),
    steamPuff: createSteamPuffTexture(),
    skyDome: createSkyDomeTexture(),
  };
}
