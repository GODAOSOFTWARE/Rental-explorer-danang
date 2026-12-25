import * as THREE from 'three';
import type { AccessoryId, HairStyleId } from '@/src/entities/character/model/types';

export interface AvatarAppearance {
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  hairStyle: HairStyleId;
  accessory: AccessoryId;
}

export interface AvatarRig {
  group: THREE.Group;
  updateAppearance: (next: AvatarAppearance) => void;
  setWalkPhase: (phase: number) => void;
  dispose: () => void;
}

function buildHairMesh(
  hairStyle: HairStyleId,
  hairMat: THREE.MeshStandardMaterial,
  capAccentMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const hair = new THREE.Group();

  if (hairStyle === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.168, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), capAccentMat);
    dome.position.y = 0.025;
    dome.castShadow = true;
    hair.add(dome);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.16), capAccentMat);
    brim.position.set(0, 0.025, 0.14);
    brim.rotation.x = 0.08;
    brim.castShadow = true;
    hair.add(brim);

    const underHair = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.145, 0.07, 16), hairMat);
    underHair.position.set(0, -0.02, -0.01);
    hair.add(underHair);
    return hair;
  }

  // Base hair crown
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.164, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  crown.position.y = 0.02;
  crown.castShadow = true;
  hair.add(crown);

  if (hairStyle === 'short') {
    const topSweep = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.18), hairMat);
    topSweep.position.set(0, 0.14, 0.03);
    topSweep.rotation.x = -0.18;
    hair.add(topSweep);
  } else if (hairStyle === 'bob') {
    const sideGeo = new THREE.BoxGeometry(0.06, 0.24, 0.22);
    const leftSide = new THREE.Mesh(sideGeo, hairMat);
    leftSide.position.set(-0.145, -0.06, -0.02);
    leftSide.castShadow = true;
    const rightSide = leftSide.clone();
    rightSide.position.x = 0.145;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.24, 0.09), hairMat);
    back.position.set(0, -0.06, -0.125);
    back.castShadow = true;
    hair.add(leftSide, rightSide, back);
  } else if (hairStyle === 'long') {
    const backFlow = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.44, 0.1), hairMat);
    backFlow.position.set(0, -0.18, -0.13);
    backFlow.castShadow = true;
    const sideGeo = new THREE.BoxGeometry(0.055, 0.34, 0.16);
    const leftLock = new THREE.Mesh(sideGeo, hairMat);
    leftLock.position.set(-0.145, -0.12, -0.01);
    const rightLock = leftLock.clone();
    rightLock.position.x = 0.145;
    hair.add(backFlow, leftLock, rightLock);
  }

  return hair;
}

function buildAccessoryMesh(
  accessory: AccessoryId,
  metalMat: THREE.MeshStandardMaterial,
  toteMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const acc = new THREE.Group();

  if (accessory === 'glasses') {
    const rimGeo = new THREE.TorusGeometry(0.042, 0.008, 10, 20);
    const leftRim = new THREE.Mesh(rimGeo, metalMat);
    leftRim.position.set(-0.056, 0.008, 0.152);
    const rightRim = leftRim.clone();
    rightRim.position.x = 0.056;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.008), metalMat);
    bridge.position.set(0, 0.012, 0.154);
    acc.add(leftRim, rightRim, bridge);
  } else if (accessory === 'tote') {
    // Tote bag hanging from right arm shoulder line
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.22), toteMat);
    body.position.set(0.32, 0.72, 0.04);
    body.castShadow = true;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 16, Math.PI), toteMat);
    strap.position.set(0.28, 0.85, 0.04);
    strap.rotation.y = Math.PI / 2;
    acc.add(body, strap);
  }

  return acc;
}

/**
 * Multi-part stylized human avatar grounded cleanly at y = 0 (total height ~1.70 m).
 */
