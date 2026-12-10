import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

// CSS 3D gets imprecise at tiny scales, so the DOM layer works in millimeters
// (scene × 1000). Scaling the whole world and camera uniformly leaves the projection unchanged.
const K = 1000;

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

/**
 * The laptop screen: an iframe of a real web page (screen/index.html) glued onto the
 * display. It lives under the WebGL canvas and shows through the display's transparent
 * "hole". While zoomed in it takes real mouse and keyboard input.
 */
export class ScreenLayer {
  constructor({ container, display, displayWidth, displayHeight, src = 'screen/index.html', pxWidth = 1000 }) {
    this.display = display;
    this.pxWidth = pxWidth;
    this.pxHeight = Math.round((pxWidth * displayHeight) / displayWidth);
    this.unitScale = (displayWidth * K) / pxWidth;

    this.renderer = new CSS3DRenderer();
    container.appendChild(this.renderer.domElement);

    this.element = document.createElement('div');
    this.element.className = 'screen';
    this.element.style.width = `${this.pxWidth}px`;
    this.element.style.height = `${this.pxHeight}px`;

    this.mode = 'off';
    this.frame = document.createElement('iframe');
    this.frame.className = 'screen-frame';
    this.frame.title = 'Laptop screen';
    this.frame.src = src;
    this.frame.addEventListener('load', () => this.setMode(this.mode));
    this.element.append(this.frame);

    this.object = new CSS3DObject(this.element);
    this.scene = new THREE.Scene();
    this.scene.add(this.object);
    this.camera = new THREE.PerspectiveCamera();
  }

  setSize(width, height) {
    this.renderer.setSize(width, height);
  }

  /**
   * 'off' (overview: the scene needs the pointer), 'desk' or 'screen' (full screen).
   * Also written to the page as <html data-mode> so it can adapt, e.g. a live site
   * embedded in the page only takes input in full screen.
   */
  setMode(mode) {
    this.mode = mode;
    this.element.classList.toggle('live', mode !== 'off');
    if (mode === 'off' && document.activeElement === this.frame) this.frame.blur();
    try {
      this.frame.contentDocument.documentElement.dataset.mode = mode;
    } catch {
      // not loaded yet (the load handler applies it) or navigated to another origin
    }
  }

  /**
   * Pointer events inside the iframe never reach the parent window, so forward them.
   * The frame's viewport is the screen, so its client coordinates map straight to display UVs.
   * `click()` returns true to swallow the click before the page sees it.
   * @param {{ move(u: number, v: number): void, down(): void, up(): void, click(): boolean, escape(): void }} on
   */
  forwardInput(on) {
    const attach = () => {
      let win;
      try {
        win = this.frame.contentWindow;
        win.document; // throws if the frame navigated to another origin
      } catch {
        return;
      }
      const uv = (e) => [e.clientX / this.pxWidth, 1 - e.clientY / this.pxHeight];
      win.addEventListener('pointermove', (e) => on.move(...uv(e)));
      win.addEventListener('pointerdown', (e) => {
        on.move(...uv(e));
        if (e.button === 0) on.down();
      });
      win.addEventListener('pointerup', () => on.up());
      win.addEventListener('pointercancel', () => on.up());
      win.addEventListener('blur', () => on.up());
      win.addEventListener('keydown', (e) => e.key === 'Escape' && on.escape());
      win.addEventListener(
        'click',
        (e) => {
          if (!on.click()) return;
          e.preventDefault(); // don't follow the link under the cursor
          e.stopPropagation();
        },
        true,
      );
    };
    this.frame.addEventListener('load', attach);
  }

  render(camera) {
    const c = this.camera;
    if (c.fov !== camera.fov || c.aspect !== camera.aspect) {
      c.fov = camera.fov;
      c.aspect = camera.aspect;
      c.near = camera.near * K;
      c.far = camera.far * K;
      c.updateProjectionMatrix();
    }
    camera.matrixWorld.decompose(_p, _q, _s);
    c.position.copy(_p).multiplyScalar(K);
    c.quaternion.copy(_q);
    c.updateMatrixWorld();

    this.display.matrixWorld.decompose(_p, _q, _s);
    this.object.position.copy(_p).multiplyScalar(K);
    this.object.quaternion.copy(_q);
    this.object.scale.setScalar(this.unitScale * _s.x);

    this.renderer.render(this.scene, c);
  }
}
