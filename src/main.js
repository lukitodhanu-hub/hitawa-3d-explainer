import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import timeline from './timeline.json';

// --- DOM Elements ---
const stage = document.getElementById('stage');
const canvas = document.getElementById('webgl-canvas');
const captionBox = document.getElementById('caption-box');
const labelsLayer = document.getElementById('labels-layer');
const hud = document.getElementById('preview-hud');
const btnPlay = document.getElementById('btn-play');
const btnToggleHud = document.getElementById('btn-toggle-hud');
const btnShowHud = document.getElementById('btn-show-hud');
const stagePills = document.getElementById('stage-pills');
const scrubber = document.getElementById('scrubber');
const timeDisplay = document.getElementById('time-display');
const sceneDisplay = document.getElementById('scene-display');
const voiceAudio = document.getElementById('voice-audio');

const WIDTH = 1080;
const HEIGHT = 1920;

function fitStage() {
  if (!stage) return;
  const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  stage.style.transform = `scale(${scale})`;
}
fitStage();
window.addEventListener('resize', fitStage);

// --- Three.js Renderer & Postprocessing ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060a);
scene.fog = new THREE.FogExp2(0x04060a, 0.045);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.1, 100);
camera.position.set(0, 0.5, 8.4);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.48, 0.4, 1.15);
composer.addPass(bloomPass);

// --- 3-Point Dark Studio Lighting ---
const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.35);
keyLight.position.set(4, 6, 5);
scene.add(keyLight);

const rimCyan = new THREE.DirectionalLight(0x38bdf8, 1.9);
rimCyan.position.set(-5, 3, -4);
scene.add(rimCyan);

const rimGold = new THREE.DirectionalLight(0xfbbf24, 1.6);
rimGold.position.set(5, -2, -3);
scene.add(rimGold);

const fillLight = new THREE.AmbientLight(0x1e293b, 0.65);
scene.add(fillLight);

// Subtle dark studio floor reflection disc
const floorGeo = new THREE.CircleGeometry(10, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x050811,
  roughness: 0.25,
  metalness: 0.7,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.4;
scene.add(floor);

// --- Helpers ---
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// --- Stage Groups ---
const cupGroup = new THREE.Group();
const jointGroup = new THREE.Group();
const membraneGroup = new THREE.Group();
const ringsGroup = new THREE.Group();
const pedestalGroup = new THREE.Group();

scene.add(cupGroup, jointGroup, membraneGroup, ringsGroup, pedestalGroup);

// =========================================================
// 1. GLASS CUP OF HITAWA HERBAL GOAT MILK (with Cutaway)
// =========================================================
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xe2f1ff,
  roughness: 0.08,
  metalness: 0.05,
  transmission: 0.9,
  thickness: 0.35,
  ior: 1.5,
  transparent: true,
  opacity: 0.95,
  side: THREE.DoubleSide,
});

const cupOuterFull = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 0.78, 1.9, 48, 1, true),
  glassMat
);
const cupOuterCut = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 0.78, 1.9, 48, 1, true, Math.PI * 0.45, Math.PI * 1.15),
  glassMat
);
const cupRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.95, 0.035, 16, 48),
  glassMat
);
cupRim.rotation.x = Math.PI / 2;
cupRim.position.y = 0.95;

const cupBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.78, 0.75, 0.14, 48),
  glassMat
);
cupBase.position.y = -0.95;

const milkMat = new THREE.MeshPhysicalMaterial({
  color: 0xf5e1b8,
  emissive: 0x3b2608,
  emissiveIntensity: 0.25,
  roughness: 0.22,
  metalness: 0.0,
  clearcoat: 0.5,
  side: THREE.DoubleSide,
});
const milkFull = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.71, 1.48, 48), milkMat);
milkFull.position.y = -0.15;

const milkCut = new THREE.Mesh(
  new THREE.CylinderGeometry(0.86, 0.71, 1.48, 48, 1, false, Math.PI * 0.45, Math.PI * 1.15),
  milkMat
);
milkCut.position.y = -0.15;

