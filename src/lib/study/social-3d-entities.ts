import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createContactShadowTexture } from "@/lib/study/social-3d-shaders";
import type { EnvPropSpec, NodeKind } from "@/lib/study/social-3d-worlds";

export type CharacterAnimState =
  | "idle"
  | "walk"
  | "sprint"
  | "celebrate"
  | "cast"
  | "help"
  | "guide";

export interface ArticulatedCharacterRig {
  group: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: { upper: THREE.Group; forearm: THREE.Group };
  rightArm: { upper: THREE.Group; forearm: THREE.Group };
  leftLeg: { thigh: THREE.Group; shin: THREE.Group };
  rightLeg: { thigh: THREE.Group; shin: THREE.Group };
  lantern?: THREE.Group;
}

export interface MinionTentacleChain {
  pivot: THREE.Group;
  segments: THREE.Group[];
  baseAngle: number;
}

export type StandeeDirection = "front" | "back" | "side";

export interface Hd2dDirectionalTextures {
  front: THREE.Texture;
  back?: THREE.Texture;
  side?: THREE.Texture;
}

export interface Hd2dStandeeRig {
  group: THREE.Group;
  billboard: THREE.Group;
  cardPivot: THREE.Group;
  cardMesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
  baseWidth: number;
  baseHeight: number;
  role: "hero" | "senior" | "trapped" | "follower" | "minion";
  lanternLight?: THREE.PointLight;
  textures: Hd2dDirectionalTextures;
  currentDir: StandeeDirection;
}

export interface BuiltNode3D {
  group: THREE.Group;
  accentMesh: THREE.Object3D;
  cageMesh?: THREE.Mesh;
  spinnerMeshes: THREE.Object3D[];
  minionTentacles?: MinionTentacleChain[];
  npcRig?: ArticulatedCharacterRig;
  npcStandee?: Hd2dStandeeRig;
  radarMesh?: THREE.Object3D;
  flameMesh?: THREE.Mesh;
  labelSprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
  ringMesh?: THREE.Mesh;
}

const _standeeWorldPos = new THREE.Vector3();

function resolveStandeeOrientation(
  charYaw: number,
  worldPos: THREE.Vector3,
  cameraPos: THREE.Vector3
): { dir: StandeeDirection; flipX: number } {
  const toCamX = cameraPos.x - worldPos.x;
  const toCamZ = cameraPos.z - worldPos.z;
  const len = Math.max(1e-4, Math.hypot(toCamX, toCamZ));
  const cx = toCamX / len;
  const cz = toCamZ / len;

  const fwdX = Math.cos(charYaw);
  const fwdZ = Math.sin(charYaw);
  const frontDot = fwdX * cx + fwdZ * cz;

  if (frontDot > 0.52) {
    return { dir: "front", flipX: 1 };
  }
  if (frontDot < -0.52) {
    return { dir: "back", flipX: 1 };
  }

  // Screen right in Three.js (+Y up): cross(camFwd(-cx,0,-cz), up(0,1,0)) = (cz, 0, -cx)
  const rightDot = fwdX * cz + fwdZ * -cx;
  return { dir: "side", flipX: rightDot >= 0 ? 1 : -1 };
}

export function buildHd2dStandee(opts: {
  texture: THREE.Texture;
  directionalTextures?: Hd2dDirectionalTextures;
  width?: number;
  height?: number;
  role: "hero" | "senior" | "trapped" | "follower" | "minion";
  tintHex?: number;
}): Hd2dStandeeRig {
  const {
    texture,
    directionalTextures,
    width = 1.65,
    height = 2.35,
    role,
    tintHex = 0xffffff,
  } = opts;
  const textures: Hd2dDirectionalTextures = directionalTextures ?? {
    front: texture,
  };
  const initialMap = textures.front ?? texture;

  const group = new THREE.Group();
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(width * 0.42, 18),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: role === "minion" ? 0.56 : 0.44,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  group.add(contactShadow);

  const billboard = new THREE.Group();
  group.add(billboard);

  const cardPivot = new THREE.Group();
  billboard.add(cardPivot);

  const mat = new THREE.MeshStandardMaterial({
    map: initialMap,
    color: tintHex,
    transparent: true,
    alphaTest: 0.42,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: role === "minion" ? new THREE.Color(0x3b0d0c) : new THREE.Color(0x000000),
    emissiveIntensity: role === "minion" ? 0.35 : 0,
  });

  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: initialMap,
    alphaTest: 0.42,
  });

  const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  cardMesh.position.y = height * 0.5 + 0.02;
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = false;
  cardMesh.customDepthMaterial = depthMat;
  cardPivot.add(cardMesh);

  let lanternLight: THREE.PointLight | undefined;
  if (role === "hero") {
    lanternLight = new THREE.PointLight(0xfbbf24, 1.55, 11.5);
    lanternLight.position.set(width * 0.28, height * 0.62, 0.45);
    cardPivot.add(lanternLight);
  } else if (role === "minion") {
    lanternLight = new THREE.PointLight(0xef4444, 0.95, 7.0);
    lanternLight.position.set(0, height * 0.55, 0.35);
    cardPivot.add(lanternLight);
  }

  return {
    group,
    billboard,
    cardPivot,
    cardMesh,
    contactShadow,
    baseWidth: width,
    baseHeight: height,
    role,
    lanternLight,
    textures,
    currentDir: "front",
  };
}

