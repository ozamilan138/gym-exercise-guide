/* FORM 3D — Realistic Sculpted 3D Human Exercise Viewer (Three.js + OrbitControls)
 * - Continuous LatheGeometry limbs, warm natural skin tone, hair cap, nose/ears,
 *   dark athletic compression shorts, and sneakers (no robot visor / no floating balls).
 * - Flush contoured muscle overlay meshes that smoothly tint & glow on the skin surface.
 * - Shared single-context offscreen WebGL renderer so ALL exercise cards display live 3D!
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DOWN = V3(0, -1, 0);

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function easeInOut(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}
function repProfile(p, labels = ['LIFT', 'SQUEEZE', 'LOWER']) {
  if (p < 0.40) {
    const k = easeInOut(p / 0.40);
    return { k, act: 0.24 + k * 0.72, phase: labels[0] };
  }
  if (p < 0.58) {
    const pulse = Math.sin(((p - 0.40) / 0.18) * Math.PI);
    return { k: 1, act: 0.94 + pulse * 0.06, phase: labels[1] };
  }
  if (p < 0.94) {
    const k = 1 - easeInOut((p - 0.58) / 0.36);
    return { k, act: 0.18 + k * 0.76, phase: labels[2] };
  }
  return { k: 0, act: 0.18, phase: labels[2] };
}

// 3D 2-bone analytical IK solver
function solveIK3D(root, target, len1, len2, poleHint) {
  const toT = V3().subVectors(target, root);
  const rawDist = toT.length() || 0.0001;
  const maxD = len1 + len2 - 0.002;
  const minD = Math.abs(len1 - len2) + 0.002;
  const d = clamp(rawDist, minD, maxD);
  const dir = toT.clone().divideScalar(rawDist);

  const bendDir = poleHint.clone().addScaledVector(dir, -poleHint.dot(dir));
  if (bendDir.lengthSq() < 0.0001) {
    bendDir.set(0, 0, -1).addScaledVector(dir, -dir.z * -1);
  }
  bendDir.normalize();

  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const mid = root.clone()
    .addScaledVector(dir, cosA * len1)
    .addScaledVector(bendDir, sinA * len1);
  const end = root.clone().addScaledVector(dir, d);
  return { mid, end };
}

// Lathe geometry helper along Y axis from 0 down to -length
function makeLatheDown(pointsRadiusT, len, segs = 22) {
  const pts = pointsRadiusT.map(([r, t]) => new THREE.Vector2(Math.max(0.002, r), -t * len));
  return new THREE.LatheGeometry(pts, segs);
}

// Lathe geometry helper centered around Y=0..len
function makeLatheUp(pointsRadiusT, len, segs = 24) {
  const pts = pointsRadiusT.map(([r, t]) => new THREE.Vector2(Math.max(0.002, r), t * len));
  return new THREE.LatheGeometry(pts, segs);
}

function getThemeColors() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  return isLight
    ? {
        bg: 0xefede8,
        skin: 0xc89d7e,
        skinDark: 0xb08468,
        hair: 0x2a2320,
        shorts: 0x252832,
        shoe: 0x23262e,
        sole: 0xf4f3ef,
        equip: 0x73706a,
        equipDark: 0x2c2f36,
        chrome: 0xaab0ba,
        pad: 0x3b3e46,
        ring: 0xd0ccc3,
        ringAccent: 0xdc3f2e,
        floor: 0xe5e2db,
        keyColor: 0xfffaf4,
        rimColor: 0xdbe6fa,
        keyInt: 2.0,
        rimInt: 0.95,
        ambientInt: 0.92,
        primaryHex: 0xdc3f2e,
        secondaryHex: 0xd98d1a,
        cable: 0x32353c
      }
    : {
        bg: 0x0d0f15,
        skin: 0xc9a082,
        skinDark: 0xaa8166,
        hair: 0x1e1916,
        shorts: 0x1b1e28,
        shoe: 0x1f232e,
        sole: 0xd8dbe2,
        equip: 0x626a7c,
        equipDark: 0x232732,
        chrome: 0xb6becf,
        pad: 0x292d38,
        ring: 0x232836,
        ringAccent: 0xff4d3d,
        floor: 0x141720,
        keyColor: 0xfff4e8,
        rimColor: 0x9abaff,
        keyInt: 2.25,
        rimInt: 1.35,
        ambientInt: 0.72,
        primaryHex: 0xff4233,
        secondaryHex: 0xf5a623,
        cable: 0x8e98ad
      };
}

/* ===== Realistic Sculpted Human Athlete ===== */
class RealisticAthlete {
  constructor(palette) {
    this.root = new THREE.Group();
    this.muscles = {}; // id -> Array<{ mesh, mat, baseScale, baseHex }>
    this.palette = palette;

    this.skinMat = new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.62,
      metalness: 0.03
    });
    this.shortsMat = new THREE.MeshStandardMaterial({
      color: palette.shorts,
      roughness: 0.76,
      metalness: 0.05
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: palette.hair,
      roughness: 0.85,
      metalness: 0.02
    });
    this.shoeMat = new THREE.MeshStandardMaterial({
      color: palette.shoe,
      roughness: 0.65,
      metalness: 0.08
    });
    this.soleMat = new THREE.MeshStandardMaterial({
      color: palette.sole,
      roughness: 0.7,
      metalness: 0.02
    });

    this.UPPER_ARM = 0.29;
    this.FOREARM = 0.255;
    this.THIGH = 0.42;
    this.SHIN = 0.40;

    this._buildBody();
  }

  _registerMuscle(id, geo, pos, rot = [0, 0, 0], scale = [1, 1, 1], parent, onShorts = false) {
    const baseHex = onShorts ? this.palette.shorts : this.palette.skin;
    const mat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.48,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    parent.add(mesh);

    if (!this.muscles[id]) this.muscles[id] = [];
    this.muscles[id].push({
      mesh,
      mat,
      baseScale: new THREE.Vector3(scale[0], scale[1], scale[2]),
      onShorts
    });
    return mesh;
  }

  _buildBody() {
    // Pelvis / Hips wearing sculpted dark compression shorts
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 0.92, 0);
    this.root.add(this.pelvis);

    const pelvisGeo = makeLatheUp([
      [0.10, 0.0],
      [0.135, 0.22],
      [0.145, 0.55],
      [0.136, 0.85],
      [0.125, 1.0]
    ], 0.19, 24);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, this.shortsMat);
    pelvisMesh.position.y = -0.09;
    pelvisMesh.scale.set(1.12, 1, 0.78);
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    this.pelvis.add(pelvisMesh);

    // Waistband trim
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.14, 0.028, 24), this.shortsMat);
    band.position.y = 0.095;
    band.scale.set(1.1, 1, 0.78);
    this.pelvis.add(band);

    // Glutes muscle highlight shells (flush over shorts back)
    [-1, 1].forEach((s) => {
      const gluteGeo = new THREE.SphereGeometry(0.082, 18, 14);
      const gluteBase = new THREE.Mesh(gluteGeo, this.shortsMat);
      gluteBase.position.set(s * 0.068, -0.025, -0.056);
      gluteBase.scale.set(0.96, 0.94, 0.62);
      gluteBase.castShadow = true;
      this.pelvis.add(gluteBase);

      this._registerMuscle('glutes', new THREE.SphereGeometry(0.084, 18, 14), [s * 0.068, -0.025, -0.058], [0, 0, 0], [0.96, 0.94, 0.62], this.pelvis, true);
    });

    // Lower Spine / Abdomen (continuous smooth sculpted torso)
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.09, 0);
    this.pelvis.add(this.torso);

    const abdomenGeo = makeLatheUp([
      [0.126, 0.0],
      [0.120, 0.35],
      [0.128, 0.72],
      [0.142, 1.0]
    ], 0.25, 24);
    const abdomenMesh = new THREE.Mesh(abdomenGeo, this.skinMat);
    abdomenMesh.scale.set(1.08, 1, 0.72);
    abdomenMesh.castShadow = true;
    abdomenMesh.receiveShadow = true;
    this.torso.add(abdomenMesh);

    // Upper Torso / Ribcage (smooth athletic V-taper!)
    this.chest = new THREE.Group();
    this.chest.position.set(0, 0.22, 0);
    this.torso.add(this.chest);

    const ribGeo = makeLatheUp([
      [0.140, 0.0],
      [0.160, 0.38],
      [0.178, 0.76],
      [0.158, 0.95],
      [0.092, 1.0]
    ], 0.30, 26);
    const ribMesh = new THREE.Mesh(ribGeo, this.skinMat);
    ribMesh.scale.set(1.16, 1, 0.70);
    ribMesh.castShadow = true;
    ribMesh.receiveShadow = true;
    this.chest.add(ribMesh);

    // Subtle natural sculpted pectorals base (skin tone so chest looks athletic!)
    [-1, 1].forEach((s) => {
      const pecBase = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 14), this.skinMat);
      pecBase.position.set(s * 0.076, 0.165, 0.072);
      pecBase.scale.set(1.18, 0.84, 0.56);
      this.chest.add(pecBase);
    });

    // Flush anatomical highlight shells — Abs, Obliques, Lower Back
    [-1, 1].forEach((s) => {
      this._registerMuscle('abs_lower', new THREE.SphereGeometry(0.044, 14, 12), [s * 0.032, 0.045, 0.082], [0.08, 0, 0], [0.85, 1.08, 0.38], this.torso);
      this._registerMuscle('abs_middle', new THREE.SphereGeometry(0.045, 14, 12), [s * 0.033, 0.125, 0.085], [0, 0, 0], [0.86, 0.95, 0.36], this.torso);
      this._registerMuscle('abs_upper', new THREE.SphereGeometry(0.045, 14, 12), [s * 0.034, 0.20, 0.088], [-0.08, 0, 0], [0.88, 0.9, 0.36], this.torso);

      this._registerMuscle('obliques', new THREE.SphereGeometry(0.056, 16, 12), [s * 0.114, 0.12, 0.018], [0, 0, s * 0.14], [0.52, 1.9, 0.92], this.torso);

      this._registerMuscle('back_lower', new THREE.SphereGeometry(0.054, 16, 12), [s * 0.046, 0.11, -0.078], [0, 0, s * -0.06], [0.8, 1.95, 0.42], this.torso);
    });

    // Flush anatomical highlight shells — Chest (upper/mid/lower), Back (upper/mid/lats)
    [-1, 1].forEach((s) => {
      this._registerMuscle('chest_upper', new THREE.SphereGeometry(0.078, 18, 14), [s * 0.078, 0.212, 0.095], [-0.24, s * 0.18, s * -0.22], [1.18, 0.48, 0.34], this.chest);
      this._registerMuscle('chest_middle', new THREE.SphereGeometry(0.084, 18, 14), [s * 0.082, 0.162, 0.106], [0, s * 0.16, s * -0.08], [1.2, 0.56, 0.34], this.chest);
      this._registerMuscle('chest_lower', new THREE.SphereGeometry(0.076, 18, 14), [s * 0.078, 0.112, 0.10], [0.22, s * 0.14, s * 0.14], [1.16, 0.42, 0.32], this.chest);

      this._registerMuscle('back_upper', new THREE.SphereGeometry(0.074, 16, 12), [s * 0.068, 0.24, -0.062], [0.28, s * -0.2, s * -0.45], [1.26, 0.58, 0.36], this.chest);
      this._registerMuscle('back_middle', new THREE.SphereGeometry(0.072, 16, 12), [s * 0.056, 0.15, -0.098], [0, 0, s * -0.08], [0.92, 1.32, 0.28], this.chest);
      this._registerMuscle('lats', new THREE.SphereGeometry(0.076, 20, 14), [s * 0.118, 0.095, -0.078], [0.08, s * -0.22, s * 0.26], [0.92, 1.75, 0.34], this.chest);
    });

    // Realistic Sculpted Neck, Head, Hair, Ears, Jaw & Nose (zero robot visor!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.285, 0);
    this.chest.add(this.headGroup);

    const neck = new THREE.Mesh(
      makeLatheUp([[0.06, 0], [0.052, 0.45], [0.050, 0.85], [0.052, 1]], 0.11, 18),
      this.skinMat
    );
    neck.position.y = -0.01;
    neck.castShadow = true;
    this.headGroup.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.102, 24, 20), this.skinMat);
    cranium.position.set(0, 0.17, 0.005);
    cranium.scale.set(0.88, 1.09, 0.98);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    // Subtle sculpted jaw / chin
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), this.skinMat);
    jaw.position.set(0, 0.108, 0.028);
    jaw.scale.set(0.92, 0.78, 0.86);
    this.headGroup.add(jaw);

    // Natural short dark athletic hair cap covering top & back of skull
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.1045, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.hairMat
    );
    hair.position.set(0, 0.178, -0.004);
    hair.rotation.x = -0.32;
    hair.scale.set(0.90, 1.08, 1.0);
    this.headGroup.add(hair);

    // Subtle sculpted nose bridge & ears so facing direction is 100% human & obvious
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.044, 10), this.skinMat);
    nose.position.set(0, 0.142, 0.104);
    nose.rotation.x = 0.28;
    this.headGroup.add(nose);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), this.skinMat);
      ear.position.set(s * 0.088, 0.155, -0.005);
      ear.scale.set(0.45, 1.15, 0.75);
      this.headGroup.add(ear);
    });

    // Articulated Arms (LatheGeometry skin + flush muscle patches!)
    this.arms = {};
    ['L', 'R'].forEach((side) => {
      const s = side === 'L' ? 1 : -1;
      const anchor = new THREE.Object3D();
      anchor.position.set(s * 0.215, 0.22, 0);
      this.chest.add(anchor);

      // Shoulder cap (smooth deltoid contour!)
      const deltGroup = new THREE.Group();
      this.root.add(deltGroup);
      const deltBase = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), this.skinMat);
      deltBase.scale.set(0.98, 1.08, 0.94);
      deltBase.castShadow = true;
      deltGroup.add(deltBase);

      this._registerMuscle('delt_front', new THREE.SphereGeometry(0.056, 16, 12), [0, -0.004, 0.036], [0, 0, 0], [0.92, 0.98, 0.56], deltGroup);
      this._registerMuscle('delt_side', new THREE.SphereGeometry(0.058, 16, 12), [s * 0.032, 0.004, 0], [0, 0, s * -0.22], [0.58, 1.06, 0.92], deltGroup);
      this._registerMuscle('delt_rear', new THREE.SphereGeometry(0.056, 16, 12), [0, -0.004, -0.036], [0, 0, 0], [0.92, 0.98, 0.56], deltGroup);

      // Upper arm (tapered organic humerus curve)
      const upper = new THREE.Group();
      this.root.add(upper);
      const uGeo = makeLatheDown([
        [0.052, 0.0],
        [0.055, 0.35],
        [0.050, 0.7],
        [0.042, 1.0]
      ], this.UPPER_ARM, 20);
      const uMesh = new THREE.Mesh(uGeo, this.skinMat);
      uMesh.castShadow = true;
      upper.add(uMesh);

      this._registerMuscle('biceps_long', new THREE.SphereGeometry(0.036, 16, 12), [s * 0.015, -0.14, 0.033], [0, 0, 0], [0.7, 1.85, 0.54], upper);
      this._registerMuscle('biceps_short', new THREE.SphereGeometry(0.036, 16, 12), [s * -0.014, -0.14, 0.033], [0, 0, 0], [0.7, 1.78, 0.54], upper);
      this._registerMuscle('brachialis', new THREE.SphereGeometry(0.032, 14, 12), [s * 0.028, -0.21, 0.018], [0, 0, 0], [0.68, 1.32, 0.58], upper);
      this._registerMuscle('triceps_long', new THREE.SphereGeometry(0.037, 16, 12), [s * -0.014, -0.13, -0.033], [0, 0, 0], [0.72, 1.88, 0.56], upper);
      this._registerMuscle('triceps_lateral', new THREE.SphereGeometry(0.036, 16, 12), [s * 0.02, -0.14, -0.031], [0, 0, 0], [0.72, 1.72, 0.54], upper);
      this._registerMuscle('triceps_medial', new THREE.SphereGeometry(0.034, 14, 12), [0, -0.21, -0.030], [0, 0, 0], [0.88, 1.32, 0.52], upper);

      // Forearm (tapered forearm blending into rounded elbow & hand)
      const fore = new THREE.Group();
      this.root.add(fore);
      const eJoint = new THREE.Mesh(new THREE.SphereGeometry(0.041, 14, 12), this.skinMat);
      fore.add(eJoint);

      const fGeo = makeLatheDown([
        [0.042, 0.0],
        [0.045, 0.28],
        [0.036, 0.72],
        [0.029, 1.0]
      ], this.FOREARM, 18);
      const fMesh = new THREE.Mesh(fGeo, this.skinMat);
      fMesh.castShadow = true;
      fore.add(fMesh);
      this._registerMuscle('forearms', new THREE.SphereGeometry(0.041, 14, 10), [0, -0.095, 0.008], [0, 0, 0], [0.98, 1.75, 0.76], fore);

      // Sculpted closed fist hand
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), this.skinMat);
      hand.position.set(0, -this.FOREARM - 0.012, 0.004);
      hand.scale.set(0.86, 1.15, 0.85);
      hand.castShadow = true;
      fore.add(hand);

      this.arms[side] = { anchor, deltGroup, upper, fore, hand };
    });

    // Articulated Legs (continuous athletic LatheGeometry + compression short cuff + sneakers!)
    this.legs = {};
    ['L', 'R'].forEach((side) => {
      const s = side === 'L' ? 1 : -1;
      const anchor = new THREE.Object3D();
      anchor.position.set(s * 0.102, -0.035, 0);
      this.pelvis.add(anchor);

      const thigh = new THREE.Group();
      this.root.add(thigh);

      // Upper thigh covered by dark shorts cuff
      const cuffGeo = makeLatheDown([
        [0.090, 0.0],
        [0.088, 0.5],
        [0.078, 1.0]
      ], 0.22, 22);
      const cuffMesh = new THREE.Mesh(cuffGeo, this.shortsMat);
      cuffMesh.castShadow = true;
      thigh.add(cuffMesh);

      // Lower skin thigh
      const tGeo = makeLatheDown([
        [0.078, 0.45],
        [0.068, 0.78],
        [0.056, 1.0]
      ], this.THIGH, 22);
      const tMesh = new THREE.Mesh(tGeo, this.skinMat);
      tMesh.castShadow = true;
      thigh.add(tMesh);

      this._registerMuscle('quads', new THREE.SphereGeometry(0.072, 18, 14), [0, -0.22, 0.032], [0, 0, 0], [0.96, 1.88, 0.56], thigh, false);
      this._registerMuscle('hamstrings', new THREE.SphereGeometry(0.068, 18, 14), [0, -0.22, -0.032], [0, 0, 0], [0.92, 1.86, 0.54], thigh, false);

      const shin = new THREE.Group();
      this.root.add(shin);
      const kJoint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), this.skinMat);
      shin.add(kJoint);

      const sGeo = makeLatheDown([
        [0.055, 0.0],
        [0.062, 0.30],
        [0.052, 0.58],
        [0.038, 0.90],
        [0.036, 1.0]
      ], this.SHIN, 20);
      const sMesh = new THREE.Mesh(sGeo, this.skinMat);
      sMesh.castShadow = true;
      shin.add(sMesh);

      this._registerMuscle('calves', new THREE.SphereGeometry(0.052, 16, 12), [0, -0.145, -0.034], [0, 0, 0], [0.92, 1.65, 0.62], shin);

      // Sculpted sneaker with crisp white sole
      const foot = new THREE.Group();
      this.root.add(foot);
      const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.056, 0.215), this.shoeMat);
      shoeUpper.position.set(0, -0.024, 0.055);
      shoeUpper.castShadow = true;
      foot.add(shoeUpper);
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), this.shoeMat);
      toeCap.position.set(0, -0.026, 0.155);
      toeCap.scale.set(1.0, 0.62, 0.8);
      foot.add(toeCap);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.018, 0.23), this.soleMat);
      sole.position.set(0, -0.058, 0.058);
      foot.add(sole);

      this.legs[side] = { anchor, thigh, shin, foot };
    });
  }

  getAnchorWorld(anchor) {
    this.root.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    anchor.getWorldPosition(v);
    return v;
  }

  poseArm(side, targetWorld, poleHint) {
    const arm = this.arms[side];
    const start = this.getAnchorWorld(arm.anchor);
    const ik = solveIK3D(start, targetWorld, this.UPPER_ARM, this.FOREARM, poleHint);

    arm.deltGroup.position.copy(start);
    arm.deltGroup.quaternion.copy(this.chest.getWorldQuaternion(new THREE.Quaternion()));

    arm.upper.position.copy(start);
    arm.upper.quaternion.setFromUnitVectors(DOWN, V3().subVectors(ik.mid, start).normalize());

    arm.fore.position.copy(ik.mid);
    arm.fore.quaternion.setFromUnitVectors(DOWN, V3().subVectors(ik.end, ik.mid).normalize());

    return { start, elbow: ik.mid, hand: ik.end, foreQuat: arm.fore.quaternion.clone() };
  }

  poseLeg(side, targetWorld, poleHint, footRotX = 0) {
    const leg = this.legs[side];
    const start = this.getAnchorWorld(leg.anchor);
    const ik = solveIK3D(start, targetWorld, this.THIGH, this.SHIN, poleHint);

    leg.thigh.position.copy(start);
    leg.thigh.quaternion.setFromUnitVectors(DOWN, V3().subVectors(ik.mid, start).normalize());

    leg.shin.position.copy(ik.mid);
    leg.shin.quaternion.setFromUnitVectors(DOWN, V3().subVectors(ik.end, ik.mid).normalize());

    leg.foot.position.copy(ik.end);
    leg.foot.rotation.set(footRotX, 0, 0);

    return { start, knee: ik.mid, ankle: ik.end };
  }

  resetPose() {
    this.pelvis.position.set(0, 0.92, 0);
    this.pelvis.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.chest.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);
  }

  updateMuscles(primaryIds, secondaryIds, activation, palette) {
    const act = clamp(activation, 0, 1);
    Object.keys(this.muscles).forEach((id) => {
      const isPrimary = primaryIds.includes(id);
      const isSecondary = !isPrimary && secondaryIds.includes(id);
      this.muscles[id].forEach((entry) => {
        if (isPrimary) {
          entry.mat.color.setHex(palette.primaryHex);
          entry.mat.emissive.setHex(palette.primaryHex);
          entry.mat.emissiveIntensity = 0.28 + act * 1.15;
          entry.mat.opacity = 0.56 + act * 0.42;
          const pump = 1 + act * 0.09;
          entry.mesh.scale.set(
            entry.baseScale.x * pump,
            entry.baseScale.y * (1 + act * 0.03),
            entry.baseScale.z * pump
          );
        } else if (isSecondary) {
          entry.mat.color.setHex(palette.secondaryHex);
          entry.mat.emissive.setHex(palette.secondaryHex);
          entry.mat.emissiveIntensity = 0.14 + act * 0.36;
          entry.mat.opacity = 0.28 + act * 0.32;
          entry.mesh.scale.copy(entry.baseScale);
        } else {
          entry.mat.opacity = 0.0;
          entry.mat.emissiveIntensity = 0;
          entry.mesh.scale.copy(entry.baseScale);
        }
      });
    });
  }

  applyTheme(palette) {
    this.palette = palette;
    this.skinMat.color.setHex(palette.skin);
    this.shortsMat.color.setHex(palette.shorts);
    this.hairMat.color.setHex(palette.hair);
    this.shoeMat.color.setHex(palette.shoe);
    this.soleMat.color.setHex(palette.sole);
  }
}

