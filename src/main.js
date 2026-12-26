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
renderer.toneMappingExposure = 0.96;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04060a);
scene.fog = new THREE.FogExp2(0x04060a, 0.042);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.1, 100);
camera.position.set(0, 0.45, 8.2);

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

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(10, 64),
  new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.25, metalness: 0.7 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.45;
scene.add(floor);

// --- Helpers ---
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

function sceneEnvelope(scenes, idx, t, fadeDur = 0.35) {
  const s = scenes[idx];
  if (!s) return 0;
  const fin = idx === 0 ? 1 : smoothstep(s.start - fadeDur, s.start + fadeDur, t);
  const fout = idx === scenes.length - 1 ? 1 : 1 - smoothstep(s.end - fadeDur, s.end + fadeDur, t);
  return fin * fout;
}

// --- Shared Materials ---
const goldOrbMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xf59e0b,
  emissiveIntensity: 2.3,
  roughness: 0.2,
});
const cyanOrbMat = new THREE.MeshStandardMaterial({
  color: 0x7dd3fc,
  emissive: 0x38bdf8,
  emissiveIntensity: 2.4,
  roughness: 0.15,
});
const redSparkMat = new THREE.MeshStandardMaterial({
  color: 0xff6b6b,
  emissive: 0xff2222,
  emissiveIntensity: 2.6,
  roughness: 0.2,
});

// --- Scene Groups ---
const cupGroup = new THREE.Group();
const jointGroup = new THREE.Group();
const ingredientsGroup = new THREE.Group();
const compareGroup = new THREE.Group();
const membraneGroup = new THREE.Group();
const shieldGroup = new THREE.Group();
const ringsGroup = new THREE.Group();
const pedestalGroup = new THREE.Group();

scene.add(
  cupGroup,
  jointGroup,
  ingredientsGroup,
  compareGroup,
  membraneGroup,
  shieldGroup,
  ringsGroup,
  pedestalGroup
);

// =========================================================
// 1. HITAWA GLASS CUP + LASER CUTAWAY + SWIRLING PARTICLES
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
const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 16, 48), glassMat);
cupRim.rotation.x = Math.PI / 2;
cupRim.position.y = 0.95;

const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.75, 0.14, 48), glassMat);
cupBase.position.y = -0.95;

const milkMat = new THREE.MeshPhysicalMaterial({
  color: 0xf5e1b8,
  emissive: 0x3b2608,
  emissiveIntensity: 0.25,
  roughness: 0.22,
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

// Cyan laser slicer ring for Scene 3
const cutLaser = new THREE.Mesh(
  new THREE.TorusGeometry(1.12, 0.018, 12, 64),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.8 })
);
cutLaser.rotation.x = Math.PI / 2;
cupGroup.add(cupOuterFull, cupOuterCut, cupRim, cupBase, milkFull, milkCut, cutLaser);

const cupParticles = [];
for (let i = 0; i < 64; i++) {
  const isGold = i % 2 === 0;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(isGold ? 0.044 : 0.034, 12, 12),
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
// 2. 6 INGREDIENT NODES ORBITING CUP (Scene 5)
// =========================================================
const ingredientSpecs = [
  { id: 'etawa', color: 0xe0f2fe, emissive: 0x38bdf8, geo: new THREE.SphereGeometry(0.2, 24, 24) },
  { id: 'jahe', color: 0xfca5a5, emissive: 0xef4444, geo: new THREE.IcosahedronGeometry(0.2, 1) },
  { id: 'kunyit', color: 0xfde047, emissive: 0xf59e0b, geo: new THREE.OctahedronGeometry(0.21, 0) },
  { id: 'temulawak', color: 0xfbbf24, emissive: 0xd97706, geo: new THREE.DodecahedronGeometry(0.2, 0) },
  { id: 'kayumanis', color: 0xd97706, emissive: 0x92400e, geo: new THREE.CylinderGeometry(0.1, 0.1, 0.42, 16) },
  { id: 'madu', color: 0xfef08a, emissive: 0xf59e0b, geo: new THREE.SphereGeometry(0.19, 24, 24) },
];

const ingredientMeshes = ingredientSpecs.map((spec, idx) => {
  const mat = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: 0.8,
    roughness: 0.25,
    metalness: 0.15,
  });
  const mesh = new THREE.Mesh(spec.geo, mat);
  if (spec.id === 'madu') mesh.scale.set(0.85, 1.25, 0.85);
  if (spec.id === 'kayumanis') mesh.rotation.z = 0.45;
  mesh.userData = { id: spec.id, idx };
  ingredientsGroup.add(mesh);
  return mesh;
});

