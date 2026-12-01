// The 3D avatar: a soft, toy-like figure built from Three.js primitives.
// Loaded lazily by main.js. Exposes a live, draggable stage for the editor
// and cached still images (snapshots) for small avatars elsewhere in the app.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawFace, shadeHex } from './face2d.js';

/* ---------- materials (cached and shared) ---------- */
const matCache = new Map();
function mat(hex, { rough = .85, sheen = .35, metal = 0, clear = 0 } = {}) {
  const k = [hex, rough, sheen, metal, clear].join();
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex), roughness: rough, metalness: metal, clearcoat: clear,
    sheen, sheenRoughness: .8, sheenColor: new THREE.Color(shadeHex(hex, .18)),
  }));
  return matCache.get(k);
}
const GOLD = () => mat('#E3AE3A', { rough: .35, sheen: 0, metal: .75 });
const FUR = () => mat('#F7F4EE', { rough: .95, sheen: 1 });
function M(geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s);
  o.castShadow = true; o.receiveShadow = true; return o;
}

/* ---------- shared geometry ---------- */
// The head is a sphere pushed out to a rounded "bun": a superellipsoid with a flatter, slightly narrower bottom.
const HA = .95, HB = .8, HC = .84, HN = 2.3, HY = 2.36;
function superPoint(v) {
  v.normalize();
  const r = Math.pow(Math.abs(v.x / HA) ** HN + Math.abs(v.y / HB) ** HN + Math.abs(v.z / HC) ** HN, -1 / HN);
  v.multiplyScalar(r);
  if (v.y < 0) { const k = -v.y / HB; v.x *= 1 - .07 * k * k; v.z *= 1 - .05 * k * k; v.y *= 1 - .1 * k * k * k; }
  else { v.x *= 1 + .02 * v.y / HB; }
  return v;
}
function superize(geo) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.lengthSq() < 1e-9) continue; superPoint(v); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
// The face is painted on a patch of the same shape, a hair in front of the head.
const FACE_PHI = 1.9, FACE_TH0 = .8, FACE_TH = 1.5;
const FACE3D = { H: 683, scale: 1.45, spread: 1.75 };
const headGeo = superize(new THREE.SphereGeometry(1, 96, 72));
const faceGeo = (() => {
  const g = superize(new THREE.SphereGeometry(1, 96, 72, Math.PI / 2 - FACE_PHI / 2, FACE_PHI, FACE_TH0, FACE_TH));
  g.scale(1.004, 1.004, 1.004); return g;
})();
// Point on the head (head-local) for face-canvas coordinates u,v in 0..1, plus its outward direction.
function headPt(u, v, out = 0) {
  const phi = Math.PI / 2 - FACE_PHI / 2 + u * FACE_PHI, th = FACE_TH0 + v * FACE_TH;
  const p = superPoint(new THREE.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)));
  const n = p.clone().normalize(); return { p: p.addScaledVector(n, out), n };
}
const EYE_UV = [[.259, .463], [.741, .463]];
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const torsoGeo = lathe([[.001, .84], [.5, .84], [.57, .9], [.585, 1.06], [.575, 1.3], [.53, 1.47], [.41, 1.57], [.2, 1.615], [.001, 1.615]]);
const robeGeo = lathe([[.001, .14], [.8, .14], [.82, .2], [.74, .5], [.66, .9], [.6, 1.2], [.57, 1.4], [.46, 1.55], [.22, 1.62], [.001, 1.62]]);
const SHARED = new Set([headGeo, faceGeo, torsoGeo, robeGeo]);
function starShape(r = .1) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * .45 : r, a = Math.PI / 2 + k * Math.PI / 5; k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 });
}
// A cone that bends over at the tip (wizard and Santa hats).
function bentCone(r, h, bend) {
  const g = new THREE.ConeGeometry(r, h, 48, 16, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setX(i, p.getX(i) + bend * t * t * t); }
  g.computeVertexNormals(); return g;
}
function rod(a, b, r, m) {
  const d = new THREE.Vector3().subVectors(b, a), o = M(new THREE.CylinderGeometry(r, r, d.length(), 12), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
}

/* ---------- the character ---------- */
function build(cfg, faceTex) {
  const root = new THREE.Group();
  const skin = mat(cfg.head);
  const robe = cfg.outfit === 'wizard', santa = cfg.outfit === 'santa';
  const topC = santa ? '#C8312E' : robe ? '#4B3A8C' : cfg.topColor;
  const body = new THREE.Group(); root.add(body);
  // legs hang from hip pivots
  const botM = mat(santa ? '#C8312E' : cfg.bottomColor), HIPY = .9;
  const legs = [-1, 1].map(s => {
    const lg = new THREE.Group(); lg.position.set(s * .25, HIPY, 0); body.add(lg); const y = v => v - HIPY;
    if (santa) { lg.add(M(new RoundedBoxGeometry(.46, .5, .62, 4, .15), mat('#26262A', { rough: .4, sheen: .1, clear: .4 }), [s * .02, y(.26), .06])); lg.add(M(new THREE.TorusGeometry(.22, .06, 10, 28), FUR(), [s * .02, y(.5), .02], [Math.PI / 2, 0, 0])); }
    else {
      lg.add(M(new RoundedBoxGeometry(.46, .3, .68, 4, .14), mat('#F4F1EA', { rough: .7, sheen: .4 }), [s * .02, y(.17), .08]));
      lg.add(M(new RoundedBoxGeometry(.465, .1, .69, 3, .045), mat('#ECE6DA', { rough: .75, sheen: .3 }), [s * .02, y(.05), .085]));
      lg.add(M(new THREE.CapsuleGeometry(.018, .16, 4, 8), mat('#E3DCCE'), [s * .02, y(.3), .24], [0, 0, Math.PI / 2]));
    }
    if (!robe) lg.add(M(new THREE.CylinderGeometry(.2, .22, .7, 28), botM, [0, y(.6), 0]));
    return lg;
  });
  if (!robe) body.add(M(new THREE.CylinderGeometry(.5, .47, .32, 40), botM, [0, .93, 0], [0, 0, 0], [1, 1, .8]));
  // torso and outfit details
  if (robe) {
    body.add(M(robeGeo, mat(topC), [0, 0, 0], [0, 0, 0], [1, 1, .86]));
    body.add(M(new THREE.TorusGeometry(.62, .035, 10, 48), GOLD(), [0, 1.08, 0], [Math.PI / 2, 0, 0], [1, .86, 1]));
    const star = starShape(.1);
    [[.6, .55, 1.15], [-.5, .75, 1.3], [.25, .35, .6], [-.9, .95, .55], [1.1, 1.25, .8]].forEach(([a, y, sc]) => {
      const r = y < .5 ? .76 : y < .9 ? .68 : .61; const st = M(star, GOLD(), [Math.sin(a) * r, y, Math.cos(a) * r * .86 + .01]);
      st.rotation.y = a; st.scale.setScalar(sc); body.add(st);
    });
  } else body.add(M(torsoGeo, mat(topC), [0, 0, 0], [0, 0, 0], [1, 1, .8]));
  if (cfg.outfit === 'hoodie') {
    body.add(M(new THREE.TorusGeometry(.33, .11, 16, 40), mat(shadeHex(topC, -.06)), [0, 1.6, -.06], [Math.PI / 2 - .25, 0, 0], [1.15, 1, 1]));
    [-1, 1].forEach(s => body.add(M(new THREE.CapsuleGeometry(.016, .2, 4, 8), mat('#F4F1EA'), [s * .09, 1.38, .46], [.12, 0, 0])));
    body.add(M(new RoundedBoxGeometry(.56, .24, .06, 3, .03), mat(shadeHex(topC, -.05)), [0, 1.02, .45]));
  }
  if (cfg.outfit === 'blazer') {
    const shirt = new THREE.Shape(); shirt.moveTo(-.17, .14); shirt.lineTo(.17, .14); shirt.lineTo(0, -.3); shirt.closePath();
    body.add(M(new THREE.ShapeGeometry(shirt), mat('#F6F3EC', { rough: .8, sheen: .2 }), [0, 1.43, .462], [-.24, 0, 0]));
    body.add(M(new RoundedBoxGeometry(.07, .3, .03, 2, .012), mat('#B0503A'), [0, 1.33, .48], [-.2, 0, 0]));
    [-1, 1].forEach(s => body.add(M(new RoundedBoxGeometry(.05, .4, .03, 2, .012), mat(shadeHex(topC, -.08)), [s * .1, 1.36, .468], [-.22, 0, s * .4])));
    [1.08, .96].forEach(y => body.add(M(new THREE.SphereGeometry(.025, 10, 8), mat('#26262A'), [0, y, .47])));
  }
  if (santa) {
    body.add(M(new THREE.TorusGeometry(.56, .07, 12, 48), FUR(), [0, .87, 0], [Math.PI / 2, 0, 0], [1, .8, 1]));
    body.add(M(new THREE.CylinderGeometry(.59, .59, .13, 48), mat('#26262A', { rough: .4, sheen: .1, clear: .4 }), [0, 1.03, 0], [0, 0, 0], [1, 1, .8]));
    body.add(M(new RoundedBoxGeometry(.2, .16, .04, 2, .02), GOLD(), [0, 1.03, .48]));
    [1.22, 1.38].forEach(y => body.add(M(new THREE.SphereGeometry(.035, 12, 10), FUR(), [0, y, .465])));
    body.add(M(new THREE.TorusGeometry(.215, .06, 12, 40), FUR(), [0, 1.6, 0], [Math.PI / 2, 0, 0], [1, .9, 1]));
  }
  body.add(M(new THREE.CylinderGeometry(.19, .21, .16, 32), skin, [0, 1.62, 0]));
  if (!santa) body.add(M(new THREE.TorusGeometry(.215, .035, 12, 40), mat(shadeHex(topC, -.04)), [0, 1.6, 0], [Math.PI / 2, 0, 0], [1, .9, 1]));
  // head, face and headwear
  const headG = new THREE.Group(); headG.position.y = HY; root.add(headG);
  headG.add(M(headGeo, skin));
  const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  face.receiveShadow = true; headG.add(face);
  const covers = !['none', 'phones'].includes(cfg.hat);
  if (!covers) addHair(headG, cfg.hair, cfg.hairColor);
  addBeard(headG, cfg.beard, cfg.hairColor);
  addGlasses(headG, cfg.glasses);
  addHat(headG, cfg.hat, cfg.hatColor);
  // arms pivot at the shoulder; mitten hands
  const longSleeve = cfg.outfit !== 'tee';
  const sleeveM = mat(topC);
  const arms = [-1, 1].map(s => {
    const pv = new THREE.Group(); pv.position.set(s * .56, 1.45, 0); body.add(pv);
    if (robe) {
      pv.add(M(new THREE.CylinderGeometry(.17, .29, .56, 28, 1, true), sleeveM, [0, -.32, 0]));
      pv.add(M(new THREE.SphereGeometry(.19, 24, 16), sleeveM, [0, -.06, 0]));
      pv.add(M(new THREE.TorusGeometry(.285, .03, 10, 32), GOLD(), [0, -.6, 0], [Math.PI / 2, 0, 0]));
      pv.add(M(new THREE.CapsuleGeometry(.12, .2, 8, 16), skin, [0, -.46, 0]));
    } else {
      pv.add(M(new THREE.CapsuleGeometry(.19, .1, 8, 20), sleeveM, [0, -.17, 0]));
      pv.add(M(new THREE.CapsuleGeometry(.14, .3, 8, 20), longSleeve ? sleeveM : skin, [0, -.36, 0]));
      if (longSleeve) pv.add(M(new THREE.TorusGeometry(.14, santa ? .06 : .03, 10, 24), santa ? FUR() : mat(shadeHex(topC, -.06)), [0, -.53, 0], [Math.PI / 2, 0, 0]));
    }
    const hand = new THREE.Group(); hand.position.set(0, -.66, 0); pv.add(hand);
    hand.add(M(new THREE.SphereGeometry(.2, 32, 24), skin, [0, 0, 0], [0, 0, 0], [1, 1.08, .92]));
    hand.add(M(new THREE.SphereGeometry(.085, 20, 16), skin, [-s * .14, .04, .1], [0, 0, s * .4], [1, 1.45, 1]));
    pv.rotation.z = s * .2; return pv;
  });
  return { root, body, headG, arms, legs };
}
function addHair(g, id, c) {
  const m = mat(c, { rough: .85, sheen: .9 });
  if (id === 'tuft') [[-.08, .95, .05, -.35], [.03, 1, 0, 0], [.12, .94, .04, .4]].forEach(([x, y, z, rz]) => g.add(M(new THREE.CapsuleGeometry(.06, .18, 6, 12), m, [x, y - .2, z], [0, 0, rz])));
  if (id === 'swoop') {
    g.add(M(new THREE.SphereGeometry(.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, .22, -.02], [0, 0, -.06], [1, .66, .9]));
    g.add(M(new THREE.SphereGeometry(.36, 32, 20), m, [.32, .6, .44], [0, 0, .5], [1.4, .5, .7]));
  }
  if (id === 'puff') [[0, .8, 0, .42], [-.45, .64, .1, .34], [.45, .64, .1, .34], [-.25, .74, .36, .3], [.25, .74, .36, .3], [0, .68, -.4, .4], [-.52, .42, -.2, .3], [.52, .42, -.2, .3]]
    .forEach(([x, y, z, r]) => g.add(M(new THREE.SphereGeometry(r, 28, 20), m, [x, y, z])));
}
function addBeard(g, id, c) {
  if (id === 'none') return;
  const santa = id === 'santa', m = santa ? FUR() : mat(c, { rough: .9, sheen: .9 });
  const blob = (u, v, r, s = [1, 1, 1]) => { const { p, n } = headPt(u, v, r * .45); g.add(M(new THREE.SphereGeometry(r, 24, 18), m, [p.x, p.y, p.z], [0, 0, 0], s)); return n; };
  if (santa) {
    [[.3, .8, .15], [.4, .79, .15], [.5, .79, .15], [.6, .79, .15], [.7, .8, .15], [.22, .7, .14], [.78, .7, .14],
      [.27, .92, .2], [.39, .93, .21], [.5, .94, .22], [.61, .93, .21], [.73, .92, .2], [.34, 1.05, .22], [.5, 1.07, .24], [.66, 1.05, .22], [.43, 1.17, .2], [.57, 1.17, .2], [.5, 1.26, .17]]
      .forEach(([u, v, r]) => blob(u, v, r));
  }
  // moustache: two soft lobes just under the nose line
  [[-1, .445], [1, .555]].forEach(([s, u]) => {
    const { p } = headPt(u, .652, .06); const o = M(new THREE.SphereGeometry(santa ? .13 : .1, 24, 18), m, [p.x, p.y, p.z], [0, 0, s * -.35], [1.55, .7, .75]); g.add(o);
  });
}
function addGlasses(g, id) {
  if (id === 'none') return;
  const frame = mat('#1F2A24', { rough: .4, sheen: .1, clear: .5 });
  const rims = EYE_UV.map(([u, v]) => {
    const { p, n } = headPt(u, v, .07);
    const rim = M(new THREE.TorusGeometry(.19, .028, 12, 36), frame); rim.position.copy(p); rim.lookAt(p.clone().add(n)); g.add(rim);
    if (id === 'shades') { const lens = M(new THREE.CircleGeometry(.19, 32), mat('#17171C', { rough: .15, sheen: 0, clear: 1 })); lens.position.copy(p); lens.lookAt(p.clone().add(n)); g.add(lens); }
    return p;
  });
  g.add(rod(rims[0].clone().add(new THREE.Vector3(.18, .02, 0)), rims[1].clone().add(new THREE.Vector3(-.18, .02, 0)), .022, frame));
  [[rims[0], -1, .02], [rims[1], 1, .98]].forEach(([p, s, u]) => { const side = headPt(u, .44, .02).p; g.add(rod(p.clone().add(new THREE.Vector3(s * .18, 0, 0)), side, .02, frame)); });
}
function addHat(g, id, c) {
  const m = mat(c), d = mat(shadeHex(c, -.08));
  const dome = (sy, y = .2) => M(new THREE.SphereGeometry(.97, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, y, 0], [0, 0, 0], [1, sy, .9]);
  if (id === 'beanie') { g.add(dome(.68)); g.add(M(new THREE.TorusGeometry(.95, .11, 16, 64), d, [0, .22, 0], [Math.PI / 2, 0, 0], [1, .9, 1])); g.add(M(new THREE.SphereGeometry(.16, 24, 18), mat('#F4F1EA', { sheen: 1 }), [0, .9, 0])); }
  if (id === 'cap') { g.add(dome(.62, .22)); g.add(M(new THREE.CylinderGeometry(.6, .6, .05, 40, 1, false, -Math.PI / 2, Math.PI), d, [0, .26, .64], [.14, 0, 0], [1, 1, .9])); g.add(M(new THREE.SphereGeometry(.06, 16, 12), d, [0, .82, 0])); }
  if (id === 'beret') { g.add(M(new THREE.SphereGeometry(.92, 48, 24), m, [-.08, .62, 0], [0, 0, .2], [1.05, .26, 1])); g.add(M(new THREE.CapsuleGeometry(.03, .08, 4, 8), d, [-.2, .9, 0], [0, 0, .3])); }
  if (id === 'bucket') {
    g.add(M(new THREE.CylinderGeometry(.66, .86, .5, 48), m, [0, .66, 0], [0, 0, 0], [1, 1, .92]));
    g.add(M(new THREE.SphereGeometry(.66, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, .9, 0], [0, 0, 0], [1, .25, .92]));
    g.add(M(new THREE.CylinderGeometry(1.2, 1.25, .05, 56), d, [0, .42, 0], [.05, 0, 0], [1, 1, .95]));
    g.add(M(new THREE.TorusGeometry(.83, .035, 8, 48), mat('#36383D'), [0, .5, 0], [Math.PI / 2, 0, 0], [1, .92, 1]));
  }
  if (id === 'phones') {
    g.add(M(new THREE.TorusGeometry(1, .07, 14, 48, Math.PI), mat('#36383D', { rough: .5, sheen: .2 }), [0, .02, 0]));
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
    const blk = mat('#24252A', { rough: .55, sheen: .5 }), hg = new THREE.Group(); hg.position.set(.04, .6, 0); hg.rotation.z = -.08; g.add(hg);
    hg.add(M(new THREE.CylinderGeometry(.84, .84, .05, 56), blk, [0, 0, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.CylinderGeometry(.5, .47, .8, 48), blk, [0, .42, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.CylinderGeometry(.485, .48, .14, 48), m, [0, .1, 0], [0, 0, 0], [1, 1, .9]));
  }
  if (id === 'santa') {
    const red = mat('#C8312E'), hg = new THREE.Group(); hg.position.y = .52; g.add(hg);
    hg.add(M(bentCone(.82, 1.25, .75), red, [0, .58, 0], [0, 0, 0], [1, 1, .9]));
    hg.add(M(new THREE.TorusGeometry(.86, .13, 16, 56), FUR(), [0, 0, 0], [Math.PI / 2, 0, 0], [1, .9, 1]));
    hg.add(M(new THREE.SphereGeometry(.17, 24, 18), FUR(), [.75, 1.2, 0]));
  }
  if (id === 'wizard') {
    const pm = mat('#4B3A8C'), hg = new THREE.Group(); hg.position.y = .48; g.add(hg);
    hg.add(M(new THREE.CylinderGeometry(1.25, 1.28, .05, 64), pm, [0, 0, 0], [.04, 0, 0], [1, 1, .95]));
    hg.add(M(bentCone(.66, 1.6, -.55), pm, [0, .8, 0], [0, 0, 0], [1, 1, .92]));
    hg.add(M(new THREE.TorusGeometry(.64, .04, 10, 48), GOLD(), [0, .1, 0], [Math.PI / 2, 0, 0], [1, .92, 1]));
    const star = starShape(.1);
    [[.1, .5, .46, 1.2], [-.22, .85, .33, .9], [.12, 1.15, .22, .7]].forEach(([x, y, z, sc]) => { const st = M(star, GOLD(), [x, y, z]); st.scale.setScalar(sc); hg.add(st); });
  }
  if (id === 'crown') {
    const gm = GOLD(), hg = new THREE.Group(); hg.position.y = .62; g.add(hg);
    hg.add(M(new THREE.CylinderGeometry(.52, .55, .26, 48, 1, true), gm, [0, 0, 0], [0, 0, 0], [1, 1, .92]));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; hg.add(M(new THREE.ConeGeometry(.1, .24, 16), gm, [Math.sin(a) * .52, .24, Math.cos(a) * .48])); hg.add(M(new THREE.SphereGeometry(.045, 12, 10), gm, [Math.sin(a) * .52, .37, Math.cos(a) * .48])); }
    [['#E2335A', 0], ['#4A9BE6', 1.05], ['#3E9A78', -1.05]].forEach(([col, a]) => hg.add(M(new THREE.SphereGeometry(.06, 16, 12), mat(col, { rough: .2, sheen: 0, clear: 1 }), [Math.sin(a) * .54, 0, Math.cos(a) * .5])));
  }
}
function dispose(o) { o.traverse(n => { if (n.geometry && !SHARED.has(n.geometry)) n.geometry.dispose(); }); }

/* ---------- poses ---------- */
const POSES = {
  rest: { l: [0, -.2], r: [0, .2] },
  cheer: { l: [-.8, -2.05], r: [-.8, 2.05], head: [.06, 0] },
  wave: { l: [-.75, -2.1], r: [0, .2], head: [0, -.06] },
};
function pose(ch, name) {
  const p = POSES[name] || POSES.rest; const [L, R] = ch.arms;
  L.rotation.x = p.l[0]; L.rotation.z = p.l[1]; R.rotation.x = p.r[0]; R.rotation.z = p.r[1];
  ch.headG.rotation.x = (p.head || [0, 0])[0]; ch.headG.rotation.z = (p.head || [0, 0])[1];
}

/* ---------- scene, lights, renderer ---------- */
function makeScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#e6dccb', 1.25));
  const key = new THREE.DirectionalLight('#fff6ec', 1.9); key.position.set(-2, 7, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 6, bottom: -1, near: 1, far: 20 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4; scene.add(key);
  const fill = new THREE.DirectionalLight('#eef3ff', .7); fill.position.set(4, 3, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', 1.2); rim.position.set(0, 4, -5); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const bc = document.createElement('canvas'); bc.width = bc.height = 128; const bg = bc.getContext('2d');
  const gr = bg.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(40,30,20,.45)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = .004; scene.add(blob);
  return scene;
}
function makeRenderer(canvas, preserve = false) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; return r;
}
function faceTexture(cfg, blink = false, canvas) {
  const c = canvas || document.createElement('canvas'); c.width = 1024; c.height = FACE3D.H;
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawFace(g, 1024, cfg, { blink, ...FACE3D }); return c;
}
const _box = new THREE.Box3(), _size = new THREE.Vector3(), _ctr = new THREE.Vector3();
// Point the camera so `obj` fills the frame, from slightly above and to the side.
function frame(cam, obj, margin = 1.12, extra) {
  _box.setFromObject(obj); if (extra) _box.expandByPoint(extra); _box.getSize(_size); _box.getCenter(_ctr);
  const fit = Math.max(_size.y, _size.x / cam.aspect) * margin / 2 / Math.tan(cam.fov * Math.PI / 360);
  cam.position.set(_ctr.x + fit * .02, _ctr.y + fit * .06, _ctr.z + fit); cam.lookAt(_ctr);
}

/* ---------- snapshots: cached still images ---------- */
let snapR, snapScene, snapCanvas;
const snapCam = new THREE.PerspectiveCamera(24, 1, .1, 60);
const snapCache = new Map();
// view: 'bust' (head and shoulders), 'head', 'body' (outfit) or 'full'.
export function snapshot(cfg, { view = 'bust', size = 96, pose: p = 'rest' } = {}) {
  const key = view + size + p + JSON.stringify(cfg);
  if (snapCache.has(key)) return snapCache.get(key);
  if (!snapR) { snapCanvas = document.createElement('canvas'); snapR = makeRenderer(snapCanvas, true); snapScene = makeScene(); }
  const dpr = Math.min(2, window.devicePixelRatio || 1); snapR.setPixelRatio(dpr); snapR.setSize(size, size, false);
  const ft = new THREE.CanvasTexture(faceTexture(cfg)); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
  const ch = build(cfg, ft); pose(ch, p); ch.root.rotation.y = view === 'body' ? -.3 : -.2; snapScene.add(ch.root); ch.root.updateMatrixWorld(true);
  if (view === 'head') frame(snapCam, ch.headG, 1.08);
  else if (view === 'bust') frame(snapCam, ch.headG, 1.05, new THREE.Vector3(0, 1.25, 0));
  else if (view === 'body') frame(snapCam, ch.body, 1.06);
  else frame(snapCam, ch.root, 1.04);
  snapR.render(snapScene, snapCam);
  const url = snapCanvas.toDataURL('image/png');
  snapScene.remove(ch.root); dispose(ch.root); ft.dispose();
  if (snapCache.size > 300) snapCache.delete(snapCache.keys().next().value);
  snapCache.set(key, url); return url;
}

/* ---------- live stage for the avatar editor ---------- */
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let st = null; // { canvas, renderer, scene, cam, ch, faceCanvas, faceTex, cfgKey, cfg, rotY, vel, ... }
function initStage() {
  const canvas = document.createElement('canvas'); canvas.className = 'av3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = makeRenderer(canvas); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const faceCanvas = document.createElement('canvas'); const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 8;
  st = { canvas, renderer, scene: makeScene(), cam: new THREE.PerspectiveCamera(24, 1, .1, 60), faceCanvas, faceTex, ch: null, cfgKey: '', rotY: -.28, vel: 0, idle: 0, drag: false, hopT: -1, blink: false, nextBlink: 0, raf: 0 };
  let lastX = 0;
  canvas.addEventListener('pointerdown', e => { st.drag = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!st.drag) return; const dx = e.clientX - lastX; lastX = e.clientX; st.rotY += dx * .012; st.vel = dx * .012; st.idle = 0; });
  const up = () => { st.drag = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
}
function paintFace() { faceTexture(st.cfg, st.blink, st.faceCanvas); st.faceTex.needsUpdate = true; }
// Put the live avatar into `el` (re-attaches the same canvas after the app re-renders).
export function mountStage(el, cfg, { hop = false } = {}) {
  if (!st) initStage();
  el.appendChild(st.canvas);
  const w = el.clientWidth || 300, h = el.clientHeight || 300;
  st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix();
  const key = JSON.stringify(cfg);
  if (key !== st.cfgKey || !st.ch) {
    st.cfg = cfg; st.cfgKey = key;
    if (st.ch) { st.scene.remove(st.ch.root); dispose(st.ch.root); }
    st.ch = build(cfg, st.faceTex); st.scene.add(st.ch.root); paintFace();
    const prev = st.ch.root.rotation.y; st.ch.root.rotation.y = 0; st.ch.root.updateMatrixWorld(true);
    frame(st.cam, st.ch.root, 1.3); st.ch.root.rotation.y = prev;
  }
  if (hop) st.hopT = performance.now();
  if (!st.raf) st.raf = requestAnimationFrame(loop);
}
export function unmountStage() { if (st && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }
const clock = new THREE.Clock();
function loop() {
  if (!st.canvas.isConnected) { st.raf = 0; return; }
  const t = clock.getElapsedTime(), now = performance.now(), ch = st.ch;
  if (!st.drag) { st.rotY += st.vel; st.vel *= .9; st.idle += 1 / 60; if (st.idle > 2.2 && !reduce) st.rotY += (-.28 - st.rotY) * .03; }
  ch.root.rotation.y = st.rotY;
  const br = reduce ? 0 : Math.sin(t * 2.1);
  ch.body.scale.y = 1 + .012 * br; ch.headG.position.y = HY + .012 * Math.sin(t * 2.1 - .35) + (ch.body.scale.y - 1) * 1.6;
  let hy = 0, sx = 1, sy = 1;
  if (st.hopT > 0 && !reduce) {
    const k = (now - st.hopT) / 480;
    if (k >= 1) st.hopT = -1; else { if (k < .7) hy = Math.sin(Math.PI * k / .7) * .3; if (k > .62) { const q = (k - .62) / .38; sx = 1 + .08 * Math.sin(Math.PI * q); sy = 1 - .08 * Math.sin(Math.PI * q); } }
  }
  ch.root.position.y = hy; ch.root.scale.set(sx, sy, sx);
  if (now > st.nextBlink) {
    st.blink = true; paintFace(); setTimeout(() => { st.blink = false; paintFace(); }, 120);
    st.nextBlink = now + 3000 + Math.random() * 3000;
  }
  st.renderer.render(st.scene, st.cam);
  st.raf = requestAnimationFrame(loop);
}
