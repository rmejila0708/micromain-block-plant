// MicroMain block plant. The scene is made of plain boxes, drawn small and scaled up, so it stays light.
import * as THREE from './three.module.min.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI, sin = Math.sin;
const game = $('#game'), cv = $('#cv'), card = $('#card'), win = $('#win'), tags = $$('.spot'), segs = $$('#bar i');

// ---- boxes: everything on screen is one of these
const BOX = new THREE.BoxGeometry(1, 1, 1), M4 = THREE.Matrix4, V3 = THREE.Vector3, Q = THREE.Quaternion, E3 = THREE.Euler, col = new THREE.Color();
class Boxes { // a pile of boxes drawn in one go
  constructor(parent, max, live) { this.m = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(), max); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.count = 0; if (live) this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.m); this.n = 0; this.base = new M4(); }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(new V3(x, y, z), new Q().setFromEuler(new E3(0, ry, 0)), new V3(s, s, s)); return this; }
  raw(mat, c) { this.m.setMatrixAt(this.n, mat); this.m.setColorAt(this.n++, col.set(c)); }
  b(x, y, z, w, h, d, c, ry = 0) { const t = new M4().compose(new V3(x, y + h / 2, z), new Q().setFromEuler(new E3(0, ry, 0)), new V3(w, h, d)); this.raw(t.premultiply(this.base), c); return this; } // y is the bottom
  disc(x, y, z, r, h, c, v = 0.24) { for (let q = -r + v / 2; q < r; q += v) this.b(x, y, z + q, Math.max(v, Math.round(2 * Math.sqrt(Math.max(0, r * r - q * q)) / v) * v), h, v, c); return this; }
  rodX(x, y, z, r, l, c, v = 0.2) { for (let q = -r + v / 2; q < r; q += v) this.b(x, y + q - v / 2, z, l, v, Math.max(v, Math.round(2 * Math.sqrt(Math.max(0, r * r - q * q)) / v) * v), c); return this; }
  done() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; return this; }
}

// ---- people
const T0 = new M4(), T1 = new M4(), T2 = new M4(), qx = new Q(), one = new V3(1, 1, 1);
function person(D, x, y, z, ry, o, pose, t, s = 1) {
  const { hat, top = '#3b5b94', vest, leg = '#2b3550', skin = '#f0b48a', hair = '#3b2218' } = o; let la = 0, ra = 0, ll = 0, rl = 0, lz = 0, dy = 0, lean = 0, nod = 0; const w = sin(t * 11);
  if (pose === 'walk') { ll = w * 0.75; rl = -w * 0.75; la = -w * 0.7; ra = w * 0.7; dy = Math.abs(sin(t * 11)) * 0.07; } if (pose === 'panic') { la = ra = PI - 0.35; lz = 0.35; la += sin(t * 15) * 0.35; ra -= sin(t * 15) * 0.35; dy = Math.abs(sin(t * 9)) * 0.16; nod = sin(t * 13) * 0.25; } if (pose === 'cheer') { la = ra = PI; lz = 0.3; dy = Math.abs(sin(t * 7)) * 0.55; }
  if (pose === 'work') { ra = 1.9 + sin(t * 14) * 0.75; la = 0.8; lean = 0.18; } if (pose === 'hold') { la = ra = 1.35; nod = 0.15; } if (pose === 'carry') { ll = w * 0.6; rl = -w * 0.6; la = ra = 1.25; dy = Math.abs(w) * 0.05; } if (pose === 'sit') { ll = rl = 1.45; la = 1.0 + sin(t * 12) * 0.12; ra = 1.0 - sin(t * 12) * 0.12; dy = -0.28; } if (pose === 'desk') { ll = rl = 1.45; la = ra = 2.5; dy = -0.28; nod = 0.3 + sin(t * 3) * 0.1; } if (pose === 'think') { ra = 2.4; nod = sin(t * 2) * 0.2; }
  T0.compose(new V3(x, y + dy * s, z), qx.setFromEuler(new E3(lean, ry, 0, 'YXZ')), new V3(s, s, s));
  const part = (px, py, pz, ax, az, ox, oy, oz, w2, h, d, c) => { T1.compose(new V3(px, py, pz), qx.setFromEuler(new E3(-ax, 0, az)), one); T2.compose(new V3(ox, oy, oz), qx.identity(), new V3(w2, h, d)); D.raw(T1.multiply(T2).premultiply(T0), c); };
  [[-1, ll], [1, rl]].forEach(([m, a]) => { part(m * 0.18, 0.78, 0, a, 0, 0, -0.33, 0, 0.3, 0.62, 0.32, leg); part(m * 0.18, 0.78, 0, a, 0, 0, -0.7, 0.06, 0.32, 0.16, 0.44, '#17151c'); });
  const v = vest || top; part(0, 0.78, 0, 0, 0, 0, 0.38, 0, 0.74, 0.78, 0.44, v); if (vest) { part(0, 0.78, 0, 0, 0, 0, 0.2, 0, 0.76, 0.09, 0.46, '#fff3c4'); [-1, 1].forEach((m) => part(m * 0.2, 0.78, 0, 0, 0, 0, 0.5, 0, 0.09, 0.52, 0.46, '#fff3c4')); }
  [[-1, la], [1, ra]].forEach(([m, a]) => { part(m * 0.47, 1.5, 0, a, m * lz * (a > 2 ? -1 : 1) * -1, 0, -0.26, 0, 0.2, 0.56, 0.26, top); part(m * 0.47, 1.5, 0, a, m * lz * (a > 2 ? -1 : 1) * -1, 0, -0.62, 0, 0.2, 0.18, 0.24, skin); if (m === 1 && pose === 'work') { part(0.47, 1.5, 0, a, 0, 0, -0.72, 0.3, 0.1, 0.1, 0.62, '#c7d2e6'); part(0.47, 1.5, 0, a, 0, 0, -0.72, 0.66, 0.26, 0.12, 0.2, '#c7d2e6'); } });
  const H = (ox, oy, oz, w2, h, d, c) => part(0, 1.58, 0, nod, 0, ox, oy, oz, w2, h, d, c); H(0, 0.28, 0, 0.56, 0.54, 0.54, skin); H(0, 0.34, -0.14, 0.6, 0.44, 0.34, hair); [-0.13, 0.13].forEach((e) => H(e, 0.27, 0.275, 0.08, 0.13, 0.02, '#1b1420')); if (pose === 'panic' || pose === 'desk') H(0, 0.1, 0.275, 0.18, 0.1, 0.02, '#7a2a20');
  if (hat) { H(0, 0.6, 0, 0.64, 0.2, 0.64, hat); H(0, 0.73, 0, 0.44, 0.1, 0.5, hat); H(0, 0.51, 0.05, 0.7, 0.06, 0.74, hat); } else H(0, 0.6, -0.03, 0.62, 0.14, 0.58, hair);
  if (pose === 'carry') { part(0, 1.15, 0.62, 0, 0, 0, 0, 0, 0.7, 0.56, 0.56, '#b98652'); part(0, 1.15, 0.62, 0, 0, 0, 0, 0, 0.14, 0.58, 0.58, '#e6cfa2'); } if (pose === 'hold') { part(0, 1.32, 0.6, 0.5, 0, 0, 0, 0, 0.26, 0.42, 0.06, '#17151c'); part(0, 1.32, 0.63, 0.5, 0, 0, 0, 0, 0.2, 0.34, 0.04, '#9ed0ff'); }
}
const ORG = '#ff7a2a', WH = '#f7f6f1', YEL = '#ffd23f', DK = '#262b36', BL = '#2f6fd6', BLD = '#1f4fa3', ST = '#aeb9cc', STD = '#7f8ba3', WOOD = '#b98652';
const crew = [{ top: '#6fa5f2', skin: '#f3c3a0', hair: '#b5532a' }, { top: '#fbfaf5', leg: '#3a3550', skin: '#a8663f', hair: '#1c1210' }, { hat: WH, vest: ORG, skin: '#d99a6c' }, { hat: ORG, vest: ORG, skin: '#7a4a30' }, { hat: WH, vest: ORG, top: '#4c7a55', skin: '#f0b48a' }, { hat: ORG, vest: ORG, top: '#4c7a55', skin: '#c98757' }], HERO = { hat: YEL, vest: BL, top: '#fbfaf5', leg: DK };

