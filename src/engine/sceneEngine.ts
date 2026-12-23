import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  CharacterAnimation,
  CharacterConfig,
  CityId,
  EnemyType,
  GraphicsQuality,
  LocationMode,
  SceneItem,
  SecondaryCastId,
  SubtitleItem,
  SubtitleStyle,
  TimeOfDay,
  VfxType,
  WeatherType,
} from '../types/studio';
import { DEFAULT_CHARACTER, SECONDARY_CAST_CONFIGS } from '../data/presets';
import { buildCity, BuiltCity } from './cityBuilder';
import { CharacterRig, createCharacterRig, createEnemyRig, EnemyRig } from './characterRig';
import {
  createPortalTexture,
  createPriceTagTexture,
  createSkyDomeTexture,
  createSoftSmokeTexture,
} from './textures';

export const isSoftwareWebGL = (): boolean => {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

export interface RenderStats {
  renderMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  quality: GraphicsQuality;
  isSoftwareWebGL: boolean;
}

export interface StudioSceneController {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderFrame: (
    sceneItem: SceneItem,
    localTime: number,
    globalTime: number,
    character: CharacterConfig,
    manualOrbit?: { azimuth: number; polar: number; distance: number } | null,
    castRoster?: CharacterConfig[]
  ) => void;
  setQuality: (quality: GraphicsQuality) => void;
  setSize: (width: number, height: number, pixelRatio?: number) => void;
  getStats: () => RenderStats;
  dispose: () => void;
}

const MAX_WEATHER = 320;
const MAGIC_COUNT = 36;
const SMOKE_COUNT = 12;

export function createStudioSceneController(options?: {
  canvas?: HTMLCanvasElement;
  width?: number;
  height?: number;
  preserveDrawingBuffer?: boolean;
  quality?: GraphicsQuality;
}): StudioSceneController {
  const sw = isSoftwareWebGL();
  let quality: GraphicsQuality = options?.quality ?? 'high';
  const width = options?.width ?? 540;
  const height = options?.height ?? 960;

  const renderer = new THREE.WebGLRenderer({
    canvas: options?.canvas,
    antialias: !sw && quality !== 'low',
    powerPreference: 'high-performance',
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? true,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(sw ? 1 : Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !sw && quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color('#15172b');
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2('#15172b', 0.011);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 260);
  camera.position.set(0, 5.5, 13);
  let lastRenderMs = 0;

  // Studio Environment Map (RoomEnvironment) for realistic metallic/glass reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Balanced 3-Point Lighting Rig
  const hemiLight = new THREE.HemisphereLight('#93c5fd', '#1e1b4b', 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff1d6', 2.1);
  keyLight.position.set(16, 28, 18);
  keyLight.castShadow = !sw && quality !== 'low';
  keyLight.shadow.mapSize.set(quality === 'high' ? 1024 : 512, quality === 'high' ? 1024 : 512);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 90;
  const d = 30;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#818cf8', 1.3);
  rimLight.position.set(-14, 12, -20);
  scene.add(rimLight);

  // Dynamic hero/VFX glow light
  const heroLight = new THREE.PointLight('#7c3aed', 5.0, 22);
  heroLight.position.set(0, 3.8, 3.5);
  scene.add(heroLight);

  // Sky dome sphere
  const skyGeo = new THREE.SphereGeometry(185, 20, 14);
  const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
  let currentSkyTex: THREE.CanvasTexture | null = null;
  let currentSkyKey = '';

  // Weather particle system
  const weatherPositions = new Float32Array(MAX_WEATHER * 3);
  const weatherSeeds = new Float32Array(MAX_WEATHER);
  for (let i = 0; i < MAX_WEATHER; i++) {
    weatherPositions[i * 3] = (((i * 37) % 100) / 100) * 54 - 27;
    weatherPositions[i * 3 + 1] = (((i * 53) % 100) / 100) * 32;
    weatherPositions[i * 3 + 2] = (((i * 97) % 100) / 100) * 54 - 27;
    weatherSeeds[i] = ((i * 71) % 100) / 100;
  }
  const weatherGeo = new THREE.BufferGeometry();
  weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
  const weatherMat = new THREE.PointsMaterial({
    color: '#93c5fd',
    size: 0.24,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
  weatherPoints.visible = false;
  scene.add(weatherPoints);

  // =============================================
  // ADVANCED CINEMATIC VFX SYSTEM
  // =============================================
  const vfxTextures: THREE.Texture[] = [];
  const smokeTex = createSoftSmokeTexture('rgba(200,210,225,0.72)');
  const fireTex = createSoftSmokeTexture('rgba(255,155,40,0.92)');
  const portalTex = createPortalTexture('#818cf8', '#4c1d95');
  vfxTextures.push(smokeTex, fireTex, portalTex);

  const vfxGroup = new THREE.Group();
  scene.add(vfxGroup);

  // 1. Magic particles swirling around hero
  const magicPos = new Float32Array(MAGIC_COUNT * 3);
  const magicGeo = new THREE.BufferGeometry();
  magicGeo.setAttribute('position', new THREE.BufferAttribute(magicPos, 3));
  const magicPoints = new THREE.Points(
    magicGeo,
    new THREE.PointsMaterial({
      color: '#a78bfa',
      size: 0.45,
      map: createSoftSmokeTexture('rgba(196,181,253,1)'),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  vfxTextures.push(magicPoints.material.map!);
  magicPoints.visible = false;
  vfxGroup.add(magicPoints);

  // 2. Volumetric drifting smoke plumes
  const smokeSprites: THREE.Sprite[] = [];
  const smokeGroup = new THREE.Group();
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    smokeSprites.push(sp);
    smokeGroup.add(sp);
  }
  smokeGroup.visible = false;
  vfxGroup.add(smokeGroup);

  // 3. Explosion core + shockwave ring + flying debris cubes
  const explosionGroup = new THREE.Group();
  const expCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 16, 12),
    new THREE.MeshBasicMaterial({ map: fireTex, color: '#fb923c', transparent: true, opacity: 0.95 })
  );
  explosionGroup.add(expCore);
  const expRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.25, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.9 })
  );
  expRing.rotation.x = Math.PI / 2;
  explosionGroup.add(expRing);
  const debris: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const dBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#f97316' : '#1f2937', roughness: 0.6 })
    );
    explosionGroup.add(dBox);
    debris.push(dBox);
  }
  explosionGroup.visible = false;
  vfxGroup.add(explosionGroup);

  // 4. Branching Sky-to-Ground Lightning Bolt
  const lightningGroup = new THREE.Group();
  const boltMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.95 });
  const boltSegments: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 0.24), boltMat);
    lightningGroup.add(seg);
    boltSegments.push(seg);
  }
  lightningGroup.visible = false;
  vfxGroup.add(lightningGroup);

  // 5. Horizontal Energy Wave Rings
  const waveGroup = new THREE.Group();
  const waveRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.16, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 })
  );
  waveRing1.rotation.x = Math.PI / 2;
  waveGroup.add(waveRing1);
  const waveRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.12, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.85 })
  );
  waveRing2.rotation.x = Math.PI / 2;
  waveGroup.add(waveRing2);
  waveGroup.visible = false;
  vfxGroup.add(waveGroup);

  // 6. Spinning Dimensional Portal Vortex
  const portalGroup = new THREE.Group();
  const portalDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 36),
    new THREE.MeshBasicMaterial({
      map: portalTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  portalGroup.add(portalDisc);
  const portalRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.65, 0.22, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#818cf8' })
  );
  portalGroup.add(portalRim);
  portalGroup.visible = false;
  vfxGroup.add(portalGroup);

  // 7. Energy Aura Double Orbit Rings
  const extraAuraGroup = new THREE.Group();
  const orbitA = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.08, 8, 42),
    new THREE.MeshBasicMaterial({ color: '#818cf8', transparent: true, opacity: 0.85 })
  );
  const orbitB = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.06, 8, 42),
    new THREE.MeshBasicMaterial({ color: '#a855f7', transparent: true, opacity: 0.72 })
  );
  extraAuraGroup.add(orbitA, orbitB);
  extraAuraGroup.visible = false;
  vfxGroup.add(extraAuraGroup);

  // Hero, Supporting Cast, Group Actors, Enemy & City state
  const characterRig: CharacterRig = createCharacterRig(DEFAULT_CHARACTER);
  scene.add(characterRig.root);
  let lastHeroCfgKey = '';

  const secondaryRig: CharacterRig = createCharacterRig(SECONDARY_CAST_CONFIGS.mahalla_elder.config);
  secondaryRig.root.visible = false;
  scene.add(secondaryRig.root);
  let lastSecCfgKey = '';

  const MAX_EXTRA_ACTORS = 3;
  const extraRigs: CharacterRig[] = [];
  const extraCfgKeys: string[] = [];
  for (let i = 0; i < MAX_EXTRA_ACTORS; i++) {
    const er = createCharacterRig(DEFAULT_CHARACTER);
    er.root.visible = false;
    scene.add(er.root);
    extraRigs.push(er);
    extraCfgKeys.push('');
  }

  // Floating 3D HUD price/tag sprite (e.g. "$12,000", "SPEED 10")
  const tagMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
  const hudTagSprite = new THREE.Sprite(tagMat);
  hudTagSprite.scale.set(3.8, 1.52, 1);
  hudTagSprite.visible = false;
  scene.add(hudTagSprite);
  let lastTagText = '';
  let lastTagTex: THREE.CanvasTexture | null = null;

  let builtCity: BuiltCity | null = null;
  let currentCityKey = '';
  let enemyRig: EnemyRig | null = null;
  let currentEnemyType: EnemyType = 'none';
  let lastCameraSceneId = '';

  const _target = new THREE.Vector3();
  const _camTargetPos = new THREE.Vector3();
  const _lookAtSmooth = new THREE.Vector3();

  function applyAtmosphere(cityId: CityId, tod: TimeOfDay, loc: LocationMode) {
    const key = `${cityId}-${tod}-${loc}`;
    if (key === currentSkyKey) return;
    currentSkyKey = key;

    let top = '#0b1026';
    let mid = '#241e4e';
    let bot = '#141528';
    let fogColor = '#171933';
    let fogDensity = loc === 'interior' ? 0.008 : 0.008;
    let keyCol = '#fde68a';
    let keyInt = 2.0;
    let hemiTop = '#818cf8';
    let hemiBot = '#1e1b4b';
    let hemiInt = 1.0;
    let rimCol = '#a855f7';
    let exposure = 1.12;

    if (loc === 'interior') {
      const brightHome = cityId === 'blogger' || cityId === 'sohil' || cityId === 'mashhur';
      top = brightHome ? '#e0f2fe' : '#0b0e18';
      mid = brightHome ? '#fef3c7' : '#171b2d';
      bot = brightHome ? '#f8fafc' : '#0f121e';
      fogColor = brightHome ? '#f1f5f9' : '#111424';
      fogDensity = brightHome ? 0.004 : 0.012;
      keyCol = brightHome ? '#fffbeb' : '#f8fafc';
      keyInt = brightHome ? 2.45 : 2.05;
      hemiTop = brightHome ? '#e0f2fe' : '#cbd5e1';
      hemiBot = brightHome ? '#b48a64' : '#1e293b';
      hemiInt = brightHome ? 1.35 : 1.05;
      rimCol = brightHome ? '#fde68a' : cityId === 'muz' || cityId === 'sirli' ? '#38bdf8' : '#818cf8';
      exposure = brightHome ? 1.08 : 1.18;
    } else if (loc === 'mahalla_table') {
      top = '#0284c7';
      mid = '#bae6fd';
      bot = '#fef3c7';
      fogColor = '#e0f2fe';
      fogDensity = 0.0032;
      keyCol = '#fffbeb';
      keyInt = 2.65;
      hemiTop = '#e0f2fe';
      hemiBot = '#b45309';
      hemiInt = 1.4;
      rimCol = '#fde68a';
      exposure = 1.06;
    } else if (tod === 'day') {
      top = cityId === 'muz' || cityId === 'sirli' ? '#0284c7' : cityId === 'vaqt' ? '#0d9488' : '#0284c7';
      mid = cityId === 'qum' ? '#f59e0b' : cityId === 'mashhur' ? '#fbcfe8' : '#7dd3fc';
      bot = cityId === 'qum' ? '#fef08a' : '#f0f9ff';
      fogColor = cityId === 'qum' ? '#e7b37b' : '#d8f1ff';
      fogDensity = 0.0042;
      keyCol = '#fffbeb';
      keyInt = 2.75;
      hemiTop = '#e0f2fe';
      hemiBot = '#9a8470';
      hemiInt = 1.35;
      rimCol = '#bae6fd';
      exposure = 1.06;
    } else if (tod === 'sunset') {
      top = '#1e1b4b';
      mid = '#b45309';
      bot = '#fb923c';
      fogColor = '#7c2d12';
      fogDensity = 0.0092;
      keyCol = '#fdba74';
      keyInt = 2.35;
      hemiTop = '#f472b6';
      hemiBot = '#292524';
      hemiInt = 0.95;
      rimCol = '#6366f1';
      exposure = 1.12;
    } else if (tod === 'midnight') {
      top = '#03040b';
      mid = '#0c1026';
      bot = '#151230';
      fogColor = '#090b1c';
      fogDensity = 0.013;
      keyCol = '#a5b4fc';
      keyInt = 1.35;
      hemiTop = '#4f46e5';
      hemiBot = '#05060f';
      hemiInt = 0.72;
      rimCol = '#38bdf8';
      exposure = 1.28;
    } else if (tod === 'storm') {
      top = '#05070f';
      mid = '#15192e';
      bot = '#1e1b4b';
      fogColor = '#0f1224';
      fogDensity = 0.015;
      keyCol = '#93c5fd';
      keyInt = 1.45;
      hemiTop = '#6366f1';
      hemiBot = '#0f172a';
      hemiInt = 0.8;
      rimCol = '#38bdf8';
      exposure = 1.2;
    } else {
      top = cityId === 'pul' ? '#090d1e' : '#070a18';
      mid = cityId === 'muz' || cityId === 'sirli' ? '#0c2a44' : cityId === 'pul' ? '#1e3a8a' : '#1b1840';
      bot = cityId === 'qum' ? '#3b1f14' : '#10142a';
      fogColor = cityId === 'muz' || cityId === 'sirli' ? '#10243a' : '#14162c';
      fogDensity = 0.0108;
      keyCol = cityId === 'pul' ? '#fde68a' : '#c7d2fe';
      keyInt = 1.75;
      hemiTop = '#6366f1';
      hemiBot = '#0f172a';
      hemiInt = 0.92;
      rimCol = cityId === 'muz' || cityId === 'sirli' ? '#38bdf8' : '#a855f7';
      exposure = 1.22;
    }

    if (currentSkyTex) currentSkyTex.dispose();
    currentSkyTex = createSkyDomeTexture(top, mid, bot, tod === 'night' || tod === 'midnight');
    skyMat.map = currentSkyTex;
    skyMat.needsUpdate = true;

    bgColor.set(fogColor);
    (scene.fog as THREE.FogExp2).color.set(fogColor);
    (scene.fog as THREE.FogExp2).density = fogDensity;

    keyLight.color.set(keyCol);
    keyLight.intensity = keyInt;
    hemiLight.color.set(hemiTop);
    hemiLight.groundColor.set(hemiBot);
    hemiLight.intensity = hemiInt;
    rimLight.color.set(rimCol);
    renderer.toneMappingExposure = exposure;
  }

  function updateWeather(type: WeatherType, t: number, loc: LocationMode) {
    if (type === 'none' || loc === 'interior') {
      weatherPoints.visible = false;
      return;
    }
    weatherPoints.visible = true;
    const activeCount = quality === 'low' ? 110 : quality === 'medium' ? 210 : MAX_WEATHER;
    weatherGeo.setDrawRange(0, activeCount);
    const pos = weatherGeo.getAttribute('position') as THREE.BufferAttribute;

    if (type === 'rain') {
      weatherMat.color.set('#bae6fd');
      weatherMat.size = 0.24;
      weatherMat.opacity = 0.74;
    } else if (type === 'snow') {
      weatherMat.color.set('#f8fafc');
      weatherMat.size = 0.36;
      weatherMat.opacity = 0.9;
    } else if (type === 'embers') {
      weatherMat.color.set('#fb923c');
      weatherMat.size = 0.32;
      weatherMat.opacity = 0.94;
    } else {
      weatherMat.color.set('#cbd5e1');
      weatherMat.size = 0.26;
      weatherMat.opacity = 0.65;
    }

    for (let i = 0; i < activeCount; i++) {
      const s = weatherSeeds[i];
      let x = (((i * 37) % 100) / 100) * 54 - 27;
      let z = (((i * 97) % 100) / 100) * 54 - 27;
      let y = 0;

      if (type === 'rain') {
        y = 32 - (((s * 32) + t * 24) % 32);
      } else if (type === 'snow') {
        y = 30 - (((s * 30) + t * 4.2) % 30);
        x += Math.sin(t * 1.4 + s * 10) * 1.5;
      } else if (type === 'embers') {
        y = ((s * 18) + t * 5.2) % 24;
        x += Math.sin(t * 2.2 + s * 12) * 2.2;
      } else {
        y = 26 - (((s * 26) + t * 2.4) % 26);
        x += Math.cos(t * 1.1 + s * 9) * 2.6;
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }

  function updateVfx(
    vfx: VfxType,
    heroPos: THREE.Vector3,
    localTime: number,
    globalTime: number
  ): number {
    // returns camera shake amplitude
    magicPoints.visible = false;
    smokeGroup.visible = false;
    explosionGroup.visible = false;
    lightningGroup.visible = false;
    waveGroup.visible = false;
    portalGroup.visible = false;
    extraAuraGroup.visible = false;

    vfxGroup.position.copy(heroPos);
    let shake = 0;

    if (vfx === 'magic_particles' || vfx === 'ability_burst') {
      magicPoints.visible = true;
      const pos = magicGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < MAGIC_COUNT; i++) {
        const ang = globalTime * (1.2 + (i % 4) * 0.25) + (i / MAGIC_COUNT) * Math.PI * 2;
        const rad = 1.6 + (i % 5) * 0.55;
        const y = ((globalTime * 1.4 + i * 0.35) % 5.8) + 0.4;
        pos.setXYZ(i, Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      }
      pos.needsUpdate = true;
    }

    if (vfx === 'smoke') {
      smokeGroup.visible = true;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const sp = smokeSprites[i];
        const age = ((localTime * 0.55 + i / SMOKE_COUNT) % 1);
        sp.position.set(
          Math.sin(i * 2.3 + globalTime * 0.6) * (1.2 + age * 2.4),
          0.6 + age * 5.2,
          -1.8 + Math.cos(i * 1.7) * 1.6
        );
        const s = 1.6 + age * 3.8;
        sp.scale.set(s, s, 1);
        (sp.material as THREE.SpriteMaterial).opacity = (1 - age) * 0.52;
      }
    }

    if (vfx === 'explosion' || vfx === 'ability_burst') {
      explosionGroup.visible = true;
      const cyc = (localTime % 2.4) / 2.4;
      const scale = 0.6 + cyc * 4.5;
      expCore.scale.setScalar(scale * 0.9);
      (expCore.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - cyc * 1.15);
      expRing.scale.setScalar(0.8 + cyc * 6.2);
      (expRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - cyc * 1.1);
      expRing.position.y = 0.5;
      debris.forEach((box, idx) => {
        const ang = (idx / debris.length) * Math.PI * 2;
        const speed = 4.2 + (idx % 3) * 1.8;
        box.position.set(
          Math.cos(ang) * cyc * speed,
          Math.max(0.2, 1.5 + cyc * 6 - cyc * cyc * 9.8),
          Math.sin(ang) * cyc * speed
        );
        box.rotation.x = globalTime * 4 + idx;
        box.rotation.y = globalTime * 3;
      });
      if (cyc < 0.35) shake = (1 - cyc / 0.35) * 0.35;
    }

    if (vfx === 'lightning') {
      const flash = Math.sin(globalTime * 10.5) > 0.15;
      lightningGroup.visible = flash;
      if (flash) {
        boltSegments.forEach((seg, i) => {
          const jitterX = Math.sin(Math.floor(globalTime * 14) + i * 3.1) * 0.95;
          seg.position.set(jitterX, 2.0 + i * 2.35, -3.2);
          seg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.32;
        });
        heroLight.intensity = 14;
        shake = 0.2;
      }
    }

    if (vfx === 'energy_wave' || vfx === 'ability_burst') {
      waveGroup.visible = true;
      const w1 = (localTime * 0.9) % 1;
      const w2 = (localTime * 0.9 + 0.5) % 1;
      waveRing1.scale.setScalar(0.8 + w1 * 7.5);
      waveRing1.position.y = 0.35 + w1 * 0.4;
      (waveRing1.material as THREE.MeshBasicMaterial).opacity = (1 - w1) * 0.9;
      waveRing2.scale.setScalar(0.8 + w2 * 7.5);
      waveRing2.position.y = 0.35 + w2 * 0.4;
      (waveRing2.material as THREE.MeshBasicMaterial).opacity = (1 - w2) * 0.85;
    }

    if (vfx === 'portal') {
      portalGroup.visible = true;
      portalGroup.position.set(0, 3.8, -5.2);
      portalDisc.rotation.z = -globalTime * 2.1;
      portalRim.rotation.z = globalTime * 1.1;
      const pScale = 0.94 + Math.sin(globalTime * 3.4) * 0.08;
      portalGroup.scale.setScalar(pScale);
      heroLight.color.set('#818cf8');
      heroLight.intensity = 9;
    }

    if (vfx === 'energy_aura' || vfx === 'ability_burst') {
      extraAuraGroup.visible = true;
      extraAuraGroup.position.set(0, 2.2, 0);
      orbitA.rotation.set(globalTime * 1.8, globalTime * 1.2, 0.35);
      orbitB.rotation.set(-globalTime * 1.4, globalTime * 2.1, -0.45);
    }

    return shake;
  }

  function applyCameraPreset(
    preset: CameraPreset,
    progress: number,
    heroPos: THREE.Vector3,
    hasEnemy: boolean,
    shake: number,
    globalTime: number,
    isMahallaTable: boolean,
    snapCamera: boolean,
    manualOrbit?: { azimuth: number; polar: number; distance: number } | null
  ) {
    if (manualOrbit) {
      const { azimuth, polar, distance } = manualOrbit;
      camera.position.set(
        heroPos.x + Math.sin(azimuth) * Math.sin(polar) * distance,
        heroPos.y + 2.2 + Math.cos(polar) * distance,
        heroPos.z + Math.cos(azimuth) * Math.sin(polar) * distance
      );
      _target.set(heroPos.x, heroPos.y + 2.2, heroPos.z);
      camera.lookAt(_target);
      camera.fov = 48;
      camera.updateProjectionMatrix();
      return;
    }

    const p = THREE.MathUtils.clamp(progress, 0, 1);
    const smooth = p * p * (3 - 2 * p);
    let targetFov = 48;

    if (isMahallaTable && (preset === 'wide_establishing' || preset === 'medium_shot')) {
      _camTargetPos.set(
        THREE.MathUtils.lerp(-2.2, 2.2, smooth),
        4.4,
        7.8
      );
      _target.set(0, 1.8, -0.5);
      targetFov = 48;
    } else if (preset === 'wide_establishing') {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(-8.8, 5.2, smooth),
        THREE.MathUtils.lerp(14.0, 6.2, smooth),
        heroPos.z + THREE.MathUtils.lerp(24.0, 14.0, smooth)
      );
      _target.set(heroPos.x, 3.2, heroPos.z - 8);
      targetFov = 52;
    } else if (preset === 'closeup_hero') {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(-1.4, 1.1, smooth),
        3.35 + Math.sin(p * Math.PI) * 0.16,
        heroPos.z + THREE.MathUtils.lerp(5.8, 4.3, smooth)
      );
      _target.set(heroPos.x, 3.05, heroPos.z);
      targetFov = 40;
    } else if (preset === 'medium_shot') {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(-1.8, 1.4, smooth),
        3.2,
        heroPos.z + THREE.MathUtils.lerp(7.6, 6.4, smooth)
      );
      _target.set(heroPos.x, 2.6, heroPos.z);
      targetFov = 44;
    } else if (preset === 'over_the_shoulder') {
      _camTargetPos.set(
        heroPos.x - 1.75,
        3.55,
        heroPos.z + 3.4
      );
      _target.set(heroPos.x + 1.2, 2.75, heroPos.z - 2.4);
      targetFov = 46;
    } else if (preset === 'low_hero') {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(-2.5, 2.2, smooth),
        1.45,
        heroPos.z + THREE.MathUtils.lerp(7.2, 5.4, smooth)
      );
      _target.set(heroPos.x, 3.3, heroPos.z);
      targetFov = 50;
    } else if (preset === 'orbit_dramatic') {
      const ang = THREE.MathUtils.lerp(-1.05, 1.15, smooth);
      const dist = hasEnemy ? 13.8 : 10.2;
      _camTargetPos.set(
        heroPos.x + Math.sin(ang) * dist,
        4.6 + Math.sin(p * Math.PI) * 1.8,
        heroPos.z + Math.cos(ang) * dist
      );
      _target.set(heroPos.x + (hasEnemy ? 0.6 : 0), 2.9, heroPos.z - (hasEnemy ? 2.5 : 0));
      targetFov = 48;
    } else if (preset === 'chase_run') {
      _camTargetPos.set(
        heroPos.x + Math.sin(p * Math.PI * 2) * 1.3,
        3.6 + Math.sin(globalTime * 5.5) * 0.08,
        heroPos.z + 8.4
      );
      _target.set(heroPos.x, 2.4, heroPos.z - 4.2);
      targetFov = 56;
    } else if (preset === 'top_reveal') {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(5, -5, smooth),
        THREE.MathUtils.lerp(20, 12.5, smooth),
        heroPos.z + THREE.MathUtils.lerp(10, 12, smooth)
      );
      _target.set(heroPos.x, 2.0, heroPos.z - 3);
      targetFov = 50;
    } else if (preset === 'dynamic_zoom') {
      const rush = Math.pow(smooth, 1.3);
      _camTargetPos.set(
        heroPos.x + Math.sin(rush * Math.PI) * 1.6,
        THREE.MathUtils.lerp(6.8, 3.35, rush),
        heroPos.z + THREE.MathUtils.lerp(18.5, 4.9, rush)
      );
      _target.set(heroPos.x, 3.1, heroPos.z);
      targetFov = THREE.MathUtils.lerp(62, 38, rush);
    } else {
      _camTargetPos.set(
        heroPos.x + THREE.MathUtils.lerp(-4.6, 4.6, smooth) * 0.65,
        3.9,
        heroPos.z + (hasEnemy ? 11.2 : 9.4)
      );
      _target.set(
        hasEnemy ? (heroPos.x + 1.8) * 0.5 : 0,
        2.9,
        hasEnemy ? heroPos.z - 3.6 : heroPos.z - 0.6
      );
      targetFov = hasEnemy ? 52 : 47;
    }

    if (snapCamera) {
      camera.position.copy(_camTargetPos);
      _lookAtSmooth.copy(_target);
      camera.fov = targetFov;
    } else {
      const dt = 1 / 30;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 12, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 12, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 12, dt);
      _lookAtSmooth.x = THREE.MathUtils.damp(_lookAtSmooth.x, _target.x, 14, dt);
      _lookAtSmooth.y = THREE.MathUtils.damp(_lookAtSmooth.y, _target.y, 14, dt);
      _lookAtSmooth.z = THREE.MathUtils.damp(_lookAtSmooth.z, _target.z, 14, dt);
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, dt);
    }

    if (shake > 0.001) {
      camera.position.x += Math.sin(globalTime * 47) * shake;
      camera.position.y += Math.cos(globalTime * 53) * shake;
    }

    camera.lookAt(_lookAtSmooth);
    camera.updateProjectionMatrix();
  }

  return {
    canvas: renderer.domElement,
    renderer,
    scene,
    camera,
    setQuality(nextQuality: GraphicsQuality) {
      if (nextQuality === quality) return;
      quality = nextQuality;
      renderer.setPixelRatio(sw ? 1 : Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : 2));
      const enableShadow = !sw && quality !== 'low';
      renderer.shadowMap.enabled = enableShadow;
      keyLight.castShadow = enableShadow;
      currentCityKey = ''; // force city rebuild at new density
    },
    renderFrame(sceneItem, localTime, globalTime, character, manualOrbit, castRoster) {
      const locMode: LocationMode = sceneItem.locationMode || 'exterior';
      const cityKey = `${sceneItem.cityId}-${locMode}-${quality}`;
      const snapCamera = lastCameraSceneId !== sceneItem.id;
      lastCameraSceneId = sceneItem.id;

      if (currentCityKey !== cityKey) {
        if (builtCity) {
          scene.remove(builtCity.group);
          builtCity.dispose();
        }
        builtCity = buildCity(sceneItem.cityId, locMode, quality);
        scene.add(builtCity.group);
        currentCityKey = cityKey;
      }

      if (currentEnemyType !== sceneItem.enemyType) {
        if (enemyRig) {
          scene.remove(enemyRig.root);
          enemyRig.dispose();
          enemyRig = null;
        }
        if (sceneItem.enemyType !== 'none') {
          enemyRig = createEnemyRig(sceneItem.enemyType);
          if (enemyRig) scene.add(enemyRig.root);
        }
        currentEnemyType = sceneItem.enemyType;
      }

      applyAtmosphere(sceneItem.cityId, sceneItem.timeOfDay, locMode);

      const vfxType: VfxType = sceneItem.vfxEffect || 'none';
      const isDanger =
        Boolean(sceneItem.npcPanic) ||
        sceneItem.enemyType !== 'none' ||
        sceneItem.timeOfDay === 'storm' ||
        vfxType === 'explosion' ||
        vfxType === 'lightning' ||
        vfxType === 'portal';

      if (builtCity) builtCity.update(globalTime, isDanger);
      updateWeather(sceneItem.weather, globalTime, locMode);

      const tStart = performance.now();
      const isMouthOpen = sceneItem.animation === 'talk' && Math.sin(localTime * 11.5) > -0.1;

      const heroStaticKey = JSON.stringify({
        s: character.skinColor,
        j: character.jacketColor,
        sh: character.shirtColor,
        p: character.pantsColor,
        sc: character.shoeColor,
        h: character.hairColor,
        a: character.accentColor,
        hs: character.hairStyle,
        bt: character.bodyType,
        os: character.outfitStyle,
        op: character.outfitPattern,
        hg: character.headgear,
        cb: character.chestBadge,
        ac: character.accessory,
        fp: character.facePreset,
        c: character.hasCape,
        w: character.hasWeapon,
      });
      if (heroStaticKey !== lastHeroCfgKey) {
        characterRig.updateConfig(character);
        lastHeroCfgKey = heroStaticKey;
      }
      characterRig.setExpression(sceneItem.expression, isMouthOpen);

      const dur = Math.max(1, sceneItem.duration);
      const progress = THREE.MathUtils.clamp(localTime / dur, 0, 1);
      const castId: SecondaryCastId = sceneItem.secondaryCast || 'none';
      const hasCoStar = castId !== 'none' && Boolean(SECONDARY_CAST_CONFIGS[castId]);
      const isMahallaTable = locMode === 'mahalla_table';
      const activeAbility = sceneItem.abilityEffect ?? character.activeAbility;

      let heroZ = 0;
      let heroX = 0;
      let heroRotY = 0.14;
      let heroAnim: CharacterAnimation = sceneItem.animation;

      if (isMahallaTable) {
        heroX = -2.2;
        heroZ = 1.65;
        heroRotY = 2.35;
        if (heroAnim === 'idle' || heroAnim === 'walk' || heroAnim === 'talk') {
          heroAnim = 'sit';
        }
      } else if (sceneItem.animation === 'walk') {
        heroZ = THREE.MathUtils.lerp(4.5, -2.5, progress);
        heroX = hasCoStar ? -1.1 : 0;
        heroRotY = Math.PI;
      } else if (sceneItem.animation === 'run') {
        heroZ = THREE.MathUtils.lerp(8.0, -7.8, progress);
        heroRotY = Math.PI;
      } else if (sceneItem.animation === 'dodge') {
        const cyc = (localTime * 0.95) % 1;
        const dir = Math.floor(localTime * 0.95) % 2 === 0 ? 1 : -1;
        heroX = Math.sin(cyc * Math.PI) * 2.1 * dir;
      } else if (sceneItem.animation === 'fight' && enemyRig) {
        heroX = -1.6 + Math.sin(localTime * 2.5) * 0.65;
        heroZ = 1.4 - Math.abs(Math.sin(localTime * 3.2)) * 1.1;
        heroRotY = Math.PI + 0.25;
      } else if (hasCoStar && !enemyRig) {
        heroX = -1.4;
        heroZ = 0.35;
        heroRotY = 0.62;
      } else if (sceneItem.enemyType !== 'none') {
        heroRotY = Math.PI + 0.25;
      }

      characterRig.root.position.set(heroX, 0, heroZ);
      characterRig.root.rotation.y = heroRotY;
      characterRig.setPose(heroAnim, globalTime, activeAbility, character, progress);

      // Supporting Co-Star
      if (hasCoStar) {
        const castEntry = SECONDARY_CAST_CONFIGS[castId as Exclude<SecondaryCastId, 'none'>];
        const secAnimRaw = sceneItem.secondaryAnimation || (isMahallaTable ? 'sit' : 'talk');
        const secAnim: CharacterAnimation =
          isMahallaTable
            ? 'sit'
            : secAnimRaw === 'record_video' || secAnimRaw === 'deny_stop'
            ? 'talk'
            : (secAnimRaw as CharacterAnimation);
        const secTalking = secAnimRaw === 'talk' && Math.sin(localTime * 9.5 + 1.2) > 0;
        const secKey = JSON.stringify({ id: castId, expr: castEntry.config.expression });
        if (secKey !== lastSecCfgKey) {
          secondaryRig.updateConfig(castEntry.config);
          lastSecCfgKey = secKey;
        }
        secondaryRig.setExpression(
          secAnimRaw === 'react_shock' ? 'shocked' : castEntry.config.expression,
          secTalking
        );
        secondaryRig.root.visible = true;

        if (isMahallaTable) {
          secondaryRig.root.position.set(0.0, 0.0, -3.55);
          secondaryRig.root.rotation.y = 0;
        } else if (secAnimRaw === 'walk') {
          const secZ = sceneItem.animation === 'walk' ? heroZ - 1.4 : THREE.MathUtils.lerp(-4.0, 2.5, progress);
          secondaryRig.root.position.set(1.55, 0, secZ);
          secondaryRig.root.rotation.y = sceneItem.animation === 'walk' ? Math.PI - 0.15 : -0.25;
        } else {
          secondaryRig.root.position.set(1.45, 0, sceneItem.animation === 'walk' ? -0.4 : -0.65);
          secondaryRig.root.rotation.y = -0.68;
        }
        secondaryRig.setPose(secAnim, globalTime + 0.7, null, castEntry.config, progress);
      } else {
        secondaryRig.root.visible = false;
      }

      // Extra Group Actors (round-table neighbors or squad members)
      const groupList = sceneItem.groupActors && sceneItem.groupActors.length > 0
        ? sceneItem.groupActors
        : isMahallaTable
        ? [
            { castId: 'cast-oyi', animation: 'sit' as CharacterAnimation, seatOrSlot: 1 },
            { castId: 'cast-dada', animation: 'sit' as CharacterAnimation, seatOrSlot: 2 },
            { castId: 'cast-buvi', animation: 'sit' as CharacterAnimation, seatOrSlot: 3 },
          ]
        : [];

      const seatCoords: [number, number, number][] = [
        [2.7, 0.55, -2.0],
        [-2.8, -1.75, 1.35],
        [2.2, 2.05, -2.45],
      ];

      for (let i = 0; i < MAX_EXTRA_ACTORS; i++) {
        const slot = groupList[i];
        const rig = extraRigs[i];
        if (!slot) {
          rig.root.visible = false;
          continue;
        }
        const rosterMatch =
          castRoster?.find((c) => c.id === slot.castId) ||
          Object.values(SECONDARY_CAST_CONFIGS)[(i + 2) % Object.values(SECONDARY_CAST_CONFIGS).length].config;
        const eKey = JSON.stringify({
          id: rosterMatch.id,
          n: rosterMatch.name,
          j: rosterMatch.jacketColor,
          hg: rosterMatch.headgear,
        });
        if (eKey !== extraCfgKeys[i]) {
          rig.updateConfig(rosterMatch);
          extraCfgKeys[i] = eKey;
        }
        rig.setExpression(rosterMatch.expression, slot.animation === 'talk' && Math.sin(localTime * 8 + i) > 0);
        rig.root.visible = true;
        const [sx, sz, sRot] = seatCoords[i % seatCoords.length];
        rig.root.position.set(sx, 0, sz);
        rig.root.rotation.y = sRot;
        rig.setPose(isMahallaTable ? 'sit' : slot.animation, globalTime + i * 0.9, null, rosterMatch, progress);
      }

      // Floating Price / Metric Tag Sprite
      const tagText = (sceneItem.hudPriceOrTag || '').trim();
      if (tagText) {
        if (tagText !== lastTagText) {
          if (lastTagTex) lastTagTex.dispose();
          lastTagTex = createPriceTagTexture(tagText);
          tagMat.map = lastTagTex;
          tagMat.needsUpdate = true;
          lastTagText = tagText;
        }
        hudTagSprite.visible = true;
        hudTagSprite.position.set(heroX, 4.35 + Math.sin(globalTime * 2.5) * 0.12, heroZ);
      } else {
        hudTagSprite.visible = false;
      }

      heroLight.position.set(heroX, 4.0, heroZ + 3.6);
      const hasMagicLight =
        activeAbility !== null || vfxType !== 'none' || sceneItem.timeOfDay === 'midnight' || sceneItem.timeOfDay === 'night';
      heroLight.intensity = hasMagicLight ? 4.8 : 1.4;
      heroLight.color.set(
        activeAbility === 'nova_awakening'
          ? '#f59e0b'
          : activeAbility === 'time_freeze' || activeAbility === 'lightning_step'
          ? '#38bdf8'
          : hasMagicLight
          ? character.accentColor
          : '#fff7ed'
      );

      const shake = updateVfx(vfxType, characterRig.root.position, localTime, globalTime);

      if (enemyRig) {
        enemyRig.root.position.set(locMode === 'plaza' ? 0 : 1.8, 0, locMode === 'plaza' ? -10.5 : heroZ - 7.2);
        enemyRig.root.rotation.y = 0.1;
        enemyRig.update(globalTime);
      }

      if (sceneItem.timeOfDay === 'storm' && vfxType !== 'lightning') {
        const flashWave = Math.sin(globalTime * 2.3) * Math.sin(globalTime * 7.7);
        keyLight.intensity = flashWave > 0.92 ? 4.2 : 1.45;
      }

      applyCameraPreset(
        sceneItem.cameraPreset,
        progress,
        characterRig.root.position,
        enemyRig !== null,
        shake,
        globalTime,
        isMahallaTable,
        snapCamera,
        manualOrbit
      );

      renderer.render(scene, camera);
      lastRenderMs = performance.now() - tStart;
    },
    setSize(w, h, pixelRatio) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (pixelRatio !== undefined) renderer.setPixelRatio(pixelRatio);
      renderer.setSize(w, h, false);
    },
    getStats() {
      return {
        renderMs: lastRenderMs,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        quality,
        isSoftwareWebGL: sw,
      };
    },
    dispose() {
      if (currentSkyTex) currentSkyTex.dispose();
      if (lastTagTex) lastTagTex.dispose();
      vfxTextures.forEach((t) => t.dispose());
      envRT.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      weatherGeo.dispose();
      weatherMat.dispose();
      tagMat.dispose();
      vfxGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) {
          const item = obj as THREE.Mesh;
          item.geometry?.dispose();
          if (Array.isArray(item.material)) item.material.forEach((m) => m.dispose());
          else item.material?.dispose();
        }
      });
      characterRig.dispose();
      secondaryRig.dispose();
      extraRigs.forEach((r) => r.dispose());
      if (enemyRig) enemyRig.dispose();
      if (builtCity) builtCity.dispose();
      renderer.dispose();
    },
  };
}

