import * as THREE from 'three';

export interface HumanoidController {
  group: THREE.Group;
  setMaterialMode: (mode: 'photo' | 'model', showEdges?: boolean) => void;
  updateAnimation: (
    dt: number,
    speedRatio: number,
    isRunning: boolean,
    crouchBlend?: number,
    airborne?: number,
  ) => void;
  dispose: () => void;
}

/**
 * Helper: builds a smooth anatomical segment along the Y axis using LatheGeometry.
 * Points are [radius, y] ordered bottom-to-top.
 */
function makeLatheSegment(
  points: Array<[number, number]>,
  segments = 18,
  scaleX = 1,
  scaleZ = 1,
): THREE.BufferGeometry {
  const pts = points.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a clean, well-proportioned, unclothed neutral anatomical humanoid mannequin
 * (Blender / Unreal base mesh style, ~1.74m tall).
 * The group pivot sits at bottom-center (between feet) at EXACTLY y = 0.0
 * so the figure stands flush on the ground / grid with zero floating or sinking.
 */
export function createBareHumanoid(): HumanoidController {
  const group = new THREE.Group();
  group.name = 'player_humanoid_root';

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // PBR neutral matte mannequin material (warm alabaster/neutral clay skin tone)
  const bodyPbrMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#D8CFC6',
      roughness: 0.62,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.72,
    }),
  );
  const jointPbrMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#C2B7AC',
      roughness: 0.72,
      metalness: 0.05,
      envMapIntensity: 0.65,
    }),
  );

  // Blender Solid/Clay mannequin material
  const bodyClayMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#DDE1E6',
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.55,
    }),
  );
  const jointClayMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#C5CBD3',
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.5,
    }),
  );

  const bodyMeshes: THREE.Mesh[] = [];
  const jointMeshes: THREE.Mesh[] = [];
  const edgeLines: THREE.LineSegments[] = [];
  const edgeMat = trackMat(
    new THREE.LineBasicMaterial({
      color: '#2D3748',
      transparent: true,
      opacity: 0.22,
    }),
  );

  const registerMesh = (
    geo: THREE.BufferGeometry,
    isJoint = false,
    addEdge = false,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, isJoint ? jointPbrMat : bodyPbrMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (isJoint) jointMeshes.push(mesh);
    else bodyMeshes.push(mesh);
    if (addEdge) {
      const eGeo = trackGeo(new THREE.EdgesGeometry(geo, 36));
      const eLine = new THREE.LineSegments(eGeo, edgeMat);
      eLine.visible = false;
      mesh.add(eLine);
      edgeLines.push(eLine);
    }
    return mesh;
  };

  // Soft contact shadow disc directly beneath the feet at y = 0.004
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
    grad.addColorStop(0, 'rgba(10, 14, 20, 0.42)');
    grad.addColorStop(0.55, 'rgba(10, 14, 20, 0.16)');
    grad.addColorStop(1, 'rgba(10, 14, 20, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
  }
  const shTex = new THREE.CanvasTexture(shCanvas);
  disposables.push(shTex);
  const shGeo = trackGeo(new THREE.PlaneGeometry(0.76, 0.62));
  shGeo.rotateX(-Math.PI / 2);
  const shMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const contactShadow = new THREE.Mesh(shGeo, shMat);
  contactShadow.position.y = 0.004;
  group.add(contactShadow);

  // =========================================================================
  // ANATOMICAL HIERARCHY (Total height ~ 1.74m, soles strictly at y = 0.00)
  // =========================================================================
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.90, 0);
  group.add(hipsPivot);

  // Sculpted pelvis (slightly wider across X than Z)
  const pelvisGeo = trackGeo(
    makeLatheSegment(
      [
        [0.06, -0.07],
        [0.125, -0.03],
        [0.142, 0.035],
        [0.132, 0.095],
        [0.116, 0.125],
      ],
      20,
      1.12,
      0.80,
    ),
  );
  const pelvis = registerMesh(pelvisGeo, false, true);
  hipsPivot.add(pelvis);

  // Spine / Torso pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.11, 0);
  hipsPivot.add(torsoPivot);

  // Sculpted abdomen -> waist -> ribcage -> broad athletic chest -> shoulders taper
  const torsoGeo = trackGeo(
    makeLatheSegment(
      [
        [0.114, 0.0],
        [0.110, 0.055], // waist narrow
        [0.118, 0.125], // lower ribs
        [0.138, 0.22], // lat flare
        [0.156, 0.31], // chest
        [0.152, 0.39], // upper chest
        [0.122, 0.43], // trapezius slope
        [0.058, 0.45], // neck base
      ],
      22,
      1.18,
      0.74,
    ),
  );
  const torso = registerMesh(torsoGeo, false, true);
  torsoPivot.add(torso);

  // Subtle sculpted pectoral planes for clean anatomical light-catching silhouette
  const pecGeo = trackGeo(new THREE.SphereGeometry(0.088, 14, 12));
  pecGeo.scale(1.12, 0.78, 0.62);
  for (const sx of [-1, 1]) {
    const pec = registerMesh(pecGeo);
    pec.position.set(sx * 0.076, 0.305, 0.074);
    pec.rotation.y = sx * 0.16;
    torsoPivot.add(pec);
  }

  // Subtle sculpted gluteal volume behind pelvis
  const gluteGeo = trackGeo(new THREE.SphereGeometry(0.086, 12, 10));
  gluteGeo.scale(0.95, 1.04, 0.86);
  for (const sx of [-1, 1]) {
    const glute = registerMesh(gluteGeo);
    glute.position.set(sx * 0.068, -0.025, -0.052);
    hipsPivot.add(glute);
  }

  // Sculpted shoulder clavicle bridge
  const clavGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.34, 12));
  clavGeo.rotateZ(Math.PI / 2);
  const clavicle = registerMesh(clavGeo, true);
  clavicle.position.set(0, 0.388, 0.0);
  clavicle.scale.set(1, 0.78, 0.92);
  torsoPivot.add(clavicle);

  // Neck + Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.445, 0.008);
  torsoPivot.add(headPivot);

  const neckGeo = trackGeo(
    makeLatheSegment(
      [
        [0.058, -0.02],
        [0.052, 0.03],
        [0.049, 0.085],
        [0.052, 0.115],
      ],
      16,
      1.0,
      0.95,
    ),
  );
  const neck = registerMesh(neckGeo, false);
  headPivot.add(neck);

  // Anatomically proportioned sculpted cranium + jaw (smooth neutral dummy head)
  const skullGeo = trackGeo(
    makeLatheSegment(
      [
        [0.015, 0.0], // chin tip
        [0.048, 0.024], // jaw
        [0.072, 0.068], // cheekbones
        [0.086, 0.125], // brow/temples
        [0.092, 0.175], // cranium
        [0.082, 0.22], // crown curve
        [0.052, 0.252], // top
        [0.008, 0.264],
      ],
      20,
      0.92,
      1.12,
    ),
  );
  const head = registerMesh(skullGeo, false, true);
  head.position.set(0, 0.078, 0.014);
  head.rotation.x = 0.06;
  headPivot.add(head);

  // Minimalist nose ridge + subtle ear forms so head direction reads cleanly from every angle
  const noseGeo = trackGeo(new THREE.ConeGeometry(0.017, 0.055, 5));
  const nose = registerMesh(noseGeo);
  nose.position.set(0, 0.175, 0.104);
  nose.rotation.x = Math.PI * 0.15;
  headPivot.add(nose);

  const earGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
  earGeo.scale(0.45, 1.35, 0.72);
  for (const sx of [-1, 1]) {
    const ear = registerMesh(earGeo);
    ear.position.set(sx * 0.081, 0.185, 0.006);
    headPivot.add(ear);
  }

  // Subtle recessed brow line marker on mannequin face (gives crisp reading of facing angle)
  const browGeo = trackGeo(new THREE.BoxGeometry(0.098, 0.011, 0.022));
  const brow = registerMesh(browGeo, true);
  brow.position.set(0, 0.212, 0.094);
  headPivot.add(brow);

  // =========================================================================
  // ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Sculpted Hand)
  // =========================================================================
  const buildArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.205, 0.378, 0.0);
    torsoPivot.add(shoulderPivot);

    const deltoid = registerMesh(trackGeo(new THREE.SphereGeometry(0.061, 14, 12)), true);
    deltoid.scale.set(1.0, 1.12, 0.96);
    shoulderPivot.add(deltoid);

    // Upper arm hangs downward (-Y)
    const upperArmGeo = trackGeo(
      makeLatheSegment(
        [
          [0.036, -0.285], // elbow
          [0.042, -0.20], // mid bicep
          [0.049, -0.09], // upper bicep
          [0.052, 0.0],
        ],
        14,
        0.96,
        1.04,
      ),
    );
    const upperArm = registerMesh(upperArmGeo, false);
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.29, 0);
    shoulderPivot.add(elbowPivot);

    const elbowBall = registerMesh(trackGeo(new THREE.SphereGeometry(0.035, 10, 10)), true);
    elbowPivot.add(elbowBall);

    const forearmGeo = trackGeo(
      makeLatheSegment(
        [
          [0.025, -0.245], // wrist
          [0.033, -0.14],
          [0.040, -0.045], // upper forearm
          [0.034, 0.0],
        ],
        14,
        0.92,
        1.05,
      ),
    );
    const forearm = registerMesh(forearmGeo, false);
    elbowPivot.add(forearm);

    // Sculpted palm + tapered finger block + thumb silhouette
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.26, 0);
    elbowPivot.add(handGroup);

    const palmGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.088, 0.064));
    const palm = registerMesh(palmGeo, false);
    palm.position.set(0, -0.044, 0);
    handGroup.add(palm);

    const fingersGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.072, 0.058));
    const fingers = registerMesh(fingersGeo, false);
    fingers.position.set(-side * 0.004, -0.115, 0.002);
    fingers.rotation.z = side * 0.14;
    handGroup.add(fingers);

    const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.011, 0.038, 4, 8));
    const thumb = registerMesh(thumbGeo, false);
    thumb.position.set(side * 0.004, -0.045, 0.038);
    thumb.rotation.x = 0.55;
    handGroup.add(thumb);

    return { shoulderPivot, elbowPivot };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // LEGS (Hip -> Thigh -> Knee -> Calf -> Ankle -> Flat Foot strictly at y = 0)
  // =========================================================================
  const buildLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.098, -0.02, 0.0);
    hipsPivot.add(hipPivot);

    const hipJoint = registerMesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), true);
    hipPivot.add(hipJoint);

    // Thigh (0.0 -> -0.43)
    const thighGeo = trackGeo(
      makeLatheSegment(
        [
          [0.050, -0.425], // knee top
          [0.062, -0.30], // quad lower
          [0.074, -0.14], // upper quad
          [0.079, -0.02], // hip root
          [0.066, 0.02],
        ],
        16,
        0.96,
        1.06,
      ),
    );
    const thigh = registerMesh(thighGeo, false);
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const kneeBall = registerMesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), true);
    kneePivot.add(kneeBall);

    // Shin / Calf (0.0 -> -0.40)
    const calfGeo = trackGeo(
      makeLatheSegment(
        [
          [0.033, -0.395], // ankle
          [0.042, -0.28], // lower calf
          [0.056, -0.14], // gastrocnemius bulge
          [0.052, -0.04],
          [0.047, 0.0],
        ],
        16,
        0.92,
        1.08,
      ),
    );
    const calf = registerMesh(calfGeo, false);
    kneePivot.add(calf);

    // Grounded foot (sole strictly at local y = -0.055 => world y = 0.90 - 0.02 - 0.43 - 0.395 - 0.055 = 0.000!)
    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.395, 0);
    kneePivot.add(footPivot);

    const ankleBall = registerMesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 8)), true);
    footPivot.add(ankleBall);

    const heelGeo = trackGeo(new THREE.BoxGeometry(0.076, 0.055, 0.14));
    const heel = registerMesh(heelGeo, false);
    heel.position.set(0, -0.0275, 0.022);
    footPivot.add(heel);

    const toeGeo = trackGeo(new THREE.BoxGeometry(0.082, 0.038, 0.105));
    const toe = registerMesh(toeGeo, false);
    toe.position.set(0, -0.036, 0.128);
    footPivot.add(toe);

    return { hipPivot, kneePivot, footPivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Relaxed anatomical A-pose arm baseline
  leftArm.shoulderPivot.rotation.z = -0.11;
  rightArm.shoulderPivot.rotation.z = 0.11;
  leftArm.elbowPivot.rotation.x = -0.12;
  rightArm.elbowPivot.rotation.x = -0.12;

  let walkPhase = 0;
  let idlePhase = 0;
  let blendWalk = 0;

  return {
    group,
    setMaterialMode: (mode, showEdges = false) => {
      const isClay = mode === 'model';
      const bMat = isClay ? bodyClayMat : bodyPbrMat;
      const jMat = isClay ? jointClayMat : jointPbrMat;
      for (const m of bodyMeshes) m.material = bMat;
      for (const m of jointMeshes) m.material = jMat;
      for (const el of edgeLines) el.visible = isClay && showEdges;
    },
    updateAnimation: (dt, speedRatio, isRunning, crouchBlend = 0, airborne = 0) => {
      const clampedDt = Math.min(dt, 0.05);
      idlePhase += clampedDt * 2.1;

      const crouch = THREE.MathUtils.clamp(crouchBlend, 0, 1);
      const air = THREE.MathUtils.clamp(airborne, 0, 1);
      const groundFactor = 1 - air;

      const targetBlend = Math.min(1, Math.max(0, speedRatio)) * groundFactor;
      blendWalk = THREE.MathUtils.damp(blendWalk, targetBlend, 10, clampedDt);

      const strideFreq = isRunning ? 12.2 : crouch > 0.4 ? 6.4 : 8.2;
      walkPhase += clampedDt * strideFreq * Math.max(0.2, targetBlend);

      const swing = Math.sin(walkPhase);
      const swingOpp = Math.sin(walkPhase + Math.PI);
      const crouchStrideScale = 1 - crouch * 0.35;
      const ampLeg = (isRunning ? 0.62 : 0.42) * blendWalk * crouchStrideScale;
      const ampArm = (isRunning ? 0.68 : 0.36) * blendWalk * crouchStrideScale;

      // Legs (standing stride + crouch squat bend + airborne jump tuck)
      const crouchHip = -0.56 * crouch;
      const crouchKnee = 1.08 * crouch;
      const crouchAnkle = -0.44 * crouch;
      const airHipL = -0.28 * air;
      const airHipR = -0.14 * air;
      const airKneeL = 0.52 * air;
      const airKneeR = 0.30 * air;

      leftLeg.hipPivot.rotation.x = swing * ampLeg + crouchHip + airHipL;
      rightLeg.hipPivot.rotation.x = swingOpp * ampLeg + crouchHip + airHipR;

      leftLeg.kneePivot.rotation.x =
        Math.max(0, -swing) * (isRunning ? 0.92 : 0.56) * blendWalk + crouchKnee + airKneeL;
      rightLeg.kneePivot.rotation.x =
        Math.max(0, -swingOpp) * (isRunning ? 0.92 : 0.56) * blendWalk + crouchKnee + airKneeR;

      leftLeg.footPivot.rotation.x =
        THREE.MathUtils.clamp(-swing * 0.18, -0.22, 0.25) * blendWalk + crouchAnkle + 0.22 * air;
      rightLeg.footPivot.rotation.x =
        THREE.MathUtils.clamp(-swingOpp * 0.18, -0.22, 0.25) * blendWalk + crouchAnkle + 0.18 * air;

      // Arms swing opposite to legs + balanced raise during jump
      leftArm.shoulderPivot.rotation.x =
        swingOpp * ampArm + Math.sin(idlePhase) * 0.016 * (1 - blendWalk) - 0.34 * air + 0.12 * crouch;
      rightArm.shoulderPivot.rotation.x =
        swing * ampArm - Math.sin(idlePhase) * 0.016 * (1 - blendWalk) - 0.26 * air + 0.12 * crouch;
      leftArm.shoulderPivot.rotation.z = -0.11 - 0.18 * air - 0.05 * crouch;
      rightArm.shoulderPivot.rotation.z = 0.11 + 0.18 * air + 0.05 * crouch;
      leftArm.elbowPivot.rotation.x =
        -0.14 - Math.max(0, -swingOpp) * (isRunning ? 0.72 : 0.28) * blendWalk - 0.28 * crouch - 0.25 * air;
      rightArm.elbowPivot.rotation.x =
        -0.14 - Math.max(0, -swing) * (isRunning ? 0.72 : 0.28) * blendWalk - 0.28 * crouch - 0.25 * air;

      // Natural hip height (drops smoothly during crouch so feet stay grounded)
      const bob = Math.abs(Math.sin(walkPhase)) * (isRunning ? 0.048 : 0.022) * blendWalk;
      hipsPivot.position.y = 0.90 - 0.27 * crouch + bob;
      hipsPivot.rotation.y = swing * 0.065 * blendWalk;
      hipsPivot.rotation.z = swing * 0.022 * blendWalk;

      // Forward lean when walking/sprinting/crouching + subtle idle breathing
      const breathe = Math.sin(idlePhase) * 0.012;
      torsoPivot.rotation.x = (isRunning ? 0.14 : 0.045) * blendWalk + 0.26 * crouch + 0.08 * air + breathe * 0.6;
      torsoPivot.rotation.y = -swing * 0.08 * blendWalk;
      torsoPivot.scale.set(1 + breathe * 0.45, 1 + breathe * 0.25, 1 + breathe * 0.6);

      headPivot.rotation.x = -(isRunning ? 0.09 : 0.02) * blendWalk - 0.22 * crouch - breathe * 0.4;
      headPivot.rotation.y = swing * 0.04 * blendWalk;

      // Keep contact shadow subtle & tighter when airborne
      const shadowScale = 1 - air * 0.35;
      contactShadow.scale.set(shadowScale, shadowScale, 1);
      shMat.opacity = Math.max(0.18, 1 - air * 0.72);
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