// ---- the stage
function studio(canvas, span) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight('#fff6e8', '#cfc6b8', 2.3)); const l = new THREE.DirectionalLight('#fff0d8', 2.3); l.position.set(-12, 19, 17); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 70 }); l.shadow.bias = -0.001; l.shadow.normalBias = 0.04; s.add(l, l.target); return { r, s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160), l };
}
let G; try { G = studio(cv, 17); } catch (e) { document.documentElement.classList.add('nogl'); }
if (G) play();

function play() {
  const { r, s, cam } = G, S = new Boxes(s, 2600), D = new Boxes(s, 1400, true), before = [], after = []; for (let i = 0; i < 6; i++) { before.push(new Boxes(s, 260)); after.push(new Boxes(s, 260)); }
  const all = (f) => [S, D, ...before, ...after].forEach(f);
  // room
  S.b(0, -0.9, -0.4, 22.4, 0.8, 15.8, DK); for (let x = -10; x < 11; x += 2) for (let z = -7; z < 8; z += 2) S.b(x - 0.0, -0.1, z - 0.4 - 0.1 + 0.1, 2, 0.1, 2, (x / 2 + (z + 1) / 2) % 2 ? '#c9c6be' : '#bfbcb4');
  S.b(0, 0, -7.7, 21.8, 1.2, 0.4, DK).b(0, 1.2, -7.7, 21.8, 2.6, 0.4, '#e2dccf').b(0, 3.8, -7.7, 21.9, 0.2, 0.5, WH).b(-10.8, 0, -0.4, 0.4, 1.2, 15, DK).b(-10.8, 1.2, -0.4, 0.4, 2.6, 15, '#d6cfc0').b(-10.8, 3.8, -0.4, 0.5, 0.2, 15.1, WH);
  for (let x = -7.6; x < 10; x += 5) { S.b(x, 1.7, -7.48, 3.4, 1.5, 0.08, DK); for (let i = 0; i < 4; i++) S.b(x - 1.2 + i * 0.8, 1.8, -7.42, 0.68, 1.3, 0.06, i % 2 ? '#a5cfe0' : '#b9dce9'); }
  [4.5, 6.7].forEach((z) => { for (let x = -10; x < 11; x += 1) S.b(x, 0, z, 0.72, 0.03, 0.16, YEL); }); for (let i = 0; i < 7; i++) S.b(1.4 + i * 0.7, 0, 5.6, 0.4, 0.03, 1.7, WH);
  // pump
  S.at(-1.6, 0, 1.2).b(0, 0, 0, 5.4, 0.3, 1.9, DK).b(0, 0.3, 0, 5, 0.2, 1.5, '#3a4150').rodX(-1.4, 1.2, 0, 0.72, 1.7, BL).rodX(-2.4, 1.2, 0, 0.66, 0.35, BLD).b(-1.4, 1.95, 0, 0.7, 0.4, 0.6, BLD).b(-1.4, 0.5, 0, 1.3, 0.2, 1.1, DK).rodX(-0.35, 1.2, 0, 0.22, 0.5, ST).rodX(0.3, 1.2, 0, 0.42, 0.8, BLD).b(0.3, 0.5, 0, 0.4, 0.4, 0.5, DK).rodX(1.25, 1.2, 0, 0.82, 0.8, BL).rodX(1.75, 1.2, 0, 0.5, 0.2, ST).rodX(2.5, 1.2, 0, 0.3, 1.5, ST).b(3.2, 0, 0, 0.6, 1.5, 0.6, ST);
  for (let i = 0; i < 6; i++) S.b(-2.05 + i * 0.26, 1.9, 0, 0.08, 0.1, 0.9, BLD); S.b(1.25, 2, 0, 0.6, 1.9, 0.6, ST).b(1.25, 2.5, 0, 0.9, 0.2, 0.9, STD).b(1.25, 3.0, 0.5, 0.86, 0.16, 0.16, ORG).b(1.25, 2.65, 0.5, 0.16, 0.86, 0.16, ORG).b(1.25, 3.9, -2.9, 0.6, 0.6, 6.4, ST).b(3.0, 3.9, -6.4, 4.1, 0.6, 0.6, ST).b(4.6, 3.6, -7.0 + 0.6, 0.6, 0.5, 0.6, ST);
  // filler and conveyor
  S.at(3.2, 0, -5.4).disc(0, 0, -0.9, 1.0, 1.1, STD).disc(0, 1.1, -0.9, 0.4, 1.4, ST).disc(0, 2.45, -0.4, 1.35, 0.9, ST).disc(0, 3.35, -0.4, 1.0, 0.3, WH); for (let i = 0; i < 5; i++) S.b(-1 + i * 0.5, 1.95, 0.2, 0.14, 0.5, 0.14, STD);
  S.at().b(0, 0.95, -5.2, 21, 0.24, 0.9, '#4a5264').b(0, 1.12, -4.72, 21, 0.16, 0.1, ST).b(0, 1.12, -5.68, 21, 0.16, 0.1, ST); for (let x = -10; x < 11; x += 2.5) S.b(x, 0, -4.85, 0.2, 0.95, 0.2, STD).b(x, 0, -5.55, 0.2, 0.95, 0.2, STD);
  // desk, screen, cabinet, shelf: the parts that never change
  S.at(-7.6, 0, 1.9, 0.35).b(0, 0.95, 0, 2.7, 0.14, 1.2, WOOD).b(-1, 0, 0, 0.6, 0.95, 1, '#8a5a34').b(1, 0, 0, 0.6, 0.95, 1, '#8a5a34').b(-0.3, 0.5, -1.2, 0.7, 0.12, 0.7, DK).b(-0.3, 0.6, -1.5, 0.7, 0.8, 0.12, DK).b(-0.3, 0, -1.2, 0.16, 0.5, 0.16, STD);
  S.at(-7.9, 0, -3.3, 0.45).b(-1.3, 0, 0, 0.16, 2, 0.16, DK).b(1.3, 0, 0, 0.16, 2, 0.16, DK).b(0, 1.7, 0, 3.6, 2.1, 0.2, DK);
  S.at(4.4, 0, 0.5).b(0, 0, 0, 1.6, 0.2, 1, DK).b(0, 0.2, 0, 1.5, 2.6, 0.9, '#5a6b94').b(0, 0.35, 0.46, 1.3, 2.3, 0.04, '#6b7daa').b(-0.05, 1.0, 0.5, 0.8, 0.66, 0.04, WH); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x * 3 + y * 5 + x * y) % 3 !== 1) S.b(-0.32 + x * 0.13, 1.08 + y * 0.13, 0.53, 0.13, 0.13, 0.03, DK); S.b(0.24, 1.1, 0.53, 0.1, 0.46, 0.03, ORG);
  S.at(8.5, 0, -1.5, -0.1); [-1.5, 1.5].forEach((x) => [-0.45, 0.45].forEach((z) => S.b(x, 0, z, 0.14, 3.5, 0.14, DK))); [0.2, 1.1, 2.0, 2.9].forEach((y) => S.b(0, y, 0, 3.1, 0.12, 1.05, ORG));
  S.at().b(9.8, 0, 2.2, 0.9, 0.8, 0.9, WOOD).b(9.75, 0.8, 2.1, 0.8, 0.7, 0.8, '#c99a63', 0.3).b(9.2, 0, 3.2, 0.8, 0.7, 0.8, '#c99a63', 0.5).b(0.9, 0, 3.5, 0.8, 0.4, 0.4, ORG).b(0.9, 0.4, 3.5, 0.4, 0.1, 0.1, DK).disc(-5.4, 0, -6.6, 0.45, 1.2, ORG, 0.18).disc(-6.5, 0, -6.8, 0.45, 1.2, BL, 0.18).b(-9.9, 0, -6.6, 0.7, 0.6, 0.7, '#b5532a').b(-9.9, 0.6, -6.6, 0.3, 1.2, 0.3, '#3aa866').b(-9.7, 1.2, -6.5, 0.6, 0.4, 0.4, '#45c077').b(-10, 1.6, -6.7, 0.5, 0.4, 0.5, '#3aa866');
  // what changes: broken, then fixed
  { let b = before[0].at(-7.6, 0, 1.9, 0.35), a = after[0].at(-7.6, 0, 1.9, 0.35); [[-1.05, 12], [0.45, 9], [1.05, 14]].forEach(([x, n]) => { for (let i = 0; i < n; i++) b.b(x + (i % 3 - 1) * 0.04, 1.09 + i * 0.09, 0.1, 0.52, 0.08, 0.66, i % 2 ? '#fffdf4' : '#d6d0bf', (i % 5 - 2) * 0.06); }); [[-1.6, 1.4], [-0.6, 1.2], [0.3, 1.6], [1.2, 1.3], [2, 0.7], [-2, 0.5], [0.8, 2]].forEach(([x, z], i) => b.b(x, 0.01, z, 0.5, 0.03, 0.62, '#fffdf4', i)); a.b(0.35, 1.09, 0, 0.5, 0.06, 0.4, DK).b(0.35, 1.15, -0.05, 0.12, 0.2, 0.1, DK).b(0.35, 1.3, 0, 1.2, 0.8, 0.1, DK).b(0.35, 1.36, -0.06, 1.06, 0.66, 0.05, '#dff0ff').b(0.35, 1.36, 0.06, 1.06, 0.66, 0.02, '#e9eef8').b(-1, 1.09, 0.1, 0.5, 0.14, 0.6, '#fffdf4').b(1.15, 1.09, 0.2, 0.3, 0.3, 0.3, ORG); }
  { const b = before[1].at(-7.9, 0, -3.3, 0.45), a = after[1].at(-7.9, 0, -3.3, 0.45); const Z = [[0, 3], [1, 3], [2, 3], [2, 2], [1, 1.6], [1, 0]]; [-1.2, 0, 1.2].forEach((x) => Z.forEach(([p, q]) => b.b(x - 0.26 + p * 0.26, 2.0 + q * 0.36, 0.13, 0.26, 0.3, 0.04, ORG))); [1.4, 1.15, 1.25, 0.85, 0.6, 0.35].forEach((h, i) => a.b(-1.35 + i * 0.52, 1.9, 0.13, 0.36, h, 0.04, i > 3 ? ORG : '#8dbcff')); a.b(1.1, 3.4, 0.13, 0.9, 0.12, 0.04, '#45c077').b(1.3, 3.15, 0.13, 0.5, 0.12, 0.04, '#45c077'); }
  { const b = before[2].at(4.4, 0, 0.5), a = after[2].at(4.4, 0, 0.5); [-0.4, 0, 0.4].forEach((x, i) => { b.b(x, 2.2, 0.5, 0.26, 0.26, 0.08, i ? '#5a2a34' : '#ff3b1f'); a.b(x, 2.2, 0.5, 0.26, 0.26, 0.08, '#45c077'); }); }
  { before[3].at(-1.6, 0, 1.2).b(2.2, 0.01, 1.0, 1.7, 0.03, 0.9, '#7cc4ee').b(2.8, 0.01, 1.5, 0.8, 0.03, 0.6, '#7cc4ee').b(-1.4, 2.36, 0, 0.3, 0.3, 0.3, '#ff3b1f'); after[3].at(-1.6, 0, 1.2).b(-1.4, 2.36, 0, 0.3, 0.3, 0.3, '#45c077'); }
  { before[4].at(6.2, 0, -4.4).b(0, 0, 0, 0.16, 2.4, 0.16, DK).b(0, 2.4, 0, 0.4, 0.5, 0.4, '#ff3b1f'); after[4].at(6.2, 0, -4.4).b(0, 0, 0, 0.16, 2.4, 0.16, DK).b(0, 2.4, 0, 0.4, 0.5, 0.4, '#45c077'); }
  { const b = before[5].at(8.5, 0, -1.5, -0.1), a = after[5].at(8.5, 0, -1.5, -0.1), cs = [WOOD, BL, '#c99a63', '#46b3a5', WOOD]; b.b(1, 0.32, 0, 0.5, 0.5, 0.6, WOOD).b(-0.9, 2.12, 0, 0.5, 0.5, 0.6, BL); [0, 1, 2, 3].forEach((q) => { for (let i = 0; i < 5; i++) { const x = -1.16 + i * 0.58, y = 0.32 + q * 0.9; if (q === 2) a.b(x, y, 0.1, 0.46, 0.46, 0.3, ST).b(x, y + 0.13, 0.27, 0.2, 0.2, 0.04, ORG); else a.b(x, y, 0, 0.5, q === 3 ? 0.4 : 0.52, 0.7, cs[(i + q) % 5]).b(x, y + 0.16, 0.36, 0.28, 0.14, 0.02, WH); } }); }
  [S, ...before, ...after].forEach((o) => o.done()); after.forEach((o) => { o.m.visible = false; });

  // ---- places: where you stand, which side, where the camera looks, where the bubble sits
  const P = [{ s: [-5.5, 2.9], f: 1, c: [-7.6, 1.4, 1.6], t: [-8.1, 3.7, 0.7] }, { s: [-4.3, -2.2], f: 0, c: [-7, 2, -2.8], t: [-6.5, 3.9, -3.2] }, { s: [6.3, 2.5], f: 1, c: [4.7, 1.6, 1.2], t: [3.9, 3.4, 1.8] }, { s: [1.5, 3.1], f: 1, c: [-1, 1.5, 1.6], t: [-2.6, 3.7, 2.6] }, { s: [-0.4, -3.3], f: 0, c: [1.6, 1.8, -4.6], t: [0.1, 4.4, -3.6] }, { s: [6.7, 1.0], f: 1, c: [8, 1.8, -0.8], t: [8.9, 4.8, -0.4] }];
  const fixed = new Set(), ours = new Set(), bits = []; let T = 0, belt = 0, state = 'free', now = -1, timers = [], run = 1; const later = (f, ms) => timers.push(setTimeout(f, ms));
  const me = { x: 2.9, z: 4.0, ry: 0.4, path: [], v: 9, go: -1, hold: 0, pose: 'stand' };

  // ---- camera
  const az = 0.44, el = 0.6, dir = new V3(sin(az) * Math.cos(el), sin(el), Math.cos(az) * Math.cos(el)), view = { x: 0, y: 0, z: 0, u: 40, sx: 0, sy: 0 }, goal = { ...view }; let W = 1, H = 1, k = 2, pan = false, px = 0; const tmp = new V3();
  function size() { W = game.clientWidth; H = game.clientHeight; pan = W < 1000 && W / H < 1.35; k = Math.max(2, Math.round(W / 760)); r.setPixelRatio(1); r.setSize(Math.ceil(W / k), Math.ceil(H / k), false); cv.style.width = Math.ceil(W / k) * k + 'px'; cv.style.height = Math.ceil(H / k) * k + 'px'; aim(); Object.assign(view, goal); }
  function aim() { // u is screen pixels for one block unit
    const home = pan ? Math.max(31, W / 11.5) : Math.min(W / 30, (H - 170) / 16.4); if (now >= 0 || state === 'work') { const c = P[now >= 0 ? now : me.go].c; Object.assign(goal, { x: c[0], y: c[1], z: c[2], u: home * (pan ? 1.25 : 1.75), sx: pan ? 0 : (c[0] < 1.7 ? -0.2 : 0.2) * W, sy: pan ? -0.27 * H : 0 }); } else if (pan) Object.assign(goal, { x: state === 'walk' ? me.x : px, y: 0.8, z: 0.4, u: home, sx: 0, sy: H * 0.11 }); else Object.assign(goal, { x: 0, y: 0.4, z: -0.4, u: home, sx: Math.max(0, Math.min(W * 0.125, (W - home * 26) / 2)), sy: 70 });
  }
  function shoot(dt) { aim(); game.classList.toggle('zoom', now >= 0 || state === 'work'); const e = calm.matches ? 1 : 1 - Math.exp(-dt * 6); for (const q in goal) view[q] = lerp(view[q], goal[q], e); const u = view.u, a = view.sx / u, b = view.sy / u; cam.left = -W / 2 / u - a; cam.right = W / 2 / u - a; cam.top = H / 2 / u + b; cam.bottom = -H / 2 / u + b; cam.position.set(view.x, view.y, view.z).addScaledVector(dir, 60); cam.lookAt(view.x, view.y, view.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); tags.forEach((t, i) => { tmp.set(...P[i].t).project(cam); t.style.transform = `translate(-50%,-100%) translate(${Math.round((tmp.x + 1) / 2 * W)}px,${Math.round((1 - tmp.y) / 2 * H)}px)`; }); }

  // ---- walking: two aisles, joined by two gaps
  const side = () => (me.z > 0.4 ? 1 : 0), aisle = [-2.4, 3.8];
  function walkTo(i) {
    const q = P[i], a = side(), p = [[me.x, aisle[a]]]; if (a !== q.f) { const g = [-4.9, 2.75].sort((m, n) => Math.abs(me.x - m) + Math.abs(q.s[0] - m) - Math.abs(me.x - n) - Math.abs(q.s[0] - n))[0]; p.push([g, aisle[a]], [g, aisle[q.f]]); } p.push([q.s[0], aisle[q.f]], q.s); let L = 0, x = me.x, z = me.z; p.forEach(([m, n]) => { L += Math.hypot(m - x, n - z); x = m; z = n; });
    me.path = p; me.v = Math.max(8, L / 1.25); me.go = i; state = 'walk'; if (calm.matches) { [me.x, me.z] = q.s; me.path = []; arrive(); }
  }
  const face = (i) => { me.ry = Math.atan2(P[i].c[0] - me.x, P[i].c[2] - me.z); };
  function arrive() { const i = me.go; face(i); if (pan) px = clamp(P[i].c[0], -7, 7); if (fixed.has(i)) { state = 'talk'; return show(i); } state = 'work'; me.hold = calm.matches ? 0.01 : 0.7; }
  function burst(x, y, z, n) { if (calm.matches) return; for (let i = 0; i < n; i++) bits.push({ x, y, z, vx: (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, l: 0.7 + Math.random() * 0.6, c: [YEL, WH, ORG, '#8dbcff'][i % 4], s: 0.16 + Math.random() * 0.14 }); }
  function mend(i) { fixed.add(i); before[i].m.visible = false; after[i].m.visible = true; tags[i].classList.add('ok'); segs.forEach((g, q) => g.classList.toggle('on', q < fixed.size)); $('#count').textContent = `${fixed.size} of 6 helped`; burst(...P[i].c, 34); [0, 5, 9, 12].forEach((n, q) => beep(392 * 2 ** (n / 12), q * 0.07, 0.09)); state = 'talk'; later(() => show(i), 480); }

  const loopA = [[-9, 5.0], [9.6, 5.0], [9.6, 4.2], [-9, 4.2]], walkers = [{ o: { hat: WH, vest: YEL, top: '#7a3f8c', skin: '#8a5636' }, x: -7, d: 1, z: 5.0, v: 1.7, pose: 'walk' }, { o: { hat: ORG, vest: ORG, skin: '#f0b48a' }, x: -4.5, d: -1, z: -3.6, v: 1.3, pose: 'carry', a: -5.2, b: -1.2 }, { o: { top: '#46b3a5', skin: '#e2a57c', hair: '#2a1a12' }, x: 5, d: -1, z: 4.75, v: 1.4, pose: 'walk' }]; const lift = { x: -6, d: 1, a: 0 };
  function people(dt) {
    const won = state === 'won', k2 = 1.06, C = (i, x, z, ry, p) => person(D, x, 0, z, ry, crew[i], won ? 'cheer' : p, T + i * 0.7, k2), ok = (i) => fixed.has(i); D.n = 0; D.base.identity();
    if (ok(0) || won) C(0, -8.35, 1.0, 0.35, won ? 'cheer' : 'sit'); else person(D, -8.3, 0, 0.85, 0.35, crew[0], 'desk', T, k2);
    if (ok(1)) C(1, -6.2, -1.9, PI + 0.5, 'hold'); else { const q = (T * 1.5) % 4, d = q < 2; C(1, -7.1 + (d ? q : 4 - q), -1.7, d ? PI / 2 : -PI / 2, 'walk'); }
    C(2, 4.6, 2.5, PI, ok(2) ? 'hold' : 'think'); C(3, -1.1, 3.0, PI, ok(3) ? 'stand' : 'work'); C(4, 1.0, -3.5, ok(4) ? PI : PI + sin(T * 3) * 0.5, ok(4) ? 'stand' : 'panic'); C(5, 8.4, 0.3, ok(5) ? PI : PI + sin(T * 1.7) * 0.7, ok(5) ? 'carry' : 'panic');
    walkers.forEach((w, i) => { if (!won) { w.x += w.v * w.d * dt; if (w.x > (w.b ?? 9.6)) w.d = -1; if (w.x < (w.a ?? -9.6)) w.d = 1; } person(D, w.x, 0, w.z, won ? 0 : w.d * PI / 2, w.o, won ? 'cheer' : w.pose, T + i, 1.02); });
    person(D, me.x, 0, me.z, me.ry, HERO, won ? 'cheer' : me.pose, T * (me.pose === 'walk' ? 1.3 : 1), 1.16);
    D.at(me.x, 3.2 + Math.abs(sin(T * 4)) * 0.2, me.z); if (state === 'free' || state === 'walk') D.b(0, 0.24, 0, 0.6, 0.2, 0.2, YEL).b(0, 0.06, 0, 0.36, 0.2, 0.2, YEL).b(0, -0.12, 0, 0.14, 0.2, 0.2, YEL);
    // forklift
    if (lift.a > 0) { lift.a -= dt; } else { lift.x += lift.d * 2.6 * dt; if (Math.abs(lift.x) > 7.4 && Math.sign(lift.x) === lift.d) { lift.d *= -1; lift.a = 0.9; } } const ry = lift.d > 0 ? (lift.a > 0 ? PI * lift.a / 0.9 : 0) : PI - (lift.a > 0 ? PI * lift.a / 0.9 : 0); D.at(lift.x, 0, 5.85, ry, 0.95); D.b(-0.2, 0.35, 0, 2.2, 0.75, 1.3, ORG).b(-1.1, 0.5, 0, 0.6, 1.0, 1.3, DK); [[-0.9, 0.55], [0.7, 0.55], [-0.9, -0.55], [0.7, -0.55]].forEach(([x, z]) => D.b(x, 0, z, 0.62, 0.62, 0.3, '#1c1f27').b(x, 0.18, z * 1.02, 0.26, 0.26, 0.34, ST)); [[-1.1, 0.55], [-1.1, -0.55], [0.6, 0.55], [0.6, -0.55]].forEach(([x, z]) => D.b(x, 1.1, z, 0.1, 1.6, 0.1, DK)); D.b(-0.25, 2.7, 0, 1.95, 0.12, 1.35, DK).b(1.0, 0.1, 0.35, 0.12, 2.9, 0.12, DK).b(1.0, 0.1, -0.35, 0.12, 2.9, 0.12, DK).b(1.7, 0.12, 0, 1.4, 0.1, 1.0, STD).b(1.75, 0.22, 0, 1.1, 0.9, 1.1, WOOD).b(1.75, 0.22, 0, 0.16, 0.92, 1.12, '#e6cfa2'); person(D, lift.x - 0.3 * Math.cos(ry), 0.62, 5.85 + 0.3 * sin(ry), ry + PI / 2, { hat: WH, vest: YEL, skin: '#7a4a30' }, 'sit', T, 0.9);
    D.at(); for (let i = 0; i < 38; i++) { const x = -10.3 + i * 0.55 + belt % 0.55; if (x > 10.3) continue; const full = x > 3.2; D.b(x, 1.19, -5.2, 0.28, 0.5, 0.28, full ? '#2f9e5b' : '#bfe3ee').b(x, 1.34, -5.2, 0.3, 0.2, 0.3, WH).b(x, 1.69, -5.2, 0.13, 0.2, 0.13, full ? '#2f9e5b' : '#bfe3ee'); if (full) D.b(x, 1.88, -5.2, 0.17, 0.09, 0.17, ORG); }
    if (!ok(3)) for (let i = 0; i < 5; i++) { const q = (T * 0.7 + i / 5) % 1, z = 0.2 + q * 0.45; D.b(-0.35 + sin(i * 2 + q * 5) * 0.3, 2.3 + q * 2.4, 1.2, z, z, z, q > 0.5 ? '#cfd3da' : '#f2f3f5'); }
    if (!ok(0)) for (let i = 0; i < 3; i++) { const q = (T * 0.4 + i / 3) % 1; D.b(-8.4 + i * 0.8, 3.4 - q * 3.2, 1.9 + sin(q * 8 + i) * 0.4, 0.45, 0.04, 0.55, '#fffdf4', q * 6); }
    [[-8.3, 0.85], [-6, -1.7], [4.6, 2.5], [-1.1, 3.0], [1, -3.5], [8.4, 0.3]].forEach(([x, z], i) => { if (!ok(i) && !won) { const y = 2.95 + Math.abs(sin(T * 5 + i)) * 0.25; D.b(i === 1 ? -7.1 + ((T * 1.5) % 4 < 2 ? (T * 1.5) % 4 : 4 - (T * 1.5) % 4) : x, y + 0.26, z, 0.2, 0.5, 0.2, '#e8450f').b(i === 1 ? -7.1 + ((T * 1.5) % 4 < 2 ? (T * 1.5) % 4 : 4 - (T * 1.5) % 4) : x, y, z, 0.2, 0.18, 0.2, '#e8450f'); } });
    bits.forEach((b) => D.b(b.x, b.y, b.z, b.s, b.s, b.s, b.c, b.l * 5)); D.done();
  }
  function step(dt) {
    T += dt; if (fixed.has(4)) belt += dt * 1.5; me.pose = 'stand';
    if (state === 'walk') { let m = me.v * dt; while (m > 0 && me.path.length) { const [x, z] = me.path[0], dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d > 0.05) me.ry = Math.atan2(dx, dz); if (d <= m) { me.x = x; me.z = z; m -= d; me.path.shift(); } else { me.x += dx / d * m; me.z += dz / d * m; m = 0; } } me.pose = 'walk'; if (!me.path.length) arrive(); }
    else if (state === 'work') { me.pose = 'work'; me.hold -= dt; if (Math.random() < 0.4) burst(me.x + sin(me.ry), 1.6, me.z + Math.cos(me.ry), 1); if (me.hold <= 0) mend(me.go); }
    else if (state === 'free' && (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown)) { const h = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), v = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0), a = Math.atan2(h, v) + az; if (h || v) { const nx = clamp(me.x + sin(a) * 6 * dt, -10, 10), nz = clamp(me.z + Math.cos(a) * 6 * dt, -4, 6.6), hit = (x, z) => [[-1.4, 1.2, 3.1, 1.3], [4.4, 0.5, 1.1, 0.9], [8.5, -1.5, 1.9, 0.9], [-7.6, 1.6, 1.8, 1.4], [-7.9, -3.4, 2, 0.6]].some(([bx, bz, w, d]) => Math.abs(x - bx) < w && Math.abs(z - bz) < d); if (!hit(nx, me.z)) me.x = nx; if (!hit(me.x, nz)) me.z = nz; me.ry = a; me.pose = 'walk'; if (pan) px = me.x; } }
    for (let i = bits.length; i--;) { const b = bits[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= (b.g ?? 16) * dt; if ((b.l -= dt) < 0 || b.y < 0) bits.splice(i, 1); }
    if (state === 'won' && !calm.matches && bits.length < 160) for (let i = 0; i < 2; i++) bits.push({ x: (Math.random() - 0.5) * 20, y: 11, z: (Math.random() - 0.5) * 13, vx: 0, vy: -2, vz: 0, g: 1.2, l: 6, s: 0.24, c: [YEL, ORG, WH, BL, '#45c077'][Math.random() * 5 | 0] });
  }

  // ---- the pop-ups
  const us = () => { const b = $('.us', card), y = ours.has(now); b.setAttribute('aria-pressed', y); b.textContent = y ? 'Added to my list' : 'This happens to us'; };
  function show(i) { now = i; const d = DATA[i]; $('.was', card).textContent = d.q; $('h2', card).textContent = d.h; const a = $('.feat a', card); a.textContent = d.f; a.href = d.u; $('ul', card).replaceChildren(...d.t.map((t) => Object.assign(document.createElement('li'), { textContent: t }))); us(); $('.next', card).textContent = fixed.size === 6 ? 'See the plant running' : 'Help the next one'; card.classList.remove('l', 'r'); card.classList.add(P[i].c[0] < 1.7 ? 'r' : 'l'); card.classList.add('on'); game.classList.add('open'); card.scrollTop = 0; card.focus({ preventScroll: true }); }
  function close(focus = true) { timers.forEach(clearTimeout); timers = []; card.classList.remove('on'); win.classList.remove('on'); game.classList.remove('open'); if (focus && now >= 0) tags[now].focus({ preventScroll: true }); now = -1; state = 'free'; }
  function go(i) { if (state === 'walk' || state === 'work') return; close(false); beep(520, 0, 0.06); walkTo(i); }
  $('.us', card).onclick = () => { ours.has(now) ? ours.delete(now) : ours.add(now); beep(880, 0, 0.08); us(); };
  $('.next', card).onclick = () => { if (fixed.size === 6) return finish(); let n = now; do n = (n + 1) % 6; while (fixed.has(n)); go(n); };
  const picks = () => (ours.size ? [...ours].sort() : DATA.map((_, i) => i));
  function finish() { card.classList.remove('on'); state = 'won'; now = -1; game.classList.add('open'); px = 0; [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => beep(262 * 2 ** (n / 12), i * 0.11, 0.16)); $('.lead', win).textContent = ours.size ? 'You said these happen at your plant. Here is what fixes them:' : 'You helped all six people. Here is what did it:'; $('ul', win).replaceChildren(...picks().map((i) => { const li = document.createElement('li'), b = document.createElement('strong'); b.textContent = DATA[i].q + ' '; li.append(b, DATA[i].f); return li; })); $('#copy').textContent = 'Copy my list'; later(() => { win.classList.add('on'); win.focus({ preventScroll: true }); }, calm.matches ? 0 : 2300); }
  $('#copy').onclick = async (e) => { const t = 'What slows our plant down:\n' + picks().map((i) => `- ${DATA[i].q} (${DATA[i].f})`).join('\n'); try { await navigator.clipboard.writeText(t); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy blocked by browser'; } };
  $('#again').onclick = () => { fixed.clear(); ours.clear(); before.forEach((o) => { o.m.visible = true; }); after.forEach((o) => { o.m.visible = false; }); tags.forEach((t) => t.classList.remove('ok')); segs.forEach((t) => t.classList.remove('on')); $('#count').textContent = '0 of 6 helped'; bits.length = 0; close(false); cv.focus({ preventScroll: true }); };
  tags.forEach((b, i) => { b.onclick = () => go(i); }); $$('.x').forEach((b) => { b.onclick = () => close(); });

  // ---- controls
  const keys = {}; let sx = null, s0 = 0, moved = 0;
  cv.onpointerdown = (e) => { sx = e.clientX; s0 = px; moved = 0; }; addEventListener('pointermove', (e) => { if (sx === null) return; moved = Math.max(moved, Math.abs(e.clientX - sx)); if (pan && moved > 6 && state === 'free') px = clamp(s0 - (e.clientX - sx) / view.u, -7, 7); }); addEventListener('pointerup', () => { sx = null; }); addEventListener('pointercancel', () => { sx = null; });
  const near = (e) => { const b = cv.getBoundingClientRect(); let q = -1, m = 85; P.forEach((p, i) => { tmp.set(...p.c).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W + b.left - e.clientX, (1 - tmp.y) / 2 * H + b.top - e.clientY); if (d < m) { m = d; q = i; } }); return q; };
  cv.onclick = (e) => { if (moved > 6) return; if (state === 'talk' || state === 'won') return close(false); const i = near(e); if (i >= 0) go(i); }; cv.onmousemove = (e) => { cv.style.cursor = state === 'free' && near(e) >= 0 ? 'pointer' : ''; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && game.classList.contains('open')) return close(); if (document.activeElement !== cv) return; if (e.key.startsWith('Arrow')) { keys[e.key] = 1; e.preventDefault(); } if ((e.key === 'Enter' || e.key === ' ') && state === 'free') { e.preventDefault(); let q = -1, m = 4.5; P.forEach((p, i) => { const d = Math.hypot(p.s[0] - me.x, p.s[1] - me.z); if (d < m) { m = d; q = i; } }); if (q >= 0) go(q); } }); addEventListener('keyup', (e) => { delete keys[e.key]; }); cv.onblur = () => Object.keys(keys).forEach((q) => delete keys[q]);

  // ---- sound, off until asked for
  let ac, on = false, loop; const snd = $('#snd'); function beep(f, t, d, type = 'square', v = 0.05) { if (!on) return; const a = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.linearRampToValueAtTime(0.0001, a + d); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + d); }
  snd.onclick = () => { on = !on; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); snd.textContent = on ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', on); clearInterval(loop); if (on) { let n = 0; const bass = [0, 0, 7, 0, 5, 5, 12, 5, 3, 3, 10, 3, 7, 7, 14, 10]; loop = setInterval(() => { if (document.hidden || !seen) return; beep(98 * 2 ** (bass[n % 16] / 12), 0, 0.14, 'triangle', 0.09); if (n % 4 === 2) beep(392 * 2 ** ([0, 5, 3, 7][(n >> 2) % 4] / 12), 0, 0.07, 'square', 0.014); n++; }, 200); } };

  // ---- 30 frames a second, only while on screen
  let seen = true, prev = 0; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(game);
  const tick = (dt) => { step(dt); people(dt); shoot(dt); r.render(s, cam); };
  const frame = (t) => { requestAnimationFrame(frame); if (!seen || document.hidden || t - prev < 32) return; const dt = Math.min(0.06, (t - prev) / 1000); prev = t; tick(calm.matches && state === 'free' ? 0.0001 : dt); };
  addEventListener('resize', size); px = -1.5; size(); tick(0.001); game.classList.add('ready'); requestAnimationFrame(frame);
}

