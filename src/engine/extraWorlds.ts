import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CityId, GraphicsQuality } from '../types/studio';
import {
  createAwningTexture,
  createBuildingFacadeTexture,
  createClockDialTexture,
  createFollowerBillboardTexture,
  createGrassParkTexture,
  createInteriorFloorTexture,
  createIntersectionTexture,
  createPortalTexture,
  createPriceTagTexture,
  createRoadTexture,
  createSignTexture,
  createStoneTexture,
  createTeaPatternTexture,
  createTileTexture,
  createWoodBoardwalkTexture,
} from './textures';

export interface WorldResourcePool {
  geo: <T extends THREE.BufferGeometry>(g: T) => T;
  mat: <T extends THREE.Material>(m: T) => T;
  tex: <T extends THREE.Texture>(t: T) => T;
}

export interface MovingVehicleSpec {
  mesh: THREE.Group;
  wheels: THREE.Mesh[];
  axis: 'z' | 'x';
  lanePos: number;
  speed: number;
  dir: number;
  range: number;
  startPos: number;
  yPos: number;
}

export interface CityNpcSpec {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  behavior: 'walk' | 'talk' | 'enter_shop';
  sideX: number;
  startZ: number;
  speed: number;
  dir: number;
  range: number;
  phase: number;
  baseY: number;
  shopX: number;
}

