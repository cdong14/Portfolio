import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { shadows } from './util.js';

const UP = new THREE.Vector3(0, 1, 0);
const v = (x, y, z) => new THREE.Vector3(x, y, z);

// Capsule whose two cap centers sit exactly on a and b (so chained segments form joints).
function limb(a, b, radius, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, dir.length(), 6, 14), material);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  return mesh;
}

function chain(group, points, radii, material) {
  for (let i = 0; i < points.length - 1; i++) {
    group.add(limb(points[i], points[i + 1], radii[i], material));
  }
}

// Fingernail on top of the distal segment that ends at `tip`.
function nail(tip, prev, radius, material) {
  const dir = new THREE.Vector3().subVectors(tip, prev).normalize();
  const up = UP.clone().addScaledVector(dir, -UP.dot(dir)).normalize();
  const side = new THREE.Vector3().crossVectors(up, dir);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), material);
  mesh.scale.set(radius * 0.72, radius * 0.22, radius * 1.05);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, dir));
  mesh.position.copy(tip).addScaledVector(dir, -radius * 0.55).addScaledVector(up, radius * 0.82);
  return mesh;
}

/**
 * Right hand, palm down, index finger on the trackpad, forearm in a sweater sleeve.
 * Model frame: origin = index fingertip contact point, fingers point -z, arm toward +z.
 */
function buildHandModel(m) {
  const g = new THREE.Group();

  // Index finger: extended, tip touching the pad. Points run tip → knuckle.
  const index = [v(0, 0.0084, 0), v(0.0005, 0.0125, 0.022), v(0.001, 0.021, 0.046), v(0.003, 0.035, 0.084)];
  chain(g, index, [0.0082, 0.0088, 0.0096], m.skin);
  g.add(nail(index[0], index[1], 0.0082, m.nail));

  // Other fingers curled loosely. Points run knuckle → tip.
  chain(g, [v(0.023, 0.039, 0.088), v(0.025, 0.036, 0.047), v(0.026, 0.019, 0.031), v(0.026, 0.0095, 0.041)], [0.0098, 0.009, 0.0085], m.skin);
  chain(g, [v(0.043, 0.037, 0.093), v(0.045, 0.032, 0.057), v(0.046, 0.016, 0.043), v(0.046, 0.009, 0.052)], [0.0093, 0.0086, 0.008], m.skin);
  chain(g, [v(0.061, 0.032, 0.101), v(0.063, 0.026, 0.074), v(0.064, 0.0125, 0.064), v(0.064, 0.0075, 0.071)], [0.0082, 0.0076, 0.007], m.skin);

  // Thumb, resting beside the trackpad.
  const thumb = [v(-0.002, 0.026, 0.158), v(-0.017, 0.023, 0.126), v(-0.026, 0.017, 0.099), v(-0.031, 0.0115, 0.08)];
  chain(g, thumb, [0.0135, 0.0115, 0.0102], m.skin);
  g.add(nail(thumb[3], thumb[2], 0.0102, m.nail));

  // Palm + back of the hand + thumb muscle.
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.076, 0.026, 0.094, 4, 0.0125), m.skin);
  palm.position.set(0.031, 0.033, 0.133);
  palm.rotation.x = 0.06;
  g.add(palm);
  const dorsum = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), m.skin);
  dorsum.scale.set(0.039, 0.012, 0.05);
  dorsum.position.set(0.031, 0.043, 0.128);
  g.add(dorsum);
  const thenar = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m.skin);
  thenar.scale.set(0.017, 0.014, 0.03);
  thenar.position.set(0.0, 0.027, 0.146);
  g.add(thenar);

  // Wrist and forearm.
  const wrist = v(0.034, 0.034, 0.2);
  const elbowSide = v(0.07, 0.052, 0.5);
  g.add(limb(v(0.031, 0.032, 0.17), wrist, 0.024, m.skin));
  g.add(limb(wrist, elbowSide, 0.027, m.skin));

  // Sleeve with a ribbed cuff.
  const armDir = new THREE.Vector3().subVectors(elbowSide, wrist).normalize();
  const sleeveStart = wrist.clone().addScaledVector(armDir, 0.035);
  const sleeveLen = 0.34;
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, sleeveLen, 32, 1), m.sleeve);
  sleeve.quaternion.setFromUnitVectors(UP, armDir);
  sleeve.position.copy(sleeveStart).addScaledVector(armDir, sleeveLen / 2);
  g.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 10, 32), m.sleeve);
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), armDir);
  cuff.position.copy(sleeveStart);
  g.add(cuff);

  return shadows(g);
}

// Where the elbow roughly stays while the fingertip slides around (model frame).
const ELBOW = new THREE.Vector2(0.1, 0.48);
const MODEL_ARM_YAW = Math.atan2(0.07, 0.5);

export class Hand {
  /** @param trackpad  { center: Vector3 (laptop space, on the pad surface), width, depth } */
  constructor(m, trackpad) {
    this.trackpad = trackpad;
    this.root = new THREE.Group(); // lives in laptop space, on the pad surface
    this.root.position.copy(trackpad.center);
    this.anchor = new THREE.Group(); // follows the fingertip
    this.model = buildHandModel(m);
    this.anchor.add(this.model);
    this.root.add(this.anchor);
    this.root.visible = false;

    this.tip = new THREE.Vector2(); // current fingertip offset (x, z) from pad center
    this.target = new THREE.Vector2();
    this.press = 0;
    this.presence = 0;
  }

  /** Map a screen position (u right, v up, both 0..1) onto the trackpad. */
  setTargetUV(u, v) {
    const { width, depth } = this.trackpad;
    this.target.set((u - 0.5) * width * 0.84, (0.5 - v) * depth * 0.84);
  }

  update(dt, { pressed = false, visible = false } = {}) {
    const k = (rate) => 1 - Math.exp(-dt * rate);
    this.tip.lerp(this.target, k(22));
    this.press += ((pressed ? 1 : 0) - this.press) * k(30);
    this.presence += ((visible ? 1 : 0) - this.presence) * k(visible ? 4.5 : 7);

    // Hidden = slid back toward the person, out of frame.
    const hide = Math.pow(1 - this.presence, 3);
    this.anchor.position.set(
      this.tip.x + hide * 0.04,
      -this.press * 0.0012 - hide * 0.03,
      this.tip.y + hide * 0.34,
    );
    // Swing the forearm around a roughly fixed elbow.
    this.anchor.rotation.y = Math.atan2(ELBOW.x - this.tip.x, ELBOW.y - this.tip.y) - MODEL_ARM_YAW;
    this.model.rotation.x = this.press * 0.03; // knuckles dip a little on click

    this.root.visible = this.presence > 0.002;
  }
}
