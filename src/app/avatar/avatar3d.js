// The 3D avatar. The base figure is modelled and rigged in Blender by tools/avatar/build_avatar.py
// and exported to avatar.glb; this module loads it, recolours it, adds outfits and accessories,
// poses it, and renders it. Loaded lazily by main.js: call init() before anything else.
//
// Exposes: init(), snapshot() for cached still images, renderView() for full-quality views
// (dev sheet), and mountStage()/unmountStage()/play() for the live editor preview.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';   // avatar.glb is meshopt-compressed
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import glbUrl from './avatar.glb?url';
// Post-processing (ambient occlusion) normally loses anti-aliasing; a multisampled target keeps edges clean.
const msaaComposer = (renderer, w, h, pr) => {
  const rt = new THREE.WebGLRenderTarget(Math.round(w * pr), Math.round(h * pr), { type: THREE.HalfFloatType, samples: 4 });
  const c = new EffectComposer(renderer, rt); c.setPixelRatio(pr); c.setSize(w, h); return c;
};
import { drawFace, shadeHex } from './face2d.js';

/* ================================================================ model (from Blender) */
// Head geometry (from build_avatar.py): widest line at y 1.40, half sizes .65 x (.60 up / .42 down) x .575.
const HEAD = { y: 1.40, a: .65, top: .60, c: .575 };
// The face texture covers x -.65..+.65, y .85..2.15 of the front of the head (planar projection).
// Feature positions measured from docs/avatar/reference.png: eyes at y 1.436 (±.29), mouth 1.309, brows 1.61.
const FACE_TEX = { W: 2048, H: 2048, scale: 1100 / 1024, spread: 1.258, cy: 1190, mouthDy: .061, cheekDy: .06, mouthW: 1.35 };
const JOINTS = ['root', 'hips', 'spine', 'head', 'shoulderL', 'handL', 'shoulderR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const PARENT = { hips: 'root', spine: 'hips', head: 'spine', shoulderL: 'spine', handL: 'shoulderL', shoulderR: 'spine', handR: 'shoulderR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
let TEMPLATE = null; // root Group with axis-aligned joint pivots and the Blender meshes attached
let ENV = null;

export async function init() {
  if (TEMPLATE) return;
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(glbUrl);
  const src = gltf.scene; src.updateMatrixWorld(true);
  // Rebuild the armature as plain pivots aligned to the world axes, so poses are simple
  // rotations (x: pitch forward/back, z: raise sideways). Joint positions come from the bones.
  const pos = {}, wp = new THREE.Vector3();
  src.traverse(o => { if (JOINTS.includes(o.name)) pos[o.name] = o.getWorldPosition(wp).clone(); });
  const root = new THREE.Group(); root.name = 'avatar';
  const piv = { root: new THREE.Group() }; piv.root.name = 'root'; root.add(piv.root);
  JOINTS.slice(1).forEach(n => { const g = new THREE.Group(); g.name = n; piv[n] = g; });
  JOINTS.slice(1).forEach(n => {
    const p = piv[PARENT[n]], g = piv[n]; p.add(g);
    g.position.copy(pos[n]).sub(pos[PARENT[n]] || new THREE.Vector3());
  });
  JOINTS.forEach(n => { piv[n].userData.rest = piv[n].position.toArray(); });
  ['thighL', 'thighR'].forEach(n => { piv[n].rotation.order = 'YXZ'; });
  root.updateMatrixWorld(true);
  const meshes = []; src.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(m => { const bone = m.parent && JOINTS.includes(m.parent.name) ? m.parent.name : 'spine'; piv[bone].attach(m); m.castShadow = m.receiveShadow = true; });
  TEMPLATE = root;
}

/* ================================================================ materials */
// Small procedural normal maps: soft clay noise for skin, a fine weave for fabric.
function normalTex(kind) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    h[i] = kind === 'weave' ? .5 + .25 * Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2) + .1 * Math.random() : Math.random();
  }
  if (kind !== 'weave') for (let k = 0; k < 3; k++) { const t = h.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += t[((y + dy + N) % N) * N + (x + dx + N) % N]; h[y * N + x] = s / 9; } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + (x + 1) % N] - h[y * N + (x - 1 + N) % N], dy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
    const n = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize(), i = (y * N + x) * 4;
    img.data[i] = (n.x * .5 + .5) * 255; img.data[i + 1] = (n.y * .5 + .5) * 255; img.data[i + 2] = (n.z * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let NOISE, WEAVE;
const matCache = new Map();
function mat(hex, { rough = .85, sheen = .1, metal = 0, clear = 0, clearRough = .5, kind = 'fabric', name = '' } = {}) {
  const k = [hex, rough, sheen, metal, clear, kind].join();
  if (!matCache.has(k)) {
    NOISE = NOISE || normalTex('clay'); WEAVE = WEAVE || normalTex('weave');
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex), roughness: rough, metalness: metal, clearcoat: clear, clearcoatRoughness: clearRough,
      sheen, sheenRoughness: .7, sheenColor: new THREE.Color(shadeHex(hex, .15)), envMapIntensity: kind === 'metal' ? 1 : .35, specularIntensity: kind === 'metal' ? 1 : .35,
      normalMap: kind === 'skin' ? NOISE : kind === 'fabric' ? WEAVE : null,
      normalScale: kind === 'skin' ? new THREE.Vector2(.12, .12) : new THREE.Vector2(.06, .06),
    });
    // keep shadowed skin warm (fake subsurface)
    if (kind === 'skin') { m.emissive = new THREE.Color(hex); m.emissiveIntensity = .05; }
    m.name = name; matCache.set(k, m);
  }
  return matCache.get(k);
}
const GOLD = () => mat('#E3AE3A', { rough: .35, sheen: 0, metal: .8, kind: 'metal' });
const FUR = () => mat('#F7F4EE', { rough: .95, sheen: 1, kind: 'plain' });
const BLACK = () => mat('#26262A', { rough: .45, sheen: .1, clear: .4, kind: 'plain' });
function M(geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o;
}
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function starGeo(r = .06) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * .45 : r, a = Math.PI / 2 + k * Math.PI / 5; k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth: .015, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 });
}
function bentCone(r, h, bend) {
  const g = new THREE.ConeGeometry(r, h, 48, 16, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setX(i, p.getX(i) + bend * t * t * t); }
  g.computeVertexNormals(); return g;
}
function rod(a, b, r, m) {
  const d = new THREE.Vector3().subVectors(b, a), o = M(new THREE.CylinderGeometry(r, r, d.length(), 12), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
}

/* ================================================================ building one avatar */
// Faces: the user's choices, or an expression that overrides them for a moment.
const EXPRESSIONS = {
  neutral: {}, happy: { eyes: 'happy', mouth: 'smile' }, wink: { eyes: 'wink', mouth: 'smile' },
  focused: { eyes: 'bead', brows: 'angry', mouth: 'flat' }, nervous: { eyes: 'dot', brows: 'worried', mouth: 'wobble', sweat: true },
  surprised: { eyes: 'shiny', brows: 'raised', mouth: 'o' }, flat: { mouth: 'flat' }, sleepy: { eyes: 'sleepy', brows: 'none', mouth: 'flat' },
};
function paintFace(canvas, cfg, expression = 'neutral', blink = false, res = FACE_TEX.W) {
  canvas.width = canvas.height = res;   // small pictures use a smaller face texture: same layout, scaled
  const g = canvas.getContext('2d'); g.clearRect(0, 0, res, res); g.scale(res / FACE_TEX.W, res / FACE_TEX.H);
  drawFace(g, FACE_TEX.W, { ...cfg, ...(EXPRESSIONS[expression] || {}) }, { blink, ...FACE_TEX });
}
const raycaster = new THREE.Raycaster();
function build(cfg, faceTex) {
  const root = TEMPLATE.clone(true);
  const P = {}; root.traverse(o => { if (JOINTS.includes(o.name)) P[o.name] = o; });
  const byName = {}; root.traverse(o => { if (o.isMesh) byName[o.name] = o; });
  const santa = cfg.outfit === 'santa', robe = cfg.outfit === 'wizard';
  const topC = santa ? '#C8312E' : robe ? '#4B3A8C' : cfg.outfit === 'raincoat' ? '#F2C230' : cfg.topColor;
  const skin = mat(cfg.head, { rough: .66, sheen: .2, clear: .05, clearRough: .85, kind: 'skin', name: 'skin' });
  const shirt = mat(topC, { rough: .85, sheen: .15, name: 'shirt' });
  if (!shirt.userData.lit) { shirt.emissive = new THREE.Color(topC); shirt.emissiveIntensity = .07; shirt.userData.lit = true; }   // lift light fabrics to the reference's bright cream
  const trousers = mat(santa ? '#C8312E' : cfg.bottomColor, { rough: .85, sheen: .15, name: 'trousers' });
  const upper = mat('#F5F5F2', { rough: .5, sheen: .15, kind: 'plain', name: 'shoeUpper' });
  const sole = mat('#E9E6DF', { rough: .6, kind: 'plain', name: 'shoeSole' });
  root.traverse(o => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (o.name === 'face') { o.material = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }); o.castShadow = false; return; }
    o.material = n === 'skin' ? skin : n === 'shirt' ? shirt : n === 'trousers' ? trousers : n === 'shoeUpper' ? upper : n === 'shoeSole' ? sole
      : n === 'shoeTread' ? mat('#D6D0C4', { rough: .7, kind: 'plain', name: 'shoeTread' }) : n === 'fur' ? FUR() : n === 'gold' ? GOLD() : n === 'black' ? BLACK()
      : n === 'santaRed' ? mat('#C8312E', { rough: .85, sheen: .3 }) : n === 'wizardPurple' ? mat('#4B3A8C', { rough: .8, sheen: .3 })
      : n === 'accent' ? mat('#B0503A', { rough: .7, kind: 'plain' }) : n === 'cream' ? mat('#F6F3EC', { rough: .8, kind: 'plain' })
      : n === 'hatMain' ? mat(cfg.hatColor, { rough: .8, sheen: .3 }) : o.material;
  });
  const headMesh = byName.headShape;
  // a point on the head surface, seen from the front (root space, rest pose)
  root.updateMatrixWorld(true);
  const surf = (x, y, out = 0) => {
    raycaster.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));
    const hit = raycaster.intersectObject(headMesh, false)[0];
    if (!hit) return { p: new THREE.Vector3(x, y, HEAD.c), n: new THREE.Vector3(0, 0, 1) };
    const n = hit.face.normal.clone().transformDirection(headMesh.matrixWorld);
    return { p: hit.point.clone().addScaledVector(n, out), n };
  };
  const headLocal = v => v.clone().sub(P.head.getWorldPosition(new THREE.Vector3()));
  // --- outfits: modelled in Blender as outfit_<id>_* meshes (hidden by default). Show the chosen set
  //     and hide the base pieces it covers.
  const id = cfg.outfit, has = k => byName[k] !== undefined;
  root.traverse(o => { if (o.isMesh && o.name.startsWith('outfit_')) o.visible = o.name.startsWith('outfit_' + id + '_'); });
  const hide = names => names.forEach(n => ['', 'L', 'R'].forEach(sfx => { if (has(n + sfx)) byName[n + sfx].visible = false; }));
  const longSleeve = !['tee', 'wizard', 'overalls', 'cape'].includes(id);
  ['L', 'R'].forEach(s => { byName['sleeveLong' + s].visible = longSleeve; byName['sleeve' + s].visible = !longSleeve && id !== 'wizard'; });
  if (['hoodie', 'blazer', 'santa', 'wizard', 'sweater', 'raincoat', 'tracksuit'].includes(id)) hide(['shirt', 'collar']);
  // --- hats and masks modelled in Blender (hat_<id>_*, mask_<id>_*); other hats are built below
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.name.startsWith('hat_')) o.visible = o.name.startsWith('hat_' + cfg.hat + '_');
    if (o.name.startsWith('mask_')) o.visible = o.name.startsWith('mask_' + (cfg.mask || 'none') + '_');
  });
  const blenderHat = Object.keys(byName).some(k => k.startsWith('hat_' + cfg.hat + '_'));
  if (id === 'santa') hide(['shoeUpper', 'shoeSole', 'tongue', 'lace0', 'lace1', 'tread0', 'tread1', 'tread2', 'tread3', 'tread4']);
  if (id === 'wizard') hide(['trouserHips', 'trouserLeg']);
  // --- headwear, hair, facial hair and glasses
  const acc = new THREE.Group(); P.head.add(acc);
  // Accessory shapes were drawn for a head 1.9 x 1.6 x 1.68; fit them to this head.
  acc.position.copy(headLocal(new THREE.Vector3(0, HEAD.y, 0))); acc.scale.set(HEAD.a / .95, HEAD.top / .8, HEAD.c / .84);
  const covers = !['none', 'phones', 'bunny', 'flowers'].includes(cfg.hat) || cfg.mask === 'ski';
  if (!covers) addHair(acc, cfg.hair, cfg.hairColor);
  acc.updateMatrixWorld(true);
  if (!blenderHat) addHat(acc, cfg.hat, cfg.hatColor, makeFit(acc, headMesh, root));
  addBeard(P.head, cfg.beard, cfg.hairColor, surf, headLocal);
  addGlasses(P.head, cfg.glasses, surf, headLocal);
  return { root, P, byName };
}
function addHair(g, id, c) {
  const m = mat(c, { rough: .85, sheen: .9, kind: 'plain' });
  if (id === 'tuft') [[-.08, .95, .05, -.35], [.03, 1, 0, 0], [.12, .94, .04, .4]].forEach(([x, y, z, rz]) => g.add(M(new THREE.CapsuleGeometry(.06, .18, 6, 12), m, [x, y - .2, z], [0, 0, rz])));
  if (id === 'swoop') { g.add(M(new THREE.SphereGeometry(.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, .22, -.02], [0, 0, -.06], [1, .66, .9])); g.add(M(new THREE.SphereGeometry(.36, 32, 20), m, [.32, .6, .44], [0, 0, .5], [1.4, .5, .7])); }
  if (id === 'puff') [[0, .8, 0, .42], [-.45, .64, .1, .34], [.45, .64, .1, .34], [-.25, .74, .36, .3], [.25, .74, .36, .3], [0, .68, -.4, .4], [-.52, .42, -.2, .3], [.52, .42, -.2, .3]]
    .forEach(([x, y, z, r]) => g.add(M(new THREE.SphereGeometry(r, 28, 20), m, [x, y, z])));
}
/* ---- hats fitted to the head
   The head is a soft bun, not a sphere, so simple domes let its corners poke through. Fitted hats are
   built by casting rays at the real head mesh and laying the fabric a set distance above the surface.
   Shapes depend only on the (fixed) head, so each piece is built once and cached. */