export function buildPlazaLocation(
  cityId: CityId,
  pool: WorldResourcePool,
  animatedObjects: ((t: number) => void)[],
  quality: GraphicsQuality
): THREE.Group {
  const g = new THREE.Group();
  const isSnow = cityId === 'sirli' || cityId === 'muz';
  const isFamous = cityId === 'mashhur';
  const isMoney = cityId === 'pul';

  // Wide plaza floor
  const floorTex = pool.tex(
    isSnow
      ? createTileTexture('#e2e8f0', '#cbd5e1', '#bae6fd')
      : createStoneTexture(isFamous ? '#334155' : '#475569', '#1e293b')
  );
  const ground = new THREE.Mesh(
    pool.geo(new THREE.PlaneGeometry(240, 240)),
    pool.mat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: isSnow ? 0.45 : 0.72 }))
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);

  // Alpine snow-capped mountains + dense pine hills on horizon
  const mtnMat = pool.mat(new THREE.MeshStandardMaterial({ color: isSnow ? '#334155' : '#1e293b', roughness: 0.85 }));
  const capMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }));
  const pineTrunk = pool.mat(new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 }));
  const pineLeaf = pool.mat(new THREE.MeshStandardMaterial({ color: isSnow ? '#15803d' : '#16a34a', roughness: 0.78 }));

  if (isSnow || cityId === 'vaqt') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 78 + (i % 3) * 14;
      const mh = 26 + (i % 4) * 10;
      const peak = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(19, mh, 6)), mtnMat);
      peak.position.set(Math.cos(a) * dist, mh / 2 - 2, Math.sin(a) * dist);
      g.add(peak);
      if (isSnow) {
        const snowCap = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(8.5, mh * 0.42, 6)), capMat);
        snowCap.position.set(Math.cos(a) * dist, mh * 0.78, Math.sin(a) * dist);
        g.add(snowCap);
      }
    }
    for (let i = 0; i < (quality === 'low' ? 10 : 20); i++) {
      const px = (i % 2 === 0 ? -1 : 1) * (18 + (i % 4) * 5.5);
      const pz = -56 + i * 5.2;
      const trunk = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.28, 0.36, 2.4, 6)), pineTrunk);
      trunk.position.set(px, 1.2, pz);
      const c1 = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(2.2, 3.2, 6)), pineLeaf);
      c1.position.set(px, 3.2, pz);
      const c2 = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(1.5, 2.6, 6)), pineLeaf);
      c2.position.set(px, 5.1, pz);
      g.add(trunk, c1, c2);
    }
  }

  // Colorful town facades lining the square
  const housePalette = isSnow
    ? ['#dc2626', '#2563eb', '#f59e0b', '#16a34a']
    : ['#f8fafc', '#fde047', '#ec4899', '#38bdf8'];
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 4; i++) {
      const z = -34 + i * 15;
      const w = 8.5;
      const h = 10 + (i % 2) * 3;
      const fac = pool.tex(createBuildingFacadeTexture(housePalette[(i + (side > 0 ? 1 : 0)) % housePalette.length], '#fef9c3', '#1e293b', 5, 3));
      const b = new THREE.Mesh(
        pool.geo(new RoundedBoxGeometry(w, h, 9, 2, 0.16)),
        pool.mat(new THREE.MeshStandardMaterial({ map: fac, roughness: 0.65 }))
      );
      b.position.set(side * 19, h / 2, z);
      b.castShadow = true;
      g.add(b);
      const roof = new THREE.Mesh(
        pool.geo(new THREE.ConeGeometry(6.6, 3.6, 4)),
        pool.mat(new THREE.MeshStandardMaterial({ color: isSnow ? '#f8fafc' : '#334155', roughness: 0.6 }))
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.set(side * 19, h + 1.8, z);
      g.add(roof);
    }
  }

  if (cityId === 'sirli') {
    // TWIN MYSTERY PORTALS: Red Balloon Door (left) vs Frosted Ice Portal (right)!
    const goldMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.72 }));
    const redDoorMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 }));
    const redFrame = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(4.8, 7.6, 0.95, 2, 0.12)), goldMat);
    redFrame.position.set(-5.6, 3.8, -11.5);
    const redDoor = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(3.8, 6.8, 0.55, 2, 0.08)), redDoorMat);
    redDoor.position.set(-5.6, 3.55, -11.35);
    g.add(redFrame, redDoor);

    const balloonCols = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316'];
    const balloons: THREE.Mesh[] = [];
    for (let b = 0; b < 7; b++) {
      const bm = new THREE.Mesh(
        pool.geo(new THREE.SphereGeometry(0.46, 12, 10)),
        pool.mat(new THREE.MeshStandardMaterial({ color: balloonCols[b % balloonCols.length], roughness: 0.28 }))
      );
      bm.scale.set(0.88, 1.15, 0.88);
      bm.position.set(-7.1 + (b % 3) * 1.45, 2.2 + Math.floor(b / 3) * 1.9, -10.85);
      g.add(bm);
      balloons.push(bm);
    }

    // Frosted Dark Ice Portal (right)
    const iceFrameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.28, metalness: 0.6 }));
    const icePortalTex = pool.tex(createPortalTexture('#bae6fd', '#1e293b'));
    const iceFrame = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(4.8, 7.6, 1.15, 2, 0.12)), iceFrameMat);
    iceFrame.position.set(5.6, 3.8, -11.5);
    const iceSheet = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(3.8, 6.7)),
      pool.mat(new THREE.MeshBasicMaterial({ map: icePortalTex, transparent: true, opacity: 0.92 }))
    );
    iceSheet.position.set(5.6, 3.55, -10.88);
    const frostMist = new THREE.Mesh(
      pool.geo(new THREE.CylinderGeometry(2.4, 2.6, 0.35, 16)),
      pool.mat(new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55 }))
    );
    frostMist.position.set(5.6, 0.2, -10.6);
    g.add(iceFrame, iceSheet, frostMist);

    animatedObjects.push((t) => {
      balloons.forEach((bm, idx) => {
        bm.position.y += Math.sin(t * 2.5 + idx) * 0.0025;
      });
      iceSheet.material.opacity = 0.78 + Math.sin(t * 3.1) * 0.16;
    });
  } else if (isFamous) {
    // Red-carpet VIP Runway + Spotlight Stage
    const carpet = new THREE.Mesh(
      pool.geo(new THREE.BoxGeometry(5.6, 0.12, 48)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.75 }))
    );
    carpet.position.set(0, 0.06, -4);
    const goldMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 }));
    for (let pz = -18; pz <= 10; pz += 5) {
      for (const sx of [-3.2, 3.2]) {
        const post = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.12, 0.16, 1.8, 8)), goldMat);
        post.position.set(sx, 0.9, pz);
        g.add(post);
      }
    }
    const stageArch = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(6.5, 0.55, 8, 28, Math.PI)), goldMat);
    stageArch.position.set(0, 2.2, -14);
    const signTex = pool.tex(createSignTexture('MASHHURLAR', 'YULDUZLAR MAYDONI', '#831843', '#facc15', '#ffffff'));
    const screen = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(10.5, 4.2)), pool.mat(new THREE.MeshBasicMaterial({ map: signTex })));
    screen.position.set(0, 7.2, -14.2);
    g.add(carpet, stageArch, screen);
  } else {
    // Monumental Central Monument (Hourglass / Vault)
    const accentColor = isMoney ? '#facc15' : '#38bdf8';
    const ring = new THREE.Mesh(
      pool.geo(new THREE.TorusGeometry(4.4, 0.45, 10, 32)),
      pool.mat(new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.65, metalness: 0.7 }))
    );
    ring.position.set(0, 6.2, -12.5);
    g.add(ring);
    animatedObjects.push((t) => {
      ring.rotation.y = t * 0.7;
    });
  }

  return g;
}

