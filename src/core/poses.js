import * as THREE from 'three';
import { LAPTOP } from '../scene/laptop.js';
import { ROOM } from '../config.js';

/**
 * Camera poses: { position, target, parallax (m of mouse drift), sway (0..1 idle drift) }.
 * They depend on the viewport aspect, so they are functions — call again after resize.
 */
export function createPoses(seat, camera) {
  const seatPos = seat.anchor.getWorldPosition(new THREE.Vector3());
  const displayCenter = seat.display.getWorldPosition(new THREE.Vector3());
  const displayNormal = seat.display.getWorldDirection(new THREE.Vector3());
  const trackpadCenter = seat.laptop.group.localToWorld(seat.trackpad.center.clone());

  // Looking at my carrel from across the aisle, a bit above head height.
  function overview() {
    const target = seatPos.clone().add(new THREE.Vector3(0.1, 0.05, 0.45));
    const stretch = THREE.MathUtils.clamp(1.3 / camera.aspect, 1, 1.35); // back off a bit on tall screens
    const position = target.clone().addScaledVector(new THREE.Vector3(2.4, 1.5, 3.1), stretch);
    position.y = Math.min(position.y, ROOM.height - 0.7); // stay under the ceiling beams
    return { position, target, parallax: 0.16, sway: 1 };
  }

  function intro() {
    const pose = overview();
    pose.position.add(new THREE.Vector3(0.9, 0.35, 1.6)); // stays under the ceiling beams
    return pose;
  }

  // Sitting at the laptop: the screen fills most of the view, the trackpad (and my hand)
  // sits along the bottom edge.
  function focus() {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const tanH = tanV * camera.aspect;
    const target = displayCenter.clone().lerp(trackpadCenter, 0.45);
    const dir = displayNormal.clone().add(new THREE.Vector3(0, 0.55, 0)).normalize();
    const needH = 0.46;
    const needW = LAPTOP.displayWidth * 1.22;
    const dist = Math.max(needH / 2 / tanV, needW / 2 / tanH);
    return { position: target.clone().addScaledVector(dir, dist), target, parallax: 0.004, sway: 0 };
  }

  // Full screen: looking straight at the display from close up, like a person reading it.
  // The display fills ~90% of the view (whichever side is tighter), leaving a sliver of bezel.
  function screen() {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const tanH = tanV * camera.aspect;
    const fill = 0.9;
    const dist = Math.max(
      LAPTOP.displayHeight / fill / 2 / tanV,
      LAPTOP.displayWidth / fill / 2 / tanH,
    );
    return {
      position: displayCenter.clone().addScaledVector(displayNormal, dist),
      target: displayCenter.clone(),
      parallax: 0, // no drift, so the page never slides under the cursor
      sway: 0,
    };
  }

  return { overview, intro, focus, screen };
}
