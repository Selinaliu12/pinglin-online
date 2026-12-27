// 打水漂。plan() 先算好石頭這一趟會怎麼走，畫面只是把它演出來；3D 和手繪版共用同一份 plan。
import { h } from '../ui.js';
import { kit, guard, loop, water, splash, take, joints, reach, flat, pic, damp, smooth, wave } from './sup.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = (a, r) => a[Math.min(a.length - 1, r() * a.length | 0)];
const HAND = [-4.55, 1.05, -.55], ME = [-5, .05, -.2];
const STONES = [['round', '圓的', '脾氣很好'], ['flat', '扁的', '看起來很會'], ['potato', '像馬鈴薯', '不要問']];

/** 一趟石頭：hops 是每次落水的點。p 力道 0–1、a 方向（弧度，右為正） */
function plan(kind, p, a, rng, used) {
  let [x, y, z] = HAND; const hops = [], add = (d, up, t, dir) => { x += Math.sin(dir) * d; z -= Math.cos(dir) * d; hops.push({ x, z, up, t }); }; let gag = null, n;
  if (kind === 'potato') {   // 必定荒謬，偶爾超強；同一局不重複
    const bag = ['sink', 'back', 'sky', 'catch', 'super'].filter((g) => !used.has(g)), r = rng(); gag = p < .12 ? 'sink' : r < .24 && bag.includes('super') ? 'super' : pick(bag.filter((g) => g !== 'super'), rng) || 'sink'; used.add(gag);
    if (gag === 'super') { const dir = .1; add(5, 1, .5, dir); for (let i = 0; i < 22; i++) add(Math.max(1, 5.2 * .93 ** i), Math.max(.1, .9 * .9 ** i), Math.max(.1, .4 * .93 ** i), dir - i * .004); return { hops, gag, n: 23 }; }
    if (gag === 'sink') { add(2.1, .5, .5, .3); return { hops, gag, n: 0 }; }
    if (gag === 'back') { add(6, .8, .6, .3); add(3, .6, .4, .2); const q = [ME[0], ME[2]]; hops.push({ x: q[0], z: q[1], up: 2.6, t: 1, hit: true }); return { hops, gag, n: 1 }; }
    if (gag === 'sky') { add(5, .7, .5, .3); add(3, 11, 3, .15); return { hops, gag, n: 1 }; }
    add(5.500, .8, .55, .3); add(3.4, .6, .45, .2); hops.push({ x: ME[0] + .5, z: ME[2] - .5, up: 2.2, t: 1.05, hit: true, fish: true }); return { hops, gag, n: 1 };
  }
  const dir = clamp(.2 + a * .55, -.2, .75), aim = Math.max(0, 1 - Math.abs(a) * .9), over = Math.max(0, p - .9) * 3;
  n = kind === 'round' ? 1 + Math.round(6 * p ** 1.1 * (.55 + .45 * aim) + rng() * 1.2) : Math.round(12.5 * p ** 1.500 * (.35 + .65 * aim) * (1 - over * .35) + rng() * 1.6); n = clamp(n, p < .12 ? 0 : 1, 14);
  let d = 3.4 + 3.6 * p, u = .45 + .5 * p; add(d, u, .3 + .25 * p, dir); for (let i = 1; i < n; i++) { d *= i > n - 3 ? .62 : .87; u *= .8; add(Math.max(.4, d * .8), Math.max(.05, u), Math.max(.09, .36 * .9 ** i), dir - i * .012); }
  const wall = hops.findIndex((q) => q.x > 5.2); if (wall > 0) { hops.length = wall + 1; Object.assign(hops[wall], { x: 5.3, bank: true }); return { hops, gag: 'bank', n: wall }; }
  return { hops, gag: over > .2 && kind === 'flat' ? 'over' : null, n };
}