cupGroup.add(cupOuterFull, cupOuterCut, cupRim, cupBase, milkFull, milkCut);

// Swirling herbal & calcium particles inside the cup
const cupParticles = [];
const goldOrbMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xf59e0b,
  emissiveIntensity: 2.2,
  roughness: 0.2,
});
const cyanOrbMat = new THREE.MeshStandardMaterial({
  color: 0x7dd3fc,
  emissive: 0x38bdf8,
  emissiveIntensity: 2.4,
  roughness: 0.15,
});

for (let i = 0; i < 64; i++) {
  const isGold = i % 2 === 0;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(isGold ? 0.042 : 0.032, 12, 12),
    isGold ? goldOrbMat : cyanOrbMat
  );
  mesh.userData = {
    angle: (i / 64) * Math.PI * 2 * 3,
    radius: 0.18 + (i % 7) * 0.08,
    yBase: -0.7 + (i / 64) * 1.15,
    speed: 0.8 + (i % 5) * 0.25,
  };
  cupParticles.push(mesh);
  cupGroup.add(mesh);
}

// =========================================================
// 2. 3D HUMAN KNEE JOINT (Femur, Tibia, Cartilage, Pain/Healing)
// =========================================================
function createPorousBoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b99f7d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 256;
    const y = (Math.sin(i * 78.233) * 19341.123 % 1 + 1) % 1 * 256;
    const r = 2 + (i % 7) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(65, 42, 22, 0.58)' : 'rgba(92, 64, 38, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const porousTex = createPorousBoneTexture();
const boneMat = new THREE.MeshPhysicalMaterial({
  color: 0xc2ab8b,
  roughness: 0.72,
  metalness: 0.02,
  clearcoat: 0.12,
  envMapIntensity: 0.3,
});
const bonePorousMat = new THREE.MeshStandardMaterial({
  map: porousTex,
  bumpMap: porousTex,
  bumpScale: 0.08,
  roughness: 0.85,
  metalness: 0.0,
});

const cartilageMat = new THREE.MeshPhysicalMaterial({
  color: 0x7dd3fc,
  emissive: 0x0284c7,
  emissiveIntensity: 0.35,
  roughness: 0.18,
  transmission: 0.4,
  transparent: true,
  opacity: 0.88,
});

const femurGroup = new THREE.Group();
const femurShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 1.4, 32), boneMat);
femurShaft.position.y = 1.1;
const femurCutaway = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.95, 0.25), bonePorousMat);
femurCutaway.position.set(0, 0.85, 0.36);
const femurCondyleL = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 24), boneMat);
femurCondyleL.scale.set(0.95, 0.85, 1.12);
femurCondyleL.position.set(-0.26, 0.42, 0);
const femurCondyleR = femurCondyleL.clone();
femurCondyleR.position.x = 0.26;
const femurCartilage = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 24), cartilageMat);
femurCartilage.scale.set(1.42, 0.42, 1.04);
femurCartilage.position.set(0, 0.25, 0);
femurGroup.add(femurShaft, femurCutaway, femurCondyleL, femurCondyleR, femurCartilage);

const tibiaGroup = new THREE.Group();
const tibiaShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 1.42, 32), boneMat);
tibiaShaft.position.y = -1.1;
const tibiaPlateau = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.46, 0.34, 32), boneMat);
tibiaPlateau.position.y = -0.35;
const tibiaCutaway = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.26), bonePorousMat);
tibiaCutaway.position.set(0, -0.78, 0.36);
const meniscusL = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 16, 32), cartilageMat);
meniscusL.rotation.x = Math.PI / 2;
meniscusL.position.set(-0.25, -0.1, 0);
const meniscusR = meniscusL.clone();
meniscusR.position.x = 0.25;
tibiaGroup.add(tibiaShaft, tibiaPlateau, tibiaCutaway, meniscusL, meniscusR);

