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
 *            hover my seat              click the screen
 * overview ───────────────▶ focus ─────────────────────▶ screen
 *          ◀───────────────       ◀─────────────────────
 *        leave the laptop / Esc     Esc / exit button / click outside
 *
 * focus: sitting at the desk. The screen page reacts to hover, the hand on the trackpad
 *        follows the mouse, and a click zooms in instead of reaching the page.
 * screen: the display fills the view and the page works normally.
 *
 * The page is an iframe, so its pointer events never reach this window; ScreenLayer
 * forwards them here.
 */
export class Interaction {
  constructor({ camera, rig, poses, seat, hand, screen, hud }) {
    Object.assign(this, { camera, rig, poses, seat, hand, screen, hud });
    this.state = 'overview';
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hasPointer = false;
    this.screenPointer = null; // display UV while the pointer is inside the screen's iframe
    this.hoverTime = 0;
    this.outsideTime = 0;
    this.focusAge = 0;
    this.armed = true; // re-armed once the pointer leaves the seat after a zoom-out
    this.moved = false; // pointer moved since the last zoom-out
    this.pressed = false;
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
    // Clicking into the screen moves focus to the iframe, which blurs this window. Not a release.
    window.addEventListener('blur', () =>
      setTimeout(() => document.activeElement !== this.screen.frame && this.release()),
    );
    document.documentElement.addEventListener('pointerleave', () => (this.hasPointer = false));
    window.addEventListener('keydown', (e) => e.key === 'Escape' && this.back());

    this.screen.forwardInput({
      move: (u, v) => this.setScreenPointer(u, v),
      down: () => (this.pressed = true),
      up: () => this.release(),
      click: () => this.state === 'focus' && (this.toScreen(), true),
      escape: () => this.back(),
    });
    this.hud.onExit(() => this.state === 'screen' && this.toFocus());
  }

  setPointer(e) {
    this.screenPointer = null; // the parent window only gets events outside the iframe
    this.moved = true;
    this.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.hasPointer = true;
    this.rig.setPointer(this.ndc.x, this.ndc.y);
  }

  setScreenPointer(u, v) {
    this.screenPointer = (this.screenPointer ?? new THREE.Vector2()).set(u, v);
    this.hasPointer = true;
    // Keep the NDC pointer in sync too: camera parallax, the hint tag, and the hover test
    // after a zoom-out.
    this._hit.set((u - 0.5) * LAPTOP.displayWidth, (v - 0.5) * LAPTOP.displayHeight, 0);
    this.seat.display.localToWorld(this._hit).project(this.camera);
    this.ndc.set(this._hit.x, this._hit.y);
    this.rig.setPointer(this.ndc.x, this.ndc.y);
  }

  // Presses on the screen itself go to the iframe; this only sees presses around it.
  onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.setPointer(e);
    if (this.state === 'overview') {
      if (this.overSeat()) this.toFocus(); // click / tap also works (no hover on touch)
      return;
    }
    if (this.state === 'screen') {
      // The page covers the display, so this press landed outside it (or on the exit button).
      this.toFocus();
      return;
    }
    const uv = this.screenUV();
    if (!uv) return;
    if (onScreen(uv)) this.toScreen(); // the page hasn't loaded yet
    else if (!nearLaptop(uv) && this.focusAge > GRACE) this.toOverview();
  }

  release() {
    this.pressed = false;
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

  // ---------- state changes

  toFocus({ immediate = false } = {}) {
    const fromOverview = this.state === 'overview';
    this.state = 'focus';
    this.focusAge = 0;
    this.outsideTime = 0;
    this.hoverTime = 0;
    document.body.style.cursor = '';
    this.screen.setMode('desk');
    this.hud.showExit(false);
    if (fromOverview) this.hand.setTargetUV(0.5, 0.5);
    if (immediate) this.rig.jump(this.poses.focus());
    else this.rig.goTo(this.poses.focus(), fromOverview ? 1.5 : 1.0);
  }

  toScreen({ immediate = false } = {}) {
    if (this.state === 'screen') return;
    if (this.state === 'overview') this.toFocus({ immediate: true });
    this.state = 'screen';
    this.screen.setMode('screen');
    this.release();
    this.hud.hideHint();
    this.hud.showExit(true);
    if (immediate) this.rig.jump(this.poses.screen());
    else this.rig.goTo(this.poses.screen(), 1.0);
  }

  toOverview() {
    if (this.state === 'overview' || this.simulated) return;
    this.state = 'overview';
    this.armed = false;
    this.moved = false;
    this.release();
    this.screenPointer = null;
    this.screen.setMode('off');
    this.hud.hideHint();
    this.hud.showExit(false);
    this.rig.goTo(this.poses.overview(), 1.3);
  }

  /** Esc: one step back out. */
  back() {
    if (this.state === 'screen') this.toFocus();
    else this.toOverview();
  }

  onResize() {
    this.rig.retarget(this.poses[this.state]());
  }

  /** Dev/testing: freeze in focus with the hand at screen UV (u, v). */
  simulate({ u = 0.5, v = 0.5 }) {
    this.simulated = true;
    this.toFocus({ immediate: true });
    this.hand.setTargetUV(u, v);
    this.hand.tip.copy(this.hand.target);
    this.hand.presence = 1;
  }

  // ---------- per frame

  update(dt) {
    if (!this.simulated) {
      if (this.state === 'overview') this.updateOverview(dt);
      else if (this.state === 'focus') this.updateFocus(dt);
      else this.updateScreen();
    }
    this.hand.update(dt, {
      pressed: this.pressed,
      visible: this.state !== 'overview' && this.rig.progress > 0.6,
    });
  }

  updateOverview(dt) {
    const over = this.hasPointer && this.overSeat();
    // Re-arm only when the pointer itself moves off the seat. While the camera pulls back,
    // a still pointer sweeps across the scene and could land on the seat again.
    if (!over && this.moved) this.armed = true;
    this.hoverTime = over && this.armed ? this.hoverTime + dt : 0;
    const cursor = over ? 'pointer' : '';
    if (document.body.style.cursor !== cursor) document.body.style.cursor = cursor;
    if (this.hoverTime > DWELL_IN) this.toFocus();
  }

  updateFocus(dt) {
    this.focusAge += dt;
    const uv = this.screenPointer ?? (this.hasPointer ? this.screenUV() : null);
    const hovering = !!this.screenPointer && onScreen(uv) && !this.pressed && this.rig.progress >= 1;
    if (hovering) {
      this.hud.showHint(((this.ndc.x + 1) / 2) * window.innerWidth, ((1 - this.ndc.y) / 2) * window.innerHeight);
    } else {
      this.hud.hideHint();
    }
    if (!uv) {
      this.outsideTime = 0;
      return;
    }
    // While pressed (dragging out of the screen) the hand stays pinned to the nearest edge.
    if (onScreen(uv) || this.pressed) this.hand.setTargetUV(clamp01(uv.x), clamp01(uv.y));
    const away = !this.pressed && !nearLaptop(uv) && this.focusAge > GRACE;
    this.outsideTime = away ? this.outsideTime + dt : 0;
    if (this.outsideTime > DWELL_OUT) this.toOverview();
  }

  // Full screen: the hand is out of view but keeps following, so it's in place on the way back.
  updateScreen() {
    const uv = this.screenPointer;
    if (uv && (onScreen(uv) || this.pressed)) this.hand.setTargetUV(clamp01(uv.x), clamp01(uv.y));
  }
}