/* ---------- 魚評審 ---------- */
const FISH = ['吵魚', '算數魚', '三分魚'];
const SAY = {
  sink: ['你是來丟垃圾的嗎。', '噗通。就這樣？', '它回家了。讓它回家。'], back: ['石頭不要你，要回去。', '幫你撿回來了，不客氣。'], sky: ['它去哪了。你先不要走。', '你在丟水，還是在丟天空？'], catch: ['這顆我們不收。'], super: ['那顆是馬鈴薯吧？是馬鈴薯吧！'],
  bank: ['對面的草也想睡覺。', '河在中間。中間。'], low: ['吵醒我，就給我看這個？', '我剛睡著。剛剛。', '水面在這裡，你知道吧。'], mid: ['吵歸吵，還行。', '一直咚咚咚，你在敲門喔？'], high: ['好吵。但是好看。', '我家屋頂被你踩過去了。'], zero: ['沒丟到水裡，比較安靜。謝謝。'],
};
function judge(P, n, last, rng) {
  const g = P.gag, key = g === 'super' || g === 'bank' && P.n < 3 || g && SAY[g] && g !== 'bank' ? g : n >= 9 ? 'high' : n >= 4 ? 'mid' : 'low';
  const c1 = g === 'super' ? '10' : String(clamp(Math.round(n * .8) - 1, 0, 9)), num = Math.max(5, n * 2 + 1), c2 = g === 'super' ? '99/1' : `${num}/${pick([2, 3, 4], rng)}`;
  const l2 = pick(['我給假分數。真的叫假分數。', '分子比較大，你賺到了。', '不能約分。我驗過了。', '帶分數我不會寫。'], rng), l3 = g === 'super' ? '……三分。' : last ? '三分。跟前面沒有關係。' : pick(['三分。', '三分。很多了。', '我只有這張。'], rng);
  return { cards: [c1, c2, '3'], lines: [pick(SAY[key], rng), l2, l3], oops: g === 'super' || n >= 10 };
}