// Inflammation / Healing core inside the joint
const painMat = new THREE.MeshStandardMaterial({
  color: 0xff4d4d,
  emissive: 0xff2a2a,
  emissiveIntensity: 2.5,
  transparent: true,
  opacity: 0.75,
});
const painCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), painMat);
painCore.scale.set(1.6, 0.45, 1.1);
painCore.position.y = 0.06;

// Healing calcium & curcumin ions flowing into the joint
const jointParticles = [];
for (let i = 0; i < 48; i++) {
  const isGold = i % 2 === 0;
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 10, 10),
    isGold ? goldOrbMat : cyanOrbMat
  );
  p.userData = {
    phase: (i / 48) * Math.PI * 2,
    yTarget: (Math.random() - 0.5) * 2.1,
    xSide: isGold ? -1 : 1,
    radius: 0.35 + Math.random() * 0.65,
  };
  jointParticles.push(p);
  jointGroup.add(p);
}

jointGroup.add(femurGroup, tibiaGroup, painCore);

// =========================================================
// 3. CELLULAR ABSORPTION MEMBRANE & BLOOD VESSEL (Stage 3)
// =========================================================
const membraneMat = new THREE.MeshPhysicalMaterial({
  color: 0x38bdf8,
  roughness: 0.15,
  transmission: 0.72,
  thickness: 0.3,
  transparent: true,
  opacity: 0.68,
});

// Lipid bilayer grid
for (let x = -4; x <= 4; x++) {
  for (let z = -2; z <= 2; z++) {
    const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), membraneMat);
    headTop.position.set(x * 0.48, 0.25, z * 0.48);
    const headBot = headTop.clone();
    headBot.position.y = -0.25;
    membraneGroup.add(headTop, headBot);
  }
}

// Translucent blood vessel tube below membrane
const vesselMat = new THREE.MeshPhysicalMaterial({
  color: 0x991b1b,
  emissive: 0x450a0a,
  emissiveIntensity: 0.45,
  roughness: 0.2,
  transmission: 0.45,
  transparent: true,
  opacity: 0.78,
  side: THREE.DoubleSide,
});
const vesselCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.2, -1.35, 0.2),
  new THREE.Vector3(-1.0, -1.15, -0.1),
  new THREE.Vector3(1.2, -1.4, 0.15),
  new THREE.Vector3(3.2, -1.25, -0.1),
]);
const vesselMesh = new THREE.Mesh(new THREE.TubeGeometry(vesselCurve, 48, 0.48, 24, false), vesselMat);
membraneGroup.add(vesselMesh);

const absorbParticles = [];
for (let i = 0; i < 56; i++) {
  const isGold = i % 2 === 0;
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 12),
    isGold ? goldOrbMat : cyanOrbMat
  );
  p.userData = {
    offset: i / 56,
    xStart: (Math.random() - 0.5) * 3.2,
    zStart: (Math.random() - 0.5) * 1.4,
  };
  absorbParticles.push(p);
  membraneGroup.add(p);
}

// =========================================================
// 4. ORBITAL ENERGY RINGS & PEDESTAL (Stage 5)
// =========================================================
const ringMatCyan = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x38bdf8,
  emissiveIntensity: 1.9,
});
const ringMatGold = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xfbbf24,
  emissiveIntensity: 1.8,
});

const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.016, 12, 96), ringMatCyan);
ring1.rotation.x = Math.PI * 0.42;
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.014, 12, 96), ringMatGold);
ring2.rotation.x = Math.PI * 0.56;
ring2.rotation.y = 0.25;
ringsGroup.add(ring1, ring2);

const pedestal = new THREE.Mesh(
  new THREE.BoxGeometry(4.2, 0.22, 2.2),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 })
);
pedestal.position.y = -2.15;
const pedestalGlow = new THREE.Mesh(
  new THREE.BoxGeometry(4.24, 0.04, 2.24),
  ringMatCyan
);
pedestalGlow.position.y = -2.05;
pedestalGroup.add(pedestal, pedestalGlow);

