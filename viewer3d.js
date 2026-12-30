/* FORM 3D — Interactive 360° Three.js Exercise Viewer
 * Sculpted articulated mannequin + dynamic 3D gym equipment + live glowing muscles.
 * Supports Hero 3D Showcase and Spotlight Detail Modal with OrbitControls.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DOWN = V3(0, -1, 0);
const UP = V3(0, 1, 0);

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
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

  // Project poleHint perpendicular to dir to get stable bend plane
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

function getThemeColors() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  return isLight
    ? {
        bg: 0xefede8,
        body: 0x3b404b,
        bodyDark: 0x262930,
        bodyJoint: 0x4b515e,
        equip: 0x76736c,
        equipDark: 0x34373e,
        pad: 0xc2bdb2,
        ring: 0xd0ccc3,
        ringAccent: 0xdc3f2e,
        floor: 0xe6e3dc,
        keyColor: 0xffffff,
        rimColor: 0xdfe6f5,
        fillColor: 0xfff3e8,
        keyInt: 2.1,
        rimInt: 0.9,
        ambientInt: 0.85,
        primaryHex: 0xdc3f2e,
        secondaryHex: 0xd98d1a,
        cable: 0x55524d
      }
    : {
        bg: 0x0c0e13,
        body: 0x323746,
        bodyDark: 0x1b1e27,
        bodyJoint: 0x3e4456,
        equip: 0x585f70,
        equipDark: 0x232732,
        pad: 0x2c303b,
        ring: 0x222633,
        ringAccent: 0xff4d3d,
        floor: 0x12151d,
        keyColor: 0xfff6ee,
        rimColor: 0x8fb4ff,
        fillColor: 0xffd1b8,
        keyInt: 2.35,
        rimInt: 1.55,
        ambientInt: 0.65,
        primaryHex: 0xff4536,
        secondaryHex: 0xf5a623,
        cable: 0x9aa2b4
      };
}

class SculptedAthlete {
  constructor(palette) {
    this.root = new THREE.Group();
    this.muscles = {}; // muscleId -> Array<{ mesh, mat, baseScale }>
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: palette.body,
      roughness: 0.44,
      metalness: 0.18
    });
    this.darkMat = new THREE.MeshStandardMaterial({
      color: palette.bodyDark,
      roughness: 0.55,
      metalness: 0.22
    });
    this.jointMat = new THREE.MeshStandardMaterial({
      color: palette.bodyJoint,
      roughness: 0.5,
      metalness: 0.25
    });
    this.visorMat = new THREE.MeshStandardMaterial({
      color: palette.ringAccent,
      emissive: palette.ringAccent,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });
    this.palette = palette;

    // Constant segment lengths
    this.UPPER_ARM = 0.29;
    this.FOREARM = 0.26;
    this.THIGH = 0.42;
    this.SHIN = 0.40;

    this._buildBody();
  }

  _registerMuscle(id, geo, pos, rot = [0, 0, 0], scale = [1, 1, 1], parent) {
    const mat = new THREE.MeshStandardMaterial({
      color: this.palette.body,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.36,
      metalness: 0.15
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    parent.add(mesh);

    if (!this.muscles[id]) this.muscles[id] = [];
    this.muscles[id].push({
      mesh,
      mat,
      baseScale: new THREE.Vector3(scale[0], scale[1], scale[2])
    });
    return mesh;
  }

  _capsuleMesh(rTop, rBot, len, mat, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 18), mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }

  _sphereMesh(r, sx = 1, sy = 1, sz = 1, mat) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _buildBody() {
    // Pelvis / Hips (center at y=0.92 in standing pose)
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 0.92, 0);
    this.root.add(this.pelvis);

    const hipBlock = this._sphereMesh(0.145, 1.15, 0.72, 0.85, this.darkMat);
    this.pelvis.add(hipBlock);

    // Glutes (left/right sculpted rear muscles tucked cleanly)
    [-1, 1].forEach((s) => {
      this._registerMuscle(
        'glutes',
        new THREE.SphereGeometry(0.08, 18, 14),
        [s * 0.072, -0.025, -0.056],
        [0, 0, 0],
        [0.95, 0.92, 0.54],
        this.pelvis
      );
    });

    // Spine / Lower Torso (waists + abs + obliques + lower back)
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.08, 0);
    this.pelvis.add(this.torso);

    const abdomen = this._capsuleMesh(0.142, 0.122, 0.25, this.bodyMat);
    abdomen.position.set(0, 0.12, 0);
    abdomen.scale.set(1.06, 1, 0.76);
    this.torso.add(abdomen);

    // Ribcage / Upper Torso
    this.chest = new THREE.Group();
    this.chest.position.set(0, 0.23, 0);
    this.torso.add(this.chest);

    const ribcage = this._capsuleMesh(0.178, 0.142, 0.27, this.bodyMat);
    ribcage.position.set(0, 0.12, 0);
    ribcage.scale.set(1.12, 1, 0.74);
    this.chest.add(ribcage);

    // Abs (upper / middle / lower — front!)
    [-1, 1].forEach((s) => {
      this._registerMuscle('abs_lower', new THREE.BoxGeometry(0.056, 0.082, 0.036), [s * 0.034, 0.03, 0.095], [0.06, 0, 0], [1, 1, 1], this.torso);
      this._registerMuscle('abs_middle', new THREE.BoxGeometry(0.058, 0.078, 0.038), [s * 0.035, 0.125, 0.099], [0, 0, 0], [1, 1, 1], this.torso);
      this._registerMuscle('abs_upper', new THREE.BoxGeometry(0.06, 0.076, 0.038), [s * 0.036, 0.215, 0.102], [-0.06, 0, 0], [1, 1, 1], this.torso);

      // Obliques (left/right side waist)
      this._registerMuscle(
        'obliques',
        new THREE.SphereGeometry(0.064, 16, 12),
        [s * 0.118, 0.115, 0.025],
        [0, 0, s * 0.18],
        [0.62, 1.85, 0.92],
        this.torso
      );

      // Lower back (erector spinae)
      this._registerMuscle(
        'back_lower',
        new THREE.SphereGeometry(0.062, 16, 12),
        [s * 0.052, 0.1, -0.085],
        [0, 0, s * -0.08],
        [0.82, 1.85, 0.56],
        this.torso
      );
    });

    // Chest Pec plates (upper, middle, lower — front!)
    [-1, 1].forEach((s) => {
      this._registerMuscle(
        'chest_upper',
        new THREE.SphereGeometry(0.078, 18, 14),
        [s * 0.088, 0.205, 0.105],
        [-0.2, s * 0.18, s * -0.22],
        [1.25, 0.55, 0.48],
        this.chest
      );
      this._registerMuscle(
        'chest_middle',
        new THREE.SphereGeometry(0.082, 18, 14),
        [s * 0.088, 0.15, 0.112],
        [0, s * 0.16, s * -0.08],
        [1.3, 0.62, 0.5],
        this.chest
      );
      this._registerMuscle(
        'chest_lower',
        new THREE.SphereGeometry(0.076, 18, 14),
        [s * 0.085, 0.095, 0.105],
        [0.2, s * 0.14, s * 0.14],
        [1.22, 0.48, 0.44],
        this.chest
      );

      // Upper back / Traps (smooth slope into neck)
      this._registerMuscle(
        'back_upper',
        new THREE.SphereGeometry(0.072, 18, 14),
        [s * 0.074, 0.235, -0.058],
        [0.2, s * -0.18, s * -0.52],
        [1.22, 0.56, 0.42],
        this.chest
      );

      // Middle back / Rhomboids (flat sculpted plates flush against upper back)
      this._registerMuscle(
        'back_middle',
        new THREE.SphereGeometry(0.068, 18, 14),
        [s * 0.06, 0.145, -0.082],
        [0, 0, s * -0.08],
        [0.86, 1.24, 0.3],
        this.chest
      );

      // Smooth anatomical sculpted Lats (tapered teardrop wings tucked flush onto torso!)
      this._registerMuscle(
        'lats',
        new THREE.SphereGeometry(0.072, 20, 16),
        [s * 0.125, 0.085, -0.064],
        [0.08, s * -0.25, s * 0.28],
        [0.82, 1.92, 0.46],
        this.chest
      );
    });

    // Neck & Head (clean sculptural athletic head with subtle glowing brow strip indicating front!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.275, 0);
    this.chest.add(this.headGroup);

    const neck = this._capsuleMesh(0.052, 0.062, 0.11, this.bodyMat);
    neck.position.set(0, 0.04, 0);
    this.headGroup.add(neck);

    const cranium = this._sphereMesh(0.105, 0.9, 1.08, 0.98, this.bodyMat);
    cranium.position.set(0, 0.165, 0.008);
    this.headGroup.add(cranium);

    // Subtle facing visor bar on front forehead so orientation is effortless from 360°
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.024), this.visorMat);
    visor.position.set(0, 0.175, 0.098);
    this.headGroup.add(visor);

    // Arms (World-space IK driven)
    this.arms = {};
    ['L', 'R'].forEach((side) => {
      const s = side === 'L' ? 1 : -1;
      const anchor = new THREE.Object3D();
      anchor.position.set(s * 0.228, 0.215, 0);
      this.chest.add(anchor);

      // Shoulder cap (Front, Side, Rear delts!)
      const deltGroup = new THREE.Group();
      this.root.add(deltGroup);
      this._registerMuscle('delt_front', new THREE.SphereGeometry(0.058, 16, 12), [0, -0.008, 0.042], [0, 0, 0], [0.95, 1.02, 0.85], deltGroup);
      this._registerMuscle('delt_side', new THREE.SphereGeometry(0.06, 16, 12), [s * 0.036, 0.005, 0], [0, 0, s * -0.25], [0.82, 1.08, 0.95], deltGroup);
      this._registerMuscle('delt_rear', new THREE.SphereGeometry(0.058, 16, 12), [0, -0.006, -0.044], [0, 0, 0], [0.95, 1.0, 0.85], deltGroup);

      // Upper arm segment (points along -Y from 0 to -UPPER_ARM)
      const upper = new THREE.Group();
      this.root.add(upper);
      const uMesh = this._capsuleMesh(0.054, 0.045, this.UPPER_ARM, this.bodyMat);
      uMesh.position.set(0, -this.UPPER_ARM * 0.5, 0);
      upper.add(uMesh);

      const uJoint = this._sphereMesh(0.054, 1, 1, 1, this.jointMat);
      upper.add(uJoint);

      // Biceps & Triceps distinct sculpted heads (tucked smoothly along humerus)
      this._registerMuscle('biceps_long', new THREE.SphereGeometry(0.036, 16, 12), [s * 0.016, -0.145, 0.028], [0, 0, 0], [0.68, 1.85, 0.62], upper);
      this._registerMuscle('biceps_short', new THREE.SphereGeometry(0.036, 16, 12), [s * -0.014, -0.145, 0.028], [0, 0, 0], [0.68, 1.78, 0.62], upper);
      this._registerMuscle('brachialis', new THREE.SphereGeometry(0.032, 16, 12), [s * 0.028, -0.215, 0.016], [0, 0, 0], [0.68, 1.35, 0.68], upper);
      this._registerMuscle('triceps_long', new THREE.SphereGeometry(0.036, 16, 12), [s * -0.014, -0.13, -0.029], [0, 0, 0], [0.68, 1.85, 0.62], upper);
      this._registerMuscle('triceps_lateral', new THREE.SphereGeometry(0.035, 16, 12), [s * 0.02, -0.14, -0.027], [0, 0, 0], [0.68, 1.72, 0.62], upper);
      this._registerMuscle('triceps_medial', new THREE.SphereGeometry(0.033, 16, 12), [0, -0.21, -0.026], [0, 0, 0], [0.85, 1.32, 0.56], upper);

      // Forearm segment
      const fore = new THREE.Group();
      this.root.add(fore);
      const eJoint = this._sphereMesh(0.042, 1, 1, 1, this.jointMat);
      fore.add(eJoint);

      const fMesh = this._capsuleMesh(0.043, 0.032, this.FOREARM, this.bodyMat);
      fMesh.position.set(0, -this.FOREARM * 0.5, 0);
      fore.add(fMesh);
      this._registerMuscle('forearms', new THREE.SphereGeometry(0.04, 14, 10), [0, -0.1, 0.01], [0, 0, 0], [0.96, 1.9, 0.92], fore);

      const hand = this._sphereMesh(0.04, 0.95, 1.1, 0.82, this.darkMat);
      hand.position.set(0, -this.FOREARM, 0);
      fore.add(hand);

      this.arms[side] = { anchor, deltGroup, upper, fore, hand };
    });

    // Legs (World-space IK driven)
    this.legs = {};
    ['L', 'R'].forEach((side) => {
      const s = side === 'L' ? 1 : -1;
      const anchor = new THREE.Object3D();
      anchor.position.set(s * 0.108, -0.03, 0);
      this.pelvis.add(anchor);

      const thigh = new THREE.Group();
      this.root.add(thigh);
      const tMesh = this._capsuleMesh(0.088, 0.064, this.THIGH, this.bodyMat);
      tMesh.position.set(0, -this.THIGH * 0.5, 0);
      thigh.add(tMesh);

      this._registerMuscle('quads', new THREE.SphereGeometry(0.068, 18, 14), [0, -0.21, 0.034], [0, 0, 0], [0.92, 1.9, 0.56], thigh);
      this._registerMuscle('hamstrings', new THREE.SphereGeometry(0.065, 18, 14), [0, -0.21, -0.034], [0, 0, 0], [0.88, 1.86, 0.54], thigh);

      const shin = new THREE.Group();
      this.root.add(shin);
      const kJoint = this._sphereMesh(0.06, 1, 1, 1, this.jointMat);
      shin.add(kJoint);

      const sMesh = this._capsuleMesh(0.062, 0.044, this.SHIN, this.bodyMat);
      sMesh.position.set(0, -this.SHIN * 0.5, 0);
      shin.add(sMesh);

      this._registerMuscle('calves', new THREE.SphereGeometry(0.056, 16, 12), [0, -0.155, -0.04], [0, 0, 0], [0.95, 1.68, 0.85], shin);

      const foot = new THREE.Group();
      this.root.add(foot);
      const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.21), this.darkMat);
      shoeBody.position.set(0, -0.032, 0.055);
      shoeBody.castShadow = true;
      foot.add(shoeBody);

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
    const uDir = V3().subVectors(ik.mid, start).normalize();
    arm.upper.quaternion.setFromUnitVectors(DOWN, uDir);

    arm.fore.position.copy(ik.mid);
    const fDir = V3().subVectors(ik.end, ik.mid).normalize();
    arm.fore.quaternion.setFromUnitVectors(DOWN, fDir);

    return { start, elbow: ik.mid, hand: ik.end };
  }

  poseLeg(side, targetWorld, poleHint, footRotX = 0) {
    const leg = this.legs[side];
    const start = this.getAnchorWorld(leg.anchor);
    const ik = solveIK3D(start, targetWorld, this.THIGH, this.SHIN, poleHint);

    leg.thigh.position.copy(start);
    const tDir = V3().subVectors(ik.mid, start).normalize();
    leg.thigh.quaternion.setFromUnitVectors(DOWN, tDir);

    leg.shin.position.copy(ik.mid);
    const sDir = V3().subVectors(ik.end, ik.mid).normalize();
    leg.shin.quaternion.setFromUnitVectors(DOWN, sDir);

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
    const isWarmup = false;
    Object.keys(this.muscles).forEach((id) => {
      const isPrimary = primaryIds.includes(id);
      const isSecondary = !isPrimary && secondaryIds.includes(id);
      this.muscles[id].forEach((entry) => {
        if (isPrimary) {
          entry.mat.color.setHex(palette.primaryHex);
          entry.mat.emissive.setHex(palette.primaryHex);
          entry.mat.emissiveIntensity = 0.25 + act * 1.45;
          const pump = 1 + act * 0.14;
          entry.mesh.scale.set(
            entry.baseScale.x * pump,
            entry.baseScale.y * (1 + act * 0.05),
            entry.baseScale.z * pump
          );
        } else if (isSecondary) {
          entry.mat.color.setHex(palette.secondaryHex);
          entry.mat.emissive.setHex(palette.secondaryHex);
          entry.mat.emissiveIntensity = 0.14 + act * 0.5;
          const pump = 1 + act * 0.05;
          entry.mesh.scale.set(
            entry.baseScale.x * pump,
            entry.baseScale.y,
            entry.baseScale.z * pump
          );
        } else {
          entry.mat.color.setHex(palette.body);
          entry.mat.emissive.setHex(0x000000);
          entry.mat.emissiveIntensity = 0;
          entry.mesh.scale.copy(entry.baseScale);
        }
      });
    });
    return isWarmup;
  }

  applyTheme(palette) {
    this.palette = palette;
    this.bodyMat.color.setHex(palette.body);
    this.darkMat.color.setHex(palette.bodyDark);
    this.jointMat.color.setHex(palette.bodyJoint);
    this.visorMat.color.setHex(palette.ringAccent);
    this.visorMat.emissive.setHex(palette.ringAccent);
  }
}

/* ===== 3D Equipment Primitives ===== */
function makeEquipBuilders(palette) {
  const frameMat = new THREE.MeshStandardMaterial({ color: palette.equip, roughness: 0.42, metalness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: palette.equipDark, roughness: 0.5, metalness: 0.45 });
  const padMat = new THREE.MeshStandardMaterial({ color: palette.pad, roughness: 0.72, metalness: 0.08 });
  const cableMat = new THREE.LineBasicMaterial({ color: palette.cable });

  function box(w, h, d, x, y, z, mat = padMat, rx = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cyl(r, h, x, y, z, mat = frameMat, rx = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function barbell(g, y, z, width = 1.48, plateR = 0.21) {
    g.add(cyl(0.018, width, 0, y, z, frameMat, 0, Math.PI / 2));
    [-1, 1].forEach((s) => {
      g.add(cyl(plateR, 0.048, s * (width * 0.38), y, z, darkMat, 0, Math.PI / 2));
      g.add(cyl(plateR * 0.82, 0.044, s * (width * 0.425), y, z, darkMat, 0, Math.PI / 2));
    });
  }

  function dumbbell(g, pos, rotX = 0, rotZ = Math.PI / 2, len = 0.24, r = 0.056) {
    const d = new THREE.Group();
    d.position.copy(pos);
    d.rotation.set(rotX, 0, rotZ);
    d.add(cyl(0.016, len, 0, 0, 0, frameMat, 0, 0));
    d.add(cyl(r, 0.052, 0, len * 0.44, 0, darkMat, 0, 0));
    d.add(cyl(r, 0.052, 0, -len * 0.44, 0, darkMat, 0, 0));
    g.add(d);
    return d;
  }

  function cableLine(g, a, b) {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const l = new THREE.Line(geo, cableMat);
    g.add(l);
  }

  function cableTower(g, x = 0, z = 1.05, pulleyY = 2.05) {
    g.add(box(0.14, 2.2, 0.14, x, 1.1, z, frameMat));
    g.add(box(0.55, 0.06, 0.45, x, 0.03, z - 0.1, darkMat));
    g.add(cyl(0.06, 0.04, x, pulleyY, z - 0.1, darkMat, 0, Math.PI / 2));
  }

  function benchFlat(g, y = 0.45, z = -0.15) {
    g.add(box(0.34, 0.08, 1.18, 0, y, z, padMat));
    g.add(cyl(0.03, y, 0, y / 2, z + 0.45, frameMat));
    g.add(cyl(0.03, y, 0, y / 2, z - 0.45, frameMat));
    g.add(box(0.45, 0.04, 0.08, 0, 0.02, z + 0.45, darkMat));
    g.add(box(0.45, 0.04, 0.08, 0, 0.02, z - 0.45, darkMat));
  }

  return { box, cyl, barbell, dumbbell, cableLine, cableTower, benchFlat, frameMat, darkMat, padMat };
}

/* ===== 3D Exercise Choreographies ===== */
function poseScene3D(id, p, athlete, eqGroup, palette, variant = 'rope') {
  while (eqGroup.children.length) eqGroup.remove(eqGroup.children[0]);
  const eq = makeEquipBuilders(palette);
  athlete.resetPose();

  const standingFeet = () => {
    athlete.poseLeg('L', V3(0.13, 0.07, 0.02), V3(0, 0.1, 1));
    athlete.poseLeg('R', V3(-0.13, 0.07, 0.02), V3(0, 0.1, 1));
  };

  let res = { k: 0, act: 0.5, phase: 'MOVE' };

  switch (id) {
    case 'overhead-db-ext': {
      res = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      standingFeet();
      const handY = lerp(1.56, 2.02, res.k);
      const handZ = lerp(-0.17, 0.02, res.k);
      athlete.poseArm('L', V3(0.08, handY, handZ), V3(0.35, 0.4, 0.85));
      athlete.poseArm('R', V3(-0.08, handY, handZ), V3(-0.35, 0.4, 0.85));
      eq.dumbbell(eqGroup, V3(0, handY + 0.02, handZ), Math.PI / 2, 0, 0.30, 0.068);
      break;
    }

    case 'straight-bar-pushdown': {
      res = repProfile(p, ['PUSH', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.82, 2.02);
      standingFeet();
      athlete.torso.rotation.x = 0.1;
      const hY = lerp(1.26, 0.84, res.k);
      const hZ = lerp(0.36, 0.25, res.k);
      athlete.poseArm('L', V3(0.18, hY, hZ), V3(0.2, -0.2, -1));
      athlete.poseArm('R', V3(-0.18, hY, hZ), V3(-0.2, -0.2, -1));
      eqGroup.add(eq.cyl(0.02, 0.52, 0, hY, hZ, eq.darkMat, 0, Math.PI / 2));
      eq.cableLine(eqGroup, V3(0, 2.02, 0.72), V3(0, hY, hZ));
      break;
    }

    case 'rope-pushdown': {
      res = repProfile(p, ['FLARE', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.82, 2.02);
      standingFeet();
      athlete.torso.rotation.x = 0.08;
      const hY = lerp(1.26, 0.86, res.k);
      const spread = lerp(0.09, 0.34, res.k);
      const hZ = lerp(0.36, 0.22, res.k);
      athlete.poseArm('L', V3(spread, hY, hZ), V3(0.2, -0.1, -1));
      athlete.poseArm('R', V3(-spread, hY, hZ), V3(-0.2, -0.1, -1));
      const split = V3(0, hY + 0.16, hZ + 0.05);
      eq.cableLine(eqGroup, V3(0, 2.02, 0.72), split);
      eq.cableLine(eqGroup, split, V3(spread, hY, hZ));
      eq.cableLine(eqGroup, split, V3(-spread, hY, hZ));
      break;
    }

    case 'captains-chair': {
      res = repProfile(p, ['TUCK', 'SQUEEZE', 'LOWER']);
      // Frame
      eqGroup.add(eq.box(0.42, 0.62, 0.08, 0, 1.24, -0.22, eq.padMat));
      eqGroup.add(eq.box(0.07, 1.65, 0.07, 0.3, 0.82, -0.26, eq.frameMat));
      eqGroup.add(eq.box(0.07, 1.65, 0.07, -0.3, 0.82, -0.26, eq.frameMat));
      eqGroup.add(eq.box(0.1, 0.07, 0.44, 0.28, 1.12, 0.04, eq.padMat));
      eqGroup.add(eq.box(0.1, 0.07, 0.44, -0.28, 1.12, 0.04, eq.padMat));
      athlete.pelvis.position.set(0, 1.0, -0.05);
      athlete.torso.rotation.x = lerp(0, 0.12, res.k);
      athlete.poseArm('L', V3(0.28, 1.17, 0.28), V3(0.4, -0.5, -0.6));
      athlete.poseArm('R', V3(-0.28, 1.17, 0.28), V3(-0.4, -0.5, -0.6));
      const fY = lerp(0.24, 0.94, res.k);
      const fZ = lerp(0.0, 0.36, res.k);
      athlete.poseLeg('L', V3(0.11, fY, fZ), V3(0, 0.6, 1));
      athlete.poseLeg('R', V3(-0.11, fY, fZ), V3(0, 0.6, 1));
      break;
    }

    case 'plank': {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      res = { k: wave, act: 0.68 + wave * 0.32, phase: 'BRACE' };
      eqGroup.add(eq.box(0.8, 0.03, 1.9, 0, 0.015, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.36 + wave * 0.012, -0.15);
      athlete.pelvis.rotation.x = Math.PI * 0.44;
      athlete.poseArm('L', V3(0.18, 0.06, 0.68), V3(0.15, -0.6, -0.8));
      athlete.poseArm('R', V3(-0.18, 0.06, 0.68), V3(-0.15, -0.6, -0.8));
      athlete.poseLeg('L', V3(0.12, 0.07, -0.86), V3(0, 0.5, 0.8), -Math.PI * 0.45);
      athlete.poseLeg('R', V3(-0.12, 0.07, -0.86), V3(0, 0.5, 0.8), -Math.PI * 0.45);
      break;
    }

    case 'decline-crunch': {
      res = repProfile(p, ['CRUNCH', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.36, 0.08, 1.15, 0, 0.56, -0.05, eq.padMat, 0.42));
      eqGroup.add(eq.cyl(0.03, 0.8, 0, 0.4, 0.44, eq.frameMat));
      eqGroup.add(eq.cyl(0.03, 0.34, 0, 0.17, -0.5, eq.frameMat));
      athlete.pelvis.position.set(0, 0.65, 0.04);
      athlete.pelvis.rotation.x = lerp(-2.0, -0.85, res.k);
      athlete.headGroup.rotation.x = lerp(0.1, 0.35, res.k);
      athlete.poseLeg('L', V3(0.12, 0.56, 0.72), V3(0, 1, 0.3));
      athlete.poseLeg('R', V3(-0.12, 0.56, 0.72), V3(0, 1, 0.3));
      const shL = athlete.getAnchorWorld(athlete.arms.L.anchor);
      const shR = athlete.getAnchorWorld(athlete.arms.R.anchor);
      athlete.poseArm('L', shL.clone().add(V3(0.06, 0.24, 0.12)), V3(1, 0.4, 0.2));
      athlete.poseArm('R', shR.clone().add(V3(-0.06, 0.24, 0.12)), V3(-1, 0.4, 0.2));
      break;
    }

    case 'cable-woodchoppers': {
      res = repProfile(p, ['CHOP', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, -0.95, 0.1, 1.95);
      athlete.poseLeg('L', V3(0.24, 0.07, 0.0), V3(0, 0.1, 1));
      athlete.poseLeg('R', V3(-0.24, 0.07, 0.0), V3(0, 0.1, 1));
      const twist = lerp(-0.48, 0.52, res.k);
      athlete.torso.rotation.y = twist;
      athlete.chest.rotation.y = twist * 0.6;
      const hx = lerp(-0.48, 0.48, res.k);
      const hy = lerp(1.68, 0.86, res.k);
      const hz = lerp(0.32, 0.38, res.k);
      athlete.poseArm('L', V3(hx + 0.05, hy, hz), V3(0.2, -0.2, 1));
      athlete.poseArm('R', V3(hx - 0.05, hy, hz), V3(-0.2, -0.2, 1));
      eq.cableLine(eqGroup, V3(-0.85, 1.95, 0.05), V3(hx, hy, hz));
      break;
    }

    case 'incline-bench-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      // Incline backrest built vertically (Y-axis) and rotated by EXACT same -0.62 as torso!
      eqGroup.add(eq.box(0.36, 0.82, 0.08, 0, 0.78, -0.18, eq.padMat, -0.62));
      eqGroup.add(eq.box(0.36, 0.08, 0.42, 0, 0.43, 0.22, eq.padMat));
      eqGroup.add(eq.cyl(0.032, 0.96, 0, 0.48, -0.44, eq.frameMat));
      eqGroup.add(eq.cyl(0.032, 0.43, 0, 0.215, 0.26, eq.frameMat));
      // Seated snugly on seat pad, leaning back flush against backrest!
      athlete.pelvis.position.set(0, 0.54, 0.14);
      athlete.pelvis.rotation.x = -0.62;
      athlete.poseLeg('L', V3(0.2, 0.07, 0.62), V3(0.2, 0.85, 0.8));
      athlete.poseLeg('R', V3(-0.2, 0.07, 0.62), V3(-0.2, 0.85, 0.8));
      const bY = lerp(1.06, 1.56, res.k);
      const bZ = lerp(0.06, 0.03, res.k);
      athlete.poseArm('L', V3(0.36, bY, bZ), V3(0.9, -0.25, -0.35));
      athlete.poseArm('R', V3(-0.36, bY, bZ), V3(-0.9, -0.25, -0.35));
      eq.barbell(eqGroup, bY, bZ, 1.48, 0.2);
      break;
    }

    case 'flat-bench-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      eq.benchFlat(eqGroup, 0.44, -0.05);
      athlete.pelvis.position.set(0, 0.56, 0.16);
      athlete.pelvis.rotation.x = -Math.PI / 2;
      athlete.poseLeg('L', V3(0.22, 0.07, 0.62), V3(0.2, 0.8, 0.7));
      athlete.poseLeg('R', V3(-0.22, 0.07, 0.62), V3(-0.2, 0.8, 0.7));
      const bY = lerp(0.76, 1.24, res.k);
      const bZ = lerp(-0.18, -0.28, res.k);
      athlete.poseArm('L', V3(0.36, bY, bZ), V3(1, -0.1, 0.2));
      athlete.poseArm('R', V3(-0.36, bY, bZ), V3(-1, -0.1, 0.2));
      eq.barbell(eqGroup, bY, bZ, 1.48, 0.2);
      break;
    }

    case 'cable-fly-high-low': {
      res = repProfile(p, ['FLY', 'SQUEEZE', 'OPEN']);
      eq.cableTower(eqGroup, 1.05, -0.15, 2.02);
      eq.cableTower(eqGroup, -1.05, -0.15, 2.02);
      standingFeet();
      athlete.torso.rotation.x = 0.2;
      const hx = lerp(0.72, 0.09, res.k);
      const hy = lerp(1.52, 0.96, res.k);
      const hz = lerp(0.22, 0.5, res.k);
      athlete.poseArm('L', V3(hx, hy, hz), V3(0.8, 0.2, -0.4));
      athlete.poseArm('R', V3(-hx, hy, hz), V3(-0.8, 0.2, -0.4));
      eq.cableLine(eqGroup, V3(0.95, 2.02, -0.15), V3(hx, hy, hz));
      eq.cableLine(eqGroup, V3(-0.95, 2.02, -0.15), V3(-hx, hy, hz));
      break;
    }

    case 'cable-face-pull': {
      res = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      eq.cableTower(eqGroup, 0, 0.95, 1.56);
      athlete.poseLeg('L', V3(0.14, 0.07, 0.14), V3(0, 0.1, 1));
      athlete.poseLeg('R', V3(-0.14, 0.07, -0.18), V3(0, 0.1, 1));
      athlete.torso.rotation.x = -0.12;
      const hx = lerp(0.12, 0.24, res.k);
      const hy = lerp(1.48, 1.58, res.k);
      const hz = lerp(0.54, 0.12, res.k);
      athlete.poseArm('L', V3(hx, hy, hz), V3(1, 0.35, -0.4));
      athlete.poseArm('R', V3(-hx, hy, hz), V3(-1, 0.35, -0.4));
      eq.cableLine(eqGroup, V3(0, 1.56, 0.85), V3(0, hy - 0.04, hz + 0.08));
      break;
    }

    case 'pull-ups': {
      res = repProfile(p, ['PULL UP', 'HOLD', 'LOWER']);
      const barY = 2.18;
      eqGroup.add(eq.cyl(0.025, 1.6, 0, barY, 0, eq.darkMat, 0, Math.PI / 2));
      eqGroup.add(eq.cyl(0.036, barY, 0.8, barY / 2, 0, eq.frameMat));
      eqGroup.add(eq.cyl(0.036, barY, -0.8, barY / 2, 0, eq.frameMat));
      const lift = lerp(0, 0.44, res.k);
      athlete.pelvis.position.set(0, 1.05 + lift, 0);
      athlete.poseLeg('L', V3(0.1, 0.32 + lift, lerp(0, -0.22, res.k)), V3(0, 0.2, 1));
      athlete.poseLeg('R', V3(-0.1, 0.32 + lift, lerp(0, -0.22, res.k)), V3(0, 0.2, 1));
      athlete.poseArm('L', V3(0.42, barY, 0), V3(0.95, -0.2, -0.15));
      athlete.poseArm('R', V3(-0.42, barY, 0), V3(-0.95, -0.2, -0.15));
      break;
    }

    case 'wide-grip-lat-pulldown': {
      res = repProfile(p, ['PULL DOWN', 'SQUEEZE', 'EXTEND']);
      const seatY = 0.48;
      eqGroup.add(eq.box(0.42, 0.08, 0.44, 0, seatY, 0, eq.padMat));
      eqGroup.add(eq.cyl(0.035, seatY, 0, seatY / 2, 0, eq.frameMat));
      eqGroup.add(eq.cyl(0.06, 0.44, 0, 0.68, 0.22, eq.darkMat, 0, Math.PI / 2));
      eq.cableTower(eqGroup, 0, 0.65, 2.15);
      athlete.pelvis.position.set(0, 0.58, -0.02);
      athlete.torso.rotation.x = lerp(-0.04, -0.16, res.k);
      athlete.poseLeg('L', V3(0.14, 0.07, 0.28), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.14, 0.07, 0.28), V3(0, 0.5, 1));
      const bY = lerp(1.92, 1.24, res.k);
      const bZ = lerp(0.12, 0.14, res.k);
      athlete.poseArm('L', V3(0.48, bY, bZ), V3(1, -0.2, -0.1));
      athlete.poseArm('R', V3(-0.48, bY, bZ), V3(-1, -0.2, -0.1));
      eqGroup.add(eq.cyl(0.02, 1.22, 0, bY, bZ, eq.darkMat, 0, Math.PI / 2));
      eq.cableLine(eqGroup, V3(0, 2.15, 0.55), V3(0, bY, bZ));
      break;
    }

    case 'seated-cable-row': {
      res = repProfile(p, ['ROW', 'SQUEEZE', 'EXTEND']);
      eqGroup.add(eq.box(0.42, 0.08, 0.9, 0, 0.46, 0.12, eq.padMat));
      eqGroup.add(eq.cyl(0.035, 0.46, 0, 0.23, -0.22, eq.frameMat));
      eqGroup.add(eq.cyl(0.035, 0.46, 0, 0.23, 0.42, eq.frameMat));
      eq.cableTower(eqGroup, 0, 0.95, 0.88);
      athlete.pelvis.position.set(0, 0.58, -0.05);
      athlete.torso.rotation.x = lerp(0.22, -0.08, res.k);
      athlete.poseLeg('L', V3(0.14, 0.5, 0.72), V3(0, 1, 0.2), -0.6);
      athlete.poseLeg('R', V3(-0.14, 0.5, 0.72), V3(0, 1, 0.2), -0.6);
      const hZ = lerp(0.58, 0.14, res.k);
      athlete.poseArm('L', V3(0.1, 0.92, hZ), V3(0.4, -0.1, -1));
      athlete.poseArm('R', V3(-0.1, 0.92, hZ), V3(-0.4, -0.1, -1));
      eq.cableLine(eqGroup, V3(0, 0.88, 0.85), V3(0, 0.92, hZ));
      break;
    }

    case 'back-extensions': {
      res = repProfile(p, ['EXTEND', 'HOLD', 'HINGE']);
      eqGroup.add(eq.box(0.44, 0.1, 0.28, 0, 0.84, 0.08, eq.padMat, -0.7));
      eqGroup.add(eq.cyl(0.032, 0.86, 0, 0.43, 0.08, eq.frameMat));
      eqGroup.add(eq.box(0.42, 0.06, 0.26, 0, 0.18, -0.62, eq.darkMat));
      athlete.pelvis.position.set(0, 0.94, 0.06);
      athlete.pelvis.rotation.x = 0.78;
      athlete.torso.rotation.x = lerp(1.1, 0.0, res.k);
      athlete.poseLeg('L', V3(0.12, 0.24, -0.56), V3(0, 0.4, 1), 0.7);
      athlete.poseLeg('R', V3(-0.12, 0.24, -0.56), V3(0, 0.4, 1), 0.7);
      const chestP = athlete.getAnchorWorld(athlete.arms.L.anchor).add(V3(-0.2, -0.16, 0.08));
      const chestPR = athlete.getAnchorWorld(athlete.arms.R.anchor).add(V3(0.2, -0.16, 0.08));
      athlete.poseArm('L', chestP, V3(0.8, 0, 0.4));
      athlete.poseArm('R', chestPR, V3(-0.8, 0, 0.4));
      break;
    }

    case 'hammer-curls': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      standingFeet();
      const hY = lerp(0.92, 1.4, res.k);
      const hZ = lerp(0.08, 0.28, res.k);
      athlete.poseArm('L', V3(0.24, hY, hZ), V3(0.15, -0.2, -1));
      athlete.poseArm('R', V3(-0.24, hY, hZ), V3(-0.15, -0.2, -1));
      eq.dumbbell(eqGroup, V3(0.24, hY, hZ + 0.02), Math.PI / 2, 0);
      eq.dumbbell(eqGroup, V3(-0.24, hY, hZ + 0.02), Math.PI / 2, 0);
      break;
    }

    case 'preacher-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.4, 0.08, 0.36, 0, 0.46, -0.2, eq.padMat));
      eqGroup.add(eq.box(0.48, 0.38, 0.08, 0, 0.96, 0.22, eq.padMat, -0.7));
      eqGroup.add(eq.cyl(0.032, 0.46, 0, 0.23, -0.2, eq.frameMat));
      eqGroup.add(eq.cyl(0.032, 0.9, 0, 0.45, 0.26, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, -0.18);
      athlete.torso.rotation.x = 0.25;
      athlete.poseLeg('L', V3(0.16, 0.07, 0.14), V3(0, 0.4, 1));
      athlete.poseLeg('R', V3(-0.16, 0.07, 0.14), V3(0, 0.4, 1));
      const hY = lerp(0.92, 1.38, res.k);
      const hZ = lerp(0.48, 0.18, res.k);
      athlete.poseArm('L', V3(0.18, hY, hZ), V3(0, -1, 0.5));
      athlete.poseArm('R', V3(-0.18, hY, hZ), V3(0, -1, 0.5));
      eq.barbell(eqGroup, hY, hZ, 0.92, 0.12);
      break;
    }

    case 'rope-hammer-reverse-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      standingFeet();
      const hY = lerp(0.92, 1.4, res.k);
      const hZ = lerp(0.14, 0.28, res.k);
      const isRev = variant === 'reverse';
      if (isRev) {
        athlete.poseArm('L', V3(0.22, hY, hZ), V3(0.15, -0.2, -1));
        athlete.poseArm('R', V3(-0.22, hY, hZ), V3(-0.15, -0.2, -1));
        eq.barbell(eqGroup, hY, hZ, 0.95, 0.11);
      } else {
        eq.cableTower(eqGroup, 0, 0.85, 0.2);
        athlete.poseArm('L', V3(0.14, hY, hZ), V3(0.2, -0.2, -1));
        athlete.poseArm('R', V3(-0.14, hY, hZ), V3(-0.2, -0.2, -1));
        eq.cableLine(eqGroup, V3(0, 0.2, 0.75), V3(0, hY - 0.04, hZ));
      }
      break;
    }

    case 'seated-shoulder-press': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.42, 0.08, 0.42, 0, 0.46, 0, eq.padMat));
      eqGroup.add(eq.box(0.42, 0.66, 0.08, 0, 0.82, -0.22, eq.padMat));
      eqGroup.add(eq.cyl(0.04, 1.0, 0, 0.5, -0.32, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, 0);
      athlete.poseLeg('L', V3(0.16, 0.07, 0.36), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.16, 0.07, 0.36), V3(0, 0.5, 1));
      const hY = lerp(1.42, 1.94, res.k);
      athlete.poseArm('L', V3(0.32, hY, 0.08), V3(0.95, -0.2, -0.15));
      athlete.poseArm('R', V3(-0.32, hY, 0.08), V3(-0.95, -0.2, -0.15));
      eqGroup.add(eq.cyl(0.022, 0.86, 0, hY, 0.08, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    case 'lever-lateral-raise': {
      res = repProfile(p, ['RAISE', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.24, 1.35, 0.22, 0, 0.68, -0.26, eq.frameMat));
      standingFeet();
      const ang = lerp(0.15, 1.48, res.k);
      const sx = 0.26;
      const sy = 1.42;
      const hx = sx + Math.sin(ang) * 0.5;
      const hy = sy - Math.cos(ang) * 0.5;
      athlete.poseArm('L', V3(hx, hy, 0.04), V3(0.2, 0.2, -1));
      athlete.poseArm('R', V3(-hx, hy, 0.04), V3(-0.2, 0.2, -1));
      eq.cableLine(eqGroup, V3(0.22, 1.48, -0.18), V3(hx * 0.72, (sy + hy) * 0.5, 0.02));
      eq.cableLine(eqGroup, V3(-0.22, 1.48, -0.18), V3(-hx * 0.72, (sy + hy) * 0.5, 0.02));
      break;
    }

    case 'reverse-pec-deck': {
      res = repProfile(p, ['SWEEP', 'SQUEEZE', 'RETURN']);
      eqGroup.add(eq.box(0.42, 0.08, 0.42, 0, 0.46, 0, eq.padMat));
      eqGroup.add(eq.box(0.32, 0.44, 0.08, 0, 1.02, 0.24, eq.padMat));
      eqGroup.add(eq.cyl(0.04, 1.25, 0, 0.62, 0.36, eq.frameMat));
      athlete.pelvis.position.set(0, 0.58, -0.02);
      athlete.poseLeg('L', V3(0.16, 0.07, 0.34), V3(0, 0.5, 1));
      athlete.poseLeg('R', V3(-0.16, 0.07, 0.34), V3(0, 0.5, 1));
      const ang = lerp(0.18, 1.62, res.k);
      const hx = 0.2 + Math.sin(ang) * 0.48;
      const hz = 0.1 + Math.cos(ang) * 0.46;
      athlete.poseArm('L', V3(hx, 1.26, hz), V3(0.8, -0.1, -0.4));
      athlete.poseArm('R', V3(-hx, 1.26, hz), V3(-0.8, -0.1, -0.4));
      eq.cableLine(eqGroup, V3(0, 1.4, 0.36), V3(hx, 1.26, hz));
      eq.cableLine(eqGroup, V3(0, 1.4, 0.36), V3(-hx, 1.26, hz));
      break;
    }

    case 'leg-extension': {
      res = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      eqGroup.add(eq.box(0.44, 0.08, 0.52, 0, 0.5, 0, eq.padMat));
      eqGroup.add(eq.box(0.44, 0.62, 0.08, 0, 0.84, -0.26, eq.padMat));
      eqGroup.add(eq.cyl(0.035, 0.5, 0, 0.25, 0, eq.frameMat));
      athlete.pelvis.position.set(0, 0.62, -0.02);
      athlete.poseArm('L', V3(0.26, 0.56, 0.05), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.26, 0.56, 0.05), V3(-0.3, -0.3, -0.8));
      const ang = lerp(0.08, Math.PI * 0.48, res.k);
      const fx = 0.13;
      const fy = 0.58 - Math.cos(ang) * 0.42;
      const fz = 0.38 + Math.sin(ang) * 0.42;
      athlete.poseLeg('L', V3(fx, fy, fz), V3(0, 1, 0.5), -ang * 0.3);
      athlete.poseLeg('R', V3(-fx, fy, fz), V3(0, 1, 0.5), -ang * 0.3);
      eqGroup.add(eq.cyl(0.052, 0.44, 0, fy + 0.05, fz + 0.04, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    case 'lying-leg-curl': {
      res = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      eq.benchFlat(eqGroup, 0.52, 0);
      athlete.pelvis.position.set(0, 0.66, -0.04);
      athlete.pelvis.rotation.x = Math.PI / 2;
      athlete.poseArm('L', V3(0.22, 0.56, 0.62), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.22, 0.56, 0.62), V3(-0.3, -0.3, -0.8));
      const ang = lerp(0.05, 1.85, res.k);
      const fy = 0.66 + Math.sin(ang) * 0.4;
      const fz = -0.46 - Math.cos(ang) * 0.4;
      athlete.poseLeg('L', V3(0.12, fy, fz), V3(0, -1, 0));
      athlete.poseLeg('R', V3(-0.12, fy, fz), V3(0, -1, 0));
      eqGroup.add(eq.cyl(0.05, 0.42, 0, fy + 0.04, fz - 0.05, eq.darkMat, 0, Math.PI / 2));
      break;
    }

    case 'seated-calf-raise': {
      res = repProfile(p, ['PRESS', 'SQUEEZE', 'STRETCH']);
      eqGroup.add(eq.box(0.42, 0.08, 0.4, 0, 0.48, -0.1, eq.padMat));
      eqGroup.add(eq.box(0.46, 0.14, 0.18, 0, 0.07, 0.36, eq.darkMat));
      const lift = lerp(0, 0.12, res.k);
      eqGroup.add(eq.box(0.42, 0.09, 0.18, 0, 0.68 + lift * 0.85, 0.24, eq.padMat));
      eqGroup.add(eq.cyl(0.16, 0.06, 0.32, 0.68 + lift * 0.85, 0.34, eq.darkMat, 0, Math.PI / 2));
      athlete.pelvis.position.set(0, 0.58, -0.1);
      athlete.poseArm('L', V3(0.2, 0.72 + lift * 0.8, 0.24), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.2, 0.72 + lift * 0.8, 0.24), V3(-0.3, -0.3, -0.8));
      athlete.poseLeg('L', V3(0.14, 0.16 + lift, 0.32), V3(0, 1, 0.3), lerp(0.3, -0.35, res.k));
      athlete.poseLeg('R', V3(-0.14, 0.16 + lift, 0.32), V3(0, 1, 0.3), lerp(0.3, -0.35, res.k));
      break;
    }

    case 'seated-leg-press': {
      res = repProfile(p, ['PRESS', 'HOLD', 'LOWER']);
      eqGroup.add(eq.box(0.44, 0.08, 0.44, 0, 0.44, -0.28, eq.padMat));
      eqGroup.add(eq.box(0.44, 0.64, 0.08, 0, 0.78, -0.52, eq.padMat, -0.2));
      eqGroup.add(eq.box(0.54, 0.05, 1.4, 0, 0.22, 0.18, eq.frameMat));
      const sledZ = lerp(0.42, 0.74, res.k);
      eqGroup.add(eq.box(0.56, 0.54, 0.06, 0, 0.68, sledZ, eq.darkMat));
      athlete.pelvis.position.set(0, 0.56, -0.28);
      athlete.torso.rotation.x = -0.22;
      athlete.poseArm('L', V3(0.24, 0.52, -0.18), V3(0.3, -0.3, -0.8));
      athlete.poseArm('R', V3(-0.24, 0.52, -0.18), V3(-0.3, -0.3, -0.8));
      athlete.poseLeg('L', V3(0.14, 0.64, sledZ - 0.06), V3(0, 1, 0.25), -1.35);
      athlete.poseLeg('R', V3(-0.14, 0.64, sledZ - 0.06), V3(0, 1, 0.25), -1.35);
      break;
    }

    /* Warm-up 3D poses so even clicking Warm-ups opens in interactive 3D! */
    case 'wu-cat-cow': {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      res = { k: wave, act: 0.45 + wave * 0.35, phase: wave > 0.5 ? 'ROUND' : 'ARCH' };
      eqGroup.add(eq.box(0.8, 0.03, 1.6, 0, 0.015, 0, eq.padMat));
      athlete.pelvis.position.set(0, 0.48, -0.28);
      athlete.pelvis.rotation.x = Math.PI * 0.5 + lerp(-0.18, 0.22, wave);
      athlete.torso.rotation.x = lerp(-0.28, 0.34, wave);
      athlete.poseArm('L', V3(0.18, 0.06, 0.32), V3(0.2, 0.2, -1));
      athlete.poseArm('R', V3(-0.18, 0.06, 0.32), V3(-0.2, 0.2, -1));
      athlete.poseLeg('L', V3(0.12, 0.08, -0.68), V3(0, -1, 0.5));
      athlete.poseLeg('R', V3(-0.12, 0.08, -0.68), V3(0, -1, 0.5));
      break;
    }

    case 'wu-arm-circles': {
      const ang = p * Math.PI * 2;
      res = { k: 0.5, act: 0.62, phase: 'CIRCLE' };
      standingFeet();
      athlete.poseArm('L', V3(0.68, 1.44 + Math.sin(ang) * 0.16, Math.cos(ang) * 0.16), V3(0, 0, -1));
      athlete.poseArm('R', V3(-0.68, 1.44 + Math.sin(ang) * 0.16, -Math.cos(ang) * 0.16), V3(0, 0, -1));
      break;
    }

    case 'wu-bw-squat': {
      res = repProfile(p, ['DESCEND', 'HOLD', 'STAND']);
      athlete.pelvis.position.set(0, lerp(0.92, 0.56, res.k), lerp(0, -0.18, res.k));
      athlete.torso.rotation.x = lerp(0, 0.32, res.k);
      standingFeet();
      athlete.poseArm('L', V3(0.18, lerp(0.98, 1.15, res.k), lerp(0.06, 0.45, res.k)), V3(0.2, -0.3, -1));
      athlete.poseArm('R', V3(-0.18, lerp(0.98, 1.15, res.k), lerp(0.06, 0.45, res.k)), V3(-0.2, -0.3, -1));
      break;
    }

    case 'wu-band-pull-apart': {
      res = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      standingFeet();
      const sp = lerp(0.24, 0.68, res.k);
      athlete.poseArm('L', V3(sp, 1.38, 0.38 - res.k * 0.18), V3(0, -0.2, -1));
      athlete.poseArm('R', V3(-sp, 1.38, 0.38 - res.k * 0.18), V3(0, -0.2, -1));
      eq.cableLine(eqGroup, V3(sp, 1.38, 0.38 - res.k * 0.18), V3(-sp, 1.38, 0.38 - res.k * 0.18));
      break;
    }

    default: {
      // Crisp athletic neutral stand breathing preview for misc warm-up cards
      return null;
    }
  }

  return res;
}

/* ===== Reusable Interactive 3D Stage Controller ===== */
const CAM_PRESETS = {
  iso: { pos: V3(2.65, 1.88, 3.15), target: V3(0, 1.05, 0) },
  front: { pos: V3(0, 1.38, 3.95), target: V3(0, 1.05, 0) },
  side: { pos: V3(3.95, 1.38, 0.08), target: V3(0, 1.05, 0) },
  back: { pos: V3(0, 1.52, -3.95), target: V3(0, 1.08, 0) },
  top: { pos: V3(0.2, 4.15, 1.15), target: V3(0, 0.9, 0) }
};

class Stage3D {
  constructor(container, { autoSpin = false, onInteract = null } = {}) {
    this.container = container;
    this.palette = getThemeColors();
    this.autoSpin = autoSpin;
    this.camGoal = null;
    this.onInteract = onInteract;
    this.disposed = false;

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 240);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.palette.bg);
    this.scene.fog = new THREE.Fog(this.palette.bg, 5.5, 12);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    this.camera.position.copy(CAM_PRESETS.iso.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.65;
    this.controls.maxDistance = 6.2;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.copy(CAM_PRESETS.iso.target);
    this.controls.autoRotate = autoSpin;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.addEventListener('start', () => {
      this.camGoal = null;
      if (this.onInteract) this.onInteract();
    });

    // Studio 3-point lighting
    this.ambient = new THREE.AmbientLight(0xffffff, this.palette.ambientInt);
    this.scene.add(this.ambient);

    this.keyLight = new THREE.DirectionalLight(this.palette.keyColor, this.palette.keyInt);
    this.keyLight.position.set(2.8, 4.5, 3.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 12;
    this.keyLight.shadow.camera.left = -2.2;
    this.keyLight.shadow.camera.right = 2.2;
    this.keyLight.shadow.camera.top = 2.8;
    this.keyLight.shadow.camera.bottom = -1.2;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.palette.rimColor, this.palette.rimInt);
    this.rimLight.position.set(-2.6, 2.8, -3.2);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.PointLight(this.palette.primaryHex, 0.55, 5);
    this.fillLight.position.set(0, 1.15, 0.4);
    this.scene.add(this.fillLight);

    // Circular studio plinth floor
    this._buildStage();

    this.athlete = new SculptedAthlete(this.palette);
    this.scene.add(this.athlete.root);

    this.eqGroup = new THREE.Group();
    this.scene.add(this.eqGroup);

    // ResizeObserver keeps 3D crisp on rotation / resize
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
  }

  _buildStage() {
    this.floorMat = new THREE.MeshStandardMaterial({
      color: this.palette.floor,
      roughness: 0.85,
      metalness: 0.1
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.82, 0.06, 64), this.floorMat);
    disc.position.y = -0.03;
    disc.receiveShadow = true;
    this.scene.add(disc);

    this.ringMat = new THREE.MeshBasicMaterial({ color: this.palette.ring, transparent: true, opacity: 0.9 });
    const ringOuter = new THREE.Mesh(new THREE.RingGeometry(1.56, 1.59, 64), this.ringMat);
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.002;
    this.scene.add(ringOuter);

    this.accentRingMat = new THREE.MeshBasicMaterial({ color: this.palette.ringAccent, transparent: true, opacity: 0.42 });
    const ringInner = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.935, 64), this.accentRingMat);
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.003;
    this.scene.add(ringInner);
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

  setCameraPreset(name) {
    const preset = CAM_PRESETS[name];
    if (!preset) return;
    this.camGoal = { pos: preset.pos.clone(), target: preset.target.clone() };
  }

  setAutoSpin(on) {
    this.autoSpin = on;
    this.controls.autoRotate = on;
  }

  applyTheme() {
    this.palette = getThemeColors();
    this.scene.background.setHex(this.palette.bg);
    this.scene.fog.color.setHex(this.palette.bg);
    this.ambient.intensity = this.palette.ambientInt;
    this.keyLight.color.setHex(this.palette.keyColor);
    this.keyLight.intensity = this.palette.keyInt;
    this.rimLight.color.setHex(this.palette.rimColor);
    this.rimLight.intensity = this.palette.rimInt;
    this.floorMat.color.setHex(this.palette.floor);
    this.ringMat.color.setHex(this.palette.ring);
    this.accentRingMat.color.setHex(this.palette.ringAccent);
    this.fillLight.color.setHex(this.palette.primaryHex);
    this.athlete.applyTheme(this.palette);
  }

  renderFrame(exercise, progress, variant) {
    if (this.disposed || !exercise) return null;
    const frame = poseScene3D(exercise.id, progress, this.athlete, this.eqGroup, this.palette, variant);
    if (!frame) return null;

    this.athlete.updateMuscles(
      exercise.primaryMuscles || [],
      exercise.secondaryMuscles || [],
      frame.act,
      this.palette
    );

    // Subtle pulsing point light reacts to muscle squeeze!
    this.fillLight.intensity = 0.28 + frame.act * 0.65;

    // Smooth camera preset transition
    if (this.camGoal) {
      this.camera.position.lerp(this.camGoal.pos, 0.1);
      this.controls.target.lerp(this.camGoal.target, 0.1);
      if (this.camera.position.distanceTo(this.camGoal.pos) < 0.02) {
        this.camGoal = null;
      }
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

/* Public API consumed by app.js */
const SUPPORTED_3D = new Set([
  'overhead-db-ext', 'straight-bar-pushdown', 'rope-pushdown',
  'captains-chair', 'plank', 'decline-crunch', 'cable-woodchoppers',
  'incline-bench-press', 'flat-bench-press', 'cable-fly-high-low',
  'cable-face-pull', 'pull-ups', 'wide-grip-lat-pulldown', 'seated-cable-row', 'back-extensions',
  'hammer-curls', 'preacher-curl', 'rope-hammer-reverse-curl',
  'seated-shoulder-press', 'lever-lateral-raise', 'reverse-pec-deck',
  'leg-extension', 'lying-leg-curl', 'seated-calf-raise', 'seated-leg-press',
  'wu-cat-cow', 'wu-arm-circles', 'wu-bw-squat', 'wu-band-pull-apart'
]);

window.GymViewer3D = {
  ready: true,
  has3D(id) {
    return SUPPORTED_3D.has(id);
  },
  createStage(container, opts) {
    try {
      return new Stage3D(container, opts);
    } catch (err) {
      console.warn('WebGL 3D stage unavailable:', err);
      return null;
    }
  }
};

window.dispatchEvent(new CustomEvent('gymviewer3d:ready'));
