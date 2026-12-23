import * as THREE from 'three';
import { CityId, GraphicsQuality, LocationMode } from '../types/studio';
import {
  createAwningTexture,
  createBillboardTexture,
  createBuildingFacadeTexture,
  createFollowerBillboardTexture,
  createGrassParkTexture,
  createInteriorFloorTexture,
  createIntersectionTexture,
  createPortalTexture,
  createRoadTexture,
  createStoneTexture,
  createTileTexture,
  createWoodBoardwalkTexture,
} from './textures';
import {
  buildExtraCityExterior,
  buildMahallaTableLocation,
  buildPlazaLocation,
} from './extraWorlds';

export interface BuiltCity {
  group: THREE.Group;
  update: (t: number, panic: boolean) => void;
  dispose: () => void;
}

interface MovingVehicle {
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

interface CityNpc {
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

interface TrafficLightSet {
  redMat: THREE.MeshBasicMaterial;
  yellowMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  axis: 'ns' | 'ew';
}

interface ResourcePool {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  geo: <T extends THREE.BufferGeometry>(g: T) => T;
  mat: <T extends THREE.Material>(m: T) => T;
  tex: <T extends THREE.Texture>(t: T) => T;
  disposeAll: () => void;
}

function createPool(): ResourcePool {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  return {
    geometries,
    materials,
    textures,
    geo<T extends THREE.BufferGeometry>(g: T): T {
      geometries.add(g);
      return g;
    },
    mat<T extends THREE.Material>(m: T): T {
      materials.add(m);
      return m;
    },
    tex<T extends THREE.Texture>(t: T): T {
      textures.add(t);
      return t;
    },
    disposeAll() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      geometries.clear();
      materials.clear();
      textures.clear();
    },
  };
}

interface SharedGeoSet {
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
}

function createSharedGeoSet(pool: ResourcePool): SharedGeoSet {
  return {
    wheel: pool.geo(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10)),
    hub: pool.geo(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 8)),
    npcLeg: pool.geo(new THREE.BoxGeometry(0.42, 1.0, 0.44)),
    npcTorso: pool.geo(new THREE.BoxGeometry(0.96, 1.08, 0.52)),
    npcArm: pool.geo(new THREE.BoxGeometry(0.38, 0.96, 0.42)),
    npcHead: pool.geo(new THREE.BoxGeometry(0.8, 0.78, 0.78)),
    npcHair: pool.geo(new THREE.BoxGeometry(0.86, 0.28, 0.84)),
    lampBase: pool.geo(new THREE.CylinderGeometry(0.24, 0.34, 0.55, 8)),
    lampPole: pool.geo(new THREE.CylinderGeometry(0.09, 0.13, 6.4, 8)),
    lampArm: pool.geo(new THREE.BoxGeometry(1.5, 0.13, 0.13)),
    lampBulb: pool.geo(new THREE.BoxGeometry(0.58, 0.22, 0.38)),
    lampPool: pool.geo(new THREE.CircleGeometry(3.2, 14)),
  };
}

function createVehicle(
  pool: ResourcePool,
  sharedGeo: SharedGeoSet,
  sharedMats: {
    trim: THREE.Material;
    glass: THREE.Material;
    wheel: THREE.Material;
    rim: THREE.Material;
    head: THREE.Material;
    tail: THREE.Material;
    beam: THREE.Material;
  },
  bodyColor: string,
  variant: 'sedan' | 'suv' | 'van' | 'tram',
  useClearcoat = true
): { mesh: THREE.Group; wheels: THREE.Mesh[] } {
  const g = new THREE.Group();
  const bodyMat = pool.mat(
    useClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: bodyColor,
          roughness: 0.24,
          metalness: 0.48,
          clearcoat: 0.85,
          clearcoatRoughness: 0.14,
        })
      : new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.34, metalness: 0.56 })
  );

  const length = variant === 'tram' ? 11.5 : variant === 'van' ? 5.1 : variant === 'suv' ? 4.6 : 4.3;
  const chassisH = variant === 'tram' ? 2.2 : variant === 'van' ? 1.55 : variant === 'suv' ? 0.9 : 0.72;
  const width = variant === 'tram' ? 2.5 : 2.1;

  const chassis = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(width, chassisH, length)), bodyMat);
  chassis.position.y = (variant === 'tram' ? 0.15 : 0.42) + chassisH / 2;
  chassis.castShadow = variant !== 'tram';
  g.add(chassis);

  if (variant === 'tram') {
    const winBand = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(width + 0.08, 0.9, length - 0.6)), sharedMats.glass);
    winBand.position.y = 1.65;
    g.add(winBand);
    const roofGlow = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.1, 0.18, length - 1.2)), sharedMats.head);
    roofGlow.position.y = 2.45;
    g.add(roofGlow);
    return { mesh: g, wheels: [] };
  }

  if (variant !== 'van') {
    const cabinLen = variant === 'suv' ? 2.95 : 2.15;
    const cabinH = variant === 'suv' ? 0.78 : 0.62;
    const cabin = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.86, cabinH, cabinLen)), sharedMats.glass);
    cabin.position.set(0, 0.42 + chassisH + cabinH / 2 - 0.04, variant === 'suv' ? -0.25 : -0.15);
    g.add(cabin);
    const roof = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.8, 0.1, cabinLen - 0.2)), bodyMat);
    roof.position.set(0, 0.42 + chassisH + cabinH - 0.04, variant === 'suv' ? -0.25 : -0.15);
    g.add(roof);
  } else {
    const windshield = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.88, 0.72, 0.12)), sharedMats.glass);
    windshield.position.set(0, 1.55, length / 2 + 0.01);
    g.add(windshield);
  }

  const bumper = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(2.18, 0.22, 0.24)), sharedMats.trim);
  bumper.position.set(0, 0.5, length / 2);
  g.add(bumper);

  const wheels: THREE.Mesh[] = [];
  const wPositions = [
    [-1.08, 0.4, length * 0.31],
    [1.08, 0.4, length * 0.31],
    [-1.08, 0.4, -length * 0.31],
    [1.08, 0.4, -length * 0.31],
  ];
  for (const [wx, wy, wz] of wPositions) {
    const w = new THREE.Mesh(sharedGeo.wheel, sharedMats.wheel);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    const hub = new THREE.Mesh(sharedGeo.hub, sharedMats.rim);
    w.add(hub);
    g.add(w);
    wheels.push(w);
  }

  const hlGeo = pool.geo(new THREE.BoxGeometry(0.46, 0.18, 0.08));
  const hl1 = new THREE.Mesh(hlGeo, sharedMats.head);
  hl1.position.set(-0.62, 0.78, length / 2 + 0.03);
  const hl2 = new THREE.Mesh(hlGeo, sharedMats.head);
  hl2.position.set(0.62, 0.78, length / 2 + 0.03);
  const tl1 = new THREE.Mesh(hlGeo, sharedMats.tail);
  tl1.position.set(-0.62, 0.8, -length / 2 - 0.03);
  const tl2 = new THREE.Mesh(hlGeo, sharedMats.tail);
  tl2.position.set(0.62, 0.8, -length / 2 - 0.03);
  g.add(hl1, hl2, tl1, tl2);

  const beam = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(2.2, 4.5)), sharedMats.beam);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.06, length / 2 + 2.3);
  g.add(beam);

  return { mesh: g, wheels };
}

function createNpc(
  pool: ResourcePool,
  sharedGeo: SharedGeoSet,
  shirtMat: THREE.Material,
  pantsMat: THREE.Material,
  skinMat: THREE.Material,
  hairMat: THREE.Material
) {
  const g = new THREE.Group();
  const leftLeg = new THREE.Mesh(sharedGeo.npcLeg, pantsMat);
  leftLeg.position.set(-0.24, 0.5, 0);
  const rightLeg = new THREE.Mesh(sharedGeo.npcLeg, pantsMat);
  rightLeg.position.set(0.24, 0.5, 0);

  const torso = new THREE.Mesh(sharedGeo.npcTorso, shirtMat);
  torso.position.y = 1.54;
  torso.castShadow = true;

  const leftArm = new THREE.Mesh(sharedGeo.npcArm, shirtMat);
  leftArm.position.set(-0.68, 1.58, 0);
  const rightArm = new THREE.Mesh(sharedGeo.npcArm, shirtMat);
  rightArm.position.set(0.68, 1.58, 0);

  const head = new THREE.Mesh(sharedGeo.npcHead, skinMat);
  head.position.y = 2.48;
  const hair = new THREE.Mesh(sharedGeo.npcHair, hairMat);
  hair.position.y = 2.86;

  g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair);
  return { mesh: g, leftLeg, rightLeg, leftArm, rightArm };
}

function createStreetLamp(
  sharedGeo: SharedGeoSet,
  poleMat: THREE.Material,
  bulbMat: THREE.Material,
  poolMat: THREE.Material,
  x: number,
  z: number,
  faceX: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = new THREE.Mesh(sharedGeo.lampBase, poleMat);
  base.position.y = 0.27;
  const pole = new THREE.Mesh(sharedGeo.lampPole, poleMat);
  pole.position.y = 3.45;
  const arm = new THREE.Mesh(sharedGeo.lampArm, poleMat);
  arm.position.set(faceX * 0.7, 6.5, 0);
  const lamp = new THREE.Mesh(sharedGeo.lampBulb, bulbMat);
  lamp.position.set(faceX * 1.25, 6.38, 0);

  const poolMesh = new THREE.Mesh(sharedGeo.lampPool, poolMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(faceX * 1.25, 0.05, 0);

  g.add(base, pole, arm, lamp, poolMesh);
  return g;
}

function createTrafficLight(
  pool: ResourcePool,
  metalMat: THREE.Material,
  x: number,
  z: number,
  rotY: number,
  axis: 'ns' | 'ew'
): { group: THREE.Group; set: TrafficLightSet } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const pole = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 8)), metalMat);
  pole.position.y = 2.7;
  const box = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.52, 1.45, 0.42)), metalMat);
  box.position.set(0, 5.1, 0);
  g.add(pole, box);

  const bulbGeo = pool.geo(new THREE.SphereGeometry(0.14, 10, 10));
  const redMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  const yellowMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#332b00' }));
  const greenMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#052e16' }));

  const r = new THREE.Mesh(bulbGeo, redMat);
  r.position.set(0, 5.5, 0.2);
  const y = new THREE.Mesh(bulbGeo, yellowMat);
  y.position.set(0, 5.1, 0.2);
  const gr = new THREE.Mesh(bulbGeo, greenMat);
  gr.position.set(0, 4.7, 0.2);
  g.add(r, y, gr);

  return { group: g, set: { redMat, yellowMat, greenMat, axis } };
}

