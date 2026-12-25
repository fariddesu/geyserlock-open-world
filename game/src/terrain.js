// Analytical caldera heightfield, fBm rock/snow shading, crisp travertine pool terraces, and 3D terrain mesh.
import * as THREE from '../vendor/three.min.js';
import {
  FLOOD_ZONES,
  PRISM_POOLS,
  RELAYS,
  SAFE_ROAD_POINTS,
  SHORTCUT_ROUTE_POINTS,
  TERRAIN_SEGS,
  WATER_LEVEL,
  WORLD_HALF,
} from './config.js';

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Fast deterministic hash-based 2D value noise & fBm (eliminates all sine-grid checker patterns!)
function hash2D(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2D(x, z, octaves = 3) {
  let sum = 0;
  let amp = 0.54;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, z * freq) * amp;
    freq *= 2.03;
    amp *= 0.48;
  }
  return sum;
}

export function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const len2 = vx * vx + vz * vz;
  const t = len2 > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / len2)) : 0;
  const dx = px - (ax + vx * t);
  const dz = pz - (az + vz * t);
  return Math.hypot(dx, dz);
}

export function distanceToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

export function poolNormalizedDist(x, z, pool) {
  const dx = x - pool.x;
  const dz = z - pool.z;
  const c = Math.cos(pool.rot);
  const s = Math.sin(pool.rot);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.hypot(lx / pool.rx, lz / pool.rz);
}

export function nearestPoolMetric(x, z) {
  let best = Infinity;
  let bestPool = null;
  for (const p of PRISM_POOLS) {
    const d = poolNormalizedDist(x, z, p);
    if (d < best) {
      best = d;
      bestPool = p;
    }
  }
  return { normDist: best, pool: bestPool };
}

export function getBiomeAt(x, z) {
  const warp = (fbm2D(x * 0.015 + 11, z * 0.015 - 7, 2) - 0.5) * 34;
  const r = Math.hypot(x, z);
  const { normDist } = nearestPoolMetric(x, z);
  if (normDist < 1.38 || (r + warp * 0.45 < 92 && z > -86 && z < 84 && x > -76 && x < 72)) return 'prism';
  if (z + warp * 0.65 < -80) return 'obsidian';
  if (x + warp * 0.6 > 42 && z - warp * 0.5 > 24) return 'mudpot';
  if (x + warp * 0.55 > 62) return 'basalt';
  return 'pine';
}

export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);

  // Outer dramatic volcanic caldera mountains with natural alpine ridgelines (zero regular grid!)
  const rimFactor = smoothstep(140, 245, r);
  const ang = Math.atan2(z, x);
  const ridgeNoise = (fbm2D(x * 0.018 + 3.1, z * 0.018 - 4.7, 3) - 0.5) * 26;
  const peakWave = Math.sin(ang * 7 + 0.6) * 14 + Math.cos(ang * 11 - 0.9) * 8 + ridgeNoise;
  let h = rimFactor * (56 + peakWave);

  // Mid-basin rolling topography by biome (unchanged layout & drivability)
  const innerRoll =
    Math.sin(x * 0.032 + 0.4) * Math.cos(z * 0.028 - 0.3) * 3.8 +
    Math.sin((x + z) * 0.055) * 1.4;
  const basinFlat = smoothstep(55, 138, r);
  h += 1.6 + innerRoll * (0.25 + 0.95 * basinFlat);

  // Pine Rim gentle hills on SW/W
  const pineHill = smoothstep(-40, -145, x) * smoothstep(-40, 120, z) * 11.5;
  h += pineHill;

  // Basalt Chasm eastern bluffs
  const basaltStep = smoothstep(58, 128, x) * smoothstep(90, -85, z) * 13.5;
  h += basaltStep;

  // Obsidian Observatory north plateau (elevated panoramic ridge at (0, -130))
  const obsDist = Math.hypot((x - 0) * 0.85, z + 130);
  const obsPlateau = (1 - smoothstep(22, 68, obsDist)) * 18.5;
  h += obsPlateau;

  // Pine Base Camp flat clearing around (-114, 108)
  const campDist = Math.hypot(x + 114, z - 108);
  if (campDist < 34) {
    const f = 1 - smoothstep(14, 34, campDist);
    h = h * (1 - f) + 9.2 * f;
  }

  // Smooth the safe outer perimeter road bed
  const roadDist = distanceToPolyline(x, z, SAFE_ROAD_POINTS);
  if (roadDist < 12) {
    const rf = 1 - smoothstep(5, 12, roadDist);
    const targetH = Math.min(h, 11.5) * 0.6 + h * 0.4;
    h = h * (1 - rf * 0.55) + targetH * (rf * 0.55);
  }

  // Carve shallow terraced prism pool basins
  for (const p of PRISM_POOLS) {
    const nd = poolNormalizedDist(x, z, p);
    if (nd < 1.35) {
      const shelf = 1 - smoothstep(0.82, 1.35, nd);
      const pit = 1 - smoothstep(0.35, 0.88, nd);
      h = h * (1 - shelf) + 1.05 * shelf - pit * 1.15;
    }
  }

  // Flatten relay pads slightly so architecture sits grounded
  for (const rel of RELAYS) {
    const rd = Math.hypot(x - rel.x, z - rel.z);
    if (rd < 16) {
      const pf = 1 - smoothstep(7, 16, rd);
      const padH = rel.id === 5 ? 21.0 : Math.max(2.2, h);
      h = h * (1 - pf * 0.7) + padH * (pf * 0.7);
    }
  }

  return h;
}