// ---- the pricing crew: one block worker for every license on the sliders
{
const pc = $('#crowd'); let K, B, D, live = false, last = 0, T = 0, hop = 0, wide = 13; const folk = [], HAT = [WH, YEL, WH, ORG], SK = ['#f0b48a', '#a8663f', '#d99a6c', '#7a4a30', '#f3c3a0'], TP = ['#3b5b94', '#4c7a55', '#7a3f8c'], HR = ['#2a1a12', '#b5532a', '#5b3a20', '#15100e'], DOOR = [-6, -1.2];
const guests = [{ x: -1, d: 1, v: 0.9, o: { top: '#46b3a5', skin: '#f0b48a', hair: '#5b3a20' } }, { x: 4, d: -1, v: 0.7, o: { top: '#d95f8c', skin: '#a8663f', hair: '#15100e' } }];
const look = (f) => (f.kind === 't' ? { hat: HAT[f.id % 4], vest: f.id % 4 === 3 ? YEL : ORG, top: TP[f.id % 3], skin: SK[(f.id * 3 + 1) % 5] } : { top: BL, skin: SK[(f.id * 2 + 3) % 5], hair: HR[f.id % 4] });
function seats() {
  const n = { t: +$('#techs').value, a: +$('#admins').value }; for (const kind of ['t', 'a']) { const mine = folk.filter((f) => f.kind === kind && !f.out); while (mine.length < n[kind]) { let f = folk.find((q) => q.kind === kind && q.out); if (!f) { f = { kind, id: [...Array(130).keys()].find((q) => !folk.some((o) => o.kind === kind && o.id === q)), x: DOOR[0], z: DOOR[1], ry: 0, wait: calm.matches ? 0 : mine.filter((m) => m.wait > 0).length * 0.06 }; folk.push(f); } f.out = false; mine.push(f); } while (mine.length > n[kind]) { const f = mine.pop(); f.out = true; f.tx = DOOR[0]; f.tz = DOOR[1]; f.wait = 0; }
    const rows = kind === 'a' ? 1 : n.t < 9 ? 1 : n.t < 27 ? 2 : n.t < 55 ? 3 : 5, per = Math.ceil(n[kind] / rows), gap = Math.min(1.25, 9.6 / Math.max(1, per - 1)); mine.forEach((f, i) => { const q = i % rows; f.tx = -3.4 + (i / rows | 0) * gap + (q % 2) * gap / 2; f.tz = kind === 'a' ? 3.3 : 1.7 - q * 0.8; }); }
  $('#crewline').textContent = `Your crew: ${n.t} technician${n.t === 1 ? '' : 's'} and ${n.a} admin${n.a === 1 ? '' : 's'}`;
}
function init() {
  K = studio(pc, 10); B = new Boxes(K.s, 200); D = new Boxes(K.s, 3000, true); B.b(0.6, -0.4, 0.6, 15.6, 0.4, 7.6, DK).b(0.6, 0, 0.6, 15.2, 0.06, 7.2, '#cfccc4'); for (let i = 0; i < 12; i++) B.b(-6 + i * 1.25, 0.06, 2.5, 0.7, 0.02, 0.14, YEL); B.b(-6, 0, -2.1, 2.3, 4, 1.6, BL).b(-6, 4, -2.1, 2.5, 0.3, 1.8, BLD).b(-6, 0, -1.28, 1.3, 2.7, 0.06, DK).b(-6, 2.7, -1.2, 1.5, 0.14, 0.3, ORG).b(-6, 3.1, -1.27, 1.4, 0.5, 0.06, WH).b(-6.3, 3.25, -1.23, 0.5, 0.2, 0.04, BLD).b(-5.65, 3.25, -1.23, 0.2, 0.2, 0.04, ORG); B.done(); fit(); new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(pc);
}
function fit() { const w = pc.clientWidth, h = pc.clientHeight, a = 0.3, e = 0.5, u = w / 16.4; K.r.setPixelRatio(1); K.r.setSize(Math.ceil(w / 2), Math.ceil(h / 2), false); Object.assign(K.cam, { left: -w / 2 / u, right: w / 2 / u, top: h / 2 / u, bottom: -h / 2 / u }); K.cam.position.set(0.6 + sin(a) * Math.cos(e) * 40, 1.6 + sin(e) * 40, 0.4 + Math.cos(a) * Math.cos(e) * 40); K.cam.lookAt(0.6, 1.6, 0.4); K.cam.updateProjectionMatrix(); seats(); draw(0.001); }
const sign = ['1111100111110', '1000101010001', '1110110011101', '1000101010001'];
function draw(dt) {
  T += dt; if (hop > 0) hop -= dt; D.n = 0; D.base.identity();
  if (Math.abs(guests[0].x - guests[1].x) < 3.1) { const l = guests[0].x < guests[1].x ? 0 : 1; guests[l].d = -1; guests[1 - l].d = 1; }
  guests.forEach((g, i) => { g.x += g.v * g.d * dt; if (g.x > 7.2) g.d = -1; if (g.x < -3.6) g.d = 1; g.x = clamp(g.x, -3.7, 7.3); person(D, g.x, 0, -2.6, g.d * PI / 2, g.o, 'walk', T + i, 1); D.at(g.x, 0, -2.6).b(0, 2, 0, 0.12, 1.1, 0.12, DK).b(0, 3.0, 0, 2.5, 1.0, 0.14, '#38b56a'); word3(-1.05, 3.24, 0.09); D.at(); });
  folk.forEach((f) => { if (f.wait > 0) { f.wait -= dt; return; } const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz), v = Math.max(3.4, d * 2.4) * dt; f.go = d > 0.03; if (calm.matches || d <= v) { f.x = f.tx; f.z = f.tz; } else { f.x += dx / d * v; f.z += dz / d * v; } f.ry = f.go ? Math.atan2(dx, dz) : 0.25; const wave = hop > 0 || (T * 0.5 + f.id * 0.37) % 5 < 0.5; person(D, f.x, 0, f.z, f.ry, look(f), f.go ? 'walk' : wave ? 'cheer' : f.kind === 'a' ? 'hold' : 'stand', T + f.id * 0.6, 1); });
  for (let i = folk.length; i--;) if (folk[i].out && !folk[i].go && !(folk[i].wait > 0)) folk.splice(i, 1); D.done(); K.r.render(K.s, K.cam);
}
const L3 = { F: ['111', '100', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'] }; function word3(x, y, z) { [...'FREE'].forEach((ch, i) => L3[ch].forEach((row, j) => [...row].forEach((b, q) => { if (b === '1') D.b(x + i * 0.56 + q * 0.13, y + (4 - j) * 0.12, z, 0.13, 0.12, 0.05, WH); }))); }
['techs', 'admins'].forEach((n) => $('#' + n).addEventListener('input', () => { if (K) { seats(); if (calm.matches) draw(0.001); } })); pc.onclick = () => { hop = 1.6; }; addEventListener('resize', () => { if (K) fit(); });
seatsText(); function seatsText() { $('#crewline').textContent = ''; }
new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); try { init(); } catch { pc.remove(); } } }, { rootMargin: '500px' }).observe(pc);
const run = (t) => { requestAnimationFrame(run); if (!K || !live || document.hidden || calm.matches || t - last < 32) return; const dt = Math.min(0.06, (t - last) / 1000); last = t; draw(dt); }; requestAnimationFrame(run);
}
