import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, shadows } from './util.js';

// 16" laptop, silver. Local frame: origin under the center of the base,
// keyboard faces +y, front edge (trackpad side) toward +z, hinge at -z.
export const LAPTOP = {
  width: 0.3557,
  depth: 0.2481,
  height: 0.0168,
  lidThickness: 0.006,
  displayWidth: 0.344, // 16:10, so the DOM screen stays 1440×900
  displayHeight: 0.215,
  lidLean: 0.3, // radians past vertical
};

const KEY_ROWS = [
  { units: Array(14).fill(1), depth: 0.55 }, // function row
  { units: [...Array(13).fill(1), 1.5] },
  { units: [1.5, ...Array(13).fill(1)] },
  { units: [1.8, ...Array(11).fill(1), 1.8] },
  { units: [2.3, ...Array(10).fill(1), 2.3] },
  { units: [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1] },
];

function buildKeys(m, { rowWidth, pitch, top, zStart }) {
  const gap = 0.0028;
  const count = KEY_ROWS.reduce((n, r) => n + r.units.length, 0);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m.keycap, count);
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const q = new THREE.Quaternion();

  let i = 0;
  let z = zStart;
  for (const row of KEY_ROWS) {
    const rowDepth = pitch * (row.depth ?? 1);
    const unit = rowWidth / row.units.reduce((a, b) => a + b, 0);
    let x = -rowWidth / 2;
    for (const u of row.units) {
      pos.set(x + (u * unit) / 2, top + 0.0007, z + rowDepth / 2);
      scl.set(u * unit - gap, 0.0012, rowDepth - gap);
      keys.setMatrixAt(i++, mat.compose(pos, q, scl));
      x += u * unit;
    }
    z += rowDepth;
  }
  keys.castShadow = true;
  keys.receiveShadow = true;
  return keys;
}

export function buildLaptop(m) {
  const { width: w, depth: d, height: h, lidThickness: t } = LAPTOP;
  const group = new THREE.Group();
  group.name = 'laptop';

  const base = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.005), m.aluminum);
  base.position.y = h / 2;
  group.add(base);

  // Keyboard (well + keys), from just behind the hinge forward
  const kbZ0 = -d / 2 + 0.014;
  const pitch = 0.0178;
  const kbDepth = pitch * 5.55 + 0.004;
  group.add(box(0.28, 0.0004, kbDepth, m.keycap, 0, h + 0.0002, kbZ0 + kbDepth / 2, { cast: false }));
  group.add(buildKeys(m, { rowWidth: 0.272, pitch, top: h, zStart: kbZ0 + 0.002 }));

  // Trackpad
  const trackpad = { width: 0.16, depth: 0.0995 };
  trackpad.center = new THREE.Vector3(0, h + 0.0004, d / 2 - 0.01 - trackpad.depth / 2);
  group.add(
    box(trackpad.width, 0.0006, trackpad.depth, m.aluminumDark, 0, h + 0.0001, trackpad.center.z, {
      cast: false,
    }),
  );

  // Lid, hinged at the back edge, leaning away from the user.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h, -d / 2 + 0.002);
  lidPivot.rotation.x = -LAPTOP.lidLean;
  group.add(lidPivot);

  const lid = new THREE.Mesh(new RoundedBoxGeometry(w, d, t, 3, 0.0025), m.aluminum);
  lid.position.set(0, d / 2, -t / 2);
  lidPivot.add(lid);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.006, d - 0.006), m.bezel);
  glass.position.set(0, d / 2, 0.0003);
  lidPivot.add(glass);

  // The display itself: a transparent hole the DOM screen shows through.
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(LAPTOP.displayWidth, LAPTOP.displayHeight),
    m.screenHole,
  );
  display.name = 'display';
  display.position.set(0, d / 2 + 0.004, 0.0012);
  lidPivot.add(display);

  // Faint screen glow onto the keyboard and the hand.
  const glow = new THREE.PointLight(0x9fb8ff, 0.08, 0.7, 2);
  glow.position.set(0, d / 2, 0.12);
  lidPivot.add(glow);

  shadows(group);
  display.castShadow = false;
  display.receiveShadow = false;
  glass.receiveShadow = false;

  return { group, display, trackpad };
}
