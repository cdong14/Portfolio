import * as THREE from 'three';
import { CARREL, ROOM, MY_SEAT, COLORS } from '../config.js';
import { box } from './util.js';
import { buildCarrelBank } from './carrel.js';
import { buildLaptop } from './laptop.js';
import { buildBottle, buildPhone, buildHub } from './props.js';

/**
 * Grainger Library, 2nd floor, West Gallery (roughly): banks of cherry carrels on a
 * green speckled carpet, teal walls, tall white-framed windows, cream columns.
 * It's evening — the windows are dark and only my carrel's lamp is really on.
 */
export function buildLibrary(m) {
  const root = new THREE.Group();
  buildRoom(root, m);
  buildLights(root);

  const bankA = buildCarrelBank({ m, count: 5, seed: 3, lamps: { front: [1, 3], back: [0] } });
  bankA.group.position.set(-2.6, 0, 0);
  root.add(bankA.group);

  const bankB = buildCarrelBank({ m, count: 5, seed: 9, lamps: { front: [2], back: [1, 4] } });
  bankB.group.position.set(-2.6, 0, -3.3);
  root.add(bankB.group);

  const seat = buildMySeat(bankA[MY_SEAT.row][MY_SEAT.index], m);
  root.updateMatrixWorld(true);
  return { root, seat };
}

// My carrel, set up like the photo: laptop in the middle, bottle on its side and
// phone to the left, chair pulled out.
function buildMySeat({ anchor, chair }, m) {
  const laptop = buildLaptop(m);
  laptop.group.position.set(0, 0, 0.24);
  anchor.add(laptop.group);

  const bottle = buildBottle(m);
  bottle.position.set(-0.235, 0, 0.255);
  anchor.add(bottle);

  const phone = buildPhone(m);
  phone.position.set(-0.36, 0, 0.33);
  phone.rotation.y = 0.16;
  anchor.add(phone);

  const hub = buildHub(m);
  hub.position.x = 0.3;
  anchor.add(hub);

  chair.position.z += 0.24;
  chair.position.x += 0.03;
  chair.rotation.y = 0.12;

  const lamp = new THREE.SpotLight(COLORS.lampWarm, 1.2, 2.2, 1.05, 0.85, 2);
  lamp.position.set(0, CARREL.shelfHeight - CARREL.deskHeight - 0.02, CARREL.hutchDepth - 0.04);
  lamp.target.position.set(0, 0, 0.36);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.camera.near = 0.05;
  lamp.shadow.camera.far = 2.5;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.004;
  anchor.add(lamp, lamp.target);

  // Invisible hover target covering the desk and the chair.
  const depth = CARREL.depth + 0.95;
  const hotspot = new THREE.Mesh(
    new THREE.BoxGeometry(CARREL.width * 1.15, 1.5, depth),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hotspot.position.set(0, 0, depth / 2 - 0.1);
  anchor.add(hotspot);

  return { anchor, laptop, display: laptop.display, trackpad: laptop.trackpad, hotspot, chair };
}

function buildRoom(root, m) {
  const H = ROOM.height;
  const X = ROOM.windowWallX;
  const zMin = -8;
  const zMax = 6;
  const plain = { cast: false };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), m.carpet);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1, 0, -1);
  floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), m.ceiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(1, H, -1);
  root.add(ceiling);
  for (let z = zMin + 1.2; z < zMax; z += 2.4) {
    root.add(box(18, 0.22, 0.25, m.ceiling, 1, H - 0.11, z, plain));
  }
  for (let x = -2.4; x <= 5; x += 2.4) {
    for (let z = zMin + 2.4; z < zMax; z += 2.4) {
      root.add(box(0.6, 0.02, 1.2, m.ceilingPanel, x, H - 0.011, z, plain));
    }
  }

  // Window wall: teal piers between tall white-framed windows, marble sills.
  const T = 0.25;
  const sillTop = 0.75;
  const winTop = 3.0;
  const winW = 1.5;
  const wx = X - T / 2;
  const zMid = (zMin + zMax) / 2;
  root.add(box(T, sillTop, zMax - zMin, m.teal, wx, sillTop / 2, zMid));
  root.add(box(T, H - winTop, zMax - zMin, m.teal, wx, (H + winTop) / 2, zMid));
  let edge = zMin;
  for (let zc = -6.3; zc <= 4.3; zc += 2.1) {
    const a = zc - winW / 2;
    root.add(box(T, winTop - sillTop, a - edge, m.teal, wx, (sillTop + winTop) / 2, (edge + a) / 2));
    buildWindow(root, m, X, zc, sillTop, winTop, winW);
    edge = zc + winW / 2;
  }
  root.add(box(T, winTop - sillTop, zMax - edge, m.teal, wx, (sillTop + winTop) / 2, (edge + zMax) / 2));

  // Back and right walls with cream pilasters.
  root.add(box(12, H, 0.2, m.teal, 2.4, H / 2, zMin - 0.1, plain));
  for (const x of [-1.6, 1.2, 4.0]) root.add(box(0.5, H, 0.14, m.cream, x, H / 2, zMin + 0.07, plain));
  root.add(box(0.2, H, zMax - zMin, m.teal, 7, H / 2, zMid, plain));

  // Round cream columns.
  for (const [x, z] of [[3.0, -1.7], [3.0, -5.9], [-0.4, -5.6]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, H, 40), m.cream);
    col.position.set(x, H / 2, z);
    col.castShadow = col.receiveShadow = true;
    root.add(col);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.12, 40), m.cream);
    base.position.set(x, 0.06, z);
    root.add(base);
  }
}

function buildWindow(root, m, X, zc, y0, y1, w) {
  const h = y1 - y0;
  const yc = (y0 + y1) / 2;
  const plain = { cast: false };

  const view = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.night);
  view.rotation.y = Math.PI / 2;
  view.position.set(X - 0.2, yc, zc);
  root.add(view);

  const fx = X - 0.1;
  const f = 0.06;
  root.add(box(0.07, h, f, m.frame, fx, yc, zc - w / 2 + f / 2, plain));
  root.add(box(0.07, h, f, m.frame, fx, yc, zc + w / 2 - f / 2, plain));
  root.add(box(0.07, f, w, m.frame, fx, y1 - f / 2, zc, plain));
  for (const t of [1 / 3, 2 / 3]) root.add(box(0.05, h, 0.035, m.frame, fx, yc, zc - w / 2 + w * t, plain));
  for (const t of [0.3, 0.64]) root.add(box(0.05, 0.035, w, m.frame, fx, y0 + h * t, zc, plain));
  root.add(box(0.36, 0.04, w + 0.12, m.sill, X + 0.06, y0 + 0.02, zc));
}

function buildLights(root) {
  root.add(new THREE.HemisphereLight(0x9ab0cc, 0x27302a, 0.9));

  const moon = new THREE.DirectionalLight(0x8ea6dc, 0.35);
  moon.position.set(-8, 6, 2);
  root.add(moon, moon.target);

  for (const [x, z] of [[-1.2, 0.8], [1.8, -1.0], [-1.2, -3.8], [1.8, 2.6]]) {
    const light = new THREE.PointLight(0xffe6c4, 5, 0, 2);
    light.position.set(x, ROOM.height - 0.3, z);
    root.add(light);
  }
}
