// 12 handcrafted 3D landmarks, wooden ranger boardwalks, layered pine forest, and basalt boulders.
import * as THREE from '../vendor/three.min.js';
import { createRng, LANDMARKS, PRISM_POOLS, RELAYS, SAFE_ROAD_POINTS, SHORTCUT_ROUTE_POINTS } from './config.js';
import { distanceToPolyline, getBiomeAt, getTerrainHeight, nearestPoolMetric } from './terrain.js';

function buildBoardwalk(group, textures, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(4, Math.floor(dist / 3.2));
  const yaw = Math.atan2(dx, dz);

  const plankMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.85,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: '#4d3622', roughness: 0.9 });
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#ff5a36',
    emissive: '#7a1f0a',
    emissiveIntensity: 0.2,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + dx * t;
    const z = az + dz * t;
    const y = Math.max(getTerrainHeight(x, z), 0.72) + 0.82;

    if (i < steps) {
      const segLen = dist / steps + 0.15;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, segLen), plankMat);
      const nx = ax + dx * ((i + 0.5) / steps);
      const nz = az + dz * ((i + 0.5) / steps);
      const ny = Math.max(getTerrainHeight(nx, nz), 0.72) + 0.82;
      deck.position.set(nx, ny, nz);
      deck.rotation.y = yaw;
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);
    }

    // Pilings & side handrails
    const px = Math.cos(yaw) * 1.32;
    const pz = -Math.sin(yaw) * 1.32;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.3, 6), postMat);
      post.position.set(x + px * side, y - 0.1, z + pz * side);
      post.castShadow = true;
      group.add(post);
    }
    if (i % 3 === 1) {
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 3), flagMat);
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(x + px + 0.3, y + 0.88, z + pz);
      group.add(pennant);
    }
  }
}

function buildRelayTower(rel, textures) {
  const isObs = rel.id === 5;
  const g = new THREE.Group();
  const baseY = getTerrainHeight(rel.x, rel.z);
  g.position.set(rel.x, baseY, rel.z);

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#4d5260', roughness: 0.82 });
  const copperMat = new THREE.MeshStandardMaterial({
    map: textures.copper,
    metalness: 0.55,
    roughness: 0.35,
  });
  const orbMat = new THREE.MeshStandardMaterial({
    color: '#ffb703',
    emissive: new THREE.Color('#ff8800'),
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.25,
  });

  if (isObs) {
    // Grand Obsidian Dome Observatory landmark at North Summit
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.5, 5.5, 12), stoneMat);
    plinth.position.y = 2.6;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 10.6, 5.0, 12), copperMat);
    upperDeck.position.y = 7.6;
    upperDeck.castShadow = true;
    g.add(upperDeck);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(8.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), orbMat);
    dome.position.y = 10.0;
    dome.castShadow = true;
    g.add(dome);

    // Copper architectural ribs over observatory dome
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(8.55, 0.36, 8, 20, Math.PI), copperMat);
      rib.position.y = 10.0;
      rib.rotation.y = (r * Math.PI) / 6;
      g.add(rib);
    }

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.3, 13.5, 8), copperMat);
    spire.position.y = 23.5;
    spire.castShadow = true;
    g.add(spire);

    const rotor = new THREE.Group();
    rotor.position.y = 29.8;
    const dish = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 12, 1, true), copperMat);
    dish.rotation.x = Math.PI * 0.36;
    rotor.add(dish);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), orbMat);
    crown.position.y = 1.6;
    rotor.add(crown);
    g.add(rotor);

    return { group: g, orbMat, rotor, id: rel.id };
  }

  // Tall copper-and-basalt geothermal relay spire (22m high — clearly visible across horizon!)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.8, 3.2, 8), stoneMat);
  base.position.y = 1.5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.4, 15.5, 8), copperMat);
  shaft.position.y = 10.4;
  shaft.castShadow = true;
  g.add(shaft);

  // Structural copper fins for dramatic silhouette
  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 11.5, 3.2), copperMat);
    const a = (f * Math.PI) / 2;
    fin.position.set(Math.cos(a) * 1.8, 9.0, Math.sin(a) * 1.8);
    fin.rotation.y = -a;
    fin.castShadow = true;
    g.add(fin);
  }

  const orb = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 12), orbMat);
  orb.position.y = 19.6;
  orb.castShadow = true;
  g.add(orb);

  const rotor = new THREE.Group();
  rotor.position.y = 19.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.25, 8, 20), copperMat);
  ring.rotation.x = Math.PI * 0.35;
  rotor.add(ring);
  g.add(rotor);

  return { group: g, orbMat, rotor, id: rel.id };
}