// =========================================================
// 5. FLOATING MINIMALIST CALLOUT LABELS
// =========================================================
const calloutDefs = [
  { id: 'lbl-milk', text: 'Temuan: Inflamasi Sendi', gold: true, stage: 'start', pos: new THREE.Vector3(0.75, 0.25, 0.4) },
  { id: 'lbl-herbs', text: 'Sampel: Etawa & Rempah Aktif', gold: true, stage: 'middle_1', pos: new THREE.Vector3(0.0, 0.25, 0.85) },
  { id: 'lbl-absorb', text: 'Uji Serap Partikel Mikro', gold: false, stage: 'middle_2', pos: new THREE.Vector3(0.2, 0.35, 0.5) },
  { id: 'lbl-curcumin', text: 'Kurkumin Redam Radang', gold: true, stage: 'near_end', pos: new THREE.Vector3(-0.55, 0.12, 0.4) },
  { id: 'lbl-calcium', text: 'Kalsium Kunci Tulang', gold: false, stage: 'near_end', pos: new THREE.Vector3(0.45, 0.9, 0.3) },
];

const calloutEls = calloutDefs.map((def) => {
  const el = document.createElement('div');
  el.className = `callout${def.gold ? ' gold' : ''}`;
  el.innerHTML = `<span class="callout-dot"></span><span class="callout-line"></span><span class="callout-text">${def.text}</span>`;
  labelsLayer.appendChild(el);
  return { ...def, el };
});

function updateCallouts(activeStageId, stageProgress) {
  const v = new THREE.Vector3();
  const fade = smoothstep(0.08, 0.22, stageProgress) * (1 - smoothstep(0.82, 0.96, stageProgress));

  for (const item of calloutEls) {
    if (item.stage !== activeStageId) {
      item.el.style.opacity = '0';
      continue;
    }
    v.copy(item.pos).project(camera);
    const sx = (v.x * 0.5 + 0.5) * 100;
    const sy = (-v.y * 0.5 + 0.5) * 100;
    item.el.style.left = `${sx}%`;
    item.el.style.top = `${sy}%`;
    item.el.style.opacity = String(fade.toFixed(3));
  }
}

// =========================================================
// 6. VIRAL CAPTIONS SYNCED TO timeline.json
// =========================================================
const CHUNK_SIZE = 3;
function updateCaptions(t) {
  const words = timeline.words;
  if (!words.length) return;

  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (t >= words[i].start && t <= words[i].end + 0.15) {
      activeIdx = i;
      break;
    }
    if (t < words[i].start) {
      activeIdx = Math.max(0, i - 1);
      break;
    }
  }
  if (activeIdx === -1) activeIdx = words.length - 1;

  const chunkStart = Math.floor(activeIdx / CHUNK_SIZE) * CHUNK_SIZE;
  const chunk = words.slice(chunkStart, chunkStart + CHUNK_SIZE);

  captionBox.innerHTML = chunk
    .map((w, idx) => {
      const globalIdx = chunkStart + idx;
      const isActive = globalIdx === activeIdx && t >= w.start - 0.05 && t <= w.end + 0.25;
      return `<span class="cap-word${isActive ? ' active' : ''}">${w.word}</span>`;
    })
    .join('');
}

// =========================================================
// 7. DETERMINISTIC CHOREOGRAPHY: window.seekTo(seconds)
// =========================================================
function getStageInfo(t) {
  const scenes = timeline.scenes;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (t <= s.end || i === scenes.length - 1) {
      const span = Math.max(0.01, s.end - s.start);
      return { index: i, scene: s, progress: clamp01((t - s.start) / span) };
    }
  }
  return { index: 0, scene: scenes[0], progress: 0 };
}