export function animateHd2dStandee(
  rig: Hd2dStandeeRig,
  state: CharacterAnimState,
  tSec: number,
  facingSign: number,
  cameraPos?: THREE.Vector3,
  charYaw?: number
) {
  rig.billboard.getWorldPosition(_standeeWorldPos);
  if (cameraPos) {
    rig.billboard.lookAt(cameraPos.x, _standeeWorldPos.y, cameraPos.z);
  }

  let activeDir: StandeeDirection = "front";
  let flipX = facingSign >= 0 ? 1 : -1;

  if (
    charYaw !== undefined &&
    cameraPos &&
    (rig.textures.back || rig.textures.side)
  ) {
    const resolved = resolveStandeeOrientation(
      charYaw,
      _standeeWorldPos,
      cameraPos
    );
    activeDir = resolved.dir;
    flipX = resolved.flipX;

    if (activeDir !== rig.currentDir) {
      const targetTex =
        (activeDir === "back"
          ? rig.textures.back
          : activeDir === "side"
            ? rig.textures.side
            : rig.textures.front) ?? rig.textures.front;
      const stdMat = rig.cardMesh.material as THREE.MeshStandardMaterial;
      if (stdMat.map !== targetTex) {
        stdMat.map = targetTex;
        stdMat.needsUpdate = true;
      }
      if (rig.cardMesh.customDepthMaterial instanceof THREE.MeshDepthMaterial) {
        if (rig.cardMesh.customDepthMaterial.map !== targetTex) {
          rig.cardMesh.customDepthMaterial.map = targetTex;
          rig.cardMesh.customDepthMaterial.needsUpdate = true;
        }
      }
      rig.currentDir = activeDir;
    }
  }
  let bobY = 0;
  let tiltZ = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (state === "sprint" || state === "walk") {
    const freq = state === "sprint" ? 15 : 10;
    const wave = Math.sin(tSec * freq);
    const stepLift = Math.abs(wave);
    bobY = stepLift * (state === "sprint" ? 0.22 : 0.13);
    tiltZ = wave * (state === "sprint" ? 0.095 : 0.055);
    scaleX = 1 + (1 - stepLift) * 0.05;
    scaleY = 1 - (1 - stepLift) * 0.04;
  } else if (state === "celebrate") {
    const jump = Math.abs(Math.sin(tSec * 7.2));
    bobY = jump * 0.34;
    tiltZ = Math.sin(tSec * 7.2) * 0.12;
    scaleX = 1 - jump * 0.06;
    scaleY = 1 + jump * 0.08;
  } else if (state === "cast") {
    bobY = 0.08 + Math.sin(tSec * 14) * 0.04;
    tiltZ = -0.07 * flipX;
    scaleX = 1.06;
    scaleY = 0.96;
  } else if (state === "help") {
    const panic = Math.abs(Math.sin(tSec * 6));
    bobY = panic * 0.16;
    tiltZ = Math.sin(tSec * 10) * 0.08;
  } else if (state === "guide") {
    bobY = Math.sin(tSec * 2.5) * 0.035;
    tiltZ = Math.sin(tSec * 2.2) * 0.03;
  } else {
    const breath = Math.sin(tSec * 2.6);
    bobY = rig.role === "minion" ? 0.14 + Math.sin(tSec * 3.1) * 0.1 : breath * 0.02;
    tiltZ = rig.role === "minion" ? Math.sin(tSec * 2.4) * 0.055 : 0;
    scaleX = 1 + breath * 0.014;
    scaleY = 1 - breath * 0.012;
  }

  rig.cardPivot.position.y = bobY;
  rig.cardPivot.rotation.z = tiltZ;
  rig.cardMesh.scale.set(flipX * scaleX, scaleY, 1);

  const shadowScale = Math.max(0.68, 1 - bobY * 0.55);
  rig.contactShadow.scale.set(shadowScale, shadowScale, 1);

  if (rig.lanternLight) {
    if (rig.role === "hero") {
      rig.lanternLight.intensity = 1.4 + Math.sin(tSec * 7.5) * 0.25;
      rig.lanternLight.position.x =
        activeDir === "side" ? flipX * rig.baseWidth * 0.28 : rig.baseWidth * 0.28;
    } else if (rig.role === "minion") {
      rig.lanternLight.intensity = 0.85 + Math.sin(tSec * 4.8) * 0.3;
    }
  }
}