/**
 * Shared 2D Canvas compositor used identically by both Live Preview and MP4 Export Engine.
 */
export function compositeCinematicFrame(
  ctx: CanvasRenderingContext2D,
  webglCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  params: {
    scene: SceneItem;
    localTime: number;
    subtitle: SubtitleItem | null;
    subtitleStyle: SubtitleStyle;
    includeSubtitles: boolean;
    includeVignette: boolean;
    includeLevelBanners: boolean;
    heroLevel: number;
  }
) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(webglCanvas, 0, 0, width, height);

  if (params.includeVignette) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      width * 0.25,
      width * 0.5,
      height * 0.5,
      height * 0.65
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,6,14,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    const botScrim = ctx.createLinearGradient(0, height * 0.7, 0, height);
    botScrim.addColorStop(0, 'rgba(0,0,0,0)');
    botScrim.addColorStop(1, 'rgba(5,6,14,0.68)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, height * 0.7, width, height * 0.3);
  }

  if (params.includeLevelBanners && params.scene.showLevelBanner && params.scene.levelBannerText) {
    const lt = params.localTime;
    const dur = params.scene.duration;
    if (lt >= 0.35 && lt <= Math.min(dur - 0.35, 3.8)) {
      const fadeIn = Math.min(1, (lt - 0.35) / 0.28);
      const fadeOut = Math.min(1, (Math.min(dur - 0.35, 3.8) - lt) / 0.35);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      const scale = width / 1080;

      ctx.save();
      ctx.globalAlpha = alpha;
      const boxW = Math.min(width * 0.84, 860 * scale);
      const boxH = 112 * scale;
      const bx = (width - boxW) / 2;
      const by = height * 0.14 - (1 - fadeIn) * 20 * scale;

      ctx.fillStyle = 'rgba(13, 15, 28, 0.88)';
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = Math.max(2, 4 * scale);
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 16 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c7d2fe';
      ctx.font = `700 ${Math.round(32 * scale)}px Outfit, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(params.scene.levelBannerText, width / 2, by + boxH * 0.52);
      ctx.restore();
    }
  }

  if (params.includeSubtitles && params.subtitle && params.subtitle.text.trim()) {
    const scale = width / 1080;
    const style = params.subtitleStyle;
    const rawText = style.uppercase ? params.subtitle.text.toUpperCase() : params.subtitle.text;
    const fontSize = Math.round(Math.max(24, style.fontSize) * scale);
    ctx.font = `800 ${fontSize}px Outfit, "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxTextWidth = width * 0.84;
    const words = rawText.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const w of words) {
      const test = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(test).width > maxTextWidth && currentLine) {
        lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.24;
    const blockH = lines.length * lineHeight;
    const centerY =
      style.position === 'top'
        ? height * 0.22
        : style.position === 'center'
        ? height * 0.52
        : height * 0.8;

    const padX = 34 * scale;
    const padY = 20 * scale;
    let widest = 0;
    for (const line of lines) {
      widest = Math.max(widest, ctx.measureText(line).width);
    }

    if (style.theme === 'frosted_gold') {
      ctx.save();
      const boxW = Math.max(widest + padX * 2.4, width * 0.44);
      const boxH = blockH + padY * 2.1;
      const bx = (width - boxW) / 2;
      const by = centerY - boxH / 2;
      const pillGrad = ctx.createLinearGradient(bx, by, bx, by + boxH);
      pillGrad.addColorStop(0, 'rgba(226, 232, 240, 0.36)');
      pillGrad.addColorStop(0.5, 'rgba(71, 85, 105, 0.54)');
      pillGrad.addColorStop(1, 'rgba(15, 23, 42, 0.68)');
      ctx.fillStyle = pillGrad;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, boxH * 0.48);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = Math.max(2, 3.5 * scale);
      ctx.stroke();
      ctx.restore();
    } else if (style.theme === 'soft_card' || style.theme === 'cinematic_bold') {
      ctx.save();
      ctx.fillStyle = style.theme === 'soft_card' ? 'rgba(9, 10, 18, 0.78)' : 'rgba(9, 10, 18, 0.52)';
      ctx.beginPath();
      ctx.roundRect(
        (width - widest) / 2 - padX,
        centerY - blockH / 2 - padY,
        widest + padX * 2,
        blockH + padY * 2,
        18 * scale
      );
      ctx.fill();
      ctx.restore();
    }

    lines.forEach((line, idx) => {
      const y = centerY - blockH / 2 + lineHeight * (idx + 0.5);
      if (style.showOutline || style.theme === 'yellow_outline' || style.theme === 'white_outline') {
        ctx.lineWidth = Math.max(5, 12 * scale);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = style.theme === 'neon_edge' ? '#312e81' : '#05060c';
        ctx.strokeText(line, width / 2, y);
      }

      if (style.theme === 'golden_story' || style.theme === 'yellow_outline') {
        ctx.fillStyle = '#fde047';
      } else if (style.theme === 'neon_edge') {
        ctx.fillStyle = '#a5f3fc';
      } else {
        ctx.fillStyle = '#ffffff';
      }
      ctx.fillText(line, width / 2, y);
    });
  }

  const t = params.scene.transition;
  const lt = params.localTime;
  const remaining = params.scene.duration - lt;
  const transDur = 0.45;
  if (t !== 'cut') {
    let overlayAlpha = 0;
    if (lt < transDur) {
      overlayAlpha = 1 - lt / transDur;
    } else if (remaining < transDur) {
      overlayAlpha = 1 - remaining / transDur;
    }
    if (overlayAlpha > 0.01) {
      ctx.fillStyle =
        t === 'flash_blue'
          ? `rgba(99, 102, 241, ${overlayAlpha * 0.78})`
          : `rgba(5, 6, 12, ${overlayAlpha * (t === 'zoom_fade' ? 0.55 : 0.92)})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  ctx.restore();
}