export function buildAvatar3D(initial: AvatarAppearance): AvatarRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initial.skinTone),
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initial.hairColor),
    roughness: 0.78,
    metalness: 0.04,
  });
  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initial.outfitColor),
    roughness: 0.85,
    metalness: 0.02,
    sheen: 0.35,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xffffff),
  });
  const trousersMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.08,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });
  const smileMat = new THREE.MeshStandardMaterial({ color: 0x8a4b43, roughness: 0.55 });
  const glassesMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.28, metalness: 0.85 });
  const toteMat = new THREE.MeshStandardMaterial({ color: 0xc29e74, roughness: 0.9, metalness: 0.02 });
  const capAccentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(initial.outfitColor), roughness: 0.75 });

  // Grounded legs (feet rest at y = 0)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.1, 0.78, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.1, 0.78, 0);

  const legGeo = new THREE.CapsuleGeometry(0.068, 0.56, 8, 12);
  const shoeGeo = new THREE.BoxGeometry(0.12, 0.075, 0.22);

  const leftLeg = new THREE.Mesh(legGeo, trousersMat);
  leftLeg.position.y = -0.34;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.7425, 0.045);
  leftShoe.castShadow = true;
  leftLegPivot.add(leftLeg, leftShoe);

  const rightLeg = new THREE.Mesh(legGeo, trousersMat);
  rightLeg.position.y = -0.34;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.7425, 0.045);
  rightShoe.castShadow = true;
  rightLegPivot.add(rightLeg, rightShoe);

  group.add(leftLegPivot, rightLegPivot);

  // Torso jacket + white tee collar
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.21), outfitMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  group.add(torso);

  const shirtStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.02), shoeMat);
  shirtStrip.position.set(0, 1.05, 0.104);
  group.add(shirtStrip);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.055, 0.22), trousersMat);
  belt.position.y = 0.79;
  group.add(belt);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.255, 1.25, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.255, 1.25, 0);

  const armGeo = new THREE.CapsuleGeometry(0.052, 0.34, 8, 12);
  const handGeo = new THREE.SphereGeometry(0.052, 12, 10);

  const lArm = new THREE.Mesh(armGeo, outfitMat);
  lArm.position.y = -0.19;
  lArm.castShadow = true;
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.y = -0.42;
  leftArmPivot.add(lArm, lHand);

  const rArm = new THREE.Mesh(armGeo, outfitMat);
  rArm.position.y = -0.19;
  rArm.castShadow = true;
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.y = -0.42;
  rightArmPivot.add(rArm, rHand);

  group.add(leftArmPivot, rightArmPivot);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.12, 12), skinMat);
  neck.position.y = 1.35;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.52;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.017, 10, 8);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.054, 0.01, 0.142);
  const rEye = lEye.clone();
  rEye.position.x = 0.054;
  headGroup.add(lEye, rEye);

  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.01), smileMat);
  smile.position.set(0, -0.05, 0.145);
  headGroup.add(smile);

  group.add(headGroup);

  let currentHair = buildHairMesh(initial.hairStyle, hairMat, capAccentMat);
  headGroup.add(currentHair);

  let currentAcc = buildAccessoryMesh(initial.accessory, glassesMat, toteMat);
  if (initial.accessory === 'glasses') {
    headGroup.add(currentAcc);
  } else {
    group.add(currentAcc);
  }

  let activeHairStyle: HairStyleId = initial.hairStyle;
  let activeAccessory: AccessoryId = initial.accessory;

  const disposeObject = (obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    });
  };

  const updateAppearance = (next: AvatarAppearance) => {
    skinMat.color.set(next.skinTone);
    hairMat.color.set(next.hairColor);
    outfitMat.color.set(next.outfitColor);
    capAccentMat.color.set(next.outfitColor);

    if (next.hairStyle !== activeHairStyle) {
      headGroup.remove(currentHair);
      disposeObject(currentHair);
      currentHair = buildHairMesh(next.hairStyle, hairMat, capAccentMat);
      headGroup.add(currentHair);
      activeHairStyle = next.hairStyle;
    }

    if (next.accessory !== activeAccessory) {
      currentAcc.parent?.remove(currentAcc);
      disposeObject(currentAcc);
      currentAcc = buildAccessoryMesh(next.accessory, glassesMat, toteMat);
      if (next.accessory === 'glasses') {
        headGroup.add(currentAcc);
      } else {
        group.add(currentAcc);
      }
      activeAccessory = next.accessory;
    }
  };

  const setWalkPhase = (phase: number) => {
    const s = Math.sin(phase) * 0.28;
    leftLegPivot.rotation.x = s;
    rightLegPivot.rotation.x = -s;
    leftArmPivot.rotation.x = -s * 0.7;
    rightArmPivot.rotation.x = s * 0.7;
  };

  const dispose = () => {
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    });
    skinMat.dispose();
    hairMat.dispose();
    outfitMat.dispose();
    trousersMat.dispose();
    shoeMat.dispose();
    eyeMat.dispose();
    smileMat.dispose();
    glassesMat.dispose();
    toteMat.dispose();
    capAccentMat.dispose();
  };

  return { group, updateAppearance, setWalkPhase, dispose };
}