export function buildArticulatedCharacter(opts: {
  coatColor: number;
  accentColor: number;
  hairColor?: number;
  role: "hero" | "senior" | "trapped" | "follower";
  hasCap?: boolean;
}): ArticulatedCharacterRig {
  const {
    coatColor,
    accentColor,
    hairColor = 0x1c1917,
    role,
    hasCap = false,
  } = opts;

  const group = new THREE.Group();
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.6, 16),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  group.add(contactShadow);

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.72;
  group.add(pelvis);

  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.62,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.45,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: 0.8,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.68,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.72,
  });

  // Beveled Hip & Torso (RoundedBoxGeometry for smooth RPG character silhouette)
  const hipMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.64, 0.2, 0.36, 2, 0.05),
    pantsMat
  );
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  // Articulated Torso
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  pelvis.add(torso);

  const jacket = new THREE.Mesh(
    new RoundedBoxGeometry(0.74, 0.76, 0.42, 2, 0.07),
    coatMat
  );
  jacket.position.y = 0.38;
  jacket.castShadow = true;
  torso.add(jacket);

  // Coat skirt/lapel & Scarf
  const scarf = new THREE.Mesh(
    new RoundedBoxGeometry(0.6, 0.16, 0.48, 2, 0.04),
    accentMat
  );
  scarf.position.y = 0.72;
  torso.add(scarf);

  const chestBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
    })
  );
  chestBadge.position.set(0.18, 0.5, 0.22);
  torso.add(chestBadge);

  if (role === "hero") {
    const backpack = new THREE.Mesh(
      new RoundedBoxGeometry(0.56, 0.58, 0.26, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 })
    );
    backpack.position.set(0, 0.4, -0.32);
    backpack.castShadow = true;
    const strapL = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.72, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
    );
    strapL.position.set(-0.22, 0.38, -0.02);
    const strapR = strapL.clone();
    strapR.position.x = 0.22;
    torso.add(backpack, strapL, strapR);
  }

  // Head + Eyes + Hair/Cap
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.84;
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
  head.position.y = 0.26;
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 0.31;
  headGroup.add(hair);

  if (hasCap || role === "hero") {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.22), accentMat);
    visor.position.set(0, 0.39, 0.26);
    const capCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.34, 0.14, 14),
      coatMat
    );
    capCrown.position.y = 0.46;
    headGroup.add(visor, capCrown);
  }

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  [-0.11, 0.11].forEach((ex) => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeWhiteMat);
    ew.position.set(ex, 0.24, 0.28);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pupilMat);
    ep.position.set(ex, 0.24, 0.315);
    headGroup.add(ew, ep);
  });

  // Articulated Arms (upper -> forearm + hand)
  function buildArm(sideX: number) {
    const upper = new THREE.Group();
    upper.position.set(sideX, 0.68, 0);
    const upperMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.34, 8),
      coatMat
    );
    upperMesh.position.y = -0.17;
    upperMesh.castShadow = true;
    upper.add(upperMesh);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34;
    const foreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.085, 0.32, 8),
      coatMat
    );
    foreMesh.position.y = -0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat);
    hand.position.y = -0.34;
    forearm.add(foreMesh, hand);
    upper.add(forearm);
    torso.add(upper);
    return { upper, forearm };
  }

  const leftArm = buildArm(-0.48);
  const rightArm = buildArm(0.48);

  // Brass detector lantern held in Hero's right hand
  let lantern: THREE.Group | undefined;
  if (role === "hero") {
    lantern = new THREE.Group();
    lantern.position.set(0, -0.38, 0.12);
    const frame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8),
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        metalness: 0.7,
        roughness: 0.3,
      })
    );
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.6,
      })
    );
    const lanternLight = new THREE.PointLight(0xfbbf24, 1.35, 11);
    lanternLight.position.set(0, 0, 0.08);
    lantern.add(frame, glass, lanternLight);
    rightArm.forearm.add(lantern);
  }

  // Articulated Legs (thigh -> shin -> boot)
  function buildLeg(sideX: number) {
    const thigh = new THREE.Group();
    thigh.position.set(sideX, 0, 0);
    const thighMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.115, 0.36, 8),
      pantsMat
    );
    thighMesh.position.y = -0.18;
    thighMesh.castShadow = true;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.y = -0.36;
    const shinMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.34, 8),
      pantsMat
    );
    shinMesh.position.y = -0.17;
    const boot = new THREE.Mesh(
      new RoundedBoxGeometry(0.22, 0.13, 0.32, 2, 0.04),
      bootMat
    );
    boot.position.set(0, -0.34, 0.05);
    boot.castShadow = true;
    shin.add(shinMesh, boot);
    thigh.add(shin);
    pelvis.add(thigh);
    return { thigh, shin };
  }

  const leftLeg = buildLeg(-0.18);
  const rightLeg = buildLeg(0.18);

  return {
    group,
    pelvis,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    lantern,
  };
}