function createShopFront(
  pool: ResourcePool,
  width: number,
  awningMat: THREE.Material,
  signMat: THREE.Material,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  x: number,
  z: number,
  facingSide: -1 | 1
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = facingSide === -1 ? Math.PI / 2 : -Math.PI / 2;

  const win = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(width * 0.65, 2.5, 0.2)), glassMat);
  win.position.set(-width * 0.1, 1.5, 0.1);
  const door = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.4, 2.6, 0.22)), frameMat);
  door.position.set(width * 0.3, 1.35, 0.1);
  const awning = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(width + 0.3, 0.18, 2.1)), awningMat);
  awning.position.set(0, 3.2, 1.0);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  const sign = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(width * 0.85, 1.7)), signMat);
  sign.position.set(0, 4.4, 0.2);

  g.add(win, door, awning, sign);
  return g;
}

function createStylizedTree(
  pool: ResourcePool,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
  variant: 'blocky' | 'palm' | 'pine'
): THREE.Group {
  const g = new THREE.Group();

  if (variant === 'palm') {
    const trunk = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.22, 0.38, 7.2, 7)), trunkMat);
    trunk.position.y = 3.6;
    trunk.castShadow = true;
    g.add(trunk);
    const frondGeo = pool.geo(new THREE.BoxGeometry(0.8, 0.14, 3.9));
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(frondGeo, leafMat);
      const a = (f / 6) * Math.PI * 2;
      frond.position.set(Math.cos(a) * 1.4, 7.2, Math.sin(a) * 1.4);
      frond.rotation.y = -a + Math.PI / 2;
      frond.rotation.x = 0.32;
      g.add(frond);
    }
  } else if (variant === 'pine') {
    const trunk = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.25, 0.36, 2.2, 6)), trunkMat);
    trunk.position.y = 1.1;
    const tier1 = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(2.1, 2.8, 6)), leafMat);
    tier1.position.y = 3.1;
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(1.6, 2.4, 6)), leafMat);
    tier2.position.y = 4.8;
    const tier3 = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(1.05, 1.9, 6)), leafMat);
    tier3.position.y = 6.3;
    g.add(trunk, tier1, tier2, tier3);
  } else {
    const trunk = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.7, 3.1, 0.7)), trunkMat);
    trunk.position.y = 1.55;
    trunk.castShadow = true;
    const c1 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(2.8, 1.8, 2.8)), leafMat);
    c1.position.set(0, 3.8, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.9, 1.3, 1.9)), leafMat);
    c2.position.set(0.35, 5.0, -0.2);
    g.add(trunk, c1, c2);
  }
  return g;
}

/**
 * Distinct interior architecture per city (no shared generic hall!)
 */
function buildInteriorLocation(
  cityId: CityId,
  pool: ResourcePool,
  animatedObjects: ((t: number) => void)[]
): THREE.Group {
  const g = new THREE.Group();

  if (cityId === 'blogger') {
    // Sunlit Modern Blogger Family Living Room & Creator Studio
    const woodTex = pool.tex(createWoodBoardwalkTexture('#d8a774', '#c5905c'));
    const floor = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(36, 36)),
      pool.mat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.06 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const wallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 }));
    const accentWallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.58 }));
    const woodDarkMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.62 }));
    const sofaMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.78 }));
    const skyViewMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#bae6fd' }));

    // Cozy rug under studio zone
    const rug = new THREE.Mesh(
      pool.geo(new THREE.BoxGeometry(11.5, 0.08, 8.2)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.92 }))
    );
    rug.position.set(0, 0.04, -2.5);
    g.add(rug);

    // Back wall with bright panoramic apartment window + side walls
    const backLow = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 3.2, 1)), wallMat);
    backLow.position.set(0, 1.6, -13.5);
    const backTop = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 4.2, 1)), wallMat);
    backTop.position.set(0, 11.4, -13.5);
    const winSky = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(16, 6.2)), skyViewMat);
    winSky.position.set(-4, 6.2, -14.2);
    const leftPanel = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(8, 14, 1.1)), accentWallMat);
    leftPanel.position.set(-14, 7, -13.5);
    const rightPanel = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(14, 14, 1.1)), accentWallMat);
    rightPanel.position.set(11, 7, -13.5);
    const lw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.2, 15, 36)), wallMat);
    lw.position.set(-16, 7.5, 0);
    const rw = lw.clone();
    rw.position.x = 16;
    g.add(backLow, backTop, winSky, leftPanel, rightPanel, lw, rw);

    // Cozy sofa + coffee table + potted plant
    const sofaBase = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(6.8, 1.1, 2.3)), sofaMat);
    sofaBase.position.set(-5.5, 0.55, -7.8);
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(6.8, 1.6, 0.55)), sofaMat);
    sofaBack.position.set(-5.5, 1.5, -8.7);
    const table = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(3.6, 0.65, 1.8)), woodDarkMat);
    table.position.set(-5.5, 0.35, -4.6);
    g.add(sofaBase, sofaBack, table);

    // Glowing Creator Ring-Light Tripod + Framed 50K Play Button Billboard!
    const tripodMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.3 }));
    const ringStand = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.1, 0.14, 3.8, 8)), tripodMat);
    ringStand.position.set(5.2, 1.9, -4.5);
    const ringHalo = new THREE.Mesh(
      pool.geo(new THREE.TorusGeometry(0.85, 0.1, 10, 28)),
      pool.mat(new THREE.MeshBasicMaterial({ color: '#ffffff' }))
    );
    ringHalo.position.set(5.2, 4.3, -4.5);
    ringHalo.rotation.y = -0.35;
    g.add(ringStand, ringHalo);

    const awardTex = pool.tex(
      createFollowerBillboardTexture('@OILA_BLOG', '50K + 50K', 'LIVE STUDIO', '#0284c7', '#1e1b4b', '#f43f5e')
    );
    const awardScreen = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(8.5, 4.2)),
      pool.mat(new THREE.MeshBasicMaterial({ map: awardTex }))
    );
    awardScreen.position.set(9.5, 6.2, -12.7);
    g.add(awardScreen);

    // Indoor potted monstera/palm plant
    const pot = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.65, 0.45, 1.2, 10)), woodDarkMat);
    pot.position.set(-11.5, 0.6, -9.5);
    const leaves = new THREE.Mesh(
      pool.geo(new THREE.DodecahedronGeometry(1.3, 0)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.65 }))
    );
    leaves.position.set(-11.5, 2.2, -9.5);
    g.add(pot, leaves);

    animatedObjects.push((t) => {
      ringHalo.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
    });
  } else if (cityId === 'zulmat') {
    // Underground Rune Chamber
    const floorTex = pool.tex(createInteriorFloorTexture('#0c0e1a', '#161b33'));
    const portalTex = pool.tex(createPortalTexture('#818cf8', '#312e81'));
    const floor = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(36, 36)),
      pool.mat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.22, metalness: 0.5 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const wallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#0a0c16', roughness: 0.55, metalness: 0.4 }));
    const neonMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#818cf8' }));

    const bw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 15, 1.2)), wallMat);
    bw.position.set(0, 7.5, -14);
    const lw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.2, 15, 36)), wallMat);
    lw.position.set(-16, 7.5, 0);
    const rw = lw.clone();
    rw.position.x = 16;
    g.add(bw, lw, rw);

    // Glowing octagonal floor glyph seal
    const floorSeal = new THREE.Mesh(
      pool.geo(new THREE.CircleGeometry(5.8, 8)),
      pool.mat(new THREE.MeshBasicMaterial({ map: portalTex, transparent: true, opacity: 0.85, depthWrite: false }))
    );
    floorSeal.rotation.x = -Math.PI / 2;
    floorSeal.position.set(0, 0.04, -5);
    g.add(floorSeal);

    // Server / terminal racks + containment energy pillar
    for (const sx of [-11, -7.5, 7.5, 11]) {
      const rack = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.8, 7.5, 1.5)), wallMat);
      rack.position.set(sx, 3.75, -11.5);
      const strip = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.18, 6.2, 0.12)), neonMat);
      strip.position.set(sx, 3.75, -10.7);
      g.add(rack, strip);
    }

    const tube = new THREE.Mesh(
      pool.geo(new THREE.CylinderGeometry(1.9, 1.9, 9.5, 16, 1, true)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#4f46e5', emissive: '#4f46e5', emissiveIntensity: 0.65, transparent: true, opacity: 0.35, side: THREE.DoubleSide }))
    );
    tube.position.set(0, 4.75, -9.8);
    const core = new THREE.Mesh(pool.geo(new THREE.OctahedronGeometry(1.1, 0)), neonMat);
    core.position.set(0, 4.5, -9.8);
    g.add(tube, core);

    const signTex = pool.tex(createBillboardTexture('RUNE BUNKER', 'ZULMAT OSTKI TIZIMI', '#090910', '#1e1b4b', '#818cf8'));
    const screen = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(10.5, 4.4)), pool.mat(new THREE.MeshBasicMaterial({ map: signTex })));
    screen.position.set(0, 10.2, -13.2);
    g.add(screen);

    animatedObjects.push((t) => {
      floorSeal.rotation.z = t * 0.4;
      core.rotation.y = t * 1.6;
      core.position.y = 4.5 + Math.sin(t * 2.4) * 0.35;
    });
  } else if (cityId === 'sohil') {
    // Sunlit Harbor Cafe & Boat Captain Hall
    const woodTex = pool.tex(createWoodBoardwalkTexture('#b07d4f', '#94653d'));
    const floor = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(36, 36)),
      pool.mat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const wallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f4e8d4', roughness: 0.72 }));
    const trimMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.45 }));
    const glassSeaMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#38bdf8' }));

    // Open harbor window wall looking out to sea
    const backLow = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 2.8, 1)), wallMat);
    backLow.position.set(0, 1.4, -13.5);
    const backTop = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 3.8, 1)), wallMat);
    backTop.position.set(0, 11.2, -13.5);
    const seaBackdrop = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(34, 6.8)), glassSeaMat);
    seaBackdrop.position.set(0, 6.0, -14.2);
    g.add(backLow, backTop, seaBackdrop);

    for (const px of [-13, -6.5, 0, 6.5, 13]) {
      const pillar = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.1, 13, 1.1)), wallMat);
      pillar.position.set(px, 6.5, -13.2);
      g.add(pillar);
    }

    // Espresso bar & cafe awning counter
    const bar = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9.5, 1.5, 2.1)), trimMat);
    bar.position.set(0, 0.75, -9.2);
    const awningTex = pool.tex(createAwningTexture('#0284c7', '#fef3c7'));
    const canopy = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(10.5, 0.2, 2.6)), pool.mat(new THREE.MeshStandardMaterial({ map: awningTex })));
    canopy.position.set(0, 4.1, -9.0);
    canopy.rotation.x = 0.25;
    g.add(bar, canopy);

    // Patio round tables & chairs
    const tableGeo = pool.geo(new THREE.CylinderGeometry(1.2, 1.2, 0.16, 12));
    const tableMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 }));
    for (const [tx, tz] of [[-8.5, -4], [8.5, -4], [-8.5, 3], [8.5, 3]]) {
      const tbl = new THREE.Mesh(tableGeo, tableMat);
      tbl.position.set(tx, 1.25, tz);
      const leg = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.15, 0.25, 1.25, 8)), trimMat);
      leg.position.set(tx, 0.62, tz);
      g.add(tbl, leg);
    }

    // Hanging golden compass ring
    const compass = new THREE.Mesh(
      pool.geo(new THREE.TorusGeometry(1.3, 0.16, 10, 24)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.2, metalness: 0.85 }))
    );
    compass.position.set(0, 6.2, -9.0);
    g.add(compass);
    animatedObjects.push((t) => {
      compass.rotation.y = t * 0.9;
    });
  } else if (cityId === 'muz') {
    // Frozen Clockwork Citadel Sanctuary
    const stoneTex = pool.tex(createStoneTexture('#1d3557', '#7dd3fc'));
    const floor = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(36, 36)),
      pool.mat(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.18, metalness: 0.55 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const iceWallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#102542', roughness: 0.22, metalness: 0.4 }));
    const crystalMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#0284c7', emissiveIntensity: 0.9, roughness: 0.15 }));

    const bw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 16, 1.2)), iceWallMat);
    bw.position.set(0, 8, -14);
    const lw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.2, 16, 36)), iceWallMat);
    lw.position.set(-16, 8, 0);
    const rw = lw.clone();
    rw.position.x = 16;
    g.add(bw, lw, rw);

    // Grand rotating clock gears on back wall
    const gearRing = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(4.2, 0.45, 8, 24)), crystalMat);
    gearRing.position.set(0, 7.0, -12.8);
    const gearInner = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(7.8, 0.5, 0.3)), crystalMat);
    gearInner.position.set(0, 7.0, -12.6);
    g.add(gearRing, gearInner);

    // Frost crystal pillars flanking dais
    for (const [cx, cz] of [[-8.5, -9], [8.5, -9], [-10.5, 1], [10.5, 1]]) {
      const crystal = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(1.0, 5.5, 5)), crystalMat);
      crystal.position.set(cx, 2.75, cz);
      g.add(crystal);
    }

    const dais = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(4.2, 4.8, 0.7, 8)), iceWallMat);
    dais.position.set(0, 0.35, -7.5);
    g.add(dais);

    animatedObjects.push((t) => {
      gearRing.rotation.z = t * 0.45;
      gearInner.rotation.z = -t * 0.7;
    });
  } else {
    // Qum Sunken Sun Temple Hall
    const sandTex = pool.tex(createStoneTexture('#b46f3d', '#7c4422'));
    const floor = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(36, 36)),
      pool.mat(new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.8 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const stoneMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#9c5a2c', roughness: 0.84 }));
    const goldMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.85 }));

    const bw = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 15, 1.4)), stoneMat);
    bw.position.set(0, 7.5, -14);
    g.add(bw);

    // Carved sandstone colonnade arches left & right
    for (const side of [-1, 1]) {
      for (const cz of [-9, -3, 3]) {
        const col = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.5, 10, 1.5)), stoneMat);
        col.position.set(side * 10.5, 5, cz);
        const cap = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.9, 0.6, 1.9)), goldMat);
        cap.position.set(side * 10.5, 9.8, cz);
        const torch = new THREE.Mesh(pool.geo(new THREE.OctahedronGeometry(0.45, 0)), goldMat);
        torch.position.set(side * 9.5, 4.4, cz);
        g.add(col, cap, torch);
      }
    }

    // Stepped solar altar & floating sun disc
    const step1 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(10, 0.7, 6)), stoneMat);
    step1.position.set(0, 0.35, -9);
    const step2 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(6.5, 0.7, 4)), stoneMat);
    step2.position.set(0, 1.05, -9);
    const sunOrb = new THREE.Mesh(pool.geo(new THREE.SphereGeometry(1.3, 16, 12)), goldMat);
    sunOrb.position.set(0, 4.2, -9);
    const sunHalo = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(2.3, 0.16, 8, 32)), goldMat);
    sunHalo.position.set(0, 4.2, -9);
    g.add(step1, step2, sunOrb, sunHalo);

    animatedObjects.push((t) => {
      sunHalo.rotation.y = t * 1.1;
      sunHalo.rotation.x = Math.sin(t * 0.8) * 0.35;
      sunOrb.position.y = 4.2 + Math.sin(t * 2.0) * 0.25;
    });
  }

  return g;
}

