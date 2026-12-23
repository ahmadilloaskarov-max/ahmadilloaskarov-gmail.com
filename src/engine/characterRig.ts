import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  AbilityId,
  AccessoryType,
  BodyType,
  CharacterAnimation,
  CharacterConfig,
  ChestBadgeType,
  EnemyType,
  FacePreset,
  FacialExpression,
  HairStyle,
  HeadgearType,
  OutfitPattern,
  OutfitStyle,
} from '../types/studio';
import {
  createChestBadgeTexture,
  createClothPatternTexture,
  createContactShadowTexture,
  createFaceTexture,
} from './textures';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  capeGroup: THREE.Group;
  weaponGroup: THREE.Group;
  accessoryGroup: THREE.Group;
  chestBadgeMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  eyeGlowLight: THREE.PointLight;
  updateConfig(config: CharacterConfig): void;
  setExpression(expression: FacialExpression, mouthOpen?: boolean): void;
  setPose(
    anim: CharacterAnimation,
    t: number,
    ability: AbilityId | null,
    config: CharacterConfig,
    sceneProgress: number
  ): void;
  dispose(): void;
}

function getBodyScale(bodyType: BodyType = 'hero_athletic') {
  switch (bodyType) {
    case 'slim_teen':
      return { height: 0.94, width: 0.88, depth: 0.88, shoulderSpread: 0.88 };
    case 'tall_exec':
      return { height: 1.09, width: 0.96, depth: 0.94, shoulderSpread: 0.97 };
    case 'compact_elder':
      return { height: 0.87, width: 0.94, depth: 0.94, shoulderSpread: 0.92 };
    case 'sturdy_heavy':
      return { height: 1.04, width: 1.24, depth: 1.18, shoulderSpread: 1.2 };
    case 'hero_athletic':
    default:
      return { height: 1.0, width: 1.0, depth: 1.0, shoulderSpread: 1.0 };
  }
}