export function animateArticulatedCharacter(
  rig: ArticulatedCharacterRig,
  state: CharacterAnimState,
  tSec: number
) {
  if (state === "sprint" || state === "walk") {
    const freq = state === "sprint" ? 16 : 11;
    const stride = state === "sprint" ? 0.72 : 0.48;
    const phase = tSec * freq;
    const swing = Math.sin(phase) * stride;

    rig.pelvis.position.y = 0.72 + Math.abs(Math.cos(phase)) * (state === "sprint" ? 0.1 : 0.05);
    rig.torso.rotation.x = state === "sprint" ? 0.22 : 0.09;
    rig.torso.rotation.z = Math.cos(phase) * 0.05;
    rig.headGroup.rotation.y = Math.sin(phase * 0.5) * 0.06;

    rig.leftLeg.thigh.rotation.x = swing;
    rig.rightLeg.thigh.rotation.x = -swing;
    rig.leftLeg.shin.rotation.x = Math.max(0, -swing * 0.95);
    rig.rightLeg.shin.rotation.x = Math.max(0, swing * 0.95);

    rig.leftArm.upper.rotation.x = -swing * 0.8;
    rig.leftArm.forearm.rotation.x = -0.45 - Math.max(0, swing * 0.3);
    rig.rightArm.upper.rotation.x = swing * 0.65 - 0.18;
    rig.rightArm.forearm.rotation.x = -0.55;
    rig.leftArm.upper.rotation.z = 0;
    rig.rightArm.upper.rotation.z = 0;
  } else if (state === "celebrate") {
    const jump = Math.abs(Math.sin(tSec * 6.5)) * 0.45;
    rig.pelvis.position.y = 0.72 + jump;
    rig.torso.rotation.x = -0.08;
    rig.leftArm.upper.rotation.x = -2.4;
    rig.rightArm.upper.rotation.x = -2.4;
    rig.leftArm.upper.rotation.z = -0.35 + Math.sin(tSec * 12) * 0.18;
    rig.rightArm.upper.rotation.z = 0.35 - Math.sin(tSec * 12) * 0.18;
    rig.leftArm.forearm.rotation.x = -0.25;
    rig.rightArm.forearm.rotation.x = -0.25;
    rig.leftLeg.thigh.rotation.x = 0.18;
    rig.rightLeg.thigh.rotation.x = 0.18;
    rig.leftLeg.shin.rotation.x = 0.2;
    rig.rightLeg.shin.rotation.x = 0.2;
  } else if (state === "cast") {
    rig.pelvis.position.y = 0.72;
    rig.torso.rotation.x = 0.14;
    rig.rightArm.upper.rotation.x = -1.45;
    rig.rightArm.forearm.rotation.x = -0.2;
    rig.leftArm.upper.rotation.x = -0.55;
    rig.leftArm.forearm.rotation.x = -0.6;
  } else if (state === "help") {
    // Trapped NPC frantically waving both arms overhead
    rig.pelvis.position.y = 0.72 + Math.abs(Math.sin(tSec * 4.5)) * 0.12;
    rig.torso.rotation.x = Math.sin(tSec * 3) * 0.08;
    rig.headGroup.rotation.y = Math.sin(tSec * 2.5) * 0.35;
    rig.leftArm.upper.rotation.x = -2.35;
    rig.rightArm.upper.rotation.x = -2.35;
    rig.leftArm.upper.rotation.z = -0.4 + Math.sin(tSec * 8.5) * 0.38;
    rig.rightArm.upper.rotation.z = 0.4 - Math.sin(tSec * 8.5) * 0.38;
    rig.leftArm.forearm.rotation.x = -0.2;
    rig.rightArm.forearm.rotation.x = -0.2;
    rig.leftLeg.thigh.rotation.x = 0;
    rig.rightLeg.thigh.rotation.x = 0;
    rig.leftLeg.shin.rotation.x = 0;
    rig.rightLeg.shin.rotation.x = 0;
  } else if (state === "guide") {
    // Friendly Senior Researcher greeting & beckoning
    rig.pelvis.position.y = 0.72 + Math.sin(tSec * 2.2) * 0.025;
    rig.torso.rotation.x = 0.03;
    rig.headGroup.rotation.y = Math.sin(tSec * 1.4) * 0.28;
    rig.rightArm.upper.rotation.x = -1.75;
    rig.rightArm.upper.rotation.z = 0.35 + Math.sin(tSec * 5) * 0.25;
    rig.rightArm.forearm.rotation.x = -0.3;
    rig.leftArm.upper.rotation.x = -0.15;
    rig.leftArm.upper.rotation.z = 0;
    rig.leftArm.forearm.rotation.x = -0.45;
  } else {
    // Calm breathing + curious look-around idle
    rig.pelvis.position.y = 0.72 + Math.sin(tSec * 2.4) * 0.025;
    rig.torso.rotation.x = Math.sin(tSec * 2.4) * 0.02;
    rig.torso.rotation.z = 0;
    rig.headGroup.rotation.y = Math.sin(tSec * 1.1) * 0.16;
    rig.leftLeg.thigh.rotation.x = 0;
    rig.rightLeg.thigh.rotation.x = 0;
    rig.leftLeg.shin.rotation.x = 0;
    rig.rightLeg.shin.rotation.x = 0;
    rig.leftArm.upper.rotation.x = Math.sin(tSec * 2.2) * 0.05;
    rig.leftArm.upper.rotation.z = -0.05;
    rig.leftArm.forearm.rotation.x = -0.22;
    rig.rightArm.upper.rotation.x = -0.25 + Math.sin(tSec * 2.2) * 0.05;
    rig.rightArm.upper.rotation.z = 0.05;
    rig.rightArm.forearm.rotation.x = -0.48;
  }
}

