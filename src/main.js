import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COLORS } from './config.js';
import { createMaterials, applyEnvironment } from './scene/materials.js';
import { buildLibrary } from './scene/library.js';
import { LAPTOP } from './scene/laptop.js';
import { Hand } from './scene/hand.js';
import { ScreenLayer } from './core/screenLayer.js';
import { CameraRig } from './core/cameraRig.js';
import { createPoses } from './core/poses.js';
import { Interaction } from './core/interaction.js';
import { Hud } from './core/hud.js';

// ---- renderer / scene / camera
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.background);
scene.fog = new THREE.Fog(COLORS.background, 8, 20);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 60);

// ---- world
const materials = createMaterials();
const pmrem = new THREE.PMREMGenerator(renderer);
applyEnvironment(materials, pmrem.fromScene(new RoomEnvironment(), 0.04).texture);

const { root, seat } = buildLibrary(materials);
scene.add(root);

const hand = new Hand(materials, seat.trackpad);
seat.laptop.group.add(hand.root);

const screen = new ScreenLayer({
  container: document.getElementById('css-layer'),
  display: seat.display,
  displayWidth: LAPTOP.displayWidth,
  displayHeight: LAPTOP.displayHeight,
});

// ---- camera + interaction
const rig = new CameraRig(camera);
const poses = createPoses(seat, camera);
const hud = new Hud();
const interaction = new Interaction({ camera, rig, poses, seat, hand, screen, hud });

// Keep roughly the same horizontal field of view on tall (phone) screens.
const BASE_FOV = 40;
function fovFor(aspect) {
  if (aspect >= 1.2) return BASE_FOV;
  const tan = (Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * 1.2) / aspect;
  return Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(tan)));
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  screen.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = fovFor(camera.aspect);
  camera.updateProjectionMatrix();
  interaction.onResize();
}
window.addEventListener('resize', resize);
resize();

// Dev hooks:
//   ?view=overview | focus | screen   skip the intro and start at that view
//   ?sim=u,v                       freeze zoomed in, with the hand at (u, v) on the screen
const params = new URLSearchParams(window.location.search);
if (params.has('sim')) {
  const [u, v] = params.get('sim').split(',').map(Number);
  interaction.simulate({ u, v });
} else if (params.get('view') === 'focus') {
  interaction.toFocus({ immediate: true });
} else if (params.get('view') === 'screen') {
  interaction.toScreen({ immediate: true });
} else if (params.get('view') === 'overview') {
  rig.jump(poses.overview());
} else {
  rig.jump(poses.intro());
  rig.goTo(poses.overview(), 2.4);
}
interaction.bind();

// Handy from the browser console while building content.
window.__app = { scene, camera, rig, interaction, seat, hand, screen };

// ---- loop
const loader = document.getElementById('loader');
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  interaction.update(dt);
  rig.update(dt);
  renderer.render(scene, camera);
  screen.render(camera);
  loader.classList.add('done');
});