export function buildMahallaTableLocation(
  cityId: CityId,
  pool: WorldResourcePool,
  animatedObjects: ((t: number) => void)[]
): THREE.Group {
  const g = new THREE.Group();

  // Warm Uzbek courtyard pavement + gentle green hills
  const courtFloor = new THREE.Mesh(
    pool.geo(new THREE.PlaneGeometry(180, 180)),
    pool.mat(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 }))
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.receiveShadow = true;
  g.add(courtFloor);

  // Rolling sunny green mahalla hills in distance
  const hillMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#bef264', roughness: 0.88 }));
  for (const [hx, hz, hr] of [[-26, -42, 22], [18, -48, 28], [-38, -28, 18]]) {
    const hill = new THREE.Mesh(pool.geo(new THREE.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)), hillMat);
    hill.position.set(hx, -2, hz);
    g.add(hill);
  }

  // White courtyard wall with traditional blue & green Uzbek carved gates
  const wallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.75 }));
  const wall = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(34, 4.2, 0.8)), wallMat);
  wall.position.set(-4, 2.1, -16);
  g.add(wall);

  const gateBlue = new THREE.Mesh(
    pool.geo(new THREE.BoxGeometry(3.4, 3.8, 0.95)),
    pool.mat(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.5 }))
  );
  gateBlue.position.set(-6, 1.9, -15.9);
  const gateGreen = new THREE.Mesh(
    pool.geo(new THREE.BoxGeometry(3.0, 3.6, 0.95)),
    pool.mat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 }))
  );
  gateGreen.position.set(0.5, 1.8, -15.9);
  g.add(gateBlue, gateGreen);

  // Lush courtyard trees
  const trunkMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
  const leafMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.65 }));
  for (const [tx, tz] of [[-12, -14], [-6, -18], [10, -14]]) {
    const tr = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.35, 0.45, 3.2, 7)), trunkMat);
    tr.position.set(tx, 1.6, tz);
    const crown = new THREE.Mesh(pool.geo(new THREE.DodecahedronGeometry(2.3, 1)), leafMat);
    crown.position.set(tx, 4.2, tz);
    crown.castShadow = true;
    g.add(tr, crown);
  }

  // Red woven Uzbek dasturxon carpet platform (ko'rpacha mat)
  const carpetMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.88 }));
  const carpet = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(10.8, 0.22, 10.8, 2, 0.06)), carpetMat);
  carpet.position.set(0, 0.11, -0.5);
  carpet.receiveShadow = true;
  g.add(carpet);

  // Colorful ko'rpacha sitting cushions around the table
  const cushionColors = ['#2563eb', '#eab308', '#ec4899', '#10b981', '#f97316'];
  const cushionAngles = [0.2, 1.45, 2.7, 3.95, 5.2];
  cushionAngles.forEach((a, i) => {
    const cush = new THREE.Mesh(
      pool.geo(new RoundedBoxGeometry(1.5, 0.18, 1.35, 2, 0.05)),
      pool.mat(new THREE.MeshStandardMaterial({ color: cushionColors[i % cushionColors.length], roughness: 0.85 }))
    );
    cush.position.set(Math.sin(a) * 3.15, 0.28, -0.5 + Math.cos(a) * 3.15);
    cush.rotation.y = a;
    g.add(cush);
  });

  // Central Low Round Xontaxta Tea Table
  const woodMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }));
  const tableTopMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.45 }));
  const tableLeg = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.65, 0.78, 0.95, 16)), woodMat);
  tableLeg.position.set(0, 0.62, -0.5);
  const tableTop = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(2.35, 2.35, 0.2, 24)), tableTopMat);
  tableTop.position.set(0, 1.15, -0.5);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  g.add(tableLeg, tableTop);

  // Paxta-gul Blue & White Teapot (Choynak) + Piyola cups + Sweets plates
  const teaTex = pool.tex(createTeaPatternTexture());
  const teaMat = pool.mat(new THREE.MeshStandardMaterial({ map: teaTex, roughness: 0.2 }));
  const teapotBody = new THREE.Mesh(pool.geo(new THREE.SphereGeometry(0.32, 14, 12)), teaMat);
  teapotBody.scale.set(1, 0.86, 1);
  teapotBody.position.set(0, 1.52, -0.5);
  const teapotLid = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12)), teaMat);
  teapotLid.position.set(0, 1.78, -0.5);
  const spout = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.05, 0.08, 0.3, 8)), teaMat);
  spout.position.set(0.32, 1.58, -0.5);
  spout.rotation.z = -0.65;
  g.add(teapotBody, teapotLid, spout);

  for (let p = 0; p < 5; p++) {
    const a = cushionAngles[p];
    const cup = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.14, 0.09, 0.15, 10)), teaMat);
    cup.position.set(Math.sin(a) * 1.45, 1.32, -0.5 + Math.cos(a) * 1.45);
    g.add(cup);
  }

  // Optional subtle steam puff floating from choynak
  const steamOrb = new THREE.Mesh(
    pool.geo(new THREE.SphereGeometry(0.12, 8, 8)),
    pool.mat(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4 }))
  );
  steamOrb.position.set(0.38, 1.85, -0.5);
  g.add(steamOrb);
  animatedObjects.push((t) => {
    steamOrb.position.y = 1.85 + ((t * 0.4) % 0.6);
    steamOrb.material.opacity = 0.45 * (1 - ((t * 0.4) % 0.6) / 0.6);
  });

  if (cityId === 'vaqt') {
    const clockMat = pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createClockDialTexture()) }));
    const clockSign = new THREE.Mesh(pool.geo(new THREE.CircleGeometry(1.4, 24)), clockMat);
    clockSign.position.set(-2.5, 2.5, -15.4);
    g.add(clockSign);
  }

  return g;
}