export function getTerrainNormal(x, z) {
  const e = 1.2;
  const hL = getTerrainHeight(x - e, z);
  const hR = getTerrainHeight(x + e, z);
  const hD = getTerrainHeight(x, z - e);
  const hU = getTerrainHeight(x, z + e);
  return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
}

export function isFragileCrust(x, z) {
  const { normDist } = nearestPoolMetric(x, z);
  return normDist < 1.12;
}

export function getFloodIntensity(x, z, cappedSet) {
  let maxVal = 0;
  for (const rel of RELAYS) {
    if (!cappedSet.has(rel.id)) continue;
    const fz = FLOOD_ZONES[rel.floodId];
    const dx = x - fz.x;
    const dz = z - fz.z;
    const c = Math.cos(fz.rot);
    const s = Math.sin(fz.rot);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    const nd = Math.hypot(lx / fz.rx, lz / fz.rz);
    if (nd < 1.0) {
      maxVal = Math.max(maxVal, 1 - nd);
    }
  }
  return maxVal;
}

export function sampleTerrainColor(x, z, h, slope = 0.15, sunFacing = 0.5) {
  const { normDist, pool } = nearestPoolMetric(x, z);
  const roadDist = distanceToPolyline(x, z, SAFE_ROAD_POINTS);
  const shortcutDist = distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS);
  const r = Math.hypot(x, z);

  // Smooth multi-octave fBm rock/mineral noise (ZERO checkerboard!)
  const nMacro = fbm2D(x * 0.018 + 5.2, z * 0.018 - 2.9, 3);
  const nMed = fbm2D(x * 0.065 - 8.4, z * 0.065 + 4.1, 3);
  const nFine = fbm2D(x * 0.19 + 1.7, z * 0.19 + 9.3, 2);
  const warp = (nMacro - 0.5) * 34;

  // Rich natural 5-biome base colors with warm alpine granite rock detail
  const pineCol = new THREE.Color(h > 14 ? '#34724f' : '#448858').lerp(
    new THREE.Color('#5fa362'),
    nMed * 0.34,
  );
  const mudCol = new THREE.Color('#cf7d3e').lerp(new THREE.Color('#a85728'), (1 - nMed) * 0.34);
  const basaltCol = new THREE.Color('#6b7280').lerp(new THREE.Color('#8e94a0'), nMed * 0.38);
  const obsidianCol = new THREE.Color('#656b7a').lerp(new THREE.Color('#8a867c'), nMed * 0.42);
  const prismSinter = new THREE.Color('#e8d5a8').lerp(new THREE.Color('#d4bc88'), (1 - nFine) * 0.36);

  const col = pineCol.clone();
  const mudW = smoothstep(28, 66, x + warp * 0.55) * smoothstep(8, 44, z - warp * 0.45);
  col.lerp(mudCol, mudW);
  const basaltW = smoothstep(46, 86, x + warp * 0.5) * (1 - mudW * 0.7);
  col.lerp(basaltCol, basaltW);
  const obsW = smoothstep(-62, -104, z + warp * 0.6);
  col.lerp(obsidianCol, obsW);
  const prismW = 1 - smoothstep(68, 108, r + warp * 0.4);
  col.lerp(prismSinter, prismW * 0.94);

  // Crisp alpine granite cliff strata & talus crag detail below snowline
  if (r > 105 && h > 10) {
    const cragCrevice = smoothstep(0.18, 0.52, Math.abs(nMed - 0.5) * 2.1);
    const rockLight = new THREE.Color('#97948c');
    const rockCrevice = new THREE.Color('#596272');
    const alpineRock = rockCrevice.lerp(rockLight, smoothstep(-0.15, 0.72, sunFacing) * 0.75 + cragCrevice * 0.25);
    const rockAmt = smoothstep(0.14, 0.38, slope) * 0.82 + smoothstep(138, 185, r) * 0.38;
    col.lerp(alpineRock, Math.min(0.9, rockAmt));
  }

  // Crisp anti-aliased Grand-Prismatic travertine rings (razor-clean edges, ZERO sawtooth!)
  if (normDist < 1.38 && pool) {
    const ang = Math.atan2(z - pool.z, x - pool.x);
    const organicEdge = (nMed - 0.5) * 0.042 + 0.014 * Math.sin(ang * 8 + 0.3);
    const t = normDist + organicEdge;
    const cWater = new THREE.Color('#00b8cf');
    const cLip = new THREE.Color('#f5edd4');
    const cTurmeric = new THREE.Color('#f4be12').multiplyScalar(0.92 + nFine * 0.16);
    const cSienna = new THREE.Color('#cf571f').lerp(new THREE.Color('#ab431b'), smoothstep(0.86, 1.02, t));
    cSienna.multiplyScalar(0.9 + nFine * 0.2);
    const cApron = new THREE.Color('#e9d6a6').lerp(new THREE.Color('#d6be8a'), nFine * 0.42);

    const ringCol = cWater.clone();
    ringCol.lerp(cLip, smoothstep(0.65, 0.675, t));
    ringCol.lerp(cTurmeric, smoothstep(0.705, 0.73, t));
    ringCol.lerp(cSienna, smoothstep(0.84, 0.875, t));
    ringCol.lerp(cApron, smoothstep(1.01, 1.055, t));
    const blend = 1 - smoothstep(1.14, 1.34, t);
    col.lerp(ringCol, blend);
  }

  // Smooth alpine snowpack on high caldera peaks with soft cool-blue shaded sides & rocky crag ribs
  if (r > 148 && h > 23) {
    const snowLine = 25 + (nMacro - 0.5) * 8 + slope * 20;
    const snowMask = smoothstep(snowLine, snowLine + 9.0, h) * (1 - smoothstep(0.44, 0.68, slope));
    if (snowMask > 0.01) {
      const sunlitSnow = new THREE.Color('#f8fbff');
      const blueShadowSnow = new THREE.Color('#a4c9eb');
      const snowCol = blueShadowSnow.lerp(sunlitSnow, smoothstep(-0.22, 0.68, sunFacing));
      col.lerp(snowCol, snowMask * 0.95);
    }
  }

  // Packed ochre-brown safe perimeter dirt road with crisp wheel-rut texture
  if (roadDist < 5.8 && normDist > 0.94) {
    const rf = 1 - smoothstep(3.4, 5.8, roadDist);
    const rut = Math.abs(roadDist - 1.5) < 0.55 ? 0.88 : 1.02;
    const roadCol = new THREE.Color('#c29660').multiplyScalar((0.92 + nFine * 0.14) * rut);
    col.lerp(roadCol, rf * 0.9);
  }

  // Sun-baked amber shortcut track across Prism Flats
  if (shortcutDist < 4.2 && normDist > 0.78) {
    const sf = 1 - smoothstep(2.0, 4.2, shortcutDist);
    const trackCol = new THREE.Color('#e8a638').multiplyScalar(0.92 + nFine * 0.16);
    col.lerp(trackCol, sf * 0.76);
  }

  return col;
}