const FIT_CACHE = new Map(), DS = new Map(), RT = 32, RP = 64;
let RADII = null;
// fitted pieces are open shells: draw both faces so the inside of an edge never shows the head through it
const both = m => { if (!DS.has(m)) { const c = m.clone(); c.side = THREE.DoubleSide; DS.set(m, c); } return DS.get(m); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function makeFit(acc, headMesh, root) {
  const C = root.localToWorld(new THREE.Vector3(0, HEAD.y, 0)), rc = new THREE.Raycaster();
  // the head surface in direction (theta from the top, phi around; phi 0 = front)
  const dir = (th, ph) => new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
  const cast = d => { rc.set(C.clone().addScaledVector(d, 4), d.clone().negate()); const h = rc.intersectObject(headMesh, false)[0];
    return h ? h.point.distanceTo(C) : new THREE.Vector3(d.x * HEAD.a, d.y * (d.y > 0 ? HEAD.top : .42), d.z * HEAD.c).length(); };
  // The head's radius is measured once on a 32 x 64 grid of directions, then read back smoothly (bilinear):
  // a few thousand ray casts in total instead of thousands per hat.
  if (!RADII) { RADII = []; for (let i = 0; i <= RT; i++) for (let j = 0; j < RP; j++) RADII.push(cast(dir(i / RT * 2.4, j / RP * Math.PI * 2))); }
  const hit = d => {
    const th = Math.min(2.4, Math.acos(Math.max(-1, Math.min(1, d.y)))) / 2.4 * RT, ph = ((Math.atan2(d.x, d.z) / (Math.PI * 2)) % 1 + 1) % 1 * RP;
    const i = Math.min(RT - 1, Math.floor(th)), j = Math.floor(ph) % RP, u = th - i, v = ph - Math.floor(ph), R = (a, b) => RADII[a * RP + (b % RP)];
    const rad = (R(i, j) * (1 - v) + R(i, j + 1) * v) * (1 - u) + (R(i + 1, j) * (1 - v) + R(i + 1, j + 1) * v) * u;
    return C.clone().addScaledVector(d, rad);
  };
  // the polar angle where the surface reaches height y (world) in direction phi
  const thetaAt = (y, ph) => { let a = 0, b = 2.4; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; hit(dir(m, ph)).y > y ? a = m : b = m; } return (a + b) / 2; };
  const local = v => acc.worldToLocal(v.clone());
  // head height (hat space) straight below a point (x, z) in hat space; -1 when it misses the head
  const down = (x, z) => { rc.set(acc.localToWorld(new THREE.Vector3(x, 5, z)), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(headMesh, false)[0]; return h ? local(h.point).y : -1; };
  return { C, dir, hit, thetaAt, local, down, cached: (key, make) => { if (!FIT_CACHE.has(key)) FIT_CACHE.set(key, make()); return FIT_CACHE.get(key); } };
}
// A shell over the head from the crown down to rim(phi) (world height), off(t, phi) above the surface;
// t runs 0 (top) to 1 (rim). The last row tucks into the head so no edge shows from below.
function fitShell(fit, { rim, off, t0 = 0, t1 = 1, nU = 72, nV = 30, tuck = true }) {
  const pos = [], uv = [], idx = [], rows = nV + (tuck ? 1 : 0);
  const thMax = []; for (let i = 0; i < nU; i++) thMax.push(fit.thetaAt(rim(i / nU * Math.PI * 2), i / nU * Math.PI * 2));
  for (let j = 0; j <= rows; j++) {
    const t = t0 + (t1 - t0) * Math.min(1, j / nV), tucked = j > nV;
    for (let i = 0; i <= nU; i++) {
      const ph = i / nU * Math.PI * 2, th = Math.max(1e-3, t * thMax[i % nU]), d = fit.dir(th, ph);
      const w = fit.hit(d).addScaledVector(d, tucked ? -.02 : off(t, ph)), l = fit.local(w);
      pos.push(l.x, l.y, l.z); uv.push(i / nU * 6, t * 3);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < nU; i++) { const a = j * (nU + 1) + i, b = a + nU + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A brim: a thin closed slab from the head (rim height) outward. len(phi) = width (0 = none), drop(s, phi) = how far it bends down.
function fitBrim(fit, { rim, off = .03, len, drop, thick = .035, ph0 = 0, ph1 = Math.PI * 2, nU = 72, nV = 6, collar = .05 }) {
  const top = [], bot = [];
  for (let i = 0; i <= nU; i++) {
    const ph = ph0 + (ph1 - ph0) * i / nU, d = fit.dir(fit.thetaAt(rim(ph), ph), ph), p0 = fit.hit(d).addScaledVector(d, off);
    const out = new THREE.Vector3(p0.x - fit.C.x, 0, p0.z - fit.C.z).normalize(), L = len(ph);
    for (let j = 0; j <= nV; j++) {
      const s = j / nV, p = p0.clone().addScaledVector(out, L * s); p.y -= drop(s, ph);
      if (j === 0) { top.push(p.clone().addScaledVector(out, -.04).add(new THREE.Vector3(0, collar, 0))); bot.push(fit.hit(d).addScaledVector(d, -.03)); continue; }   // up under the crown / into the head
      top.push(p); bot.push(p.clone().add(new THREE.Vector3(0, -thick, 0)));
    }
  }
  const pos = [], uv = [], idx = [], W = nV + 1, n = top.length, add = (arr, flip) => { const o = pos.length / 3;
    arr.forEach((v, k) => { const l = fit.local(v); pos.push(l.x, l.y, l.z); uv.push(Math.floor(k / W) / nU * 6, (k % W) / nV); });
    for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = o + i * W + j, b = a + W; flip ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  add(top, false); add(bot, true);
  // outer edge
  const o = pos.length / 3; for (let i = 0; i <= nU; i++) [top[i * W + nV], bot[i * W + nV]].forEach(v => { const l = fit.local(v); pos.push(l.x, l.y, l.z); uv.push(i / nU * 6, 0); });
  for (let i = 0; i < nU; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// The lowest a flat brim of radius r (hat space, ellipse z .9) can sit without touching the head.
function seatY(fit, r) { let y = -1; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; y = Math.max(y, fit.down(Math.sin(a) * r, Math.cos(a) * r * .9)); } return y; }
function addHat(g, id, c, fit) {
  const m = mat(c), d = mat(shadeHex(c, -.08));
  const dome = (sy, y = .2) => M(new THREE.SphereGeometry(.97, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, y, 0], [0, 0, 0], [1, sy, .9]);
  const up = new THREE.Vector3(0, 1, 0), topAt = h => fit.local(fit.hit(up).addScaledVector(up, h));
  const ball = (r, color, at, opts) => { const o = M(new THREE.SphereGeometry(r, 32, 24), mat(color, opts), [at.x, at.y, at.z]); o.scale.set(1, acc0.x / acc0.y, 1); return o; };
  const acc0 = g.scale;
  if (id === 'beanie') {
    // knit dome with a slight slouch, a folded ribbed cuff and a pom-pom
    const rim = ph => 1.64 + .06 * Math.cos(ph);
    const cuff = t => smooth(.68, .74, t);
    g.add(M(fit.cached('beanie', () => fitShell(fit, { rim, off: (t, ph) => .045 + .13 * (1 - t) ** 2 + .006 * Math.cos(ph * 48) * (1 - cuff(t)) + cuff(t) * (.05 + .014 * (.5 + .5 * Math.cos(ph * 44))) })), both(m)));
    const pom = new THREE.Group(); g.add(pom); const top = topAt(.25);
    [[0, 0, 0, .19], [.07, .05, .04, .11], [-.07, .04, -.03, .11], [.02, .07, -.07, .1], [-.04, .08, .06, .1]].forEach(([x, y, z, r]) => pom.add(ball(r, '#F4F1EA', top.clone().add(new THREE.Vector3(x, y, z)), { sheen: 1, rough: 1, kind: 'fabric' })));
  }
  if (id === 'cap') {
    // six-panel crown with seams and a button, and a curved front peak
    const rim = ph => 1.67 + .085 * Math.cos(ph), off = (t) => .035 + .015 * (1 - t);
    g.add(M(fit.cached('cap', () => fitShell(fit, { rim, off })), both(m)));
    fit.cached('capSeams', () => [Math.PI / 6, Math.PI / 2, 5 * Math.PI / 6, -Math.PI / 6, -Math.PI / 2, -5 * Math.PI / 6].map(ph => {
      const tm = fit.thetaAt(rim(ph), ph), pts = [];
      for (let k = 1; k <= 16; k++) { const t = k / 16 * .97, d = fit.dir(t * tm, ph); pts.push(fit.local(fit.hit(d).addScaledVector(d, off(t) + .004))); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .014, 6, false);
    })).forEach(geo => g.add(M(geo, d)));
    g.add(ball(.075, shadeHex(c, -.08), topAt(.06), {}));
    g.add(M(fit.cached('capBrim', () => fitBrim(fit, { rim, off: .035, ph0: -1.1, ph1: 1.1, nU: 48, nV: 8,
      len: ph => .44 * Math.max(0, Math.cos(ph * 1.42)) ** .5, drop: (s, ph) => .05 * s * s + .09 * s * Math.abs(Math.sin(ph)) })), d));
  }
  if (id === 'beret') { g.add(M(new THREE.SphereGeometry(.92, 48, 24), m, [-.08, .62, 0], [0, 0, .2], [1.05, .26, 1])); g.add(M(new THREE.CapsuleGeometry(.03, .08, 4, 8), d, [-.2, .9, 0], [0, 0, .3])); }
  if (id === 'bucket') {
    // soft crown, a dark band and a brim that slopes down all round
    const rim = ph => 1.7 + .02 * Math.cos(ph), off = t => .055 + .09 * (1 - t) ** 1.5;
    g.add(M(fit.cached('bucket', () => fitShell(fit, { rim, off })), both(m)));
    g.add(M(fit.cached('bucketBand', () => fitShell(fit, { rim, off: t => off(t) + .014, t0: .8, nV: 6, tuck: false })), both(mat('#36383D', { rough: .6, kind: 'plain' }))));
    g.add(M(fit.cached('bucketBrim', () => fitBrim(fit, { rim, off: .055, len: () => .33, drop: s => .1 * s + .04 * s * s })), both(d)));
  }
  if (id === 'phones') {
    g.add(M(new THREE.TorusGeometry(1, .07, 14, 48, Math.PI), mat('#36383D', { rough: .5, sheen: .2, kind: 'plain' }), [0, .02, 0]));
    [-1, 1].forEach(s => { g.add(M(new THREE.CylinderGeometry(.25, .25, .18, 32), m, [s * .96, 0, 0], [0, 0, Math.PI / 2])); g.add(M(new THREE.CylinderGeometry(.18, .18, .04, 28), mat('#36383D'), [s * 1.06, 0, 0], [0, 0, Math.PI / 2])); });
  }
  if (id === 'party') {
    const hg = new THREE.Group(); hg.position.set(.14, .66, 0); hg.rotation.z = -.22; g.add(hg);
    hg.add(M(new THREE.ConeGeometry(.42, .92, 40), m, [0, .42, 0]));
    hg.add(M(new THREE.SphereGeometry(.12, 20, 16), mat('#F6B93B'), [0, .92, 0]));
    hg.add(M(new THREE.TorusGeometry(.4, .035, 8, 32), mat('#F4F1EA'), [0, .02, 0], [Math.PI / 2, 0, 0]));
    [.25, .5].forEach(y => hg.add(M(new THREE.TorusGeometry(.42 * (1 - (y + .04) / .92) + .012, .02, 8, 32), mat('#F4F1EA'), [0, y, 0], [Math.PI / 2, 0, 0])));
  }
  if (id === 'tophat') {
    // fitted base so it sits on the head, a narrow brim curling up at the sides, a tall crown and a band
    const blk = mat('#24252A', { rough: .55, sheen: .5, kind: 'plain' }), rim = ph => 1.72 + .02 * Math.cos(ph);
    g.add(M(fit.cached('topBase', () => fitShell(fit, { rim, off: () => .04 })), both(blk)));
    g.add(M(fit.cached('topBrim', () => fitBrim(fit, { rim, off: .04, len: () => .26, drop: (s, ph) => -.1 * s * s * Math.sin(ph) ** 2 + .02 * s * Math.cos(ph) ** 2 })), both(blk)));
    const hg = new THREE.Group(); hg.position.set(0, topAt(0).y - .42, 0); g.add(hg);
    hg.add(M(new THREE.CylinderGeometry(.6, .56, 1.1, 56), blk, [0, .55, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.CylinderGeometry(.605, .6, .03, 56), blk, [0, 1.1, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.CylinderGeometry(.585, .58, .16, 56, 1, true), m, [0, .52, 0], [0, 0, 0], [1, 1, .9]));
  }
  if (id === 'santa') {
    const hg = new THREE.Group(); hg.position.y = .52; g.add(hg);
    hg.add(M(bentCone(.82, 1.25, .75), mat('#C8312E'), [0, .58, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.TorusGeometry(.86, .13, 16, 56), FUR(), [0, 0, 0], [Math.PI / 2, 0, 0], [1, .9, 1]));
    hg.add(M(new THREE.SphereGeometry(.17, 24, 18), FUR(), [.75, 1.2, 0]));
  }
  if (id === 'wizard') {
    // fitted base so the wide brim hugs the head, then the bent cone, a gold band and stars
    const pm = mat('#4B3A8C'), rim = ph => 1.69 + .03 * Math.cos(ph), off = () => .045;
    g.add(M(fit.cached('wizBase', () => fitShell(fit, { rim, off })), both(pm)));
    g.add(M(fit.cached('wizBand', () => fitShell(fit, { rim, off: () => .058, t0: .82, nV: 6, tuck: false })), both(GOLD())));
    g.add(M(fit.cached('wizBrim', () => fitBrim(fit, { rim, off: .045, len: () => .53, drop: (s, ph) => .03 * s + (.06 + .04 * Math.sin(ph * 3)) * s * s })), both(pm)));
    const hg = new THREE.Group(); hg.position.y = topAt(0).y - .34; g.add(hg);
    hg.add(M(bentCone(.62, 1.6, -.55), pm, [0, .8, 0], [0, 0, 0], [1, 1, .92]));
    const st = starGeo(.1); [[.1, .5, .44, 1.2], [-.22, .85, .31, .9], [.12, 1.15, .2, .7]].forEach(([x, y, z, sc]) => { const o = M(st, GOLD(), [x, y, z]); o.scale.setScalar(sc); hg.add(o); });
  }
  if (id === 'crown') {
    const gm = GOLD(), hg = new THREE.Group(); hg.position.y = .62; g.add(hg);
    hg.add(M(new THREE.CylinderGeometry(.52, .55, .26, 48, 1, true), gm, [0, 0, 0], [0, 0, 0], [1, 1, .92]));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; hg.add(M(new THREE.ConeGeometry(.1, .24, 16), gm, [Math.sin(a) * .52, .24, Math.cos(a) * .48])); hg.add(M(new THREE.SphereGeometry(.045, 12, 10), gm, [Math.sin(a) * .52, .37, Math.cos(a) * .48])); }
    [['#E2335A', 0], ['#4A9BE6', 1.05], ['#3E9A78', -1.05]].forEach(([col, a]) => hg.add(M(new THREE.SphereGeometry(.06, 16, 12), mat(col, { rough: .2, sheen: 0, clear: 1, kind: 'plain' }), [Math.sin(a) * .54, 0, Math.cos(a) * .5])));
  }
}
function addBeard(head, id, c, surf, local) {
  if (id === 'none' || id === 'stubble') return;           // stubble is painted on the face
  const santa = id === 'santa', m = santa ? FUR() : mat(c, { rough: .9, sheen: .9, kind: 'plain' });
  const blob = (x, y, r, s = [1, 1, 1], rz = 0) => { const { p } = surf(x, y, r * .45); head.add(M(new THREE.SphereGeometry(r, 20, 16), m, local(p).toArray(), [0, 0, rz], s)); };
  const lobes = (r, y = 1.352) => [-1, 1].forEach(s => blob(s * .065, y, r, [1.55, .7, .75], s * -.35));
  if (santa) [[-.24, 1.27, .1], [-.12, 1.26, .1], [0, 1.26, .1], [.12, 1.26, .1], [.24, 1.27, .1], [-.34, 1.33, .09], [.34, 1.33, .09],
    [-.28, 1.18, .13], [-.14, 1.17, .14], [0, 1.16, .15], [.14, 1.17, .14], [.28, 1.18, .13], [-.2, 1.08, .15], [0, 1.06, .16], [.2, 1.08, .15], [-.09, .98, .14], [.09, .98, .14]]
    .forEach(([x, y, r]) => blob(x, y, r));
  if (id === 'full') [[-.42, 1.36, .07], [.42, 1.36, .07], [-.38, 1.27, .08], [.38, 1.27, .08], [-.28, 1.2, .09], [.28, 1.2, .09], [-.15, 1.15, .095], [.15, 1.15, .095], [0, 1.14, .1], [-.08, 1.08, .085], [.08, 1.08, .085]]
    .forEach(([x, y, r]) => blob(x, y, r, [1.1, 1, .7]));
  if (id === 'goatee') { [[0, 1.2, .055], [0, 1.15, .06], [0, 1.1, .05]].forEach(([x, y, r]) => blob(x, y, r, [1, 1.1, .7])); lobes(.05); }
  if (id === 'handlebar') {
    const pts = [[-.2, 1.45, .018], [-.215, 1.4, .025], [-.19, 1.355, .032], [-.14, 1.335, .04], [-.07, 1.345, .048], [0, 1.352, .05], [.07, 1.345, .048], [.14, 1.335, .04], [.19, 1.355, .032], [.215, 1.4, .025], [.2, 1.45, .018]];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) { const t = k / 3, a = pts[i], b = pts[i + 1]; blob(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, [1, 1, .8]); }
  }
  if (id === 'moustache' || santa || id === 'full') lobes(santa ? .085 : id === 'full' ? .07 : .065);
}
// Glasses: each style is an outline (in the lens plane, units of the head) turned into a rim tube, with optional lenses.
const GLASSES = {
  round: { shape: () => circlePts(.13) },
  shades: { shape: () => circlePts(.13), lens: ['#17171C', 1] },
  square: { shape: () => roundRectPts(.14, .108, .04) },
  heart: { shape: () => heartPts(.0092), lens: ['#E2557E', .45], frame: '#C2185B' },
  '3d': { shape: () => roundRectPts(.14, .1, .015), lens: s => [s < 0 ? '#E53935' : '#29B6F6', .55], frame: '#F7F5F0', tube: .022 },
  aviator: { shape: s => aviatorPts(s), lens: ['#8A5A2B', .55], frame: '#C9A24A', tube: .011 },
  star: { shape: () => starPts(.16, .075), lens: ['#F6B93B', .35], frame: '#F6B93B' },
  monocle: { shape: () => circlePts(.12), only: 1, frame: '#C9A24A' },
};
function circlePts(r) { return Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }); }
function roundRectPts(w, h, r) { const pts = []; [[w - r, h - r, 0], [-w + r, h - r, Math.PI / 2], [-w + r, -h + r, Math.PI], [w - r, -h + r, Math.PI * 1.5]].forEach(([cx, cy, a0]) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } }); return pts; }
function heartPts(k) { return Array.from({ length: 64 }, (_, i) => { const t = i / 64 * Math.PI * 2; return new THREE.Vector2(16 * Math.sin(t) ** 3 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k + .02); }); }
function starPts(r, ri) { const pts = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); } return pts; }
function aviatorPts(s) { return Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, x = Math.cos(a) * .15, y = Math.sin(a) * .115; return new THREE.Vector2(x, y < 0 ? y * (1 + .35 * Math.max(0, -s * x / .15)) : y); }); }
function addGlasses(head, id, surf, local) {
  const G = GLASSES[id]; if (!G) return;
  const frame = mat(G.frame || '#1F2A24', { rough: .4, sheen: .1, clear: .5, kind: 'plain' });
  const sides = G.only ? [G.only] : [-1, 1];
  const rims = sides.map(s => {
    const { p, n } = surf(s * .29, 1.44, .05), lp = local(p), pts2 = G.shape(s);
    const g = new THREE.Group(); g.position.copy(lp); g.lookAt(lp.clone().add(n)); head.add(g);
    const curve = new THREE.CatmullRomCurve3(pts2.map(v => new THREE.Vector3(v.x, v.y, 0)), true, 'centripetal');
    g.add(M(new THREE.TubeGeometry(curve, 96, G.tube || .016, 8, true), frame));
    const lens = typeof G.lens === 'function' ? G.lens(s) : G.lens;
    if (lens) { const lm = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(lens[0]), roughness: .12, clearcoat: 1, transparent: lens[1] < 1, opacity: lens[1], side: THREE.DoubleSide });
      const lg = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts2)), lm); lg.castShadow = false; g.add(lg); }
    return { lp, w: Math.max(...pts2.map(v => Math.abs(v.x))) };
  });
  if (rims.length === 2) head.add(rod(rims[0].lp.clone().add(new THREE.Vector3(rims[0].w - .005, .015, 0)), rims[1].lp.clone().add(new THREE.Vector3(-rims[1].w + .005, .015, 0)), .014, frame));
  rims.forEach((r, i) => { const s = sides[i]; const side = local(surf(s * .6, 1.46, .01).p); head.add(rod(r.lp.clone().add(new THREE.Vector3(s * (r.w - .005), 0, 0)), side, .012, frame)); });
  if (id === 'monocle') { const r = rims[0], a = r.lp.clone().add(new THREE.Vector3(.08, -.1, .01)), b = local(surf(.5, 1.0, .06).p);
    const chain = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, -.12, .05)), b]); head.add(M(new THREE.TubeGeometry(chain, 32, .006, 6), frame)); }
}
function dispose(o) { o.traverse(n => { if (n.geometry && !n.geometry.userData.shared && n.userData.own) n.geometry.dispose(); }); }

