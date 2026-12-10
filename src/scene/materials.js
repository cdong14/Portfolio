import * as THREE from 'three';
import { COLORS } from '../config.js';

// Seeded RNG so the procedural textures look the same on every load.
export function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function canvasTexture(size, draw, { repeat = [1, 1], rotation = 0, srgb = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (rotation) {
    tex.center.set(0.5, 0.5);
    tex.rotation = rotation;
  }
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Cherry wood, grain running along v.
function drawWood(g, s) {
  const r = rng(7);
  g.fillStyle = '#7a3a20';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 240; i++) {
    const x = r() * s;
    const amp = 2 + r() * 7;
    const freq = 0.004 + r() * 0.02;
    const phase = r() * 6.28;
    g.lineWidth = 0.5 + r() * 3;
    g.strokeStyle =
      r() > 0.5
        ? `rgba(170, 92, 52, ${0.05 + r() * 0.18})`
        : `rgba(66, 24, 10, ${0.08 + r() * 0.22})`;
    g.beginPath();
    for (let y = 0; y <= s; y += 8) {
      const xx = x + Math.sin(y * freq + phase) * amp;
      if (y === 0) g.moveTo(xx, y);
      else g.lineTo(xx, y);
    }
    g.stroke();
  }
}

// Speckled golden-yellow library carpet.
function drawCarpet(g, s) {
  const r = rng(11);
  g.fillStyle = '#b8902c';
  g.fillRect(0, 0, s, s);
  const specks = ['#c9a23a', '#a07a22', '#d6b24c', '#8c6a1c', '#bf9632', '#e0c060'];
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = specks[(r() * specks.length) | 0];
    const d = 1 + r() * 2;
    g.fillRect(r() * s, r() * s, d, d);
  }
}

// Night view out of the window: sky, the brick building across the street, a street lamp glow.
function drawNight(g, s) {
  const r = rng(3);
  const sky = g.createLinearGradient(0, 0, 0, s);
  sky.addColorStop(0, '#060a15');
  sky.addColorStop(0.55, '#111a31');
  sky.addColorStop(1, '#1c253d');
  g.fillStyle = sky;
  g.fillRect(0, 0, s, s);

  g.fillStyle = '#1b1213';
  g.fillRect(0, s * 0.36, s, s * 0.64);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const lit = r() < 0.35;
      g.fillStyle = lit
        ? `rgba(255, ${(185 + r() * 45) | 0}, 120, ${0.55 + r() * 0.45})`
        : 'rgba(38, 44, 66, 0.9)';
      g.fillRect(18 + col * 62, s * 0.41 + row * 54, 30, 36);
    }
  }
  const glow = g.createRadialGradient(s * 0.7, s * 1.02, 4, s * 0.7, s * 1.02, s * 0.5);
  glow.addColorStop(0, 'rgba(255, 176, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 176, 90, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, s, s);
}

// Ribbed knit for the sweater sleeve.
function drawKnit(g, s) {
  g.fillStyle = '#d8d0d1';
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 4) {
    g.fillStyle = 'rgba(110, 96, 100, 0.2)';
    g.fillRect(x, 0, 1.5, s);
  }
}

export function createMaterials() {
  const woodV = canvasTexture(512, drawWood);
  const woodH = canvasTexture(512, drawWood, { rotation: Math.PI / 2 });
  const std = (o) => new THREE.MeshStandardMaterial(o);

  return {
    // library
    cherry: std({ map: woodV, roughness: 0.55 }),
    cherryH: std({ map: woodH, roughness: 0.55 }),
    laminate: std({ color: COLORS.laminate, roughness: 0.75 }),
    floor: std({ map: canvasTexture(512, drawCarpet, { repeat: [12, 12] }), roughness: 1 }),
    teal: std({ color: COLORS.teal, roughness: 0.9 }),
    cream: std({ color: COLORS.cream, roughness: 0.85 }),
    ceiling: std({ color: COLORS.ceiling, roughness: 0.95 }),
    frame: std({ color: 0xecebe6, roughness: 0.55 }),
    sill: std({ color: 0xe8e6e0, roughness: 0.3 }),
    night: new THREE.MeshBasicMaterial({ map: canvasTexture(512, drawNight) }),
    ceilingPanel: new THREE.MeshBasicMaterial({ color: 0xfff1dc }),
    lampOn: new THREE.MeshBasicMaterial({ color: 0xffd7a0 }),
    lampOff: std({ color: 0x6d6760, roughness: 0.6 }),
    outlet: std({ color: 0x151515, roughness: 0.5 }),
    fabric: std({ color: COLORS.burgundy, roughness: 0.95 }),

    // laptop + props
    aluminum: std({ color: 0xc9ccd2, metalness: 0.8, roughness: 0.3 }),
    aluminumDark: std({ color: 0xb2b6bd, metalness: 0.7, roughness: 0.22 }),
    keycap: std({ color: 0x131315, roughness: 0.55 }),
    bezel: std({ color: 0x050607, roughness: 0.3, metalness: 0.3 }),
    phone: std({ color: 0x0c0c0e, roughness: 0.2, metalness: 0.4 }),
    plastic: new THREE.MeshPhysicalMaterial({
      color: 0xe6f0ff,
      transparent: true,
      opacity: 0.3,
      roughness: 0.06,
      clearcoat: 1,
      depthWrite: false,
    }),
    label: std({ color: 0x2456a8, roughness: 0.5 }),
    cap: std({ color: 0xf2f2f2, roughness: 0.5 }),

    // hand
    skin: std({ color: COLORS.skin, roughness: 0.6 }),
    nail: std({ color: 0xf2cfc2, roughness: 0.3 }),
    sleeve: std({ map: canvasTexture(128, drawKnit, { repeat: [6, 2] }), roughness: 1 }),

    // Punches a fully transparent hole in the WebGL canvas so the DOM screen
    // underneath shows through. Depth-tested, so anything in front still covers it.
    screenHole: new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  };
}

// Reflections only on the shiny things, so the room keeps its evening mood.
// The bezel stays faint: up close in full screen a strong reflection reads as a glare streak.
const ENV_INTENSITY = { aluminum: 0.55, aluminumDark: 0.55, bezel: 0.1, phone: 0.35, plastic: 0.35 };

export function applyEnvironment(m, envMap) {
  for (const [key, intensity] of Object.entries(ENV_INTENSITY)) {
    m[key].envMap = envMap;
    m[key].envMapIntensity = intensity;
  }
}