export function createFloatingLabelSprite(
  title: string,
  badgeBg = "#1e3a5f"
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark pill
  ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
  ctx.strokeStyle = badgeBg;
  ctx.lineWidth = 4;
  const r = 20;
  ctx.beginPath();
  ctx.moveTo(r + 12, 14);
  ctx.lineTo(canvas.width - r - 12, 14);
  ctx.quadraticCurveTo(canvas.width - 12, 14, canvas.width - 12, r + 14);
  ctx.lineTo(canvas.width - 12, 82 - r);
  ctx.quadraticCurveTo(canvas.width - 12, 82, canvas.width - r - 12, 82);
  ctx.lineTo(r + 12, 82);
  ctx.quadraticCurveTo(12, 82, 12, 82 - r);
  ctx.lineTo(12, r + 14);
  ctx.quadraticCurveTo(12, 14, r + 12, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 24px 'Noto Sans KR', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const clipped = title.length > 16 ? `${title.slice(0, 15)}…` : title;
  ctx.fillText(clipped, canvas.width / 2, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 0.85, 1);
  return sprite;
}

export function buildInteractiveNode3D(
  nodeId: NodeKind,
  label: string,
  shaderMaterials?: {
    flameMat?: THREE.ShaderMaterial;
    portalMat?: THREE.ShaderMaterial;
    cageMat?: THREE.ShaderMaterial;
    seniorTex?: THREE.Texture | null;
    trappedTex?: THREE.Texture | null;
    minionTex?: THREE.Texture | null;
  }
): BuiltNode3D {
  const grp = new THREE.Group();
  const spinnerMeshes: THREE.Object3D[] = [];
  let accentMesh: THREE.Object3D;
  let cageMesh: THREE.Mesh | undefined;
  let minionTentacles: MinionTentacleChain[] | undefined;
  let npcRig: ArticulatedCharacterRig | undefined;
  let npcStandee: Hd2dStandeeRig | undefined;
  let radarMesh: THREE.Object3D | undefined;
  let flameMesh: THREE.Mesh | undefined;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    metalness: 0.65,
    roughness: 0.25,
  });

  // Base selection ring under interactive nodes
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.35, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.06;
  grp.add(ringMesh);

  let labelY = 3.2;
  let labelColor = "#1e3a5f";

  if (nodeId === "seniorBoard") {
    // Timber Research Notice Pavilion + Waving Senior Researcher NPC
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.2), woodMat);
    postL.position.set(-1.1, 1.15, -0.3);
    const postR = postL.clone();
    postR.position.x = 1.1;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.3, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    board.position.set(0, 1.45, -0.3);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.7, 4), slateMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 2.55, -0.3);
    const paper1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    paper1.position.set(-0.45, 1.45, -0.22);
    const paper2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.8),
      new THREE.MeshBasicMaterial({ color: 0xfecaca })
    );
    paper2.position.set(0.45, 1.45, -0.22);
    grp.add(postL, postR, board, roof, paper1, paper2);

    if (shaderMaterials?.seniorTex) {
      npcStandee = buildHd2dStandee({
        texture: shaderMaterials.seniorTex,
        width: 1.55,
        height: 2.35,
        role: "senior",
      });
      npcStandee.group.position.set(1.55, 0, 0.55);
      grp.add(npcStandee.group);
    } else {
      npcRig = buildArticulatedCharacter({
        coatColor: 0x1e3a5f,
        accentColor: 0xfbbf24,
        hairColor: 0x292524,
        role: "senior",
      });
      npcRig.group.position.set(1.5, 0, 0.45);
      npcRig.group.rotation.y = -0.45;
      grp.add(npcRig.group);
    }
    accentMesh = roof;
    labelY = 3.45;
  } else if (nodeId === "entryAltar") {
    // Granite Ceremonial Gate Altar + Bronze Incense Burner + Floating Scroll Ring
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.4), graniteMat);
    step1.position.y = 0.225;
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), slateMat);
    step2.position.y = 0.72;
    const incense = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.48, 12), goldMat);
    incense.position.y = 1.24;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.06, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.45,
      })
    );
    ring.position.y = 2.05;
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
    coreGem.position.y = 2.05;
    grp.add(step1, step2, incense, ring, coreGem);
    spinnerMeshes.push(ring, coreGem);
    accentMesh = coreGem;
    labelY = 3.2;
  } else if (nodeId === "gateQuiz1" || nodeId === "gateQuiz2") {
    // Traditional Korean Stone Lantern Stele (석등 관문)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), graniteMat);
    plinth.position.y = 0.225;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.25, 8), graniteMat);
    shaft.position.y = 1.05;
    const chamberFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x57534e, wireframe: true })
    );
    chamberFrame.position.y = 1.98;
    flameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 10),
      shaderMaterials?.flameMat ??
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf97316,
          emissiveIntensity: 1.55,
        })
    );
    flameMesh.position.y = 1.98;
    const pagodaRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 6), slateMat);
    pagodaRoof.position.y = 2.6;
    grp.add(plinth, shaft, chamberFrame, flameMesh, pagodaRoof);
    spinnerMeshes.push(flameMesh);
    accentMesh = flameMesh;
    labelY = 3.35;
  } else if (nodeId === "itemPedestal") {
    // Museum Relic Glass Display Case + Golden Artifact
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), darkWoodMat);
    cabinet.position.y = 0.55;
    const glassBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.25, 1.35),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        metalness: 0.2,
      })
    );
    glassBox.position.y = 1.72;
    const relic = new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.1, 36, 8), goldMat);
    relic.position.y = 1.72;
    grp.add(cabinet, glassBox, relic);
    spinnerMeshes.push(relic);
    accentMesh = relic;
    labelY = 3.1;
    labelColor = "#b45309";
  } else if (nodeId === "entityQuiz1" || nodeId === "entityQuiz2") {
    // Eerie Multi-Limb Mini Anomaly Minion (기괴한 아종 개체)
    const minionCore = new THREE.Group();
    minionCore.position.y = 1.65;

    let coreBody: THREE.Object3D;
    if (shaderMaterials?.minionTex) {
      npcStandee = buildHd2dStandee({
        texture: shaderMaterials.minionTex,
        width: 2.2,
        height: 2.55,
        role: "minion",
      });
      npcStandee.group.position.set(0, 0.08, 0.1);
      grp.add(npcStandee.group);
      coreBody = npcStandee.cardMesh;
    } else {
      const dodeca = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: 0x1c1917,
          emissive: 0xdc2626,
          emissiveIntensity: 1.4,
          roughness: 0.3,
        })
      );
      minionCore.add(dodeca);

      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xef4444,
        emissiveIntensity: 1.9,
      });
      [-0.22, 0.22].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
        eye.position.set(ex, 0.16, 0.48);
        minionCore.add(eye);
      });
      coreBody = dodeca;
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.045, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf87171,
        emissive: 0xdc2626,
        emissiveIntensity: 1.45,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.45;
    minionCore.add(ring);
    spinnerMeshes.push(ring);

    // 4 writhing miniature ink tentacles
    const tMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.65,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.6,
    });
    minionTentacles = [];
    for (let t = 0; t < 4; t++) {
      const baseAngle = (Math.PI * 2 * t) / 4 + Math.PI / 4;
      const pivot = new THREE.Group();
      pivot.rotation.y = baseAngle;
      const segments: THREE.Group[] = [];
      let parentObj: THREE.Object3D = pivot;
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Group();
        sp.position.set(s === 0 ? 0.42 : 0.35, 0, 0);
        const segMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08 - s * 0.015, 0.1 - s * 0.015, 0.36, 7),
          tMat
        );
        segMesh.rotation.z = Math.PI / 2;
        segMesh.position.x = 0.18;
        sp.add(segMesh);
        if (s === 2) {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), tipMat);
          tip.position.x = 0.36;
          sp.add(tip);
        }
        parentObj.add(sp);
        segments.push(sp);
        parentObj = sp;
      }
      minionCore.add(pivot);
      minionTentacles.push({ pivot, segments, baseAngle });
    }

    grp.add(minionCore);
    accentMesh = coreBody;
    labelY = 3.2;
    labelColor = "#9b2c2c";
  } else if (nodeId === "drillConsole") {
    // Researcher Brass & Slate Holographic Containment Console
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 1.15), slateMat);
    desk.position.y = 0.525;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.8),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.35,
        side: THREE.DoubleSide,
      })
    );
    screen.position.set(0, 1.48, -0.2);
    screen.rotation.x = -0.25;

    const dishGroup = new THREE.Group();
    dishGroup.position.set(0.65, 1.55, 0.25);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 12, 1, true), goldMat);
    dish.rotation.x = -Math.PI * 0.35;
    dishGroup.add(dish);
    radarMesh = dishGroup;

    grp.add(desk, screen, dishGroup);
    spinnerMeshes.push(dishGroup);
    accentMesh = screen;
    labelY = 2.85;
  } else if (
    nodeId === "clue1" ||
    nodeId === "clue2" ||
    nodeId === "clue3" ||
    nodeId === "clue4"
  ) {
    // Field Textbook Clue Lectern (사료 돋보기 전시대)
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.8), darkWoodMat);
    stand.position.y = 0.55;
    const slope = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.95), woodMat);
    slope.position.y = 1.15;
    slope.rotation.x = 0.28;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.08, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.35,
      })
    );
    book.position.set(0, 1.24, 0.04);
    book.rotation.x = 0.28;

    const magRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.065, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0x14b8a6,
        emissive: 0x0d9488,
        emissiveIntensity: 1.45,
      })
    );
    magRing.position.y = 1.98;
    grp.add(stand, slope, book, magRing);
    spinnerMeshes.push(magRing);
    accentMesh = magRing;
    labelY = 2.95;
    labelColor = "#0f766e";
  } else if (nodeId === "rescue1" || nodeId === "rescue2") {
    // Articulated Waving Trapped NPC inside Hexagonal Energy Prism
    if (shaderMaterials?.trappedTex) {
      npcStandee = buildHd2dStandee({
        texture: shaderMaterials.trappedTex,
        width: 1.45,
        height: 2.2,
        role: "trapped",
      });
      grp.add(npcStandee.group);
    } else {
      npcRig = buildArticulatedCharacter({
        coatColor: 0x475569,
        accentColor: 0xfef08a,
        hairColor: 0x1c1917,
        role: "trapped",
      });
      grp.add(npcRig.group);
    }
    cageMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 2.8, 6, 1, true),
      shaderMaterials?.cageMat ??
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.42,
          wireframe: true,
        })
    );
    cageMesh.position.y = 1.4;
    grp.add(cageMesh);
    accentMesh = cageMesh;
    labelY = 3.4;
    labelColor = "#0369a1";
  } else {
    // Grand Korean Stone Portal Gate (portalA / portalB)
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.55), graniteMat);
    pillarL.position.set(0, 1.6, -1.65);
    const pillarR = pillarL.clone();
    pillarR.position.z = 1.65;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.6, 4.2), slateMat);
    lintel.position.y = 3.3;

    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.16, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0x3b82f6,
        emissiveIntensity: 1.35,
      })
    );
    torus.position.y = 1.7;
    torus.rotation.y = Math.PI / 2;

    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(1.22, 32),
      shaderMaterials?.portalMat ??
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.44,
          side: THREE.DoubleSide,
        })
    );
    inner.position.y = 1.7;
    inner.rotation.y = Math.PI / 2;

    grp.add(pillarL, pillarR, lintel, torus, inner);
    spinnerMeshes.push(torus);
    accentMesh = torus;
    labelY = 4.1;
    labelColor = "#1f513f";
  }

  const labelSprite = createFloatingLabelSprite(label, labelColor);
  labelSprite.position.y = labelY;
  grp.add(labelSprite);

  // Invisible click hitbox
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 3.6, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  hitMesh.position.y = 1.8;
  hitMesh.userData = { nodeId };
  grp.add(hitMesh);

  return {
    group: grp,
    accentMesh,
    cageMesh,
    spinnerMeshes,
    minionTentacles,
    npcRig,
    npcStandee,
    radarMesh,
    flameMesh,
    labelSprite,
    hitMesh,
    ringMesh,
  };
}