// =========================================================
// 3. 3D KNEE JOINT + FORENSIC SCANNER + EROSION + LOCK IONS
// =========================================================
function createPorousBoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b99f7d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 256;
    const y = ((Math.sin(i * 78.233) * 19341.123) % 1 + 1) % 1 * 256;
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

const painCore = new THREE.Mesh(
  new THREE.SphereGeometry(0.32, 24, 24),
  new THREE.MeshStandardMaterial({
    color: 0xff4d4d,
    emissive: 0xff2a2a,
    emissiveIntensity: 2.5,
    transparent: true,
    opacity: 0.78,
  })
);
painCore.scale.set(1.6, 0.45, 1.1);
painCore.position.y = 0.06;

// Forensic laser scanner ring for Scene 1
const scanRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.95, 0.016, 12, 64),
  new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.6 })
);
scanRing.rotation.x = Math.PI / 2;

// Red erosion sparks (Scene 2)
const erosionSparks = [];
for (let i = 0; i < 32; i++) {
  const sp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), redSparkMat);
  sp.userData = { angle: (i / 32) * Math.PI * 2, speed: 0.7 + (i % 5) * 0.2, phase: i * 0.2 };
  erosionSparks.push(sp);
  jointGroup.add(sp);
}

// Curcumin/Calcium ions (Scenes 8 & 9)
const jointParticles = [];
for (let i = 0; i < 50; i++) {
  const isGold = i % 2 === 0;
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(isGold ? 0.04 : 0.044, 12, 12),
    isGold ? goldOrbMat : cyanOrbMat
  );
  p.userData = {
    phase: (i / 50) * Math.PI * 2,
    yTarget: (i % 2 === 0 ? 0.06 : (i % 4 === 1 ? 0.85 : -0.78)) + ((i % 7) - 3) * 0.1,
    xSide: isGold ? -1 : 1,
    radius: 0.35 + (i % 5) * 0.15,
    isGold,
  };
  jointParticles.push(p);
  jointGroup.add(p);
}

jointGroup.add(femurGroup, tibiaGroup, painCore, scanRing);

// =========================================================
// 4. PARTICLE SIZE COMPARISON (Scene 6: Susu Sapi vs Etawa)
// =========================================================
const dividerBeam = new THREE.Mesh(
  new THREE.BoxGeometry(0.025, 3.8, 0.025),
  new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x38bdf8, emissiveIntensity: 0.8 })
);
compareGroup.add(dividerBeam);

const cowGlobMat = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  roughness: 0.5,
  metalness: 0.1,
});
const cowGlobules = [];
for (let i = 0; i < 7; i++) {
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.26 + (i % 3) * 0.05, 20, 20), cowGlobMat);
  g.userData = {
    xBase: -1.1 + ((i % 3) - 1) * 0.38,
    yPhase: i * 0.9,
    zBase: ((i % 2) - 0.5) * 0.4,
  };
  cowGlobules.push(g);
  compareGroup.add(g);
}

const etawaMicros = [];
for (let i = 0; i < 38; i++) {
  const isGold = i % 3 === 0;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 12, 12),
    isGold ? goldOrbMat : cyanOrbMat
  );
  m.userData = {
    xBase: 0.55 + ((i % 5) / 4) * 1.1,
    offset: i / 38,
    zBase: ((i % 4) - 1.5) * 0.25,
  };
  etawaMicros.push(m);
  compareGroup.add(m);
}

// =========================================================
// 5. CELLULAR ABSORPTION MEMBRANE & BLOOD VESSEL (Scene 7)
// =========================================================
const membraneMat = new THREE.MeshPhysicalMaterial({
  color: 0x38bdf8,
  roughness: 0.15,
  transmission: 0.72,
  thickness: 0.3,
  transparent: true,
  opacity: 0.68,
});

for (let x = -4; x <= 4; x++) {
  for (let z = -2; z <= 2; z++) {
    const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), membraneMat);
    headTop.position.set(x * 0.48, 0.25, z * 0.48);
    const headBot = headTop.clone();
    headBot.position.y = -0.25;
    membraneGroup.add(headTop, headBot);
  }
}

const vesselCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.2, -1.35, 0.2),
  new THREE.Vector3(-1.0, -1.15, -0.1),
  new THREE.Vector3(1.2, -1.4, 0.15),
  new THREE.Vector3(3.2, -1.25, -0.1),
]);
const vesselMesh = new THREE.Mesh(
  new THREE.TubeGeometry(vesselCurve, 48, 0.48, 24, false),
  new THREE.MeshPhysicalMaterial({
    color: 0x991b1b,
    emissive: 0x450a0a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    transmission: 0.45,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  })
);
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
    xStart: ((i % 7) - 3) * 0.48,
    zStart: ((i % 5) - 2) * 0.3,
  };
  absorbParticles.push(p);
  membraneGroup.add(p);
}

// =========================================================
// 6. STOMACH SHIELD & CLEAN AROMA (Scene 10)
// =========================================================
const shieldDome = new THREE.Mesh(
  new THREE.SphereGeometry(1.55, 36, 36),
  new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    transmission: 0.78,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  })
);
const shieldAuraRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.68, 0.018, 12, 72),
  new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 2.0 })
);
shieldAuraRing.rotation.x = Math.PI * 0.44;
shieldGroup.add(shieldDome, shieldAuraRing);

// =========================================================
// 7. ORBITAL ENERGY RINGS & PEDESTAL (Scene 11 Finale)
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

const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.016, 12, 96), ringMatCyan);
ring1.rotation.x = Math.PI * 0.42;
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.014, 12, 96), ringMatGold);
ring2.rotation.x = Math.PI * 0.56;
ring2.rotation.y = 0.25;
ringsGroup.add(ring1, ring2);

const pedestal = new THREE.Mesh(
  new THREE.BoxGeometry(4.2, 0.22, 2.2),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.85 })
);
pedestal.position.y = -2.15;
const pedestalGlow = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.04, 2.24), ringMatCyan);
pedestalGlow.position.y = -2.05;
pedestalGroup.add(pedestal, pedestalGlow);

// =========================================================
// 8. FLOATING MINIMALIST CALLOUT LABELS (PER-SCENE & BEAT)
// =========================================================
const calloutDefs = [
  { id: 'c-scan', text: 'Pemindaian Forensik Sendi', gold: false, scene: 'hook_joint', pos: new THREE.Vector3(0.45, 0.75, 0.3) },
  { id: 'c-erosi', text: 'Radang Mengikis Rawan', gold: true, scene: 'hook_erosion', pos: new THREE.Vector3(0.45, 0.15, 0.4) },
  { id: 'c-slice', text: 'Bedah Cutaway HITAWA', gold: false, scene: 'cup_slice', pos: new THREE.Vector3(0.45, 0.45, 0.6) },
  { id: 'c-micro', text: 'Partikel Aktif Mikroskopis', gold: true, scene: 'cup_micro', pos: new THREE.Vector3(0.1, 0.1, 0.8) },
  { id: 'c-ing', text: '6 Bahan Aktif Sinergis', gold: true, scene: 'ingredients', pos: new THREE.Vector3(0.0, 1.35, 0.3) },
  { id: 'c-cow', text: 'Susu Sapi (Globula Besar)', gold: false, scene: 'compare_size', pos: new THREE.Vector3(-1.05, 1.15, 0.2) },
  { id: 'c-etawa', text: 'Etawa (Mikro Halus)', gold: true, scene: 'compare_size', pos: new THREE.Vector3(1.05, -0.95, 0.2) },
  { id: 'c-absorb', text: 'Tembus Dinding Usus → Darah', gold: false, scene: 'membrane_absorb', pos: new THREE.Vector3(0.15, 0.4, 0.5) },
  { id: 'c-calm', text: 'Kurkumin & Gingerol Redam Radang', gold: true, scene: 'joint_calm', pos: new THREE.Vector3(-0.35, 0.1, 0.4) },
  { id: 'c-lock', text: 'Kalsium & Magnesium Kunci Tulang', gold: false, scene: 'bone_lock', pos: new THREE.Vector3(0.35, 0.85, 0.4) },
  { id: 'c-shield', text: 'Bebas Prengus • Aman di Lambung', gold: true, scene: 'stomach_shield', pos: new THREE.Vector3(0.0, 1.55, 0.3) },
  { id: 'c-finale', text: 'Tulang Kuat & Sendi Lincah', gold: false, scene: 'finale_harmony', pos: new THREE.Vector3(0.0, 1.5, 0.3) },
];

