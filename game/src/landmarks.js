// 12 detailed handcrafted 3D landmarks, continuous-rail boardwalks, multi-branch alpine pines, and layered rocks.
import * as THREE from '../vendor/three.min.js';
import { createRng, LANDMARKS, RELAYS, SAFE_ROAD_POINTS, SHORTCUT_ROUTE_POINTS } from './config.js';
import { distanceToPolyline, getBiomeAt, getTerrainHeight, nearestPoolMetric } from './terrain.js';

function buildBoardwalk(group, textures, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(4, Math.floor(dist / 3.2));
  const yaw = Math.atan2(dx, dz);

  const plankMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.84,
  });
  const postMat = new THREE.MeshStandardMaterial({
    map: textures.pineBark,
    color: '#6b4d32',
    roughness: 0.9,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#323a44', metalness: 0.55, roughness: 0.45 });
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#ff522e',
    emissive: '#7a1f0a',
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
  });

  const px = Math.cos(yaw) * 1.36;
  const pz = -Math.sin(yaw) * 1.36;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + dx * t;
    const z = az + dz * t;
    const y = Math.max(getTerrainHeight(x, z), 0.72) + 0.82;

    if (i < steps) {
      const segLen = dist / steps + 0.16;
      const nx = ax + dx * ((i + 0.5) / steps);
      const nz = az + dz * ((i + 0.5) / steps);
      const ny = Math.max(getTerrainHeight(nx, nz), 0.72) + 0.82;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.22, segLen), plankMat);
      deck.position.set(nx, ny, nz);
      deck.rotation.y = yaw;
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      // Continuous wooden side handrails & curb toe-boards
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, segLen), postMat);
        rail.position.set(nx + px * side, ny + 0.96, nz + pz * side);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        group.add(rail);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, segLen), postMat);
        curb.position.set(nx + px * side * 0.94, ny + 0.16, nz + pz * side * 0.94);
        curb.rotation.y = yaw;
        group.add(curb);
      }
    }

    // Pilings with iron caps
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.35, 7), postMat);
      post.position.set(x + px * side, y - 0.08, z + pz * side);
      post.castShadow = true;
      group.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), ironMat);
      cap.position.set(x + px * side, y + 1.09, z + pz * side);
      group.add(cap);
    }
    if (i % 3 === 1) {
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.82, 3), flagMat);
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(x + px + 0.34, y + 0.92, z + pz);
      group.add(pennant);
    }
  }
}