function bakeHighResTerrainMap() {
  const res = 1024;
  const c = document.createElement('canvas');
  c.width = res;
  c.height = res;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(res, res);
  const d = img.data;
  const span = WORLD_HALF * 2;
  const sunDirX = -0.62;
  const sunDirY = 0.62;
  const sunDirZ = 0.48;
  const eps = 1.6;

  for (let py = 0; py < res; py++) {
    const wz = (py / (res - 1)) * span - WORLD_HALF;
    for (let px = 0; px < res; px++) {
      const wx = (px / (res - 1)) * span - WORLD_HALF;
      const h = getTerrainHeight(wx, wz);
      // Local analytical slope & sun-facing factor for crisp alpine snow/rock shading
      const hR = getTerrainHeight(wx + eps, wz);
      const hU = getTerrainHeight(wx, wz + eps);
      const nx = h - hR;
      const ny = eps;
      const nz = h - hU;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const nny = ny * invLen;
      const slope = 1 - nny;
      const sunFacing = (nx * sunDirX + ny * sunDirY + nz * sunDirZ) * invLen;

      const col = sampleTerrainColor(wx, wz, h, slope, sunFacing);
      const idx = (py * res + px) * 4;
      d[idx] = Math.min(255, Math.round(col.r * 255));
      d[idx + 1] = Math.min(255, Math.round(col.g * 255));
      d[idx + 2] = Math.min(255, Math.round(col.b * 255));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildTerrain(scene, textures) {
  const size = WORLD_HALF * 2;
  const geo = new THREE.PlaneGeometry(size, size, TERRAIN_SEGS, TERRAIN_SEGS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const terrainAlbedo = bakeHighResTerrainMap();
  const mat = new THREE.MeshStandardMaterial({
    map: terrainAlbedo,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.22,
    roughness: 0.88,
    metalness: 0.03,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Crisp 1024px concentric Grand-Prismatic pool overlays + subtle 3D travertine rim collar
  const poolMeshes = [];
  const rimMat = new THREE.MeshStandardMaterial({
    map: textures.terrainDetail,
    color: '#efe0b8',
    roughness: 0.72,
    metalness: 0.04,
  });

  for (const p of PRISM_POOLS) {
    const pGeo = new THREE.CircleGeometry(1, 64);
    pGeo.rotateX(-Math.PI / 2);
    const pMat = new THREE.MeshStandardMaterial({
      map: textures.prismPool,
      transparent: true,
      roughness: 0.14,
      metalness: 0.16,
      emissive: new THREE.Color('#004f66'),
      emissiveIntensity: 0.22,
      depthWrite: false,
    });
    const pm = new THREE.Mesh(pGeo, pMat);
    pm.position.set(p.x, WATER_LEVEL + 0.28, p.z);
    pm.scale.set(p.rx * 1.24, 1, p.rz * 1.24);
    pm.rotation.y = -p.rot;
    pm.receiveShadow = true;
    scene.add(pm);
    poolMeshes.push(pm);

    // Sculpted 3D travertine mineral shelf lip ringing each turquoise pool (clears terrain cleanly)
    const lipGeo = new THREE.TorusGeometry(1, 0.022, 6, 56);
    lipGeo.rotateX(Math.PI / 2);
    const lip = new THREE.Mesh(lipGeo, rimMat);
    lip.position.set(p.x, WATER_LEVEL + 0.34, p.z);
    lip.scale.set(p.rx * 0.73, 0.8, p.rz * 0.73);
    lip.rotation.y = -p.rot;
    lip.receiveShadow = true;
    scene.add(lip);
  }

  // Painted route markers (timber mileposts along safe road + detailed brass/amber cairns along shortcut)
  const routeGroup = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: '#785334', roughness: 0.88 });
  const safeBandMat = new THREE.MeshStandardMaterial({ color: '#f7f3e6', roughness: 0.45 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#38404a', metalness: 0.55, roughness: 0.45 });
  const riskBandMat = new THREE.MeshStandardMaterial({
    color: '#ff9f1c',
    emissive: '#e85d04',
    emissiveIntensity: 0.35,
    roughness: 0.32,
  });

  for (let i = 0; i < SAFE_ROAD_POINTS.length - 1; i++) {
    const [ax, az] = SAFE_ROAD_POINTS[i];
    const [bx, bz] = SAFE_ROAD_POINTS[i + 1];
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const ang = Math.atan2(bx - ax, bz - az);
    const ox = mx + Math.cos(ang) * 5.2;
    const oz = mz - Math.sin(ang) * 5.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.3, 8), postMat);
    post.position.set(ox, getTerrainHeight(ox, oz) + 1.05, oz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 8), safeBandMat);
    cap.position.y = 0.72;
    post.add(cap);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.35, 8), ironMat);
    finial.position.y = 1.1;
    post.add(finial);
    routeGroup.add(post);
  }

  for (let i = 0; i < SHORTCUT_ROUTE_POINTS.length - 1; i++) {
    const [ax, az] = SHORTCUT_ROUTE_POINTS[i];
    const [bx, bz] = SHORTCUT_ROUTE_POINTS[i + 1];
    for (const t of [0.25, 0.75]) {
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const cairnGroup = new THREE.Group();
      cairnGroup.position.set(px + 3.4, getTerrainHeight(px + 3.4, pz), pz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 0.48, 7), ironMat);
      base.position.y = 0.22;
      base.castShadow = true;
      cairnGroup.add(base);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), riskBandMat);
      beacon.position.y = 0.95;
      beacon.castShadow = true;
      cairnGroup.add(beacon);
      routeGroup.add(cairnGroup);
    }
  }
  scene.add(routeGroup);

  // Underground pressure conduit veins embedded smoothly into vents & relay pads
  const conduits = [];
  for (const rel of RELAYS) {
    const target = RELAYS[rel.linksTo];
    const pts = [];
    for (let s = 0; s <= 36; s++) {
      const t = s / 36;
      const x = rel.ventX + (target.x - rel.ventX) * t + Math.sin(t * Math.PI) * 6;
      const z = rel.ventZ + (target.z - rel.ventZ) * t - Math.sin(t * Math.PI) * 4;
      const endDip = (t < 0.06 || t > 0.94) ? -0.35 : 0.08;
      pts.push(new THREE.Vector3(x, getTerrainHeight(x, z) + endDip, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.32, 6, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#1b6d7a',
      emissive: new THREE.Color('#00e5ff'),
      emissiveIntensity: 0.22,
      roughness: 0.3,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tube);
    conduits.push({ relayId: rel.id, mesh: tube, mat: tubeMat });
  }

  // Dynamic flooded road washout sheets (appear when linked vents are capped)
  const floodMeshes = FLOOD_ZONES.map((fz) => {
    const fGeo = new THREE.CircleGeometry(1, 36);
    fGeo.rotateX(-Math.PI / 2);
    const fMat = new THREE.MeshStandardMaterial({
      color: '#14d2de',
      emissive: new THREE.Color('#067d8a'),
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.0,
      roughness: 0.14,
      metalness: 0.16,
    });
    const fm = new THREE.Mesh(fGeo, fMat);
    fm.position.set(fz.x, getTerrainHeight(fz.x, fz.z) + 0.32, fz.z);
    fm.scale.set(fz.rx, 1, fz.rz);
    fm.rotation.y = -fz.rot;
    fm.visible = false;
    scene.add(fm);
    return { id: fz.id, mesh: fm, mat: fMat };
  });

  // Bright daylight sky dome with painted alpine clouds
  const skyGeo = new THREE.SphereGeometry(460, 36, 22);
  const skyMat = new THREE.MeshBasicMaterial({
    map: textures.skyDome,
    side: THREE.BackSide,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  return { mesh, poolMeshes, conduits, floodMeshes, skyMesh };
}