const calloutEls = calloutDefs.map((def) => {
  const el = document.createElement('div');
  el.className = `callout${def.gold ? ' gold' : ''}`;
  el.innerHTML = `<span class="callout-dot"></span><span class="callout-line"></span><span class="callout-text">${def.text}</span>`;
  labelsLayer.appendChild(el);
  return { ...def, el };
});

function getActiveIngredient(t) {
  const list = timeline.ingredients || [];
  let active = list[0];
  for (const item of list) {
    if (t >= item.start - 0.15) active = item;
  }
  return active;
}

function updateCallouts(activeSceneId, stageProgress, t) {
  const v = new THREE.Vector3();
  const fade = smoothstep(0.05, 0.18, stageProgress) * (1 - smoothstep(0.84, 0.97, stageProgress));

  for (const item of calloutEls) {
    if (item.scene !== activeSceneId) {
      item.el.style.opacity = '0';
      continue;
    }
    if (item.id === 'c-ing') {
      const ing = getActiveIngredient(t);
      const txtEl = item.el.querySelector('.callout-text');
      if (ing && txtEl) txtEl.textContent = ing.label;
    }
    v.copy(item.pos).project(camera);
    const sx = clamp01(v.x * 0.5 + 0.5) * 80 + 10;
    const sy = clamp01(-v.y * 0.5 + 0.5) * 70 + 10;
    item.el.style.left = `${sx}%`;
    item.el.style.top = `${sy}%`;
    item.el.style.opacity = String(fade.toFixed(3));
  }
}

