// 1:1 synchronized topographic basin minimap rendered directly from terrain.js heightfield & routes.
import {
  FLOOD_ZONES,
  LANDMARKS,
  PRISM_POOLS,
  RELAYS,
  SAFE_ROAD_POINTS,
  SHORTCUT_ROUTE_POINTS,
  STEAM_RAMPS,
} from './config.js';
import { getTerrainHeight, sampleTerrainColor } from './terrain.js';

const MAP_EXTENT = 190;

export function createMinimap(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  const toMapX = (wx) => ((wx + MAP_EXTENT) / (MAP_EXTENT * 2)) * W;
  const toMapY = (wz) => ((wz + MAP_EXTENT) / (MAP_EXTENT * 2)) * H;

  // Bake static topographic terrain & contour lines once from analytical heightfield
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const bCtx = baseCanvas.getContext('2d');
  const img = bCtx.createImageData(W, H);
  const d = img.data;

  for (let py = 0; py < H; py++) {
    const wz = (py / H) * MAP_EXTENT * 2 - MAP_EXTENT;
    for (let px = 0; px < W; px++) {
      const wx = (px / W) * MAP_EXTENT * 2 - MAP_EXTENT;
      const h = getTerrainHeight(wx, wz);
      const col = sampleTerrainColor(wx, wz, h);
      const contour = Math.abs((h % 7) - 3.5) < 0.34 ? 0.84 : 1.0;
      const idx = (py * W + px) * 4;
      d[idx] = Math.min(255, Math.round(col.r * 255 * contour));
      d[idx + 1] = Math.min(255, Math.round(col.g * 255 * contour));
      d[idx + 2] = Math.min(255, Math.round(col.b * 255 * contour));
      d[idx + 3] = 255;
    }
  }
  bCtx.putImageData(img, 0, 0);

  // Crisp vivid pool outlines on baked map
  for (const p of PRISM_POOLS) {
    bCtx.save();
    bCtx.translate(toMapX(p.x), toMapY(p.z));
    bCtx.rotate(p.rot);
    bCtx.beginPath();
    bCtx.ellipse(0, 0, (p.rx / (MAP_EXTENT * 2)) * W, (p.rz / (MAP_EXTENT * 2)) * H, 0, 0, Math.PI * 2);
    bCtx.fillStyle = '#00c8d7';
    bCtx.fill();
    bCtx.lineWidth = 2;
    bCtx.strokeStyle = '#f2b705';
    bCtx.stroke();
    bCtx.restore();
  }

  // Safe perimeter road (solid cream-tan line)
  bCtx.beginPath();
  SAFE_ROAD_POINTS.forEach(([x, z], i) => {
    const mx = toMapX(x);
    const my = toMapY(z);
    if (i === 0) bCtx.moveTo(mx, my);
    else bCtx.lineTo(mx, my);
  });
  bCtx.strokeStyle = 'rgba(248, 240, 218, 0.92)';
  bCtx.lineWidth = 3.2;
  bCtx.stroke();

  // Risky Prism Flats shortcut route (bold dashed amber-orange line)
  bCtx.save();
  bCtx.setLineDash([5, 4]);
  bCtx.beginPath();
  SHORTCUT_ROUTE_POINTS.forEach(([x, z], i) => {
    const mx = toMapX(x);
    const my = toMapY(z);
    if (i === 0) bCtx.moveTo(mx, my);
    else bCtx.lineTo(mx, my);
  });
  bCtx.strokeStyle = '#ff8c1a';
  bCtx.lineWidth = 2.8;
  bCtx.stroke();
  bCtx.restore();

  function render(roverState, explorerState, geysers, discoveredSet) {
    ctx.drawImage(baseCanvas, 0, 0);

    // Active flooded valley road washouts (cyan warning ellipses)
    const activeFloods = new Set();
    const activeRamps = new Set();
    for (const id of geysers.capped) {
      activeFloods.add(RELAYS[id].floodId);
      activeRamps.add(RELAYS[id].rampId);
    }

    for (const fz of FLOOD_ZONES) {
      if (!activeFloods.has(fz.id)) continue;
      ctx.save();
      ctx.translate(toMapX(fz.x), toMapY(fz.z));
      ctx.rotate(fz.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, (fz.rx / (MAP_EXTENT * 2)) * W, (fz.rz / (MAP_EXTENT * 2)) * H, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 232, 245, 0.72)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    }

    // Energized steam-ramp chevrons
    for (const sr of STEAM_RAMPS) {
      if (!activeRamps.has(sr.id)) continue;
      const mx = toMapX(sr.x);
      const my = toMapY(sr.z);
      ctx.fillStyle = '#3cf8e8';
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0c232c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Active task route guideline from player to next uncapped vent
    const nextRel = geysers.getNextUncappedRelay();
    const px = explorerState.active ? explorerState.x : roverState.x;
    const pz = explorerState.active ? explorerState.z : roverState.z;
    if (nextRel) {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toMapX(px), toMapY(pz));
      ctx.lineTo(toMapX(nextRel.ventX), toMapY(nextRel.ventZ));
      ctx.strokeStyle = '#fff066';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Non-relay discoverable landmark pins
    for (const lm of LANDMARKS) {
      if (lm.relayId !== undefined) continue;
      const mx = toMapX(lm.x);
      const my = toMapY(lm.z);
      ctx.beginPath();
      ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = discoveredSet.has(lm.id) ? '#ffffff' : 'rgba(220,232,240,0.45)';
      ctx.fill();
      ctx.strokeStyle = '#12202b';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 6 Geothermal Relay diamonds (gold uncapped -> electric cyan online)
    for (const rel of RELAYS) {
      const mx = toMapX(rel.x);
      const my = toMapY(rel.z);
      const online = geysers.capped.has(rel.id);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = online ? '#38f8e8' : '#ffd21f';
      ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
      ctx.strokeStyle = '#0e1b26';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
      ctx.restore();
    }

    // Rover icon (canary-yellow directional arrow)
    const rx = toMapX(roverState.x);
    const ry = toMapY(roverState.z);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(Math.PI - roverState.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.lineTo(5.2, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5.2, 5.5);
    ctx.closePath();
    ctx.fillStyle = '#ffd21f';
    ctx.fill();
    ctx.strokeStyle = '#0f1b24';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // On-foot explorer icon (crimson beacon dot when dismounted)
    if (explorerState.active) {
      const ex = toMapX(explorerState.x);
      const ey = toMapY(explorerState.z);
      ctx.beginPath();
      ctx.arc(ex, ey, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ff3b4e';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  return { render };
}
