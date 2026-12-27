// 3D 世界：載入、鏡頭、走路、人物動作、熱點提示。介面只透過 createWorld 回傳的物件操作。
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Nav } from './nav.js';

const BASE = new URL('../assets/', import.meta.url).href;
const PI = Math.PI, V3 = T.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const dampA = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const EYE = 1.35, E0 = .155, INK = '#3a3a3c';

// 熱點。at：提示與視線的目標（glTF 座標；人物會用 manifest 的位置加上高度 h）；stand：站的位置（自動吸附到可走格）
const SPOTS = {
  xiuzhi: { label: '秀枝', h: 1.62, stand: [8.3, -3.3], r: 2.3, who: 1 },
  snacks: { label: '茶點', at: [9.85, 1.25, -.25], stand: [9.1, .3], r: 1.5, dist: 1.25 },
  cook: { label: '巷口小吃', h: 1.7, stand: [5.2, 5.5], r: 2.2, who: 1, view: [3.6, 1.25, 5.6, 6.7, 1.2, 5.4] },
  kid: { label: '小孩', h: 1.2, stand: [-.4, 3], r: 2, who: 1 },
  granny: { label: '阿嬤', h: 1.32, stand: [1, 11.4], r: 2.1, who: 1 },
  cat: { label: '貓', h: .55, stand: [4, 11.3], r: 1.7, who: 1, dist: 1.5 },
  dog: { label: '狗', h: .5, stand: [2.7, 2.2], r: 1.7, who: 1, dist: 1.6 },
  temple: { label: '保坪宮', at: [-8.4, 2.2, -4.6], stand: [-7.2, -1.6], r: 3.4, view: [-4.6, 1.7, 5.2, -8.2, 4.4, -7] },
  cart: { label: '冷泡茶', at: [6.25, 1.5, -5.3], stand: [5.1, -5.2], r: 2, view: [3.6, 1.75, -5.9, 6.3, 1.3, -5.2] },
  go: { label: '我想去', at: [1.9, 1.5, 25.6], stand: [1.9, 24.7], r: 2.4, view: [1.9, 1.9, 20.5, 1.9, 1.9, 27] },
};
const OBJ = { teaset: ['anchor_teaset', .95], snacks: ['anchor_snacks', 1.05], noodle: ['anchor_noodle', .95] };
const ICON = {
  talk: '<path d="M4 6.500C4 5 5 4 6.500 4h11C19 4 20 5 20 6.500v7c0 1.500-1 2.500-2.500 2.500H11l-4.500 4V16C5 16 4 15 4 13.500z"/>',
  food: '<path d="M4 11h16c0 4.500-3 8-8 8s-8-3.500-8-8zM9 7c-1-1.200 1-1.800 0-3M14 7c-1-1.200 1-1.800 0-3"/>',
  temple: '<path d="M3 9c4 0 6-1.500 9-5 3 3.500 5 5 9 5M6 9v10M18 9v10M4 19h16M10 19v-6h4v6"/>',
  tea: '<path d="M7 8h10l-1.200 12H8.200zM7.500 12h9M13 8l2-5"/>',
  paw: '<path d="M8 16c0-2 2-4 4-4s4 2 4 4-2 3-4 2.500C10 19 8 18 8 16zM6 11v.1M10 7v.1M14 7v.1M18 11v.1"/>',
  bus: '<path d="M5 5h14v12H5zM5 11h14M8 17v2.500M16 17v2.500M8 14v.1M16 14v.1"/>',
};
const ICONS = { snacks: 'food', cook: 'food', temple: 'temple', cart: 'tea', cat: 'paw', dog: 'paw', go: 'bus' };
const CSS = `.wl{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}
.wh{position:absolute;left:0;top:0;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:0;background:none;pointer-events:auto;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;font:500 15px/1 "LXGW WenKai TC","Kaiti TC","BiauKai",serif;color:${INK}}
.wh.on{opacity:1;visibility:visible}.wh i{position:absolute;left:50%;top:50%;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:#fffdf6;border:1.6px solid ${INK};display:grid;place-items:center;transition:transform .22s cubic-bezier(.2,.8,.3,1),background-color .2s}
.wh svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:opacity .15s}
.wh b{position:absolute;left:50%;top:47px;transform:translate(-50%,0);white-space:nowrap;font-weight:500;padding:4px 8px;background:#fffdf6;border:1.2px solid ${INK};border-radius:6px;opacity:0;transition:opacity .2s}
.wh[data-s="0"] i{transform:scale(.36)}.wh[data-s="0"] svg{opacity:0}
.wh[data-s="2"] i{transform:scale(1.16);background:#b5473a;color:#fffdf6}.wh[data-s="2"] b,.wh:hover b,.wh:focus-visible b{opacity:1}
.wh:focus-visible{outline:3px solid #b5473a;outline-offset:2px;border-radius:50%}
@media(prefers-reduced-motion:reduce){.wh,.wh i,.wh b{transition:none}}`;