/* ================================================================ poses */
// Rotations (radians) in world axes for each joint: x tips forward(-)/back(+), z raises sideways.
// For the character's left side (+x) a positive z lifts the arm outward; for the right side negative z does.
export const POSES = {
  idle: { face: 'neutral' },
  cheer: { face: 'happy', shoulderL: [.35, 0, 1.62], shoulderR: [.35, 0, -1.62], head: [-.05, 0, 0], marks: 'cheer',
    lift: { shoulderL: [.05, .07, .03, 1.22], shoulderR: [-.05, .07, .03, 1.22] } },
  wave: { face: 'neutral', shoulderR: [.4, 0, -1.75], shoulderL: [0, 0, .05], head: [0, 0, .1], root: [0, -.15, 0], marks: 'wave',
    lift: { shoulderR: [-.05, .08, .03, 1.22] } },
  sit: { face: 'neutral', rootY: -.36, thighL: [-1.42, .62, 0], thighR: [-1.42, -.62, 0], footL: [.1, 0, 0], footR: [.1, 0, 0],
    shoulderL: [-1.15, 0, -.55], shoulderR: [-1.15, 0, .55], spine: [.08, 0, 0], head: [.05, 0, 0] },
  step: { face: 'wink', thighL: [-.75, .75, 0], footL: [.15, 0, 0], shoulderL: [.3, 0, 1.45], shoulderR: [.35, 0, -.3],
    spine: [0, 0, -.05], head: [0, 0, -.18], root: [0, -.35, -.04], marks: 'step', lift: { shoulderL: [.05, .07, .03, 1.18] } },
};
// lift: [dx, dy, dz, stretch] per joint, blended in by k (0..1)
function applyLift(av, lift, k) {
  ['shoulderL', 'shoulderR'].forEach(j => {
    const r = av.P[j].userData.rest, l = (lift && lift[j]) || [0, 0, 0, 1];
    av.P[j].position.set(r[0] + l[0] * k, r[1] + l[1] * k, r[2] + l[2] * k); av.P[j].scale.setScalar(1 + (l[3] - 1) * k);
  });
}
function applyPose(av, name, k = 1) {
  const p = POSES[name] || POSES.idle;
  JOINTS.forEach(j => { if (j === 'root') return; const r = p[j] || [0, 0, 0]; av.P[j].rotation.set(r[0] * k, r[1] * k, r[2] * k); });
  const r = p.root || [0, 0, 0]; av.P.root.rotation.set(r[0] * k, r[1] * k, r[2] * k); av.P.root.position.y = (p.rootY || 0) * k;
  applyLift(av, p.lift, k);
}