function buildPineBaseCamp(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c84228', roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffe89c',
    emissive: '#f5b027',
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });

  // Ranger survey cabin set cleanly on the west side of base camp
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.8, 7.6), woodMat);
  cabin.position.set(-10, 2.4, -7);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.6, 4), roofMat);
  roof.position.set(-10, 6.5, -7);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.05, 1, 0.78);
  roof.castShadow = true;
  g.add(roof);

  const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.2), glassMat);
  win.position.set(-10, 2.8, -3.15);
  g.add(win);

  // Striped red-and-cream expedition tent well clear of the rover parking apron
  const tentMat = new THREE.MeshStandardMaterial({ color: '#f7f1e3', roughness: 0.75 });
  const tent = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.0, 6), tentMat);
  tent.position.set(-1.5, 2.0, -11.5);
  tent.castShadow = true;
  g.add(tent);
  const tentCap = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.7, 6), roofMat);
  tentCap.position.set(-1.5, 3.25, -11.5);
  g.add(tentCap);

  // Compact trailhead fork marker with contrasting amber/teal directional blades
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 6), woodMat);
  pole.position.set(10.5, 2.1, -6.5);
  pole.castShadow = true;
  g.add(pole);
  const signA = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#2ee6c5' }));
  signA.position.set(11.4, 3.8, -6.5);
  signA.rotation.z = -Math.PI / 2;
  g.add(signA);
  const signB = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#ffd21f' }));
  signB.position.set(9.6, 3.1, -6.5);
  signB.rotation.z = Math.PI / 2;
  g.add(signB);

  // Supply crates & yellow fuel drums beside the cabin
  const drumMat = new THREE.MeshStandardMaterial({ color: '#f2b705', metalness: 0.35, roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.45, 10), drumMat);
    drum.position.set(-4.2 + i * 1.4, 0.72, -3.6);
    drum.castShadow = true;
    g.add(drum);
  }

  group.add(g);
}

function buildFireTower(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#d4452b', roughness: 0.5 });

  // Four angled wooden stilt legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 22, 6), woodMat);
      leg.position.set(sx * 2.8, 10.5, sz * 2.8);
      leg.rotation.z = sx * 0.08;
      leg.rotation.x = -sz * 0.08;
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 7.2), woodMat);
  deck.position.y = 20.5;
  deck.castShadow = true;
  g.add(deck);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.8, 5.0), woodMat);
  cab.position.y = 22.6;
  cab.castShadow = true;
  g.add(cab);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 4), roofMat);
  roof.position.y = 25.8;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  group.add(g);
}

function buildBasaltArch(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y - 1.2, z);
  g.rotation.y = 0.45;
  const mat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#828894', roughness: 0.82 });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(15.5, 3.6, 9, 18, Math.PI), mat);
  arch.position.y = 4.5;
  arch.castShadow = true;
  arch.receiveShadow = true;
  g.add(arch);

  for (const side of [-15.5, 15.5]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.8, 10, 8), mat);
    pillar.position.set(side, 3.5, 0);
    pillar.castShadow = true;
    g.add(pillar);
  }
  group.add(g);
}

function buildPrismFallsTrestle(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = -0.3;

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.86 });
  const span = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.8, 34), woodMat);
  span.position.y = 9.5;
  span.castShadow = true;
  span.receiveShadow = true;
  g.add(span);

  for (let b = -12; b <= 12; b += 6) {
    for (const s of [-2.1, 2.1]) {
      const bent = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 12, 6), woodMat);
      bent.position.set(s, 4.2, b);
      bent.castShadow = true;
      g.add(bent);
    }
  }

  // Cascading turquoise mineral waterfall beside the trestle
  const fallsMat = new THREE.MeshStandardMaterial({
    color: '#19e2eb',
    emissive: '#008c99',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.88,
    roughness: 0.12,
  });
  const falls = new THREE.Mesh(new THREE.BoxGeometry(7.2, 16, 1.4), fallsMat);
  falls.position.set(4.5, 4.5, 0);
  falls.rotation.z = 0.28;
  g.add(falls);
  group.add(g);
}

function buildSinterMonoliths(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({
    map: textures.terrainDetail,
    color: '#f0d89a',
    roughness: 0.72,
  });
  const specs = [
    [0, 0, 3.2, 19.5],
    [-6.5, 3.5, 2.4, 14.0],
    [5.8, -2.5, 2.6, 15.8],
    [-2.5, -5.8, 1.9, 10.5],
  ];
  for (const [ox, oz, rad, h] of specs) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.32, rad, h, 9), mat);
    spire.position.set(ox, h * 0.45, oz);
    spire.castShadow = true;
    spire.receiveShadow = true;
    g.add(spire);
  }
  group.add(g);
}

function buildCondenserMill(group, textures, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const towerMat = new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#d93829', roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.4, 21, 8), towerMat);
  body.position.y = 10.2;
  body.castShadow = true;
  g.add(body);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.0, 3.4, 8), trimMat);
  cap.position.y = 22.0;
  cap.castShadow = true;
  g.add(cap);

  const blades = new THREE.Group();
  blades.position.set(0, 18.8, 2.8);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.8, 0.18), trimMat);
    const a = (i * Math.PI) / 3;
    b.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0);
    b.rotation.z = a - Math.PI / 2;
    b.castShadow = true;
    blades.add(b);
  }
  g.add(blades);
  group.add(g);
  return blades;
}