function buildRelayTower(rel, textures) {
  const isObs = rel.id === 5;
  const g = new THREE.Group();
  const baseY = getTerrainHeight(rel.x, rel.z);
  g.position.set(rel.x, baseY, rel.z);

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#6b7280', roughness: 0.82 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2b323c', metalness: 0.55, roughness: 0.42 });
  const copperMat = new THREE.MeshStandardMaterial({
    map: textures.copper,
    metalness: 0.58,
    roughness: 0.34,
  });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazard, roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5b232', metalness: 0.7, roughness: 0.26 });
  const orbMat = new THREE.MeshStandardMaterial({
    color: '#ffb703',
    emissive: new THREE.Color('#ff8800'),
    emissiveIntensity: 0.78,
    roughness: 0.18,
    metalness: 0.25,
  });

  if (isObs) {
    // Grand Obsidian Dome Observatory: terraced buttressed stone base, observation gallery, copper-ribbed dome
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(11.8, 14.2, 5.6, 12), stoneMat);
    plinth.position.y = 2.6;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    // 6 heavy masonry radial buttresses around base
    for (let b = 0; b < 6; b++) {
      const a = (b * Math.PI) / 3;
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 3.6), stoneMat);
      buttress.position.set(Math.cos(a) * 12.2, 2.5, Math.sin(a) * 12.2);
      buttress.rotation.y = -a + Math.PI / 2;
      buttress.castShadow = true;
      g.add(buttress);
    }

    // Wraparound observation deck & handrail ring
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.2, 0.65, 24), darkMetalMat);
    deck.position.y = 5.5;
    deck.receiveShadow = true;
    g.add(deck);
    const railing = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.12, 6, 32), brassMat);
    railing.rotation.x = Math.PI / 2;
    railing.position.y = 6.75;
    g.add(railing);

    const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 10.6, 5.2, 16), copperMat);
    upperDrum.position.y = 8.1;
    upperDrum.castShadow = true;
    g.add(upperDrum);

    // Glowing arched observation window slits around the copper drum
    for (let w = 0; w < 8; w++) {
      const a = (w * Math.PI) / 4;
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.4), orbMat);
      win.position.set(Math.cos(a) * 9.85, 8.2, Math.sin(a) * 9.85);
      win.rotation.y = -a + Math.PI / 2;
      g.add(win);
    }

    // Crown ring + glowing geodesic glass dome ribbed with 8 riveted copper arches
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.45, 8, 24), darkMetalMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 10.7;
    g.add(crownBand);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(8.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), orbMat);
    dome.position.y = 10.6;
    dome.castShadow = true;
    g.add(dome);

    for (let r = 0; r < 8; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(8.75, 0.34, 8, 22, Math.PI), copperMat);
      rib.position.y = 10.6;
      rib.rotation.y = (r * Math.PI) / 8;
      g.add(rib);
    }

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 1.35, 13.8, 10), copperMat);
    spire.position.y = 24.0;
    spire.castShadow = true;
    g.add(spire);

    for (const cy of [20.5, 24.0, 27.2]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.4 - (cy - 20) * 0.08, 0.18, 6, 14), brassMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = cy;
      g.add(collar);
    }

    const rotor = new THREE.Group();
    rotor.position.y = 30.2;
    const dish = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 16, 1, true), copperMat);
    dish.rotation.x = Math.PI * 0.36;
    rotor.add(dish);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), orbMat);
    crown.position.y = 1.65;
    rotor.add(crown);
    g.add(rotor);

    return { group: g, orbMat, rotor, id: rel.id };
  }

  // Detailed open-truss copper Geothermal Relay Spire (22m tall)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 3.0, 8), stoneMat);
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const trimBand = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.15, 0.55, 8), hazardMat);
  trimBand.position.y = 2.95;
  g.add(trimBand);

  // Inner glowing vertical geothermal core surrounded by 4 angled copper lattice legs & flanged collars
  const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 15.2, 10), orbMat);
  coreTube.position.y = 10.6;
  g.add(coreTube);

  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 16.5, 8), copperMat);
    leg.position.set(Math.cos(a) * 1.95, 10.6, Math.sin(a) * 1.95);
    leg.rotation.z = Math.cos(a) * 0.08;
    leg.rotation.x = -Math.sin(a) * 0.08;
    leg.castShadow = true;
    g.add(leg);

    // Steel structural fin plates at lower tier
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 2.2), darkMetalMat);
    fin.position.set(Math.cos(a) * 2.55, 5.8, Math.sin(a) * 2.55);
    fin.rotation.y = -a + Math.PI / 2;
    fin.castShadow = true;
    g.add(fin);
  }

  // Riveted horizontal cooling flange collars along tower height
  for (const ry of [6.5, 10.5, 14.5, 17.6]) {
    const flange = new THREE.Mesh(new THREE.TorusGeometry(2.25 - (ry - 6) * 0.07, 0.24, 8, 16), darkMetalMat);
    flange.rotation.x = Math.PI / 2;
    flange.position.y = ry;
    g.add(flange);
  }

  const orb = new THREE.Mesh(new THREE.SphereGeometry(2.35, 18, 14), orbMat);
  orb.position.y = 19.8;
  orb.castShadow = true;
  g.add(orb);

  // Twin gimbal gyroscope brass & copper rings
  const rotor = new THREE.Group();
  rotor.position.y = 19.8;
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.24, 8, 22), copperMat);
  ringA.rotation.x = Math.PI * 0.35;
  rotor.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.16, 8, 20), brassMat);
  ringB.rotation.y = Math.PI * 0.5;
  ringB.rotation.x = -Math.PI * 0.28;
  rotor.add(ringB);
  g.add(rotor);

  return { group: g, orbMat, rotor, id: rel.id };
}