// =========================================================
// 9. VIRAL CAPTIONS SYNCED WORD-BY-WORD TO timeline.json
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
// 10. DETERMINISTIC CHOREOGRAPHY FOR ALL 11 SCENES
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
  const scenes = timeline.scenes;
  const { index: activeIdx, scene: activeScene, progress } = getStageInfo(t);

  // Compute weight per scene [0..10]
  const w = scenes.map((_, idx) => sceneEnvelope(scenes, idx, t, 0.38));

  const wJointAny = w[0] + w[1] + w[7] + w[8] + w[10];
  const wCupAny = w[2] + w[3] + w[4] + w[9] + w[10];
  const wIng = w[4];
  const wCompare = w[5];
  const wMembrane = w[6];
  const wShield = w[9];
  const wFinale = w[10];

  jointGroup.visible = wJointAny > 0.01;
  cupGroup.visible = wCupAny > 0.01;
  ingredientsGroup.visible = wIng > 0.01;
  compareGroup.visible = wCompare > 0.01;
  membraneGroup.visible = wMembrane > 0.01;
  shieldGroup.visible = wShield > 0.01;
  ringsGroup.visible = wFinale > 0.01;
  pedestalGroup.visible = wFinale > 0.01;

  // --- KNEE JOINT (Scenes 1, 2, 8, 9, 11) ---
  const jointScale = wFinale > 0.5 ? 0.85 : w[1] > 0.4 ? 1.02 : w[8] > 0.4 ? 0.98 : 0.92;
  jointGroup.scale.setScalar(Math.max(0.001, jointScale * clamp01(wJointAny)));
  jointGroup.position.set(
    lerp(0, -0.95, wFinale),
    0.22 * (1 - wFinale) + Math.sin(t * 1.2) * 0.04,
    0
  );
  // Stiff tremor in scene 1-2, gentle inspection in 8-9, lively flexion in 11
  const jitter = w[0] * Math.sin(t * 18) * 0.012;
  jointGroup.rotation.y = (w[8] * 0.25) + Math.sin(t * 0.55) * 0.28 + jitter;

  // Laser scan ring in Scene 1
  scanRing.visible = w[0] > 0.05;
  scanRing.position.y = Math.sin(t * 2.4) * 1.25;

  // Red erosion sparks in Scene 2
  for (const sp of erosionSparks) {
    sp.visible = w[1] > 0.08;
    const burst = ((t * sp.userData.speed + sp.userData.phase) % 1);
    sp.position.set(
      Math.cos(sp.userData.angle + t * 2) * (0.25 + burst * 0.85),
      0.06 + Math.sin(burst * Math.PI) * 0.45 * (sp.userData.phase % 2 > 1 ? 1 : -1),
      Math.sin(sp.userData.angle + t * 2) * (0.25 + burst * 0.65)
    );
  }

  // Inflammation -> calm cyan transition in Scenes 8 & 9 & 11
  const calmStart = scenes[7].start + 1.0;
  const calmEnd = scenes[7].end;
  const healFactor = clamp01(smoothstep(calmStart, calmEnd, t));
  painCore.material.color.setHex(0xff3b3b).lerp(new THREE.Color(0x38bdf8), healFactor);
  painCore.material.emissive.setHex(0xff1e1e).lerp(new THREE.Color(0x0ea5e9), healFactor);
  painCore.material.emissiveIntensity = lerp(3.0, 1.3, healFactor) + Math.sin(t * 6) * 0.35;

  // Joint bending (stiff in 1-2, healed flexion in 8, 9, 11)
  femurGroup.rotation.z = (wFinale * 0.14 + w[7] * 0.05) * Math.sin(t * 2.2);

  // Curcumin (gold) in Scene 8, Calcium locking (cyan) in Scene 9
  for (const p of jointParticles) {
    const show = (w[7] > 0.1 && p.userData.isGold) || (w[8] > 0.1 && !p.userData.isGold);
    p.visible = show;
    if (!show) continue;
    const flow = (t * 0.55 + p.userData.phase) % 1;
    if (w[8] > 0.4 && !p.userData.isGold) {
      // Calcium ions flying inward and locking onto bone cutaway matrix
      const lock = smoothstep(0.1, 0.85, flow);
      p.position.set(
        lerp(p.userData.xSide * 1.4, (p.userData.phase % 0.4) - 0.2, lock),
        p.userData.yTarget,
        lerp(0.9, 0.42, lock)
      );
    } else {
      // Curcumin swirling into joint inflammation core
      p.position.set(
        lerp(p.userData.xSide * 1.6, 0, flow),
        0.06 + Math.sin(t * 4 + p.userData.phase) * 0.18,
        Math.cos(p.userData.phase + t * 2) * p.userData.radius * (1 - flow * 0.7)
      );
    }
  }

  // --- CUP & CUTAWAY (Scenes 3, 4, 5, 10, 11) ---
  const cupScale = w[3] > 0.4 ? 1.32 : w[2] > 0.4 ? 1.15 : w[4] > 0.4 ? 0.96 : w[9] > 0.4 ? 0.92 : 0.86;
  cupGroup.scale.setScalar(Math.max(0.001, cupScale * clamp01(wCupAny)));
  cupGroup.position.set(lerp(0, 0.95, wFinale), Math.sin(t * 1.4) * 0.05, 0);
  cupGroup.rotation.y = t * 0.35;

  const isCutaway = w[2] + w[3] + w[4] > 0.35;
  cupOuterFull.visible = !isCutaway;
  milkFull.visible = !isCutaway;
  cupOuterCut.visible = isCutaway;
  milkCut.visible = isCutaway;

  // Laser cutter sweep in Scene 3
  cutLaser.visible = w[2] > 0.05;
  cutLaser.position.y = lerp(1.1, -1.0, progress);

  for (const p of cupParticles) {
    const { angle, radius, yBase, speed } = p.userData;
    const swirlSpeed = w[3] > 0.4 ? speed * 1.8 : speed;
    const a = angle + t * swirlSpeed;
    p.position.set(
      Math.cos(a) * radius,
      yBase + Math.sin(t * 2.5 + angle) * 0.09,
      Math.sin(a) * radius
    );
    p.visible = isCutaway || w[9] > 0.2;
  }

  // --- 6 INGREDIENTS ORBIT (Scene 5) ---
  ingredientsGroup.scale.setScalar(Math.max(0.001, clamp01(wIng)));
  const activeIng = getActiveIngredient(t);
  for (const m of ingredientMeshes) {
    const baseAngle = (m.userData.idx / 6) * Math.PI * 2 + t * 0.45;
    const isFocused = activeIng && activeIng.id === m.userData.id;
    m.position.set(
      Math.cos(baseAngle) * 1.42,
      Math.sin(t * 2 + m.userData.idx) * 0.22 + (isFocused ? 0.35 : 0),
      Math.sin(baseAngle) * 1.15
    );
    m.rotation.y = t * 1.5;
    const targetScale = isFocused ? 1.65 : 0.85;
    m.scale.setScalar(targetScale);
    m.material.emissiveIntensity = isFocused ? 2.4 : 0.45;
  }

  // --- SIZE COMPARISON (Scene 6) ---
  compareGroup.scale.setScalar(Math.max(0.001, clamp01(wCompare)));
  for (const g of cowGlobules) {
    g.position.set(
      g.userData.xBase,
      Math.sin(t * 1.1 + g.userData.yPhase) * 0.7,
      g.userData.zBase
    );
  }
  for (const m of etawaMicros) {
    const prog = (t * 0.7 + m.userData.offset) % 1;
    m.position.set(
      m.userData.xBase + Math.sin(t * 3 + m.userData.offset * 10) * 0.08,
      lerp(1.4, -1.4, prog),
      m.userData.zBase
    );
  }

  // --- MEMBRANE ABSORPTION (Scene 7) ---
  membraneGroup.scale.setScalar(Math.max(0.001, clamp01(wMembrane) * 0.94));
  membraneGroup.rotation.x = 0.22;
  membraneGroup.rotation.y = Math.sin(t * 0.4) * 0.22;
  for (const p of absorbParticles) {
    const { offset, xStart, zStart } = p.userData;
    const prog = (t * 0.42 + offset) % 1;
    p.position.set(
      lerp(xStart, xStart + 1.6, smoothstep(0.55, 1.0, prog)),
      lerp(1.4, -1.3, prog),
      zStart * (1 - prog * 0.6)
    );
  }

  // --- STOMACH SHIELD (Scene 10) ---
  shieldGroup.scale.setScalar(Math.max(0.001, clamp01(wShield)));
  shieldAuraRing.rotation.z = t * 0.9;

  // --- FINALE RINGS & PEDESTAL (Scene 11) ---
  ringsGroup.scale.setScalar(Math.max(0.001, clamp01(wFinale)));
  ring1.rotation.z = t * 0.75;
  ring2.rotation.z = -t * 0.55;
  pedestalGroup.scale.setScalar(Math.max(0.001, clamp01(wFinale)));

  // --- DYNAMIC PER-SCENE CAMERA CHOREOGRAPHY ---
  const targetCamZ =
    w[0] * 8.1 +
    w[1] * 6.3 +
    w[2] * 7.2 +
    w[3] * 5.2 +
    w[4] * 7.6 +
    w[5] * 8.0 +
    w[6] * 8.0 +
    w[7] * 7.8 +
    w[8] * 6.8 +
    w[9] * 7.8 +
    w[10] * 8.6;

  const targetCamY = w[1] * 0.15 + w[8] * 0.35 + (1 - w[1] - w[8]) * 0.42;
  camera.position.set(
    Math.sin(t * 0.42) * 0.24,
    targetCamY + Math.cos(t * 0.45) * 0.08,
    Math.max(5.0, targetCamZ || 8.2)
  );
  camera.lookAt(0, w[1] * 0.1, 0);

  // Update HTML Overlays
  updateCaptions(t);
  updateCallouts(activeScene.id, progress, t);

  // Update HUD
  scrubber.value = String(t);
  timeDisplay.textContent = `${t.toFixed(1)}s / ${timeline.duration.toFixed(1)}s`;
  sceneDisplay.textContent = activeScene.title;
  if (stagePills) {
    for (const pill of stagePills.children) {
      pill.classList.toggle('active', pill.dataset.sceneId === activeScene.id);
    }
  }

  composer.render();
};

// =========================================================
// 11. INTERACTIVE PREVIEW PLAYBACK & HUD CONTROLS
// =========================================================
scrubber.max = String(timeline.duration);

let isPlaying = false;
let currentTime = 0;
let lastRaf = 0;

if (stagePills) {
  timeline.scenes.forEach((sc) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stage-pill';
    btn.dataset.sceneId = sc.id;
    btn.textContent = sc.title;
    btn.addEventListener('click', () => {
      currentTime = sc.start + 0.08;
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

window.seekTo(0);