/* ================================================================ motion marks */
function marksTexture(color) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = color; g.lineWidth = 12; g.lineCap = 'round';
  [[30, 74, 14, 40], [64, 64, 64, 22], [98, 74, 114, 40]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let MARKS;
function addMarks(av, kind) {
  MARKS = MARKS || { yellow: marksTexture('#F2B42C'), grey: marksTexture('#8C8C8C') };
  const sprite = (tex, pos, rot, s = .32) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, rotation: rot, depthWrite: false, depthTest: false, toneMapped: false, alphaTest: .1 })); sp.position.set(...pos); sp.scale.setScalar(s); sp.userData.mark = true; sp.visible = false; av.root.add(sp); return sp; };
  const out = [];
  if (kind === 'cheer') { out.push(sprite(MARKS.yellow, [-.72, 2.02, 0], .5)); }
  if (kind === 'wave') out.push(sprite(MARKS.grey, [-.82, 1.78, 0], .45, .24));
  if (kind === 'step') out.push(sprite(MARKS.yellow, [.86, 1.45, 0], -.5, .26));
  return out;
}

/* ================================================================ lights, shadows, rendering */
function makeScene(renderer, { bg = null, shadow = 2048 } = {}) {
  const scene = new THREE.Scene();
  if (!ENV) { const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }
  scene.environment = ENV;
  if (bg) scene.background = bg;
  scene.add(new THREE.HemisphereLight('#FFEBD6', '#CCD3DE', .75));
  const key = new THREE.DirectionalLight('#FFF0DE', 2.0); key.position.set(-2.4, 4.6, 4); key.castShadow = true;
  if (!shadow) key.castShadow = false;
  key.shadow.mapSize.set(shadow || 1, shadow || 1); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1, near: .5, far: 15 });
  key.shadow.bias = -.0008; key.shadow.normalBias = .045; key.shadow.radius = 8; key.shadow.blurSamples = 16; scene.add(key);
  const rim = new THREE.DirectionalLight('#FFFFFF', .9); rim.position.set(2.5, 3, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight('#F4F0FF', .35); fill.position.set(3, 1.5, 3); scene.add(fill);
  const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .08 })); shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.receiveShadow = true; scene.add(shadowCatcher);
  return scene;
}
function makeRenderer(canvas, preserve = false) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; return r;
}
// Contact shadow: render the avatar's depth from below into a small texture, blur it, lay it on the floor.
class ContactShadow {
  constructor({ size = 2.6, res = 256, opacity = .35, blur = 2.5 } = {}) {
    this.rt = new THREE.WebGLRenderTarget(res, res); this.rtB = new THREE.WebGLRenderTarget(res, res); this.blur = blur;
    this.cam = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0, .9); this.cam.rotation.x = Math.PI / 2;
    this.depth = new THREE.MeshDepthMaterial(); this.depth.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * 1.0 );'); };
    this.depth.depthTest = this.depth.depthWrite = false;
    this.hb = new THREE.ShaderMaterial(HorizontalBlurShader); this.vb = new THREE.ShaderMaterial(VerticalBlurShader); this.hb.depthTest = this.vb.depthTest = false;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(size, size), null); this.quad.visible = false;
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.rt.texture, transparent: true, opacity, depthWrite: false }));
    this.plane.position.y = .002; this.plane.scale.z = -1; this.plane.renderOrder = -1;
  }
  update(renderer, scene) {
    const old = { bg: scene.background, ov: scene.overrideMaterial, tgt: renderer.getRenderTarget(), alpha: renderer.getClearAlpha() };
    this.plane.visible = false; scene.background = null; scene.overrideMaterial = this.depth; renderer.setClearAlpha(0);
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, this.cam); scene.overrideMaterial = null;
    const pass = (from, to, m, amount) => { this.quad.material = m; m.uniforms.tDiffuse.value = from.texture; m.uniforms[m === this.hb ? 'h' : 'v'].value = amount / 256; renderer.setRenderTarget(to); renderer.render(this.quad, this.cam); };
    this.quad.visible = true; this.cam.add(this.quad); this.quad.position.z = -.1;
    for (let i = 0; i < 2; i++) { pass(this.rt, this.rtB, this.hb, this.blur); pass(this.rtB, this.rt, this.vb, this.blur); }
    this.cam.remove(this.quad); this.quad.visible = false;
    renderer.setRenderTarget(old.tgt); renderer.setClearAlpha(old.alpha); scene.background = old.bg; scene.overrideMaterial = old.ov; this.plane.visible = true;
  }
}
function faceTexture(cfg, expr, blink, canvas = document.createElement('canvas'), res) {
  paintFace(canvas, cfg, expr, blink, res); const t = new THREE.CanvasTexture(canvas); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const _box = new THREE.Box3(), _size = new THREE.Vector3(), _ctr = new THREE.Vector3();
function frame(cam, obj, margin = 1.12, extra, skip) {
  const under = o => { for (let p = o; p; p = p.parent) if (p === skip) return true; return false; };
  _box.makeEmpty(); obj.traverseVisible(o => { if (o.isMesh && !(skip && under(o))) _box.expandByObject(o); }); if (extra) _box.expandByPoint(extra);
  _box.getSize(_size); _box.getCenter(_ctr);
  const fit = Math.max(_size.y, _size.x / cam.aspect) * margin / 2 / Math.tan(cam.fov * Math.PI / 360);
  cam.position.set(_ctr.x + fit * .02, _ctr.y + fit * .08, _ctr.z + fit); cam.lookAt(_ctr);
}

/* ---------------- offscreen renderer shared by snapshots and full views */
let OFF = null;
// Small pictures (tiles, speech-bubble avatars) skip shadow maps and the contact shadow: invisible at that size, and the costliest part.
let OFF_S = null;
function offSmall() {
  if (OFF_S) return OFF_S;
  const canvas = document.createElement('canvas'), renderer = makeRenderer(canvas, true); renderer.shadowMap.enabled = false;
  OFF_S = { canvas, renderer, scene: makeScene(renderer, { shadow: 0 }), cam: new THREE.PerspectiveCamera(24, 1, .05, 50), small: true };
  return OFF_S;
}
function off() {
  if (OFF) return OFF;
  const canvas = document.createElement('canvas'), renderer = makeRenderer(canvas, true);
  OFF = { canvas, renderer, scene: makeScene(renderer, { shadow: 1024 }), cam: new THREE.PerspectiveCamera(24, 1, .05, 50), contact: new ContactShadow({ res: 128 }) };
  OFF.scene.add(OFF.contact.plane); return OFF;
}
const downCanvas = document.createElement('canvas');
function placeAndRender(o, av, { w, h, ao, bg, setCam }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), ss = Math.min(2, 2048 / (Math.max(w, h) * dpr));   // render big, scale down: smooth edges
  o.renderer.setPixelRatio(dpr * ss); o.renderer.setSize(w, h, false); o.cam.aspect = w / h; o.cam.updateProjectionMatrix();
  setCam(o.cam);
  o.scene.background = bg ? new THREE.Color(bg).multiplyScalar(bg.toUpperCase() === '#FFFFFF' ? 9 : 1) : null;
  if (o.contact) o.contact.update(o.renderer, o.scene);
  if (ao) {
    const comp = msaaComposer(o.renderer, w, h, dpr * ss);
    comp.addPass(new RenderPass(o.scene, o.cam));
    const gtao = new GTAOPass(o.scene, o.cam, w, h); gtao.blendIntensity = .8; gtao.updateGtaoMaterial({ radius: .35, distanceExponent: 1.5, thickness: 1, scale: 1 }); comp.addPass(gtao);
    comp.addPass(new OutputPass()); comp.render(); comp.dispose();
  } else o.renderer.render(o.scene, o.cam);
  renderMarks(o.renderer, o.cam, av);
  const W = Math.round(w * dpr), H = Math.round(h * dpr); downCanvas.width = W; downCanvas.height = H;
  const g = downCanvas.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, W, H);
  g.drawImage(o.canvas, 0, 0, W, H);
  return downCanvas.toDataURL('image/png');
}