function buildRooftopLocation(
  cityId: CityId,
  pool: ResourcePool,
  animatedObjects: ((t: number) => void)[],
  quality: GraphicsQuality
): THREE.Group {
  const g = new THREE.Group();
  const isBlogger = cityId === 'blogger' || cityId === 'sohil';

  // Wooden rooftop terrace deck + outer parapet wall
  const deckTex = pool.tex(createWoodBoardwalkTexture(isBlogger ? '#c9935b' : '#475569', isBlogger ? '#b37d48' : '#334155'));
  const deck = new THREE.Mesh(
    pool.geo(new THREE.BoxGeometry(30, 1.2, 30)),
    pool.mat(new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.52 }))
  );
  deck.position.y = -0.6;
  deck.receiveShadow = true;
  g.add(deck);

  const railMat = pool.mat(new THREE.MeshStandardMaterial({ color: isBlogger ? '#f8fafc' : '#1e293b', roughness: 0.35 }));
  const glassRailMat = pool.mat(
    quality !== 'low'
      ? new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1 })
      : new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.45, roughness: 0.15 })
  );

  for (const [rx, rz, rw, rd] of [[0, -14.5, 30, 0.4], [-14.5, 0, 0.4, 30], [14.5, 0, 0.4, 30]]) {
    const lowWall = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(rw, 1.0, rd)), railMat);
    lowWall.position.set(rx, 0.5, rz);
    const glass = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(rw * 0.96, 1.4, rd * 0.6)), glassRailMat);
    glass.position.set(rx, 1.7, rz);
    g.add(lowWall, glass);
  }

  // Pergola beams with warm glowing string lights
  const beamMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 }));
  const bulbMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  for (const px of [-9.5, 9.5]) {
    for (const pz of [-9.5, 5.5]) {
      const post = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.45, 7.2, 0.45)), beamMat);
      post.position.set(px, 3.6, pz);
      g.add(post);
    }
  }
  for (const pz of [-9.5, -4.5, 0.5, 5.5]) {
    const cross = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(19.6, 0.35, 0.35)), beamMat);
    cross.position.set(0, 7.2, pz);
    g.add(cross);
    for (let bx = -7.5; bx <= 7.5; bx += 3.0) {
      const bulb = new THREE.Mesh(pool.geo(new THREE.SphereGeometry(0.18, 8, 8)), bulbMat);
      bulb.position.set(bx, 6.85, pz);
      g.add(bulb);
    }
  }

  // Rooftop filming ring-light & terrace lounge couch
  const standMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 }));
  const tripod = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 8)), standMat);
  tripod.position.set(-4.5, 1.7, -3.5);
  const ring = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(0.7, 0.08, 8, 24)), bulbMat);
  ring.position.set(-4.5, 3.8, -3.5);
  ring.rotation.y = 0.4;
  g.add(tripod, ring);

  const lounge = new THREE.Mesh(
    pool.geo(new THREE.BoxGeometry(5.2, 1.1, 2.2)),
    pool.mat(new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.72 }))
  );
  lounge.position.set(5.8, 0.55, -7.2);
  g.add(lounge);

  // Potted terrace trees
  const potMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.75 }));
  const leafMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.68 }));
  for (const [tx, tz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 3.5], [11.5, 3.5]]) {
    const pot = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.4, 1.2, 1.4)), potMat);
    pot.position.set(tx, 0.6, tz);
    const bush = new THREE.Mesh(pool.geo(new THREE.DodecahedronGeometry(1.3, 0)), leafMat);
    bush.position.set(tx, 2.1, tz);
    g.add(pot, bush);
  }

  // Surrounding distant city skyline towers far below & behind rooftop
  const facTex = pool.tex(
    createBuildingFacadeTexture(
      cityId === 'zulmat' ? '#13162a' : '#334155',
      cityId === 'blogger' ? '#bae6fd' : '#fde68a',
      '#1e293b',
      14,
      5
    )
  );
  const skyBldgMat = pool.mat(new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.4, metalness: 0.35 }));
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 42 + (i % 3) * 10;
    const bh = 22 + (i % 5) * 9;
    const tower = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(10, bh, 10)), skyBldgMat);
    tower.position.set(Math.cos(ang) * dist, bh / 2 - 26, Math.sin(ang) * dist);
    g.add(tower);
  }

  animatedObjects.push((t) => {
    ring.scale.setScalar(1 + Math.sin(t * 2.5) * 0.04);
  });

  return g;
}

