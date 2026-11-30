import * as THREE from 'three';
import { LAPTOP } from '../scene/laptop.js';

const DWELL_IN = 0.18; // s hovering my seat before zooming in
const DWELL_OUT = 0.45; // s away from the laptop before zooming out
const GRACE = 1.0; // s after zooming in during which we never zoom out

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const onScreen = (uv) => uv.x >= 0 && uv.x <= 1 && uv.y >= 0 && uv.y <= 1;
// "Still at the laptop": the display plus a margin, and the keyboard area below it.
const nearLaptop = (uv) => uv.x > -0.12 && uv.x < 1.12 && uv.y > -0.6 && uv.y < 1.1;

/**
 * overview ──(hover my seat)──▶ focus ──(pointer leaves the laptop / Esc)──▶ overview
 *
 * In focus, the pointer position on the display drives the hand on the trackpad, and
 * pressing + dragging draws a selection rectangle on the (empty) desktop.
 */
export class Interaction {
  constructor({ camera, rig, poses, seat, hand, screen }) {
    Object.assign(this, { camera, rig, poses, seat, hand, screen });
    this.state = 'overview';
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hasPointer = false;
    this.hoverTime = 0;
    this.outsideTime = 0;
    this.focusAge = 0;
    this.armed = true; // re-armed once the pointer leaves the seat after a zoom-out
    this.pressed = false;
    this.dragFrom = null;
    this.simulated = false;

    this.uv = new THREE.Vector2();
    this._plane = new THREE.Plane();
    this._hit = new THREE.Vector3();
    this._normal = new THREE.Vector3();
    this._center = new THREE.Vector3();
  }

  bind() {
    window.addEventListener('pointermove', (e) => this.setPointer(e));
    window.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointerup', () => this.release());
    window.addEventListener('pointercancel', () => this.release());
    window.addEventListener('blur', () => this.release());
    document.documentElement.addEventListener('pointerleave', () => (this.hasPointer = false));
    window.addEventListener('keydown', (e) => e.key === 'Escape' && this.toOverview());
  }

  setPointer(e) {
    this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.hasPointer = true;
    this.rig.setPointer(this.ndc.x, this.ndc.y);
  }

  onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.setPointer(e);
    if (this.state === 'overview') {
      if (this.overSeat()) this.toFocus(); // click / tap also works (no hover on touch)
      return;
    }
    const uv = this.screenUV();
    if (!uv) return;
    if (onScreen(uv)) {
      e.preventDefault();
      this.pressed = true;
      this.dragFrom = uv.clone();
    } else if (!nearLaptop(uv) && this.focusAge > GRACE) {
      this.toOverview();
    }
  }

  release() {
    this.pressed = false;
    this.dragFrom = null;
    this.screen.hideSelection();
  }

  overSeat() {
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.intersectObject(this.seat.hotspot, false).length > 0;
  }

  /** Pointer on the display's plane, in display UVs (u right, v up; 0..1 on the display). */
  screenUV() {
    const d = this.seat.display;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    d.getWorldDirection(this._normal);
    d.getWorldPosition(this._center);
    this._plane.setFromNormalAndCoplanarPoint(this._normal, this._center);
    if (!this.raycaster.ray.intersectPlane(this._plane, this._hit)) return null;
    d.worldToLocal(this._hit);
    return this.uv.set(this._hit.x / LAPTOP.displayWidth + 0.5, this._hit.y / LAPTOP.displayHeight + 0.5);
  }

  toFocus({ immediate = false } = {}) {
    this.state = 'focus';
    this.focusAge = 0;
    this.outsideTime = 0;
    this.hoverTime = 0;
    document.body.style.cursor = '';
    this.hand.setTargetUV(0.5, 0.5);
    if (immediate) this.rig.jump(this.poses.focus());
    else this.rig.goTo(this.poses.focus(), 1.5);
  }

  toOverview() {
    if (this.state === 'overview' || this.simulated) return;
    this.state = 'overview';
    this.armed = false;
    this.release();
    this.rig.goTo(this.poses.overview(), 1.3);
  }

  onResize() {
    this.rig.retarget(this.state === 'focus' ? this.poses.focus() : this.poses.overview());
  }

  /** Dev/testing: freeze in focus with a fake pointer at (u, v), optionally dragging from `from`. */
  simulate({ u = 0.5, v = 0.5, from = null }) {
    this.simulated = true;
    this.toFocus({ immediate: true });
    this.hand.setTargetUV(u, v);
    this.hand.tip.copy(this.hand.target);
    this.hand.presence = 1;
    this.pressed = !!from;
    if (from) this.screen.showSelection(new THREE.Vector2(...from), new THREE.Vector2(u, v));
  }

  update(dt) {
    if (!this.simulated) {
      if (this.state === 'overview') this.updateOverview(dt);
      else this.updateFocus(dt);
    }
    this.hand.update(dt, {
      pressed: this.pressed,
      visible: this.state === 'focus' && this.rig.progress > 0.6,
    });
  }

  updateOverview(dt) {
    const over = this.hasPointer && this.overSeat();
    if (!over) this.armed = true;
    this.hoverTime = over && this.armed ? this.hoverTime + dt : 0;
    const cursor = over ? 'pointer' : '';
    if (document.body.style.cursor !== cursor) document.body.style.cursor = cursor;
    if (this.hoverTime > DWELL_IN) this.toFocus();
  }

  updateFocus(dt) {
    this.focusAge += dt;
    const uv = this.hasPointer ? this.screenUV() : null;
    if (!uv) {
      this.outsideTime = 0;
      return;
    }
    if (onScreen(uv) || this.pressed) this.hand.setTargetUV(clamp01(uv.x), clamp01(uv.y));
    if (this.pressed && this.dragFrom) {
      this.screen.showSelection(this.dragFrom, new THREE.Vector2(clamp01(uv.x), clamp01(uv.y)));
    }
    const away = !this.pressed && !nearLaptop(uv) && this.focusAge > GRACE;
    this.outsideTime = away ? this.outsideTime + dt : 0;
    if (this.outsideTime > DWELL_OUT) this.toOverview();
  }
}
