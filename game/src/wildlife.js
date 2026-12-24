// Living ambient caldera actors: grazing elk herds, circling hawks, flapping windsocks, and victory flares.
import * as THREE from '../vendor/three.min.js';
import { LANDMARKS } from './config.js';
import { getTerrainHeight } from './terrain.js';

function createElkMesh() {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.88 });
  const maneMat = new THREE.MeshStandardMaterial({ color: '#472f1d', roughness: 0.9 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#e6d8bd', roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2.3), coatMat);
  body.position.y = 1.55;
  body.castShadow = true;
  g.add(body);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, 0.75), maneMat);
  neck.position.set(0, 2.2, 1.05);
  neck.rotation.x = 0.35;
  neck.castShadow = true;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.95), coatMat);
  head.position.set(0, 2.75, 1.48);
  head.castShadow = true;
  g.add(head);

  for (const s of [-1, 1]) {
    const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 5), antlerMat);
    antler.position.set(s * 0.38, 3.3, 1.28);
    antler.rotation.z = -s * 0.55;
    antler.rotation.x = -0.25;
    g.add(antler);
  }

  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.25, 6), maneMat);
      leg.position.set(sx, 0.62, sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const ao = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 10),
    new THREE.MeshBasicMaterial({ color: '#0d1512', transparent: true, opacity: 0.32, depthWrite: false }),
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.08;
  g.add(ao);
  return g;
}

function createHawkMesh() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.75 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.5, 5), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.55), mat);
  leftWing.position.set(-1.05, 0, 0);
  g.add(leftWing);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.55), mat);
  rightWing.position.set(1.05, 0, 0);
  g.add(rightWing);

  return { group: g, leftWing, rightWing };
}

function createWindsock(x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 7.6, 6),
    new THREE.MeshStandardMaterial({ color: '#dce4ea', metalness: 0.4, roughness: 0.4 }),
  );
  pole.position.y = 3.8;
  pole.castShadow = true;
  g.add(pole);

  const sockGroup = new THREE.Group();
  sockGroup.position.y = 7.25;
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#ff5a1f', roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36 - i * 0.06, 0.42 - i * 0.06, 0.85, 8),
      i % 2 === 0 ? orangeMat : whiteMat,
    );
    seg.rotation.z = Math.PI / 2;
    seg.position.x = 0.5 + i * 0.82;
    sockGroup.add(seg);
  }
  g.add(sockGroup);
  return { group: g, sockGroup };
}

export function createWildlife(scene, textures) {
  // Elk herds well-spaced with zero overlap (Pine Rim, Shot #1 treeline, Observatory meadow)
  const elkSpecs = [
    { cx: -46, cz: 36, rad: 4.5, phase: 0.2 },
    { cx: -39, cz: 26, rad: 4.0, phase: 2.1 },
    { cx: -55, cz: 22, rad: 4.5, phase: 4.2 },
    { cx: -92, cz: 88, rad: 4.0, phase: 0.8 },
    { cx: -82, cz: 78, rad: 4.0, phase: 2.6 },
    { cx: 28, cz: -94, rad: 4.0, phase: 1.1 },
    { cx: -26, cz: -92, rad: 4.5, phase: 3.4 },
    { cx: -64, cz: -64, rad: 5.0, phase: 4.0 },
  ];

  const elkList = elkSpecs.map((sp) => {
    const mesh = createElkMesh();
    scene.add(mesh);
    return { ...sp, mesh };
  });

  // High-circling caldera hawks visible against the sunlit sky & steam columns
  const hawkSpecs = [
    { cx: 8, cz: 4, rad: 38, alt: 44, speed: 0.38, phase: 0.0 },
    { cx: 14, cz: -10, rad: 44, alt: 52, speed: 0.34, phase: 2.1 },
    { cx: -52, cz: -20, rad: 36, alt: 46, speed: 0.41, phase: 4.0 },
    { cx: 4, cz: -115, rad: 42, alt: 62, speed: 0.32, phase: 1.2 },
    { cx: -98, cz: 82, rad: 34, alt: 40, speed: 0.36, phase: 3.1 },
  ];

  const hawks = hawkSpecs.map((sp) => {
    const hk = createHawkMesh();
    scene.add(hk.group);
    return { ...sp, ...hk };
  });

  // Flapping orange-white surveyor windsocks placed cleanly clear of ramps & lenses
  const windsockCoords = [
    [LANDMARKS[0].x - 6, LANDMARKS[0].z - 16],
    [-44, 30],
    [-94, -22],
    [-22, -124],
    [76, 62],
  ];
  const windsocks = windsockCoords.map(([x, z]) => {
    const ws = createWindsock(x, z);
    scene.add(ws.group);
    return ws;
  });

  // Celebratory emerald/gold/coral signal flares & sky starbursts (active when 6/6 stabilized)
  const flareCoords = [
    [LANDMARKS[0].x, LANDMARKS[0].z, '#ff5964'],
    [-22, -62, '#ffd21f'],
    [28, -12, '#38f8e8'],
    [-48, 74, '#ff9f1c'],
  ];
  const flares = flareCoords.map(([x, z, hex]) => {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 12, z);
    const puffs = [];
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.steamPuff,
          color: hex,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        }),
      );
      g.add(sp);
      puffs.push({ sprite: sp, phase: i / 14 });
    }
    const burst = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.6, 0),
      new THREE.MeshBasicMaterial({ color: hex }),
    );
    burst.position.set(4, 48, -2);
    g.add(burst);
    g.visible = false;
    scene.add(g);
    return { group: g, puffs, burst };
  });

  function update(elapsed, allStabilized) {
    for (const e of elkList) {
      const ang = e.phase + elapsed * 0.14;
      const x = e.cx + Math.cos(ang) * e.rad;
      const z = e.cz + Math.sin(ang) * e.rad;
      e.mesh.position.set(x, getTerrainHeight(x, z), z);
      e.mesh.rotation.y = -ang;
    }

    for (const h of hawks) {
      const a = h.phase + elapsed * h.speed;
      const x = h.cx + Math.cos(a) * h.rad;
      const z = h.cz + Math.sin(a) * h.rad;
      const y = h.alt + Math.sin(elapsed * 1.2 + h.phase) * 2.5;
      h.group.position.set(x, y, z);
      h.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 6.5 + h.phase * 4) * 0.34;
      h.leftWing.rotation.z = flap;
      h.rightWing.rotation.z = -flap;
    }

    for (let i = 0; i < windsocks.length; i++) {
      const ws = windsocks[i];
      ws.sockGroup.rotation.y = 0.55 + Math.sin(elapsed * 2.4 + i) * 0.18;
      ws.sockGroup.rotation.z = -0.1 + Math.sin(elapsed * 5.2 + i * 2) * 0.08;
    }

    for (const fl of flares) {
      fl.group.visible = allStabilized;
      if (!allStabilized) continue;
      for (const p of fl.puffs) {
        const life = (p.phase + elapsed * 0.45) % 1;
        p.sprite.position.set(life * 8, life * 48, -life * 4);
        const s = 3.2 + life * 12;
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = 0.85 * Math.sin(life * Math.PI);
      }
    }
  }

  return { elkList, hawks, windsocks, flares, update };
}