export function buildCity(
  cityId: CityId,
  locationMode: LocationMode = 'exterior',
  quality: GraphicsQuality = 'high'
): BuiltCity {
  const pool = createPool();
  const group = new THREE.Group();
  const vehicles: MovingVehicle[] = [];
  const npcs: CityNpc[] = [];
  const trafficLights: TrafficLightSet[] = [];
  const animatedObjects: ((t: number) => void)[] = [];

  if (locationMode === 'interior') {
    group.add(buildInteriorLocation(cityId, pool, animatedObjects));
    return {
      group,
      update(t) {
        for (const fn of animatedObjects) fn(t);
      },
      dispose() {
        pool.disposeAll();
      },
    };
  }

  if (locationMode === 'rooftop') {
    group.add(buildRooftopLocation(cityId, pool, animatedObjects, quality));
    return {
      group,
      update(t) {
        for (const fn of animatedObjects) fn(t);
      },
      dispose() {
        pool.disposeAll();
      },
    };
  }

  if (locationMode === 'plaza') {
    group.add(buildPlazaLocation(cityId, pool, animatedObjects, quality));
    return {
      group,
      update(t) {
        for (const fn of animatedObjects) fn(t);
      },
      dispose() {
        pool.disposeAll();
      },
    };
  }

  if (locationMode === 'mahalla_table') {
    group.add(buildMahallaTableLocation(cityId, pool, animatedObjects));
    return {
      group,
      update(t) {
        for (const fn of animatedObjects) fn(t);
      },
      dispose() {
        pool.disposeAll();
      },
    };
  }

  const sharedGeo = createSharedGeoSet(pool);
  const sharedCarMats = {
    trim: pool.mat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.6 })),
    glass: pool.mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.9 })),
    wheel: pool.mat(new THREE.MeshStandardMaterial({ color: '#0b0c10', roughness: 0.85 })),
    rim: pool.mat(new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.85 })),
    head: pool.mat(new THREE.MeshBasicMaterial({ color: '#fff7d6' })),
    tail: pool.mat(new THREE.MeshBasicMaterial({ color: '#f43f5e' })),
    beam: pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.12, depthWrite: false })),
  };

  let seed = cityId.charCodeAt(0) * 1337 + cityId.charCodeAt(1) * 53;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const bldgCount = quality === 'low' ? 6 : quality === 'medium' ? 9 : 12;
  const carCount = quality === 'low' ? 2 : quality === 'medium' ? 4 : 6;
  const npcCount = quality === 'low' ? 4 : quality === 'medium' ? 8 : 12;

  // Shared NPC material palettes
  const npcShirtMats = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'].map((c) =>
    pool.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }))
  );
  const npcPantMats = ['#1e293b', '#334155', '#111827'].map((c) =>
    pool.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }))
  );
  const npcSkinMats = ['#f1c29b', '#e0ac69', '#c68642', '#ffdbac'].map((c) =>
    pool.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }))
  );
  const npcHairMats = ['#111827', '#451a03', '#3f3f46', '#1e1b4b'].map((c) =>
    pool.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }))
  );

  const behaviors: CityNpc['behavior'][] = ['walk', 'walk', 'talk', 'enter_shop'];
  const useClearcoat = quality !== 'low';

  if (cityId === 'blogger') {
    // =========================================================================
    // 0. BLOGGERLAR SHAHRI — Sunlit Creator Boulevard, Follower Billboards & Cafes
    // =========================================================================
    const grassTex = pool.tex(createGrassParkTexture('#4ade80', '#22c55e'));
    const ground = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(260, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.85 }))
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#334155', '#f8fafc', '#facc15'));
    const interTex = pool.tex(createIntersectionTexture('#334155', '#ffffff'));
    const sideTex = pool.tex(createTileTexture('#f1f5f9', '#cbd5e1', '#e2e8f0'));
    const facA = pool.tex(createBuildingFacadeTexture('#f8fafc', '#bae6fd', '#64748b', 12, 5));
    const facB = pool.tex(createBuildingFacadeTexture('#fef3c7', '#fde047', '#94a3b8', 14, 5));
    const facC = pool.tex(createBuildingFacadeTexture('#e0f2fe', '#7dd3fc', '#38bdf8', 14, 6));
    const awningTex = pool.tex(createAwningTexture('#f43f5e', '#ffffff'));
    const bb50kTex = pool.tex(
      createFollowerBillboardTexture('@BUVI_LIFE', '50K OBUNACHI', 'TRENDING #1', '#be123c', '#4c0519', '#fb7185')
    );
    const bbZeroTex = pool.tex(
      createFollowerBillboardTexture('@KAMRON_01', '0 AKTIVLIK', 'QONUN NAZORATI', '#0f172a', '#1e293b', '#38bdf8')
    );
    const bbCafeTex = pool.tex(
      createBillboardTexture('VIP KAFE 10K+', 'OBUNACHISIZ KIRISH YO‘Q', '#0369a1', '#0c4a6e', '#facc15')
    );

    const roadMat = pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 }));
    const sideMat = pool.mat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.62 }));
    const matA = pool.mat(new THREE.MeshStandardMaterial({ map: facA, roughness: 0.36, metalness: 0.18 }));
    const matB = pool.mat(new THREE.MeshStandardMaterial({ map: facB, roughness: 0.42, metalness: 0.12 }));
    const matC = pool.mat(new THREE.MeshStandardMaterial({ map: facC, roughness: 0.25, metalness: 0.4 }));
    const steelMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.65 }));

    const nsRoad = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 190)), roadMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.02;
    nsRoad.receiveShadow = true;
    const ewRoad = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 190)), roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.rotation.z = Math.PI / 2;
    ewRoad.position.set(0, 0.022, -16);
    const inter = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(14.5, 14.5)),
      pool.mat(new THREE.MeshStandardMaterial({ map: interTex, roughness: 0.48 }))
    );
    inter.rotation.x = -Math.PI / 2;
    inter.position.set(0, 0.03, -16);
    group.add(nsRoad, ewRoad, inter);

    // Wide bright pedestrian sidewalks
    for (const sx of [-11.5, 11.5]) {
      const swF = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9.5, 0.28, 56)), sideMat);
      swF.position.set(sx, 0.14, 19);
      swF.receiveShadow = true;
      const swB = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9.5, 0.28, 72)), sideMat);
      swB.position.set(sx, 0.14, -60);
      swB.receiveShadow = true;
      group.add(swF, swB);
    }

    // Modern pastel/glass buildings + huge LED Follower Billboards + VIP Cafe Fronts
    const awningMat = pool.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 }));
    const sign50kMat = pool.mat(new THREE.MeshBasicMaterial({ map: bb50kTex }));
    const signZeroMat = pool.mat(new THREE.MeshBasicMaterial({ map: bbZeroTex }));
    const signCafeMat = pool.mat(new THREE.MeshBasicMaterial({ map: bbCafeTex }));
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 }));
    const shopGlass = pool.mat(
      useClearcoat
        ? new THREE.MeshPhysicalMaterial({ color: '#bae6fd', roughness: 0.08, clearcoat: 1, metalness: 0.2 })
        : new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.2 })
    );

    const bldgMats = [matA, matB, matC];
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -70 + i * 13.0;
        if (z > -25 && z < -7) continue;

        const h = 16 + rand() * 24;
        const w = 9 + rand() * 4;
        const d = 9.5 + rand() * 2.5;
        const x = side * (20.8 + w * 0.2);

        const b = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w, h, d)), bldgMats[(i + (side === 1 ? 1 : 0)) % 3]);
        b.position.set(x, h / 2, z);
        b.castShadow = true;
        b.receiveShadow = true;
        const crown = new THREE.Mesh(
          pool.geo(new THREE.BoxGeometry(w + 0.5, 1.2, d + 0.5)),
          pool.mat(new THREE.MeshStandardMaterial({ color: side === -1 ? '#0284c7' : '#f43f5e', roughness: 0.4 }))
        );
        crown.position.set(x, h + 0.6, z);
        group.add(b, crown);

        if (z > -44 && z < 34) {
          group.add(
            createShopFront(
              pool,
              7.8,
              awningMat,
              i % 2 === 0 ? signCafeMat : sign50kMat,
              frameMat,
              shopGlass,
              x - side * (w / 2 + 0.05),
              z,
              side
            )
          );
        }

        if (i % 2 === 1 && z < 20) {
          const bbMat = side === -1 ? sign50kMat : signZeroMat;
          const bb = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(7.8, 3.9)), bbMat);
          bb.position.set(x - side * (w / 2 + 0.35), 11.4, z);
          bb.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          group.add(bb);
        }
      }
    }

    // Outdoor Cafe Patio Tables + Umbrellas on West Sidewalk
    const umbrellaMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.65 }));
    const tableMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    for (const tz of [-34, -2, 16]) {
      const tbl = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 12)), tableMat);
      tbl.position.set(-10.8, 1.3, tz);
      const pole = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8)), steelMat);
      pole.position.set(-10.8, 1.7, tz);
      const canopy = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(2.1, 0.85, 8)), umbrellaMat);
      canopy.position.set(-10.8, 3.55, tz);
      group.add(tbl, pole, canopy);
    }

    // Giant Central Creator Billboard Arch over boulevard at z = -34
    const archPillarL = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(1.2, 14, 1.2)), steelMat);
    archPillarL.position.set(-9.5, 7, -34);
    const archPillarR = archPillarL.clone();
    archPillarR.position.x = 9.5;
    const archBeam = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(20.5, 4.8, 0.9)), steelMat);
    archBeam.position.set(0, 12.6, -34);
    const heroLed = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(17.5, 4.0)), sign50kMat);
    heroLed.position.set(0, 12.6, -33.5);
    group.add(archPillarL, archPillarR, archBeam, heroLed);

    // Lush Green Street Trees + Traffic Lights + Modern Street Lamps
    const trunkM = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 }));
    const leafM = pool.mat(new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.68 }));
    for (const tz of [-40, -28, 4, 24]) {
      for (const tx of [-13.5, 13.5]) {
        const tree = createStylizedTree(pool, trunkM, leafM, 'blocky');
        tree.position.set(tx, 0.28, tz);
        group.add(tree);
      }
    }

    for (const [tx, tz, ry, axis] of [
      [-7.8, -8.5, 0, 'ns'],
      [7.8, -23.5, Math.PI, 'ns'],
      [-7.8, -23.5, Math.PI / 2, 'ew'],
      [7.8, -8.5, -Math.PI / 2, 'ew'],
    ] as const) {
      const tl = createTrafficLight(pool, steelMat, tx, tz, ry, axis);
      group.add(tl.group);
      trafficLights.push(tl.set);
    }

    const lampBulb = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
    const lampPool = pool.mat(new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.08, depthWrite: false }));
    for (const lz of [-44, -28, -4, 14, 30]) {
      group.add(createStreetLamp(sharedGeo, steelMat, lampBulb, lampPool, -7.8, lz, 1));
      group.add(createStreetLamp(sharedGeo, steelMat, lampBulb, lampPool, 7.8, lz, -1));
    }

    const carColors = ['#ef4444', '#38bdf8', '#facc15', '#ffffff', '#10b981', '#8b5cf6'];
    const vars: ('sedan' | 'suv' | 'van')[] = ['sedan', 'suv', 'van'];
    for (let i = 0; i < carCount; i++) {
      const isEw = i % 3 === 2;
      const built = createVehicle(pool, sharedGeo, sharedCarMats, carColors[i % carColors.length], vars[i % 3], useClearcoat);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({
        mesh: built.mesh,
        wheels: built.wheels,
        axis: isEw ? 'x' : 'z',
        lanePos: isEw ? -16 + (dir === 1 ? 3.2 : -3.2) : dir === 1 ? -3.4 : 3.4,
        speed: 7.2 + (i % 3) * 1.6,
        dir,
        range: 70,
        startPos: -50 + i * 24,
        yPos: 0,
      });
    }

    for (let i = 0; i < npcCount; i++) {
      const n = createNpc(pool, sharedGeo, npcShirtMats[i % 6], npcPantMats[i % 3], npcSkinMats[i % 4], npcHairMats[i % 4]);
      const behavior = behaviors[i % behaviors.length];
      const side = i % 2 === 0 ? -9.5 : 9.5;
      group.add(n.mesh);
      npcs.push({
        ...n,
        behavior,
        sideX: side + (behavior === 'talk' ? (i % 4 < 2 ? -0.8 : 0.8) : 0),
        startZ: -36 + i * 6.5,
        speed: 2.0 + (i % 3) * 0.6,
        dir: i % 2 === 0 ? 1 : -1,
        range: 44,
        phase: i * 1.7,
        baseY: 0.28,
        shopX: side,
      });
    }
  } else if (cityId === 'vaqt' || cityId === 'mashhur' || cityId === 'pul' || cityId === 'sirli') {
    group.add(
      buildExtraCityExterior(
        cityId,
        pool,
        sharedGeo,
        sharedCarMats,
        npcShirtMats,
        npcPantMats,
        npcSkinMats,
        npcHairMats,
        quality,
        (col, variant, cc) => createVehicle(pool, sharedGeo, sharedCarMats, col, variant, cc),
        (s, p, sk, h) => createNpc(pool, sharedGeo, s, p, sk, h),
        (pm, bm, plm, x, z, fx) => createStreetLamp(sharedGeo, pm, bm, plm, x, z, fx),
        (w, awn, sgn, frm, gls, x, z, side) => createShopFront(pool, w, awn, sgn, frm, gls, x, z, side),
        (tr, lf, v) => createStylizedTree(pool, tr, lf, v),
        vehicles,
        npcs,
        animatedObjects
      )
    );
  } else if (cityId === 'zulmat') {
    // =========================================================================
    // 1. ZULMAT MEGA-SHAHRI — Multi-Level Cyber Metropolis, Skybridges & Viaduct
    // =========================================================================
    const ground = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(260, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#090b14', roughness: 0.85 }))
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const roadTex = pool.tex(createRoadTexture('#111424', '#a855f7', '#6366f1'));
    const interTex = pool.tex(createIntersectionTexture('#111424', '#c7d2fe'));
    const sideTex = pool.tex(createTileTexture('#161a2b', '#2e3452', '#1f2540'));
    const facA = pool.tex(createBuildingFacadeTexture('#101322', '#818cf8', '#1a1e33', 16, 6));
    const facB = pool.tex(createBuildingFacadeTexture('#18132b', '#c084fc', '#241e3c', 18, 5));
    const awningTex = pool.tex(createAwningTexture('#4f46e5', '#0f172a'));
    const signTex1 = pool.tex(createBillboardTexture('SOYA CAFE', '21:00 DAN KEYIN OCHIQ', '#1e1b4b', '#09090d', '#a855f7'));
    const signTex2 = pool.tex(createBillboardTexture('NOVA TOWER', 'RUNE TIZIMI', '#0f172a', '#312e81', '#38bdf8'));
    const portalTex = pool.tex(createPortalTexture('#818cf8', '#312e81'));

    const roadMat = pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.28, metalness: 0.45 }));
    const sideMat = pool.mat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.65 }));
    const matA = pool.mat(new THREE.MeshStandardMaterial({ map: facA, roughness: 0.4, metalness: 0.55 }));
    const matB = pool.mat(new THREE.MeshStandardMaterial({ map: facB, roughness: 0.42, metalness: 0.48 }));
    const neonMat = pool.mat(new THREE.MeshBasicMaterial({ color: '#6366f1' }));
    const steelMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1b1d30', roughness: 0.4, metalness: 0.72 }));

    const nsRoad = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 190)), roadMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.02;
    nsRoad.receiveShadow = true;
    const ewRoad = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(14, 190)), roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.rotation.z = Math.PI / 2;
    ewRoad.position.set(0, 0.022, -16);
    const inter = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(14.5, 14.5)),
      pool.mat(new THREE.MeshStandardMaterial({ map: interTex, roughness: 0.4 }))
    );
    inter.rotation.x = -Math.PI / 2;
    inter.position.set(0, 0.03, -16);
    group.add(nsRoad, ewRoad, inter);

    // Sidewalks
    for (const sx of [-11.5, 11.5]) {
      const swF = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9, 0.28, 54)), sideMat);
      swF.position.set(sx, 0.14, 19);
      swF.receiveShadow = true;
      const swB = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(9, 0.28, 72)), sideMat);
      swB.position.set(sx, 0.14, -60);
      swB.receiveShadow = true;
      group.add(swF, swB);
    }

    // Forbidden Subterranean Rune Seal at central plaza (z = -24)
    const plazaSeal = new THREE.Mesh(
      pool.geo(new THREE.CircleGeometry(4.6, 32)),
      pool.mat(new THREE.MeshBasicMaterial({ map: portalTex, transparent: true, opacity: 0.78, depthWrite: false }))
    );
    plazaSeal.rotation.x = -Math.PI / 2;
    plazaSeal.position.set(0, 0.045, -26);
    group.add(plazaSeal);
    animatedObjects.push((t) => {
      plazaSeal.rotation.z = -t * 0.45;
    });

    // Stepped Skyscrapers + Overhead Skybridges + Vertical Neon Fins
    const awningMat = pool.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.8 }));
    const signMat1 = pool.mat(new THREE.MeshBasicMaterial({ map: signTex1 }));
    const signMat2 = pool.mat(new THREE.MeshBasicMaterial({ map: signTex2 }));
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e2230', roughness: 0.65 }));
    const shopGlass = pool.mat(new THREE.MeshStandardMaterial({ color: '#818cf8', emissive: '#6366f1', emissiveIntensity: 0.55, roughness: 0.14, metalness: 0.75 }));

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -72 + i * 13.0;
        if (z > -25 && z < -7) continue;

        const h = 24 + rand() * 34;
        const w = 9 + rand() * 4.5;
        const d = 9.5 + rand() * 3.0;
        const x = side * (20.5 + w * 0.22);

        // Stepped base + upper tower
        const b = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w, h, d)), i % 2 === 0 ? matA : matB);
        b.position.set(x, h / 2, z);
        b.castShadow = true;
        b.receiveShadow = true;
        const tier2 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w * 0.66, 8, d * 0.66)), i % 2 === 0 ? matB : matA);
        tier2.position.set(x, h + 4, z);
        const antenna = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.12, 0.25, 7, 6)), neonMat);
        antenna.position.set(x, h + 11.5, z);
        const fin = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.35, h * 0.78, 0.35)), neonMat);
        fin.position.set(x - side * (w / 2 + 0.15), h * 0.45, z + d * 0.3);
        group.add(b, tier2, antenna, fin);

        if (z > -44 && z < 34) {
          group.add(createShopFront(pool, 7.6, awningMat, i % 2 === 0 ? signMat1 : signMat2, frameMat, shopGlass, x - side * (w / 2 + 0.05), z, side));
        }

        if (i % 3 === 1 && z < 16) {
          const bb = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(7.2, 3.6)), side === -1 ? signMat1 : signMat2);
          bb.position.set(x - side * (w / 2 + 0.32), 12.2, z);
          bb.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          group.add(bb);
        }
      }
    }

    // Twin Overhead Cyber Skybridges & Elevated Monorail Viaduct
    for (const bz of [-18, -42]) {
      const bridge = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 2.6, 4.4)), steelMat);
      bridge.position.set(0, bz === -18 ? 17.5 : 22, bz);
      const bridgeNeon = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(36, 0.35, 4.65)), neonMat);
      bridgeNeon.position.set(0, (bz === -18 ? 17.5 : 22) - 1.2, bz);
      group.add(bridge, bridgeNeon);
    }

    // Hover Monorail track + moving cyber tram at y = 13.5 along East side
    const railTrack = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(2.6, 0.8, 175)), steelMat);
    railTrack.position.set(14.5, 13.2, -10);
    group.add(railTrack);
    const tram = createVehicle(pool, sharedGeo, sharedCarMats, '#312e81', 'tram');
    group.add(tram.mesh);
    vehicles.push({ mesh: tram.mesh, wheels: [], axis: 'z', lanePos: 14.5, speed: 12, dir: 1, range: 76, startPos: -40, yPos: 13.6 });

    // Rune Arch Gate Landmark
    const rune = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(6.2, 0.3, 10, 48)), neonMat);
    rune.position.set(0, 9.5, -42);
    group.add(rune);
    animatedObjects.push((t) => {
      rune.rotation.z = t * 0.65;
    });

    // Traffic lights + Lamps + Trees
    for (const [tx, tz, ry, axis] of [[-7.8, -8.5, 0, 'ns'], [7.8, -23.5, Math.PI, 'ns'], [-7.8, -23.5, Math.PI / 2, 'ew'], [7.8, -8.5, -Math.PI / 2, 'ew']] as const) {
      const tl = createTrafficLight(pool, steelMat, tx, tz, ry, axis);
      group.add(tl.group);
      trafficLights.push(tl.set);
    }
    const trunkM = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.9 }));
    const leafM = pool.mat(new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.78 }));
    for (const tz of [-34, -2, 16, 32]) {
      for (const tx of [-12.2, 12.2]) {
        const tree = createStylizedTree(pool, trunkM, leafM, 'blocky');
        tree.position.set(tx, 0.28, tz);
        group.add(tree);
      }
    }
    const lampBulb = pool.mat(new THREE.MeshBasicMaterial({ color: '#818cf8' }));
    const lampPool = pool.mat(new THREE.MeshBasicMaterial({ color: '#818cf8', transparent: true, opacity: 0.12, depthWrite: false }));
    for (const lz of [-44, -28, -4, 14, 30]) {
      group.add(createStreetLamp(sharedGeo, steelMat, lampBulb, lampPool, -7.8, lz, 1));
      group.add(createStreetLamp(sharedGeo, steelMat, lampBulb, lampPool, 7.8, lz, -1));
    }

    const carColors = ['#1e293b', '#4f46e5', '#7c3aed', '#0ea5e9', '#312e81', '#ec4899'];
    const vars: ('sedan' | 'suv' | 'van')[] = ['sedan', 'suv', 'van'];
    for (let i = 0; i < carCount; i++) {
      const isEw = i % 3 === 2;
      const built = createVehicle(pool, sharedGeo, sharedCarMats, carColors[i % carColors.length], vars[i % 3]);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({
        mesh: built.mesh,
        wheels: built.wheels,
        axis: isEw ? 'x' : 'z',
        lanePos: isEw ? -16 + (dir === 1 ? 3.2 : -3.2) : dir === 1 ? -3.4 : 3.4,
        speed: 7.5 + (i % 3) * 1.8,
        dir,
        range: 70,
        startPos: -50 + i * 24,
        yPos: 0,
      });
    }

    for (let i = 0; i < npcCount; i++) {
      const n = createNpc(pool, sharedGeo, npcShirtMats[i % 6], npcPantMats[i % 3], npcSkinMats[i % 4], npcHairMats[i % 4]);
      const behavior = behaviors[i % behaviors.length];
      const side = i % 2 === 0 ? -10.5 : 10.5;
      group.add(n.mesh);
      npcs.push({
        ...n,
        behavior,
        sideX: side + (behavior === 'talk' ? (i % 4 < 2 ? -0.8 : 0.8) : 0),
        startZ: -36 + i * 6.5,
        speed: 2.1 + (i % 3) * 0.7,
        dir: i % 2 === 0 ? 1 : -1,
        range: 44,
        phase: i * 1.7,
        baseY: 0.28,
        shopX: side,
      });
    }
  } else if (cityId === 'sohil') {
    // =========================================================================
    // 2. SOHIL QUYOSH SHAHRI — Asymmetric Seaside Harbor, Pier, Boats & Lighthouse
    // =========================================================================
    const beachGround = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(180, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#e6cfa8', roughness: 0.9 }))
    );
    beachGround.rotation.x = -Math.PI / 2;
    beachGround.position.x = -65;
    beachGround.receiveShadow = true;
    group.add(beachGround);

    // Animated Ocean Harbor covering the entire East side (x > 9)
    const ocean = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(150, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.14, metalness: 0.75 }))
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(84, 0.05, 0);
    group.add(ocean);

    const roadTex = pool.tex(createRoadTexture('#475569', '#f8fafc', '#f59e0b'));
    const woodTex = pool.tex(createWoodBoardwalkTexture('#a47148', '#8a5a36'));
    const sideTex = pool.tex(createTileTexture('#e2e8f0', '#94a3b8'));
    const facA = pool.tex(createBuildingFacadeTexture('#f8f1e5', '#fde68a', '#94a3b8', 10, 5));
    const facB = pool.tex(createBuildingFacadeTexture('#e29578', '#fef3c7', '#64748b', 12, 4));
    const awningTex = pool.tex(createAwningTexture('#0284c7', '#f8fafc'));
    const signTex = pool.tex(createBillboardTexture('QUYOSH PORT', 'SOHIL KAFE & KEMALAR', '#0369a1', '#0c4a6e', '#fde047'));

    // Coastal one-way waterfront avenue centered around x = -1
    const road = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(11, 190)),
      pool.mat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55 }))
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(-1, 0.02, 0);
    road.receiveShadow = true;
    group.add(road);

    // West Town Sidewalk + East Wooden Harbor Boardwalk Promenade
    const westWalk = new THREE.Mesh(
      pool.geo(new THREE.BoxGeometry(8, 0.28, 170)),
      pool.mat(new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.72 }))
    );
    westWalk.position.set(-10.5, 0.14, 0);
    westWalk.receiveShadow = true;

    const boardwalkMat = pool.mat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 }));
    const boardwalk = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(7.5, 0.45, 170)), boardwalkMat);
    boardwalk.position.set(8.2, 0.22, 0);
    boardwalk.receiveShadow = true;
    group.add(westWalk, boardwalk);

    // Harbor Seawall Posts & Pier extending into the sea!
    const postMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#5c3d2e', roughness: 0.85 }));
    for (let pz = -54; pz <= 42; pz += 12) {
      const post = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 8)), postMat);
      post.position.set(11.6, 0.9, pz);
      group.add(post);
    }

    const pier = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(20, 0.4, 5.8)), boardwalkMat);
    pier.position.set(21, 0.45, -18);
    group.add(pier);

    // Moored Harbor Boats bobbing on waves
    const boatMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    const boatTrim = pool.mat(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 }));
    const boats: THREE.Group[] = [];
    for (const [bx, bz] of [[24, -10], [27, -28], [22, 14]]) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(3.2, 1.3, 8.2)), boatMat);
      hull.position.y = 0.55;
      const stripe = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(3.32, 0.35, 8.3)), boatTrim);
      stripe.position.y = 1.05;
      const cabin = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(2.2, 1.3, 3.2)), boatMat);
      cabin.position.set(0, 1.8, -0.8);
      boat.add(hull, stripe, cabin);
      boat.position.set(bx, 0.1, bz);
      group.add(boat);
      boats.push(boat);
    }

    // Coastal Lighthouse on Rocky Breakwater at z = -48, x = 16
    const lh = new THREE.Group();
    lh.position.set(16, 0, -48);
    const lhBase = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(3.8, 4.8, 2.2, 10)), pool.mat(new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 })));
    lhBase.position.y = 1.1;
    const lhBody = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(1.9, 3.1, 25, 14)), boatMat);
    lhBody.position.y = 13.5;
    const lhBand = new THREE.Mesh(pool.geo(new THREE.CylinderGeometry(2.3, 2.6, 5.4, 14)), boatTrim);
    lhBand.position.y = 16.5;
    const lhLamp = new THREE.Mesh(pool.geo(new THREE.SphereGeometry(1.6, 12, 12)), pool.mat(new THREE.MeshBasicMaterial({ color: '#fde047' })));
    lhLamp.position.y = 27;
    lh.add(lhBase, lhBody, lhBand, lhLamp);
    group.add(lh);

    animatedObjects.push((t) => {
      ocean.position.y = 0.05 + Math.sin(t * 1.6) * 0.07;
      boats.forEach((b, idx) => {
        b.position.y = 0.15 + Math.sin(t * 1.8 + idx * 1.3) * 0.16;
        b.rotation.z = Math.sin(t * 1.4 + idx) * 0.06;
      });
    });

    // Terraced Mediterranean Buildings ONLY along West Side (East side stays open sea view!)
    const matA = pool.mat(new THREE.MeshStandardMaterial({ map: facA, roughness: 0.52 }));
    const matB = pool.mat(new THREE.MeshStandardMaterial({ map: facB, roughness: 0.55 }));
    const roofTerra = pool.mat(new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.72 }));
    const awningMat = pool.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85 }));
    const signMat = pool.mat(new THREE.MeshBasicMaterial({ map: signTex }));
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 }));
    const glassMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.4, roughness: 0.2 }));

    for (let i = 0; i < bldgCount; i++) {
      const z = -66 + i * 12.2;
      const h = 11 + rand() * 14;
      const w = 9 + rand() * 4;
      const d = 9.5 + rand() * 2.5;
      const x = -19.5 - w * 0.2;

      const b = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w, h, d)), i % 2 === 0 ? matA : matB);
      b.position.set(x, h / 2, z);
      b.castShadow = true;
      b.receiveShadow = true;
      const roof = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(w * 0.72, 3.6, 4)), roofTerra);
      roof.position.set(x, h + 1.8, z);
      roof.rotation.y = Math.PI / 4;
      group.add(b, roof);

      if (z > -44 && z < 34) {
        group.add(createShopFront(pool, 7.6, awningMat, signMat, frameMat, glassMat, x + w / 2 + 0.05, z, -1));
      }
    }

    // Coastal Palms + Warm Waterfront Lanterns
    const palmTrunk = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
    const palmLeaf = pool.mat(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 }));
    for (const pz of [-40, -24, -8, 10, 26]) {
      const tL = createStylizedTree(pool, palmTrunk, palmLeaf, 'palm');
      tL.position.set(-12.2, 0.28, pz);
      const tR = createStylizedTree(pool, palmTrunk, palmLeaf, 'palm');
      tR.position.set(10.2, 0.44, pz + 4);
      group.add(tL, tR);
    }

    const lampPole = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 }));
    const lampBulb = pool.mat(new THREE.MeshBasicMaterial({ color: '#fde68a' }));
    const lampPool = pool.mat(new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.12, depthWrite: false }));
    for (const lz of [-44, -26, -8, 10, 28]) {
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, -7.2, lz, 1));
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, 5.2, lz, -1));
    }

    const carColors = ['#f8fafc', '#0284c7', '#f59e0b', '#ef4444', '#10b981', '#0f172a'];
    const vars: ('sedan' | 'suv' | 'van')[] = ['sedan', 'van', 'suv'];
    for (let i = 0; i < carCount; i++) {
      const built = createVehicle(pool, sharedGeo, sharedCarMats, carColors[i % carColors.length], vars[i % 3]);
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({
        mesh: built.mesh,
        wheels: built.wheels,
        axis: 'z',
        lanePos: dir === 1 ? -3.2 : 1.5,
        speed: 6.8 + (i % 3) * 1.4,
        dir,
        range: 70,
        startPos: -50 + i * 24,
        yPos: 0,
      });
    }

    for (let i = 0; i < npcCount; i++) {
      const n = createNpc(pool, sharedGeo, npcShirtMats[i % 6], npcPantMats[i % 3], npcSkinMats[i % 4], npcHairMats[i % 4]);
      const behavior = behaviors[i % behaviors.length];
      const onBoardwalk = i % 2 === 1;
      const sx = onBoardwalk ? 7.6 : -10.0;
      group.add(n.mesh);
      npcs.push({
        ...n,
        behavior: onBoardwalk && behavior === 'enter_shop' ? 'talk' : behavior,
        sideX: sx + (behavior === 'talk' ? (i % 4 < 2 ? -0.6 : 0.6) : 0),
        startZ: -36 + i * 6.5,
        speed: 1.9 + (i % 3) * 0.6,
        dir: i % 2 === 0 ? 1 : -1,
        range: 42,
        phase: i * 1.7,
        baseY: onBoardwalk ? 0.44 : 0.28,
        shopX: -10.0,
      });
    }
  } else if (cityId === 'muz') {
    // =========================================================================
    // 3. MUZ QAL'A — Alpine Citadel, Frozen Canal, Stone Bridge & Clock-Bell Tower
    // =========================================================================
    const snowGround = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(260, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.88 }))
    );
    snowGround.rotation.x = -Math.PI / 2;
    snowGround.receiveShadow = true;
    group.add(snowGround);

    const cobbleTex = pool.tex(createStoneTexture('#334155', '#94a3b8'));
    const facTexA = pool.tex(createBuildingFacadeTexture('#1e3a5f', '#7dd3fc', '#334155', 10, 5));
    const facTexB = pool.tex(createBuildingFacadeTexture('#2b4c7e', '#bae6fd', '#475569', 12, 4));
    const signTex = pool.tex(createBillboardTexture('MUZ SAROY', 'SOAT QO‘NG‘IROG‘I', '#0c4a6e', '#1e3a8a', '#7dd3fc'));
    const awningTex = pool.tex(createAwningTexture('#0284c7', '#e0f2fe'));

    // Main Stone Citadel Promenade (x = -4.5) + Frozen Ice Canal on East (x = 7.5)
    const cobbleMat = pool.mat(new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.42 }));
    const mainStreet = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(11, 180)), cobbleMat);
    mainStreet.rotation.x = -Math.PI / 2;
    mainStreet.position.set(-4.5, 0.03, 0);
    mainStreet.receiveShadow = true;
    group.add(mainStreet);

    const iceCanal = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(8.5, 190)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.12, metalness: 0.72 }))
    );
    iceCanal.rotation.x = -Math.PI / 2;
    iceCanal.position.set(7.5, 0.05, 0);
    group.add(iceCanal);

    // Stone Canal Parapet Curbs + Arched Stone Bridge across the Canal at z = -14
    const stoneWallMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.75 }));
    for (const cx of [3.0, 12.0]) {
      const curbF = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.9, 1.1, 70)), stoneWallMat);
      curbF.position.set(cx, 0.55, 25);
      const curbB = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(0.9, 1.1, 70)), stoneWallMat);
      curbB.position.set(cx, 0.55, -55);
      group.add(curbF, curbB);
    }

    const bridge = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(16, 1.2, 8.2)), stoneWallMat);
    bridge.position.set(6, 0.9, -14);
    bridge.receiveShadow = true;
    const bridgeRail1 = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(16, 0.85, 0.6)), stoneWallMat);
    bridgeRail1.position.set(6, 1.85, -17.8);
    const bridgeRail2 = bridgeRail1.clone();
    bridgeRail2.position.z = -10.2;
    group.add(bridge, bridgeRail1, bridgeRail2);

    // Grand Alpine Clock-Bell Tower Sanctuary at z = -42
    const bellTower = new THREE.Group();
    bellTower.position.set(0, 0, -42);
    const towerBase = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(8.5, 28, 8.5)), stoneWallMat);
    towerBase.position.y = 14;
    const towerSpire = new THREE.Mesh(
      pool.geo(new THREE.ConeGeometry(6.4, 11, 4)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.45, roughness: 0.25 }))
    );
    towerSpire.position.y = 33.5;
    towerSpire.rotation.y = Math.PI / 4;
    const clockFace = new THREE.Mesh(pool.geo(new THREE.CircleGeometry(2.6, 24)), pool.mat(new THREE.MeshBasicMaterial({ color: '#e0f2fe' })));
    clockFace.position.set(0, 22, 4.35);
    const bell = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(1.4, 2.2, 10)), pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.2 })));
    bell.position.set(0, 15.5, 4.5);
    bellTower.add(towerBase, towerSpire, clockFace, bell);
    group.add(bellTower);

    // Nordic Citadel Towers flanking both outer edges (x = -19 & x = 21)
    const matA = pool.mat(new THREE.MeshStandardMaterial({ map: facTexA, roughness: 0.3, metalness: 0.35 }));
    const matB = pool.mat(new THREE.MeshStandardMaterial({ map: facTexB, roughness: 0.32, metalness: 0.3 }));
    const iceSpireMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.2, metalness: 0.5 }));
    const awningMat = pool.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.8 }));
    const signMat = pool.mat(new THREE.MeshBasicMaterial({ map: signTex }));
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 }));
    const shopGlass = pool.mat(new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.45, roughness: 0.2 }));

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -66 + i * 13.0;
        if (side === 1 && z > -21 && z < -7) continue; // keep bridge approach clear
        const h = 15 + rand() * 20;
        const w = 8.2 + rand() * 4;
        const d = 9.0 + rand() * 3;
        const x = side === -1 ? -17.5 - w * 0.15 : 19.5 + w * 0.15;

        const b = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w, h, d)), i % 2 === 0 ? matA : matB);
        b.position.set(x, h / 2, z);
        b.castShadow = true;
        b.receiveShadow = true;
        const spire = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(w * 0.62, 8.5, 4)), iceSpireMat);
        spire.position.set(x, h + 4.2, z);
        spire.rotation.y = Math.PI / 4;
        group.add(b, spire);

        if (side === -1 && z > -42 && z < 34) {
          group.add(createShopFront(pool, 7.2, awningMat, signMat, frameMat, shopGlass, x + w / 2 + 0.05, z, -1));
        }
      }
    }

    // Alpine Mountain Ring + Aurora Ribbons
    const mtnMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 }));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = 78 + rand() * 18;
      const mh = 34 + rand() * 34;
      const peak = new THREE.Mesh(pool.geo(new THREE.ConeGeometry(16 + rand() * 8, mh, 5)), mtnMat);
      peak.position.set(Math.cos(a) * dist, mh / 2 - 2, Math.sin(a) * dist);
      group.add(peak);
    }
    const aurora = new THREE.Mesh(
      pool.geo(new THREE.TorusGeometry(48, 2.3, 6, 48, Math.PI)),
      pool.mat(new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.36 }))
    );
    aurora.position.set(0, 32, -46);
    aurora.rotation.z = 0.14;
    group.add(aurora);
    animatedObjects.push((t) => {
      aurora.position.y = 32 + Math.sin(t * 0.6) * 2.4;
      bell.rotation.z = Math.sin(t * 3.0) * 0.25;
    });

    const pineTrunk = pool.mat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 }));
    const pineLeaf = pool.mat(new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.78 }));
    for (const tz of [-38, -24, -4, 14, 30]) {
      const tL = createStylizedTree(pool, pineTrunk, pineLeaf, 'pine');
      tL.position.set(-10.8, 0.05, tz);
      group.add(tL);
    }
    const lampPole = pool.mat(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 }));
    const lampBulb = pool.mat(new THREE.MeshBasicMaterial({ color: '#fbbf24' }));
    const lampPool = pool.mat(new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.14, depthWrite: false }));
    for (const lz of [-42, -26, -6, 12, 28]) {
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, -9.5, lz, 1));
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, 1.8, lz, -1));
    }

    const carColors = ['#1e3a8a', '#38bdf8', '#f8fafc', '#475569'];
    for (let i = 0; i < Math.min(4, carCount); i++) {
      const built = createVehicle(pool, sharedGeo, sharedCarMats, carColors[i % carColors.length], i % 2 === 0 ? 'suv' : 'sedan');
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -6.8 : -2.2, speed: 6.2 + i, dir, range: 64, startPos: -45 + i * 26, yPos: 0 });
    }

    for (let i = 0; i < npcCount; i++) {
      const n = createNpc(pool, sharedGeo, npcShirtMats[i % 6], npcPantMats[i % 3], npcSkinMats[i % 4], npcHairMats[i % 4]);
      const behavior = behaviors[i % behaviors.length];
      const onBridge = i % 4 === 2;
      group.add(n.mesh);
      npcs.push({
        ...n,
        behavior: onBridge ? 'talk' : behavior,
        sideX: onBridge ? 4.5 + (i % 2) * 1.5 : -10.5,
        startZ: onBridge ? -14 : -34 + i * 6.5,
        speed: 1.8 + (i % 3) * 0.5,
        dir: i % 2 === 0 ? 1 : -1,
        range: 38,
        phase: i * 1.5,
        baseY: onBridge ? 1.5 : 0.05,
        shopX: -11.0,
      });
    }
  } else {
    // =========================================================================
    // 4. QADIMIY QUM SHAHRI — Desert Canyon Mesas, Arched Bazaar & Oasis Fountain
    // =========================================================================
    const desertGround = new THREE.Mesh(
      pool.geo(new THREE.PlaneGeometry(260, 260)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#d99b66', roughness: 0.94 }))
    );
    desertGround.rotation.x = -Math.PI / 2;
    desertGround.receiveShadow = true;
    group.add(desertGround);

    const stoneTex = pool.tex(createStoneTexture('#c2824c', '#8f5229'));
    const facA = pool.tex(createBuildingFacadeTexture('#b46f3d', '#fed7aa', '#78350f', 9, 5));
    const facB = pool.tex(createBuildingFacadeTexture('#9c5a2c', '#fde047', '#5c2d12', 11, 4));
    const awningTex = pool.tex(createAwningTexture('#d97706', '#fef3c7'));
    const signTex = pool.tex(createBillboardTexture('MIRAGE BAZAAR', 'QADIMIY SAVDO', '#7c2d12', '#451a03', '#fb923c'));

    // Wide Sandstone Bazaar Avenue + Central Plaza Circle
    const plazaMat = pool.mat(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.8 }));
    const avenue = new THREE.Mesh(pool.geo(new THREE.PlaneGeometry(18, 180)), plazaMat);
    avenue.rotation.x = -Math.PI / 2;
    avenue.position.y = 0.02;
    avenue.receiveShadow = true;
    group.add(avenue);

    // Central Turquoise Oasis Fountain Pool at z = -22
    const fountainRim = new THREE.Mesh(
      pool.geo(new THREE.CylinderGeometry(5.8, 6.2, 0.75, 16)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#b46f3d', roughness: 0.75 }))
    );
    fountainRim.position.set(0, 0.37, -22);
    const oasisWater = new THREE.Mesh(
      pool.geo(new THREE.CylinderGeometry(5.1, 5.1, 0.8, 16)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.12, metalness: 0.68 }))
    );
    oasisWater.position.set(0, 0.42, -22);
    const obelisk = new THREE.Mesh(
      pool.geo(new THREE.ConeGeometry(1.1, 5.2, 4)),
      pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.22, metalness: 0.86 }))
    );
    obelisk.position.set(0, 3.0, -22);
    group.add(fountainRim, oasisWater, obelisk);

    // Sandstone Cliff Mesas surrounding the perimeter
    const mesaMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#9a4f26', roughness: 0.92 }));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 76 + rand() * 14;
      const mh = 22 + rand() * 24;
      const mw = 24 + rand() * 14;
      const mesa = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(mw, mh, mw * 0.75)), mesaMat);
      mesa.position.set(Math.cos(a) * dist, mh / 2 - 1, Math.sin(a) * dist);
      mesa.rotation.y = a;
      group.add(mesa);
    }

    // Domed Sandstone Citadel Buildings + Hanging Bazaar Cloth Canopies spanning the street!
    const matA = pool.mat(new THREE.MeshStandardMaterial({ map: facA, roughness: 0.72 }));
    const matB = pool.mat(new THREE.MeshStandardMaterial({ map: facB, roughness: 0.76 }));
    const goldMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.22, metalness: 0.86 }));
    const awningMat = pool.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85 }));
    const signMat = pool.mat(new THREE.MeshBasicMaterial({ map: signTex }));
    const frameMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 }));
    const glassMat = pool.mat(new THREE.MeshStandardMaterial({ color: '#fed7aa', emissive: '#fb923c', emissiveIntensity: 0.45, roughness: 0.25 }));

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < bldgCount; i++) {
        const z = -66 + i * 12.6;
        if (z > -27 && z < -17) continue; // open oasis plaza sightline
        const h = 11 + rand() * 16;
        const w = 9 + rand() * 4.5;
        const d = 9.2 + rand() * 3;
        const x = side * (18.5 + w * 0.22);

        const b = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w, h, d)), i % 2 === 0 ? matA : matB);
        b.position.set(x, h / 2, z);
        b.castShadow = true;
        b.receiveShadow = true;
        group.add(b);

        if (i % 2 === 0) {
          const dome = new THREE.Mesh(
            pool.geo(new THREE.SphereGeometry(w * 0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
            goldMat
          );
          dome.position.set(x, h, z);
          group.add(dome);
        } else {
          const parapet = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(w + 0.5, 1.4, d + 0.5)), matA);
          parapet.position.set(x, h + 0.7, z);
          group.add(parapet);
        }

        if (z > -44 && z < 32) {
          group.add(createShopFront(pool, 7.6, awningMat, signMat, frameMat, glassMat, x - side * (w / 2 + 0.05), z, side));
        }
      }
    }

    // Overhead Bazaar Cloth Canopies spanning the walkways
    for (const cz of [-6, 12, 28]) {
      const canopy = new THREE.Mesh(pool.geo(new THREE.BoxGeometry(22, 0.16, 3.2)), awningMat);
      canopy.position.set(0, 8.6, cz);
      group.add(canopy);
    }

    // Floating Sun Ring Landmark above distant temple steps
    const sunRing = new THREE.Mesh(pool.geo(new THREE.TorusGeometry(9.2, 0.75, 12, 48)), goldMat);
    sunRing.position.set(0, 15.5, -46);
    group.add(sunRing);
    animatedObjects.push((t) => {
      sunRing.rotation.y = t * 0.48;
      sunRing.rotation.z = Math.sin(t * 0.85) * 0.14;
      oasisWater.position.y = 0.42 + Math.sin(t * 2.2) * 0.03;
    });

    const palmTrunk = pool.mat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
    const palmLeaf = pool.mat(new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.78 }));
    for (const [px, pz] of [[-7.2, -19], [7.2, -19], [-11, 6], [11, 6], [-11, 24], [11, 24]]) {
      const tree = createStylizedTree(pool, palmTrunk, palmLeaf, 'palm');
      tree.position.set(px, 0.02, pz);
      group.add(tree);
    }

    const lampPole = pool.mat(new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }));
    const lampBulb = pool.mat(new THREE.MeshBasicMaterial({ color: '#fb923c' }));
    const lampPool = pool.mat(new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.12, depthWrite: false }));
    for (const lz of [-38, -10, 8, 24]) {
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, -10.5, lz, 1));
      group.add(createStreetLamp(sharedGeo, lampPole, lampBulb, lampPool, 10.5, lz, -1));
    }

    const carColors = ['#f59e0b', '#78350f', '#e2e8f0', '#b45309'];
    for (let i = 0; i < Math.min(3, carCount); i++) {
      const built = createVehicle(pool, sharedGeo, sharedCarMats, carColors[i % carColors.length], i % 2 === 0 ? 'suv' : 'van');
      const dir = i % 2 === 0 ? 1 : -1;
      group.add(built.mesh);
      vehicles.push({ mesh: built.mesh, wheels: built.wheels, axis: 'z', lanePos: dir === 1 ? -6.8 : 6.8, speed: 6.0 + i, dir, range: 64, startPos: -42 + i * 28, yPos: 0 });
    }

    for (let i = 0; i < npcCount; i++) {
      const n = createNpc(pool, sharedGeo, npcShirtMats[i % 6], npcPantMats[i % 3], npcSkinMats[i % 4], npcHairMats[i % 4]);
      const behavior = behaviors[i % behaviors.length];
      const side = i % 2 === 0 ? -10.8 : 10.8;
      group.add(n.mesh);
      npcs.push({
        ...n,
        behavior,
        sideX: side + (behavior === 'talk' ? (i % 4 < 2 ? -0.7 : 0.7) : 0),
        startZ: -34 + i * 6.5,
        speed: 1.9 + (i % 3) * 0.5,
        dir: i % 2 === 0 ? 1 : -1,
        range: 40,
        phase: i * 1.4,
        baseY: 0.02,
        shopX: side,
      });
    }
  }

  return {
    group,
    update(t: number, panic: boolean) {
      for (const fn of animatedObjects) fn(t);

      if (trafficLights.length > 0) {
        const cycle = t % 12;
        for (const tl of trafficLights) {
          const isGreenPhase = tl.axis === 'ns' ? cycle < 5 : cycle >= 6 && cycle < 11;
          const isYellowPhase = tl.axis === 'ns' ? cycle >= 5 && cycle < 6 : cycle >= 11;
          tl.redMat.color.set(!isGreenPhase && !isYellowPhase ? '#ef4444' : '#3a0a0a');
          tl.yellowMat.color.set(isYellowPhase ? '#facc15' : '#332b00');
          tl.greenMat.color.set(isGreenPhase ? '#22c55e' : '#052e16');
        }
      }

      for (const v of vehicles) {
        const span = v.range * 2;
        const pos = (((v.startPos + t * v.speed * v.dir + v.range) % span) + span) % span - v.range;
        if (v.axis === 'z') {
          v.mesh.position.set(v.lanePos, v.yPos, pos);
          v.mesh.rotation.y = v.dir === 1 ? 0 : Math.PI;
        } else {
          v.mesh.position.set(pos, v.yPos, v.lanePos);
          v.mesh.rotation.y = v.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
        for (const w of v.wheels) {
          w.rotation.x = t * v.speed * 1.8 * v.dir;
        }
      }

      for (const n of npcs) {
        if (panic) {
          const fleeSpeed = 7.2;
          const span = n.range * 2;
          const z = (((n.startZ + t * fleeSpeed * n.dir + n.range) % span) + span) % span - n.range;
          n.mesh.position.set(n.sideX, n.baseY + Math.abs(Math.sin(t * 11 + n.phase)) * 0.14, z);
          n.mesh.rotation.y = n.dir === 1 ? 0 : Math.PI;
          const sw = Math.sin(t * 11 + n.phase) * 0.95;
          n.leftLeg.rotation.x = sw;
          n.rightLeg.rotation.x = -sw;
          n.leftArm.rotation.x = -2.2 + Math.sin(t * 12 + n.phase) * 0.4;
          n.rightArm.rotation.x = -2.2 - Math.sin(t * 12 + n.phase) * 0.4;
        } else if (n.behavior === 'talk') {
          const z = Math.max(-34, Math.min(28, n.startZ));
          n.mesh.position.set(n.sideX, n.baseY, z);
          n.mesh.rotation.y = n.sideX < 0 ? Math.PI * 0.4 : -Math.PI * 0.4;
          n.leftLeg.rotation.x = 0;
          n.rightLeg.rotation.x = 0;
          n.leftArm.rotation.x = -0.35 + Math.sin(t * 3.8 + n.phase) * 0.35;
          n.rightArm.rotation.x = -0.45 + Math.cos(t * 4.2 + n.phase) * 0.4;
        } else if (n.behavior === 'enter_shop') {
          const cyc = (t * 0.35 + n.phase) % 2;
          const inOut = cyc < 1 ? cyc : 2 - cyc;
          const dirToDoor = n.shopX < 0 ? -1 : 1;
          n.mesh.position.set(n.shopX + dirToDoor * inOut * 3.2, n.baseY, Math.max(-32, Math.min(24, n.startZ)));
          n.mesh.rotation.y = (cyc < 1 ? -1 : 1) * dirToDoor * (Math.PI / 2);
          const sw = Math.sin(t * 5.2 + n.phase) * 0.45;
          n.leftLeg.rotation.x = sw;
          n.rightLeg.rotation.x = -sw;
          n.leftArm.rotation.x = -sw * 0.5;
          n.rightArm.rotation.x = sw * 0.5;
        } else {
          const span = n.range * 2;
          const z = (((n.startZ + t * n.speed * n.dir + n.range) % span) + span) % span - n.range;
          n.mesh.position.set(n.sideX, n.baseY, z);
          n.mesh.rotation.y = n.dir === 1 ? 0 : Math.PI;
          const sw = Math.sin(t * 5.2 + n.phase) * 0.52;
          n.leftLeg.rotation.x = sw;
          n.rightLeg.rotation.x = -sw;
          n.leftArm.rotation.x = -sw * 0.45;
          n.rightArm.rotation.x = sw * 0.45;
        }
      }
    },
    dispose() {
      pool.disposeAll();
    },
  };
}
