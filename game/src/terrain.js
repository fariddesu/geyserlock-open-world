// Analytical caldera heightfield, 5-biome classifier, road/pool queries, and 3D terrain mesh.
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
  const warp = Math.sin(x * 0.035) * 14 + Math.cos(z * 0.032) * 14;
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

  // Outer dramatic volcanic caldera mountains framing the 360-degree horizon
  const rimFactor = smoothstep(140, 245, r);
  const peakWave =
    Math.sin(Math.atan2(z, x) * 7 + 0.6) * 14 +
    Math.cos(Math.atan2(z, x) * 13 - 0.9) * 7 +
    Math.sin(x * 0.025) * Math.cos(z * 0.025) * 9;
  let h = rimFactor * (54 + peakWave);

  // Mid-basin rolling topography by biome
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

export function sampleTerrainColor(x, z, h) {
  const { normDist } = nearestPoolMetric(x, z);
  const roadDist = distanceToPolyline(x, z, SAFE_ROAD_POINTS);
  const shortcutDist = distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS);
  const r = Math.hypot(x, z);
  const warp = Math.sin(x * 0.032 + 0.5) * 14 + Math.cos(z * 0.029 - 0.3) * 14;
  const micro = Math.sin(x * 0.24) * Math.cos(z * 0.24) * 0.035;

  // Smoothly blended 5-biome base colors (no rectangular boundaries)
  const pineCol = new THREE.Color(h > 14 ? '#2b6747' : '#3d8052');
  const mudCol = new THREE.Color('#c8793d');
  const basaltCol = new THREE.Color('#5a606c');
  const obsidianCol = new THREE.Color('#4b4e5e');
  const prismSand = new THREE.Color('#e2cfa1');

  const col = pineCol.clone();
  const mudW = smoothstep(28, 66, x + warp * 0.55) * smoothstep(8, 44, z - warp * 0.45);
  col.lerp(mudCol, mudW);
  const basaltW = smoothstep(46, 86, x + warp * 0.5) * (1 - mudW * 0.7);
  col.lerp(basaltCol, basaltW);
  const obsW = smoothstep(-62, -104, z + warp * 0.6);
  col.lerp(obsidianCol, obsW);
  const prismW = 1 - smoothstep(68, 108, r + warp * 0.4);
  col.lerp(prismSand, prismW * 0.92);

  // Silky smooth concentric Grand-Prismatic microbial & silica terrace bands
  if (normDist < 1.38) {
    const t = normDist + micro;
    const ringCol = new THREE.Color();
    if (t < 0.65) {
      ringCol.set('#00b4cc').lerp(new THREE.Color('#00d8e0'), smoothstep(0.25, 0.65, t));
    } else if (t < 0.80) {
      ringCol.set('#00d8e0').lerp(new THREE.Color('#f4c41c'), smoothstep(0.65, 0.80, t));
    } else if (t < 0.96) {
      ringCol.set('#f4c41c').lerp(new THREE.Color('#da6222'), smoothstep(0.80, 0.96, t));
    } else if (t < 1.14) {
      ringCol.set('#da6222').lerp(new THREE.Color('#e8d39f'), smoothstep(0.96, 1.14, t));
    } else {
      ringCol.set('#e8d39f');
    }
    const blend = 1 - smoothstep(1.12, 1.38, t);
    col.lerp(ringCol, blend);
  }

  // Snow-dusted high caldera summits with organic alpine rock drift (no horizontal banding)
  if (r > 165 && h > 29) {
    const ridgeNoise = 0.88 + 0.12 * Math.sin(x * 0.045 + z * 0.038) * Math.cos(z * 0.052 - x * 0.025);
    const snow = smoothstep(29, 46, h) * ridgeNoise;
    col.lerp(new THREE.Color('#ebf2f8'), snow * 0.84);
  }

  // Packed ochre-brown safe perimeter dirt road
  if (roadDist < 6.0 && normDist > 0.94) {
    const rf = 1 - smoothstep(3.2, 6.0, roadDist);
    col.lerp(new THREE.Color('#c29864'), rf * 0.88);
  }

  // Sun-baked amber shortcut track across Prism Flats
  if (shortcutDist < 4.4 && normDist > 0.78) {
    const sf = 1 - smoothstep(2.0, 4.4, shortcutDist);
    col.lerp(new THREE.Color('#e8a83c'), sf * 0.72);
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

  for (let py = 0; py < res; py++) {
    const wz = (py / (res - 1)) * span - WORLD_HALF;
    for (let px = 0; px < res; px++) {
      const wx = (px / (res - 1)) * span - WORLD_HALF;
      const h = getTerrainHeight(wx, wz);
      const col = sampleTerrainColor(wx, wz, h);
      // Subtle organic rock/mineral grain so no surface ever looks flat
      const grain = 0.94 + 0.06 * Math.sin(wx * 0.85 + wz * 0.35) * Math.cos(wz * 0.72 - wx * 0.28);
      const idx = (py * res + px) * 4;
      d[idx] = Math.min(255, Math.round(col.r * 255 * grain));
      d[idx + 1] = Math.min(255, Math.round(col.g * 255 * grain));
      d[idx + 2] = Math.min(255, Math.round(col.b * 255 * grain));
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
    bumpScale: 0.45,
    roughness: 0.86,
    metalness: 0.04,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Vivid concentric Grand-Prismatic pool overlays with glossy reflective mineral water
  const poolMeshes = [];
  for (const p of PRISM_POOLS) {
    const pGeo = new THREE.CircleGeometry(1, 56);
    pGeo.rotateX(-Math.PI / 2);
    const pMat = new THREE.MeshStandardMaterial({
      map: textures.prismPool,
      transparent: true,
      roughness: 0.14,
      metalness: 0.18,
      emissive: new THREE.Color('#005b73'),
      emissiveIntensity: 0.25,
      depthWrite: false,
    });
    const pm = new THREE.Mesh(pGeo, pMat);
    pm.position.set(p.x, WATER_LEVEL + 0.14, p.z);
    pm.scale.set(p.rx * 1.24, 1, p.rz * 1.24);
    pm.rotation.y = -p.rot;
    pm.receiveShadow = true;
    scene.add(pm);
    poolMeshes.push(pm);
  }

  // Painted route markers (chevron cairns along shortcut + timber mileposts along safe road)
  const routeGroup = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#473422', roughness: 0.9 });
  const safeBandMat = new THREE.MeshStandardMaterial({ color: '#f5f0e1', roughness: 0.5 });
  const riskBandMat = new THREE.MeshStandardMaterial({
    color: '#ff9f1c',
    emissive: '#ff6a00',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  for (let i = 0; i < SAFE_ROAD_POINTS.length - 1; i++) {
    const [ax, az] = SAFE_ROAD_POINTS[i];
    const [bx, bz] = SAFE_ROAD_POINTS[i + 1];
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const ang = Math.atan2(bx - ax, bz - az);
    const ox = mx + Math.cos(ang) * 5.2;
    const oz = mz - Math.sin(ang) * 5.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 6), postMat);
    post.position.set(ox, getTerrainHeight(ox, oz) + 1.0, oz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.45, 6), safeBandMat);
    cap.position.y = 0.72;
    post.add(cap);
    routeGroup.add(post);
  }

  for (let i = 0; i < SHORTCUT_ROUTE_POINTS.length - 1; i++) {
    const [ax, az] = SHORTCUT_ROUTE_POINTS[i];
    const [bx, bz] = SHORTCUT_ROUTE_POINTS[i + 1];
    for (const t of [0.25, 0.75]) {
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const cairn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 5), riskBandMat);
      cairn.position.set(px + 3.4, getTerrainHeight(px + 3.4, pz) + 0.7, pz);
      cairn.castShadow = true;
      routeGroup.add(cairn);
    }
  }
  scene.add(routeGroup);

  // Underground pressure conduit veins hugging the basin floor cleanly
  const conduits = [];
  for (const rel of RELAYS) {
    const target = RELAYS[rel.linksTo];
    const pts = [];
    for (let s = 0; s <= 32; s++) {
      const t = s / 32;
      const x = rel.ventX + (target.x - rel.ventX) * t + Math.sin(t * Math.PI) * 6;
      const z = rel.ventZ + (target.z - rel.ventZ) * t - Math.sin(t * Math.PI) * 4;
      pts.push(new THREE.Vector3(x, getTerrainHeight(x, z) + 0.14, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.34, 6, false);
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
    const fGeo = new THREE.CircleGeometry(1, 32);
    fGeo.rotateX(-Math.PI / 2);
    const fMat = new THREE.MeshStandardMaterial({
      color: '#15d6e0',
      emissive: new THREE.Color('#067d8a'),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.0,
      roughness: 0.15,
      metalness: 0.15,
    });
    const fm = new THREE.Mesh(fGeo, fMat);
    fm.position.set(fz.x, getTerrainHeight(fz.x, fz.z) + 0.32, fz.z);
    fm.scale.set(fz.rx, 1, fz.rz);
    fm.rotation.y = -fz.rot;
    fm.visible = false;
    scene.add(fm);
    return { id: fz.id, mesh: fm, mat: fMat };
  });

  // Bright daylight sky dome with painted cumulus clouds
  const skyGeo = new THREE.SphereGeometry(460, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: textures.skyDome,
    side: THREE.BackSide,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  return { mesh, poolMeshes, conduits, floodMeshes, skyMesh };
}
