import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, shadows } from './util.js';

// Library armchair: cherry frame, curved arms, burgundy seat and back.
// Local frame: origin on the floor under the seat, the sitter faces -z.
export function buildChair(m) {
  const g = new THREE.Group();
  const RAKE = -0.12; // back leans toward +z

  for (const x of [-0.2, 0.2]) {
    g.add(box(0.038, 0.43, 0.038, m.cherry, x, 0.215, -0.19)); // front leg
    g.add(box(0.038, 0.43, 0.038, m.cherry, x, 0.215, 0.19)); // back leg
    const upright = box(0.04, 0.46, 0.04, m.cherry, x, 0.64, 0.215);
    upright.rotation.x = RAKE;
    g.add(upright);
    g.add(box(0.025, 0.025, 0.36, m.cherry, x, 0.12, 0)); // side stretcher
  }
  g.add(box(0.4, 0.025, 0.025, m.cherryH, 0, 0.12, -0.19));
  g.add(box(0.44, 0.045, 0.42, m.cherryH, 0, 0.43, 0)); // seat frame

  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.06, 0.41, 3, 0.02), m.fabric);
  seat.position.set(0, 0.475, -0.005);
  g.add(seat);

  const back = new THREE.Mesh(new RoundedBoxGeometry(0.37, 0.27, 0.045, 3, 0.018), m.fabric);
  back.position.set(0, 0.66, 0.225);
  back.rotation.x = RAKE;
  g.add(back);

  const rail = box(0.44, 0.06, 0.035, m.cherryH, 0, 0.84, 0.242);
  rail.rotation.x = RAKE;
  g.add(rail);

  // Arms sweep from the back upright, forward, and down into the front leg.
  for (const x of [-0.222, 0.222]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.6, 0.232),
      new THREE.Vector3(x, 0.655, 0.12),
      new THREE.Vector3(x * 1.05, 0.66, -0.04),
      new THREE.Vector3(x * 1.05, 0.625, -0.165),
      new THREE.Vector3(x, 0.52, -0.2),
      new THREE.Vector3(x, 0.43, -0.19),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.016, 8), m.cherry));
  }

  return shadows(g);
}