/* ================= 3D ================= */
function view3D(w, st, creek, props) {
  const T = st.T, V = T.Vector3, sc = st.scene; sc.add(creek); const wt = water(T, creek), sp = splash(T, sc), me = w.person('player'), J = joints(me, 'player'); me.position.set(...ME); me.rotation.y = PI - .45; sc.add(me);
  const st3 = STONES.map(([n]) => { const g = new T.Group(), o = take(props, 'stone_' + n); o.position.y = -.03; g.add(o); g.visible = false; sc.add(g); return g; });
  const cards = [], fish = [0, 1, 2].map((i) => {
    const g = take(props, 'fish'), c = document.createElement('canvas'); c.width = 256; c.height = 188; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; const mat = new T.MeshBasicMaterial({ map: tex }), card = g.getObjectByName('fish_card'); const geo = new T.PlaneGeometry(.35, .257).translate(0, .125, .006), m = new T.Mesh(geo, mat); card.add(m);
    cards.push({ c, tex, mat, geo }); g.scale.setScalar([1.12, .95, 1.05][i]); g.visible = false; sc.add(g); return { g, arm: g.getObjectByName('fish_arm'), up: 0, to: 0, flip: 0, say: 0 };
  });
  const cam = st.cam, cp = new V(-5.9, 2.0, 3), cl = new V(-3.2, .8, -6), tp = cp.clone(), tl = cl.clone(), v = new V(), qa = new T.Quaternion(), dir = new V(); let t = 0, F = [0, 0], duck = 0;
  const draw = (i, s) => { const { c, tex } = cards[i], x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 256, 188); x.strokeStyle = '#2b2d33'; x.lineWidth = 7; x.strokeRect(5, 5, 246, 178); x.fillStyle = '#a5432c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${s.length > 2 ? 92 : 138}px Iansui,"Klee One","Kaiti TC",cursive`; x.fillText(s, 128, 100); tex.needsUpdate = true; };
  return {
    ring: wt.ring, sp, fishAt(x, z) { F = [clamp(x, -2.8, 2.8), z]; }, draw, fish(i, up, say) { fish[i].to = up; fish[i].say = say ? 1 : 0; }, flip(i) { fish[i].flip = .4; }, duck() { duck = 1; },
    frame(dt, g) {
      t += dt; wt.step(dt); sp.step(dt); duck = Math.max(0, duck - dt * .8); const por = st.portrait, ch = g.charge, th = g.mode === 'fly' || g.mode === 'judge' ? Math.min(1, g.ft / .3) : 0;
      // 主角：往後拉、甩出去、目送
      const wind = g.mode === 'aim' ? ch : 0, sh = wind > .9 && !st.still ? Math.sin(t * 50) * .025 : 0; J.arm_R.rotation.set(-.25 - .15 * Math.sin(t * 1.8), 0, -.1); if (g.mode === 'aim') J.arm_R.rotation.set(-.6 + wind * 1.8, 0, -.45 - wind * .75 + sh); if (th) { const e = 1 - (1 - th) ** 3, set = smooth(.7, 1.6, g.ft); J.arm_R.rotation.set(1.2 - 2.7 * e + set * 1.2, 0, -1.1 + e * .9); }
      J.body.rotation.set(.05 + wind * .12 - duck * .3, -wind * .75 + (th ? .65 * Math.exp(-g.ft * 2.5) : 0) + sh, 0); J.arm_L.rotation.set(-.2 - wind * .7, 0, .15 + wind * .3); J.head.rotation.set(-duck * .5 + (g.sky ? -.55 : 0), g.mode === 'fly' ? -.1 : wind * .35, duck * Math.sin(t * 24) * .22); J.leg_L.rotation.x = -wind * .22; J.leg_R.rotation.x = wind * .16; me.scale.y = 1 - wind * .05 - (duck > .8 ? (duck - .8) * .5 : 0);
      // 鏡頭
      if (g.mode === 'pick' || g.mode === 'aim') { tp.set(por ? -6.0 : -6.3, 2.05 - wind * .15, (por ? 3.7 : 3.1) + wind * .25); tl.set(por ? -3.75 : -3.2, por ? .95 : 1, -4); }
      else if (g.mode === 'fly') { const s = g.stone; if (g.hold || g.ft < .28 && !g.back) { /* 先看清楚丟出去那一下 */ } else if (g.sky) { tp.set(s[0] - 1.4, 1.5, s[2] + (por ? 6.5 : 5)); tl.set(s[0], Math.max(.8, s[1] * .85), s[2]); } else if (g.back) { tp.set(-3.4, 1.7, -5); tl.set(ME[0], 1.1, ME[2]); } else { tp.set(damp(cp.x, s[0] - .9, 3, dt), 1.55, Math.min(3, s[2] + (por ? 4.6 : 4))); tl.set(s[0], .3, s[2] - 2); } }
      else if (g.mode === 'judge') { tp.set(F[0] + .13, .9, F[1] + (por ? 4.25 : 2.8)); tl.set(F[0] + .13, por ? .3 : .38, F[1]); }
      const kP = g.mode === 'fly' ? 5 : 3.200; if (!g.hold) { cp.x = damp(cp.x, tp.x, kP, dt); cp.y = damp(cp.y, tp.y, kP, dt); cp.z = damp(cp.z, tp.z, kP, dt); cl.x = damp(cl.x, tl.x, 5, dt); cl.y = damp(cl.y, tl.y, 5, dt); cl.z = damp(cl.z, tl.z, 5, dt); } cam.position.copy(cp); cam.lookAt(cl); cam.updateMatrixWorld(); me.visible = Math.hypot(cp.x - ME[0], cp.z - ME[2]) > 1.9;
      // 石頭：選的時候浮在按鈕上方，選了飛到手上，丟出去照 plan 走
      st3.forEach((o, i) => {
        const b = g.box?.[i]; o.visible = !!b || g.kind === i && !g.gone; if (!o.visible) return; const S = o.userData; let k = 9;
        if (b) { v.set(b[0] / st.w * 2 - 1, 1 - b[1] / st.h * 2, .5).unproject(cam).sub(cam.position).normalize(); v.multiplyScalar(1.25).add(cam.position); S.s = 1.75; k = 14; o.rotation.set(.5, t * (i === 2 ? 1.7 : .9) + i, i === 2 ? Math.sin(t * 3) * .4 : 0); v.y += Math.sin(t * 2 + i * 1.4) * .012; }
        else if (g.mode !== 'aim') { v.set(...g.stone); S.s = g.sky ? 3.4 : 2.900; k = 999; o.rotation.set(i === 2 ? t * 9 : .12, t * 22, i === 2 ? t * 5 : 0); }
        else { me.updateWorldMatrix(true, true); v.set(-.02, -.5, .05); J.arm_R.localToWorld(v); S.s = 1.500; k = 22; o.rotation.set(0, t, 0); }
        if (S.p == null) { S.p = v.clone(); S.z = 0; } if (k > 99) S.p.copy(v); else { S.p.x = damp(S.p.x, v.x, k, dt); S.p.y = damp(S.p.y, v.y, k, dt); S.p.z = damp(S.p.z, v.z, k, dt); } S.z = damp(S.z, S.s, 9, dt); o.position.copy(S.p); o.scale.setScalar(S.z);
      });
      // 魚
      fish.forEach((f, i) => { const o = f.g; f.vy = (f.vy || 0) + ((f.to - f.up) * 90 - (f.vy || 0) * 11) * dt; f.up += f.vy * dt; o.visible = f.up > .02; if (!o.visible) return; f.flip = Math.max(0, f.flip - dt); const px = F[0] + (i - 1) * (por ? .72 : .95), pz = F[1] + (i === 1 ? -.2 : 0), sy = f.say ? Math.sin(t * 13) * .03 : 0; o.position.set(px, -.75 + f.up * .75 + wave(px, pz, t) * .6 + Math.abs(sy), pz); o.rotation.set(0, (1 - i) * .16 + sy, Math.sin(t * 1.6 + i) * .035 + sy); if (f.arm) f.arm.rotation.set(0, f.flip ? Math.sin(f.flip / .4 * PI) * 1.5 : 0, -1.2 * (1 - clamp((f.up - .5) * 2, 0, 1)) + (f.to ? 0 : -.6)); });
    },
    snap: () => st.snap(), close() { wt.dispose(); sp.dispose(); cards.forEach((c) => { c.tex.dispose(); c.mat.dispose(); c.geo.dispose(); }); st.close(); },
  };
}