window.seekTo = function seekTo(seconds) {
  const t = Math.max(0, Math.min(timeline.duration, seconds));
  const { scene: activeScene, progress } = getStageInfo(t);

  const s1 = timeline.scenes[0].end;
  const s2 = timeline.scenes[1].end;
  const s3 = timeline.scenes[2].end;
  const s4 = timeline.scenes[3].end;

  // Stage weights
  const wHook = 1 - smoothstep(s1 - 0.8, s1 + 0.4, t);
  const wCut = smoothstep(s1 - 0.6, s1 + 0.5, t) * (1 - smoothstep(s2 - 0.8, s2 + 0.4, t));
  const wMembrane = smoothstep(s2 - 0.6, s2 + 0.5, t) * (1 - smoothstep(s3 - 0.8, s3 + 0.4, t));
  const wJoint = smoothstep(s3 - 0.6, s3 + 0.5, t) * (1 - smoothstep(s4 - 0.8, s4 + 0.4, t));
  const wEnd = smoothstep(s4 - 0.6, s4 + 0.5, t);

  // --- Visibility & Positioning ---
  cupGroup.visible = wHook + wCut + wEnd > 0.01;
  jointGroup.visible = wHook + wJoint + wEnd > 0.01;
  membraneGroup.visible = wMembrane > 0.01;
  ringsGroup.visible = wEnd > 0.01;
  pedestalGroup.visible = wEnd > 0.01;

  // Cup position & cutaway toggle
  const cupScale = lerp(0.95, 1.32, wCut) * (wEnd > 0.5 ? 0.92 : 1.0);
  cupGroup.scale.setScalar(Math.max(0.001, cupScale * Math.max(wHook, wCut, wEnd)));
  cupGroup.position.set(
    lerp(-1.05, 0.0, wCut) + lerp(0, 1.05, wEnd),
    Math.sin(t * 1.4) * 0.06,
    0
  );
  cupGroup.rotation.y = t * 0.28;

  const isCutaway = wCut > 0.35;
  cupOuterFull.visible = !isCutaway;
  milkFull.visible = !isCutaway;
  cupOuterCut.visible = isCutaway;
  milkCut.visible = isCutaway;

  // Animate cup particles
  for (const p of cupParticles) {
    const { angle, radius, yBase, speed } = p.userData;
    const a = angle + t * speed;
    p.position.set(
      Math.cos(a) * radius,
      yBase + Math.sin(t * 2 + angle) * 0.08,
      Math.sin(a) * radius
    );
    p.visible = isCutaway || wHook > 0.2;
  }

  // Joint position & healing transition
  const jointScale = lerp(0.86, 0.96, wJoint) * (wEnd > 0.5 ? 0.92 : 1.0);
  jointGroup.scale.setScalar(Math.max(0.001, jointScale * Math.max(wHook, wJoint, wEnd)));
  jointGroup.position.set(
    lerp(1.05, 0.0, wJoint) + lerp(0, -1.0, wEnd),
    0.22 * wJoint + Math.sin(t * 1.1 + 1.0) * 0.05,
    0
  );
  jointGroup.rotation.y = lerp(-0.35, 0.25, progress) * 0.6 + Math.sin(t * 0.5) * 0.25;

  // Flexion & healing glow in Stage 4 & 5
  const healFactor = clamp01(smoothstep(s3 + 1.5, s4 + 2.0, t));
  painCore.material.color.setHex(0xff4d4d).lerp(new THREE.Color(0x38bdf8), healFactor);
  painCore.material.emissive.setHex(0xff2a2a).lerp(new THREE.Color(0x0ea5e9), healFactor);
  painCore.material.emissiveIntensity = lerp(2.8, 1.35, healFactor) + Math.sin(t * 5) * 0.3;
  femurGroup.rotation.z = Math.sin(t * 1.5) * 0.06 * healFactor;

  for (const p of jointParticles) {
    const { phase, yTarget, xSide, radius } = p.userData;
    const flow = ((t * 0.45 + phase) % 1);
    p.position.set(
      lerp(xSide * 1.5, xSide * 0.18, flow),
      yTarget + Math.sin(t * 3 + phase) * 0.08,
      Math.cos(phase + t * 2) * radius * (1 - flow * 0.7)
    );
    p.visible = wJoint > 0.1;
  }

  // Membrane animation (Stage 3)
  membraneGroup.scale.setScalar(Math.max(0.001, wMembrane * 0.92));
  membraneGroup.rotation.x = 0.22;
  membraneGroup.rotation.y = Math.sin(t * 0.4) * 0.25;
  for (const p of absorbParticles) {
    const { offset, xStart, zStart } = p.userData;
    const prog = (t * 0.38 + offset) % 1;
    p.position.set(
      lerp(xStart, xStart + 1.6, smoothstep(0.55, 1.0, prog)),
      lerp(1.4, -1.3, prog),
      zStart * (1 - prog * 0.6)
    );
  }

  // Rings & Pedestal (Stage 5)
  ringsGroup.scale.setScalar(Math.max(0.001, wEnd));
  ring1.rotation.z = t * 0.65;
  ring2.rotation.z = -t * 0.48;
  pedestalGroup.scale.setScalar(Math.max(0.001, wEnd));

  // Camera Choreography
  const camZ = lerp(8.3, 6.4, wCut) + wJoint * 0.15 + wEnd * 0.5;
  camera.position.set(Math.sin(t * 0.35) * 0.22, 0.32 + Math.cos(t * 0.4) * 0.08, camZ);
  camera.lookAt(0, 0, 0);

  // Update HTML Overlays
  updateCaptions(t);
  updateCallouts(activeScene.id, progress);

  // Update HUD
  scrubber.value = String(t);
  timeDisplay.textContent = `${t.toFixed(1)}s / ${timeline.duration.toFixed(1)}s`;
  sceneDisplay.textContent = `Stage: ${activeScene.title}`;
  if (stagePills) {
    for (const pill of stagePills.children) {
      pill.classList.toggle('active', pill.dataset.sceneId === activeScene.id);
    }
  }

  composer.render();
};

