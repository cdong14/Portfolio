import * as THREE from 'three';

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Moves the camera between poses with an eased tween, plus mouse parallax and idle sway. */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.from = { pos: new THREE.Vector3(), look: new THREE.Vector3(), parallax: 0, sway: 0 };
    this.to = { pos: new THREE.Vector3(), look: new THREE.Vector3(), parallax: 0, sway: 0 };
    this.t = 1;
    this.duration = 1;

    this.pointer = new THREE.Vector2();
    this.smoothed = new THREE.Vector2();
    this.parallax = 0; // m of camera drift at the screen edge
    this.sway = 0; // 0..1 idle drift
    this.time = 0;

    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
  }

  /** 0 → 1 over the current move (eased). */
  get progress() {
    return easeInOut(this.t);
  }

  jump(pose) {
    this.pos.copy(pose.position);
    this.look.copy(pose.target);
    this.to.pos.copy(pose.position);
    this.to.look.copy(pose.target);
    this.t = 1;
    this.parallax = this.to.parallax = pose.parallax;
    this.sway = this.to.sway = pose.sway;
  }

  goTo(pose, duration = 1.4) {
    this.from.pos.copy(this.pos);
    this.from.look.copy(this.look);
    this.from.parallax = this.parallax;
    this.from.sway = this.sway;
    this.to.pos.copy(pose.position);
    this.to.look.copy(pose.target);
    this.to.parallax = pose.parallax;
    this.to.sway = pose.sway;
    this.t = 0;
    this.duration = duration;
  }

  /** Change the destination without restarting the move (used on resize). */
  retarget(pose) {
    this.to.pos.copy(pose.position);
    this.to.look.copy(pose.target);
    if (this.t >= 1) {
      this.pos.copy(pose.position);
      this.look.copy(pose.target);
    }
  }

  /** Pointer in NDC (-1..1). */
  setPointer(x, y) {
    this.pointer.set(x, y);
  }

  update(dt) {
    this.time += dt;
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.duration);
      const k = easeInOut(this.t);
      this.pos.lerpVectors(this.from.pos, this.to.pos, k);
      this.look.lerpVectors(this.from.look, this.to.look, k);
      // Blended with the move so they land exactly on the pose's values (0 in full screen,
      // where any drift would slide the page under the cursor).
      this.parallax = THREE.MathUtils.lerp(this.from.parallax, this.to.parallax, k);
      this.sway = THREE.MathUtils.lerp(this.from.sway, this.to.sway, k);
    }

    this.smoothed.lerp(this.pointer, 1 - Math.exp(-dt * 4));

    const cam = this.camera;
    cam.position.copy(this.pos);
    cam.lookAt(this.look);
    this._right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    this._up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const swayX = Math.sin(this.time * 0.31) * 0.05 * this.sway;
    const swayY = Math.sin(this.time * 0.43) * 0.03 * this.sway;
    cam.position
      .addScaledVector(this._right, this.smoothed.x * this.parallax + swayX)
      .addScaledVector(this._up, this.smoothed.y * this.parallax * 0.6 + swayY);
    cam.lookAt(this.look);
  }
}