/** 換成便宜的材質：天空、山、雲、墨線不受光；其餘 Lambert */
function convert(root, cast, cache = new Map()) {
  root.traverse(o => {
    if (!o.isMesh) return; const s = o.material, sky = /^(sky|hill|cloud)_/.test(o.name) || /^(sky|hill|cloud)_/.test(o.parent?.name || ''), ink = s.name === 'ink';
    let m = cache.get(s);
    if (!m) {
      const map = s.map || s.emissiveMap, t = { side: s.side, alphaTest: s.alphaTest, transparent: s.transparent, vertexColors: s.vertexColors, name: s.name };
      if (sky || ink) { m = new T.MeshBasicMaterial({ ...t, map: s.emissiveMap || s.map, color: s.emissiveMap ? '#fff' : s.emissive.clone() }); if (ink) m.side = T.FrontSide; }
      else m = new T.MeshLambertMaterial({ ...t, map, color: s.color, emissive: s.emissive, emissiveMap: s.emissiveMap, emissiveIntensity: s.emissiveIntensity });
      if (s.transparent) { m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
      if (map) map.anisotropy = 4; cache.set(s, m); s.dispose();
    }
    o.material = m; o.castShadow = cast && !sky && !ink && !s.transparent; o.receiveShadow = !sky && !ink; o.userData.sky = sky; o.userData.ink = ink;
  });
  return root;
}
function lights(scene) {
  scene.add(new T.HemisphereLight('#f6f4ee', '#e4ddd0', 2.3)); const d = new T.DirectionalLight(new T.Color().setRGB(1, .94, .84), .95); d.position.set(-.4727, .6626, .5808); scene.add(d, d.target); return d;
}

export async function createWorld({ canvas, onProgress = () => {}, onNear = () => {}, onTap = () => {}, onLost = () => {}, reduceMotion = false }) {
  /* ---------- 建立畫布 ---------- */
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });  // 失敗會丟例外，介面改用手繪版
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; R.setClearColor('#cfe3e6', 1);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .12, 420), sun = lights(scene), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let street, people, mani;
  try {
    mani = await (await fetch(BASE + 'manifest.json').then(r => { if (!r.ok) throw Error('manifest ' + r.status); return r; })).json();
    const F = mani.files, sum = F.street + F.people, got = { street: 0, people: 0 };
    const get = n => loader.loadAsync(BASE + n + '.glb', e => { got[n] = Math.min(F[n], e.loaded); onProgress(.88 * (got.street + got.people) / sum); });
    [street, people] = (await Promise.all([get('street'), get('people')])).map(g => g.scene);
  } catch (e) { R.dispose(); throw e; }
  convert(street, true); convert(people, false); scene.add(street); street.updateMatrixWorld(true); onProgress(.9);

  /* ---------- 找路格子 ---------- */
  const nav = new Nav(), S = mani.spots;
  street.traverse(o => { if (!o.isMesh) return; o.matrixAutoUpdate = false; if (!o.userData.sky && !o.userData.ink && !o.material.transparent) nav.addMesh(o); if (/^sky_/.test(o.name)) { o.renderOrder = -2; o.frustumCulled = false; } });
  const DISC = { xiuzhi: .3, cook: .3, kid: .32, granny: .4, cat: .32, dog: .45 };
  for (const k in DISC) nav.addDisc(S[k][0], S[k][2], DISC[k]);
  nav.build(S.player[0], S.player[2]); nav.thicken();

  /* ---------- 人物 ---------- */
  const who = {}, NAMES = ['player', ...Object.keys(DISC)];
  const blobs = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), NAMES.length); blobs.frustumCulled = false; blobs.renderOrder = 2; scene.add(blobs);
  const M4 = new T.Matrix4(); const blob = (i, x, y, z, s) => { blobs.setMatrixAt(i, M4.makeScale(s, 1, s).setPosition(x, y + .02, z)); blobs.instanceMatrix.needsUpdate = true; };
  NAMES.forEach((n, i) => {
    const g = people.getObjectByName(n); if (!g) throw Error('缺角色 ' + n); const p = S[n], J = {}; for (const j of ['head', 'body', 'arm_L', 'arm_R', 'leg_L', 'leg_R', 'tail']) J[j] = g.getObjectByName(n + '_' + j) || new T.Object3D();
    scene.add(g); g.position.set(p[0], p[1], p[2]); g.rotation.y = p[3]; who[n] = { g, J, i, ry: p[3], look: 0, nod: 0, talk: 0, talking: false, by: J.body.position.y, ph: i * 1.7, animal: n === 'cat' || n === 'dog' };
    blob(i, p[0], p[1], p[2], { cat: .6, dog: .95, kid: .6 }[n] || .8);
  });
  for (const id in SPOTS) { const s = SPOTS[id]; if (s.who) s.at = [S[id][0], S[id][1] + s.h, S[id][2]]; const k = nav.snap(...s.stand); s.go = [nav.x(k), nav.z(k)]; }

  /* ---------- 靜態陰影：只算一次 ---------- */
  { const c = new V3(-2, 4, -1), d = sun.position.clone().normalize(); sun.position.copy(c).addScaledVector(d, 60); sun.target.position.copy(c); sun.target.updateMatrixWorld(); const s = sun.shadow.camera; sun.updateMatrixWorld(); s.position.copy(sun.position); s.lookAt(c); s.updateMatrixWorld(); const inv = s.matrixWorld.clone().invert(), b = new T.Box3(), v = new V3(); for (const x of [-18, 14]) for (const y of [0, 13]) for (const z of [-30, 28]) b.expandByPoint(v.set(x, y, z).applyMatrix4(inv)); s.left = b.min.x; s.right = b.max.x; s.bottom = b.min.y; s.top = b.max.y; s.near = Math.max(.5, -b.max.z - 6); s.far = -b.min.z + 1; s.updateProjectionMatrix(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = 1.6; R.shadowMap.needsUpdate = true; }

  /* ---------- 目的地記號 ---------- */
  const mark = new T.Mesh(new T.RingGeometry(.17, .225, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#fffdf6', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); mark.visible = false; mark.renderOrder = 3; scene.add(mark);

  /* ---------- 狀態 ---------- */
  const P = who.player, pos = P.g.position, me = { h: P.ry, v: 0, ph: 0, y: pos.y };
  const cur = { x: pos.x, y: pos.y, z: pos.z };                                // 鏡頭跟隨點
  const rig = { yaw: P.ry + PI, el: E0, dist: 5.6, zoom: 1, vy: 0, ve: 0, rate: 0, aim: null, hold: 0 };
  const fx = { on: null, t: 1, d: 1, p: new V3(), l: new V3(), done: null };  // 鏡頭推近的過場
  let W = 1, H = 1, pr = Math.min(1.75, window.devicePixelRatio || 1), inset = 0, insetT = 0, still = reduceMotion, started = false, paused = false, lost = false, dead = false, raf = 0, last = 0, rendered = 0, time = 0, fps = 0, busyT = 1, near = null, frame = 0;
  let path = [], trip = null, slow = 0, slowN = 0, info = { calls: 0, triangles: 0 }; const keys = new Set(), camP = new V3(), camL = new V3();
  const room = (x, z) => x > 6.75 && z < 9.5 && z > -6.3, inside = () => room(pos.x, pos.z);
  const door = () => { if (me.v < .3) return false; let d = 0, x = pos.x, z = pos.z; for (const q of path) { const L = Math.hypot(q[0] - x, q[1] - z); for (let s = .2; s < L; s += .2) { if (d + s > 2.6) return false; if (room(x + (q[0] - x) * s / L, z + (q[1] - z) * s / L) !== inside()) return true; } d += L; [x, z] = q; } return false; };   // 快要進出門了

  /* ---------- 熱點提示（HTML） ---------- */
  const doc = document, host = canvas.parentElement, css = doc.createElement('style'), layer = doc.createElement('div'); css.textContent = CSS; doc.head.append(css); layer.className = 'wl'; if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; canvas.after(layer);
  for (const id in SPOTS) { const s = SPOTS[id], b = s.el = doc.createElement('button'); b.type = 'button'; b.className = 'wh'; b.dataset.s = 0; b.dataset.id = id; b.tabIndex = -1; b.setAttribute('aria-label', s.label); b.innerHTML = `<i><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[ICONS[id] || 'talk']}</svg></i><b>${s.label}</b>`; b.onclick = e => { e.stopPropagation(); if (!paused) onTap(id); }; layer.append(b); }
  const v = new V3();
  function hints() {
    const vis = !paused && !fx.on;
    for (const id in SPOTS) {
      const s = SPOTS[id], d = Math.hypot(s.at[0] - pos.x, s.at[2] - pos.z); let on = vis && d < 34;
      if (on) {
        v.set(s.at[0], s.at[1] + (s.who ? .34 : 0), s.at[2]); const D = v.distanceTo(cam.position);
        if (frame % 5 === 0 || s.see === undefined) s.see = nav.ray(cam.position.x, cam.position.y, cam.position.z, v.x, v.y, v.z, .3) > D - (s.who ? .35 : 1);
        v.project(cam); on = s.see && v.z < 1 && Math.abs(v.x) < .97 && Math.abs(v.y) < .96;
        if (on) { const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2; on = y < H - inset - 20; s.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
      }
      const st = id === near ? 2 : d < 9 ? 1 : 0;
      if (s.on !== on) { s.on = on; s.el.classList.toggle('on', on); s.el.tabIndex = on ? 0 : -1; } if (s.st !== st) { s.st = st; s.el.dataset.s = st; }
    }
  }
  function checkNear() {
    let b = null, bd = 1e9; for (const id in SPOTS) { const s = SPOTS[id], d = Math.min(Math.hypot(s.at[0] - pos.x, s.at[2] - pos.z), Math.hypot(s.go[0] - pos.x, s.go[1] - pos.z) + s.r - .7); if (d < s.r + (id === near ? .4 : 0) && d < bd) { bd = d; b = id; } }
    if (b !== near) { near = b; onNear(b); }
  }

  /* ---------- 走路 ---------- */
  const endTrip = ok => { const t = trip; trip = null; t?.(ok); };
  function walkTo(x, z) { path = nav.path(pos.x, pos.z, x, z); const e = path.at(-1); if (e) { mark.position.set(e[0], nav.y(...e) + .03, e[1]); mark.visible = true; mark.userData.t = 0; } wake(); return !!e; }
  function goTo(id) {
    const s = SPOTS[id]; if (!s || dead) return Promise.resolve(false); if (fx.on) unfocus(); endTrip(false); rig.hold = 0;
    return new Promise(res => {
      const done = ok => { if (ok) { me.want = Math.atan2(s.at[0] - pos.x, s.at[2] - pos.z); rig.aim = me.want + PI + (s.view && !s.who ? .16 : inside() ? .3 : .45); checkNear(); } res(ok); };
      if (Math.hypot(pos.x - s.go[0], pos.z - s.go[1]) < .35) { path = []; wake(); return done(true); }
      trip = done; if (!walkTo(...s.go)) endTrip(false);
    });
  }
  function move(dt) {
    let vx = 0, vz = 0, max = 0; const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), kz = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), key = (kx || kz) && !fx.on;
    if (key) { if (path.length) { path = []; } endTrip(false); mark.visible = false; rig.aim = null; me.want = null; const a = rig.yaw + PI - Math.atan2(kx, kz); vx = Math.sin(a); vz = Math.cos(a); max = 2.5; }
    else if (path.length) {
      let [x, z] = path[0], d = Math.hypot(x - pos.x, z - pos.z); if (d < (path.length > 1 ? .12 : .04)) { path.shift(); if (!path.length) { mark.visible = false; endTrip(true); } else { [x, z] = path[0]; d = Math.hypot(x - pos.x, z - pos.z); } }
      if (path.length) { let left = d; for (let i = 1; i < path.length; i++) left += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); vx = (x - pos.x) / (d || 1); vz = (z - pos.z) / (d || 1); max = Math.min(left > 9 ? 3.1 : 2.1, Math.sqrt(3.2 * left) + .15, d / dt); me.want = null; }
    }
    me.v = damp(me.v, max, max > me.v ? 5 : 11, dt); if (me.v < .02) me.v = 0;
    if (max) {
      const s = Math.min(me.v, key ? 9 : max) * dt, x = pos.x + vx * s, z = pos.z + vz * s;
      if (!key || nav.can(x, z)) { pos.x = x; pos.z = z; } else if (nav.can(x, pos.z)) pos.x = x; else if (nav.can(pos.x, z)) pos.z = z; else me.v *= .7;
      me.want2 = Math.atan2(vx, vz);
    }
    const to = max ? me.want2 : me.want; if (to != null) me.h = dampA(me.h, to, max ? 8 : 5, dt); P.g.rotation.y = me.h;
    me.y = damp(me.y, nav.y(pos.x, pos.z), 12, dt); pos.y = me.y; blob(0, pos.x, me.y, pos.z, .8);
    return me.v > .03 || !!key;
  }

  /* ---------- 人物動作 ---------- */
  function animate(dt) {
    const J = P.J, a = clamp(me.v / 1.9, 0, 1.25); me.ph += me.v * dt * 4.5; const s = Math.sin(me.ph), k = 1 - Math.min(1, a), br = still ? 0 : Math.sin(time * 1.9) * k;
    J.leg_L.rotation.x = s * .52 * a; J.leg_R.rotation.x = -s * .52 * a; J.arm_L.rotation.x = -s * .42 * a + br * .02; J.arm_R.rotation.x = s * .42 * a + br * .02;
    J.body.position.y = P.by + Math.abs(Math.cos(me.ph)) * .022 * a + br * .003; J.body.rotation.x = .035 * a; J.body.rotation.y = s * .05 * a; J.head.rotation.x = br * .012 + (P.talking ? Math.sin(time * 3.1) * .03 : 0);
    let hl = 0; if (near && !path.length) { const q = SPOTS[near].at; hl = clamp(wrap(Math.atan2(q[0] - pos.x, q[2] - pos.z) - me.h), -.7, .7); } P.look = damp(P.look, hl, 4, dt); J.head.rotation.y = P.look;
    for (const n in DISC) {
      const c = who[n], q = c.J, dx = pos.x - c.g.position.x, dz = pos.z - c.g.position.z, d = Math.hypot(dx, dz), t = time + c.ph; if (d > 22 && !c.talking) continue;
      const w = wrap(Math.atan2(dx, dz) - c.ry), lim = c.animal ? .6 : .95, see = d < 4.2 && Math.abs(w) < 2.2; c.look = damp(c.look, see ? clamp(w, -lim, lim) : still ? 0 : Math.sin(t * .27) * .16, 3, dt); q.head.rotation.y = c.look;
      c.talk = damp(c.talk, c.talking ? 1 : 0, 6, dt); const b = still ? 0 : Math.sin(t * 1.7), k = c.talk;
      if (c.animal) { q.tail.rotation.y = still ? 0 : Math.sin(t * (see ? (n === 'dog' ? 7 : 2.2) : 1.1)) * (see ? .42 : .2); q.head.rotation.x = b * .02 + k * Math.sin(t * 4) * .06; continue; }
      q.body.position.y = c.by + b * .003; q.head.rotation.x = b * .012 + k * (Math.sin(t * 3.3) * .055 + Math.sin(t * 1.3) * .03); q.head.rotation.z = k * Math.sin(t * 1.1) * .035;
      q.arm_L.rotation.x = b * .015 - k * (.1 + .09 * Math.sin(t * 2.3)); q.arm_R.rotation.x = b * .015 - k * (.16 + .15 * Math.sin(t * 2.9 + 1));
    }
  }

  /* ---------- 鏡頭 ---------- */
  function portrait() { return W < H; }
  const free = (x, y, z, ox = 0, oz = 0) => { const sx = Math.cos(rig.yaw) * .22, sz = -Math.sin(rig.yaw) * .22; let m = 99; for (const k of [0, 1, -1]) m = Math.min(m, nav.ray(cur.x + ox, cur.y + EYE, cur.z + oz, x + sx * k, y, z + sz * k, .15)); return m; };
  function follow(dt, cut) {
    cur.x = cut ? pos.x : damp(cur.x, pos.x, 9, dt); cur.y = cut ? pos.y : damp(cur.y, pos.y, 6, dt); cur.z = cut ? pos.z : damp(cur.z, pos.z, 9, dt);
    // 走路時慢慢轉到背後；剛拖曳過就先不動
    rig.hold = Math.max(0, rig.hold - dt); let want = 0;
    if (!drag.size && !rig.hold) {
      if (me.v > .4) { const e = wrap(me.h + PI - rig.yaw), key = keys.size; if (Math.abs(e) > .12 && !(key && Math.abs(e) > 2)) want = door() ? clamp(e * 2, -1.7, 1.7) : clamp(e * .9, -.75, .75) * (key ? .6 : 1); }
      else if (rig.aim != null) { const e = wrap(rig.aim - rig.yaw); if (Math.abs(e) < .02) rig.aim = null; else want = clamp(e * 1.5, -.8, .8); }
    }
    rig.rate = damp(rig.rate, want, 3.5, dt); rig.yaw += rig.rate * dt;
    if (!drag.size) { rig.yaw += rig.vy * dt; rig.el += rig.ve * dt; rig.vy = damp(rig.vy, 0, 6, dt); rig.ve = damp(rig.ve, 0, 6, dt); }
    rig.el = clamp(rig.el, -.16, .85);
    const inn = inside(), dr = door(), full = (dr ? 1.9 : inn ? 3.1 : portrait() ? 5.9 : 5.4) * rig.zoom, el = rig.el + (inn ? .09 : 0), ce = Math.cos(el), se = Math.sin(el), dx = Math.sin(rig.yaw) * ce, dz = Math.cos(rig.yaw) * ce, px = cur.x, py = cur.y + EYE, pz = cur.z;
    const reach = Math.max(full, rig.dist) + .3, hit = free(px + dx * reach, py + se * reach, pz + dz * reach), y2 = rig.yaw + (rig.rate + rig.vy) * .4, vx = Math.sin(me.h) * me.v * .4, vz = Math.cos(me.h) * me.v * .4,
      soon = me.v > .3 || Math.abs(rig.rate) + Math.abs(rig.vy) > .1 ? free(px + vx + Math.sin(y2) * ce * reach, py + se * reach, pz + vz + Math.cos(y2) * ce * reach, vx, vz) : hit, lim = clamp(Math.min(hit, Math.max(soon, 1)) - .3, .35, full); let to = lim;   // 先看 0.4 秒後會不會撞牆，提早慢慢拉近
    for (let i = 0; i < 9 && to > 1.2 && nav.touch(px + dx * to, py + se * to, pz + dz * to); i++) to -= .15;   // 鏡頭別停在小東西裡面
    rig.dist = cut ? to : damp(rig.dist, to, to < rig.dist ? (dr ? 4 : 9) : 2, dt); if (rig.dist > hit - .1) rig.dist = Math.max(.12, hit - .1);
    camP.set(px + dx * rig.dist, py + se * rig.dist, pz + dz * rig.dist); const lp = el - (portrait() ? .13 : .15), cl = Math.cos(lp); camL.set(camP.x - Math.sin(rig.yaw) * cl * 6, camP.y - Math.sin(lp) * 6, camP.z - Math.cos(rig.yaw) * cl * 6);
    return Math.abs(rig.rate) > .01 || Math.abs(rig.vy) + Math.abs(rig.ve) > .02 || Math.abs(rig.dist - to) > .02 || Math.hypot(cur.x - pos.x, cur.z - pos.z) > .01;
  }
  /** 算出推近時鏡頭放哪裡、看哪裡 */
  function shotOf(id) {
    const s = SPOTS[id], o = OBJ[id], T1 = portrait() ? 1.18 : 1;
    if (s?.view) return s.view;
    if (o) { const a = S[o[0]], w = Math.atan2(pos.x - a[0], pos.z - a[2]), d = o[1] * T1, y = a[1] + .06; return [a[0] + Math.sin(w) * d * .8, y + d * .66, a[2] + Math.cos(w) * d * .8, a[0], y, a[2]]; }
    const c = who[id], at = s.at, ly = c ? (c.animal ? at[1] - .3 : at[1] - .3) : at[1] - .25, d = (s.dist || 1.75) * T1, base = Math.atan2(pos.x - at[0], pos.z - at[2]); let best = null, bs = -1e9;
    for (const k of [.5, -.5, .75, -.75, 1, -1, .25, -.25, 0]) { const a = base + k, ex = Math.sin(a), ez = Math.cos(a), y = ly + (c?.animal ? .5 : s.who ? .12 : .4), r = Math.min(d, nav.ray(at[0] + ex * .45, ly, at[2] + ez * .45, at[0] + ex * (d + .2), y, at[2] + ez * (d + .2)) + .3), x = at[0] + ex * r, z = at[2] + ez * r, front = c ? Math.abs(wrap(a - c.ry)) : 0, sc = r * 2 - Math.abs(Math.abs(k) - .5) - (Math.hypot(x - pos.x, z - pos.z) < .7 ? .8 : 0) - Math.max(0, front - .9) * 1.2; if (sc > bs) { bs = sc; best = [x, y, z, at[0], ly, at[2]]; } }
    return best;
  }
  function transit(on, d) { fx.p.copy(cam.position); fx.l.copy(fx.look || camL); fx.on = on; fx.done?.(false); fx.t = still || paused ? 1 : 0; fx.d = d; wake(); return new Promise(r => { fx.done = r; if (fx.t === 1) { step(0); draw(); } }); }
  function focus(id) { if (dead || !(SPOTS[id] || OBJ[id])) return Promise.resolve(false); if (path.length) { path = []; mark.visible = false; endTrip(false); } const c = SPOTS[id]; if (c) me.want = Math.atan2(c.at[0] - pos.x, c.at[2] - pos.z); keys.clear(); return transit(shotOf(id), 1.05); }
  function unfocus() { return fx.on ? transit(null, .85) : Promise.resolve(true); }
  const tp = new V3(), tl = new V3(); fx.look = new V3();
  function place(dt) {
    const f = fx.on; if (f) { tp.set(f[0], f[1], f[2]); tl.set(f[3], f[4], f[5]); } else { tp.copy(camP); tl.copy(camL); }
    if (fx.t < 1) { fx.t = Math.min(1, fx.t + dt / fx.d); const e = ease(fx.t); tp.lerpVectors(fx.p, tp, e); tl.lerpVectors(fx.l, tl, e); }
    cam.position.copy(tp); fx.look.copy(tl); cam.lookAt(tl); if (fx.t === 1 && fx.done) { const r = fx.done; fx.done = null; r(true); }
    P.g.visible = Math.hypot(tp.x - pos.x, tp.z - pos.z) > (fx.on ? 1.3 : .8) || tp.y > pos.y + 2.1;
    if (Math.abs(inset - insetT) > .5) { inset = still ? insetT : damp(inset, insetT, 7, dt); lens(); } else if (inset !== insetT) { inset = insetT; lens(); }
  }
  function lens() { const p = portrait(); cam.aspect = W / H; cam.fov = p ? 60 : clamp(2 * Math.atan(Math.tan(.6) / cam.aspect) * 180 / PI, 40, 54); if (inset) cam.setViewOffset(W, H, 0, inset / 2, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }

  /* ---------- 操作 ---------- */
  const drag = new Map(); let g0 = null, pinch = 0; const offs = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
  canvas.style.touchAction = 'none';
  const gap = () => { const [a, b] = [...drag.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  on(canvas, 'pointerdown', e => { if (paused || dead || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch {} drag.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (drag.size === 1) g0 = { x: e.clientX, y: e.clientY, t: e.timeStamp, tap: true, lt: e.timeStamp }; else { if (g0) g0.tap = false; pinch = gap(); } rig.vy = rig.ve = 0; wake(); });
  on(canvas, 'pointermove', e => {
    const p = drag.get(e.pointerId); if (!p || !g0) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; wake();
    if (drag.size > 1) { const d = gap(); rig.zoom = clamp(rig.zoom * pinch / (d || 1), .5, 1.6); pinch = d; return; }
    if (g0.tap && Math.hypot(e.clientX - g0.x, e.clientY - g0.y) < 9) return; if (g0.tap) { g0.tap = false; return; } if (fx.on) return;
    const k = 3.4 / Math.max(420, Math.min(W, H) * 1.2), dt = Math.max(8, e.timeStamp - g0.lt) / 1000; g0.lt = e.timeStamp; rig.yaw -= dx * k; rig.el += dy * k * .7; rig.vy = clamp(damp(rig.vy, -dx * k / dt, 20, dt), -2.5, 2.5); rig.ve = clamp(damp(rig.ve, dy * k * .7 / dt, 20, dt), -1, 1); rig.aim = null; rig.hold = 2.5;
  });
  const up = e => { if (!drag.delete(e.pointerId)) return; if (e.timeStamp - (g0?.lt || 0) > 90 || still) rig.vy = rig.ve = 0; if (!drag.size && g0) { if (e.type === 'pointerup' && g0.tap && e.timeStamp - g0.t < 600) tapAt(e.clientX, e.clientY); g0 = null; } };
  on(canvas, 'pointerup', up); on(canvas, 'pointercancel', up);
  on(canvas, 'wheel', e => { e.preventDefault(); if (paused || fx.on) return; rig.zoom = clamp(rig.zoom * Math.exp(clamp(e.deltaY, -80, 80) * .0022), .5, 1.6); wake(); }, { passive: false });
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  on(window, 'keydown', e => { const k = KEY[e.code]; if (!k || paused || fx.on || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return; e.preventDefault(); keys.add(k); wake(); });
  on(window, 'keyup', e => { const k = KEY[e.code]; if (k) keys.delete(k); }); on(window, 'blur', () => { keys.clear(); drag.clear(); });
  function tapAt(cx, cy) {
    if (fx.on) return; const b = canvas.getBoundingClientRect(), o = cam.position, d = new V3((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2, .5).unproject(cam).sub(o).normalize(); let t = .4, h = false;
    for (; t < 60; t += .07) if (nav.hit(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) && (o.y + d.y * t < .02 || nav.solid[nav.i(o.x + d.x * t, o.z + d.z * t)] && o.y + d.y * t > .25)) { h = true; break; }
    let best = null, bt = t + .9; for (const id in SPOTS) { const s = SPOTS[id]; if (s.view) continue; const y = s.who ? (s.at[1] - s.h) + s.h * .5 : s.at[1] - .3, q = (s.at[0] - o.x) * d.x + (y - o.y) * d.y + (s.at[2] - o.z) * d.z; if (q < 0 || q > bt) continue; const m = Math.hypot(o.x + d.x * q - s.at[0], (o.y + d.y * q - y) / (s.h > 1 ? 1.7 : 1), o.z + d.z * q - s.at[2]); if (m < (s.who ? .45 : .6) + q * .008) { best = id; bt = q; } }
    if (best) return onTap(best); if (!h || t > 45) return; endTrip(false); rig.aim = null; walkTo(o.x + d.x * (t - .1), o.z + d.z * (t - .1));
  }

  /* ---------- 每一格 ---------- */
  function step(dt) {
    time += dt; const mv = move(dt); animate(dt); const cm = follow(dt, dt === 0); place(dt); if (mark.visible) { mark.userData.t += dt; const q = still ? 1 : 1 + Math.sin(mark.userData.t * 5) * .1; mark.scale.set(q, 1, q); mark.material.opacity = Math.min(.95, mark.userData.t * 6); }
    if (frame++ % 6 === 0) checkNear(); cam.updateMatrixWorld(); hints(); return mv || cm || fx.t < 1 || Math.abs(inset - insetT) > .5;
  }
  function draw() { if (lost || dead) return; R.info.reset(); if (mini) R.render(mini.scene, mini.cam); else R.render(scene, cam); info = { calls: R.info.render.calls, triangles: R.info.render.triangles }; }
  const wake = () => { busyT = .5; };
  const live = () => started && !paused && !lost && !dead && !doc.hidden;
  function tick(now) {
    raf = 0; if (dead || lost || doc.hidden || !(live() || item || mini)) return; raf = requestAnimationFrame(tick);
    const gapT = now - rendered, idle = busyT <= 0 && !drag.size && !mini; if (idle && gapT < 31) return;                      // 沒動作時約 30fps
    const dt = Math.min(.05, gapT / 1000); rendered = now; if (gapT > 1 && gapT < 400) fps = fps ? fps * .93 + 1000 / gapT * .07 : 1000 / gapT;
    let world = false; if (mini) { mini.fn?.(dt); world = true; } else if (live()) { if (step(dt)) busyT = .5; else busyT -= dt; world = true; }
    if (item) { if (item.step(dt)) world = true; if (item?.moving) busyT = Math.max(busyT, .1); }
    if (world) draw();
    if (!idle && gapT < 200 && live()) { slow += gapT; if (++slowN >= 45) { if (slow / slowN > 23 && pr > .9) { pr = Math.max(.9, pr * .84); size(); } slow = slowN = 0; } } else slow = slowN = 0;
  }
  const run = () => { if (!raf && !dead && (live() || item || mini) && !doc.hidden) { rendered = performance.now(); slow = slowN = 0; raf = requestAnimationFrame(tick); } };
  function size() { W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight); R.setPixelRatio(pr); R.setSize(W, H, false); lens(); mini?.fit(); }
  function resize() { if (dead) return; const w = W, h = H; if (host.clientWidth === w && host.clientHeight === h && rendered) return; size(); step(0); draw(); wake(); run(); }
  const ro = new ResizeObserver(resize); ro.observe(host);
  on(doc, 'visibilitychange', () => { keys.clear(); if (doc.hidden) { cancelAnimationFrame(raf); raf = 0; } else run(); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = everLost = true; cancelAnimationFrame(raf); raf = 0; onLost(true); });
  on(canvas, 'webglcontextrestored', () => { lost = false; R.shadowMap.needsUpdate = true; size(); draw(); run(); });

  /* ---------- 特產近看：同一個 renderer 先畫物件、複製到 2D 畫布，再把街景畫回來 ---------- */
  let everLost = false, item = null, items = null, iscene = null, icam = null;
  function loadItems() { return items ||= loader.loadAsync(BASE + 'items.glb').then(g => { convert(g.scene, false); iscene = new T.Scene(); lights(iscene); icam = new T.PerspectiveCamera(28, 1, .01, 20); iscene.updateMatrixWorld(true); return g.scene; }).catch(e => { items = null; throw e; }); }
  function showItem(name, box) {
    item?.close(); const c = doc.createElement('canvas'), x = c.getContext('2d'); c.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab'; box.append(c);
    let ry = -.5, rx = .42, vr = 0, held = null, piv = null, rad = 1, dirty = true, shut = false, bw = 0, bh = 0, idleT = 9;
    const down = e => { held = [e.clientX, e.clientY]; c.setPointerCapture?.(e.pointerId); vr = 0; idleT = 0; }, mv = e => { if (!held) return; const dx = e.clientX - held[0]; ry += dx * .011; vr = dx * .3; rx = clamp(rx + (e.clientY - held[1]) * .008, -.15, 1.25); held = [e.clientX, e.clientY]; dirty = true; }, rel = () => { held = null; };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', rel); c.addEventListener('pointercancel', rel);
    const me2 = {
      moving: false,
      step(dt) {
        if (!c.isConnected) { me2.close(); return false; } if (!piv || lost) return false; if (!held) { idleT += dt; ry += vr * dt; vr = damp(vr, 0, 3, dt); if (!still && idleT > 1.6) ry += .38 * dt; }
        me2.moving = !!held || Math.abs(vr) > .05; const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return false; if (w !== bw || h !== bh) { c.width = bw = w; c.height = bh = h; dirty = true; }
        if (!dirty && still && !me2.moving) return false; dirty = false;
        const k = Math.min(1, canvas.width / w, canvas.height / h), rw = Math.floor(w * k), rh = Math.floor(h * k), q = R.getPixelRatio();
        icam.aspect = w / h; const f = rad / Math.sin(icam.fov * PI / 360) / Math.min(1, icam.aspect) * 1.04; icam.position.set(0, Math.sin(rx) * f, Math.cos(rx) * f); icam.lookAt(0, 0, 0); icam.updateProjectionMatrix(); piv.rotation.y = ry; for (const o of items.kids) o.visible = o === piv;
        R.setClearColor(0, 0); R.setViewport(0, 0, rw / q, rh / q); R.setScissor(0, 0, rw / q, rh / q); R.setScissorTest(true); R.clear(); R.render(iscene, icam); x.clearRect(0, 0, w, h); x.drawImage(canvas, 0, canvas.height - rh, rw, rh, 0, 0, w, h); R.setScissorTest(false); R.setViewport(0, 0, W, H); R.setClearColor('#cfe3e6', 1); return true;
      },
      close() { if (shut) return; shut = true; if (piv) piv.visible = false; c.remove(); if (item === me2) item = null; if (started && !dead && !lost) draw(); }
    };
    item = me2; me2.ready = loadItems().then(root => {
      if (shut || dead) return false; items.kids ||= []; let p = items.kids.find(o => o.name === name);
      if (!p) { const o = root.getObjectByName(name); if (!o) throw Error('沒有這個物件：' + name); const bb = new T.Box3().setFromObject(o), s = bb.getBoundingSphere(new T.Sphere()); p = new T.Group(); p.name = name; o.position.sub(s.center); p.userData.r = s.radius; p.add(o); iscene.add(p); items.kids.push(p); }
      piv = p; rad = p.userData.r; run(); return true;
    }); me2.ready.catch(e => { console.warn(e.message); me2.close(); }); run(); return me2.ready.then(() => me2);   // 失敗會 reject，介面可改放平面圖
  }

  /* ---------- 小遊戲的場景：共用同一個 renderer。街景停住不畫，close() 之後回到街上 ---------- */
  let mini = null; const packs = new Map();
  /** 載入 assets/<name>.glb 並換好材質，只下載一次 */
  function loadPack(name, onP) { if (!packs.has(name)) packs.set(name, loader.loadAsync(BASE + name + '.glb', e => onP?.(e.total ? e.loaded / e.total : 0)).then(g => { convert(g.scene, false); return g.scene; }).catch(e => { packs.delete(name); throw e; })); return packs.get(name); }
  /** 拍下現在的 3D 畫面，回傳 960x720 的 canvas */
  function snap() { draw(); const c = doc.createElement('canvas'), x = c.getContext('2d'), cw = canvas.width, ch = canvas.height; c.width = 960; c.height = 720; const k = Math.max(960 / cw, 720 / ch), sw = 960 / k, sh = 720 / k; x.drawImage(canvas, (cw - sw) / 2, (ch - sh) / 2, sw, sh, 0, 0, 960, 720); return c; }
  /** 拿一份人物的複本（站好、關節歸零），原點在腳底 */
  function person(n) { const g = who[n].g.clone(true); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; g.traverse(o => { if (/_(head|body|arm_[LR]|leg_[LR]|tail)$/.test(o.name)) o.rotation.set(0, 0, 0); }); return g; }
  function openScene({ fov = 50, bg = '#cfe3e6' } = {}) {
    if (dead || lost) throw Error('3D 停住了'); mini?.close(); const ms = new T.Scene(), mc = new T.PerspectiveCamera(fov, 1, .1, 420); lights(ms); R.setClearColor(bg, 1); layer.style.display = 'none';
    const m = mini = {
      T, scene: ms, cam: mc, load: loadPack, blobTex, fn: null, get w() { return W; }, get h() { return H; }, get portrait() { return portrait(); }, get still() { return still; },
      /** 畫面下方被介面蓋住幾 px，鏡頭中心會上移 */ inset: 0,
      fit() { mc.aspect = W / H; mc.fov = portrait() ? Math.min(75, fov * 1.25) : fov; if (m.inset) mc.setViewOffset(W, H, 0, m.inset / 2, W, H); else mc.clearViewOffset(); mc.updateProjectionMatrix(); },
      setInset(px) { m.inset = px; m.fit(); }, onFrame(f) { m.fn = f; },
      snap: () => snap(),
      close() { if (mini !== m) return; mini = null; R.setClearColor('#cfe3e6', 1); layer.style.display = ''; lens(); wake(); if (!dead && !lost) { step(0); draw(); } run(); },
    }; m.fit(); run(); return m;
  }

  /* ---------- 完成 ---------- */
  size(); onProgress(.94); try { await R.compileAsync(scene, cam); } catch {} step(0); draw(); onProgress(1);
  const api = {
    start() { started = true; run(); }, pause() { paused = true; keys.clear(); drag.clear(); hints(); draw(); }, resume() { paused = false; wake(); run(); },
    goTo, focus, unfocus, talk(id, b) { const c = who[id]; if (c) { c.talking = !!b; wake(); } }, showItem, openScene, loadPack, person, snap,
    setInsets({ bottom = 0 } = {}) { insetT = clamp(bottom, 0, H * .7); wake(); if (paused) { inset = insetT; lens(); step(0); draw(); } }, setReduceMotion(b) { still = !!b; }, resize,
    stats: () => ({ fps: Math.round(fps), calls: info.calls, tris: info.triangles, geometries: R.info.memory.geometries, textures: R.info.memory.textures, pixelRatio: +pr.toFixed(2) }),
    dispose() { if (dead) return; item?.close(); endTrip(false); fx.done?.(false); dead = true; cancelAnimationFrame(raf); ro.disconnect(); offs.forEach(f => f()); layer.remove(); css.remove(); if (!everLost) for (const s of [scene, iscene]) s?.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } }); if (!everLost) sun.shadow.map?.dispose(); R.dispose(); },
    debug: { nav, pos, rig, cam, scene, sun, SPOTS, R, get path() { return path; }, place(x, z, yaw) { const k = nav.snap(x, z); path = []; pos.x = nav.x(k); pos.z = nav.z(k); if (yaw != null) { rig.yaw = yaw; me.h = yaw + PI; me.want = null; } step(0); draw(); } },
  };
  return api;
}
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(52,48,56,.42)'); r.addColorStop(.55, 'rgba(52,48,56,.24)'); r.addColorStop(1, 'rgba(52,48,56,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