/* ===== 3D Equipment Primitives ===== */
function makeEquipBuilders(palette) {
  const frameMat = new THREE.MeshStandardMaterial({ color: palette.equip, roughness: 0.42, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: palette.chrome, roughness: 0.22, metalness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: palette.equipDark, roughness: 0.5, metalness: 0.4 });
  const padMat = new THREE.MeshStandardMaterial({ color: palette.pad, roughness: 0.78, metalness: 0.06 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x20232b, roughness: 0.9, metalness: 0.05 });
  const cableMat = new THREE.LineBasicMaterial({ color: palette.cable });

  function box(w, h, d, x, y, z, mat = padMat, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cyl(r, h, x, y, z, mat = frameMat, rx = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Thick cylinder connecting two arbitrary 3D points (great for ropes, levers, cables, wide bars!)
  function segment(g, a, b, r = 0.02, mat = ropeMat) {
    const dir = V3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.001) return null;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
    m.castShadow = true;
    g.add(m);
    return m;
  }

  function barbell(g, y, z, width = 1.48, plateR = 0.21) {
    g.add(cyl(0.017, width, 0, y, z, chromeMat, 0, Math.PI / 2));
    [-1, 1].forEach((s) => {
      g.add(cyl(plateR, 0.048, s * (width * 0.37), y, z, darkMat, 0, Math.PI / 2));
      g.add(cyl(plateR * 0.82, 0.044, s * (width * 0.42), y, z, darkMat, 0, Math.PI / 2));
    });
  }

  // Dumbbell oriented with an explicit axis vector (defaults to vertical Y!)
  function dumbbellAlong(g, center, axisDir = V3(0, 1, 0), len = 0.26, r = 0.062) {
    const d = new THREE.Group();
    d.position.copy(center);
    d.quaternion.setFromUnitVectors(V3(0, 1, 0), axisDir.clone().normalize());
    d.add(cyl(0.016, len, 0, 0, 0, chromeMat, 0, 0));
    d.add(cyl(r, 0.056, 0, len * 0.44, 0, darkMat, 0, 0));
    d.add(cyl(r, 0.056, 0, -len * 0.44, 0, darkMat, 0, 0));
    g.add(d);
    return d;
  }

  function ropeStopper(g, pos) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), darkMat);
    s.position.copy(pos);
    g.add(s);
  }

  function cableLine(g, a, b) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    g.add(new THREE.Line(geo, cableMat));
  }

  function cableTower(g, x = 0, z = 0.92, pulleyY = 2.05) {
    g.add(box(0.14, 2.24, 0.14, x, 1.12, z, frameMat));
    g.add(box(0.56, 0.06, 0.46, x, 0.03, z - 0.1, darkMat));
    g.add(cyl(0.06, 0.04, x, pulleyY, z - 0.1, darkMat, 0, Math.PI / 2));
  }

  function benchFlat(g, y = 0.45, z = -0.15) {
    g.add(box(0.34, 0.08, 1.24, 0, y, z, padMat));
    g.add(cyl(0.03, y, 0, y / 2, z + 0.46, frameMat));
    g.add(cyl(0.03, y, 0, y / 2, z - 0.46, frameMat));
    g.add(box(0.46, 0.04, 0.08, 0, 0.02, z + 0.46, darkMat));
    g.add(box(0.46, 0.04, 0.08, 0, 0.02, z - 0.46, darkMat));
  }

  return { box, cyl, segment, barbell, dumbbellAlong, ropeStopper, cableLine, cableTower, benchFlat, frameMat, chromeMat, darkMat, padMat, ropeMat };
}