function populateForestAndProps(scene, textures) {
  const rng = createRng(8842);
  const propGroup = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.92 });
  const foliageA = new THREE.MeshStandardMaterial({ color: '#1b5a3d', roughness: 0.85 });
  const foliageB = new THREE.MeshStandardMaterial({ color: '#277049', roughness: 0.82 });
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#616670', roughness: 0.88 });
  const mudMat = new THREE.MeshStandardMaterial({ color: '#d89b5a', roughness: 0.68 });

  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: '#0d1a14',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  // 235 multi-tiered conifer pine trees (layered crowns + contact shadows; clear camp sightline)
  let planted = 0;
  let attempts = 0;
  while (planted < 235 && attempts < 1500) {
    attempts++;
    const x = (rng() - 0.5) * 410;
    const z = (rng() - 0.5) * 410;
    const r = Math.hypot(x, z);
    if (r > 196) continue;
    const biome = getBiomeAt(x, z);
    if (biome === 'prism') continue;
    if (nearestPoolMetric(x, z).normDist < 1.48) continue;
    if (distanceToPolyline(x, z, SAFE_ROAD_POINTS) < 9.5) continue;
    if (distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS) < 9.5) continue;
    // Keep Shot #2 camp panorama and Shot #3 boardwalk sightlines unobstructed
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
    const scale = 0.85 + rng() * 0.95;
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const ao = new THREE.Mesh(new THREE.CircleGeometry(2.6 * scale, 10), shadowDiscMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.12;
    tree.add(ao);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 3.2 * scale, 6), trunkMat);
    trunk.position.y = 1.5 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const fMat = planted % 2 === 0 ? foliageA : foliageB;
    for (let t = 0; t < 3; t++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((2.7 - t * 0.62) * scale, (3.9 - t * 0.4) * scale, 7),
        fMat,
      );
      cone.position.y = (3.6 + t * 2.3) * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    propGroup.add(tree);
    planted++;
  }

  // 85 deeply embedded basalt boulders (never pasted on snowy peaks or roads!)
  for (let i = 0; i < 85; i++) {
    const x = (rng() - 0.5) * 300;
    const z = (rng() - 0.5) * 300;
    if (Math.hypot(x, z) > 152) continue;
    if (nearestPoolMetric(x, z).normDist < 1.2) continue;
    if (distanceToPolyline(x, z, SAFE_ROAD_POINTS) < 8.5) continue;
    if (distanceToPolyline(x, z, SHORTCUT_ROUTE_POINTS) < 8.5) continue;
    const y = getTerrainHeight(x, z);
    if (y > 24) continue;
    const s = 1.1 + rng() * 2.2;
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    boulder.position.set(x, y + s * 0.1, z);
    boulder.scale.set(1.25, 0.65 + rng() * 0.25, 1.0);
    boulder.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    propGroup.add(boulder);
  }

  // Foreground signature framing pines & boulders near Shot #1 prism ridge for rich depth
  const heroFramers = [
    { x: -30, z: 54, s: 1.25, kind: 'pine' },
    { x: -35, z: 46, s: 1.45, kind: 'pine' },
    { x: -24, z: 50, s: 1.8, kind: 'rock' },
    { x: -3, z: 52, s: 1.5, kind: 'rock' },
    { x: 4, z: 48, s: 1.1, kind: 'pine' },
  ];
  for (const hf of heroFramers) {
    const y = getTerrainHeight(hf.x, hf.z);
    if (hf.kind === 'pine') {
      const tree = new THREE.Group();
      tree.position.set(hf.x, y, hf.z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * hf.s, 0.48 * hf.s, 3.4 * hf.s, 6), trunkMat);
      trunk.position.y = 1.6 * hf.s;
      trunk.castShadow = true;
      tree.add(trunk);
      for (let t = 0; t < 3; t++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry((2.8 - t * 0.65) * hf.s, (4.0 - t * 0.4) * hf.s, 7),
          foliageA,
        );
        cone.position.y = (3.8 + t * 2.4) * hf.s;
        cone.castShadow = true;
        tree.add(cone);
      }
      propGroup.add(tree);
    } else {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(hf.s, 0), rockMat);
      rock.position.set(hf.x, y + hf.s * 0.38, hf.z);
      rock.scale.set(1.3, 0.72, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      propGroup.add(rock);
    }
  }

  // Bubbling clay mudpots in Mudpot Bench biome
  for (let m = 0; m < 16; m++) {
    const mx = 46 + rng() * 58;
    const mz = 34 + rng() * 52;
    if (nearestPoolMetric(mx, mz).normDist < 1.1) continue;
    const my = getTerrainHeight(mx, mz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 0.9, 10), mudMat);
    pot.position.set(mx, my + 0.35, mz);
    pot.receiveShadow = true;
    propGroup.add(pot);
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