/* ================= 手繪版 ================= */
async function viewFlat(k) {
  const [bg, face] = await Promise.all([pic('creek'), pic('face')]), f = flat(k.root), x = f.x, rings = [], bits = [], fs = [0, 1, 2].map(() => ({ up: 0, to: 0, v: 0, c: '' })); let t = 0, ouch = 0, F = [0, 0], cz = 4, cx = -2.5; f.cam.y = 1.9;
  return {
    ring(a, z, w) { rings.push({ a, z, w, t: 0 }); if (rings.length > 16) rings.shift(); }, sp: { burst(a, b, z, n, p = 1, s = .05) { for (let i = 0; i < n * .6; i++) { const g = Math.random() * 6.3, r = Math.random() * p; bits.push({ a, b, z, va: Math.cos(g) * r, vz: Math.sin(g) * r, vb: p * (1 + Math.random()), s }); } }, crown() {} },
    fishAt(a, z) { F = [clamp(a, -2.8, 2.8), z]; }, draw(i, s) { fs[i].c = s; }, fish(i, up) { fs[i].to = up; }, flip() {}, duck() { ouch = 1.3; },
    frame(dt, g) {
      t += dt; f.begin(); const w = f.W, H = f.H, fly = g.mode === 'fly', wide = w / H, far = 5 / clamp(wide * 1.700, .8, 1.5); if (!g.hold) { cx = damp(cx, fly && !g.back ? g.stone[0] : g.mode === 'judge' ? F[0] : -3.4, 4, dt); cz = damp(cz, fly && !g.back ? Math.min(4, g.stone[2] + 4.5) : g.mode === 'judge' ? F[1] + far : 3.5, 4, dt); } f.cam.x = cx; f.cam.z = cz; f.back(bg, t, .44);
      for (const r of rings) { r.t += dt; f.ring(r.a, r.z, r.t, r.w); }
      ouch -= dt; if (face && ouch > 0) { const u = 1.3 - ouch, e = Math.min(1, u / .14), G = Math.min(w * .8, H * .5), y = H * .62 + (1 - e) * G * .5 + smooth(1, 1.3, u) * H * .6; x.save(); x.translate(w / 2, y); x.rotate(Math.sin(u * 26) * .14 * Math.exp(-u * 3)); x.scale(1 + .14 * Math.exp(-u * 8), 1 - .2 * Math.exp(-u * 8)); x.drawImage(face, -G / 2 * face.width / face.height, -G / 2, G * face.width / face.height, G); x.restore(); }
      const rock = (X, Y, s, i, rot) => { x.save(); x.translate(X, Y); x.rotate(rot); x.fillStyle = ['#a9aeb0', '#8d99a0', '#b59a6d'][i]; x.strokeStyle = '#3a3a3c'; x.lineWidth = 1.6; x.beginPath(); if (i === 2) { x.moveTo(-s, 0); x.bezierCurveTo(-s, -s * .9, -s * .2, -s * .5, s * .3, -s * .7); x.bezierCurveTo(s * 1.2, -s * .8, s * 1.1, s * .5, s * .5, s * .6); x.bezierCurveTo(0, s * .5, -s, s * .9, -s, 0); } else x.ellipse(0, 0, s, s * (i ? .36 : .85), 0, 0, 7); x.fill(); x.stroke(); if (i === 2) { x.fillStyle = '#3a3a3c'; for (const [a, b] of [[-.4, -.1], [.3, .1], [.6, -.3]]) { x.beginPath(); x.arc(a * s, b * s, 1.6, 0, 7); x.fill(); } } x.restore(); };
      if (g.box) g.box.forEach((b, i) => rock(b[0], b[1] + Math.sin(t * 2 + i) * 3, 27, i, Math.sin(t + i) * .15)); else if (g.kind != null && !g.gone) { if (g.pop != null) rock(w / 2 + g.pop * 90, H * .4 - g.pop * 420 + g.pop * g.pop * 900, 22, g.kind, g.pop * 9); else if (fly) { const q = f.p(...g.stone); if (q) rock(q[0], q[1], Math.max(4, q[2] * .13), g.kind, t * (g.kind === 2 ? 9 : 1)); } else rock(w * (.62 - g.charge * .1), H * .66 + g.charge * 60 + (g.charge > .9 ? Math.sin(t * 50) * 2 : 0), 30, g.kind, -g.charge * .8); }
      fs.forEach((q, i) => { q.v += ((q.to - q.up) * 90 - q.v * 11) * dt; q.up += q.v * dt; if (q.up < .03) return; const p = f.p(F[0] + (i - 1) * 1.05, 0, F[1]); if (p) f.fish(p, q.up, q.c, 1 - i); });
      x.fillStyle = '#f7fcfa'; x.strokeStyle = '#7fa3a6'; x.lineWidth = 1; for (let i = bits.length; i--;) { const b = bits[i]; b.vb -= 9 * dt; b.a += b.va * dt; b.b += b.vb * dt; b.z += b.vz * dt; const q = b.b > 0 && f.p(b.a, b.b, b.z); if (!q) { bits.splice(i, 1); continue; } x.beginPath(); x.arc(q[0], q[1], q[2] * b.s, 0, 7); x.fill(); x.stroke(); }
    },
    snap: () => f.snap(), close() {},
  };
}