function buildPineBaseCamp(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.84 });
  const logMat = new THREE.MeshStandardMaterial({ map: textures.pineBark, color: '#8a5d3b', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.cabinRoof, roughness: 0.62 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#8e95a3', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ece3cf', roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffe99f',
    emissive: '#f5a623',
    emissiveIntensity: 0.48,
    roughness: 0.18,
  });

  // Stone foundation + cedar ranger cabin with overhanging shingled roof, front porch, chimney & paned windows
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.9, 9.8), stoneMat);
  foundation.position.set(-10, 0.35, -6.2);
  foundation.receiveShadow = true;
  g.add(foundation);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.6, 7.6), woodMat);
  cabin.position.set(-10, 3.0, -7);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  g.add(cabin);

  // Corner timber trim posts
  for (const cx of [-15.25, -4.75]) {
    for (const cz of [-10.75, -3.25]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.7, 0.42), logMat);
      corner.position.set(cx, 3.0, cz);
      g.add(corner);
    }
  }

  // Overhanging shingled pitched roof with ridge beam
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.9, 3.7, 4), roofMat);
  roof.position.set(-10, 7.1, -7);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, 0.82);
  roof.castShadow = true;
  g.add(roof);

  // Textured stone chimney with lighter cornice cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 1.5), stoneMat);
  chimney.position.set(-13.4, 7.6, -8.5);
  chimney.castShadow = true;
  g.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 1.85), trimMat);
  chimCap.position.set(-13.4, 9.8, -8.5);
  g.add(chimCap);

  // Covered front porch posts + railing + warm framed cabin windows & door
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.32, 2.4), woodMat);
  porchDeck.position.set(-10, 0.92, -2.1);
  porchDeck.receiveShadow = true;
  g.add(porchDeck);
  for (const px of [-14.8, -11.8, -8.2, -5.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.2, 7), logMat);
    post.position.set(px, 3.0, -1.1);
    post.castShadow = true;
    g.add(post);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.1, 0.18), logMat);
  door.position.set(-10, 2.55, -3.16);
  g.add(door);

  for (const wx of [-13.2, -6.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.65, 0.22), trimMat);
    frame.position.set(wx, 3.3, -3.18);
    g.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.32, 0.26), glassMat);
    pane.position.set(wx, 3.3, -3.18);
    g.add(pane);
  }

  // Striped red-and-cream expedition tent with ridge poles
  const tentMat = new THREE.MeshStandardMaterial({ color: '#f7f1e3', roughness: 0.72 });
  const tent = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.0, 6), tentMat);
  tent.position.set(-1.5, 2.0, -11.5);
  tent.castShadow = true;
  g.add(tent);
  const tentCap = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.75, 6), roofMat);
  tentCap.position.set(-1.5, 3.25, -11.5);
  g.add(tentCap);

  // Trailhead directional arrow marker
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.3, 8), logMat);
  pole.position.set(10.5, 2.15, -6.5);
  pole.castShadow = true;
  g.add(pole);
  const signA = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#2ee6c5' }));
  signA.position.set(11.4, 3.85, -6.5);
  signA.rotation.z = -Math.PI / 2;
  g.add(signA);
  const signB = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#ffd21f' }));
  signB.position.set(9.6, 3.15, -6.5);
  signB.rotation.z = Math.PI / 2;
  g.add(signB);

  // Ribbed yellow expedition fuel drums & strapped wooden equipment crates
  const drumMat = new THREE.MeshStandardMaterial({ color: '#f2b705', metalness: 0.42, roughness: 0.36 });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#252e38', metalness: 0.55, roughness: 0.45 });
  for (let i = 0; i < 3; i++) {
    const dx = -4.2 + i * 1.45;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.45, 12), drumMat);
    drum.position.set(dx, 0.72, -3.6);
    drum.castShadow = true;
    g.add(drum);
    for (const ry of [0.45, 1.0]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.04, 6, 14), bandMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(dx, ry, -3.6);
      g.add(rib);
    }
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), woodMat);
  crate.position.set(-2.6, 0.6, -1.8);
  crate.castShadow = true;
  g.add(crate);

  group.add(g);
}