/* ===== Optimal Camera Angle Per Exercise ===== */
const CAM_PRESETS = {
  iso:   { pos: V3(2.45, 1.72, 2.85), target: V3(0, 1.02, 0) },
  front: { pos: V3(0, 1.38, 3.85), target: V3(0, 1.02, 0) },
  side:  { pos: V3(3.85, 1.32, 0.05), target: V3(0, 1.02, 0) },
  back:  { pos: V3(0, 1.48, -3.85), target: V3(0, 1.04, 0) },
  top:   { pos: V3(0.2, 3.35, -1.65), target: V3(0, 0.95, 0) }
};

function getBestCamera(id) {
  switch (id) {
    case 'pull-ups':
    case 'wide-grip-lat-pulldown':
    case 'wu-scapular-pullup':
      return 'back';
    case 'reverse-pec-deck':
      return 'top';
    case 'cable-fly-high-low':
    case 'lever-lateral-raise':
    case 'cable-woodchoppers':
    case 'wu-arm-circles':
    case 'wu-band-pull-apart':
    case 'wu-external-rotation':
      return 'front';
    case 'rope-pushdown':
    case 'rope-hammer-reverse-curl':
    case 'hammer-curls':
    case 'seated-shoulder-press':
      return 'iso';
    case 'overhead-db-ext':
    case 'straight-bar-pushdown':
    case 'seated-cable-row':
    case 'back-extensions':
    case 'plank':
    case 'decline-crunch':
    case 'flat-bench-press':
    case 'incline-bench-press':
    case 'captains-chair':
    case 'preacher-curl':
    case 'leg-extension':
    case 'lying-leg-curl':
    case 'seated-calf-raise':
    case 'seated-leg-press':
    case 'cable-face-pull':
    case 'wu-cat-cow':
    case 'wu-bird-dog':
    case 'wu-dead-bug':
    case 'wu-pushups':
    case 'wu-straight-arm-pulldown':
    case 'wu-bw-squat':
      return 'side';
    default:
      return 'iso';
  }
}

