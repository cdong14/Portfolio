import * as THREE from 'three';
import { CARREL } from '../config.js';
import { rng } from './materials.js';
import { box } from './util.js';
import { buildChair } from './chair.js';

/**
 * A double-sided bank of study carrels, like the West Gallery on Grainger's 2nd floor.
 *
 * Bank frame: x runs 0 → count * width, the shared center divider sits at z = 0,
 * the "front" row's desks extend toward +z and the "back" row's toward -z.
 *
 * Returns { group, front: Carrel[], back: Carrel[] } where each Carrel is
 * { anchor, chair, lampOn }. `anchor` is a Group on the desk surface, centered on the
 * back panel, with +z pointing at the person sitting there — put desk props in it.
 */
export function buildCarrelBank({ m, count = 5, lamps = { front: [], back: [] }, seed = 1 }) {
  const {
    width: W,
    depth: D,
    deskHeight: H,
    deskThickness: T,
    panelHeight: P,
    panelThickness: PT,
    hutchDepth: HD,
    shelfHeight: SH,
  } = CARREL;
  const L = count * W;
  const r = rng(seed);
  const group = new THREE.Group();

  // Side panels shared by neighbouring carrels, full height and full depth.
  for (let j = 0; j <= count; j++) {
    const x = j * W;
    group.add(box(PT, P, 2 * D, m.cherry, x, P / 2, 0));
    group.add(box(PT + 0.012, 0.05, 2 * D, m.cherryH, x, 0.34, 0)); // frame rails
    group.add(box(PT + 0.012, 0.05, 2 * D, m.cherryH, x, P - 0.03, 0));
    group.add(box(PT + 0.012, P, 0.05, m.cherry, x, P / 2, D - 0.025)); // front stiles
    group.add(box(PT + 0.012, P, 0.05, m.cherry, x, P / 2, -D + 0.025));
  }
  group.add(box(L, P - 0.08, 0.03, m.cherry, L / 2, 0.08 + (P - 0.08) / 2, 0)); // center divider
  group.add(box(L + PT, 0.03, 2 * HD + 0.02, m.cherryH, L / 2, P + 0.015, 0)); // hutch top

  function buildRow(name, sign) {
    const row = new THREE.Group();
    row.name = name;
    if (sign < 0) {
      row.rotation.y = Math.PI;
      row.position.x = L;
    }
    group.add(row);

    row.add(box(L, T, D, m.laminate, L / 2, H - T / 2, D / 2)); // desk top
    row.add(box(L, 0.07, 0.02, m.cherryH, L / 2, H - T - 0.035, D - 0.02)); // apron
    row.add(box(L, 0.02, HD, m.cherryH, L / 2, SH + 0.01, HD / 2 + 0.015)); // hutch shelf
    row.add(box(L, 0.06, 0.02, m.cherryH, L / 2, SH - 0.01, HD + 0.01)); // shelf fascia

    const lit = lamps[name] ?? [];
    const carrels = [];
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * W;
      const anchor = new THREE.Group();
      anchor.position.set(x, H, 0.015);
      row.add(anchor);

      // Back panel detail: two stiles, two outlets on the right.
      for (const dx of [-0.12, 0.12]) {
        anchor.add(box(0.04, SH - H, 0.008, m.cherry, dx, (SH - H) / 2, 0.004));
      }
      for (const dx of [0.25, 0.35]) {
        anchor.add(box(0.07, 0.045, 0.006, m.outlet, dx, 0.1, 0.003, { cast: false }));
      }

      // Under-shelf lamp strip (just a glowing bar; real light is added for my seat only).
      const lampOn = lit.includes(i);
      anchor.add(
        box(W - 0.16, 0.012, 0.03, lampOn ? m.lampOn : m.lampOff, 0, SH - H - 0.006, HD - 0.03, {
          cast: false,
        }),
      );

      const chair = buildChair(m);
      chair.position.set(x + (r() - 0.5) * 0.08, 0, D + 0.16 + r() * 0.12);
      chair.rotation.y = (r() - 0.5) * 0.16;
      row.add(chair);

      carrels.push({ anchor, chair, lampOn });
    }
    return carrels;
  }

  return { group, front: buildRow('front', 1), back: buildRow('back', -1) };
}