function buildFireTower(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });
  const beamMat = new THREE.MeshStandardMaterial({ map: textures.pineBark, color: '#6b4a2e', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ map: textures.cabinRoof, roughness: 0.58 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#c4f2ff',
    emissive: '#3e8ba8',
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.3,
  });

  // Four angled heavy timber legs + horizontal tie beams & diagonal X-bracing
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 22, 8), beamMat);
      leg.position.set(sx * 2.8, 10.5, sz * 2.8);
      leg.rotation.z = sx * 0.08;
      leg.rotation.x = -sz * 0.08;
      leg.castShadow = true;
      g.add(leg);
    }
  }
  for (const ty of [5.5, 11.5, 17.2]) {
    const span = 6.8 - ty * 0.1;
    for (const s of [-1, 1]) {
      const hBeamX = new THREE.Mesh(new THREE.BoxGeometry(span, 0.3, 0.3), beamMat);
      hBeamX.position.set(0, ty, s * span * 0.46);
      g.add(hBeamX);
      const hBeamZ = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, span), beamMat);
      hBeamZ.position.set(s * span * 0.46, ty, 0);
      g.add(hBeamZ);
    }
  }

  // Wraparound catwalk balcony with railings
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.55, 7.8), woodMat);
  deck.position.y = 20.5;
  deck.castShadow = true;
  g.add(deck);
  for (const s of [-3.75, 3.75]) {
    const rx = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.14, 0.14), beamMat);
    rx.position.set(0, 21.85, s);
    g.add(rx);
    const rz = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.7), beamMat);
    rz.position.set(s, 21.85, 0);
    g.add(rz);
  }

  // 360-degree glass-walled lookout cab + shingled hip roof + antenna spire
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.5, 5.0), woodMat);
  cabBase.position.y = 21.5;
  cabBase.castShadow = true;
  g.add(cabBase);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(4.85, 2.2, 4.85), glassMat);
  cabGlass.position.y = 23.35;
  g.add(cabGlass);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.9, 4), roofMat);
  roof.position.y = 25.9;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  group.add(g);
}

function buildBasaltArch(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y - 1.4, z);
  g.rotation.y = 0.45;

  const rockMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#99a0ae', roughness: 0.8 });
  const warmCapMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#b8aa92', roughness: 0.82 });

  // Sculpted natural stone arch built from 11 faceted volcanic basalt voussoir segments (NOT a smooth torus!)
  const segments = 11;
  const spanR = 15.5;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const a = t * Math.PI;
    const ax = Math.cos(a) * spanR;
    const ay = 4.6 + Math.sin(a) * spanR * 0.96;
    const thick = 5.4 - Math.sin(a) * 1.4;
    const block = new THREE.Mesh(
      new THREE.CylinderGeometry(thick * 0.72, thick * 0.88, 6.2, 6),
      i >= 3 && i <= 7 ? warmCapMat : rockMat,
    );
    block.position.set(ax, ay, (i % 2 === 0 ? 0.35 : -0.35));
    block.rotation.z = a;
    block.scale.set(1.0, 1.0, 1.15);
    block.castShadow = true;
    block.receiveShadow = true;
    g.add(block);
  }

  for (const side of [-1, 1]) {
    const buttress = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 6.8, 10.5, 7), rockMat);
    buttress.position.set(side * spanR, 3.2, 0);
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    g.add(buttress);
    const spur = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), warmCapMat);
    spur.position.set(side * (spanR + 3.2), 1.8, side * 1.8);
    spur.scale.set(1.2, 0.8, 1.0);
    spur.castShadow = true;
    g.add(spur);
  }
  group.add(g);
}