/* ================= 一局 ================= */
const STYLE = `.pl-skip-row{position:absolute;z-index:3;left:0;right:0;bottom:calc(14px + var(--sb));margin:auto;width:min(100% - 20px,560px);display:grid;grid-template-columns:repeat(3,1fr);gap:8px;animation:up .35s var(--out)}
.pl-skip-row button{height:148px;padding:0 4px 12px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font:23px/1.25 var(--hand);transition:transform .16s var(--out)}.pl-skip-row button:active{transform:translateY(-6px)}.pl-skip-row span{width:100%;background:var(--paper) var(--tex);border-radius:7px 12px 6px 13px;padding:6px 2px 8px;box-shadow:0 2px 5px #2b2d3333}.pl-skip-row small{display:block;font:16px/1.2 var(--hand);color:var(--mut)}
.pl-skip-go{position:absolute;z-index:4;left:0;right:0;margin:auto;bottom:calc(20px + var(--sb));width:200px;touch-action:none}
.pl-skip-up{position:absolute;z-index:2;left:58%;bottom:calc(112px + var(--sb));width:54px;height:120px;pointer-events:none;fill:none;stroke:#fffdf6;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 1px #2b2d33aa);animation:pl-skip-up 1.3s var(--out) infinite}@keyframes pl-skip-up{0%{transform:translateY(40px);opacity:0}30%{opacity:1}100%{transform:translateY(-34px);opacity:0}}
.pl-skip-n{position:absolute;z-index:3;left:0;right:0;top:17%;text-align:center;font:100px/1 var(--hand);color:#fffdf6;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill;pointer-events:none}.pl-skip-n.a{animation:pl-skip-n .24s var(--out)}@keyframes pl-skip-n{from{transform:scale(1.45) rotate(-4deg)}}`;