export function createCharacterRig(initial: CharacterConfig): CharacterRig {
  const root = new THREE.Group();
  root.name = 'hero_rig';

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.48, 36),
    new THREE.MeshBasicMaterial({
      color: initial.accentColor,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.06;
  root.add(auraRing);

  const hips = new THREE.Group();
  hips.position.y = 1.62;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: initial.skinColor, roughness: 0.56, metalness: 0.03 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: initial.jacketColor, roughness: 0.52, metalness: 0.08 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: initial.shirtColor, roughness: 0.58, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: initial.pantsColor, roughness: 0.66, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: initial.shoeColor, roughness: 0.36, metalness: 0.14 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45, metalness: 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ color: initial.hairColor, roughness: 0.42, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: initial.accentColor,
    emissive: initial.accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.5,
  });

  // Pelvis (beveled Roblox R15)
  const pelvis = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.36, 0.72, 3, 0.09), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(
    new RoundedBoxGeometry(1.29, 0.12, 0.77, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.35, metalness: 0.5 })
  );
  belt.position.y = 0.14;
  hips.add(belt);

  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.12, 0.08, 2, 0.02), accentMat);
  buckle.position.set(0, 0.14, 0.39);
  hips.add(buckle);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.18;
  hips.add(torsoGroup);

  const torsoCore = new THREE.Mesh(new RoundedBoxGeometry(1.28, 1.3, 0.72, 3, 0.1), shirtMat);
  torsoCore.position.y = 0.68;
  torsoCore.castShadow = true;
  torsoCore.receiveShadow = true;
  torsoGroup.add(torsoCore);

  // Chest interactive story badge (timer_12, speed_10, vip_50k, dollar_tag)
  const badgeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1 });
  const chestBadgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), badgeMat);
  chestBadgeMesh.position.set(0, 0.72, 0.395);
  chestBadgeMesh.visible = false;
  torsoGroup.add(chestBadgeMesh);

  const outfitGroup = new THREE.Group();
  torsoGroup.add(outfitGroup);

  // Cylindrical neck for cleaner animated Roblox film look
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.24, 14), skinMat);
  neckMesh.position.set(0, 1.4, 0);
  neckMesh.castShadow = true;
  torsoGroup.add(neckMesh);

  // Head Group with sculpted beveled Roblox proportions
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.48;
  torsoGroup.add(headGroup);

  let currentFaceTex = createFaceTexture(
    initial.skinColor,
    initial.expression,
    initial.accentColor,
    false,
    initial.facePreset || 'youth_bright'
  );
  const faceMat = new THREE.MeshStandardMaterial({ map: currentFaceTex, roughness: 0.45, metalness: 0.02 });
  const headMaterials: THREE.Material[] = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];

  // Beveled head block + slight rounded cranium dome cap
  const headMesh = new THREE.Mesh(new RoundedBoxGeometry(1.06, 1.0, 0.98, 4, 0.18), headMaterials);
  headMesh.position.y = 0.5;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const earL = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.24, 0.16, 2, 0.04), skinMat);
  earL.position.set(-0.54, 0.48, 0);
  headGroup.add(earL);
  const earR = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.24, 0.16, 2, 0.04), skinMat);
  earR.position.set(0.54, 0.48, 0);
  headGroup.add(earR);

  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const accessoryGroup = new THREE.Group();
  headGroup.add(accessoryGroup);

  const handPropGroup = new THREE.Group();

  const eyeGlowLight = new THREE.PointLight(initial.accentColor, 0, 5);
  eyeGlowLight.position.set(0, 0.52, 0.68);
  headGroup.add(eyeGlowLight);

  // Articulated R15 Arms with shoulder caps, elbow capsules & thumb hands
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.88, 1.24, 0);
  torsoGroup.add(leftShoulder);

  const lShoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), jacketMat);
  lShoulderCap.castShadow = true;
  leftShoulder.add(lShoulderCap);

  const lUpperArm = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.66, 0.47, 3, 0.09), jacketMat);
  lUpperArm.position.y = -0.32;
  lUpperArm.castShadow = true;
  leftShoulder.add(lUpperArm);

  const leftElbow = new THREE.Group();
  leftElbow.position.y = -0.66;
  leftShoulder.add(leftElbow);

  const lElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skinMat);
  leftElbow.add(lElbowJoint);

  const lForearm = new THREE.Mesh(new RoundedBoxGeometry(0.41, 0.56, 0.43, 3, 0.08), skinMat);
  lForearm.position.y = -0.26;
  lForearm.castShadow = true;
  leftElbow.add(lForearm);

  const lHand = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.24, 0.34, 2, 0.07), skinMat);
  lHand.position.y = -0.58;
  lHand.castShadow = true;
  leftElbow.add(lHand);

  const lThumb = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.16, 0.12, 2, 0.04), skinMat);
  lThumb.position.set(0.17, -0.54, 0.14);
  leftElbow.add(lThumb);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.88, 1.24, 0);
  torsoGroup.add(rightShoulder);

  const rShoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), jacketMat);
  rShoulderCap.castShadow = true;
  rightShoulder.add(rShoulderCap);

  const rUpperArm = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.66, 0.47, 3, 0.09), jacketMat);
  rUpperArm.position.y = -0.32;
  rUpperArm.castShadow = true;
  rightShoulder.add(rUpperArm);

  const rightElbow = new THREE.Group();
  rightElbow.position.y = -0.66;
  rightShoulder.add(rightElbow);

  const rElbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skinMat);
  rightElbow.add(rElbowJoint);

  const rForearm = new THREE.Mesh(new RoundedBoxGeometry(0.41, 0.56, 0.43, 3, 0.08), skinMat);
  rForearm.position.y = -0.26;
  rForearm.castShadow = true;
  rightElbow.add(rForearm);

  const rHand = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.24, 0.34, 2, 0.07), skinMat);
  rHand.position.y = -0.58;
  rHand.castShadow = true;
  rightElbow.add(rHand);

  const rThumb = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.16, 0.12, 2, 0.04), skinMat);
  rThumb.position.set(-0.17, -0.54, 0.14);
  rightElbow.add(rThumb);

  handPropGroup.position.set(0, -0.62, 0.24);
  rightElbow.add(handPropGroup);

  // Energy Weapon
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.6, 0.14);
  weaponGroup.rotation.x = Math.PI / 2;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10),
    new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.8, roughness: 0.2 })
  );
  weaponGroup.add(hilt);
  const guard = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.06, 0.12, 2, 0.02), accentMat);
  guard.position.y = 0.16;
  weaponGroup.add(guard);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.11, 1.38, 0.05, 2, 0.02), accentMat);
  blade.position.y = 0.88;
  weaponGroup.add(blade);
  weaponGroup.visible = initial.hasWeapon;
  rightElbow.add(weaponGroup);

  // Cape
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 1.24, -0.39);
  const capeMesh = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 1.78, 0.07, 2, 0.03),
    new THREE.MeshStandardMaterial({
      color: initial.jacketColor,
      emissive: initial.accentColor,
      emissiveIntensity: 0.16,
      roughness: 0.65,
    })
  );
  capeMesh.position.y = -0.88;
  capeMesh.castShadow = true;
  capeGroup.add(capeMesh);
  capeGroup.visible = initial.hasCape;
  torsoGroup.add(capeGroup);

  // Articulated R15 Legs with beveled sneakers + rubber soles
  const leftHip = new THREE.Group();
  leftHip.position.set(-0.34, -0.1, 0);
  hips.add(leftHip);

  const lThigh = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.72, 0.59, 3, 0.1), pantsMat);
  lThigh.position.y = -0.36;
  lThigh.castShadow = true;
  leftHip.add(lThigh);

  const leftKnee = new THREE.Group();
  leftKnee.position.y = -0.72;
  leftHip.add(leftKnee);

  const lShin = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.56, 0.56, 3, 0.09), pantsMat);
  lShin.position.y = -0.28;
  lShin.castShadow = true;
  leftKnee.add(lShin);

  const lShoe = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.28, 0.74, 3, 0.08), shoeMat);
  lShoe.position.set(0, -0.66, 0.08);
  lShoe.castShadow = true;
  leftKnee.add(lShoe);

  const lSole = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.08, 0.77, 2, 0.03), soleMat);
  lSole.position.set(0, -0.77, 0.08);
  leftKnee.add(lSole);

  const rightHip = new THREE.Group();
  rightHip.position.set(0.34, -0.1, 0);
  hips.add(rightHip);

  const rThigh = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.72, 0.59, 3, 0.1), pantsMat);
  rThigh.position.y = -0.36;
  rThigh.castShadow = true;
  rightHip.add(rThigh);

  const rightKnee = new THREE.Group();
  rightKnee.position.y = -0.72;
  rightHip.add(rightKnee);

  const rShin = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.56, 0.56, 3, 0.09), pantsMat);
  rShin.position.y = -0.28;
  rShin.castShadow = true;
  rightKnee.add(rShin);

  const rShoe = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.28, 0.74, 3, 0.08), shoeMat);
  rShoe.position.set(0, -0.66, 0.08);
  rShoe.castShadow = true;
  rightKnee.add(rShoe);

  const rSole = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.08, 0.77, 2, 0.03), soleMat);
  rSole.position.set(0, -0.77, 0.08);
  rightKnee.add(rSole);

  let currentOutfitTex: THREE.CanvasTexture | null = null;
  let currentBadgeTex: THREE.CanvasTexture | null = null;

  function clearGroup(grp: THREE.Group) {
    while (grp.children.length > 0) {
      const ch = grp.children[0];
      grp.remove(ch);
      if ((ch as THREE.Mesh).isMesh) {
        const m = ch as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mt) => mt.dispose());
        } else if (
          m.material !== hairMat &&
          m.material !== jacketMat &&
          m.material !== shirtMat &&
          m.material !== accentMat &&
          m.material !== pantsMat
        ) {
          m.material?.dispose();
        }
      }
    }
  }

  function rebuildOutfit(
    style: OutfitStyle = 'street_hoodie',
    pattern: OutfitPattern = 'solid',
    badge: ChestBadgeType = 'none',
    cfg: CharacterConfig
  ) {
    clearGroup(outfitGroup);

    if (currentOutfitTex) {
      currentOutfitTex.dispose();
      currentOutfitTex = null;
    }
    currentOutfitTex = createClothPatternTexture(cfg.jacketColor, cfg.accentColor, pattern);
    jacketMat.map = currentOutfitTex;
    jacketMat.needsUpdate = true;

    const tieMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.4 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });

    if (pattern === 'gingham') {
      // Butcher / Chef shirt with crisp dark-red apron overlay
      const shirtLayer = new THREE.Mesh(new RoundedBoxGeometry(1.33, 1.31, 0.76, 3, 0.1), jacketMat);
      shirtLayer.position.y = 0.68;
      shirtLayer.castShadow = true;
      outfitGroup.add(shirtLayer);

      const apronMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.65 });
      const apronFront = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.18, 0.1, 2, 0.04), apronMat);
      apronFront.position.set(0, 0.56, 0.37);
      outfitGroup.add(apronFront);

      const apronStrapL = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.46, 0.06, 2, 0.02), apronMat);
      apronStrapL.position.set(-0.34, 1.12, 0.36);
      outfitGroup.add(apronStrapL);
      const apronStrapR = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.46, 0.06, 2, 0.02), apronMat);
      apronStrapR.position.set(0.34, 1.12, 0.36);
      outfitGroup.add(apronStrapR);
    } else if (style === 'blogger_blazer' || pattern === 'suit') {
      const lapelL = new THREE.Mesh(new RoundedBoxGeometry(0.46, 1.28, 0.78, 3, 0.08), jacketMat);
      lapelL.position.set(-0.42, 0.68, 0);
      lapelL.castShadow = true;
      outfitGroup.add(lapelL);

      const lapelR = new THREE.Mesh(new RoundedBoxGeometry(0.46, 1.28, 0.78, 3, 0.08), jacketMat);
      lapelR.position.set(0.42, 0.68, 0);
      lapelR.castShadow = true;
      outfitGroup.add(lapelR);

      const backCoat = new THREE.Mesh(new RoundedBoxGeometry(1.3, 1.28, 0.4, 2, 0.06), jacketMat);
      backCoat.position.set(0, 0.68, -0.2);
      outfitGroup.add(backCoat);

      const collar = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.14, 0.32, 2, 0.03), trimMat);
      collar.position.set(0, 1.26, 0.24);
      outfitGroup.add(collar);

      const tie = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.72, 0.06, 2, 0.02), tieMat);
      tie.position.set(0, 0.84, 0.4);
      outfitGroup.add(tie);
    } else if (style === 'city_coat' || pattern === 'chapan') {
      const coatL = new THREE.Mesh(new RoundedBoxGeometry(0.52, 1.56, 0.8, 3, 0.09), jacketMat);
      coatL.position.set(-0.41, 0.56, 0);
      coatL.castShadow = true;
      outfitGroup.add(coatL);

      const coatR = new THREE.Mesh(new RoundedBoxGeometry(0.52, 1.56, 0.8, 3, 0.09), jacketMat);
      coatR.position.set(0.41, 0.56, 0);
      coatR.castShadow = true;
      outfitGroup.add(coatR);

      const coatBack = new THREE.Mesh(new RoundedBoxGeometry(1.32, 1.56, 0.4, 2, 0.06), jacketMat);
      coatBack.position.set(0, 0.56, -0.2);
      outfitGroup.add(coatBack);

      // Belted sash for Uzbek chapan
      if (pattern === 'chapan') {
        const sash = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.18, 0.82, 2, 0.04), accentMat);
        sash.position.set(0, 0.22, 0);
        outfitGroup.add(sash);
      }
    } else if (style === 'cozy_cardigan') {
      const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.42, 1.26, 0.76, 3, 0.08), jacketMat);
      sideL.position.set(-0.44, 0.66, 0);
      outfitGroup.add(sideL);

      const sideR = new THREE.Mesh(new RoundedBoxGeometry(0.42, 1.26, 0.76, 3, 0.08), jacketMat);
      sideR.position.set(0.44, 0.66, 0);
      outfitGroup.add(sideR);

      const back = new THREE.Mesh(new RoundedBoxGeometry(1.28, 1.26, 0.36, 2, 0.06), jacketMat);
      back.position.set(0, 0.66, -0.2);
      outfitGroup.add(back);
    } else if (style === 'hero_jacket') {
      const armor = new THREE.Mesh(new RoundedBoxGeometry(1.36, 1.28, 0.78, 3, 0.1), jacketMat);
      armor.position.y = 0.68;
      armor.castShadow = true;
      outfitGroup.add(armor);

      const padL = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.6, 2, 0.06), accentMat);
      padL.position.set(-0.88, 1.38, 0);
      padL.rotation.z = 0.18;
      outfitGroup.add(padL);

      const padR = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.24, 0.6, 2, 0.06), accentMat);
      padR.position.set(0.88, 1.38, 0);
      padR.rotation.z = -0.18;
      outfitGroup.add(padR);
    } else {
      // street_hoodie / tracksuit
      const hoodie = new THREE.Mesh(new RoundedBoxGeometry(1.34, 1.28, 0.76, 3, 0.1), jacketMat);
      hoodie.position.y = 0.68;
      hoodie.castShadow = true;
      outfitGroup.add(hoodie);

      const hoodRest = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.32, 0.34, 2, 0.08), jacketMat);
      hoodRest.position.set(0, 1.24, -0.44);
      hoodRest.rotation.x = -0.25;
      outfitGroup.add(hoodRest);

      const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.34, 0.12, 2, 0.05), trimMat);
      pocket.position.set(0, 0.34, 0.36);
      outfitGroup.add(pocket);
    }

    // Chest story badge (timer_12, speed_10, vip_50k, dollar_tag)
    if (badge && badge !== 'none') {
      if (currentBadgeTex) currentBadgeTex.dispose();
      currentBadgeTex = createChestBadgeTexture(badge);
      badgeMat.map = currentBadgeTex;
      badgeMat.needsUpdate = true;
      chestBadgeMesh.visible = true;
    } else {
      chestBadgeMesh.visible = false;
    }
  }

  function rebuildHairAndHeadgear(style: HairStyle, headgear: HeadgearType = 'none', cfg: CharacterConfig) {
    clearGroup(hairGroup);

    const buildBaseHair = () => {
      if (style === 'spiky') {
        const cap = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.36, 1.06, 3, 0.1), hairMat);
        cap.position.set(0, 0.96, -0.02);
        hairGroup.add(cap);
        const offsets = [
          [-0.36, 1.18, 0.18, -0.3, 0.35],
          [0, 1.24, 0.2, 0.25, 0],
          [0.36, 1.18, 0.18, -0.3, -0.35],
          [-0.25, 1.18, -0.22, -0.35, 0.25],
          [0.25, 1.18, -0.22, -0.35, -0.25],
        ];
        offsets.forEach(([x, y, z, rx, rz]) => {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 6), hairMat);
          spike.position.set(x, y, z);
          spike.rotation.set(rx, 0, rz);
          hairGroup.add(spike);
        });
      } else if (style === 'blogger_wave') {
        const crown = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.36, 1.08, 3, 0.12), hairMat);
        crown.position.set(0, 0.96, -0.02);
        hairGroup.add(crown);
        const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.04, 0.96, 3, 0.08), hairMat);
        sideL.position.set(-0.56, 0.52, -0.05);
        hairGroup.add(sideL);
        const sideR = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.04, 0.96, 3, 0.08), hairMat);
        sideR.position.set(0.56, 0.52, -0.05);
        hairGroup.add(sideR);
        const backFlow = new THREE.Mesh(new RoundedBoxGeometry(1.12, 1.1, 0.28, 3, 0.08), hairMat);
        backFlow.position.set(0, 0.45, -0.5);
        hairGroup.add(backFlow);
      } else if (style === 'elder_bun') {
        const top = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.32, 1.04, 3, 0.1), hairMat);
        top.position.set(0, 0.94, 0);
        hairGroup.add(top);
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), hairMat);
        bun.position.set(0, 0.9, -0.56);
        hairGroup.add(bun);
      } else if (style === 'short_fade') {
        const top = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.34, 1.06, 3, 0.1), hairMat);
        top.position.set(0, 0.96, -0.02);
        hairGroup.add(top);
        const bangs = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.22, 0.26, 2, 0.06), hairMat);
        bangs.position.set(0, 0.88, 0.42);
        bangs.rotation.x = 0.22;
        hairGroup.add(bangs);
        const backHair = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.65, 0.22, 2, 0.06), hairMat);
        backHair.position.set(0, 0.62, -0.48);
        hairGroup.add(backHair);
      } else if (style === 'swept') {
        const base = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.34, 1.06, 3, 0.1), hairMat);
        base.position.set(0, 0.95, -0.02);
        hairGroup.add(base);
        const crest = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.28, 0.86, 2, 0.08), hairMat);
        crest.position.set(0.1, 1.08, 0.14);
        crest.rotation.z = -0.22;
        hairGroup.add(crest);
      } else {
        const hoodShell = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.12, 1.12, 3, 0.16), jacketMat);
        hoodShell.position.set(0, 0.56, -0.04);
        hairGroup.add(hoodShell);
      }
    };

    // Elder warm beard if elder face preset + chapan or grandpa look
    if ((cfg.facePreset === 'grandma_warm' && cfg.bodyType === 'compact_elder' && cfg.headgear === 'uzbek_doppi') || (cfg.name.toLowerCase().includes('bobo'))) {
      const beardMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
      const beard = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.32, 0.28, 3, 0.08), beardMat);
      beard.position.set(0, 0.14, 0.43);
      hairGroup.add(beard);
    }

    buildBaseHair();

    if (headgear === 'chef_toque') {
      const chefWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.52, 0.38, 18), chefWhite);
      band.position.set(0, 1.08, 0);
      band.castShadow = true;
      hairGroup.add(band);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.64, 18, 14), chefWhite);
      puff.scale.set(1.06, 0.88, 1.06);
      puff.position.set(0, 1.54, 0);
      puff.castShadow = true;
      hairGroup.add(puff);
    } else if (headgear === 'police_cap') {
      const capBlue = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
      const visorMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.25, metalness: 0.3 });
      const goldBadge = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.8, roughness: 0.2 });
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.32, 18), capBlue);
      crown.position.set(0, 1.12, 0);
      hairGroup.add(crown);
      const visor = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.07, 0.44, 2, 0.02), visorMat);
      visor.position.set(0, 0.96, 0.46);
      visor.rotation.x = 0.2;
      hairGroup.add(visor);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldBadge);
      badge.position.set(0, 1.14, 0.58);
      hairGroup.add(badge);
    } else if (headgear === 'uzbek_doppi') {
      const doppiBlack = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65 });
      const doppiTrim = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
      const greenRim = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.5 });
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.28, 1.0, 3, 0.08), doppiBlack);
      base.position.set(0, 1.04, 0);
      hairGroup.add(base);
      const rim = new THREE.Mesh(new RoundedBoxGeometry(1.11, 0.08, 1.03, 2, 0.03), greenRim);
      rim.position.set(0, 0.94, 0);
      hairGroup.add(rim);
      const motif = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.14, 0.06, 2, 0.02), doppiTrim);
      motif.position.set(0, 1.06, 0.5);
      hairGroup.add(motif);
    } else if (headgear === 'headscarf') {
      const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.65 });
      const wrapTop = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.42, 1.12, 3, 0.12), scarfMat);
      wrapTop.position.set(0, 0.92, -0.02);
      hairGroup.add(wrapTop);
      const drapeL = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.85, 0.95, 2, 0.06), scarfMat);
      drapeL.position.set(-0.56, 0.45, -0.06);
      hairGroup.add(drapeL);
      const drapeR = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.85, 0.95, 2, 0.06), scarfMat);
      drapeR.position.set(0.56, 0.45, -0.06);
      hairGroup.add(drapeR);
    } else if (headgear === 'blindfold') {
      const cloth = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.7 });
      const band = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.34, 1.04, 3, 0.08), cloth);
      band.position.set(0, 0.58, 0.02);
      hairGroup.add(band);
    } else if (headgear === 'crown' || style === 'crown') {
      const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.48, 0.18, 14), goldMat);
      ring.position.set(0, 1.15, 0);
      hairGroup.add(ring);
      for (let i = 0; i < 4; i++) {
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 4), goldMat);
        const a = (i / 4) * Math.PI * 2;
        pt.position.set(Math.cos(a) * 0.42, 1.32, Math.sin(a) * 0.42);
        hairGroup.add(pt);
      }
    } else if (headgear === 'cap_backwards' || style === 'cap_backwards') {
      const capMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.5 });
      const dome = new THREE.Mesh(new RoundedBoxGeometry(1.14, 0.36, 1.08, 3, 0.12), capMat);
      dome.position.set(0, 0.98, 0);
      hairGroup.add(dome);
      const brim = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.08, 0.45, 2, 0.03), capMat);
      brim.position.set(0, 0.84, -0.62);
      hairGroup.add(brim);
    } else if (headgear === 'headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 22, Math.PI), accentMat);
      band.position.set(0, 0.68, 0);
      hairGroup.add(band);
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), accentMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.6, 0.52, 0);
      hairGroup.add(cupL);
      const cupR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), accentMat);
      cupR.rotation.z = Math.PI / 2;
      cupR.position.set(0.6, 0.52, 0);
      hairGroup.add(cupR);
    }
  }

  function rebuildAccessory(acc: AccessoryType = 'none', cfg: CharacterConfig) {
    clearGroup(accessoryGroup);
    clearGroup(handPropGroup);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    });

    if (acc === 'glasses' || acc === 'sunglasses') {
      const lensMat =
        acc === 'sunglasses'
          ? new THREE.MeshStandardMaterial({ color: '#09090b', metalness: 0.8, roughness: 0.12 })
          : glassMat;
      const lensL = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.2, 0.06, 2, 0.02), lensMat);
      lensL.position.set(-0.22, 0.55, 0.53);
      accessoryGroup.add(lensL);

      const lensR = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.2, 0.06, 2, 0.02), lensMat);
      lensR.position.set(0.22, 0.55, 0.53);
      accessoryGroup.add(lensR);

      const bridge = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.04, 0.05, 1, 0.01), frameMat);
      bridge.position.set(0, 0.56, 0.53);
      accessoryGroup.add(bridge);
    } else if (acc === 'headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 22, Math.PI), accentMat);
      band.position.set(0, 0.68, 0);
      accessoryGroup.add(band);
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), accentMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.6, 0.52, 0);
      accessoryGroup.add(cupL);
      const cupR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14), accentMat);
      cupR.rotation.z = Math.PI / 2;
      cupR.position.set(0.6, 0.52, 0);
      accessoryGroup.add(cupR);
    } else if (acc === 'headscarf' && cfg.headgear !== 'headscarf') {
      const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.65 });
      const wrapTop = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.4, 1.1, 3, 0.12), scarfMat);
      wrapTop.position.set(0, 0.9, -0.02);
      accessoryGroup.add(wrapTop);
    } else if (acc === 'selfie_phone') {
      const phone = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.52, 0.06, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.2 })
      );
      handPropGroup.add(phone);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.42),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      screen.position.z = 0.036;
      handPropGroup.add(screen);
    } else if (acc === 'microphone') {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.44, 10),
        new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.7, roughness: 0.3 })
      );
      handPropGroup.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), accentMat);
      head.position.y = 0.24;
      handPropGroup.add(head);
    }
  }

  let currentSkin = initial.skinColor;
  let currentAccent = initial.accentColor;
  let currentExpression: FacialExpression = initial.expression;
  let currentFacePreset: FacePreset = initial.facePreset || 'youth_bright';
  let currentMouth = false;

  function applyFace(expression: FacialExpression, mouthOpen: boolean) {
    const nextTex = createFaceTexture(currentSkin, expression, currentAccent, mouthOpen, currentFacePreset);
    faceMat.map = nextTex;
    faceMat.needsUpdate = true;
    currentFaceTex.dispose();
    currentFaceTex = nextTex;
  }

  function updateConfig(cfg: CharacterConfig) {
    skinMat.color.set(cfg.skinColor);
    jacketMat.color.set(cfg.jacketColor);
    shirtMat.color.set(cfg.shirtColor);
    pantsMat.color.set(cfg.pantsColor);
    shoeMat.color.set(cfg.shoeColor);
    hairMat.color.set(cfg.hairColor);
    accentMat.color.set(cfg.accentColor);
    accentMat.emissive.set(cfg.accentColor);
    (capeMesh.material as THREE.MeshStandardMaterial).color.set(cfg.jacketColor);
    (capeMesh.material as THREE.MeshStandardMaterial).emissive.set(cfg.accentColor);
    (auraRing.material as THREE.MeshBasicMaterial).color.set(cfg.accentColor);
    eyeGlowLight.color.set(cfg.accentColor);

    const sc = getBodyScale(cfg.bodyType || 'hero_athletic');
    root.scale.set(sc.width, sc.height, sc.depth);

    capeGroup.visible = cfg.hasCape;
    weaponGroup.visible = cfg.hasWeapon;

    currentSkin = cfg.skinColor;
    currentAccent = cfg.accentColor;
    currentExpression = cfg.expression;
    currentFacePreset = cfg.facePreset || 'youth_bright';

    rebuildOutfit(cfg.outfitStyle || 'street_hoodie', cfg.outfitPattern || 'solid', cfg.chestBadge || 'none', cfg);
    rebuildHairAndHeadgear(cfg.hairStyle, cfg.headgear || 'none', cfg);
    rebuildAccessory(cfg.accessory || 'none', cfg);
    applyFace(cfg.expression, currentMouth);
  }

  updateConfig(initial);

  function setExpression(expression: FacialExpression, mouthOpen = false) {
    if (expression !== currentExpression || mouthOpen !== currentMouth) {
      currentExpression = expression;
      currentMouth = mouthOpen;
      applyFace(expression, mouthOpen);
    }
  }

  function setPose(
    anim: CharacterAnimation,
    t: number,
    ability: AbilityId | null,
    cfg: CharacterConfig,
    sceneProgress: number
  ) {
    const sc = getBodyScale(cfg.bodyType || 'hero_athletic');
    const baseHipY = 1.62 * sc.height;

    root.position.y = 0;
    hips.position.set(0, 1.62, 0);
    hips.rotation.set(0, 0, 0);
    torsoGroup.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    leftShoulder.rotation.set(0, 0, 0.08);
    rightShoulder.rotation.set(0, 0, -0.08);
    leftElbow.rotation.set(-0.18, 0, 0);
    rightElbow.rotation.set(-0.18, 0, 0);
    leftHip.rotation.set(0, 0, 0);
    rightHip.rotation.set(0, 0, 0);
    leftKnee.rotation.set(0.05, 0, 0);
    rightKnee.rotation.set(0.05, 0, 0);
    capeGroup.rotation.set(0.12, 0, 0);
    contactShadow.scale.set(1, 1, 1);

    const walkMult =
      cfg.walkStyle === 'hurry'
        ? 1.35
        : cfg.walkStyle === 'calm_elder'
        ? 0.68
        : cfg.walkStyle === 'bounce'
        ? 1.15
        : 1.0;

    switch (anim) {
      case 'idle': {
        const b = Math.sin(t * 2.4);
        hips.position.y = 1.62 + b * 0.028;
        torsoGroup.rotation.x = b * 0.025;
        headGroup.rotation.y = Math.sin(t * 0.9) * 0.08;
        leftShoulder.rotation.x = b * 0.04;
        rightShoulder.rotation.x = -b * 0.04;
        break;
      }
      case 'walk': {
        const spd = t * 6.2 * walkMult;
        const swing = Math.sin(spd) * 0.56;
        const bounceAmp = cfg.walkStyle === 'bounce' ? 0.095 : 0.055;
        hips.position.y = 1.62 + Math.abs(Math.cos(spd)) * bounceAmp;
        torsoGroup.rotation.x = 0.06;
        torsoGroup.rotation.y = -swing * 0.14;
        leftHip.rotation.x = swing;
        rightHip.rotation.x = -swing;
        leftKnee.rotation.x = Math.max(0.04, -Math.sin(spd) * 0.45);
        rightKnee.rotation.x = Math.max(0.04, Math.sin(spd) * 0.45);
        leftShoulder.rotation.x = -swing * 0.72;
        rightShoulder.rotation.x = swing * 0.72;
        leftElbow.rotation.x = -0.3;
        rightElbow.rotation.x = -0.3;
        capeGroup.rotation.x = 0.25 + Math.abs(swing) * 0.25;
        break;
      }
      case 'run': {
        const spd = t * 11.2;
        const swing = Math.sin(spd) * 0.92;
        hips.position.y = 1.56 + Math.abs(Math.cos(spd)) * 0.11;
        torsoGroup.rotation.x = 0.24;
        torsoGroup.rotation.y = -swing * 0.22;
        headGroup.rotation.x = -0.14;
        leftHip.rotation.x = swing;
        rightHip.rotation.x = -swing;
        leftKnee.rotation.x = Math.max(0.1, -Math.sin(spd) * 0.75);
        rightKnee.rotation.x = Math.max(0.1, Math.sin(spd) * 0.75);
        leftShoulder.rotation.x = -swing * 0.95;
        rightShoulder.rotation.x = swing * 0.95;
        leftElbow.rotation.x = -1.1;
        rightElbow.rotation.x = -1.1;
        capeGroup.rotation.x = 0.65 + Math.sin(t * 14) * 0.12;
        break;
      }
      case 'jump': {
        const cycle = (t * 1.4) % 1;
        const arc = Math.sin(cycle * Math.PI);
        hips.position.y = 1.62 + arc * 1.35;
        leftHip.rotation.x = -0.4 * arc;
        rightHip.rotation.x = 0.35 * arc;
        leftKnee.rotation.x = 0.7 * arc;
        rightKnee.rotation.x = 0.4 * arc;
        leftShoulder.rotation.x = -1.2 * arc;
        rightShoulder.rotation.x = -1.2 * arc;
        contactShadow.scale.setScalar(1 - arc * 0.42);
        capeGroup.rotation.x = 0.45 + arc * 0.45;
        break;
      }
      case 'turn': {
        const p = Math.min(1, sceneProgress * 1.2);
        hips.rotation.y = Math.sin(p * Math.PI) * Math.PI * 0.85;
        torsoGroup.rotation.y = 0.25 * Math.cos(t * 2);
        headGroup.rotation.y = 0.35 * Math.sin(t * 2.5);
        break;
      }
      case 'look_around': {
        const look = Math.sin(t * 1.9);
        headGroup.rotation.y = look * 0.56;
        torsoGroup.rotation.y = look * 0.18;
        leftShoulder.rotation.x = -0.25;
        rightShoulder.rotation.x = -0.25;
        break;
      }
      case 'talk': {
        hips.position.y = 1.62 + Math.sin(t * 3) * 0.02;
        headGroup.rotation.x = Math.sin(t * 7.2) * 0.07;
        headGroup.rotation.y = Math.sin(t * 2.1) * 0.12;
        rightShoulder.rotation.x = -0.65 + Math.sin(t * 5.2) * 0.22;
        rightShoulder.rotation.z = -0.28;
        rightElbow.rotation.x = -0.92 + Math.cos(t * 6) * 0.25;
        leftShoulder.rotation.x = -0.35 + Math.cos(t * 4.1) * 0.15;
        leftElbow.rotation.x = -0.65;
        break;
      }
      case 'dodge': {
        const side = Math.sin(t * 4.2);
        hips.position.x = side * 0.9;
        hips.rotation.z = -side * 0.28;
        hips.position.y = 1.44;
        leftHip.rotation.x = -0.35;
        rightHip.rotation.x = 0.25;
        leftKnee.rotation.x = 0.48;
        rightKnee.rotation.x = 0.48;
        leftShoulder.rotation.z = 0.65;
        rightShoulder.rotation.z = -0.65;
        break;
      }
      case 'sit': {
        // Articulated Roblox seated pose for Mahalla low table or bench
        hips.position.y = 0.68;
        torsoGroup.rotation.x = 0.08 + Math.sin(t * 1.8) * 0.02;
        leftHip.rotation.x = -1.42;
        rightHip.rotation.x = -1.42;
        leftHip.rotation.z = 0.18;
        rightHip.rotation.z = -0.18;
        leftKnee.rotation.x = 1.25;
        rightKnee.rotation.x = 1.25;
        leftShoulder.rotation.x = -0.42 + Math.sin(t * 2.8) * 0.08;
        rightShoulder.rotation.x = -0.58 + Math.cos(t * 3.1) * 0.14;
        leftElbow.rotation.x = -0.78;
        rightElbow.rotation.x = -0.92;
        headGroup.rotation.y = Math.sin(t * 1.4) * 0.18;
        break;
      }
      case 'fall': {
        const p = Math.min(1, sceneProgress * 1.6);
        hips.position.y = THREE.MathUtils.lerp(1.62, 0.48, p);
        hips.rotation.x = THREE.MathUtils.lerp(0, -1.35, p);
        leftShoulder.rotation.x = -0.9 * p;
        rightShoulder.rotation.x = -0.6 * p;
        break;
      }
      case 'fight': {
        const combo = t * 7.5;
        const punch = Math.max(0, Math.sin(combo));
        hips.position.y = 1.54;
        torsoGroup.rotation.y = Math.sin(combo) * 0.45;
        torsoGroup.rotation.x = 0.16;
        leftHip.rotation.x = -0.35;
        rightHip.rotation.x = 0.35;
        leftKnee.rotation.x = 0.42;
        rightShoulder.rotation.x = -1.45 * punch - 0.3;
        rightElbow.rotation.x = -0.35 * (1 - punch) - 0.15;
        leftShoulder.rotation.x = -0.85 + punch * 0.4;
        leftElbow.rotation.x = -1.1;
        capeGroup.rotation.x = 0.4 + punch * 0.35;
        break;
      }
      case 'react_shock': {
        const pulse = Math.sin(t * 9);
        hips.position.y = 1.56 + Math.abs(pulse) * 0.05;
        torsoGroup.rotation.x = -0.18;
        headGroup.rotation.x = -0.14;
        leftShoulder.rotation.x = -1.05;
        leftShoulder.rotation.z = 0.45;
        leftElbow.rotation.x = -1.15;
        rightShoulder.rotation.x = -1.05;
        rightShoulder.rotation.z = -0.45;
        rightElbow.rotation.x = -1.15;
        break;
      }
      case 'use_ability': {
        const pulse = Math.sin(t * 4);
        hips.position.y = 1.66 + pulse * 0.06;
        torsoGroup.rotation.x = -0.12;
        leftShoulder.rotation.x = -1.35;
        leftShoulder.rotation.z = 0.38;
        rightShoulder.rotation.x = -1.45;
        rightShoulder.rotation.z = -0.25;
        rightElbow.rotation.x = -0.35;
        capeGroup.rotation.x = 0.6 + pulse * 0.15;
        break;
      }
      case 'awaken': {
        const floatY = 0.25 + Math.sin(t * 3.2) * 0.14;
        hips.position.y = 1.62 + floatY;
        torsoGroup.rotation.x = -0.18;
        headGroup.rotation.x = -0.22;
        leftShoulder.rotation.x = -0.5;
        leftShoulder.rotation.z = 0.85;
        rightShoulder.rotation.x = -0.5;
        rightShoulder.rotation.z = -0.85;
        leftHip.rotation.x = 0.15;
        rightHip.rotation.x = -0.15;
        capeGroup.rotation.x = 0.78 + Math.sin(t * 9) * 0.15;
        contactShadow.scale.setScalar(0.8);
        break;
      }
    }

    if (cfg.accessory === 'selfie_phone' && (anim === 'talk' || anim === 'walk' || anim === 'idle')) {
      rightShoulder.rotation.x = -1.05 + Math.sin(t * 2.2) * 0.05;
      rightElbow.rotation.x = -0.95;
    } else if (cfg.accessory === 'microphone' && anim === 'talk') {
      rightShoulder.rotation.x = -0.85 + Math.sin(t * 4.5) * 0.12;
      rightElbow.rotation.x = -1.05;
    }

    if (ability || anim === 'awaken' || anim === 'use_ability') {
      (auraRing.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 6) * 0.2;
      auraRing.scale.setScalar(1.0 + Math.sin(t * 4) * 0.12);
    } else {
      (auraRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    const awakenGlow = anim === 'awaken' || cfg.expression === 'awakened' || ability === 'nova_awakening';
    eyeGlowLight.intensity = awakenGlow ? 2.6 : 0;
    if (baseHipY > 0 && anim === 'awaken') {
      hips.position.y += 0.05;
    }
  }

  function dispose() {
    currentFaceTex.dispose();
    if (currentOutfitTex) currentOutfitTex.dispose();
    if (currentBadgeTex) currentBadgeTex.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }

  return {
    root,
    hips,
    torsoGroup,
    headGroup,
    leftShoulder,
    rightShoulder,
    leftElbow,
    rightElbow,
    leftHip,
    rightHip,
    leftKnee,
    rightKnee,
    capeGroup,
    weaponGroup,
    accessoryGroup,
    chestBadgeMesh,
    auraRing,
    eyeGlowLight,
    updateConfig,
    setExpression,
    setPose,
    dispose,
  };
}

export interface EnemyRig {
  root: THREE.Group;
  type: EnemyType;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  core: THREE.Mesh;
  update(t: number): void;
  dispose(): void;
}

export function createEnemyRig(type: Exclude<EnemyType, 'none'>): EnemyRig {
  const root = new THREE.Group();
  root.name = 'enemy_rig';

  const palette =
    type === 'shadow_golem'
      ? { body: '#27272a', trim: '#facc15', core: '#ef4444' }
      : type === 'frost_sentinel'
      ? { body: '#1e3a5f', trim: '#7dd3fc', core: '#38bdf8' }
      : { body: '#6b4226', trim: '#f59e0b', core: '#fb923c' };

  const bodyMat = new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.55, metalness: 0.42 });
  const boneMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.45, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.28, metalness: 0.72 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: palette.core,
    emissive: palette.core,
    emissiveIntensity: 2.0,
    roughness: 0.18,
  });

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  root.add(sh);

  const lLeg = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.1, 1.05, 3, 0.12), bodyMat);
  lLeg.position.set(-0.78, 1.05, 0);
  lLeg.castShadow = true;
  root.add(lLeg);
  const rLeg = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.1, 1.05, 3, 0.12), bodyMat);
  rLeg.position.set(0.78, 1.05, 0);
  rLeg.castShadow = true;
  root.add(rLeg);

  const torso = new THREE.Mesh(new RoundedBoxGeometry(2.7, 2.45, 1.55, 3, 0.16), bodyMat);
  torso.position.y = 3.25;
  torso.castShadow = true;
  root.add(torso);

  // Ribbed armor detail for towering dark skeleton/commander guardian
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new RoundedBoxGeometry(2.25 - r * 0.2, 0.24, 1.66, 2, 0.06), trimMat);
    rib.position.set(0, 3.85 - r * 0.45, 0.06);
    root.add(rib);
  }

  const lPauldron = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.9, 1.8, 3, 0.14), trimMat);
  lPauldron.position.set(-1.9, 4.2, 0);
  root.add(lPauldron);
  const rPauldron = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.9, 1.8, 3, 0.14), trimMat);
  rPauldron.position.set(1.9, 4.2, 0);
  root.add(rPauldron);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), coreMat);
  core.position.set(0, 3.35, 0.92);
  root.add(core);

  const head = new THREE.Mesh(
    new RoundedBoxGeometry(1.55, 1.25, 1.35, 3, 0.18),
    type === 'shadow_golem' ? boneMat : bodyMat
  );
  head.position.set(0, 5.1, 0.1);
  head.castShadow = true;
  root.add(head);

  if (type === 'shadow_golem') {
    // Officer cap & dark sunglasses on the towering skeletal portal guardian
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.72, 0.46, 16),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 })
    );
    cap.position.set(0, 5.9, 0.1);
    root.add(cap);
    const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 16), trimMat);
    goldBand.position.set(0, 5.68, 0.1);
    root.add(goldBand);
    const goggleL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: '#09090b', metalness: 0.85, roughness: 0.15 })
    );
    goggleL.rotation.x = Math.PI / 2;
    goggleL.position.set(-0.34, 5.16, 0.76);
    root.add(goggleL);
    const goggleR = goggleL.clone();
    goggleR.position.x = 0.34;
    root.add(goggleR);
  } else {
    const eyeBar = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.26, 0.18, 2, 0.04), coreMat);
    eyeBar.position.set(0, 5.15, 0.76);
    root.add(eyeBar);
  }

  if (type === 'frost_sentinel') {
    const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 5), trimMat);
    spikeL.position.set(-0.65, 6.05, 0);
    spikeL.rotation.z = 0.25;
    root.add(spikeL);
    const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 5), trimMat);
    spikeR.position.set(0.65, 6.05, 0);
    spikeR.rotation.z = -0.25;
    root.add(spikeR);
  } else if (type === 'sand_warden') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.14, 8, 24), coreMat);
    halo.position.set(0, 5.2, -0.5);
    root.add(halo);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-2.05, 3.85, 0);
  const laMesh = new THREE.Mesh(new RoundedBoxGeometry(0.9, 2.55, 0.95, 3, 0.12), bodyMat);
  laMesh.position.y = -1.1;
  laMesh.castShadow = true;
  leftArm.add(laMesh);
  const laFist = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.72, 1.12, 3, 0.12), trimMat);
  laFist.position.y = -2.3;
  leftArm.add(laFist);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(2.05, 3.85, 0);
  const raMesh = new THREE.Mesh(new RoundedBoxGeometry(0.9, 2.55, 0.95, 3, 0.12), bodyMat);
  raMesh.position.y = -1.1;
  raMesh.castShadow = true;
  rightArm.add(raMesh);
  const raFist = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.72, 1.12, 3, 0.12), trimMat);
  raFist.position.y = -2.3;
  rightArm.add(raFist);
  root.add(rightArm);

  return {
    root,
    type,
    leftArm,
    rightArm,
    core,
    update(t: number) {
      root.position.y = Math.sin(t * 2.1) * 0.1;
      leftArm.rotation.x = -0.35 + Math.sin(t * 3.0) * 0.45;
      rightArm.rotation.x = -0.35 - Math.sin(t * 3.0) * 0.45;
      core.rotation.y = t * 2.2;
      core.rotation.x = Math.sin(t * 1.6) * 0.4;
    },
    dispose() {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
    },
  };
}