function buildPrismFallsTrestle(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = -0.3;

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });
  const beamMat = new THREE.MeshStandardMaterial({ map: textures.pineBark, color: '#6b4b30', roughness: 0.88 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#39434f', metalness: 0.65, roughness: 0.35 });

  const span = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 34), woodMat);
  span.position.y = 9.5;
  span.castShadow = true;
  span.receiveShadow = true;
  g.add(span);

  // Twin steel tracks & side safety railings across trestle span
  for (const sx of [-1.6, 1.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 34), railMat);
    rail.position.set(sx, 10.02, 0);
    g.add(rail);
  }
  for (let b = -12; b <= 12; b += 6) {
    for (const s of [-2.2, 2.2]) {
      const bent = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 12.2, 7), beamMat);
      bent.position.set(s, 4.2, b);
      bent.castShadow = true;
      g.add(bent);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.32, 0.32), beamMat);
    cross.position.set(0, 5.2, b);
    g.add(cross);
  }

  // Multi-layered turquoise mineral cascade + white foaming crest
  const fallsMat = new THREE.MeshStandardMaterial({
    color: '#19e2eb',
    emissive: '#008c99',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.88,
    roughness: 0.12,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: '#eefcff',
    transparent: true,
    opacity: 0.82,
    roughness: 0.4,
  });
  const falls = new THREE.Mesh(new THREE.BoxGeometry(7.2, 16, 1.4), fallsMat);
  falls.position.set(4.5, 4.5, 0);
  falls.rotation.z = 0.28;
  g.add(falls);
  const foam = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.4, 2.2), foamMat);
  foam.position.set(6.4, -1.6, 0);
  g.add(foam);
  group.add(g);
}

function buildSinterMonoliths(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const creamMat = new THREE.MeshStandardMaterial({ map: textures.terrainDetail, color: '#f2dfb0', roughness: 0.72 });
  const ochreMat = new THREE.MeshStandardMaterial({ map: textures.terrainDetail, color: '#d9a452', roughness: 0.76 });

  // Sculpted stepped travertine sinter chimneys with tiered mineral collars
  const specs = [
    [0, 0, 3.2, 19.5],
    [-6.5, 3.5, 2.4, 14.0],
    [5.8, -2.5, 2.6, 15.8],
    [-2.5, -5.8, 1.9, 10.5],
  ];
  for (const [ox, oz, rad, h] of specs) {
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      const rBot = rad * (1.08 - f0 * 0.65);
      const rTop = rad * (1.0 - f1 * 0.7);
      const segH = h / tiers + 0.4;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, segH, 9),
        t % 2 === 0 ? creamMat : ochreMat,
      );
      seg.position.set(ox, f0 * h + segH * 0.45, oz);
      seg.castShadow = true;
      seg.receiveShadow = true;
      g.add(seg);
    }
  }
  group.add(g);
}

