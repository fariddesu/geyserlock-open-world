// Geothermal vent network, 100m steam plumes, steam-ramp shortcuts, flooded road mist, and relay arcs.
import * as THREE from '../vendor/three.min.js';
import { FLOOD_ZONES, RELAYS, STEAM_RAMPS } from './config.js';
import { getTerrainHeight } from './terrain.js';

export function createGeyserNetwork(scene, textures, terrainData) {
  const capped = new Set();
  const vents = [];
  const ramps = [];
  const floodMists = [];
  const relayArcs = [];

  const collarMat = new THREE.MeshStandardMaterial({
    map: textures.basalt,
    color: '#6b6f78',
    roughness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e5b232',
    metalness: 0.65,
    roughness: 0.28,
  });
  const capLidMat = new THREE.MeshStandardMaterial({
    color: '#22d9cf',
    emissive: new THREE.Color('#00b8c4'),
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.3,
  });

  // Build 6 geyser vents with brass valve wheels and towering multi-puff daylight steam plumes
  for (const rel of RELAYS) {
    const vy = getTerrainHeight(rel.ventX, rel.ventZ);
    const group = new THREE.Group();
    group.position.set(rel.ventX, vy, rel.ventZ);

    // Sinter mound + basalt vent collar
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.4, 1.3, 12), collarMat);
    mound.position.y = 0.45;
    mound.castShadow = true;
    mound.receiveShadow = true;
    group.add(mound);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.28, 8, 18),
      new THREE.MeshStandardMaterial({
        color: '#f2b705',
        emissive: '#d45a16',
        emissiveIntensity: 0.3,
        roughness: 0.5,
      }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 1.1;
    group.add(rimRing);

    // Brass valve assembly (player turns this on foot with [E])
    const valveGroup = new THREE.Group();
    valveGroup.position.set(2.4, 1.1, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.5, 8), brassMat);
    stem.position.y = 0.65;
    stem.castShadow = true;
    valveGroup.add(stem);

    const wheel = new THREE.Group();
    wheel.position.y = 1.45;
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 8, 16), brassMat);
    wheelRim.rotation.x = Math.PI / 2;
    wheel.add(wheelRim);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), brassMat);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = (s * Math.PI) / 4;
      wheel.add(spoke);
    }
    valveGroup.add(wheel);
    group.add(valveGroup);

    // Heavy pressure cap dome (lowers onto vent when capped)
    const capDome = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.9, 0.65, 14), capLidMat);
    capDome.position.y = 1.35;
    capDome.visible = false;
    capDome.castShadow = true;
    group.add(capDome);

    // Vertical white steam plume (24 billboard puffs rising up to 95m — iconic horizon silhouette!)
    const puffs = [];
    const puffCount = 22;
    for (let i = 0; i < puffCount; i++) {
      const sMat = new THREE.SpriteMaterial({
        map: textures.steamPuff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(sMat);
      group.add(sp);
      puffs.push({ sprite: sp, phase: i / puffCount });
    }

    scene.add(group);
    vents.push({
      id: rel.id,
      x: rel.ventX,
      z: rel.ventZ,
      y: vy,
      group,
      wheel,
      capDome,
      puffs,
      valveSpin: 0,
    });
  }

  // Build 4 angled basalt Steam-Ramp shortcuts with steel tread ribs, copper steam pipes, and updraft jets
  const rampMat = new THREE.MeshStandardMaterial({
    map: textures.basalt,
    color: '#676e7c',
    roughness: 0.76,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#2b323b', metalness: 0.58, roughness: 0.42 });
  const copperPipeMat = new THREE.MeshStandardMaterial({ map: textures.copper, metalness: 0.62, roughness: 0.32 });
  const stripeMat = new THREE.MeshStandardMaterial({
    map: textures.hazard,
    roughness: 0.44,
  });

  for (const sr of STEAM_RAMPS) {
    const ry = getTerrainHeight(sr.x, sr.z);
    const rGroup = new THREE.Group();
    rGroup.position.set(sr.x, ry, sr.z);
    rGroup.rotation.y = sr.yaw;

    // Solid grounded basalt abutment pedestal underneath ramp
    const footing = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.2, 14.8), rampMat);
    footing.position.set(0, -1.0, 0);
    footing.receiveShadow = true;
    rGroup.add(footing);

    // Angled launch ramp deck with traction steel deck ribs
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.35, 14.5), rampMat);
    deck.position.set(0, 1.5, 0);
    deck.rotation.x = 0.24;
    deck.castShadow = true;
    deck.receiveShadow = true;
    rGroup.add(deck);

    for (let ribZ = -5.5; ribZ <= 5.5; ribZ += 2.2) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 0.42), steelMat);
      rib.position.set(0, 2.22 - ribZ * 0.24, ribZ);
      rib.rotation.x = 0.24;
      rGroup.add(rib);
    }

    // Hazard stripe side curbs + copper side steam manifold pipes
    for (const side of [-4.45, 4.45]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 14.5), stripeMat);
      curb.position.set(side, 1.65, 0);
      curb.rotation.x = 0.24;
      curb.castShadow = true;
      rGroup.add(curb);

      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 13.5, 8), copperPipeMat);
      pipe.rotation.x = Math.PI / 2 + 0.24;
      pipe.position.set(side * 1.12, 1.75, 0);
      pipe.castShadow = true;
      rGroup.add(pipe);
    }

    // Glowing updraft steam-boost rings & jet sprites (active when energized)
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const ringMat = new THREE.MeshStandardMaterial({
        color: '#2df5ea',
        emissive: new THREE.Color('#00e0ff'),
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2 - k * 0.45, 0.18, 8, 24), ringMat);
      ring.rotation.x = Math.PI / 2 + 0.24;
      ring.position.set(0, 3.0 + k * 2.1, -5.6 - k * 1.5);
      rGroup.add(ring);
      rings.push(ring);
    }

    const jetPuffs = [];
    for (let j = 0; j < 10; j++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.steamPuff,
          color: '#d8fbff',
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        }),
      );
      rGroup.add(sp);
      jetPuffs.push({ sprite: sp, phase: j / 10 });
    }

    scene.add(rGroup);
    ramps.push({ ...sr, y: ry, group: rGroup, rings, jetPuffs, energized: false });
  }

  // Boiling mist plumes over the 3 low valley flood zones
  for (const fz of FLOOD_ZONES) {
    const fy = getTerrainHeight(fz.x, fz.z);
    const fGroup = new THREE.Group();
    fGroup.position.set(fz.x, fy, fz.z);
    const mistPuffs = [];
    for (let m = 0; m < 10; m++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.steamPuff,
          color: '#baf4f8',
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      );
      const ang = (m / 10) * Math.PI * 2;
      const rad = (m % 3) * 5.2 + 2.5;
      sp.position.set(Math.cos(ang) * rad, 1.5, Math.sin(ang) * rad * 0.6);
      fGroup.add(sp);
      mistPuffs.push({ sprite: sp, baseX: sp.position.x, baseZ: sp.position.z, phase: m / 10 });
    }
    fGroup.visible = false;
    scene.add(fGroup);
    floodMists.push({ id: fz.id, group: fGroup, mistPuffs, active: false });
  }

  // High-altitude cyan-gold relay arcs connecting activated relays across the caldera sky
  const arcPairs = [
    [0, 2],
    [1, 2],
    [2, 3],
    [2, 4],
    [3, 5],
    [4, 5],
    [2, 5],
  ];
  for (const [a, b] of arcPairs) {
    const ra = RELAYS[a];
    const rb = RELAYS[b];
    const p0 = new THREE.Vector3(ra.x, getTerrainHeight(ra.x, ra.z) + (a === 5 ? 31 : 21), ra.z);
    const p2 = new THREE.Vector3(rb.x, getTerrainHeight(rb.x, rb.z) + (b === 5 ? 31 : 21), rb.z);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += 32;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const geo = new THREE.TubeGeometry(curve, 28, 0.48, 6, false);
    const mat = new THREE.MeshBasicMaterial({
      color: '#4ef8e8',
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    relayArcs.push({ a, b, mesh, mat });
  }

  function syncConsequences() {
    const activeRamps = new Set();
    const activeFloods = new Set();
    for (const id of capped) {
      activeRamps.add(RELAYS[id].rampId);
      activeFloods.add(RELAYS[id].floodId);
    }

    for (const ramp of ramps) {
      ramp.energized = activeRamps.has(ramp.id);
      for (const ring of ramp.rings) ring.visible = ramp.energized;
      for (const jp of ramp.jetPuffs) jp.sprite.visible = ramp.energized;
    }

    for (const fm of floodMists) {
      fm.active = activeFloods.has(fm.id);
      fm.group.visible = fm.active;
    }
    for (const tfm of terrainData.floodMeshes) {
      const on = activeFloods.has(tfm.id);
      tfm.mesh.visible = on;
      tfm.mat.opacity = on ? 0.78 : 0.0;
    }

    for (const c of terrainData.conduits) {
      const on = capped.has(c.relayId);
      c.mat.color.set(on ? '#2af7ee' : '#245863');
      c.mat.emissiveIntensity = on ? 1.15 : 0.16;
    }

    for (const arc of relayArcs) {
      arc.mesh.visible = capped.has(arc.a) && capped.has(arc.b);
    }
  }

  function capVent(id) {
    if (capped.has(id)) return false;
    capped.add(id);
    const v = vents[id];
    if (v) {
      v.capDome.visible = true;
      v.valveSpin = 1.0;
    }
    syncConsequences();
    return true;
  }

  function setCappedIds(ids) {
    capped.clear();
    for (const v of vents) {
      v.capDome.visible = false;
      v.valveSpin = 0;
    }
    for (const id of ids) {
      capped.add(id);
      if (vents[id]) vents[id].capDome.visible = true;
    }
    syncConsequences();
  }

  function getBasinPsi(roverHeat = 0) {
    if (capped.size >= RELAYS.length) return 100;
    return Math.min(99, Math.round(32 + capped.size * 11 + roverHeat * 28));
  }

  function getNextUncappedRelay() {
    for (const rel of RELAYS) {
      if (!capped.has(rel.id)) return rel;
    }
    return null;
  }

  function update(dt, elapsed) {
    for (const v of vents) {
      const isCapped = capped.has(v.id);
      if (v.valveSpin > 0) {
        v.wheel.rotation.y += dt * 7.5;
        v.valveSpin = Math.max(0, v.valveSpin - dt * 0.9);
      }

      // Organic billowing sunlit steam clouds (varied curl & aspect, NOT straight cones!)
      const maxH = isCapped ? 7 : 86;
      const baseScale = isCapped ? 2.0 : 4.6;
      for (const p of v.puffs) {
        const life = (p.phase + elapsed * (isCapped ? 0.35 : 0.44)) % 1;
        const y = 1.5 + life * maxH;
        const billow = Math.sin(p.phase * 23.0 + elapsed * 1.1) * (1.4 + life * (isCapped ? 1.5 : 8.5));
        const curlZ = Math.cos(p.phase * 17.0 + elapsed * 0.85) * (1.0 + life * (isCapped ? 1.2 : 5.5));
        const driftX = Math.pow(life, 1.38) * (isCapped ? 2.5 : 19.0) + billow;
        const driftZ = Math.pow(life, 1.38) * (isCapped ? -1.5 : -9.0) + curlZ;
        p.sprite.position.set(driftX, y, driftZ);
        const jitter = 0.84 + 0.32 * Math.sin(p.phase * 31.0);
        const s = (baseScale + Math.pow(life, 0.82) * (isCapped ? 3.5 : 17.5)) * jitter;
        p.sprite.scale.set(s * 1.16, s * 0.92, 1);
        p.sprite.material.opacity = (isCapped ? 0.28 : 0.74) * Math.sin(life * Math.PI);
      }
    }

    for (const r of ramps) {
      if (!r.energized) continue;
      for (let k = 0; k < r.rings.length; k++) {
        const pulse = 1 + Math.sin(elapsed * 4.5 - k * 1.1) * 0.08;
        r.rings[k].scale.set(pulse, pulse, 1);
      }
      for (const jp of r.jetPuffs) {
        const life = (jp.phase + elapsed * 0.95) % 1;
        jp.sprite.position.set(
          Math.sin(jp.phase * 18) * 1.8,
          1.4 + life * 16,
          -4.5 - life * 8.5,
        );
        const sc = 3.2 + life * 6.5;
        jp.sprite.scale.set(sc, sc, 1);
        jp.sprite.material.opacity = 0.68 * Math.sin(life * Math.PI);
      }
    }

    for (const fm of floodMists) {
      if (!fm.active) continue;
      for (const mp of fm.mistPuffs) {
        const life = (mp.phase + elapsed * 0.32) % 1;
        mp.sprite.position.set(mp.baseX + life * 4.5, 1.0 + life * 8.5, mp.baseZ - life * 2.2);
        const sc = 6.5 + life * 9.0;
        mp.sprite.scale.set(sc, sc, 1);
        mp.sprite.material.opacity = 0.56 * Math.sin(life * Math.PI);
      }
    }

    for (const arc of relayArcs) {
      if (!arc.mesh.visible) continue;
      arc.mat.opacity = 0.68 + Math.sin(elapsed * 5.0 + arc.a) * 0.2;
    }
  }

  return {
    capped,
    vents,
    ramps,
    floodMists,
    capVent,
    setCappedIds,
    getBasinPsi,
    getNextUncappedRelay,
    update,
  };
}