export function buildExtraCityExterior(
  cityId: 'vaqt' | 'mashhur' | 'pul' | 'sirli',
  pool: WorldResourcePool,
  sharedGeo: {
    wheel: THREE.CylinderGeometry;
    hub: THREE.CylinderGeometry;
    npcLeg: THREE.BoxGeometry;
    npcTorso: THREE.BoxGeometry;
    npcArm: THREE.BoxGeometry;
    npcHead: THREE.BoxGeometry;
    npcHair: THREE.BoxGeometry;
    lampBase: THREE.CylinderGeometry;
    lampPole: THREE.CylinderGeometry;
    lampArm: THREE.BoxGeometry;
    lampBulb: THREE.BoxGeometry;
    lampPool: THREE.CircleGeometry;
  },
  sharedCarMats: {
    trim: THREE.Material;
    glass: THREE.Material;
    wheel: THREE.Material;
    rim: THREE.Material;
    head: THREE.Material;
    tail: THREE.Material;
    beam: THREE.Material;
  },
  npcShirtMats: THREE.Material[],
  npcPantMats: THREE.Material[],
  npcSkinMats: THREE.Material[],
  npcHairMats: THREE.Material[],
  quality: GraphicsQuality,
  createVehicleFn: (color: string, variant: 'sedan' | 'suv' | 'van' | 'tram', clearcoat: boolean) => { mesh: THREE.Group; wheels: THREE.Mesh[] },
  createNpcFn: (s: THREE.Material, p: THREE.Material, sk: THREE.Material, h: THREE.Material) => { mesh: THREE.Group; leftLeg: THREE.Mesh; rightLeg: THREE.Mesh; leftArm: THREE.Mesh; rightArm: THREE.Mesh },
  createLampFn: (poleMat: THREE.Material, bulbMat: THREE.Material, poolMat: THREE.Material, x: number, z: number, faceX: number) => THREE.Group,
  createShopFn: (w: number, awn: THREE.Material, sgn: THREE.Material, frm: THREE.Material, gls: THREE.Material, x: number, z: number, side: -1 | 1) => THREE.Group,
  createTreeFn: (trunk: THREE.Material, leaf: THREE.Material, v: 'blocky' | 'palm' | 'pine') => THREE.Group,
  vehicles: MovingVehicleSpec[],
  npcs: CityNpcSpec[],
  animatedObjects: ((t: number) => void)[]
): THREE.Group {
  const group = new THREE.Group();
  const bldgCount = quality === 'low' ? 6 : quality === 'medium' ? 8 : 10;
  const carCount = quality === 'low' ? 2 : quality === 'medium' ? 4 : 5;
  const npcCount = quality === 'low' ? 4 : quality === 'medium' ? 7 : 10;
  const useClearcoat = quality !== 'low';

  if (cityId === 'vaqt') {
    // VAQT SHAHRI — Green Speed Track Court, Sunlit Clock Towers & Floating Hourglass
    const grassTex = pool.tex(createGrassParkTexture('#4ade80', '#22c55e'));
    const ground = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(240, 240)),
      pool.mat(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.8 }))
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#334155', '#f8fafc', '#facc15'));
    const road = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 180)), pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 })));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    road.receiveShadow = true;
    group.add(road);

    // Bright green & white speed stadium wall behind hero (like Chest 12 / Speed 10 screenshot!)
    const wallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.45 }));
    const stripeMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }));
    const backCourt = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 9.5, 1.2)), wallMat);
    backCourt.position.set(0, 4.75, -18);
    const whiteBand = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36.2, 0.45, 1.35)), stripeMat);
    whiteBand.position.set(0, 5.2, -18);
    group.add(backCourt, whiteBand);

    // Giant Clock Dial Tower overlooking boulevard
    const clockFaceMat = pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createClockDialTexture()) }));
    const towerBody = new THREE.Mesh(
      pool.geo(new RoundedBoxGeometry(8, 28, 8, 2, 0.2)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.42 }))
    );
    towerBody.position.set(0, 14, -40);
    towerBody.castShadow = true;
    const clockDial = new THREE.Mesh(pool.geo(new THREE.CircleGeometry(3.2, 24)), clockFaceMat);
    clockDial.position.set(0, 21, -35.8);
    const spire = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(4.8, 7.5, 4)), pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.8, roughness: 0.2 })));
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 31.5, -40);
    group.add(towerBody, clockDial, spire);

    const facTex = pool.tex(createBuildingFacadeTexture('#0f766e', '#fef08a', '#134e4a', 10, 4));
    const bMat = pool.mat(new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.42 }));
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -62 + i * 14;
        if (z > -22 && z < -12) continue;
        const h = 13 + (i % 4) * 5;
        const b = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(9, h, 10, 2, 0.16)), bMat);
        b.position.set(side * 19.5, h / 2, z);
        b.castShadow = true;
        group.add(b);
      }
    }

    const carColors = ['#38bdf8', '#facc15', '#ffffff'];
    for (let i = 0; i < Math.min(4, carCount); i++) {
      const built = createVehicleFn(carColors[i % carColors.length], i % 2 === 0 ? 'sedan' : 'suv', useClearcoat);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -3.4 : 3.4, speed: 8.5 + i, dir, range: 64, startPos: -40 + i * 24, yPos: 0 });
    }
  } else if (cityId === 'mashhur') {
    // MASHHURLAR SHAHRI — PIZZA & BOOKS avenue, Streetlamps, Fairytale Palace Gates & Black Police/VIP Cruisers
    const grassTex = pool.tex(createGrassParkTexture('#475569', '#334155'));
    const ground = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(240, 240)), pool.mat(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.85 })));
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#475569', '#ffffff', '#facc15'));
    const sideTex = pool.tex(createTileTexture('#cbd5e1', '#94a3b8'));
    const road = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 180)), pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 })));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    road.receiveShadow = true;
    group.add(road);

    for (const sx of [-11.5, 11.5]) {
      const sw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9, 0.28, 170)), pool.mat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.65 })));
      sw.position.set(sx, 0.14, 0);
      sw.receiveShadow = true;
      group.add(sw);
    }

    // PIZZA & BOOKS pastel storefront facades
    const shopConfigs = [
      { title: 'PIZZA', sub: 'ITALIAN CAFE', bg: '#fca5a5', border: '#16a34a', text: '#15803d', awnA: '#16a34a', awnB: '#ffffff' },
      { title: 'BOOKS', sub: 'SHAHAR KUTUBXONASI', bg: '#86efac', border: '#0f172a', text: '#0f172a', awnA: '#2563eb', awnB: '#ffffff' },
      { title: 'VIP CLUB', sub: 'MASHHURLAR', bg: '#f9a8d4', border: '#be185d', text: '#831843', awnA: '#db2777', awnB: '#fef08a' },
    ];
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 }));
    const glassMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15 }));
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const cfg = shopConfigs[i % shopConfigs.length];
        const z = -56 + i * 13.5;
        const b = new THREE.Mesh(
          pool.geo(new RoundedBoxGeometry(9, 12 + (i % 3) * 4, 11, 2, 0.14)),
          pool.mat(new THREE.MeshStandardMaterial({ color: cfg.bg, roughness: 0.62 }))
        );
        b.position.set(side * 20.5, (12 + (i % 3) * 4) / 2, z);
        b.castShadow = true;
        group.add(b);
        const awnMat = pool.mat(new THREE.MeshStandardMaterial({ map: pool.tex(createAwningTexture(cfg.awnA, cfg.awnB)), roughness: 0.7 }));
        const signMat = pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createSignTexture(cfg.title, cfg.sub, cfg.bg, cfg.border, cfg.text)) }));
        group.add(createShopFn(8.2, awnMat, signMat, frameMat, glassMat, side * 15.9, z, side));
      }
    }

    // Grand White Fairytale Academy Gate at horizon (z = -52)
    const palaceMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }));
    const gateMain = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(30, 16, 4, 2, 0.16)), palaceMat);
    gateMain.position.set(0, 8, -56);
    const ironGate = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(8, 7, 0.6)), pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75 })));
    ironGate.position.set(0, 3.5, -53.5);
    group.add(gateMain, ironGate);

    const poleMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.4 }));
    const bulbMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
    const poolMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.1, depthWrite: false }));
    for (const lz of [-44, -28, -12, 4, 20]) {
      group.add(createLampFn(poleMat, bulbMat, poolMat, -8.2, lz, 1));
      group.add(createLampFn(poleMat, bulbMat, poolMat, 8.2, lz, -1));
    }

    // Black Executive / Mafia Motorcade Sedans + Police Cruiser
    const carColors = ['#09090b', '#111827', '#1e3a8a', '#09090b'];
    for (let i = 0; i < Math.min(4, carCount); i++) {
      const built = createVehicleFn(carColors[i % carColors.length], i === 1 ? 'suv' : 'sedan', useClearcoat);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -3.4 : 3.4, speed: 6.5 + i, dir, range: 62, startPos: -42 + i * 24, yPos: 0 });
    }
  } else if (cityId === 'pul') {
    // PUL SHAHRI — Warm-Lit Night Suburban Cottages with White Picket Fences + Golden Bank Skyscrapers
    const lawnTex = pool.tex(createGrassParkTexture('#166534', '#14532d'));
    const ground = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(240, 240)), pool.mat(new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.9 })));
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#1f2937', '#cbd5e1', '#f8fafc'));
    const sideTex = pool.tex(createTileTexture('#94a3b8', '#64748b'));
    const road = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 180)), pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 })));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    road.receiveShadow = true;
    group.add(road);

    for (const sx of [-11.5, 11.5]) {
      const sw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(8.5, 0.28, 170)), pool.mat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.7 })));
      sw.position.set(sx, 0.14, 0);
      sw.receiveShadow = true;
      group.add(sw);
    }

    // Two-story warm-lit cottages with blue/teal gables & white picket fences!
    const cottageWalls = ['#fef3c7', '#93c5fd', '#fed7aa'];
    const roofColors = ['#1e3a8a', '#0f766e', '#7c2d12'];
    const fenceMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }));
    const winLitMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fde68a' }));
    const trunkMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 }));
    const leafMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 }));

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < Math.min(6, bldgCount); i++) {
        const z = -44 + i * 16;
        const cx = side * 20;
        const facTex = pool.tex(createBuildingFacadeTexture(cottageWalls[i % cottageWalls.length], '#fef08a', '#334155', 2, 3));
        const house = new THREE.Mesh(
          pool.geo(new RoundedBoxGeometry(10.5, 7.6, 10.5, 2, 0.14)),
          pool.mat(new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.68 }))
        );
        house.position.set(cx, 3.8, z);
        house.castShadow = true;
        const roof = new THREE.Mesh(
          pool.geo(new THREE.ConeGeometry(7.9, 4.2, 4)),
          pool.mat(new THREE.MeshStandardMaterial({ color: roofColors[i % roofColors.length], roughness: 0.6 }))
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.set(cx, 9.7, z);
        // Glowing porch & warm window glow
        const porchGlow = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(3.2, 3.6)), winLitMat);
        porchGlow.position.set(cx - side * 5.28, 2.2, z);
        porchGlow.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(house, roof, porchGlow);

        // White picket fence line along sidewalk
        const rail = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.18, 0.95, 13.5)), fenceMat);
        rail.position.set(side * 14.2, 0.6, z);
        group.add(rail);

        const tree = createTreeFn(trunkMat, leafMat, 'blocky');
        tree.position.set(side * 16, 0.05, z + 6.5);
        group.add(tree);
      }
    }

    // Golden Bank Vault Landmark tower at skyline end
    const bankMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.25 }));
    const goldMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.45, metalness: 0.85 }));
    const bankTower = new THREE.Mesh(pool.geo(new RoundedBoxGeometry(16, 26, 12, 2, 0.2)), bankMat);
    bankTower.position.set(0, 13, -58);
    const dollarBanner = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(11, 4.5)), pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createPriceTagTexture('$12,000')) })));
    dollarBanner.position.set(0, 18, -51.8);
    const vaultRing = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(3.2, 0.36, 10, 24)), goldMat);
    vaultRing.position.set(0, 6.5, -51.7);
    group.add(bankTower, dollarBanner, vaultRing);

    const poleMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
    const bulbMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    const poolMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.14, depthWrite: false }));
    for (const lz of [-36, -20, -4, 12, 28]) {
      group.add(createLampFn(poleMat, bulbMat, poolMat, -8.5, lz, 1));
      group.add(createLampFn(poleMat, bulbMat, poolMat, 8.5, lz, -1));
    }

    const carColors = ['#facc15', '#1e293b', '#e2e8f0'];
    for (let i = 0; i < Math.min(3, carCount); i++) {
      const built = createVehicleFn(carColors[i % carColors.length], 'sedan', useClearcoat);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -3.4 : 3.4, speed: 6.2 + i, dir, range: 60, startPos: -38 + i * 26, yPos: 0 });
    }
  } else {
    // SIRLI SHAHAR exterior — Snowy Alpine Town with Butcher Shop, Twin Portals Banner & Mahalla Courtyard Edge
    const snowTex = pool.tex(createTileTexture('#e2e8f0', '#cbd5e1', '#f8fafc'));
    const ground = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(240, 240)), pool.mat(new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.5 })));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#334155', '#e2e8f0', '#38bdf8'));
    const road = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 180)), pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.6 })));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    road.receiveShadow = true;
    group.add(road);

    const butcherSign = pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createSignTexture('QASSOB USTA', 'SHANBA SIRI · X', '#7f1d1d', '#ef4444', '#ffffff')) }));
    const cafeSign = pool.mat(new THREE.MeshBasicMaterial({ map: pool.tex(createSignTexture('MAHALLA CHOY', 'XONTAXTA ZALI', '#1e3a8a', '#38bdf8', '#fde047')) }));
    const awnMat = pool.mat(new THREE.MeshStandardMaterial({ map: pool.tex(createAwningTexture('#dc2626', '#ffffff')), roughness: 0.7 }));
    const frmMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
    const glsMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.35 }));
    const facCols = ['#dc2626', '#1d4ed8', '#eab308', '#15803d'];

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -56 + i * 14;
        const fac = pool.tex(createBuildingFacadeTexture(facCols[i % facCols.length], '#fef9c3', '#1e293b', 5, 3));
        const b = new THREE.Mesh(
          pool.geo(new RoundedBoxGeometry(9.5, 11 + (i % 3) * 3, 10.5, 2, 0.14)),
          pool.mat(new THREE.MeshStandardMaterial({ map: fac, roughness: 0.65 }))
        );
        b.position.set(side * 19.5, (11 + (i % 3) * 3) / 2, z);
        b.castShadow = true;
        group.add(b);
        group.add(createShopFn(8.0, awnMat, i % 2 === 0 ? butcherSign : cafeSign, frmMat, glsMat, side * 14.6, z, side));
      }
    }

    const pineTrunk = pool.mat(new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 }));
    const pineLeaf = pool.mat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 }));
    for (const tz of [-40, -24, -6, 12, 28]) {
      const tL = createTreeFn(pineTrunk, pineLeaf, 'pine');
      tL.position.set(-10.5, 0.05, tz);
      group.add(tL);
    }

    // Twin backdrop mountain peaks
    const mtnMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const peak = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(22, 34, 6)), mtnMat);
      peak.position.set(Math.cos(a) * 86, 15, Math.sin(a) * 86);
      group.add(peak);
    }

    const carColors = ['#dc2626', '#f8fafc', '#1e3a8a'];
    for (let i = 0; i < Math.min(3, carCount); i++) {
      const built = createVehicleFn(carColors[i % carColors.length], 'suv', useClearcoat);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -3.4 : 3.4, speed: 5.8 + i, dir, range: 60, startPos: -36 + i * 24, yPos: 0 });
    }
  }

  for (let i = 0; i < npcCount; i++) {
    const n = createNpcFn(npcShirtMats[i % npcShirtMats.length], npcPantMats[i % npcPantMats.length], npcSkinMats[i % npcSkinMats.length], npcHairMats[i % npcHairMats.length]);
    const side = i % 2 === 0 ? -9.8 : 9.8;
    group.add(n.mesh);
    npcs.push({
      ...n,
      behavior: i % 3 === 0 ? 'talk' : 'walk',
      sideX: side,
      startZ: -32 + i * 6.5,
      speed: 1.9 + (i % 3) * 0.5,
      dir: i % 2 === 0 ? 1 : -1,
      range: 40,
      phase: i * 1.4,
      baseY: 0.14,
      shopX: side,
    });
  }

  return group;
}