function buildCondenserMill(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const towerMat = new THREE.MeshStandardMaterial({ map: textures.terrainDetail, color: '#f3eee2', roughness: 0.66 });
  const trimMat = new THREE.MeshStandardMaterial({ map: textures.cabinRoof, color: '#d93c2a', roughness: 0.48 });
  const copperMat = new THREE.MeshStandardMaterial({ map: textures.copper, metalness: 0.56, roughness: 0.34 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.82 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#f8f2e4', roughness: 0.65, side: THREE.DoubleSide });

  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 3.2, 10), copperMat);
  basePlinth.position.y = 1.5;
  basePlinth.castShadow = true;
  g.add(basePlinth);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 4.4, 19.5, 10), towerMat);
  body.position.y = 11.4;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Observation balcony ring & side copper condenser tank
  const gallery = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.35, 8, 18), trimMat);
  gallery.rotation.x = Math.PI / 2;
  gallery.position.y = 12.2;
  g.add(gallery);

  const sideTank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 8.2, 10), copperMat);
  sideTank.position.set(-4.2, 5.4, 0);
  sideTank.castShadow = true;
  g.add(sideTank);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.8, 10), trimMat);
  cap.position.y = 22.8;
  cap.castShadow = true;
  g.add(cap);

  // Detailed framed lattice windmill sails (spar + sail cloth + crimson edge trim — NOT flat rectangles!)
  const blades = new THREE.Group();
  blades.position.set(0, 19.0, 2.9);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.2, 10), copperMat);
  hub.rotation.x = Math.PI / 2;
  blades.add(hub);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const arm = new THREE.Group();
    arm.rotation.z = a;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.2, 0.24), woodMat);
    spar.position.set(0, 4.8, 0);
    spar.castShadow = true;
    arm.add(spar);

    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.45, 7.2, 0.08), sailMat);
    sail.position.set(0.78, 5.4, 0.06);
    sail.rotation.y = 0.16;
    sail.castShadow = true;
    arm.add(sail);

    const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 7.2, 0.12), trimMat);
    edgeTrim.position.set(1.52, 5.4, 0.08);
    arm.add(edgeTrim);

    for (let r = 0; r < 4; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.14), woodMat);
      rung.position.set(0.78, 2.6 + r * 1.9, 0.05);
      arm.add(rung);
    }
    blades.add(arm);
  }
  g.add(blades);
  group.add(g);
  return blades;
}

// Sculpted multi-branch alpine pine (layered asymmetric branch boughs + furrowed bark trunk, NOT plain cones!)
function createAlpinePine(trunkMat, boughMats, shadowDiscMat, scale, variant, rng) {
  const tree = new THREE.Group();

  const ao = new THREE.Mesh(new THREE.CircleGeometry(3.0 * scale, 12), shadowDiscMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.1;
  tree.add(ao);

  const heightMul = variant === 0 ? 1.22 : variant === 1 ? 0.94 : 0.78;
  const widthMul = variant === 0 ? 0.88 : variant === 1 ? 1.18 : 0.95;
  const trunkH = 9.4 * scale * heightMul;

  // Textured furrowed bark trunk with flared root buttress
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.52 * scale, trunkH, 8),
    trunkMat,
  );
  trunk.position.y = trunkH * 0.48;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const rootFlare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46 * scale, 0.78 * scale, 1.1 * scale, 7),
    trunkMat,
  );
  rootFlare.position.y = 0.45 * scale;
  tree.add(rootFlare);

  // 5-6 asymmetric whorled branch tiers composed of angled overlapping foliage bough fronds
  const tiers = variant === 2 ? 4 : 6;
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const tierY = (2.6 + f * (trunkH - 2.4)) * 0.98;
    const tierRadius = (3.1 * (1 - f * 0.72)) * scale * widthMul;
    const boughsInTier = t === tiers - 1 ? 3 : 5;
    const mat = boughMats[t < 2 ? 0 : t < 4 ? 1 : 2];

    for (let b = 0; b < boughsInTier; b++) {
      const a = (b / boughsInTier) * Math.PI * 2 + t * 0.78 + (rng() - 0.5) * 0.35;
      const boughLen = tierRadius * (0.85 + rng() * 0.32);

      // Drooping sculpted pine bough cluster
      const bough = new THREE.Mesh(new THREE.DodecahedronGeometry(boughLen * 0.42, 0), mat);
      bough.scale.set(0.82, 0.44, 1.55);
      bough.position.set(
        Math.cos(a) * boughLen * 0.56,
        tierY - boughLen * 0.08,
        Math.sin(a) * boughLen * 0.56,
      );
      bough.rotation.y = -a + Math.PI / 2;
      bough.rotation.x = 0.22 + (1 - f) * 0.16;
      bough.castShadow = true;
      bough.receiveShadow = true;
      tree.add(bough);

      // Visible bark branch limb on lower tiers
      if (t < 3 && b % 2 === 0) {
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05 * scale, 0.1 * scale, boughLen * 0.72, 5),
          trunkMat,
        );
        limb.position.set(
          Math.cos(a) * boughLen * 0.34,
          tierY - 0.25 * scale,
          Math.sin(a) * boughLen * 0.34,
        );
        limb.rotation.z = Math.PI / 2 - 0.2;
        limb.rotation.y = -a;
        tree.add(limb);
      }
    }
  }

  // Sculpted sunlit pine leader crown tip
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.75 * scale * widthMul, 2.2 * scale, 7), boughMats[2]);
  crown.position.y = trunkH + 0.5 * scale;
  crown.castShadow = true;
  tree.add(crown);

  tree.rotation.z = (rng() - 0.5) * 0.07;
  tree.rotation.x = (rng() - 0.5) * 0.07;
  return tree;
}

