// MicroMain block plant. Everything is a box, and every texture is worked out in the shader, so there are no image files to load.
import * as THREE from './three.module.min.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI, sin = Math.sin;
const game = $('#game'), cv = $('#cv'), card = $('#card'), win = $('#win'), tags = $$('.spot'), segs = $$('#bar i');

// ---- boxes: everything on screen is one of these
const BOX = new THREE.BoxGeometry(1, 1, 1), M4 = THREE.Matrix4, V3 = THREE.Vector3, Q = THREE.Quaternion, E3 = THREE.Euler, col = new THREE.Color();
// Block textures, drawn as chunky squares: 0 plain, 1 planks, 2 bricks, 3 stone tiles, 4 metal, 5 grass and leaves, 6 flat
function blockMaterial(px) {
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => {
    s.uniforms.px = { value: px }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying vec3 vB,vS,vF;varying float vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vB=(position+.5)*vS;vF=normal;vK=kind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float px;varying vec3 vB,vS,vF;varying float vK;float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}').replace('#include <color_fragment>', `#include <color_fragment>
    {vec3 f=abs(vF);vec2 uv=f.x>.5?vB.zy:f.y>.5?vB.xz:vB.xy,sz=f.x>.5?vS.zy:f.y>.5?vS.xz:vS.xy;vec2 t=floor(uv/px+.001);float sd=floor(dot(vColor,vec3(37.,91.,53.))*7.)+dot(f,vec3(3.,7.,11.));
    float n=floor(hh(vec3(t,sd))*4.)/3.-.5,m=1.;vec2 e=min(uv,sz-uv);
    if(vK<.5)m+=n*.13;
    else if(vK<1.5){float r=floor(t.y/3.);m+=n*.16+(hh(vec3(r,sd,4.))-.5)*.16;if(mod(t.y,3.)<.5||mod(t.x+r*5.,11.)<.5)m*=.76;}
    else if(vK<2.5){float r=floor(t.y/3.);m+=n*.1+(hh(vec3(floor((t.x+mod(r,2.)*3.)/6.),r,sd))-.5)*.2;if(mod(t.y,3.)<.5||mod(t.x+mod(r,2.)*3.,6.)<.5)m*=.8;}
    else if(vK<3.5){m+=n*.11;if(e.x<px||e.y<px)m*=.88;}
    else if(vK<4.5){m+=n*.05;if(e.x<px*.8||e.y<px*.8)m*=.86;else if(e.x<px*1.6&&uv.x<sz.x*.5||e.y<px*1.6&&uv.y>sz.y*.5)m*=1.1;}
    else if(vK<5.5)m+=n*.42;
    diffuseColor.rgb*=m;}`); }; m.customProgramCacheKey = () => 'block' + px; return m;
}
class Boxes { // a pile of boxes drawn in one go
  constructor(parent, max, live, px = 0.125) { this.m = new THREE.InstancedMesh(BOX.clone(), blockMaterial(px), max); this.kinds = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.m.geometry.setAttribute('kind', this.kinds); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.count = 0; if (live) { this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.kinds.setUsage(THREE.DynamicDrawUsage); } parent.add(this.m); this.n = 0; this.t = 0; this.base = new M4(); }
  k(t) { this.t = t; return this; }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(new V3(x, y, z), new Q().setFromEuler(new E3(0, ry, 0)), new V3(s, s, s)); this.t = 0; return this; }
  raw(mat, c) { this.kinds.array[this.n] = this.t; this.m.setMatrixAt(this.n, mat); this.m.setColorAt(this.n++, col.set(c)); }
  b(x, y, z, w, h, d, c, ry = 0) { const t = new M4().compose(new V3(x, y + h / 2, z), new Q().setFromEuler(new E3(0, ry, 0)), new V3(w, h, d)); this.raw(t.premultiply(this.base), c); return this; } // y is the bottom
  disc(x, y, z, r, h, c, v = 0.34) { for (let q = -r + v / 2; q < r; q += v) this.b(x, y, z + q, Math.max(v, Math.round(2 * Math.sqrt(Math.max(0, r * r - q * q)) / v) * v), h, v, c); return this; }
  rodX(x, y, z, r, l, c, v = 0.26) { for (let q = -r + v / 2; q < r; q += v) this.b(x, y + q - v / 2, z, l, v, Math.max(v, Math.round(2 * Math.sqrt(Math.max(0, r * r - q * q)) / v) * v), c); return this; }
  done() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = this.kinds.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; return this; }
}

// ---- people
const shades = {}, shade = (c) => shades[c] || (shades[c] = '#' + new THREE.Color(c).multiplyScalar(0.72).getHexString());
const T0 = new M4(), T1 = new M4(), T2 = new M4(), qx = new Q(), one = new V3(1, 1, 1);
function person(D, x, y, z, ry, o, pose, t, s = 1) {
  const { hat, top = '#3b5b94', vest, leg = '#2b3550', skin = '#f0b48a', hair = '#3b2218' } = o; let la = 0, ra = 0, ll = 0, rl = 0, lz = 0, dy = 0, lean = 0, nod = 0; const w = sin(t * 11);
  if (pose === 'walk') { ll = w * 0.75; rl = -w * 0.75; la = -w * 0.7; ra = w * 0.7; dy = Math.abs(sin(t * 11)) * 0.07; } if (pose === 'panic') { la = ra = PI - 0.35; lz = 0.35; la += sin(t * 15) * 0.35; ra -= sin(t * 15) * 0.35; dy = Math.abs(sin(t * 9)) * 0.16; nod = sin(t * 13) * 0.25; } if (pose === 'cheer') { la = ra = PI; lz = 0.3; dy = Math.abs(sin(t * 7)) * 0.55; }
  if (pose === 'work') { ra = 1.9 + sin(t * 14) * 0.75; la = 0.8; lean = 0.18; } if (pose === 'hold') { la = ra = 1.35; nod = 0.15; } if (pose === 'carry') { ll = w * 0.6; rl = -w * 0.6; la = ra = 1.25; dy = Math.abs(w) * 0.05; } if (pose === 'sit') { ll = rl = 1.45; la = 1.0 + sin(t * 12) * 0.12; ra = 1.0 - sin(t * 12) * 0.12; dy = -0.28; } if (pose === 'desk') { ll = rl = 1.45; la = ra = 2.5; dy = -0.28; nod = 0.3 + sin(t * 3) * 0.1; } if (pose === 'think') { ra = 2.4; nod = sin(t * 2) * 0.2; }
  D.t = 0; T0.compose(new V3(x, y + dy * s, z), qx.setFromEuler(new E3(lean, ry, 0, 'YXZ')), new V3(s, s, s)); const Hp = 0.86, Sh = 1.6;
  const part = (px, py, pz, ax, az, ox, oy, oz, w2, h, d, c) => { T1.compose(new V3(px, py, pz), qx.setFromEuler(new E3(-ax, 0, az)), one); T2.compose(new V3(ox, oy, oz), qx.identity(), new V3(w2, h, d)); D.raw(T1.multiply(T2).premultiply(T0), c); };
  [[-1, ll], [1, rl]].forEach(([m, a]) => { part(m * 0.146, Hp, 0, a, 0, 0, -0.33, 0, 0.288, 0.66, 0.288, leg); part(m * 0.146, Hp, 0, a, 0, 0, -0.76, 0, 0.296, 0.2, 0.3, '#2a2622'); });
  part(0, Hp, 0, 0, 0, 0, 0.43, 0, 0.576, 0.864, 0.288, top); if (vest) { part(0, Hp, 0, 0, 0, 0, 0.45, 0, 0.61, 0.8, 0.33, vest); D.t = 6; part(0, Hp, 0, 0, 0, 0, 0.26, 0, 0.625, 0.085, 0.345, '#f4f2c8'); [-1, 1].forEach((m) => part(m * 0.17, Hp, 0, 0, 0, 0, 0.57, 0, 0.085, 0.56, 0.345, '#f4f2c8')); D.t = 0; } else part(0, Hp, 0, 0, 0, 0, 0.03, 0, 0.59, 0.07, 0.3, '#2a2622');
  const out = (a, m) => m * lz * (a > 2 ? 1 : -1); [[-1, la], [1, ra]].forEach(([m, a]) => { part(m * 0.436, Sh, 0, a, out(a, m), 0, -0.2, 0, 0.288, 0.64, 0.288, top); part(m * 0.436, Sh, 0, a, out(a, m), 0, -0.63, 0, 0.27, 0.23, 0.27, skin); if (m === 1 && pose === 'work') { D.t = 4; part(0.436, Sh, 0, a, 0, 0, -0.72, 0.34, 0.1, 0.1, 0.7, '#d5dbe4'); part(0.436, Sh, 0, a, 0, 0, -0.72, 0.72, 0.3, 0.12, 0.2, '#d5dbe4'); D.t = 0; } });
  const H = (ox, oy, oz, w2, h, d, c) => part(0, 1.728, 0, nod, 0, ox, oy, oz, w2, h, d, c), F = 0.29; H(0, 0.288, 0, 0.576, 0.576, 0.576, skin); H(0, 0.5, -0.01, 0.6, 0.17, 0.6, hair); H(0, 0.33, -0.2, 0.6, 0.4, 0.2, hair); [-1, 1].forEach((m) => H(m * 0.272, 0.4, 0.02, 0.06, 0.2, 0.3, hair));
  D.t = 6; [-1, 1].forEach((e) => { H(e * 0.145, 0.27, F, 0.144, 0.075, 0.014, '#ffffff'); H(e * 0.109, 0.27, F + 0.003, 0.072, 0.075, 0.014, o.eye || '#3b4a8c'); }); const open = pose === 'panic' || pose === 'desk' || pose === 'cheer'; H(0, open ? 0.1 : 0.12, F, open ? 0.2 : 0.17, open ? 0.12 : 0.045, 0.014, open ? '#6b231c' : '#8a4b36'); H(0, 0.19, F, 0.09, 0.06, 0.02, shade(skin)); D.t = 0;
  if (hat) { D.t = 4; H(0, 0.55, 0, 0.66, 0.2, 0.66, hat); H(0, 0.69, 0, 0.42, 0.1, 0.52, hat); H(0, 0.455, 0.07, 0.72, 0.055, 0.8, hat); D.t = 0; }
  if (pose === 'carry') { D.t = 1; part(0, 1.12, 0.6, 0, 0, 0, 0, 0, 0.72, 0.62, 0.62, '#b98652'); D.t = 6; part(0, 1.12, 0.6, 0, 0, 0, 0, 0, 0.13, 0.64, 0.64, '#e6cfa2'); D.t = 0; } if (pose === 'hold') { D.t = 6; part(0, 1.38, 0.66, 0.5, 0, 0, 0, 0, 0.3, 0.44, 0.06, '#17151c'); part(0, 1.38, 0.69, 0.5, 0, 0, 0, 0, 0.23, 0.34, 0.03, '#9ed0ff'); D.t = 0; }
}
const ORG = '#ff7a2a', WH = '#f7f6f1', YEL = '#ffd23f', DK = '#14284f', BL = '#2f6fd6', BLD = '#1f4fa3', ST = '#aeb9cc', STD = '#7f8ba3', WOOD = '#b98652';
const crew = [{ top: '#6fa5f2', skin: '#f3c3a0', hair: '#b5532a' }, { top: '#fbfaf5', leg: '#3a3550', skin: '#a8663f', hair: '#1c1210' }, { hat: WH, vest: ORG, skin: '#d99a6c' }, { hat: ORG, vest: ORG, skin: '#7a4a30' }, { hat: WH, vest: ORG, top: '#4c7a55', skin: '#f0b48a' }, { hat: ORG, vest: ORG, top: '#4c7a55', skin: '#c98757' }], HERO = { hat: YEL, vest: BL, top: '#fbfaf5', leg: DK };

// ---- the stage
function studio(canvas, span) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight('#eef6ff', '#b9b2a4', 2.15)); const l = new THREE.DirectionalLight('#fff2dc', 2.6); l.position.set(-12, 19, 17); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 70 }); l.shadow.bias = -0.001; l.shadow.normalBias = 0.04; s.add(l, l.target); return { r, s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160), l };
}
let G; try { G = studio(cv, 19); } catch (e) { document.documentElement.classList.add('nogl'); }
if (G) play();

function play() {
  const { r, s, cam } = G, S = new Boxes(s, 3600), D = new Boxes(s, 1400, true, 0.072), before = [], after = []; for (let i = 0; i < 6; i++) { before.push(new Boxes(s, 260)); after.push(new Boxes(s, 260)); }
  const all = (f) => [S, D, ...before, ...after].forEach(f);
  // a floating piece of land
  const rnd = (() => { let q = 11; return () => (q = (q * 16807) % 2147483647) / 2147483647; })(), GR = ['#6fae45', '#79b84c', '#68a641'], DI = ['#8b6242', '#7d5739', '#946a48'];
  for (let x = -12; x <= 12; x++) for (let z = -9; z <= 8; z++) { const rim = Math.abs(x) > 11 || z < -8 || z > 7, inside = Math.abs(x) < 10.6 && z > -7.4 && z < 6.9; if (!inside) { S.k(5).b(x, -0.36, z, 1, 0.3, 1, GR[(rnd() * 3) | 0]); S.k(5).b(x, -1.06, z, 1, 0.7, 1, DI[(rnd() * 3) | 0]); } if (z === 8 || x === 12) { S.k(5).b(x, -2.06, z, 1, 1, 1, DI[(rnd() * 3) | 0]); if (rnd() > 0.35) S.k(3).b(x, -3.06, z, 1, 1, 1, rnd() > 0.5 ? '#85878c' : '#77797e'); if (rnd() > 0.75) S.k(3).b(x, -4.06, z, 1, 1, 1, '#6d6f75'); } }
  S.k(0).b(-0.5, -3, -0.6, 23, 2.6, 16, '#6e4d33');
  const tree = (x, z, h) => { S.at(x, -0.06, z).k(1).b(0, 0, 0, 0.6, h, 0.6, '#7a5532'); S.k(5); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = 0; c < 3; c++) if (c < 2 || (!a && !b) || (Math.abs(a) + Math.abs(b) === 1 && rnd() > 0.3)) if (Math.abs(a) + Math.abs(b) < 2 || rnd() > 0.25) S.b(a * 0.75, h - 0.3 + c * 0.75, b * 0.75, 0.75, 0.75, 0.75, ['#3f8a3a', '#4a9a42', '#377d34'][(rnd() * 3) | 0]); S.at(); };
  tree(11.6, -7.6, 2.0); tree(-11.3, 7.4, 1.2); [[11.7, -3, '#ff5a4a'], [11.6, 1.4, '#ffd23f'], [-8, 7.6, '#ffd23f'], [-4.5, 7.8, '#ff5a4a'], [6.4, 7.7, '#ffffff'], [11.7, 5, '#ffffff'], [1.2, 7.7, '#ffd23f'], [-11.5, 3.4, '#ff5a4a']].forEach(([x, z, c]) => S.k(6).b(x, -0.06, z, 0.09, 0.32, 0.09, '#3f8a3a').b(x, 0.24, z, 0.24, 0.2, 0.24, c)); for (let i = 0; i < 26; i++) { const e = rnd() > 0.45; S.k(5).b(e ? -11 + rnd() * 22 : 11.3 + rnd() * 0.8, -0.06, e ? 7.3 + rnd() * 0.9 : -7 + rnd() * 14, 0.1, 0.2 + rnd() * 0.16, 0.1, '#5a9a3a'); }
  // room
  S.k(3); for (let x = -10; x <= 10; x++) for (let z = -7; z <= 6; z++) S.b(x, -0.4, z, 1, 0.4, 1, (x + z) % 2 ? '#c4c5c6' : '#b6b8ba'); S.b(0, -0.4, 6.85, 21, 0.4, 0.7, '#8d9096');
  S.k(2).b(0, 0, -7.7, 21.6, 1, 0.8, '#a4533f').k(3); for (let x = -10; x <= 10; x++) S.b(x + 0.0, 1, -7.7, 1, 1, 0.8, '#ece9e1').b(x, 2, -7.7, 1, 1, 0.8, '#e6e2d8').b(x, 3, -7.7, 1, 1, 0.8, '#ece9e1'); S.k(1).b(0, 4, -7.7, 21.8, 0.3, 1, '#7a5532');
  S.k(2).b(-10.9, 0, -0.5, 0.8, 1, 15, '#a4533f').k(3); for (let z = -7; z <= 6; z++) S.b(-10.9, 1, z, 0.8, 1, 1, '#e0dccf').b(-10.9, 2, z, 0.8, 1, 1, '#dad5c7').b(-10.9, 3, z, 0.8, 1, 1, '#e0dccf'); S.k(1).b(-10.9, 4, -0.5, 1, 0.3, 15.1, '#7a5532').k(6);
  for (let x = -7.6; x < 10; x += 5) { S.k(1).b(x, 1.6, -7.28, 3.5, 1.9, 0.08, '#8a5f38').k(4); for (let i = 0; i < 3; i++) S.b(x - 1.06 + i * 1.06, 1.75, -7.22, 0.94, 1.6, 0.06, '#a9dcf5'); }
  [4.5, 6.7].forEach((z) => { for (let x = -10; x < 11; x += 1) S.k(0).b(x, 0, z, 0.72, 0.03, 0.18, YEL); }); for (let i = 0; i < 7; i++) S.b(1.4 + i * 0.7, 0, 5.6, 0.4, 0.03, 1.7, WH);
  // pump
  S.at(-1.6, 0, 1.2).k(4).b(0, 0, 0, 5.4, 0.3, 1.9, DK).b(0, 0.3, 0, 5, 0.2, 1.5, '#3a4150').rodX(-1.4, 1.2, 0, 0.72, 1.7, BL).rodX(-2.4, 1.2, 0, 0.66, 0.35, BLD).b(-1.4, 1.95, 0, 0.7, 0.4, 0.6, BLD).b(-1.4, 0.5, 0, 1.3, 0.2, 1.1, DK).rodX(-0.35, 1.2, 0, 0.22, 0.5, ST).rodX(0.3, 1.2, 0, 0.42, 0.8, BLD).b(0.3, 0.5, 0, 0.4, 0.4, 0.5, DK).rodX(1.25, 1.2, 0, 0.82, 0.8, BL).rodX(1.75, 1.2, 0, 0.5, 0.2, ST).rodX(2.5, 1.2, 0, 0.3, 1.5, ST).b(3.2, 0, 0, 0.6, 1.5, 0.6, ST);
  for (let i = 0; i < 6; i++) S.b(-2.05 + i * 0.26, 1.9, 0, 0.08, 0.1, 0.9, BLD); S.b(1.25, 2, 0, 0.6, 1.9, 0.6, ST).b(1.25, 2.5, 0, 0.9, 0.2, 0.9, STD).b(1.25, 3.0, 0.5, 0.86, 0.16, 0.16, ORG).b(1.25, 2.65, 0.5, 0.16, 0.86, 0.16, ORG).b(1.25, 3.9, -2.9, 0.6, 0.6, 6.4, ST).b(3.0, 3.9, -6.4, 4.1, 0.6, 0.6, ST).b(4.6, 3.6, -7.0 + 0.6, 0.6, 0.5, 0.6, ST);
  // filler and conveyor
  S.at(3.2, 0, -5.4).k(4).disc(0, 0, -0.9, 1.0, 1.1, STD).disc(0, 1.1, -0.9, 0.4, 1.4, ST).disc(0, 2.45, -0.4, 1.35, 0.9, ST).disc(0, 3.35, -0.4, 1.0, 0.3, WH); for (let i = 0; i < 5; i++) S.b(-1 + i * 0.5, 1.95, 0.2, 0.14, 0.5, 0.14, STD);
  S.at().k(4).b(0, 0.95, -5.2, 21, 0.24, 0.9, '#4a5264').b(0, 1.12, -4.72, 21, 0.16, 0.1, ST).b(0, 1.12, -5.68, 21, 0.16, 0.1, ST); for (let x = -10; x < 11; x += 2.5) S.b(x, 0, -4.85, 0.2, 0.95, 0.2, STD).b(x, 0, -5.55, 0.2, 0.95, 0.2, STD);
  // desk, screen, cabinet, shelf: the parts that never change
  S.at(-7.6, 0, 1.9, 0.35).k(1).b(0, 0.95, 0, 2.7, 0.14, 1.2, WOOD).b(-1, 0, 0, 0.6, 0.95, 1, '#8a5a34').b(1, 0, 0, 0.6, 0.95, 1, '#8a5a34').b(-0.3, 0.5, -1.2, 0.7, 0.12, 0.7, DK).b(-0.3, 0.6, -1.5, 0.7, 0.8, 0.12, DK).b(-0.3, 0, -1.2, 0.16, 0.5, 0.16, STD);
  S.at(-7.9, 0, -3.3, 0.45).k(4).b(-1.3, 0, 0, 0.16, 2, 0.16, DK).b(1.3, 0, 0, 0.16, 2, 0.16, DK).b(0, 1.7, 0, 3.6, 2.1, 0.2, DK);
  S.at(4.4, 0, 0.5).k(4).b(0, 0, 0, 1.6, 0.2, 1, DK).b(0, 0.2, 0, 1.5, 2.6, 0.9, '#5a6b94').b(0, 0.35, 0.46, 1.3, 2.3, 0.04, '#6b7daa').b(-0.05, 1.0, 0.5, 0.8, 0.66, 0.04, WH); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x * 3 + y * 5 + x * y) % 3 !== 1) S.k(6).b(-0.32 + x * 0.13, 1.08 + y * 0.13, 0.53, 0.13, 0.13, 0.03, DK); S.b(0.24, 1.1, 0.53, 0.1, 0.46, 0.03, ORG);
  S.at(8.5, 0, -1.5, -0.1).k(4); [-1.5, 1.5].forEach((x) => [-0.45, 0.45].forEach((z) => S.b(x, 0, z, 0.14, 3.5, 0.14, DK))); [0.2, 1.1, 2.0, 2.9].forEach((y) => S.k(1).b(0, y, 0, 3.1, 0.12, 1.05, ORG));
  S.at().k(1).b(9.8, 0, 2.2, 0.9, 0.8, 0.9, WOOD).b(9.75, 0.8, 2.1, 0.8, 0.7, 0.8, '#c99a63', 0.3).b(9.2, 0, 3.2, 0.8, 0.7, 0.8, '#c99a63', 0.5).k(4).b(0.9, 0, 3.5, 0.8, 0.4, 0.4, ORG).b(0.9, 0.4, 3.5, 0.4, 0.1, 0.1, DK).disc(-5.4, 0, -6.6, 0.45, 1.2, ORG, 0.18).disc(-6.5, 0, -6.8, 0.45, 1.2, BL, 0.18).b(-9.9, 0, -6.6, 0.7, 0.6, 0.7, '#b5532a').b(-9.9, 0.6, -6.6, 0.3, 1.2, 0.3, '#3aa866').b(-9.7, 1.2, -6.5, 0.6, 0.4, 0.4, '#45c077').b(-10, 1.6, -6.7, 0.5, 0.4, 0.5, '#3aa866');
  // what changes: broken, then fixed
  { let b = before[0].at(-7.6, 0, 1.9, 0.35), a = after[0].at(-7.6, 0, 1.9, 0.35); [[-1.05, 12], [0.45, 9], [1.05, 14]].forEach(([x, n]) => { for (let i = 0; i < n; i++) b.b(x + (i % 3 - 1) * 0.04, 1.09 + i * 0.09, 0.1, 0.52, 0.08, 0.66, i % 2 ? '#fffdf4' : '#d6d0bf', (i % 5 - 2) * 0.06); }); [[-1.6, 1.4], [-0.6, 1.2], [0.3, 1.6], [1.2, 1.3], [2, 0.7], [-2, 0.5], [0.8, 2]].forEach(([x, z], i) => b.b(x, 0.01, z, 0.5, 0.03, 0.62, '#fffdf4', i)); a.b(0.35, 1.09, 0, 0.5, 0.06, 0.4, DK).b(0.35, 1.15, -0.05, 0.12, 0.2, 0.1, DK).b(0.35, 1.3, 0, 1.2, 0.8, 0.1, DK).b(0.35, 1.36, -0.06, 1.06, 0.66, 0.05, '#dff0ff').b(0.35, 1.36, 0.06, 1.06, 0.66, 0.02, '#e9eef8').b(-1, 1.09, 0.1, 0.5, 0.14, 0.6, '#fffdf4').b(1.15, 1.09, 0.2, 0.3, 0.3, 0.3, ORG); }
  { const b = before[1].at(-7.9, 0, -3.3, 0.45), a = after[1].at(-7.9, 0, -3.3, 0.45); const Z = [[0, 3], [1, 3], [2, 3], [2, 2], [1, 1.6], [1, 0]]; [-1.2, 0, 1.2].forEach((x) => Z.forEach(([p, q]) => b.b(x - 0.26 + p * 0.26, 2.0 + q * 0.36, 0.13, 0.26, 0.3, 0.04, ORG))); [1.4, 1.15, 1.25, 0.85, 0.6, 0.35].forEach((h, i) => a.b(-1.35 + i * 0.52, 1.9, 0.13, 0.36, h, 0.04, i > 3 ? ORG : '#8dbcff')); a.b(1.1, 3.4, 0.13, 0.9, 0.12, 0.04, '#45c077').b(1.3, 3.15, 0.13, 0.5, 0.12, 0.04, '#45c077'); }
  { const b = before[2].at(4.4, 0, 0.5), a = after[2].at(4.4, 0, 0.5); [-0.4, 0, 0.4].forEach((x, i) => { b.b(x, 2.2, 0.5, 0.26, 0.26, 0.08, i ? '#5a2a34' : '#ff3b1f'); a.b(x, 2.2, 0.5, 0.26, 0.26, 0.08, '#45c077'); }); }
  { before[3].at(-1.6, 0, 1.2).b(2.2, 0.01, 1.0, 1.7, 0.03, 0.9, '#7cc4ee').b(2.8, 0.01, 1.5, 0.8, 0.03, 0.6, '#7cc4ee').b(-1.4, 2.36, 0, 0.3, 0.3, 0.3, '#ff3b1f'); after[3].at(-1.6, 0, 1.2).b(-1.4, 2.36, 0, 0.3, 0.3, 0.3, '#45c077'); }
  { before[4].at(6.2, 0, -4.4).b(0, 0, 0, 0.16, 2.4, 0.16, DK).b(0, 2.4, 0, 0.4, 0.5, 0.4, '#ff3b1f'); after[4].at(6.2, 0, -4.4).b(0, 0, 0, 0.16, 2.4, 0.16, DK).b(0, 2.4, 0, 0.4, 0.5, 0.4, '#45c077'); }
  { const b = before[5].at(8.5, 0, -1.5, -0.1), a = after[5].at(8.5, 0, -1.5, -0.1), cs = [WOOD, BL, '#c99a63', '#46b3a5', WOOD]; b.b(1, 0.32, 0, 0.5, 0.5, 0.6, WOOD).b(-0.9, 2.12, 0, 0.5, 0.5, 0.6, BL); [0, 1, 2, 3].forEach((q) => { for (let i = 0; i < 5; i++) { const x = -1.16 + i * 0.58, y = 0.32 + q * 0.9; if (q === 2) a.k(4).b(x, y, 0.1, 0.46, 0.46, 0.3, ST).b(x, y + 0.13, 0.27, 0.2, 0.2, 0.04, ORG); else a.k((i + q) % 5 % 2 ? 0 : 1).b(x, y, 0, 0.5, q === 3 ? 0.4 : 0.52, 0.7, cs[(i + q) % 5]).k(6).b(x, y + 0.16, 0.36, 0.28, 0.14, 0.02, WH); } }); }
  [S, ...before, ...after].forEach((o) => o.done()); after.forEach((o) => { o.m.visible = false; });

  // ---- places: where you stand, which side, where the camera looks, where the bubble sits
  const P = [{ s: [-5.5, 2.9], f: 1, c: [-7.6, 1.4, 1.6], t: [-8.1, 3.7, 0.7] }, { s: [-4.3, -2.2], f: 0, c: [-7, 2, -2.8], t: [-6.5, 3.9, -3.2] }, { s: [6.3, 2.5], f: 1, c: [4.7, 1.6, 1.2], t: [3.9, 3.4, 1.8] }, { s: [1.5, 3.1], f: 1, c: [-1, 1.5, 1.6], t: [-2.6, 3.7, 2.6] }, { s: [-0.4, -3.3], f: 0, c: [1.6, 1.8, -4.6], t: [0.1, 4.4, -3.6] }, { s: [6.7, 1.0], f: 1, c: [8, 1.8, -0.8], t: [8.9, 4.8, -0.4] }];
  const fixed = new Set(), ours = new Set(), bits = []; let T = 0, belt = 0, state = 'free', now = -1, lookAt = -1, timers = [], run = 1; const later = (f, ms) => timers.push(setTimeout(f, ms));
  const me = { x: 2.9, z: 4.0, ry: 0.4, path: [], v: 9, go: -1, hold: 0, pose: 'stand' };

  // ---- camera
  const az = 0.44, el = 0.6, dir = new V3(sin(az) * Math.cos(el), sin(el), Math.cos(az) * Math.cos(el)), view = { x: 0, y: 0, z: 0, u: 40, sx: 0, sy: 0 }, goal = { ...view }; let W = 1, H = 1, soft = 1, pan = false, px = 0; const tmp = new V3();
  function size() { W = game.clientWidth; H = game.clientHeight; pan = W < 1000 && W / H < 1.35; r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * soft); r.setSize(W, H, false); aim(); Object.assign(view, goal); }
  function aim() { // u is screen pixels for one block unit
    const under = pan ? $('#say0 p').getBoundingClientRect().bottom - game.getBoundingClientRect().top + 14 : 0, home = pan ? Math.max(25, Math.min(W / 11.5, (H - under - 64) / 15)) : Math.min(W / 36, (H - 160) / 19); if (lookAt >= 0) { const c = P[lookAt].c; // one place to look at from the click until the pop-up closes
      Object.assign(goal, { x: c[0], y: c[1], z: c[2], u: home * (pan ? 1.2 : 1.45), sx: pan ? 0 : (c[0] < 1.7 ? -0.2 : 0.2) * W, sy: pan ? -0.27 * H : 0 }); } else if (pan) Object.assign(goal, { x: state === 'walk' ? me.x : px, y: 0.8, z: 0.4, u: home, sx: 0, sy: under - H / 2 + home * 9.6 }); else Object.assign(goal, { x: 0, y: 0.4, z: -0.4, u: home, sx: Math.max(0, Math.min(W * 0.125, (W - home * 29.6) / 2)), sy: 44 });
  }
  const speed = {}; function glide(dt) { // starts gently, stops gently, never overshoots
    if (calm.matches) return Object.assign(view, goal); const o = 2 / 0.42, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    for (const n in goal) { const d = view[n] - goal[n], v = speed[n] || 0, t = (v + o * d) * dt; speed[n] = (v - o * t) * e; view[n] = goal[n] + (d + t) * e; }
  }
  function shoot(dt) { aim(); game.classList.toggle('zoom', lookAt >= 0); glide(dt); const u = view.u, a = view.sx / u, b = view.sy / u; cam.left = -W / 2 / u - a; cam.right = W / 2 / u - a; cam.top = H / 2 / u + b; cam.bottom = -H / 2 / u + b; cam.position.set(view.x, view.y, view.z).addScaledVector(dir, 60); cam.lookAt(view.x, view.y, view.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); tags.forEach((t, i) => { tmp.set(...P[i].t).project(cam); t.style.transform = `translate(-50%,-100%) translate(${Math.round((tmp.x + 1) / 2 * W)}px,${Math.round((1 - tmp.y) / 2 * H)}px)`; }); }

  // ---- walking: two aisles, joined by two gaps
  const side = () => (me.z > 0.4 ? 1 : 0), aisle = [-2.4, 3.8];
  function walkTo(i) {
    const q = P[i], a = side(), p = [[me.x, aisle[a]]]; if (a !== q.f) { const g = [-4.9, 2.75].sort((m, n) => Math.abs(me.x - m) + Math.abs(q.s[0] - m) - Math.abs(me.x - n) - Math.abs(q.s[0] - n))[0]; p.push([g, aisle[a]], [g, aisle[q.f]]); } p.push([q.s[0], aisle[q.f]], q.s); let L = 0, x = me.x, z = me.z; p.forEach(([m, n]) => { L += Math.hypot(m - x, n - z); x = m; z = n; });
    me.path = p; me.v = Math.max(8, L / 1.25); me.go = lookAt = i; state = 'walk'; if (calm.matches) { [me.x, me.z] = q.s; me.path = []; arrive(); }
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
    if (lift.a > 0) { lift.a -= dt; } else { lift.x += lift.d * 2.6 * dt; if (Math.abs(lift.x) > 7.4 && Math.sign(lift.x) === lift.d) { lift.d *= -1; lift.a = 0.9; } } const ry = lift.d > 0 ? (lift.a > 0 ? PI * lift.a / 0.9 : 0) : PI - (lift.a > 0 ? PI * lift.a / 0.9 : 0); D.at(lift.x, 0, 5.85, ry, 0.95); D.k(4).b(-0.2, 0.35, 0, 2.2, 0.75, 1.3, ORG).b(-1.12, 0.5, 0, 0.62, 1.0, 1.36, DK); [[-0.9, 0.55], [0.7, 0.55], [-0.9, -0.55], [0.7, -0.55]].forEach(([x, z]) => D.b(x, 0, z, 0.62, 0.62, 0.3, '#1c1f27').b(x, 0.18, z * 1.02, 0.26, 0.26, 0.34, ST)); [[-1.1, 0.55], [-1.1, -0.55], [0.6, 0.55], [0.6, -0.55]].forEach(([x, z]) => D.b(x, 1.1, z, 0.1, 1.6, 0.1, DK)); D.b(-0.25, 2.7, 0, 1.95, 0.12, 1.35, DK).b(1.0, 0.1, 0.35, 0.12, 2.9, 0.12, DK).b(1.0, 0.1, -0.35, 0.12, 2.9, 0.12, DK).b(1.7, 0.12, 0, 1.4, 0.1, 1.0, STD).k(1).b(1.75, 0.22, 0, 1.1, 0.9, 1.1, WOOD).k(6).b(1.75, 0.22, 0, 0.16, 0.92, 1.12, '#e6cfa2'); person(D, lift.x - 0.3 * Math.cos(ry), 0.62, 5.85 + 0.3 * sin(ry), ry + PI / 2, { hat: WH, vest: YEL, skin: '#7a4a30' }, 'sit', T, 0.9);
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
  function close(focus = true) { timers.forEach(clearTimeout); timers = []; card.classList.remove('on'); win.classList.remove('on'); game.classList.remove('open'); if (focus && now >= 0) tags[now].focus({ preventScroll: true }); now = lookAt = -1; state = 'free'; }
  function go(i) { if (state === 'walk' || state === 'work') return; close(false); beep(520, 0, 0.06); walkTo(i); }
  $('.us', card).onclick = () => { ours.has(now) ? ours.delete(now) : ours.add(now); beep(880, 0, 0.08); us(); };
  $('.next', card).onclick = () => { if (fixed.size === 6) return finish(); let n = now; do n = (n + 1) % 6; while (fixed.has(n)); go(n); };
  const picks = () => (ours.size ? [...ours].sort() : DATA.map((_, i) => i));
  function finish() { card.classList.remove('on'); state = 'won'; now = lookAt = -1; game.classList.add('open'); px = 0; [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => beep(262 * 2 ** (n / 12), i * 0.11, 0.16)); $('.lead', win).textContent = ours.size ? 'You said these happen at your plant. Here is what fixes them:' : 'You helped all six people. Here is what did it:'; $('ul', win).replaceChildren(...picks().map((i) => { const li = document.createElement('li'), b = document.createElement('strong'); b.textContent = DATA[i].q + ' '; li.append(b, DATA[i].f); return li; })); $('#copy').textContent = 'Copy my list'; later(() => { win.classList.add('on'); win.focus({ preventScroll: true }); }, calm.matches ? 0 : 2300); }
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

  // ---- only while on screen; slower machines get a slightly softer picture
  let seen = true, prev = 0; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(game);
  const tick = (dt) => { step(dt); people(dt); shoot(dt); r.render(s, cam); };
  let slow = 0, count = 0; const frame = (t) => { requestAnimationFrame(frame); if (!seen || document.hidden || t - prev < (state === 'free' ? 30 : 12)) return; const gap = t - prev, dt = Math.min(0.06, gap / 1000); prev = t; tick(calm.matches && state === 'free' ? 0.0001 : dt); if (gap < 400) { slow += gap; if (++count === 60) { if (slow / 60 > 46 && soft > 0.5) { soft -= 0.25; r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * soft); r.setSize(W, H, false); } slow = count = 0; } } };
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
  K = studio(pc, 10); B = new Boxes(K.s, 420); D = new Boxes(K.s, 3400, true, 0.072); for (let x = -7; x <= 8; x++) for (let z = -3; z <= 4; z++) { B.k(5).b(x, -0.3, z, 1, 0.3, 1, ['#6fae45', '#79b84c', '#68a641'][(x * 5 + z * 3 + 60) % 3]); if (z === 4 || x === 8) B.b(x, -1.2, z, 1, 0.9, 1, ['#8b6242', '#7d5739', '#946a48'][(x + z * 2 + 40) % 3]); if (z > -2 && z < 4 && x > -6 && x < 8) B.k(3).b(x, 0, z, 1, 0.05, 1, (x + z) % 2 ? '#c4c5c6' : '#b6b8ba'); } B.k(4); B.k(2).b(-6, 0, -2.1, 2.3, 4, 1.6, '#4a7fd0').k(4).b(-6, 4, -2.1, 2.5, 0.3, 1.8, BLD).b(-6, 0, -1.28, 1.3, 2.7, 0.06, DK).b(-6, 2.7, -1.2, 1.5, 0.14, 0.3, ORG).b(-6, 3.1, -1.27, 1.4, 0.5, 0.06, WH).b(-6.3, 3.25, -1.23, 0.5, 0.2, 0.04, BLD).b(-5.65, 3.25, -1.23, 0.2, 0.2, 0.04, ORG); B.done(); fit(); new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(pc);
}
function fit() { const w = pc.clientWidth, h = pc.clientHeight, a = 0.3, e = 0.5, u = w / 16.4; K.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); K.r.setSize(w, h, false); Object.assign(K.cam, { left: -w / 2 / u, right: w / 2 / u, top: h / 2 / u, bottom: -h / 2 / u }); K.cam.position.set(0.6 + sin(a) * Math.cos(e) * 40, 1.35 + sin(e) * 40, 0.4 + Math.cos(a) * Math.cos(e) * 40); K.cam.lookAt(0.6, 1.35, 0.4); K.cam.updateProjectionMatrix(); seats(); draw(0.001); }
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

// ---- three small scenes for the customer results
{
const cs = $$('.mini'), ctx = cs.map((q) => q.getContext('2d')); let K, D, B, live = false, last = 0, T = 0;
const GOLD = '#ffcf33', GRS = ['#6fae45', '#79b84c', '#68a641'], DRT = ['#8b6242', '#7d5739', '#946a48'], ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const tech = { hat: WH, vest: ORG, skin: '#d99a6c' }, clerk = { top: BL, skin: '#a8663f', hair: '#1c1210' }, fixer = { hat: YEL, vest: BL, top: '#fbfaf5', leg: DK, skin: '#f0b48a' };
const coin = (x, y, z, s = 1, ry = 0) => { D.k(4).b(x, y, z, 0.8 * s, 0.8 * s, 0.8 * s, GOLD, ry); if (s > 0.9 && !ry) D.k(6).b(x, y + 0.28, z + 0.4, 0.26, 0.26, 0.03, '#c98a10'); };
const show = [
  () => { // costs: 25 blocks go down to 12, which is 52% less
    const t = T % 9.5, gone = clamp((t - 1.4) / 0.24, 0, 13), back = t > 8.6 ? (t - 8.6) / 0.9 : 0;
    for (let i = 0; i < 25; i++) { const k = 24 - i, r = (i / 5) | 0, x = -1.1 + (i % 5) * 0.86, y = r * 0.82, out = clamp(gone - k, 0, 1); if (k >= 13 || out <= 0) coin(x, y, -0.7); else if (back) coin(x, y + (1 - ease(back)) * 3, -0.7, Math.max(0.02, ease(back))); else if (out < 1) coin(x + out * 0.6, y + out * 1.6, -0.7 + out * 0.8, 1 - out * 0.95, out * 3); }
    const busy = t > 1.4 && t < 4.6, win = t >= 4.8 && t < 8.4; person(D, -2.6, 0, 0.9, busy ? 2.3 : 0.5, tech, busy ? 'work' : win ? 'cheer' : 'stand', T, 1.05); D.at(); if (win) for (let i = 0; i < 3; i++) D.k(6).b(2.75, 2.5 - i * 0.24 - Math.abs(sin(T * 3)) * 0.2, 0.6, 1.1 - i * 0.36, 0.24, 0.3, '#2f9e5b'); if (win) D.b(2.75, 2.74 - Math.abs(sin(T * 3)) * 0.2, 0.6, 0.36, 0.8, 0.3, '#2f9e5b');
  },
  () => { // savings: nine gold bars, $25K each, while one person works through the tickets
    const t = T % 9, n = 9; for (let i = 0; i < n; i++) { const q = (t - 0.6 - i * 0.55) / 0.5; if (q <= 0) continue; const f = q < 1 ? (1 - q * q) * 4.5 : 0, away = t > 8.3 ? ease((t - 8.3) / 0.7) : 0, s = 1 - away, x = 1.2 + (i % 3) * 0.98, y = 0.02 + ((i / 3) | 0) * 0.46; if (s > 0.03) D.k(4).b(x, y + f, 0.75, 0.9 * s, 0.42 * s, 1.5 * s, GOLD).k(6).b(x, y + f + 0.42 * s, 0.75, 0.56 * s, 0.03, 1.1 * s, '#ffe48a'); }
    const full = t > 5.8 && t < 8.3; person(D, -1.9, 0, -1.35, 0.15, clerk, full ? 'cheer' : 'sit', T, 1.05); D.at(); if (!full) for (let i = 0; i < 4; i++) { const q = (T * 0.55 + i / 4) % 1; D.k(6).b(-3.2 + q * 2.7, 1.24, -0.2, 0.42, 0.04, 0.52, q > 0.5 ? '#c9f0d5' : '#fffdf4'); if (q > 0.5) D.b(-3.2 + q * 2.7, 1.28, -0.2, 0.16, 0.03, 0.16, '#2f9e5b'); }
    if (full) for (let i = 0; i < 6; i++) { const q = (T * 0.8 + i / 6) % 1; D.k(6).b(1.2 + (i % 3) * 0.98, 1.5 + q * 1.8, 0.4 + (i % 2) * 0.6, 0.14, 0.14, 0.14, '#fff6c9', q * 4); }
  },
  () => { // storms: the wind takes the roofs off, the work orders put them back
    const t = T % 10, sx = -6 + t * 2.1, on = t < 5.6, X = [-2.5, 0, 2.5]; let wx = -3.6, pose = 'stand', ry = 0.4;
    X.forEach((x, i) => { const hit = (x + 6) / 2.1, fix = hit + 2.1, a = t < hit ? 0 : t < fix ? clamp((t - hit) / 0.6, 0, 1) : 1 - clamp((t - fix) / 0.35, 0, 1), c = [ORG, BL, '#46b3a5'][i]; for (let q = 0; q < 3; q++) for (let z = 0; z < 2; z++) { const g = a * (1 + ((q + z) % 2) * 0.5); D.k(4).b(x - 0.62 + q * 0.62 + g * (q - 0.4) * 0.9, 1.62 + g * 1.5 * (1 - a * 0.9) - a * 1.55 * (a >= 1 ? 1 : 0), -1.55 + z * 0.8 + (a > 0 ? g * 1.25 : 0), 0.6, 0.22, 0.78, (q + z) % 2 ? WH : c, a * (q + 1)); } if (t > hit + 0.6 && t < fix) D.k(6).b(x, 2.3 + Math.abs(sin(T * 6)) * 0.2, -1.1, 0.22, 0.62, 0.22, '#e8450f').b(x, 2.02 + Math.abs(sin(T * 6)) * 0.2, -1.1, 0.22, 0.18, 0.22, '#e8450f'); });
    const stops = X.map((x) => [(x + 6) / 2.1 + 2.1, x + 0.15]); if (t < stops[0][0] - 0.9) wx = -3.3; else { let from = -3.3; for (const [at2, x] of stops) { if (t < at2 - 0.35) { const q = clamp((t - (at2 - 0.9)) / 0.55, 0, 1); wx = lerp(from, x, q); pose = q > 0 ? 'walk' : 'stand'; ry = PI / 2; break; } wx = x; from = x; if (t < at2 + 0.3) { pose = 'work'; ry = PI; break; } } } if (t > stops[2][0] + 0.4) { pose = 'cheer'; ry = 0.3; } person(D, wx, 0, 0.95, ry, fixer, pose, T, 1.05); D.at();
    const grow = ease(clamp(Math.min(sx + 4.5, 4.3 - sx) / 1.1, 0, 1)); if (on && grow > 0.03) for (let i = 0; i < 84; i++) { const h = i / 84 * grow, r = (0.22 + h ** 1.6 * 1.35) * grow, a = T * 7 + i * 2.39996; D.k(0).b(sx + Math.cos(a) * r + sin(T * 3 + h * 4) * 0.18, 0.1 + h * 3.9, -0.4 + sin(a) * r * 0.8, (0.26 + h * 0.3) * grow, 0.2 * grow, (0.26 + h * 0.3) * grow, i % 3 ? '#e4e9f0' : '#aab4c4', a); }
    if (on) for (let i = 0; i < 16; i++) { const q = (T * 2 + i / 16) % 1; D.k(6).b(-3.6 + ((i * 37) % 72) / 10 + q * 0.7, 3.8 - q * 3.8, -1.8 + ((i * 53) % 40) / 10, 0.05, 0.4, 0.05, '#cfe6ff'); }
  }];
function base(b, i) {
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 2; z++) { b.k(5).b(x, -0.3, z, 1, 0.3, 1, GRS[(x * 5 + z * 3 + 60) % 3]); if (z === 2 || x === 4) b.b(x, -1.1, z, 1, 0.8, 1, DRT[(x + z * 2 + 60) % 3]); }
  if (i === 0) { b.k(2).b(1.6, 0, -2.6, 3.4, 2.3, 0.9, '#b5644e').k(4).b(1.6, 2.3, -2.6, 3.7, 0.2, 1.1, DK).b(2.7, 2.5, -2.6, 0.5, 1.5, 0.5, '#8d9096').k(1).b(-3.2, 0, -2, 0.9, 0.8, 0.9, WOOD); for (let q = 0; q < 3; q++) b.k(4).b(0.5 + q * 1.1, 1.0, -2.13, 0.7, 0.8, 0.05, '#a9dcf5'); }
  if (i === 1) { b.k(1).b(-1.9, 0, -0.2, 3.2, 1.2, 0.8, WOOD).k(6).b(-1.9, 1.2, -0.2, 3.3, 0.04, 0.6, '#5b4630').k(2).b(-1.9, 0, -2.6, 3.6, 3, 0.5, '#e9dcc0').k(4).b(-1.9, 1.4, -2.32, 2.4, 1.1, 0.06, '#a9dcf5').b(-1.9, 3, -2.6, 3.9, 0.25, 0.8, '#46b3a5').b(-2.0, 0.5, -1.35, 0.6, 0.1, 0.6, DK); [2.4].forEach((x) => { for (let q = 0; q < 6; q++) b.k(1).b(x + q * 0.09, q * 0.55, -1.9, 0.42, 0.55, 0.42, q % 2 ? '#a77c4c' : '#94693c'); [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.7, 0.7], [-0.7, -0.7]].forEach(([p, z]) => b.k(5).b(x + 0.5 + p * 0.55, 3.25, -1.9 + z * 0.55, 0.62, 0.2, 0.62, '#4a9a42').b(x + 0.5 + p * 1.15, 3.0, -1.9 + z * 1.15, 0.56, 0.2, 0.56, '#3f8a3a')); b.b(x + 0.5, 3.3, -1.9, 0.6, 0.3, 0.6, '#4a9a42'); }); }
  if (i === 2) [-2.5, 0, 2.5].forEach((x, q) => { b.k(2).b(x, 0, -1.15, 1.8, 1.6, 1.5, ['#f0e4cd', '#e2ddd2', '#f0e4cd'][q]).k(6).b(x - 0.4, 0, -0.39, 0.56, 1.15, 0.04, DK).k(4).b(x + 0.42, 0.5, -0.39, 0.66, 0.66, 0.05, '#a9dcf5'); });
  b.done(); b.m.visible = false;
}
function start() { K = studio(document.createElement('canvas'), 7); D = new Boxes(K.s, 700, true, 0.09); B = cs.map((_, i) => { const b = new Boxes(K.s, 260); base(b, i); return b; }); size(); }
function size() { const w = cs[0].clientWidth, h = cs[0].clientHeight, p = Math.min(devicePixelRatio || 1, 1.75), u = w / 10.4, a = 0.42, e = 0.5; K.r.setPixelRatio(p); K.r.setSize(w, h, false); cs.forEach((q) => { q.width = K.r.domElement.width; q.height = K.r.domElement.height; }); Object.assign(K.cam, { left: -w / 2 / u, right: w / 2 / u, top: h / 2 / u, bottom: -h / 2 / u }); K.cam.position.set(sin(a) * Math.cos(e) * 40, 1 + sin(e) * 40, -0.4 + Math.cos(a) * Math.cos(e) * 40); K.cam.lookAt(0, 1, -0.4); K.cam.updateProjectionMatrix(); draw(); }
function draw() { show.forEach((f, i) => { B.forEach((b, q) => { b.m.visible = q === i; }); D.n = 0; D.at(); f(); D.done(); K.r.render(K.s, K.cam); ctx[i].clearRect(0, 0, cs[i].width, cs[i].height); ctx[i].drawImage(K.r.domElement, 0, 0); }); }
if (cs.length) {
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); if (calm.matches) T = 6.8; try { start(); } catch { cs.forEach((q) => q.remove()); } } }, { rootMargin: '500px' }).observe($('#proof'));
  new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe($('#proof')); addEventListener('resize', () => { if (K) size(); });
  const run = (t) => { requestAnimationFrame(run); if (!K || !live || document.hidden || calm.matches || t - last < 32) return; T += Math.min(0.06, (t - last) / 1000); last = t; draw(); }; requestAnimationFrame(run);
  // the numbers count up once
  const nums = $$('.story b'); if (!calm.matches) new IntersectionObserver((es, ob) => { if (!es.some((e) => e.isIntersecting)) return; ob.disconnect(); const s = nums.map((n) => n.textContent.match(/^(\D*)(\d+)(.*)$/)), t0 = performance.now(); nums.forEach((n, i) => { n.setAttribute('aria-label', s[i][0]); }); const f = (t) => { const q = clamp((t - t0) / 1400, 0, 1), v = 1 - (1 - q) ** 3; nums.forEach((n, i) => { n.textContent = s[i][1] + Math.round(+s[i][2] * v) + s[i][3]; }); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { threshold: 0.4 }).observe($('.stories'));
}
}

// ---- the questions scene (it follows the open question) and the closing scene (a good workday)
{
const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, ask = $('#askart'), end = $('#endart'), qs = $$('#ask details'), pop = (q) => { q = clamp(q, 0, 1); return q >= 1 ? 1 : 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2; }; let K, D, isle, T = 0, last = 0, which = 0, since = 0; const on = { ask: false, end: false };
const GR = ['#6fae45', '#79b84c', '#68a641'], DI = ['#8b6242', '#7d5739', '#946a48'], OK = '#38b56a', PAPER = '#fffdf4', SKY = '#a9dcf5', CLERK = { top: BL, skin: '#a8663f', hair: '#1c1210' }, TECH = { hat: WH, vest: ORG, top: '#3b5b94', skin: '#d99a6c' }, TECH2 = { hat: ORG, vest: ORG, top: '#4c7a55', skin: '#7a4a30' };
const who = (...a) => { person(D, ...a); D.at(); }, tick = (x, y, z, s) => { if (s <= 0) return; D.k(6); [[-0.36, 0.2], [-0.18, 0], [0, 0.18], [0.18, 0.36], [0.36, 0.54]].forEach(([p, q]) => D.b(x + p * s, y + q * s, z, 0.24 * s, 0.24 * s, 0.2 * s, OK)); };
const ABC = { F: ['111', '100', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], E: ['111', '100', '110', '100', '111'] };
const answers = [
  () => { // a CMMS: jobs get planned and ticked off, and the report builds itself
    const t = T % 8.5; D.k(4).b(-2.6, 0, -1.6, 0.2, 1.2, 0.2, DK).b(2.6, 0, -1.6, 0.2, 1.2, 0.2, DK).b(0, 1.0, -1.6, 6.4, 3.3, 0.24, DK).k(6).b(0, 1.14, -1.46, 6.1, 3.02, 0.05, '#e4f1fd');
    for (let i = 0; i < 4; i++) { const y = 3.4 - i * 0.68, a = pop((t - 0.1 - i * 0.25) * 3), d = pop((t - 1.6 - i * 0.7) * 3); if (a > 0) D.b(-1.5, y, -1.42, 2.7 * a, 0.5, 0.05, WH).b(-1.95, y + 0.18, -1.38, 1.4 * a, 0.14, 0.04, d > 0 ? OK : ORG); if (d > 0) tick(-0.55, y + 0.1, -1.34, 0.5 * d); D.k(6).b(0.65 + i * 0.6, 1.3, -1.4, 0.42, 0.12 + (0.6 + i * 0.52) * ease((t - 1.8 - i * 0.7) * 1.6), 0.06, i === 3 ? ORG : BL); }
    who(-2.2, 0, 1.2, 2.7, TECH, t < 4.6 ? 'hold' : 'cheer', T, 1.05); who(2.4, 0, 1.1, -2.6, CLERK, t < 4.6 ? 'stand' : 'cheer', T + 0.4, 1.05);
  },
  () => { // easy to learn: one trainer, three people get it one after the other
    const t = T % 7; D.k(4).b(-2.7, 0, -1.7, 0.16, 3.2, 0.16, DK).b(-0.7, 0, -1.7, 0.16, 3.2, 0.16, DK).k(6).b(-1.7, 1.3, -1.65, 2.5, 1.9, 0.14, WH); [0, 1, 2].forEach((i) => D.b(-1.95, 2.7 - i * 0.5, -1.55, 1.4, 0.16, 0.05, i ? '#b9cdea' : ORG).b(-0.85, 2.66 - i * 0.5, -1.55, 0.28, 0.28, 0.05, t > 1.2 + i * 1.1 ? OK : '#d5e4f7'));
    who(-3.4, 0, -0.9, 0.9, HERO, t < 4.6 ? 'work' : 'cheer', T, 1.1); [[-1.3, 1.2, TECH], [0.9, 0.9, TECH2], [3, 0.6, crew[4]]].forEach(([x, z, o], i) => { const got = t > 1.2 + i * 1.1; who(x, 0, z, got ? 0.3 : -2.6, o, got ? 'cheer' : 'hold', T + i * 0.3, 1.05); if (got) tick(x, 3.15 + Math.abs(sin(T * 3 + i)) * 0.12, z, 0.8 * pop((t - 1.2 - i * 1.1) * 3)); });
  },
  () => { // moving the data: paper flies out of the old cabinet and into the new system
    const t = T % 8, k = clamp(t / 6.4, 0, 1); D.k(4).b(-3, 0, -0.9, 1.7, 3, 1.3, '#8d9bb3'); for (let i = 0; i < 3; i++) { const open = i === 2 ? 0.45 : 0; D.k(4).b(-3, 0.12 + i * 0.96, -0.2 + open, 1.5, 0.84, 0.16 + open * 1.4, '#aebbd0').k(6).b(-3, 0.5 + i * 0.96, -0.08 + open * 1.75, 0.5, 0.12, 0.08, DK); }
    D.k(4).b(3, 0, -0.9, 1.9, 3.5, 1.4, BL).k(6); for (let i = 0; i < 5; i++) D.b(3, 0.4 + i * 0.6, -0.17, 1.5, 0.4, 0.06, DK).b(2.5 + 0.0, 0.52 + i * 0.6, -0.12, 0.8 * clamp(k * 5 - i, 0, 1) + 0.02, 0.16, 0.05, OK).b(3.55, 0.5 + i * 0.6, -0.12, 0.18, 0.18, 0.05, sin(T * 9 + i * 2) > 0 ? YEL : '#3b5b94');
    const C = [PAPER, '#ffd9bf', '#cfe3fb']; if (t < 6.6) for (let i = 0; i < 9; i++) { const q = (t * 0.42 + i / 9) % 1; if (t * 0.42 + i / 9 < 1 && i / 9 > 0.02 && t < 0.6) continue; D.k(6).b(-3 + q * 5.6, 2.9 + sin(q * PI) * 1.9 - q * 1.2, 0.1 - q * 0.3, 0.62 * (1 - q * 0.35), 0.06, 0.8 * (1 - q * 0.35), C[i % 3], q * 6 + i); }
    if (t > 6.5) tick(3, 3.75, -0.6, 1.3 * pop((t - 6.5) * 3)); who(-0.9, 0, 1.2, 0.5, TECH, t > 6.5 ? 'cheer' : 'hold', T, 1.05); who(1.1, 0, 1.4, -0.3, CLERK, t > 6.5 ? 'cheer' : 'stand', T + 0.5, 1.05);
  },
  () => { // the mobile app: a phone as tall as a house, included for both licenses
    const t = T % 6, y = 0.1; D.k(4).b(0, y, -1.1, 2.7, 4.9, 0.44, DK).k(6).b(0, y + 0.42, -0.86, 2.36, 4.1, 0.04, '#e4f1fd').b(0, y + 3.9, -0.83, 2.36, 0.62, 0.04, BL).b(-0.5, y + 4.1, -0.8, 0.9, 0.2, 0.04, WH).b(0, y + 0.14, -0.86, 0.5, 0.14, 0.06, '#5b78a8');
    for (let i = 0; i < 3; i++) { const a = pop((t - 0.3 - i * 0.3) * 3), g = t > 1.7 + i * 0.8, yy = y + 3.05 - i * 0.78; if (a > 0) D.k(6).b(0, yy, -0.81, 2.06 * a, 0.62, 0.05, WH).b(-0.72, yy + 0.16, -0.76, 0.3 * a, 0.3, 0.05, [ORG, BL, '#46b3a5'][i]).b(0, yy + 0.24, -0.76, 0.8 * a, 0.14, 0.04, '#b9cdea'); if (g) tick(0.72, yy + 0.12, -0.7, 0.42 * pop((t - 1.7 - i * 0.8) * 3)); }
    const done = t > 4; D.k(6).b(0, y + 0.66, -0.8, 1.7, 0.46, 0.08, done ? OK : ORG); who(-2.6, 0, 0.7, 0.5, TECH, done ? 'cheer' : 'hold', T, 1.1); who(2.6, 0, 0.7, -0.3, CLERK, done ? 'cheer' : 'hold', T + 0.5, 1.1);
  },
  () => { // free requesters: anyone walks up, drops a request, and there is always room for one more
    D.k(4).b(-2.5, 0, -1, 1.9, 2.1, 1.3, BL).b(-2.5, 2.1, -1, 2.1, 0.22, 1.5, DK).k(6).b(-1.5, 1.35, -1, 0.06, 0.16, 0.9, DK).b(-2.5, 1.0, -0.32, 1.1, 0.7, 0.05, WH).b(-2.5, 1.26, -0.28, 0.7, 0.14, 0.04, ORG); D.k(4).b(1.6, 0, -2.2, 0.2, 2.6, 0.2, DK).b(1.6, 2.5, -2.2, 3.3, 1.4, 0.2, OK).k(6); [...'FREE'].forEach((ch, i) => ABC[ch].forEach((row, j) => [...row].forEach((v, q) => { if (v === '1') D.b(0.36 + i * 0.74 + q * 0.18, 2.78 + (4 - j) * 0.17, -2.07, 0.18, 0.17, 0.05, WH); })));
    const O = [crew[0], crew[1], TECH2, { top: '#d95f8c', skin: '#a8663f', hair: '#15100e' }, { top: '#46b3a5', skin: '#f0b48a', hair: '#5b3a20' }], n = 5, P = 1.7; for (let i = 0; i < n; i++) { const c = (T / P + i) % n, turn = Math.floor(c), f = c - turn; // four in line, one walking back round the front
      if (turn < 4) { const go = ease(clamp(f / 0.45, 0, 1)), x = 3.6 - (turn - 1 + go) * 1.55, first = turn === 3 && go >= 1; who(x, 0, -0.6, go < 1 ? -PI / 2 : first ? -PI / 2 : 0, O[i], go < 1 ? 'walk' : first ? 'work' : 'stand', T + i, 1); if (first) { const q = clamp((f - 0.5) / 0.4, 0, 1); D.k(6).b(lerp(x - 0.5, -1.55, q), 1.42 + sin(q * PI) * 0.5, -0.8, 0.44, 0.06, 0.5, PAPER, 0.2); } } else { const q = f, a = clamp(q / 0.18, 0, 1), b = clamp((q - 0.82) / 0.18, 0, 1); who(lerp(-1.05, 3.6 + 1.55, q), 0, -0.6 + (a - b) * 2.3, q < 0.18 ? 0.3 : q > 0.82 ? 2.8 : PI / 2, O[i], 'walk', T * 1.6 + i, 1); if (q < 0.6) tick(lerp(-1.05, 5.15, q), 2.6, -0.6 + a * 2.3, 0.8); } }
  }];
function workday() { // the shift comes out, boxes ship, everybody goes home on time
  const L = 16, t = T % L, open = t < 14, day = t / L;
  // sun
  const a = PI * (0.08 + day * 0.84), up = pop(Math.min(t, L - t) * 1.6); if (up > 0) { D.at(-Math.cos(a) * 7, 3.6 + sin(a) * 2.5, -5.5, 0).k(6).b(0, 0, 0, 1.5 * up, 1.5 * up, 0.4, YEL).b(0, -0.2 * up, -0.05, 1.1 * up, 1.9 * up, 0.36, '#ffe48a').b(0, 0.2 * up, -0.05, 1.9 * up, 1.1 * up, 0.36, '#ffe48a').at(); }
  [[-4.5, 5.0, 0.35], [3.5, 5.9, 0.25]].forEach(([x, y, v], i) => { const q = ((T * v + i * 7 + x + 7) % 13.6) - 7, s = pop(Math.min(q + 7, 6.6 - q)); if (s > 0) D.k(6).b(q, y, -5, 1.9 * s, 0.5 * s, 0.7 * s, WH).b(q + 0.3, y + 0.4 * s, -5, 1.0 * s, 0.45 * s, 0.6 * s, WH); });
  for (let i = 0; i < 5; i++) { const q = (T * 0.28 + i / 5) % 1; D.k(6).b(-5.0 + q * 0.9, 5.2 + q * 1.5, -3.1, 0.3 + q * 0.5, 0.3 + q * 0.5, 0.3 + q * 0.5, '#e4f1fd', q * 2); }
  // sign lights and door
  for (let i = 0; i < 4; i++) D.k(4).b(-5.35 + i * 1.5, 1.35, -1.17, 1.0, 1.0, 0.06, open && t > 0.5 + i * 0.25 ? '#ffe48a' : SKY); const up2 = clamp((t > 0.3 ? ease((t - 0.3) * 2) : 0) - ease((t - 14) * 1.2), 0, 1); D.k(4).b(1.3, 0.05 + up2 * 1.9, -1.12, 1.6, 2.15 - up2 * 1.9, 0.1, ORG);
  // boxes ride the belt onto the truck
  const lx = 3.1, n = 6, t0 = 2.6, gap = 1.25; const drive = t > 12 ? ((t - 12) / 2.2) ** 2 : t < 1.6 ? (1 - t / 1.6) ** 2 : 0, ts = pop(clamp((1.25 - drive) * 3, 0, 1)), X = 3.2 + drive * 4.2, tr = (x, y, z, w, h, d, c, k = 4) => { if (ts > 0.02) D.k(k).b(X + x * ts, y * ts, 2.55 + z * ts, w * ts, h * ts, d * ts, c); };
  tr(-0.4, 0.5, 0, 4.2, 0.2, 1.7, DK); tr(2.35, 0.4, 0, 1.3, 1.7, 1.7, ORG); tr(2.5, 1.2, 0, 1.06, 0.7, 1.76, SKY); tr(3.02, 0.6, 0, 0.1, 0.2, 1.3, YEL, 6); [-1.8, -0.7, 2.3].forEach((x) => [-0.8, 0.8].forEach((z) => { tr(x, 0, z, 0.72, 0.72, 0.24, '#0b2a5e', 6); tr(x, 0.24, z * 1.03, 0.26, 0.26, 0.24, ST, 6); }));
  for (let i = 0; i < n; i++) { const q = (t - t0 - i * gap) / 2.2, sx = -1.9 + (i % 3) * 1.15, sy = 0.7 + (i / 3 | 0) * 0.92; if (q <= 0) continue; if (q >= 1) { tr(sx, sy, 0, 0.95, 0.88, 1.1, WOOD, 1); tr(sx, sy + 0.3, 0.56, 0.36, 0.26, 0.03, WH, 6); } else { const z = q < 0.7 ? lerp(-0.9, 0.95, q / 0.7) : lerp(0.95, 2.55, (q - 0.7) / 0.3), j = clamp((q - 0.7) / 0.3, 0, 1), x = q < 0.7 ? lx : lerp(lx, X + sx, j); D.k(1).b(x, lerp(0.95, sy, j) + sin(j * PI) * 0.9, z, 0.95, 0.88, 0.95, WOOD).k(6).b(x, lerp(1.25, sy + 0.3, j) + sin(j * PI) * 0.9, z + 0.48, 0.36, 0.26, 0.03, WH); } }
  // people: out of the door, to their spot, back in
  [[-4.6, 1.5, HERO, 'hold'], [-2.7, 2.5, TECH, 'stand'], [-0.4, 1.4, crew[3], 'work'], [-0.8, 3.3, CLERK, 'hold'], [-5.7, 3.2, crew[1], 'stand']].forEach(([x, z, o, job], i) => { const go = ease((t - 0.8 - i * 0.35) / 1.5), back = ease((t - 12.4 - i * 0.2) / 1.2), k = go * (1 - back), px = lerp(1.3, x, k), pz = lerp(-2.4, z, k), mv = k > 0.01 && k < 0.99; if (k <= 0.01) return; const happy = t > 10.3 || (t + i * 1.7) % 6 < 0.7; who(px, 0, pz, mv ? (back > 0 ? Math.atan2(1.3 - x, -2.4 - z) : Math.atan2(x - 1.3, z + 2.4)) : 0.3 - (i % 2) * 0.3, o, mv ? 'walk' : happy ? 'cheer' : job, T + i * 0.5, 1.05); });
}
function land(b, X0, X1, Z0, Z1) { for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { b.k(5).b(x, -0.3, z, 1, 0.3, 1, GR[(x * 5 + z * 3 + 90) % 3]); if (z === Z1 || x === X1) b.b(x, -1.1, z, 1, 0.8, 1, DI[(x + z * 2 + 90) % 3]); } }
function start() {
  K = studio(document.createElement('canvas'), 11); D = new Boxes(K.s, 900, true, 0.09); isle = [new Boxes(K.s, 120), new Boxes(K.s, 420)]; land(isle[0], -4, 4, -3, 2); const b = isle[1]; land(b, -7, 7, -4, 4);
  b.k(3); for (let x = -6; x <= 7; x++) for (let z = 1; z <= 3; z++) b.b(x, 0, z, 1, 0.04, 1, (x + z) % 2 ? '#c4c5c6' : '#b6b8ba'); b.k(2).b(-2.1, 0, -2.6, 9, 3, 2.8, '#f0e4cd').k(4).b(-2.1, 3, -2.6, 9.3, 0.3, 3.1, BLD).b(-2.1, 2.55, -1.15, 9.05, 0.3, 0.08, ORG).b(-5.0, 3.3, -3.1, 0.8, 1.9, 0.8, '#b5644e').b(-5.0, 5.0, -3.1, 1, 0.24, 1, DK); for (let i = 0; i < 3; i++) b.k(4).b(-2.4 + i * 1.6, 3.3, -2.6, 1.1, 0.4, 1.6, SKY); b.k(4).b(1.3, 0, -1.16, 1.9, 2.3, 0.06, DK);
  b.k(4).b(3.1, 0.7, -0.1, 1.2, 0.24, 2.4, '#4a6190').b(3.1, 0, 0.8, 1, 0.7, 0.2, STD).b(3.1, 0, -0.9, 1, 0.7, 0.2, STD).k(2).b(3.2, 0, -2.6, 1.7, 2.2, 2.8, '#e2d6bf').k(4).b(3.2, 2.2, -2.6, 1.9, 0.24, 3, BLD); [[6, -2.6, 1.6], [-6.8, 3.9, 0]].forEach(([x, z, h]) => { if (!h) return; b.k(1).b(x, 0, z, 0.5, h, 0.5, '#7a5532').k(5).b(x, h, z, 1.9, 0.9, 1.9, '#3f8a3a').b(x, h + 0.9, z, 1.2, 0.8, 1.2, '#4a9a42'); }); [[-6.6, 4.1, ORG], [-1.5, 4.2, YEL], [5.4, 4.2, WH], [6.8, 0.2, ORG], [6.2, -0.6, YEL]].forEach(([x, z, c]) => b.k(6).b(x, 0, z, 0.1, 0.3, 0.1, '#3f8a3a').b(x, 0.28, z, 0.26, 0.22, 0.26, c));
  isle.forEach((o) => { o.done(); }); size();
}
const views = [{ c: ask, w: 10.6, y: 1.25, z: -0.4 }, { c: end, w: 17.8, y: 3.0, z: 0 }]; let W = 1, H = 1, P = 1;
function size() { P = Math.min(devicePixelRatio || 1, 1.75); W = Math.max(...views.map((v) => v.c.clientWidth)); H = Math.max(...views.map((v) => v.c.clientHeight)); K.r.setPixelRatio(P); K.r.setSize(W, H, false); views.forEach((v) => { v.c.width = v.c.clientWidth * P | 0; v.c.height = v.c.clientHeight * P | 0; }); draw(0); draw(1); }
function draw(i) {
  const v = views[i], w = v.c.clientWidth, h = v.c.clientHeight, u = w / v.w, a = 0.42, e = 0.5; if (!w) return; Object.assign(K.cam, { left: -w / 2 / u, right: w / 2 / u, top: h / 2 / u, bottom: -h / 2 / u }); K.cam.position.set(sin(a) * Math.cos(e) * 40, v.y + sin(e) * 40, v.z + Math.cos(a) * Math.cos(e) * 40); K.cam.lookAt(0, v.y, v.z); K.cam.updateProjectionMatrix();
  isle.forEach((b, q) => { b.m.visible = q === i; }); D.n = 0; D.at(); if (i) workday(); else answers[which](); D.done(); D.m.scale.y = i || calm.matches ? 1 : Math.max(0.01, pop((performance.now() - since) / 480)); K.r.setViewport(0, 0, w, h); K.r.render(K.s, K.cam); const g = v.c.getContext('2d'), s = K.r.domElement; g.clearRect(0, 0, v.c.width, v.c.height); g.drawImage(s, 0, s.height - v.c.height, v.c.width, v.c.height, 0, 0, v.c.width, v.c.height);
}
if (ask && end) {
  qs.forEach((d, i) => d.addEventListener('toggle', () => { if (!d.open || which === i) return; which = i; since = performance.now(); T = calm.matches ? 6 : 0; if (K && calm.matches) draw(0); }));
  new IntersectionObserver((es, ob) => { if (K || !es.some((e) => e.isIntersecting)) return; ob.disconnect(); if (calm.matches) T = 11; try { start(); } catch (e) { console.warn(e); K = null; ask.remove(); end.remove(); } }, { rootMargin: '600px' }).observe(ask);
  new IntersectionObserver((es) => es.forEach((e) => { on[e.target === ask ? 'ask' : 'end'] = e.isIntersecting; })).observe(ask); const o2 = new IntersectionObserver(([e]) => { on.end = e.isIntersecting; if (e.isIntersecting && !K && end.isConnected) { try { start(); } catch { ask.remove(); end.remove(); } } }, { rootMargin: '100px' }); o2.observe(end);
  addEventListener('resize', () => { if (K) size(); }); let TA = 0, TE = 0;
  const run = (t) => { requestAnimationFrame(run); if (!K || document.hidden || calm.matches || (!on.ask && !on.end) || t - last < 32) return; const dt = Math.min(0.06, (t - last) / 1000); last = t; if (on.ask) { if (since > TA) { TA = since; qT = 0; } qT += dt; T = qT; draw(0); } if (on.end) { TE += dt; T = TE; draw(1); } }; let qT = 0; requestAnimationFrame(run);
}
}