// Motion marks live in their own scene, drawn on top after the main render.
const marksScene = new THREE.Scene();
function renderMarks(renderer, cam, av) {
  const ms = []; av.root.traverse(o => { if (o.userData.mark) ms.push(o); }); if (!ms.length) return;
  ms.forEach(m => { m.userData.parent = m.parent; m.getWorldPosition(m.position); marksScene.add(m); m.visible = true; });
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(marksScene, cam); renderer.autoClear = ac;
  ms.forEach(m => { marksScene.remove(m); m.userData.parent.add(m); m.parent.worldToLocal(m.position); m.visible = false; });
}

/* ---------------- snapshots: cached still images for small avatars */
const snapCache = new Map();
const snapKey = (cfg, { view = 'bust', size = 96, pose = 'idle', expr = '' } = {}) => view + size + (pose === 'rest' ? 'idle' : pose) + expr + JSON.stringify(cfg);
// The image if it has already been rendered, otherwise null (so callers can render it later).
export function cachedSnapshot(cfg, opts) { return snapCache.get(snapKey(cfg, opts)) || null; }
// view: 'bust' (head and shoulders), 'head', 'body' (outfit) or 'full'.
export function snapshot(cfg, { view = 'bust', size = 96, pose = 'idle', expr } = {}) {
  const pz = pose === 'rest' ? 'idle' : pose;
  const key = snapKey(cfg, { view, size, pose, expr });
  if (snapCache.has(key)) return snapCache.get(key);
  const small = size <= 128, o = small ? offSmall() : off(), tex = faceTexture(cfg, expr || POSES[pz]?.face || 'neutral', false, undefined, small ? 512 : FACE_TEX.W), av = build(cfg, tex);
  applyPose(av, pz); av.root.rotation.y = view === 'body' ? -.3 : -.22; o.scene.add(av.root); av.root.updateMatrixWorld(true);
  const url = placeAndRender(o, av, { w: size, h: size, ao: false, setCam: cam => {
    if (view === 'head') frame(cam, av.P.head, 1.1);
    else if (view === 'bust') frame(cam, av.P.head, 1.06, new THREE.Vector3(0, .78, 0));
    else if (view === 'body') frame(cam, av.root, 1.0, null, av.P.head);
    else frame(cam, av.root, 1.06);
  } });
  o.scene.remove(av.root); tex.dispose();
  if (snapCache.size > 300) snapCache.delete(snapCache.keys().next().value);
  snapCache.set(key, url); return url;
}
// A full-quality render with a fixed studio camera (used by the dev sheet): angle turns the avatar.
export function renderView(cfg, { w = 384, h = 512, angle = 0, pose = 'idle', bg = '#FFFFFF', ao = true, marks = true, distance = 6.15, target = 1.02, camY = 1.45 } = {}) {
  const o = off(), p = POSES[pose] || POSES.idle, tex = faceTexture(cfg, p.face, false), av = build(cfg, tex);
  applyPose(av, pose); av.root.rotation.y += angle; const mk = marks && p.marks ? addMarks(av, p.marks) : [];
  o.scene.add(av.root); av.root.updateMatrixWorld(true);
  const url = placeAndRender(o, av, { w, h, ao, bg, setCam: cam => { cam.fov = 22; cam.updateProjectionMatrix(); cam.position.set(0, camY, distance); cam.lookAt(0, target, 0); } });
  mk.forEach(m => m.material.dispose()); o.scene.remove(av.root); tex.dispose(); o.cam.fov = 24; o.cam.updateProjectionMatrix();
  return url;
}
export function triangleCount(cfg) { const av = build(cfg, null); let t = 0; av.root.traverseVisible(o => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return t; }

/* ================================================================ live stage for the avatar editor */
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let st = null;
function initStage() {
  const canvas = document.createElement('canvas'); canvas.className = 'av3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = makeRenderer(canvas); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.shadowMap.autoUpdate = false;
  const bgC = document.createElement('canvas'); bgC.width = 8; bgC.height = 256; const g = bgC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#FFFBF0'); gr.addColorStop(.6, '#F7F0E1'); gr.addColorStop(1, '#ECE4D3'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const bg = new THREE.CanvasTexture(bgC); bg.colorSpace = THREE.SRGBColorSpace;
  const scene = makeScene(renderer), cam = new THREE.PerspectiveCamera(24, 1, .05, 50), contact = new ContactShadow(); scene.add(contact.plane); void bg;
  const faceCanvas = document.createElement('canvas'), faceTex = faceTexture({ eyes: 'bead', mouth: 'smile', brows: 'soft', cheeks: 'blush' }, 'neutral', false, faceCanvas, STAGE_FACE);
  onTap(canvas);
  // pause while the stage is scrolled out of view
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }).observe(canvas);
  st = { visible: true, slow: 0, lite: false, canvas, renderer, scene, cam, contact, composer: null, faceCanvas, faceTex, av: null, key: '', cfg: null,
    pose: 'idle', expr: 'neutral', cur: {}, vel: {}, hopT: -1, blinkUntil: 0, nextBlink: 0, raf: 0, marks: [], playUntil: 0, w: 0, h: 0 };
}
// A tap on the stage (not a drag) makes the avatar react.
function onTap(canvas) {
  let x = 0, y = 0, t0 = 0;
  canvas.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; t0 = performance.now(); });
  canvas.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - x, e.clientY - y) < 6 && performance.now() - t0 < 350 && !reduce) { play(Math.random() < .5 ? 'cheer' : 'wave'); st.nextFidget = performance.now() + 9000; } });
}
const STAGE_FACE = 1024;   // the face is ~100 px on screen; 1024 is plenty and keeps blinks cheap
function setFace(expr, blink = false) { paintFace(st.faceCanvas, st.cfg, expr, blink, STAGE_FACE); st.faceTex.needsUpdate = true; }
// Ambient occlusion is the costliest pass: slow devices (see loop) drop it and render at a lower pixel ratio.
function makeComposer() {
  const { w, h } = st; st.composer?.dispose(); st.composer = msaaComposer(st.renderer, w, h, st.renderer.getPixelRatio());
  st.composer.addPass(new RenderPass(st.scene, st.cam));
  if (!st.lite) { const gtao = new GTAOPass(st.scene, st.cam, w, h); gtao.blendIntensity = .8; gtao.updateGtaoMaterial({ radius: .35, distanceExponent: 1.5, thickness: 1, scale: 1 }); st.composer.addPass(gtao); }
  st.composer.addPass(new OutputPass());
}
// Put the live avatar into `el` (the same canvas is re-attached after the app re-renders the screen).
export function mountStage(el, cfg, { hop = false } = {}) {
  if (!st) initStage();
  el.appendChild(st.canvas);
  const w = el.clientWidth || 300, h = el.clientHeight || 300;
  if (w !== st.w || h !== st.h) {
    st.w = w; st.h = h; st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix();
    makeComposer();
  }
  const key = JSON.stringify(cfg);
  if (key !== st.key || !st.av) {
    st.cfg = cfg; st.key = key;
    if (st.av) st.scene.remove(st.av.root);
    st.av = build(cfg, st.faceTex); st.scene.add(st.av.root); setFace(st.expr);
    // Fit the whole figure (hats included). The first time, start slightly turned; afterwards keep the
    // angle the user has spun to. Only turning is allowed: no tilt, zoom or pan.
    applyPose(st.av, 'idle'); st.av.root.updateMatrixWorld(true);
    frame(st.cam, st.av.root, 1.18);   // a fixed camera, slightly turned (no drag to spin)
    st.cam.position.sub(_ctr).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.32).add(_ctr); st.cam.lookAt(_ctr);
    st.cur = {}; st.vel = {};
  }
  if (hop) play('hop');
  if (!st.raf) st.raf = requestAnimationFrame(loop);
}
export function unmountStage() { if (st && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }
// Live reactions on the editor stage: 'hop' (equip), or any pose name ('cheer', 'wave', 'step', 'sit').
export function play(name) {
  if (!st) return;
  if (name === 'hop') { st.hopT = performance.now(); st.expr = 'happy'; setFace('happy'); st.exprUntil = performance.now() + 500; return; }
  st.pose = name; st.playUntil = performance.now() + 1800; st.expr = POSES[name]?.face || 'neutral'; setFace(st.expr);
  if (name === 'cheer') st.hopT = performance.now();
  st.marks.forEach(m => { st.av.root.remove(m); m.material.dispose(); }); st.marks = POSES[name]?.marks ? addMarks(st.av, POSES[name].marks) : [];
  st.marksUntil = performance.now() + 900;
}
const clock = new THREE.Clock();
let lastFrame = 0, frameNo = 0;
function loop(ts = 0) {
  if (!st.canvas.isConnected) { st.raf = 0; return; }
  if (ts - lastFrame < 31 || !st.visible) { st.raf = requestAnimationFrame(loop); return; }   // about 30 fps is plenty; nothing while off screen
  // Struggling (under ~18 fps for a dozen frames)? Drop ambient occlusion and render fewer pixels.
  st.slow = lastFrame && ts - lastFrame > 55 ? st.slow + 1 : Math.max(0, st.slow - 1);   // one stray slow frame (a tab switch) doesn't count
  if (!st.lite && st.slow > 12) { st.lite = true; st.renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1)); st.renderer.setSize(st.w, st.h, false); makeComposer(); }
  lastFrame = ts; frameNo++;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime, now = performance.now(), av = st.av;
  if (st.playUntil && now > st.playUntil) { st.pose = 'idle'; st.playUntil = 0; st.expr = 'neutral'; setFace('neutral'); }
  if (st.exprUntil && now > st.exprUntil) { st.exprUntil = 0; st.expr = st.pose === 'idle' ? 'neutral' : st.expr; setFace(st.expr); }
  if (st.marksUntil && now > st.marksUntil) { st.marks.forEach(m => { av.root.remove(m); m.material.dispose(); }); st.marks = []; st.marksUntil = 0; }
  // spring every joint toward the pose (reduced motion: jump straight there)
  const p = POSES[st.pose] || POSES.idle;
  const target = j => j === 'rootY' ? [p.rootY || 0, 0, 0] : (p[j] || [0, 0, 0]);
  [...JOINTS, 'rootY'].forEach(j => {
    const tg = target(j), c = st.cur[j] || (st.cur[j] = [0, 0, 0]), v = st.vel[j] || (st.vel[j] = [0, 0, 0]);
    for (let i = 0; i < 3; i++) { if (reduce) { c[i] = tg[i]; continue; } v[i] += (tg[i] - c[i]) * 180 * dt; v[i] *= Math.exp(-16 * dt); c[i] += v[i] * dt; }
    if (j === 'rootY') return; const o = av.P[j]; o.rotation.set(c[0], c[1], c[2]);
  });
  if (p.lift) st.liftPose = p.lift;
  st.liftK = reduce ? (p.lift ? 1 : 0) : (st.liftK || 0) + ((p.lift ? 1 : 0) - (st.liftK || 0)) * Math.min(1, dt * 10);
  applyLift(av, st.liftPose, st.liftK);
  if (st.pose === 'wave' && !reduce) av.P.shoulderR.rotation.z = (st.cur.shoulderR?.[2] || 0) + .14 * Math.sin(t * 11);
  const prop = av.byName.hat_propeller_blades; if (prop && prop.visible && !reduce) prop.rotation.y += dt * 9;
  // idle life: a slow weight shift, relaxed arms, and a look around now and then; a small fidget every few seconds
  if (!reduce && st.pose === 'idle') {
    const sw = Math.sin(t * .9), look = Math.sin(t * .37) * Math.max(0, Math.sin(t * .23));
    av.P.hips.rotation.z += .022 * sw; av.P.spine.rotation.z -= .018 * sw;
    av.P.head.rotation.y += .22 * look; av.P.head.rotation.z += .035 * Math.sin(t * .6 + 1) - .01 * sw;
    av.P.shoulderL.rotation.z += .03 * Math.sin(t * 1.1); av.P.shoulderR.rotation.z -= .03 * Math.sin(t * 1.1 + .6);
    if (!st.nextFidget) st.nextFidget = now + 6000;
    if (now > st.nextFidget && st.hopT < 0) { st.nextFidget = now + 8000 + Math.random() * 6000; play(Math.random() < .65 ? 'wave' : 'cheer'); }
  }
  // breathing (spine), head lagging slightly; hop with squash and stretch
  const br = reduce ? 0 : Math.sin(t * 2.1);
  av.P.spine.scale.y = 1 + .015 * (br * .5 + .5); av.P.head.position.y = av.P.head.userData.y0 ?? (av.P.head.userData.y0 = av.P.head.position.y);
  av.P.head.position.y = av.P.head.userData.y0 + .006 * Math.sin(t * 2.1 - .21);
  let hy = 0, sx = 1, sy = 1;
  if (st.hopT > 0 && !reduce) {
    // crouch, spring up stretched, land with a squash, then a small settle wobble
    const k = (now - st.hopT) / 680;
    if (k >= 1) st.hopT = -1;
    else if (k < .16) { const q = Math.sin(Math.PI / 2 * k / .16); sy = 1 - .09 * q; sx = 1 + .06 * q; }
    else if (k < .66) { const a = (k - .16) / .5; hy = Math.sin(Math.PI * a) * .22; const st2 = Math.max(0, 1 - a * 2.2); sy = 1 + .08 * st2; sx = 1 - .05 * st2; }
    else if (k < .82) { const q = Math.sin(Math.PI * (k - .66) / .16); sy = 1 - .08 * q; sx = 1 + .06 * q; }
    else { const q = Math.sin(Math.PI * 2 * (k - .82) / .18) * (1 - (k - .82) / .18); sy = 1 + .025 * q; sx = 1 - .02 * q; }
  }
  av.root.position.y = (st.cur.rootY?.[0] || 0) + hy; av.root.scale.set(sx, sy, sx);
  if (now > st.nextBlink && st.expr !== 'happy') { setFace(st.expr, true); st.blinkUntil = now + 120; st.nextBlink = now + 3000 + Math.random() * 3000; }
  if (st.blinkUntil && now > st.blinkUntil) { st.blinkUntil = 0; setFace(st.expr); }
  // Shadows only need recomputing for big moves (a pose change, a hop); the idle sway is too small to show, so twice a second.
  const moving = st.playUntil || st.hopT > 0 || Object.values(st.vel).some(v => Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > .01);
  if (moving || frameNo % 15 === 1) { st.renderer.shadowMap.needsUpdate = true; st.contact.update(st.renderer, st.scene); }
  st.composer.render();
  renderMarks(st.renderer, st.cam, av);
  st.raf = requestAnimationFrame(loop);
}