export async function play({ w, host, sound, calm, rng = Math.random }) {
  const k = kit(host, 'skip', STYLE, sound, calm); let V, st = null, un = null; const fx = (f) => sound.fx(f);
  return guard(k, async () => {
    if (!w.flat && w.openScene) try { st = w.openScene({ fov: 48, bg: '#cfe3e6' }); const [c, p] = await Promise.race([Promise.all([st.load('creek'), st.load('river_props')]), k.quit]); V = view3D(w, st, c.clone(true), p); } catch (e) { st?.close(); st = V = null; if (k.over) throw e; console.info('打水漂改用圖片版：' + e.message); }
    V ||= await Promise.race([viewFlat(k), k.quit]);
    const g = { mode: 'pick', charge: 0, kind: null, stone: [...HAND], ft: 0, box: null, gone: false }, used = new Set(), log = []; let photo = null, rank = -1, fly = null, held = null, keyT = 0;
    const num = h('div', { class: 'pl-skip-n', 'aria-live': 'polite' }), count = (n) => { num.textContent = n; num.classList.remove('a'); void num.offsetWidth; num.classList.add('a'); };
    const plop = (v = 1) => fx(({ burst, tone }) => { burst('lowpass', 900, .7, .14 * v, .004, .28, 0, 240); tone(420, 90, .12 * v, .16); });
    const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const tick = (dt) => { k.tick(dt); if (k.over) return; g.ft += dt; if (g.mode === 'aim' && keyT) g.charge = Math.min(1, g.charge + dt * 1.15); if (fly) step(dt); if (g.pop != null) { g.pop += dt; const u = g.pop; g.stone = [ME[0] + .5 * u, 1.72 + 2.6 * u - 4.9 * u * u, ME[2] - .1 - .6 * u]; if (g.stone[1] < .08) { g.pop = null; g.gone = true; fx(({ tone }) => tone(240, 150, .09, .06, 0, 'triangle')); } } V.frame(dt, g); };
    /** 石頭照著 hops 飛：每段拋物線，落點有漣漪、聲音、一點點停頓 */
    function step(dt) {
      const f = fly; if (f.stop > 0) { f.stop -= dt; return; } const q = f.P.hops[f.i]; if (!q) return; f.t += dt; const u = Math.min(1, f.t / q.t), a = f.from; g.sky = f.P.gag === 'sky' && f.i === 1; g.back = !!q.hit; if (g.sky) num.textContent = '';
      if (f.fish && u > .02) { V.fish(1, 0); f.fish = false; }
      const h0 = f.i ? 0 : HAND[1], end = q.hit ? 1.55 : 0; g.stone[0] = a[0] + (q.x - a[0]) * u; g.stone[2] = a[2] + (q.z - a[2]) * u; g.stone[1] = h0 + (end - h0) * u + Math.sin(u * PI) * q.up * (f.i ? 1 : .4) + .03; if (u < 1) return;
      f.i++; f.t = 0; f.from = [q.x, 0, q.z]; const last = f.i >= f.P.hops.length;
      if (q.hit) { V.duck(); g.pop = 0; fx(({ tone, burst }) => { tone(880, 420, .16, .1, 0, 'square'); tone(180, 80, .22, .16); burst('highpass', 1800, .7, .08, .002, .05); }); navigator.vibrate?.(50); f.done(); fly = null; return; }
      if (q.bank) { g.gone = true; fx(({ tone, burst }) => { tone(260, 110, .16, .1, 0, 'triangle'); burst('bandpass', 1400, .7, .12, .01, .3, .05); }); f.done(); fly = null; return; }
      const sunk = last && f.P.gag !== 'super'; if (f.P.n) { const n = Math.min(f.i, f.P.n); if (n > f.n) count(f.n = n); }
      V.ring(q.x, q.z, sunk ? 1.3 : clamp(.5 + q.up * .5, .5, 1.1)); V.sp.burst(q.x, .02, q.z, sunk ? 10 : 6, sunk ? 1.7 : 1 + q.up * .5, .035, 0, -.5);
      const m = SCALE[Math.min(f.i - 1, 10)] + (f.i > 11 ? (f.i % 3) * 2 : 0); fx(({ tone, burst }) => { burst('bandpass', 1500, 1, .08, .002, .07); tone(330 * 2 ** (m / 12), 330 * 2 ** (m / 12) * 1.01, .07, .22, 0, 'triangle'); });
      if (f.i === 1 && !calm) f.stop = .05; if (f.P.gag === 'catch' && f.i === 2) { V.fishAt(q.x, q.z); f.from = [clamp(q.x, -2.8, 2.8), 0, q.z - .2]; V.draw(1, '退貨'); V.fish(1, 1); f.fish = true; f.stop = 1.250; fx(({ tone }) => tone(300, 620, .08, .14, .15)); k.say('算數魚', '這顆我們不收。', 2); }
      if (last) { if (f.P.gag === 'super') { g.gone = true; f.done(); fly = null; return; } g.hold = true; f.done(); fly = null; }
    }
    const throwIt = (p, a) => { if (g.mode !== 'aim') return; const P = plan(STONES[g.kind][0], clamp(p, 0, 1), clamp(a, -1, 1), rng, used); g.mode = 'fly'; g.ft = 0; keyT = 0; held = null; fx(({ burst }) => burst('bandpass', 700, .8, .12, .03, .22, 0, 2600)); g.release?.(P); };
    if (st) st.onFrame(tick); else un = loop(tick);
    /* 往上滑：看放手前 0.1 秒的速度與方向 */
    k.on(host, 'pointerdown', (e) => { if (g.mode !== 'aim' || e.target.closest('button') || e.button > 0) return; try { host.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ } held = { id: e.pointerId, y0: e.clientY, x0: e.clientX, low: e.clientY, pts: [[e.timeStamp, e.clientX, e.clientY]] }; });
    k.on(host, 'pointermove', (e) => { if (!held || e.pointerId !== held.id) return; held.pts.push([e.timeStamp, e.clientX, e.clientY]); held.low = Math.max(held.low, e.clientY); g.charge = clamp(.25 + (held.low - held.y0) / 160, .25, 1); });
    const up = (e) => { if (!held || e.pointerId !== held.id) return; const c = held, t1 = e.timeStamp, a = c.pts.filter((q) => t1 - q[0] < 110)[0] || c.pts[c.pts.length - 1], dt = Math.max(16, t1 - a[0]) / 1000, dx = e.clientX - a[1], dy = a[2] - e.clientY; held = null; const v = Math.hypot(dx, dy) / dt / Math.min(900, host.clientHeight); g.charge = 0; if (e.type === 'pointercancel') return; if (dy < 12 || c.low - e.clientY < 30) { k.say('你', '往上滑，石頭就會出去。', 1.800); return; } throwIt(clamp(.12 + v * .3, .1, 1), Math.atan2(dx, dy)); };
    k.on(host, 'pointerup', up); k.on(host, 'pointercancel', up);
    const go = h('button', { type: 'button', class: 'btn pl-skip-go' }, '按住，放開就丟'), start = () => { if (g.mode === 'aim' && !keyT) { keyT = 1; g.charge = 0; } }, rel = () => { if (!keyT) return; const p = g.charge; keyT = 0; throwIt(p, (rng() - .5) * .16); };
    k.on(go, 'pointerdown', (e) => { e.stopPropagation(); start(); }); k.on(window, 'pointerup', rel); k.on(window, 'pointercancel', () => { keyT = 0; g.charge = 0; }); k.on(window, 'blur', () => { keyT = 0; g.charge = 0; });
    k.on(window, 'keydown', (e) => { if (/^(Space|Enter|ArrowUp)$/.test(e.code) && g.mode === 'aim') { e.preventDefault(); if (!e.repeat) start(); } else if (/^Digit[1-3]$/.test(e.code)) k.root.querySelectorAll('.pl-skip-row button')[e.code[5] - 1]?.click(); }); k.on(window, 'keyup', (e) => { if (/^(Space|Enter|ArrowUp)$/.test(e.code)) { if (keyT) e.preventDefault(); rel(); } });

    await k.wait(.1); host.dispatchEvent(new Event('ready')); await k.wait(.3);
    for (let r = 0; r < 3; r++) {
      /* 選石頭 */
      Object.assign(g, { mode: 'pick', kind: null, gone: false, pop: null, hold: false, sky: false, back: false, charge: 0 }); k.say('你', ['先挑一顆順手的。', '再一顆。剛剛是熱身。', '最後一顆。認真了。'][r], 2.600);
      const row = h('div', { class: 'pl-skip-row' }), choice = new Promise((ok) => STONES.forEach(([, n, d], i) => row.append(h('button', { type: 'button', onclick: () => { sound.tap(); ok(i); } }, h('span', {}, n, h('small', {}, d)))))); k.root.append(row);
      const place = () => { const o = host.getBoundingClientRect(); g.box = [...row.children].map((b) => { const q = b.getBoundingClientRect(); return [q.left - o.left + q.width / 2, q.top - o.top + 38]; }); }; await k.wait(.4); place(); k.on(window, 'resize', () => { if (row.isConnected) place(); });
      g.kind = await Promise.race([choice, k.quit]); g.box = null; row.remove(); g.mode = 'aim'; g.charge = 0; if (g.kind === 2) k.say('你', '……它剛剛是不是動了一下。', 2.200);
      const tip = r ? null : h('div', { html: '<svg class="pl-skip-up" viewBox="0 0 54 120" aria-hidden="true"><path d="M27 112V12M9 32L27 10l18 22"/></svg>' }); if (tip) { k.root.append(tip); k.say('你', '往上滑，丟出去。', 2.600); } k.root.append(go);
      /* 丟 */
      const P = await Promise.race([new Promise((ok) => { g.release = ok; }), k.quit]); tip?.remove(); go.remove(); num.textContent = ''; k.root.append(num); await k.wait(calm ? .05 : .13);
      await Promise.race([new Promise((done) => { fly = { P, i: 0, t: 0, n: 0, stop: 0, from: [...HAND], done }; }), k.quit]);
      const e = P.hops[P.hops.length - 1], n = P.n; let fz = e.z - .3, fxx = e.x;
      if (g.hold) { await k.wait(.45); g.hold = false; g.gone = true; plop(P.gag === 'sky' ? 1.8 : 1); V.ring(e.x, e.z, P.gag === 'sky' ? 2 : 1); if (P.gag === 'sky') { V.sp.crown(e.x, e.z, 1.2); V.sp.burst(e.x, 0, e.z, 36, 3, .07); } else V.sp.burst(e.x, 0, e.z, 9, 1.3, .04); }
      if (P.gag === 'super') { k.say('你', '……？', 1.600); await k.wait(.9); fx(({ tone }) => { tone(1568, 1568, .05, .7); tone(2093, 2093, .03, .9, .12); }); await k.wait(.6); fz = -34; fxx = 0; }
      if (P.gag === 'back' || P.gag === 'catch') { await k.wait(.2); const c = V.snap(); await k.wait(.6); if (rank < 2) { photo = c; rank = 2; } k.say('你', P.gag === 'back' ? '它回來了。' : '還附退貨服務。', 1.600); await k.wait(.9); fz = -5; fxx = -1; }
      /* 評分 */
      await k.wait(.35); num.remove(); g.mode = 'judge'; V.fishAt(fxx, fz); st?.setInset(0); const S = judge(P, n, r === 2, rng); S.cards.forEach((c, i) => V.draw(i, S.oops && i === 2 ? '4' : c)); await k.wait(.55); k.hush();
      const px = clamp(fxx, -2.8, 2.8);
      for (let i = 0; i < 3; i++) {
        V.fish(i, 1, true); V.ring(px + (i - 1) * .95, fz, .5); V.sp.burst(px + (i - 1) * .95, 0, fz + .1, 7, 1.1, .035); fx(({ tone }) => { tone(220 + i * 40, 460 + i * 60, .07, .12); tone(420, 300, .03, .08, .14, 'triangle'); }); await k.wait(.3); k.say(FISH[i], S.lines[i], 9); fx(({ tone }) => tone(700, 650, .035, .06, 0, 'square'));
        await k.wait(.55 + S.lines[i].length * .085); V.fish(i, 1, false);
      }
      const sc = P.gag === 'super' ? 5 : P.gag ? 1 : n >= 9 ? 1.500 : 0; if (S.oops) { V.flip(2); await k.wait(.2); V.draw(2, '3'); k.say(FISH[2], '拿錯了。三分。', 2.200); fx(({ tone }) => tone(400, 200, .06, .2, 0, 'triangle')); await k.wait(.5); }
      if (sc > rank) { photo = V.snap(); rank = sc; } await k.wait(.8); for (let i = 0; i < 3; i++) { V.fish(i, 0); if (i < 2) await k.wait(.08); } plop(.5); k.hush(); await k.wait(.35); log.push({ n, gag: P.gag, kind: g.kind });
    }
    const best = Math.max(...log.map((q) => q.n)), sum = log.reduce((a, q) => a + q.n, 0), pot = log.filter((q) => q.kind === 2).length, has = (x) => log.some((q) => q.gag === x), R = (title, line) => ({ title, line });
    const res = has('super') ? R('馬鈴薯投手', '三條魚討論過了，那真的不是石頭。') : pot === 3 ? R('堅持只丟馬鈴薯的人', '魚說：建議你直接拿去煮。') : has('back') || has('catch') ? R('被石頭退貨的人', '石頭跟你說，它比較想待在岸上。') : best >= 10 ? R('水面上的房東', '你踩過的每一家，魚都來抗議了。') : best >= 6 ? R('三條魚勉強點頭的人', '牠們平常不點頭。是水在晃。') : best >= 3 ? R('漣漪批發商', '彈是沒彈幾下，圈圈倒是很多。') : R('專業投石入水', '水有接到。這點沒有爭議。');
    return { ...res, stats: `最多彈 ${best} 下，三顆共 ${sum} 下`, photo };
  }, () => { un?.(); V ? V.close() : st?.close(); });
}