export function buildSiteEnvProp(
  spec: EnvPropSpec,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  pillarMat: THREE.Material,
  shaderMaterials?: {
    flameMat?: THREE.ShaderMaterial;
    waterMat?: THREE.ShaderMaterial;
  }
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(spec.x, 0, spec.z);
  if (spec.rotY) grp.rotation.y = spec.rotY;
  const s = spec.scale ?? 1;
  grp.scale.setScalar(s);

  if (spec.kind === "tramcar") {
    // Detailed 3D Vintage Seoul Tram 381 (green & cream)
    const lowerMat = new THREE.MeshStandardMaterial({ color: 0x1f513f, roughness: 0.45 });
    const upperMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.2,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.75,
      roughness: 0.35,
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 2.2), lowerMat);
    hull.position.y = 0.82;
    hull.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.15, 2.12), upperMat);
    cabin.position.y = 1.95;
    cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.28, 2.25), darkMetal);
    roof.position.y = 2.64;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(6.68, 0.68, 2.16), glassMat);
    windows.position.y = 1.95;
    const panto = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.38, 0.8, 4),
      darkMetal
    );
    panto.position.y = 3.15;
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.6,
      })
    );
    headlight.position.set(3.42, 0.9, 0);
    grp.add(hull, cabin, roof, windows, panto, headlight);
  } else if (spec.kind === "pavilion") {
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 4.4), wallMat);
    base.position.y = 0.3;
    const redMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });
    [-2.2, 2.2].forEach((px) => {
      [-1.7, 1.7].forEach((pz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.6, 10), redMat);
        col.position.set(px, 1.9, pz);
        col.castShadow = true;
        grp.add(col);
      });
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.5, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.85;
    roof.castShadow = true;
    grp.add(base, roof);
  } else if (spec.kind === "watchtower") {
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 4.2), wallMat);
    towerBase.position.y = 1.9;
    towerBase.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.35, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.45;
    grp.add(towerBase, roof);
  } else if (spec.kind === "brickBuilding") {
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78 });
    const facade = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 2.8), brickMat);
    facade.position.y = 2.1;
    facade.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.5, 3.1), roofMat);
    roof.position.y = 4.4;
    grp.add(facade, roof);
  } else if (spec.kind === "marketStall") {
    const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.6), wood);
    counter.position.y = 0.45;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 2.4), roofMat);
    awning.position.y = 2.45;
    awning.rotation.x = 0.14;
    [-1.5, 1.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), wood);
      p.position.set(px, 1.2, -0.7);
      grp.add(p);
    });
    grp.add(counter, awning);
  } else if (spec.kind === "pineTree") {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x57361c, roughness: 0.9 })
    );
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    const needleMat = new THREE.MeshStandardMaterial({ color: 0x1f513f, roughness: 0.8 });
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.0, 7), needleMat);
    cone1.position.y = 2.6;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 7), needleMat);
    cone2.position.y = 3.7;
    grp.add(trunk, cone1, cone2);
  } else if (spec.kind === "geojunggi") {
    const timber = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.4, 0.26), timber);
    frameL.position.set(-1.1, 2.2, 0);
    const frameR = frameL.clone();
    frameR.position.x = 1.1;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 0.5), timber);
    beam.position.y = 4.35;
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 12), pillarMat);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.y = 3.9;
    grp.add(frameL, frameR, beam, pulley);
  } else if (spec.kind === "monumentStele") {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 1.2), pillarMat);
    ped.position.y = 0.3;
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.5, 0.36), wallMat);
    tablet.position.y = 1.85;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.7), roofMat);
    cap.position.y = 3.25;
    grp.add(ped, tablet, cap);
  } else if (spec.kind === "brazier") {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), pillarMat);
    ped.position.y = 1.2;
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.95, 10),
      shaderMaterials?.flameMat ??
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xef4444,
          emissiveIntensity: 1.75,
        })
    );
    fire.position.y = 2.85;
    grp.add(ped, fire);
  } else if (spec.kind === "pond") {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 4.2), pillarMat);
    rim.position.y = 0.175;
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 3.4),
      shaderMaterials?.waterMat ??
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          roughness: 0.15,
          metalness: 0.35,
        })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.37;
    grp.add(rim, water);
  } else if (spec.kind === "stoneArch") {
    const archL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), wallMat);
    archL.position.set(0, 2.2, -3.2);
    const archR = archL.clone();
    archR.position.z = 3.2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 8.0), wallMat);
    top.position.y = 4.8;
    grp.add(archL, archR, top);
  }

  return grp;
}