/* ===== ALL 25 EXERCISES + WARM-UPS: AUDITED REAL-WORLD 3D BIOMECHANICS ===== */
function poseScene3D(id, p, athlete, eqGroup, palette, variant = 'rope') {
  while (eqGroup.children.length) eqGroup.remove(eqGroup.children[0]);
  const eq = makeEquipBuilders(palette);
  athlete.resetPose();

  const standingFeet = (spread = 0.13) => {
    athlete.poseLeg('L', V3(spread, 0.068, 0.02), V3(0, 0.1, 1));
    athlete.poseLeg('R', V3(-spread, 0.068, 0.02), V3(0, 0.1, 1));
  };

  let res = { k: 0, act: 0.5, phase: 'MOVE' };

  switch (id) {
    /* 1. Overhead dumbbell extension — VERTICAL dumbbell held overhead behind head! */
    case 'overhead-db-ext': {
      res = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      standingFeet();
      // Forearms hinge behind head (-Z) straight up overhead!
      const foreAng = lerp(-2.48, -0.08, res.k);
      const handY = 1.72 + Math.cos(foreAng) * 0.255;
      const handZ = 0.04 + Math.sin(foreAng) * 0.255;
      athlete.poseArm('L', V3(0.068, handY, handZ), V3(0.24, 0.35, 0.9));
      athlete.poseArm('R', V3(-0.068, handY, handZ), V3(-0.24, 0.35, 0.9));
      // Dumbbell hangs cleanly behind head aligned vertically with forearms
      const dbAxis = V3(0, Math.cos(foreAng), Math.sin(foreAng));
      const dbCenter = V3(0, handY, handZ).addScaledVector(dbAxis, -0.14);
      eq.dumbbellAlong(eqGroup, dbCenter, dbAxis, 0.30, 0.068);
      break;
    }

    /* 2. Straight-bar pushdown — Horizontal bar pushed straight down from chest to thighs */
    case 'straight-bar-pushdown': {
      res = repProfile(p, ['PUSH', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.90, 2.04);
      standingFeet();
      athlete.torso.rotation.x = 0.08;
      const hY = lerp(1.26, 0.85, res.k);
      const hZ = lerp(0.36, 0.26, res.k);
      athlete.poseArm('L', V3(0.19, hY, hZ), V3(0.15, -0.2, -1));
      athlete.poseArm('R', V3(-0.19, hY, hZ), V3(-0.15, -0.2, -1));
      eqGroup.add(eq.cyl(0.018, 0.56, 0, hY, hZ, eq.chromeMat, 0, Math.PI / 2));
      eq.cableLine(eqGroup, V3(0, 2.04, 0.80), V3(0, hY, hZ));
      break;
    }

    /* 3. Rope pushdown — Thick braided black rope flaring outward beside hips! */
    case 'rope-pushdown': {
      res = repProfile(p, ['FLARE', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.90, 2.04);
      standingFeet();
      athlete.torso.rotation.x = 0.08;
      const hY = lerp(1.26, 0.86, res.k);
      const spread = lerp(0.09, 0.36, res.k);
      const hZ = lerp(0.36, 0.24, res.k);
      const hL = V3(spread, hY, hZ);
      const hR = V3(-spread, hY, hZ);
      athlete.poseArm('L', hL, V3(0.2, -0.1, -1));
      athlete.poseArm('R', hR, V3(-0.2, -0.1, -1));
      const split = V3(0, hY + 0.17, hZ + 0.04);
      eq.cableLine(eqGroup, V3(0, 2.04, 0.80), split);
      eq.segment(eqGroup, split, hL, 0.018, eq.ropeMat);
      eq.segment(eqGroup, split, hR, 0.018, eq.ropeMat);
      eq.ropeStopper(eqGroup, hL.clone().add(V3(0.02, -0.02, 0)));
      eq.ropeStopper(eqGroup, hR.clone().add(V3(-0.02, -0.02, 0)));
      break;
    }

    /* 4. Captain's chair raises — Back pressed to vertical pad, forearms on armrests, knees tuck up! */
    case 'captains-chair': {
      res = repProfile(p, ['TUCK', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.42, 0.62, 0.08, 0, 1.24, -0.22, eq.padMat));
      eqGroup.add(eq.box(0.07, 1.72, 0.07, 0.3, 0.86, -0.26, eq.frameMat));
      eqGroup.add(eq.box(0.07, 1.72, 0.07, -0.3, 0.86, -0.26, eq.frameMat));
      eqGroup.add(eq.box(0.68, 0.06, 0.62, 0, 0.03, -0.08, eq.darkMat));
      eqGroup.add(eq.box(0.11, 0.07, 0.48, 0.28, 1.12, 0.06, eq.padMat));
      eqGroup.add(eq.box(0.11, 0.07, 0.48, -0.28, 1.12, 0.06, eq.padMat));
      athlete.pelvis.position.set(0, 1.0, -0.05);
      athlete.torso.rotation.x = lerp(0, 0.14, res.k);
      athlete.poseArm('L', V3(0.28, 1.18, 0.29), V3(0.35, -0.5, -0.6));
      athlete.poseArm('R', V3(-0.28, 1.18, 0.29), V3(-0.35, -0.5, -0.6));
      const fY = lerp(0.24, 0.92, res.k);
      const fZ = lerp(0.02, 0.38, res.k);
      athlete.poseLeg('L', V3(0.11, fY, fZ), V3(0, 0.7, 1));
      athlete.poseLeg('R', V3(-0.11, fY, fZ), V3(0, 0.7, 1));
      break;
    }

    /* 5. Plank — Rigid straight line face-down on forearms and toes */
    case 'plank': {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      res = { k: wave, act: 0.68 + wave * 0.32, phase: 'BRACE' };
      eqGroup.add(eq.box(0.82, 0.026, 1.95, 0, 0.013, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.35 + wave * 0.01, -0.15);
      athlete.pelvis.rotation.x = Math.PI * 0.455;
      athlete.poseArm('L', V3(0.17, 0.06, 0.68), V3(0.12, -0.7, -0.7));
      athlete.poseArm('R', V3(-0.17, 0.06, 0.68), V3(-0.12, -0.7, -0.7));
      athlete.poseLeg('L', V3(0.12, 0.075, -0.88), V3(0, 0.5, 0.8), -Math.PI * 0.46);
      athlete.poseLeg('R', V3(-0.12, 0.075, -0.88), V3(0, 0.5, 0.8), -Math.PI * 0.46);
      break;
    }

    /* 6. Decline crunch — Aligned Y-axis bench pad matching torso angle! */
    case 'decline-crunch': {
      res = repProfile(p, ['CRUNCH', 'SQUEEZE', 'LOWER']);
      // Bench slopes UP toward +Z where knees/ankles lock!
      eqGroup.add(eq.box(0.38, 0.08, 1.24, 0, 0.56, -0.02, eq.padMat, -0.38));
      eqGroup.add(eq.cyl(0.032, 0.78, 0, 0.39, 0.52, eq.frameMat));
      eqGroup.add(eq.cyl(0.032, 0.34, 0, 0.17, -0.54, eq.frameMat));
      // Ankle roller pads locking feet
      eqGroup.add(eq.cyl(0.055, 0.46, 0, 0.88, 0.46, eq.darkMat, 0, Math.PI / 2));
      eqGroup.add(eq.cyl(0.055, 0.46, 0, 0.64, 0.72, eq.darkMat, 0, Math.PI / 2));
      // Athlete lies back along -Z slope (rx = -1.94 -> flat along bench) and crunches UP toward +Z knees (rx = -0.82)!
      athlete.pelvis.position.set(0, 0.66, 0.06);
      athlete.pelvis.rotation.x = lerp(-1.92, -0.82, res.k);
      athlete.headGroup.rotation.x = lerp(0.12, 0.35, res.k);
      athlete.poseLeg('L', V3(0.12, 0.58, 0.72), V3(0, 1, 0.25));
      athlete.poseLeg('R', V3(-0.12, 0.58, 0.72), V3(0, 1, 0.25));
      // Hands lightly beside temples (cross behind head/ears cleanly)
      const headW = athlete.getAnchorWorld(athlete.headGroup);
      athlete.poseArm('L', headW.clone().add(V3(0.12, 0.15, 0.02)), V3(1, 0.2, 0.3));
      athlete.poseArm('R', headW.clone().add(V3(-0.12, 0.15, 0.02)), V3(-1, 0.2, 0.3));
      break;
    }

    /* 7. Cable woodchoppers — High pulley left (-X) diagonally across to low right (+X) */
    case 'cable-woodchoppers': {
      res = repProfile(p, ['CHOP', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, -1.02, 0.08, 1.98);
      standingFeet(0.24);
      const twist = lerp(-0.5, 0.5, res.k);
      athlete.torso.rotation.y = twist;
      athlete.chest.rotation.y = twist * 0.55;
      const hx = lerp(-0.50, 0.50, res.k);
      const hy = lerp(1.66, 0.86, res.k);
      const hz = lerp(0.32, 0.36, res.k);
      athlete.poseArm('L', V3(hx + 0.04, hy, hz), V3(0.2, -0.2, 1));
      athlete.poseArm('R', V3(hx - 0.04, hy, hz), V3(-0.2, -0.2, 1));
      eqGroup.add(eq.cyl(0.016, 0.16, hx, hy, hz, eq.darkMat, Math.PI / 2, 0));
      eq.cableLine(eqGroup, V3(-0.92, 1.98, 0.02), V3(hx, hy, hz));
      break;
    }

    /* 8. Incline bench press — Flush backrest aligned identically to -0.62 torso! */
    case 'incline-bench-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.36, 0.82, 0.08, 0, 0.78, -0.18, eq.padMat, -0.62));
      eqGroup.add(eq.box(0.36, 0.08, 0.42, 0, 0.43, 0.22, eq.padMat));
      eqGroup.add(eq.cyl(0.032, 0.96, 0, 0.48, -0.44, eq.frameMat));
      eqGroup.add(eq.cyl(0.032, 0.43, 0, 0.215, 0.26, eq.frameMat));
      athlete.pelvis.position.set(0, 0.54, 0.14);
      athlete.pelvis.rotation.x = -0.62;
      athlete.poseLeg('L', V3(0.20, 0.068, 0.62), V3(0.2, 0.85, 0.8));
      athlete.poseLeg('R', V3(-0.20, 0.068, 0.62), V3(-0.2, 0.85, 0.8));
      const bY = lerp(1.06, 1.56, res.k);
      const bZ = lerp(0.06, 0.03, res.k);
      athlete.poseArm('L', V3(0.36, bY, bZ), V3(0.9, -0.25, -0.35));
      athlete.poseArm('R', V3(-0.36, bY, bZ), V3(-0.9, -0.25, -0.35));
      eq.barbell(eqGroup, bY, bZ, 1.48, 0.2);
      break;
    }

    /* 9. Flat bench press — Athlete lies flat squarely on pad, presses straight up */
    case 'flat-bench-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      eq.benchFlat(eqGroup, 0.44, -0.10);
      athlete.pelvis.position.set(0, 0.55, 0.16);
      athlete.pelvis.rotation.x = -Math.PI / 2;
      athlete.poseLeg('L', V3(0.22, 0.068, 0.62), V3(0.2, 0.85, 0.7));
      athlete.poseLeg('R', V3(-0.22, 0.068, 0.62), V3(-0.2, 0.85, 0.7));
      const bY = lerp(0.75, 1.24, res.k);
      const bZ = lerp(-0.18, -0.28, res.k);
      athlete.poseArm('L', V3(0.36, bY, bZ), V3(1, -0.15, 0.15));
      athlete.poseArm('R', V3(-0.36, bY, bZ), V3(-1, -0.15, 0.15));
      eq.barbell(eqGroup, bY, bZ, 1.48, 0.2);
      break;
    }

    /* 10. Cable fly (high to low) — Dual high towers, sweeping hug down to low hips */
    case 'cable-fly-high-low': {
      res = repProfile(p, ['FLY', 'SQUEEZE', 'OPEN']);
      eq.cableTower(eqGroup, 1.06, -0.15, 2.02);
      eq.cableTower(eqGroup, -1.06, -0.15, 2.02);
      standingFeet();
      athlete.torso.rotation.x = 0.18;
      const hx = lerp(0.74, 0.08, res.k);
      const hy = lerp(1.50, 0.96, res.k);
      const hz = lerp(0.24, 0.50, res.k);
      athlete.poseArm('L', V3(hx, hy, hz), V3(0.85, 0.25, -0.3));
      athlete.poseArm('R', V3(-hx, hy, hz), V3(-0.85, 0.25, -0.3));
      eq.cableLine(eqGroup, V3(0.96, 2.02, -0.15), V3(hx, hy, hz));
      eq.cableLine(eqGroup, V3(-0.96, 2.02, -0.15), V3(-hx, hy, hz));
      eq.ropeStopper(eqGroup, V3(hx, hy, hz));
      eq.ropeStopper(eqGroup, V3(-hx, hy, hz));
      break;
    }

    /* 11. Cable face pull — Thick rope pulled straight toward eyes with elbows high & wide */
    case 'cable-face-pull': {
      res = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.98, 1.56);
      athlete.poseLeg('L', V3(0.14, 0.068, 0.14), V3(0, 0.1, 1));
      athlete.poseLeg('R', V3(-0.14, 0.068, -0.18), V3(0, 0.1, 1));
      athlete.torso.rotation.x = -0.12;
      const hx = lerp(0.12, 0.25, res.k);
      const hy = lerp(1.48, 1.58, res.k);
      const hz = lerp(0.56, 0.10, res.k);
      const hL = V3(hx, hy, hz);
      const hR = V3(-hx, hy, hz);
      athlete.poseArm('L', hL, V3(1, 0.4, -0.4));
      athlete.poseArm('R', hR, V3(-1, 0.4, -0.4));
      const split = V3(0, hy - 0.02, hz + 0.18);
      eq.cableLine(eqGroup, V3(0, 1.56, 0.88), split);
      eq.segment(eqGroup, split, hL, 0.017, eq.ropeMat);
      eq.segment(eqGroup, split, hR, 0.017, eq.ropeMat);
      eq.ropeStopper(eqGroup, hL);
      eq.ropeStopper(eqGroup, hR);
      break;
    }

    /* 12. Pull-ups — Straight hang -> chest to bar driving elbows down */
    case 'pull-ups': {
      res = repProfile(p, ['PULL UP', 'HOLD', 'LOWER']);
      const barY = 2.18;
      eqGroup.add(eq.cyl(0.024, 1.62, 0, barY, 0, eq.darkMat, 0, Math.PI / 2));
      eqGroup.add(eq.cyl(0.036, barY, 0.81, barY / 2, 0, eq.frameMat));
      eqGroup.add(eq.cyl(0.036, barY, -0.81, barY / 2, 0, eq.frameMat));
      const lift = lerp(0, 0.44, res.k);
      athlete.pelvis.position.set(0, 1.05 + lift, 0);
      athlete.poseLeg('L', V3(0.10, 0.30 + lift, lerp(0, -0.22, res.k)), V3(0, 0.2, 1));
      athlete.poseLeg('R', V3(-0.10, 0.30 + lift, lerp(0, -0.22, res.k)), V3(0, 0.2, 1));
      athlete.poseArm('L', V3(0.42, barY, 0), V3(0.95, -0.25, -0.15));
      athlete.poseArm('R', V3(-0.42, barY, 0), V3(-0.95, -0.25, -0.15));
      break;
    }

    /* 13. Wide-grip lat pulldown — Real bent wide lat bar + knee thigh pad + cable */
    case 'wide-grip-lat-pulldown': {
      res = repProfile(p, ['PULL DOWN', 'SQUEEZE', 'EXTEND']);
      const seatY = 0.48;
      eqGroup.add(eq.box(0.42, 0.08, 0.44, 0, seatY, 0, eq.padMat));
      eqGroup.add(eq.cyl(0.036, seatY, 0, seatY / 2, 0, eq.frameMat));
      // Thigh hold-down roller pads
      eqGroup.add(eq.cyl(0.058, 0.46, 0, 0.72, 0.24, eq.darkMat, 0, Math.PI / 2));
      eq.cableTower(eqGroup, 0, 0.72, 2.16);
      athlete.pelvis.position.set(0, 0.58, -0.02);
      athlete.torso.rotation.x = lerp(-0.04, -0.16, res.k);
      athlete.poseLeg('L', V3(0.14, 0.068, 0.28), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.14, 0.068, 0.28), V3(0, 0.5, 1));
      const bY = lerp(1.90, 1.24, res.k);
      const bZ = lerp(0.12, 0.14, res.k);
      const hL = V3(0.48, bY - 0.04, bZ);
      const hR = V3(-0.48, bY - 0.04, bZ);
      athlete.poseArm('L', hL, V3(1, -0.22, -0.1));
      athlete.poseArm('R', hR, V3(-1, -0.22, -0.1));
      // Real bent wide lat bar!
      eq.segment(eqGroup, V3(-0.34, bY, bZ), V3(0.34, bY, bZ), 0.019, eq.chromeMat);
      eq.segment(eqGroup, V3(0.34, bY, bZ), V3(0.56, bY - 0.08, bZ), 0.019, eq.chromeMat);
      eq.segment(eqGroup, V3(-0.34, bY, bZ), V3(-0.56, bY - 0.08, bZ), 0.019, eq.chromeMat);
      eq.cableLine(eqGroup, V3(0, 2.16, 0.62), V3(0, bY, bZ));
      break;
    }

    /* 14. Seated cable row — Angled footplates + V-handle + tall controlled row */
    case 'seated-cable-row': {
      res = repProfile(p, ['ROW', 'SQUEEZE', 'EXTEND']);
      eqGroup.add(eq.box(0.42, 0.08, 0.94, 0, 0.46, 0.12, eq.padMat));
      eqGroup.add(eq.cyl(0.035, 0.46, 0, 0.23, -0.24, eq.frameMat));
      eqGroup.add(eq.cyl(0.035, 0.46, 0, 0.23, 0.44, eq.frameMat));
      // Angled metal footplates
      eqGroup.add(eq.box(0.44, 0.28, 0.04, 0, 0.54, 0.78, eq.darkMat, -0.55));
      eq.cableTower(eqGroup, 0, 1.02, 0.88);
      athlete.pelvis.position.set(0, 0.58, -0.06);
      athlete.torso.rotation.x = lerp(0.20, -0.08, res.k);
      athlete.poseLeg('L', V3(0.14, 0.52, 0.70), V3(0, 1, 0.2), -0.65);
      athlete.poseLeg('R', V3(-0.14, 0.52, 0.70), V3(0, 1, 0.2), -0.65);
      const hZ = lerp(0.58, 0.14, res.k);
      athlete.poseArm('L', V3(0.09, 0.94, hZ), V3(0.45, -0.1, -1));
      athlete.poseArm('R', V3(-0.09, 0.94, hZ), V3(-0.45, -0.1, -1));
      eqGroup.add(eq.cyl(0.015, 0.22, 0, 0.94, hZ, eq.chromeMat, 0, Math.PI / 2));
      eq.cableLine(eqGroup, V3(0, 0.88, 0.92), V3(0, 0.94, hZ));
      break;
    }

    /* 15. Back extensions — 45° Roman chair, arms crossed snugly over chest! */
    case 'back-extensions': {
      res = repProfile(p, ['EXTEND', 'HOLD', 'HINGE']);
      eqGroup.add(eq.box(0.44, 0.10, 0.30, 0, 0.84, 0.08, eq.padMat, 0.72));
      eqGroup.add(eq.cyl(0.032, 0.84, 0, 0.42, 0.08, eq.frameMat));
      eqGroup.add(eq.box(0.46, 0.06, 0.26, 0, 0.16, -0.62, eq.darkMat));
      eqGroup.add(eq.cyl(0.052, 0.46, 0, 0.29, -0.62, eq.darkMat, 0, Math.PI / 2));
      athlete.pelvis.position.set(0, 0.94, 0.06);
      athlete.pelvis.rotation.x = 0.78;
      athlete.torso.rotation.x = lerp(1.08, 0.0, res.k);
      athlete.poseLeg('L', V3(0.12, 0.24, -0.58), V3(0, 0.4, 1), 0.75);
      athlete.poseLeg('R', V3(-0.12, 0.24, -0.58), V3(0, 0.4, 1), 0.75);
      // Cross forearms cleanly in CHEST LOCAL SPACE so arms never poke outward!
      athlete.root.updateMatrixWorld(true);
      const crossL = athlete.chest.localToWorld(V3(-0.08, 0.13, 0.17));
      const crossR = athlete.chest.localToWorld(V3(0.08, 0.13, 0.17));
      const poleL = athlete.chest.localToWorld(V3(0.42, 0.0, 0.18)).sub(athlete.chest.localToWorld(V3(0, 0, 0)));
      const poleR = athlete.chest.localToWorld(V3(-0.42, 0.0, 0.18)).sub(athlete.chest.localToWorld(V3(0, 0, 0)));
      athlete.poseArm('L', crossL, poleL);
      athlete.poseArm('R', crossR, poleR);
      break;
    }

    /* 16. Hammer curls — Dumbbells rotated WITH forearms (neutral thumb-up grip!) */
    case 'hammer-curls': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      standingFeet();
      const ang = lerp(0.12, 2.38, res.k); // angle from straight down (-Y) curling forward (+Z) up!
      const hY = 1.15 - Math.cos(ang) * 0.26;
      const hZ = 0.02 + Math.sin(ang) * 0.26;
      const aL = athlete.poseArm('L', V3(0.24, hY, hZ), V3(0.15, -0.2, -1));
      const aR = athlete.poseArm('R', V3(-0.24, hY, hZ), V3(-0.15, -0.2, -1));
      // Dumbbell bar perpendicular to forearm curl plane (runs horizontally front-to-back relative to palm!)
      const gripAxis = V3(0, Math.sin(ang), Math.cos(ang));
      eq.dumbbellAlong(eqGroup, aL.hand, gripAxis, 0.24, 0.056);
      eq.dumbbellAlong(eqGroup, aR.hand, gripAxis, 0.24, 0.056);
      break;
    }

    /* 17. Preacher curl — Upper arms flat against angled pad, EZ-bar curled upward */
    case 'preacher-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.40, 0.08, 0.36, 0, 0.46, -0.20, eq.padMat));
      eqGroup.add(eq.box(0.48, 0.38, 0.08, 0, 0.96, 0.22, eq.padMat, -0.68));
      eqGroup.add(eq.cyl(0.032, 0.46, 0, 0.23, -0.20, eq.frameMat));
      eqGroup.add(eq.cyl(0.032, 0.90, 0, 0.45, 0.26, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, -0.18);
      athlete.torso.rotation.x = 0.26;
      athlete.poseLeg('L', V3(0.16, 0.068, 0.16), V3(0, 0.4, 1));
      athlete.poseLeg('R', V3(-0.16, 0.068, 0.16), V3(0, 0.4, 1));
      const hY = lerp(0.90, 1.38, res.k);
      const hZ = lerp(0.50, 0.18, res.k);
      athlete.poseArm('L', V3(0.18, hY, hZ), V3(0, -1, 0.55));
      athlete.poseArm('R', V3(-0.18, hY, hZ), V3(0, -1, 0.55));
      eq.barbell(eqGroup, hY, hZ, 0.92, 0.11);
      break;
    }

    /* 18. Rope hammer curl OR Reverse EZ-bar curl (Brachialis) */
    case 'rope-hammer-reverse-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      standingFeet();
      const ang = lerp(0.18, 2.35, res.k);
      const hY = 1.15 - Math.cos(ang) * 0.26;
      const hZ = 0.04 + Math.sin(ang) * 0.26;
      if (variant === 'reverse') {
        athlete.poseArm('L', V3(0.22, hY, hZ), V3(0.15, -0.2, -1));
        athlete.poseArm('R', V3(-0.22, hY, hZ), V3(-0.15, -0.2, -1));
        eq.barbell(eqGroup, hY, hZ, 0.96, 0.11);
      } else {
        eq.cableTower(eqGroup, 0, 0.90, 0.22);
        const hL = V3(0.14, hY, hZ);
        const hR = V3(-0.14, hY, hZ);
        athlete.poseArm('L', hL, V3(0.2, -0.2, -1));
        athlete.poseArm('R', hR, V3(-0.2, -0.2, -1));
        const split = V3(0, hY - 0.12, hZ + 0.08);
        eq.cableLine(eqGroup, V3(0, 0.22, 0.80), split);
        eq.segment(eqGroup, split, hL, 0.017, eq.ropeMat);
        eq.segment(eqGroup, split, hR, 0.017, eq.ropeMat);
        eq.ropeStopper(eqGroup, hL);
        eq.ropeStopper(eqGroup, hR);
      }
      break;
    }

    /* 19. Seated Shoulder Press Machine — Twin pivoted overhead lever arms! */
    case 'seated-shoulder-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.42, 0.08, 0.42, 0, 0.46, 0, eq.padMat));
      eqGroup.add(eq.box(0.42, 0.66, 0.08, 0, 0.82, -0.22, eq.padMat));
      eqGroup.add(eq.cyl(0.04, 1.56, 0, 0.78, -0.34, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, 0);
      athlete.poseLeg('L', V3(0.16, 0.068, 0.36), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.16, 0.068, 0.36), V3(0, 0.5, 1));
      const hY = lerp(1.42, 1.94, res.k);
      athlete.poseArm('L', V3(0.34, hY, 0.08), V3(0.95, -0.2, -0.15));
      athlete.poseArm('R', V3(-0.34, hY, 0.08), V3(-0.95, -0.2, -0.15));
      // Twin pivoted lever arms from top rear post
      eq.segment(eqGroup, V3(0.18, 1.54, -0.32), V3(0.36, hY, 0.08), 0.024, eq.frameMat);
      eq.segment(eqGroup, V3(-0.18, 1.54, -0.32), V3(-0.36, hY, 0.08), 0.024, eq.frameMat);
      eqGroup.add(eq.cyl(0.02, 0.14, 0.34, hY, 0.08, eq.darkMat, 0, Math.PI / 2));
      eqGroup.add(eq.cyl(0.02, 0.14, -0.34, hY, 0.08, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    /* 20. Standing Lever Lateral Raise Machine — Twin side arms & elbow pads */
    case 'lever-lateral-raise': {
      res = repProfile(p, ['RAISE', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.24, 1.50, 0.22, 0, 0.75, -0.28, eq.frameMat));
      standingFeet();
      const ang = lerp(0.16, 1.48, res.k);
      const hx = 0.26 + Math.sin(ang) * 0.50;
      const hy = 1.42 - Math.cos(ang) * 0.50;
      const aL = athlete.poseArm('L', V3(hx, hy, 0.04), V3(0.2, 0.2, -1));
      const aR = athlete.poseArm('R', V3(-hx, hy, 0.04), V3(-0.2, 0.2, -1));
      eq.segment(eqGroup, V3(0.16, 1.42, -0.22), aL.elbow, 0.022, eq.frameMat);
      eq.segment(eqGroup, V3(-0.16, 1.42, -0.22), aR.elbow, 0.022, eq.frameMat);
      eqGroup.add(eq.box(0.09, 0.09, 0.1, aL.elbow.x, aL.elbow.y, aL.elbow.z, eq.padMat));
      eqGroup.add(eq.box(0.09, 0.09, 0.1, aR.elbow.x, aR.elbow.y, aR.elbow.z, eq.padMat));
      break;
    }

    /* 21. Reverse Pec Deck Machine — Chest pad + overhead sweeping twin lever arms! */
    case 'reverse-pec-deck': {
      res = repProfile(p, ['SWEEP', 'SQUEEZE', 'RETURN']);
      eqGroup.add(eq.box(0.42, 0.08, 0.42, 0, 0.46, 0, eq.padMat));
      eqGroup.add(eq.box(0.32, 0.44, 0.08, 0, 1.04, 0.24, eq.padMat));
      eqGroup.add(eq.cyl(0.04, 1.72, 0, 0.86, 0.38, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, -0.02);
      athlete.poseLeg('L', V3(0.16, 0.068, 0.34), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.16, 0.068, 0.34), V3(0, 0.5, 1));
      const ang = lerp(0.18, 1.62, res.k);
      const hx = 0.20 + Math.sin(ang) * 0.48;
      const hz = 0.10 + Math.cos(ang) * 0.46;
      athlete.poseArm('L', V3(hx, 1.28, hz), V3(0.85, -0.1, -0.35));
      athlete.poseArm('R', V3(-hx, 1.28, hz), V3(-0.85, -0.1, -0.35));
      // Twin overhead swing arms + vertical handles!
      eq.segment(eqGroup, V3(0, 1.72, 0.36), V3(hx, 1.72, hz), 0.02, eq.frameMat);
      eq.segment(eqGroup, V3(0, 1.72, 0.36), V3(-hx, 1.72, hz), 0.02, eq.frameMat);
      eq.segment(eqGroup, V3(hx, 1.72, hz), V3(hx, 1.20, hz), 0.018, eq.darkMat);
      eq.segment(eqGroup, V3(-hx, 1.72, hz), V3(-hx, 1.20, hz), 0.018, eq.darkMat);
      break;
    }

    /* 22. Leg extension machine — Pivoting side cam arm + shin roller pad! */
    case 'leg-extension': {
      res = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.44, 0.08, 0.52, 0, 0.50, 0, eq.padMat));
      eqGroup.add(eq.box(0.44, 0.62, 0.08, 0, 0.84, -0.26, eq.padMat));
      eqGroup.add(eq.cyl(0.036, 0.50, 0, 0.25, 0, eq.frameMat));
      athlete.pelvis.position.set(0, 0.62, -0.02);
      athlete.poseArm('L', V3(0.26, 0.56, 0.05), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.26, 0.56, 0.05), V3(-0.3, -0.3, -0.8));
      const ang = lerp(0.08, Math.PI * 0.48, res.k);
      const fy = 0.58 - Math.cos(ang) * 0.42;
      const fz = 0.38 + Math.sin(ang) * 0.42;
      athlete.poseLeg('L', V3(0.13, fy, fz), V3(0, 1, 0.5), -ang * 0.3);
      athlete.poseLeg('R', V3(-0.13, fy, fz), V3(0, 1, 0.5), -ang * 0.3);
      // Lever arm from knee pivot to roller pad glued in front of lower shin
      const padPos = V3(0, fy + Math.sin(ang) * 0.06, fz + Math.cos(ang) * 0.06);
      eq.segment(eqGroup, V3(0.24, 0.58, 0.38), V3(0.24, padPos.y, padPos.z), 0.022, eq.frameMat);
      eqGroup.add(eq.cyl(0.054, 0.48, 0, padPos.y, padPos.z, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    /* 23. Lying leg curl machine — Roller pad behind lower calves curling toward glutes! */
    case 'lying-leg-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      eq.benchFlat(eqGroup, 0.52, 0);
      athlete.pelvis.position.set(0, 0.66, -0.04);
      athlete.pelvis.rotation.x = Math.PI / 2;
      athlete.poseArm('L', V3(0.22, 0.56, 0.62), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.22, 0.56, 0.62), V3(-0.3, -0.3, -0.8));
      const ang = lerp(0.06, 1.85, res.k);
      const fy = 0.66 + Math.sin(ang) * 0.40;
      const fz = -0.46 - Math.cos(ang) * 0.40;
      athlete.poseLeg('L', V3(0.12, fy, fz), V3(0, -1, 0));
      athlete.poseLeg('R', V3(-0.12, fy, fz), V3(0, -1, 0));
      const padY = fy + Math.cos(ang) * 0.065;
      const padZ = fz - Math.sin(ang) * 0.065;
      eq.segment(eqGroup, V3(0.24, 0.66, -0.46), V3(0.24, padY, padZ), 0.022, eq.frameMat);
      eqGroup.add(eq.cyl(0.052, 0.46, 0, padY, padZ, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    /* 24. Seated calf raise — Knee pad resting on thighs, heels drop/lift on edge block */
    case 'seated-calf-raise': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'STRETCH']);
      eqGroup.add(eq.box(0.42, 0.08, 0.40, 0, 0.48, -0.10, eq.padMat));
      eqGroup.add(eq.box(0.46, 0.14, 0.16, 0, 0.07, 0.36, eq.darkMat));
      const lift = lerp(0, 0.12, res.k);
      eqGroup.add(eq.box(0.42, 0.09, 0.18, 0, 0.68 + lift * 0.85, 0.24, eq.padMat));
      eqGroup.add(eq.cyl(0.16, 0.058, 0.30, 0.68 + lift * 0.85, 0.34, eq.darkMat, 0, Math.PI / 2));
      athlete.pelvis.position.set(0, 0.58, -0.10);
      athlete.poseArm('L', V3(0.20, 0.72 + lift * 0.8, 0.24), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.20, 0.72 + lift * 0.8, 0.24), V3(-0.3, -0.3, -0.8));
      athlete.poseLeg('L', V3(0.14, 0.17 + lift, 0.32), V3(0, 1, 0.3), lerp(0.32, -0.36, res.k));
      athlete.poseLeg('R', V3(-0.14, 0.17 + lift, 0.32), V3(0, 1, 0.3), lerp(0.32, -0.36, res.k));
      break;
    }

    /* 25. Seated leg press machine — Horizontal rails + sliding sled */
    case 'seated-leg-press': {
      res = repProfile(p, ['PRESS', 'HOLD', 'LOWER']);
      eqGroup.add(eq.box(0.44, 0.08, 0.44, 0, 0.44, -0.28, eq.padMat));
      eqGroup.add(eq.box(0.44, 0.64, 0.08, 0, 0.78, -0.52, eq.padMat, -0.2));
      eqGroup.add(eq.box(0.54, 0.05, 1.44, 0, 0.22, 0.18, eq.frameMat));
      const sledZ = lerp(0.42, 0.76, res.k);
      eqGroup.add(eq.box(0.58, 0.56, 0.06, 0, 0.68, sledZ, eq.darkMat));
      athlete.pelvis.position.set(0, 0.56, -0.28);
      athlete.torso.rotation.x = -0.20;
      athlete.poseArm('L', V3(0.24, 0.52, -0.18), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.24, 0.52, -0.18), V3(-0.3, -0.3, -0.8));
      athlete.poseLeg('L', V3(0.14, 0.64, sledZ - 0.06), V3(0, 1, 0.25), -1.35);
      athlete.poseLeg('R', V3(-0.14, 0.64, sledZ - 0.06), V3(0, 1, 0.25), -1.35);
      break;
    }

    /* ===== WARM-UPS IN 3D ===== */
    case 'wu-cardio': {
      const stride = Math.sin(p * Math.PI * 2);
      res = { k: 0.5, act: 0.5 + Math.abs(stride) * 0.25, phase: 'EASY PACE' };
      athlete.pelvis.position.set(0, 0.92 + Math.abs(stride) * 0.025, 0);
      athlete.poseLeg('L', V3(0.12, 0.07 + Math.max(0, stride) * 0.08, stride * 0.28), V3(0, 0.2, 1));
      athlete.poseLeg('R', V3(-0.12, 0.07 + Math.max(0, -stride) * 0.08, -stride * 0.28), V3(0, 0.2, 1));
      athlete.poseArm('L', V3(0.22, 1.06, -stride * 0.22), V3(0.2, -0.2, -1));
      athlete.poseArm('R', V3(-0.22, 1.06, stride * 0.22), V3(-0.2, -0.2, -1));
      break;
    }

    case 'wu-arm-circles': {
      const ang = p * Math.PI * 2;
      res = { k: 0.5, act: 0.6, phase: 'CIRCLE' };
      standingFeet();
      athlete.poseArm('L', V3(0.68, 1.44 + Math.sin(ang) * 0.16, Math.cos(ang) * 0.16), V3(0, 0, -1));
      athlete.poseArm('R', V3(-0.68, 1.44 + Math.sin(ang) * 0.16, Math.cos(ang) * 0.16), V3(0, 0, -1));
      break;
    }

    case 'wu-pushdown': {
      const f = poseScene3D('straight-bar-pushdown', p, athlete, eqGroup, palette);
      return { ...f, act: f.act * 0.65, phase: 'LIGHT' };
    }

    case 'wu-cat-cow': {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      res = { k: wave, act: 0.45 + wave * 0.35, phase: wave > 0.5 ? 'ROUND' : 'ARCH' };
      eqGroup.add(eq.box(0.8, 0.026, 1.65, 0, 0.013, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.48, -0.28);
      athlete.pelvis.rotation.x = Math.PI * 0.5 + lerp(-0.18, 0.22, wave);
      athlete.torso.rotation.x = lerp(-0.28, 0.34, wave);
      athlete.poseArm('L', V3(0.18, 0.06, 0.32), V3(0.2, 0.2, -1));
      athlete.poseArm('R', V3(-0.18, 0.06, 0.32), V3(-0.2, 0.2, -1));
      athlete.poseLeg('L', V3(0.12, 0.08, -0.68), V3(0, -1, 0.5));
      athlete.poseLeg('R', V3(-0.12, 0.08, -0.68), V3(0, -1, 0.5));
      break;
    }

    case 'wu-bird-dog': {
      res = repProfile(p, ['REACH', 'HOLD', 'RETURN']);
      eqGroup.add(eq.box(0.8, 0.026, 1.8, 0, 0.013, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.48, -0.25);
      athlete.pelvis.rotation.x = Math.PI * 0.5;
      athlete.poseArm('L', V3(0.16, lerp(0.06, 0.52, res.k), lerp(0.32, 0.88, res.k)), V3(0.2, 0.2, -1));
      athlete.poseArm('R', V3(-0.18, 0.06, 0.32), V3(-0.2, 0.2, -1));
      athlete.poseLeg('L', V3(0.12, 0.08, -0.68), V3(0, -1, 0.5));
      athlete.poseLeg('R', V3(-0.12, lerp(0.08, 0.52, res.k), lerp(-0.68, -1.06, res.k)), V3(0, -1, 0.5));
      break;
    }

    case 'wu-dead-bug': {
      res = repProfile(p, ['LOWER', 'HOLD', 'RETURN']);
      eqGroup.add(eq.box(0.8, 0.026, 1.85, 0, 0.013, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.14, 0.02);
      athlete.pelvis.rotation.x = -Math.PI / 2;
      athlete.poseArm('L', V3(0.18, lerp(0.68, 0.28, res.k), lerp(-0.48, -0.96, res.k)), V3(0.2, -0.3, 1));
      athlete.poseArm('R', V3(-0.18, 0.68, -0.48), V3(-0.2, -0.3, 1));
      athlete.poseLeg('L', V3(0.12, 0.46, 0.42), V3(0, 1, 0));
      athlete.poseLeg('R', V3(-0.12, lerp(0.46, 0.16, res.k), lerp(0.42, 0.82, res.k)), V3(0, 1, 0));
      break;
    }

    case 'wu-band-pull-apart': {
      res = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      standingFeet();
      const sp = lerp(0.22, 0.68, res.k);
      athlete.poseArm('L', V3(sp, 1.38, 0.38 - res.k * 0.18), V3(0, -0.2, -1));
      athlete.poseArm('R', V3(-sp, 1.38, 0.38 - res.k * 0.18), V3(0, -0.2, -1));
      eq.segment(eqGroup, V3(sp, 1.38, 0.38 - res.k * 0.18), V3(-sp, 1.38, 0.38 - res.k * 0.18), 0.012, new THREE.MeshBasicMaterial({ color: palette.secondaryHex }));
      break;
    }

    case 'wu-pushups': {
      res = repProfile(p, ['LOWER', 'PUSH', 'TOP']);
      eqGroup.add(eq.box(0.8, 0.026, 1.9, 0, 0.013, 0, eq.padMat));
      const drop = res.k * 0.24;
      athlete.pelvis.position.set(0, 0.38 - drop * 0.55, -0.15);
      athlete.pelvis.rotation.x = Math.PI * 0.44 + res.k * 0.1;
      athlete.poseArm('L', V3(0.28, 0.05, 0.46), V3(0.8, 0.3, -0.5));
      athlete.poseArm('R', V3(-0.28, 0.05, 0.46), V3(-0.8, 0.3, -0.5));
      athlete.poseLeg('L', V3(0.12, 0.07, -0.84), V3(0, 0.5, 0.8), -Math.PI * 0.45);
      athlete.poseLeg('R', V3(-0.12, 0.07, -0.84), V3(0, 0.5, 0.8), -Math.PI * 0.45);
      break;
    }

    case 'wu-scapular-pullup': {
      res = repProfile(p, ['DEPRESS', 'HOLD', 'RELAX']);
      const barY = 2.18;
      eqGroup.add(eq.cyl(0.024, 1.62, 0, barY, 0, eq.darkMat, 0, Math.PI / 2));
      eqGroup.add(eq.cyl(0.036, barY, 0.81, barY / 2, 0, eq.frameMat));
      eqGroup.add(eq.cyl(0.036, barY, -0.81, barY / 2, 0, eq.frameMat));
      const lift = res.k * 0.10;
      athlete.pelvis.position.set(0, 1.05 + lift, 0);
      athlete.poseLeg('L', V3(0.1, 0.28 + lift, 0), V3(0, 0.1, 1));
      athlete.poseLeg('R', V3(-0.1, 0.28 + lift, 0), V3(0, 0.1, 1));
      athlete.poseArm('L', V3(0.36, barY, 0), V3(0.6, 0, -0.2));
      athlete.poseArm('R', V3(-0.36, barY, 0), V3(-0.6, 0, -0.2));
      break;
    }

    case 'wu-straight-arm-pulldown': {
      res = repProfile(p, ['SWEEP', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.96, 2.02);
      standingFeet();
      athlete.torso.rotation.x = 0.24;
      const ang = lerp(0.15, 1.32, res.k);
      const hy = 1.44 - Math.sin(ang) * 0.48;
      const hz = 0.12 + Math.cos(ang) * 0.48;
      athlete.poseArm('L', V3(0.22, hy, hz), V3(0.1, -0.2, -1));
      athlete.poseArm('R', V3(-0.22, hy, hz), V3(-0.1, -0.2, -1));
      eqGroup.add(eq.cyl(0.018, 0.56, 0, hy, hz, eq.chromeMat, 0, Math.PI / 2));
      eq.cableLine(eqGroup, V3(0, 2.02, 0.86), V3(0, hy, hz));
      break;
    }

    case 'wu-wrist-circles': {
      const ang = p * Math.PI * 2;
      res = { k: 0.5, act: 0.55, phase: 'ROTATE' };
      standingFeet();
      athlete.poseArm('L', V3(0.26, 1.12 + Math.sin(ang) * 0.05, 0.26 + Math.cos(ang) * 0.05), V3(0.2, -0.2, -1));
      athlete.poseArm('R', V3(-0.26, 1.12 + Math.sin(ang) * 0.05, 0.26 - Math.cos(ang) * 0.05), V3(-0.2, -0.2, -1));
      break;
    }

    case 'wu-light-curls': {
      const f = poseScene3D('hammer-curls', p, athlete, eqGroup, palette);
      return { ...f, act: f.act * 0.65, phase: 'LIGHT' };
    }

    case 'wu-external-rotation': {
      res = repProfile(p, ['OPEN', 'HOLD', 'RETURN']);
      standingFeet();
      const spread = lerp(0.16, 0.50, res.k);
      athlete.poseArm('L', V3(spread, 1.12, 0.26), V3(0.1, -0.2, -1));
      athlete.poseArm('R', V3(-spread, 1.12, 0.26), V3(-0.1, -0.2, -1));
      eq.segment(eqGroup, V3(spread, 1.12, 0.26), V3(-spread, 1.12, 0.26), 0.011, new THREE.MeshBasicMaterial({ color: palette.secondaryHex }));
      break;
    }

    case 'wu-leg-swings': {
      const sw = Math.sin(p * Math.PI * 2);
      res = { k: 0.5, act: 0.5 + Math.abs(sw) * 0.25, phase: 'SWING' };
      eqGroup.add(eq.cyl(0.03, 1.65, -0.45, 0.825, 0.05, eq.frameMat));
      athlete.poseLeg('L', V3(0.12, 0.12, sw * 0.42), V3(0, 0.2, 1));
      athlete.poseLeg('R', V3(-0.12, 0.068, 0), V3(0, 0.1, 1));
      athlete.poseArm('R', V3(-0.42, 1.18, 0.05), V3(-0.5, -0.2, -0.5));
      athlete.poseArm('L', V3(0.28, 1.0, 0.06), V3(0.2, -0.2, -1));
      break;
    }

    case 'wu-bw-squat': {
      res = repProfile(p, ['DESCEND', 'HOLD', 'STAND']);
      athlete.pelvis.position.set(0, lerp(0.92, 0.56, res.k), lerp(0, -0.18, res.k));
      athlete.torso.rotation.x = lerp(0, 0.30, res.k);
      standingFeet(0.18);
      athlete.poseArm('L', V3(0.18, lerp(0.98, 1.16, res.k), lerp(0.06, 0.46, res.k)), V3(0.2, -0.3, -1));
      athlete.poseArm('R', V3(-0.18, lerp(0.98, 1.16, res.k), lerp(0.06, 0.46, res.k)), V3(-0.2, -0.3, -1));
      break;
    }

    case 'wu-ramp-sets': {
      const idx = Math.floor(p * 3) % 3;
      res = { k: 0.5, act: 0.4 + idx * 0.25, phase: idx === 2 ? 'READY' : 'BUILD UP' };
      standingFeet();
      eq.barbell(eqGroup, 0.92, 0.16, 1.4, 0.11 + idx * 0.05);
      athlete.poseArm('L', V3(0.28, 0.92, 0.16), V3(0.2, -0.2, -1));
      athlete.poseArm('R', V3(-0.28, 0.92, 0.16), V3(-0.2, -0.2, -1));
      break;
    }

    default:
      standingFeet();
      break;
  }

  return res;
}

/* ===== Reusable Interactive 3D Stage (Hero & Modal) ===== */
function buildStudioLightsAndFloor(scene, palette) {
  const ambient = new THREE.AmbientLight(0xffffff, palette.ambientInt);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(palette.keyColor, palette.keyInt);
  keyLight.position.set(2.8, 4.8, 3.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.8;
  keyLight.shadow.camera.bottom = -1.2;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimInt);
  rimLight.position.set(-2.6, 3.0, -3.2);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(palette.primaryHex, 0.35, 5);
  fillLight.position.set(0, 1.15, 0.5);
  scene.add(fillLight);

  const floorMat = new THREE.MeshStandardMaterial({ color: palette.floor, roughness: 0.88, metalness: 0.05 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.06, 64), floorMat);
  disc.position.y = -0.03;
  disc.receiveShadow = true;
  scene.add(disc);

  const ringMat = new THREE.MeshBasicMaterial({ color: palette.ring, transparent: true, opacity: 0.9 });
  const ringOuter = new THREE.Mesh(new THREE.RingGeometry(1.58, 1.61, 64), ringMat);
  ringOuter.rotation.x = -Math.PI / 2;
  ringOuter.position.y = 0.002;
  scene.add(ringOuter);

  const accentRingMat = new THREE.MeshBasicMaterial({ color: palette.ringAccent, transparent: true, opacity: 0.38 });
  const ringInner = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.935, 64), accentRingMat);
  ringInner.rotation.x = -Math.PI / 2;
  ringInner.position.y = 0.003;
  scene.add(ringInner);

  return { ambient, keyLight, rimLight, fillLight, floorMat, ringMat, accentRingMat };
}

