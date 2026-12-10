import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, shadows } from './util.js';

// Plastic water bottle standing upright. Origin is on the desk under its center.
export function buildBottle(m) {
  const profile = [
    [0, 0],
    [0.029, 0],
    [0.032, 0.006],
    [0.032, 0.14],
    [0.029, 0.162],
    [0.018, 0.182],
    [0.0128, 0.192],
    [0.0128, 0.2],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 28), m.plastic));
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0325, 0.0325, 0.055, 28, 1, true), m.label);
  label.position.y = 0.085;
  g.add(label);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.016, 20), m.cap);
  cap.position.y = 0.207;
  g.add(cap);
  return shadows(g);
}

export function buildPhone(m) {
  const phone = new THREE.Mesh(new RoundedBoxGeometry(0.0715, 0.0078, 0.147, 3, 0.0035), m.phone);
  phone.position.y = 0.0039;
  const g = new THREE.Group();
  g.add(phone);
  return shadows(g);
}

// Small black box that sits against the back panel in the photo.
export function buildHub(m) {
  return box(0.08, 0.025, 0.035, m.outlet, 0, 0.0125, 0.018);
}
