import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

// CSS 3D gets imprecise at tiny scales, so the DOM layer works in millimeters
// (scene × 1000). Scaling the whole world and camera uniformly leaves the projection unchanged.
const K = 1000;

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();

/**
 * A real DOM element glued onto the laptop display. It lives under the WebGL canvas
 * and shows through the display's transparent "hole", so it can later hold any HTML
 * (pages, an iframe, ...) with native mouse and keyboard input.
 */
export class ScreenLayer {
  constructor({ container, display, displayWidth, displayHeight, pxWidth = 1440 }) {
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

    /** Empty for now — mount screen content here. */
    this.desktop = document.createElement('div');
    this.desktop.className = 'desktop';
    this.selection = document.createElement('div');
    this.selection.className = 'selection';
    this.element.append(this.desktop, this.selection);

    this.object = new CSS3DObject(this.element);
    this.scene = new THREE.Scene();
    this.scene.add(this.object);
    this.camera = new THREE.PerspectiveCamera();
  }

  setSize(width, height) {
    this.renderer.setSize(width, height);
  }

  /** a, b: display UVs (u right, v up, 0..1). */
  showSelection(a, b) {
    const s = this.selection.style;
    s.display = 'block';
    s.left = `${Math.min(a.x, b.x) * this.pxWidth}px`;
    s.top = `${(1 - Math.max(a.y, b.y)) * this.pxHeight}px`;
    s.width = `${Math.abs(a.x - b.x) * this.pxWidth}px`;
    s.height = `${Math.abs(a.y - b.y) * this.pxHeight}px`;
  }

  hideSelection() {
    this.selection.style.display = 'none';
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