class Stage3D {
  constructor(container, { autoSpin = false, onInteract = null } = {}) {
    this.container = container;
    this.palette = getThemeColors();
    this.camGoal = null;
    this.onInteract = onInteract;
    this.disposed = false;

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 240);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.palette.bg);
    this.scene.fog = new THREE.Fog(this.palette.bg, 5.8, 13);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    this.camera.position.copy(CAM_PRESETS.iso.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.75;
    this.controls.maxDistance = 6.8;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.copy(CAM_PRESETS.iso.target);
    this.controls.autoRotate = autoSpin;
    this.controls.autoRotateSpeed = 1.5;
    this.controls.addEventListener('start', () => {
      this.camGoal = null;
      if (this.onInteract) this.onInteract();
    });

    this.env = buildStudioLightsAndFloor(this.scene, this.palette);
    this.athlete = new RealisticAthlete(this.palette);
    this.scene.add(this.athlete.root);
    this.eqGroup = new THREE.Group();
    this.scene.add(this.eqGroup);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
  }

  resize() {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 10 || h < 10) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setCameraPreset(name, instant = false) {
    const preset = CAM_PRESETS[name];
    if (!preset) return;
    if (instant) {
      this.camera.position.copy(preset.pos);
      this.controls.target.copy(preset.target);
      this.camGoal = null;
      this.controls.update();
    } else {
      this.camGoal = { pos: preset.pos.clone(), target: preset.target.clone() };
    }
  }

  setAutoSpin(on) {
    this.controls.autoRotate = on;
  }

  applyTheme() {
    this.palette = getThemeColors();
    this.scene.background.setHex(this.palette.bg);
    this.scene.fog.color.setHex(this.palette.bg);
    this.env.ambient.intensity = this.palette.ambientInt;
    this.env.keyLight.color.setHex(this.palette.keyColor);
    this.env.keyLight.intensity = this.palette.keyInt;
    this.env.rimLight.color.setHex(this.palette.rimColor);
    this.env.rimLight.intensity = this.palette.rimInt;
    this.env.floorMat.color.setHex(this.palette.floor);
    this.env.ringMat.color.setHex(this.palette.ring);
    this.env.accentRingMat.color.setHex(this.palette.ringAccent);
    this.env.fillLight.color.setHex(this.palette.primaryHex);
    this.athlete.applyTheme(this.palette);
  }

  renderFrame(exercise, progress, variant) {
    if (this.disposed || !exercise) return null;
    const frame = poseScene3D(exercise.id, progress, this.athlete, this.eqGroup, this.palette, variant);
    this.athlete.updateMuscles(
      exercise.primaryMuscles || [],
      exercise.secondaryMuscles || [],
      frame.act,
      this.palette
    );
    this.env.fillLight.intensity = 0.2 + frame.act * 0.45;

    if (this.camGoal) {
      this.camera.position.lerp(this.camGoal.pos, 0.12);
      this.controls.target.lerp(this.camGoal.target, 0.12);
      if (this.camera.position.distanceTo(this.camGoal.pos) < 0.02) this.camGoal = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return { activation: frame.act, phase: frame.phase };
  }

  dispose() {
    this.disposed = true;
    this.ro.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

/* ===== Shared Single-Context Offscreen 3D Card Renderer ===== */
class SharedCardRenderer {
  constructor() {
    this.W = 360;
    this.H = 270;
    this.palette = getThemeColors();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.palette.bg);
    this.scene.fog = new THREE.Fog(this.palette.bg, 5.8, 13);

    this.camera = new THREE.PerspectiveCamera(36, this.W / this.H, 0.1, 30);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.W, this.H);
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.env = buildStudioLightsAndFloor(this.scene, this.palette);
    this.athlete = new RealisticAthlete(this.palette);
    this.scene.add(this.athlete.root);
    this.eqGroup = new THREE.Group();
    this.scene.add(this.eqGroup);
  }

  applyTheme() {
    this.palette = getThemeColors();
    this.scene.background.setHex(this.palette.bg);
    this.scene.fog.color.setHex(this.palette.bg);
    this.env.ambient.intensity = this.palette.ambientInt;
    this.env.keyLight.color.setHex(this.palette.keyColor);
    this.env.keyLight.intensity = this.palette.keyInt;
    this.env.rimLight.color.setHex(this.palette.rimColor);
    this.env.rimLight.intensity = this.palette.rimInt;
    this.env.floorMat.color.setHex(this.palette.floor);
    this.env.ringMat.color.setHex(this.palette.ring);
    this.env.accentRingMat.color.setHex(this.palette.ringAccent);
    this.env.fillLight.color.setHex(this.palette.primaryHex);
    this.athlete.applyTheme(this.palette);
  }

  renderToCanvas(targetCanvas, exercise, progress, variant = 'rope', camOverride = null) {
    if (!targetCanvas || !exercise) return null;
    const camName = camOverride || getBestCamera(exercise.id);
    const preset = CAM_PRESETS[camName] || CAM_PRESETS.iso;

    // Slight heroic 3/4 tilt on card views (and avoid cable tower blocking face on rope pushdown!)
    const pos = preset.pos.clone();
    if (!camOverride) {
      if (camName === 'side') pos.set(3.2, 1.52, 1.55);
      if (camName === 'back') pos.set(1.25, 1.58, -3.55);
      if (camName === 'front') pos.set(1.15, 1.48, 3.6);
      if (camName === 'top') pos.set(0.3, 3.35, -1.65);
    }
    if (exercise.id === 'seated-calf-raise' && !camOverride) {
      pos.set(3.2, 1.25, -1.35);
    }

    this.camera.position.copy(pos);
    this.camera.lookAt(preset.target);

    const frame = poseScene3D(exercise.id, progress, this.athlete, this.eqGroup, this.palette, variant);
    this.athlete.updateMuscles(
      exercise.primaryMuscles || [],
      exercise.secondaryMuscles || [],
      frame.act,
      this.palette
    );
    this.env.fillLight.intensity = 0.22 + frame.act * 0.42;
    this.renderer.render(this.scene, this.camera);

    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(this.renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
    }
    return { activation: frame.act, phase: frame.phase };
  }
}

let sharedCards = null;
function getSharedCards() {
  if (!sharedCards) {
    try {
      sharedCards = new SharedCardRenderer();
    } catch (e) {
      console.warn('Shared 3D card renderer failed:', e);
      return null;
    }
  }
  return sharedCards;
}

window.GymViewer3D = {
  ready: true,
  has3D() { return true; },
  getBestCamera,
  createStage(container, opts) {
    try {
      return new Stage3D(container, opts);
    } catch (err) {
      console.warn('WebGL 3D stage unavailable:', err);
      return null;
    }
  },
  renderCard(canvas, exercise, progress, variant, camOverride) {
    const r = getSharedCards();
    return r ? r.renderToCanvas(canvas, exercise, progress, variant, camOverride) : null;
  },
  applyCardTheme() {
    if (sharedCards) sharedCards.applyTheme();
  }
};

window.dispatchEvent(new CustomEvent('gymviewer3d:ready'));