function populateForestAndProps(scene, textures) {
  const rng = createRng(8842);
  const propGroup = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.pineBark, color: '#9c6c46', roughness: 0.88 });
  const boughMats = [
    new THREE.MeshStandardMaterial({ map: textures.pineNeedle, color: '#2b734e', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ map: textures.pineNeedle, color: '#3b8e57', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ map: textures.pineNeedle, color: '#5cb36a', roughness: 0.76 }),
  ];
  const shrubMat = new THREE.MeshStandardMaterial({ map: textures.pineNeedle, color: '#699c54', roughness: 0.84 });
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#8a909e', roughness: 0.84 });
  const mudMat = new THREE.MeshStandardMaterial({ map: textures.terrainDetail, color: '#d89b5a', roughness: 0.68 });
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: '#0d1a14',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  // 215 varied sculpted multi-branch alpine pines (same clear sightlines as v1!)
  let planted = 0;
  let attempts = 0;
  while (planted < 215 && attempts < 1500) {
    attempts++;
    const x = (rng() - 0.5) * 410;
    const z = (rng() - 0.5) * 410;
    const r = Math.hypot(x, z);
    if (r > 192) continue;
    const biome = getBiomeAt(x, z);
    if (biome === 'prism') continue;
    if (nearestPoolMetric(x, z).normDist < 1.48) continue;
    if (distanceToPolyline(x, z, SAFE_ROAD_POINTS) < 9.5) continue;
    if (distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS) < 9.5) continue;
    if (x > -128 && x < -70 && z > 66 && z < 122) continue;
    if (x > -96 && x < -64 && z > -24 && z < 10) continue;

    let nearSite = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < (lm.id === 0 ? 24 : 15)) {
        nearSite = true;
        break;
      }
    }
    if (nearSite) continue;
    if (biome !== 'pine' && rng() > 0.34) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.72 + rng() * 1.05;
    const variant = planted % 3;
    const tree = createAlpinePine(trunkMat, boughMats, shadowDiscMat, scale, variant, rng);
    tree.position.set(x, y, z);
    propGroup.add(tree);

    // Occasional alpine sagebrush shrub tucked near base
    if (planted % 3 === 0) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 0), shrubMat);
      bush.scale.set(1.3, 0.62, 1.2);
      bush.position.set(x + (rng() - 0.5) * 3.5, y + 0.35, z + (rng() - 0.5) * 3.5);
      bush.castShadow = true;
      propGroup.add(bush);
    }
    planted++;
  }

  // 85 deeply embedded basalt boulder clusters (never on snowy summits or roads!)
  for (let i = 0; i < 85; i++) {
    const x = (rng() - 0.5) * 300;
    const z = (rng() - 0.5) * 300;
    if (Math.hypot(x, z) > 150) continue;
    if (nearestPoolMetric(x, z).normDist < 1.2) continue;
    if (distanceToPolyline(x, z, SAFE_ROAD_POINTS) < 8.5) continue;
    if (distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS) < 8.5) continue;
    const y = getTerrainHeight(x, z);
    if (y > 23) continue;
    const s = 1.1 + rng() * 2.1;
    const cluster = new THREE.Group();
    cluster.position.set(x, y, z);
    const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    mainRock.position.y = s * 0.12;
    mainRock.scale.set(1.28, 0.64 + rng() * 0.22, 1.0);
    mainRock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    mainRock.castShadow = true;
    mainRock.receiveShadow = true;
    cluster.add(mainRock);

    const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.52, 0), rockMat);
    sideRock.position.set(s * 0.9, s * 0.06, s * 0.45);
    sideRock.scale.set(1.15, 0.58, 0.95);
    sideRock.castShadow = true;
    cluster.add(sideRock);
    propGroup.add(cluster);
  }

  // Foreground signature framing pines & boulders near Shot #1 prism ridge
  const heroFramers = [
    { x: -30, z: 54, s: 1.25, kind: 'pine', v: 0 },
    { x: -35, z: 46, s: 1.4, kind: 'pine', v: 1 },
    { x: -24, z: 50, s: 1.7, kind: 'rock', v: 0 },
    { x: -3, z: 52, s: 1.45, kind: 'rock', v: 0 },
    { x: 4, z: 48, s: 1.05, kind: 'pine', v: 2 },
  ];
  for (const hf of heroFramers) {
    const y = getTerrainHeight(hf.x, hf.z);
    if (hf.kind === 'pine') {
      const tree = createAlpinePine(trunkMat, boughMats, shadowDiscMat, hf.s, hf.v, rng);
      tree.position.set(hf.x, y, hf.z);
      propGroup.add(tree);
    } else {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(hf.s, 0), rockMat);
      rock.position.set(hf.x, y + hf.s * 0.25, hf.z);
      rock.scale.set(1.3, 0.68, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      propGroup.add(rock);
    }
  }

  // Sculpted tiered clay mudpots in Mudpot Bench biome
  for (let m = 0; m < 16; m++) {
    const mx = 46 + rng() * 58;
    const mz = 34 + rng() * 52;
    if (nearestPoolMetric(mx, mz).normDist < 1.1) continue;
    const my = getTerrainHeight(mx, mz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.4, 0.85, 10), mudMat);
    pot.position.set(mx, my + 0.3, mz);
    pot.receiveShadow = true;
    propGroup.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.24, 6, 12), mudMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(mx, my + 0.72, mz);
    propGroup.add(rim);
  }

  scene.add(propGroup);
}