// =========================================================
// 8. INTERACTIVE PREVIEW PLAYBACK & HUD CONTROLS
// =========================================================
scrubber.max = String(timeline.duration);

let isPlaying = false;
let currentTime = 0;
let lastRaf = 0;

if (stagePills) {
  timeline.scenes.forEach((sc, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-pill';
    btn.dataset.sceneId = sc.id;
    btn.textContent = `${idx + 1}. ${sc.title}`;
    btn.addEventListener('click', () => {
      currentTime = sc.start + 0.05;
      voiceAudio.currentTime = currentTime;
      window.seekTo(currentTime);
    });
    stagePills.appendChild(btn);
  });
}

function toggleHud(forceHide) {
  const hide = typeof forceHide === 'boolean' ? forceHide : !hud.classList.contains('hidden');
  hud.classList.toggle('hidden', hide);
  if (btnShowHud) btnShowHud.classList.toggle('hidden', !hide);
}

function tick(now) {
  if (!isPlaying) return;
  const dt = (now - lastRaf) / 1000;
  lastRaf = now;
  currentTime += dt;
  if (currentTime >= timeline.duration) {
    currentTime = 0;
    isPlaying = false;
    btnPlay.textContent = '▶ Play';
    voiceAudio.pause();
    voiceAudio.currentTime = 0;
  }
  window.seekTo(currentTime);
  if (isPlaying) requestAnimationFrame(tick);
}

btnPlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  if (isPlaying) {
    btnPlay.textContent = '⏸ Pause';
    voiceAudio.currentTime = currentTime;
    voiceAudio.play().catch(() => {});
    lastRaf = performance.now();
    requestAnimationFrame(tick);
  } else {
    btnPlay.textContent = '▶ Play';
    voiceAudio.pause();
  }
});

scrubber.addEventListener('input', () => {
  currentTime = parseFloat(scrubber.value);
  voiceAudio.currentTime = currentTime;
  window.seekTo(currentTime);
});

if (btnToggleHud) btnToggleHud.addEventListener('click', () => toggleHud(true));
if (btnShowHud) btnShowHud.addEventListener('click', () => toggleHud(false));

window.addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') {
    toggleHud();
  }
});

// Initial render at t = 0
window.seekTo(0);