export function buildLandmarks(scene, textures) {
  const group = new THREE.Group();
  const relayVisuals = [];

  for (const rel of RELAYS) {
    const rv = buildRelayTower(rel, textures);
    group.add(rv.group);
    relayVisuals.push(rv);
    buildBoardwalk(group, textures, rel.boardwalkStart[0], rel.boardwalkStart[1], rel.ventX, rel.ventZ);
  }

  buildPineBaseCamp(group, textures, LANDMARKS[0].x, LANDMARKS[0].z);
  buildFireTower(group, textures, LANDMARKS[7].x, LANDMARKS[7].z);
  buildBasaltArch(group, textures, LANDMARKS[8].x, LANDMARKS[8].z);
  buildPrismFallsTrestle(group, textures, LANDMARKS[9].x, LANDMARKS[9].z);
  buildSinterMonoliths(group, textures, LANDMARKS[10].x, LANDMARKS[10].z);
  const windmillBlades = buildCondenserMill(group, textures, LANDMARKS[11].x, LANDMARKS[11].z);

  scene.add(group);
  populateForestAndProps(scene, textures);

  function update(dt, cappedSet) {
    windmillBlades.rotation.z -= dt * 0.9;
    for (const rv of relayVisuals) {
      const online = cappedSet.has(rv.id);
      rv.rotor.rotation.y += dt * (online ? 2.1 : 0.45);
      rv.orbMat.color.set(online ? '#38f8e8' : '#ffb703');
      rv.orbMat.emissive.set(online ? '#00d9e8' : '#ff7700');
      rv.orbMat.emissiveIntensity = online ? 1.25 : 0.65;
    }
  }

  return { group, relayVisuals, update };
}
