// 北勢溪立槳。sim 只算「發生什麼事」，view3D／viewFlat 只負責畫，所以手繪版玩法一樣。
// 下面 export 的小工具，打水漂（skip.js）也在用。
import { h } from '../ui.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sg = (v) => v < 0 ? -1 : 1;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const QUIT = Symbol('quit');
export const wave = (x, z, t) => .03 * Math.sin(z * .9 + t * 1.5) + .02 * Math.sin(x * 1.3 - t * 1.1);

/* ---------- 共用：版面 ---------- */
const CSS = `.pl-w{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.pl-w canvas.pl-fl{position:absolute;inset:0;width:100%;height:100%}
.pl-say{position:absolute;z-index:4;left:12px;top:calc(12px + var(--st));max-width:min(430px,calc(100% - 100px));padding:7px 18px 10px;background:var(--paper) var(--tex);border-radius:7px 12px 6px 13px;box-shadow:0 2px 6px #2b2d3333;font:21px/1.4 var(--hand);opacity:0;transform:translateY(-8px) rotate(-.6deg);transition:opacity .16s,transform .28s var(--out);pointer-events:none;text-wrap:pretty}
.pl-say.on{opacity:1;transform:rotate(-.6deg)}.pl-say b{display:block;font:17px/1.3 var(--hand);color:var(--brick)}
.pl-w .talk{z-index:6}.pl-w .talk .say{min-height:0;margin-bottom:4px}
.pl-flash{position:absolute;inset:0;z-index:7;background:#fffdf6;opacity:0;pointer-events:none}.pl-flash.on{animation:pl-fl .5s ease-out}@keyframes pl-fl{0%{opacity:.95}100%{opacity:0}}
.pl-pola{position:absolute;z-index:5;right:14px;top:calc(82px + var(--st));width:min(44%,210px);padding:7px 7px 26px;background:#fffdf6;box-shadow:0 3px 10px #2b2d3355;transform:rotate(4deg);animation:pl-po .55s cubic-bezier(.2,1.5,.4,1);transition:opacity .3s,transform .3s;pointer-events:none}.pl-pola canvas{display:block;width:100%}.pl-pola.off{opacity:0;transform:rotate(8deg) translateY(-14px)}
@keyframes pl-po{from{transform:rotate(-14deg) translateY(60px) scale(.7);opacity:0}}
.pl-drop{position:absolute;z-index:3;border-radius:50% 48% 54% 46%;background:radial-gradient(circle at 36% 30%,#ffffffd0,#e8f5f655 34%,#b9dbe022 70%,#4f7a8366);animation:pl-dr 1.7s ease-in forwards;pointer-events:none}@keyframes pl-dr{0%{transform:scale(.2)}8%{transform:scale(1.15)}14%,45%{transform:none;opacity:1}100%{transform:translateY(70px) scaleY(1.5);opacity:0}}`;
function css(id, text) { if (!document.getElementById(id)) document.head.append(Object.assign(document.createElement('style'), { id, textContent: text })); }

/** 每個遊戲開一份：會停的時鐘、講話條、離開時一次收乾淨 */
export function kit(host, id, style, sound, calm) {
  css('pl-css', CSS); css('pl-css-' + id, style);
  const root = h('div', { class: 'pl-w pl-' + id }), ac = new AbortController(), jobs = new Set(); let sayT = 0, stopQ; host.append(root);
  const say = h('div', { class: 'pl-say', role: 'status' }); root.append(say);
  const quit = new Promise((_, no) => { stopQ = no; }); quit.catch(() => {});
  const k = {
    root, over: false, quit, el: h, h,
    on: (t, e, f, o = {}) => t.addEventListener(e, f, { ...o, signal: ac.signal }),
    tick(dt) { if (sayT > 0 && (sayT -= dt) <= 0) say.classList.remove('on'); for (const j of [...jobs]) if ((j.t -= dt) <= 0 && (!j.f || j.f())) { jobs.delete(j); j.ok(); } },
    wait: (t, f) => k.over ? Promise.reject(QUIT) : new Promise((ok, no) => jobs.add({ t, f, ok, no })),
    until: (f) => k.wait(0, f),
    say(who, text, sec) { sayT = sec || 1.3 + text.length * .13; say.replaceChildren(h('b', {}, who), text); say.classList.add('on'); },
    hush() { sayT = 0; say.classList.remove('on'); },
    /** 下方紙條：一句話加選項，回傳選到第幾個 */
    ask(who, text, opts, onH) {
      return new Promise((ok, no) => {
        quit.catch(no); const box = h('section', { class: 'talk', 'aria-live': 'polite' }, h('p', { class: 'who' }, who), h('p', { class: 'say ink' }, text), h('ul', { class: 'opts' }, opts.map((o, i) => h('li', {}, h('button', { type: 'button', onclick: () => { sound.tap(); box.remove(); ok(i); } }, o)))));
        root.append(box); onH?.(box.offsetHeight); box.querySelector('button').focus({ preventScroll: true, focusVisible: false });
      });
    },
    flash() { const f = h('div', { class: 'pl-flash on' }); root.append(f); setTimeout(() => f.remove(), 600); sound.fx(({ burst, tone }) => { burst('highpass', 4200, 1, .09, .002, .04); burst('highpass', 3000, 1, .07, .002, .05, .09); tone(1900, 1500, .02, .04, .09, 'square'); }); },
    pola(c) { const e = h('div', { class: 'pl-pola' }), d = document.createElement('canvas'); d.width = 420; d.height = 315; d.getContext('2d').drawImage(c, 0, 0, 420, 315); e.append(d); root.append(e); setTimeout(() => e.classList.add('off'), 2300); setTimeout(() => e.remove(), 2700); },
    drops(n) { for (let i = 0; i < n; i++) { const s = 9 + Math.random() * 26, d = h('i', { class: 'pl-drop', style: `width:${s}px;height:${s * 1.1}px;left:${Math.random() * 94}%;top:${8 + Math.random() * 66}%;animation-delay:${Math.random() * .45}s` }); root.append(d); setTimeout(() => d.remove(), 2300); } },
    stop() { if (k.over) return; k.over = true; stopQ(QUIT); for (const j of jobs) j.no(QUIT); jobs.clear(); },
    end() { k.over = true; ac.abort(); jobs.clear(); root.remove(); },
  };
  k.on(host, 'quit', k.stop);
  return k;
}
/** 跑一個遊戲：按離開就回 null，其他錯誤照丟，最後一定收乾淨 */
export async function guard(k, run, close) { try { return await run(); } catch (e) { if (e === QUIT) return null; throw e; } finally { close(); k.end(); } }
/** 沒有 3D 時自己跑的時鐘，切到背景會停 */
export function loop(f) { let id, last = 0; const t = (now) => { id = requestAnimationFrame(t); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; f(dt); }; id = requestAnimationFrame(t); return () => cancelAnimationFrame(id); }

/* ---------- 共用：水面、水花 ---------- */
export function water(T, root) {
  const N = 12, U = { uT: { value: 0 }, uR: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, 9, 0)) } }, maps = []; let i = 0;
  const node = root.getObjectByName('water');
  node?.traverse((o) => {
    if (!o.isMesh || o.userData.ink) return; const m = o.material = o.material.clone(); m.transparent = false; m.depthWrite = true; m.polygonOffset = false;
    for (const s of ['map', 'emissiveMap']) if (m[s]) { m[s] = m[s].clone(); m[s].wrapS = m[s].wrapT = T.RepeatWrapping; maps.push(m[s]); }
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec2 vW;').replace('#include <project_vertex>', `#include <project_vertex>
vW=(modelMatrix*vec4(transformed,1.)).xz;float wh=.03*sin(vW.y*.9+uT*1.5)+.02*sin(vW.x*1.3-uT*1.1);mvPosition.xyz+=(viewMatrix*vec4(0.,wh,0.,0.)).xyz;gl_Position=projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT;uniform vec4 uR[${N}];varying vec2 vW;`).replace('#include <map_fragment>', `#include <map_fragment>
float q=sin(vW.x*2.1+sin(vW.y*.55+uT*.5)*2.2)*sin(vW.y*1.25+uT*1.1+sin(vW.x*.8)*1.6);float li=smoothstep(.86,.97,q)*.32;
for(int i=0;i<${N};i++){vec4 r=uR[i];if(r.w<=0.)continue;float d=length(vW-r.xy),a=1.-r.z/2.2,w=.05+.05*r.w;li=max(li,a*min(1.,r.w)*max(smoothstep(w,w*.35,abs(d-r.z*(.8+.5*r.w))),.6*smoothstep(w,w*.35,abs(d-r.z*(.42+.26*r.w)))));}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.99,.97),li);`);
    };
    m.customProgramCacheKey = () => 'pl-water';
  });
  return {
    ring(x, z, w = 1) { U.uR.value[i++ % N].set(x, z, 0, w); },
    step(dt) { U.uT.value += dt; for (const m of maps) { m.offset.y = (m.offset.y + dt * .035) % 1; m.offset.x = Math.sin(U.uT.value * .3) * .012; } for (const r of U.uR.value) if (r.w > 0 && (r.z += dt) > 2.2) r.w = 0; },
    get t() { return U.uT.value; }, dispose() { maps.forEach((m) => m.dispose()); node?.traverse((o) => { if (o.isMesh && !o.userData.ink) o.material.dispose(); }); },
  };
}
export function splash(T, scene) {
  const N = 90, geo = new T.IcosahedronGeometry(1, 1), mat = new T.MeshBasicMaterial({ color: '#f3faf7' }), im = new T.InstancedMesh(geo, mat, N), M = new T.Matrix4().makeScale(0, 0, 0), P = Array.from({ length: N }, () => ({ s: 0 })); let i = 0; im.frustumCulled = false;
  for (let j = 0; j < N; j++) im.setMatrixAt(j, M); scene.add(im);
  const cg = new T.CylinderGeometry(1, .55, 1, 22, 1, true).translate(0, .5, 0), a = cg.attributes.position; for (let j = 0; j < a.count; j++) if (a.getY(j) > .5 && j % 2) a.setY(j, .7);
  const cm = new T.MeshBasicMaterial({ color: '#f3faf7', side: T.DoubleSide, transparent: true, opacity: .8 }), crown = new T.Mesh(cg, cm); crown.visible = false; scene.add(crown); let ct = 9, cs = 1;
  return {
    burst(x, y, z, n, p = 1, size = .05, dx = 0, dz = 0) { for (let j = 0; j < n; j++) { const q = P[i++ % N], b = Math.random() * 6.3, r = Math.random() * p; q.x = x; q.y = y; q.z = z; q.vx = Math.cos(b) * r + dx; q.vz = Math.sin(b) * r + dz; q.vy = p * (1 + Math.random() * 1.2); q.s = size * (.5 + Math.random()); } },
    crown(x, z, s = 1) { crown.position.set(x, 0, z); ct = 0; cs = s; },
    step(dt) {
      let any = false; for (let j = 0; j < N; j++) { const q = P[j]; if (!q.s) continue; any = true; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < -.05) q.s = 0; im.setMatrixAt(j, M.makeScale(q.s, q.s, q.s).setPosition(q.x, q.y, q.z)); } im.visible = any; im.instanceMatrix.needsUpdate = true;
      ct += dt; const u = ct / .75; crown.visible = u < 1; if (u < 1) { const e = 1 - (1 - u) ** 3; crown.scale.set(cs * (.35 + e * .75), Math.max(.01, cs * 1.1 * Math.sin(Math.min(1, u * 1.15) * PI)), cs * (.35 + e * .75)); cm.opacity = .8 * (1 - u * u); }
    },
    dispose() { geo.dispose(); mat.dispose(); cg.dispose(); cm.dispose(); im.dispose(); },
  };
}
/** 複製一個零件，歸零到自己的原點 */
export function take(root, name) { const o = root.getObjectByName(name); if (!o) throw Error('缺素材 ' + name); const c = o.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; return c; }
export function joints(g, n) { const J = {}; for (const j of ['head', 'body', 'arm_L', 'arm_R', 'leg_L', 'leg_R', 'tail']) J[j] = g.getObjectByName(n + '_' + j); return J; }
/** 白鷺鷥的翅膀：open 0 收著貼身、1 攤平，flap 上下拍的角度 */
export function wings(g) { const L = g.getObjectByName('egret_wing_L'), R = g.getObjectByName('egret_wing_R'); for (const w of [L, R]) w.rotation.order = 'ZYX'; return (open, flap) => { L.rotation.set(-open * PI / 2 * .9, -open * PI / 2, open * flap); R.rotation.set(-open * PI / 2 * .9, open * PI / 2, -open * flap); L.scale.setScalar(1 + open * .5); R.scale.setScalar(1 + open * .5); }; }
/** 手臂指向某個世界座標 */
export function reach(T, arm, p, q = new T.Quaternion()) { const v = arm.parent.worldToLocal(p.clone()).sub(arm.position).normalize(); return q.setFromUnitVectors(new T.Vector3(0, -1, 0), v); }

/* ---------- 共用：手繪版的畫布 ---------- */
const pics = {}; export const pic = (n) => pics[n] ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[n]; ok(null); }; i.src = new URL('../../fallback/play/' + n + '.webp', import.meta.url).href; });
export function flat(root) {
  const c = h('canvas', { class: 'pl-fl' }), x = c.getContext('2d'); root.prepend(c); let W = 1, H = 1;
  const f = {
    c, x, get W() { return W; }, get H() { return H; }, cam: { x: 0, y: 2.6, z: 5, hor: .42 },
    begin() { const d = Math.min(2, devicePixelRatio || 1), w = root.clientWidth, g = root.clientHeight; if (w !== W || g !== H || c.width !== Math.round(w * d)) { W = w; H = g; c.width = Math.round(w * d); c.height = Math.round(g * d); } x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = x.lineJoin = 'round'; },
    /** 世界座標 → 畫面：[x, y, 1 公尺幾 px]，在鏡頭後面回 null */
    p(a, b, z) { const d = f.cam.z - z; if (d < .6) return null; const s = H * .78 / d; return [W / 2 + (a - f.cam.x) * s, H * f.cam.hor + (f.cam.y - b) * s, s]; },
    /** 背景：圖的地平線對到鏡頭地平線 */
    back(img, t, hor = .42, zoom = 1) {
      if (img) { const k = Math.max(W / img.width, H * f.cam.hor / (img.height * hor), H * (1 - f.cam.hor) / (img.height * (1 - hor))) * zoom, w = img.width * k, g = img.height * k; x.drawImage(img, (W - w) / 2, H * f.cam.hor - g * hor, w, g); } else { x.fillStyle = '#cfe0e6'; x.fillRect(0, 0, W, H); x.fillStyle = '#8fb6b0'; x.fillRect(0, H * f.cam.hor, W, H); }
      x.strokeStyle = '#ffffff99'; for (let i = 0; i < 26; i++) { const z = -i * 1.7 - ((-f.cam.z * 1) % 1.7) + f.cam.z - 1.2, n = Math.round((z) / 1.7), a = Math.sin(n * 12.9) * 4.2, q = f.p(a + Math.sin(t + n) * .15, 0, z); if (!q) continue; x.lineWidth = Math.min(4, q[2] * .03); x.beginPath(); x.moveTo(q[0] - q[2] * .3, q[1]); x.quadraticCurveTo(q[0], q[1] - q[2] * .05, q[0] + q[2] * .3, q[1]); x.stroke(); }
    },
    ring(a, z, age, w = 1) { const q = f.p(a, 0, z); if (!q || age > 1.6) return; x.strokeStyle = `rgba(255,255,255,${.9 * (1 - age / 1.6)})`; x.lineWidth = Math.max(1.2, q[2] * .03); for (const m of [1, .5]) { x.beginPath(); x.ellipse(q[0], q[1], q[2] * age * w * m, q[2] * age * w * m * .3, 0, 0, 7); x.stroke(); } },
    blob(a, b, z, r, col, sq = .7) { const q = f.p(a, b, z); if (!q) return; x.fillStyle = col; x.strokeStyle = '#3a3a3c'; x.lineWidth = Math.max(1, q[2] * .02); x.beginPath(); x.ellipse(q[0], q[1], q[2] * r, q[2] * r * sq, 0, 0, 7); x.fill(); x.stroke(); },
    fish(q, up, card, look = 0) {   // 呆臉魚：從水裡直直探出來，舉牌
      const [X, Y, s] = q; x.save(); x.beginPath(); x.rect(0, 0, W, Y); x.clip(); x.translate(X, Y + (1 - up) * s * .75); x.strokeStyle = '#3a3a3c'; x.lineWidth = Math.max(1.4, s * .018);
      if (card) { x.save(); x.translate(s * .3, -s * .5); x.rotate(.08); x.beginPath(); x.moveTo(0, s * .3); x.lineTo(0, 0); x.stroke(); x.fillStyle = '#fffdf6'; x.fillRect(-s * .2, -s * .3, s * .4, s * .3); x.strokeRect(-s * .2, -s * .3, s * .4, s * .3); x.fillStyle = '#a5432c'; x.font = `${s * (card.length > 2 ? .15 : .22)}px Iansui,"Klee One","Kaiti TC",cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(card, 0, -s * .14); x.restore(); }
      x.fillStyle = '#8aa7a8'; x.beginPath(); x.ellipse(0, -s * .18, s * .17, s * .36, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#eef1e6'; x.beginPath(); x.ellipse(0, -s * .08, s * .1, s * .24, 0, 0, 7); x.fill();
      for (const m of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(m * s * .1, -s * .36, s * .055, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2b2d33'; x.beginPath(); x.arc(m * s * .1 + look * s * .02, -s * .36, s * .022, 0, 7); x.fill(); } x.beginPath(); x.ellipse(0, -s * .24, s * .035, s * .025, 0, 0, 7); x.fill(); x.restore();
    },
    egret(q, flap, look = 0) {
      const [X, Y, s0] = q, s = s0 * 1.1; x.save(); x.translate(X, Y); x.strokeStyle = '#3a3a3c'; x.lineWidth = Math.max(1.2, s * .018); x.fillStyle = '#fffef8'; x.beginPath(); x.moveTo(-s * .03, -s * .3); x.lineTo(-s * .03, 0); x.moveTo(s * .04, -s * .3); x.lineTo(s * .04, 0); x.stroke();
      if (flap != null) for (const m of [-1, 1]) { x.beginPath(); x.moveTo(0, -s * .42); x.quadraticCurveTo(m * s * .3, -s * (.5 + flap * .3), m * s * .62, -s * (.42 + flap * .34)); x.quadraticCurveTo(m * s * .3, -s * .28, 0, -s * .3); x.fill(); x.stroke(); }
      x.beginPath(); x.ellipse(0, -s * .38, s * .2, s * .12, -.3, 0, 7); x.fill(); x.stroke(); x.lineWidth = s * .07; x.strokeStyle = '#3a3a3c'; const nk = () => { x.beginPath(); x.moveTo(-s * .12, -s * .42); x.bezierCurveTo(-s * .3, -s * .62, -s * .02, -s * .62, -s * .14, -s * .8); x.stroke(); }; nk(); x.lineWidth = s * .045; x.strokeStyle = '#fffef8'; nk();
      x.strokeStyle = '#3a3a3c'; x.lineWidth = Math.max(1.2, s * .018); x.translate(-s * .14, -s * .82); x.rotate(look); x.fillStyle = '#e0a83a'; x.beginPath(); x.moveTo(0, -s * .03); x.lineTo(-s * .26, s * .02); x.lineTo(0, s * .03); x.fill(); x.stroke(); x.fillStyle = '#fffef8'; x.beginPath(); x.arc(0, 0, s * .065, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2b2d33'; x.beginPath(); x.arc(-s * .015, -s * .01, s * .014, 0, 7); x.fill(); x.restore();
    },
    snap() { const o = document.createElement('canvas'); o.width = 960; o.height = 720; const k = Math.max(960 / c.width, 720 / c.height), w = 960 / k, g = 720 / k; o.getContext('2d').drawImage(c, (c.width - w) / 2, (c.height - g) * .55, w, g, 0, 0, 960, 720); return o; },
  };
  return f;
}

/* ================= 立槳：規則 ================= */
const BEACH = [-6.1, .06, 1.15], END = -80, BIRD = [1.55, -45], ROCKS = [[.75, -13, .55], [-1.05, -20.5, .65], [1.6, -31, .6], [-.55, -56, .6], [1.5, -62.500, .55]];
const FT = { splash: .5, up: 1.2, climb: 2.75, end: 3.25 };       // 落水時間表（秒）
function makeSim(dog, rng, ev) {
  const s = {
    t: 0, x: -2.4, z: -1.500, a: 0, av: 0, v: 0, th: 0, om: 0, last: 0, run: 0, tap: -9, side: 0, grace: 3, live: false, falls: 0, bumps: 0, saves: 0, fall: null, time: 0, danger: false,
    dog: dog ? { x: 0, look: 0, t: 0, shake: 0 } : null, eg: { m: 'stand', p: [BIRD[0], .5, BIRD[1]], t: 0, fear: 0, flap: 0 }, co: { m: 'off', x: -2.6, z: 9, t: 0 }, by: null, fj: null, done: new Set(),
    /** 頭頂在哪裡（白鷺鷥要停的地方） */
    top() { const f = s.fall; if (f) return f.t < FT.up ? [s.x + f.side * .8, 2.9, s.z] : f.t < FT.climb ? [s.x + f.side * 1.3, .44, s.z + .25] : [s.x, 1.8, s.z + .25]; return [s.x + Math.sin(s.th) * 1.76, .12 + Math.cos(s.th) * 1.69, s.z + .25]; },
    kick(q) { s.om += q * (s.grace > 0 ? .25 : 1) * Math.max(.5, 1 - s.falls * .08); },   // 掉越多次，溪越溫柔
    stroke(d) {
      if (!s.live || s.fall || s.t - s.tap < .13) return false; const gap = s.t - s.tap; s.run = d === s.last ? s.run + 1 : 0; s.last = d; s.tap = s.t; s.side = d;
      s.v = Math.max(s.v, Math.min(2, s.v + .5)); s.av += -d * (.3 + .2 * Math.min(3, s.run));
      if (s.th * d < 0 && Math.abs(s.th) > .28) { const save = s.danger; s.om = s.om * .25 + d * (save ? 2.1 : 1.1); if (save) { s.saves++; ev('save'); } } else s.om += d * ((s.run ? .75 + .3 * Math.min(4, s.run) * Math.max(.3, 1 - s.falls * .1) : .5) + (gap < .3 ? .9 : 0));
      ev('stroke', d); return true;
    },
    drop() { if (s.fall) return; s.falls++; s.fall = { t: 0, side: sg(s.th), hit: false, up: false, shake: false }; s.danger = false; s.v *= .3; if (s.dog) s.dog.look = 0; ev('fall'); },
    step(dt) {
      s.t += dt; if (s.live) s.time += dt; s.grace -= dt; const f = s.fall;
      if (f) {
        f.t += dt * (s.falls > 3 ? 1.35 : 1); s.v = damp(s.v, 0, 2, dt); s.th = damp(s.th, 0, 6, dt); s.om = 0;
        if (!f.hit && f.t > FT.splash) { f.hit = true; ev('splash', f.side); } if (!f.up && f.t > FT.up) { f.up = true; ev('head', f.side); } if (s.dog && !f.shake && f.t > 1.95) { f.shake = true; s.dog.shake = .8; ev('shake'); }
        if (f.t > FT.end) { s.fall = null; s.grace = 2.4; s.th = 0; s.om = f.side * 1.1; s.run = 0; s.last = 0; s.a = s.av = 0; s.x *= .7; if (s.falls > 3) s.v = Math.min(5.5, 2.6 + (s.falls - 4) * .6); ev('back'); }
      } else {
        const A = Math.abs(s.th); let acc = -7 * s.th * (1 - (A / .62) ** 2); if (acc * s.th > 0) acc = clamp(acc, -1.25, 1.25);
        if (s.dog?.look) acc += s.dog.look * 2.1 * (s.grace > 0 ? .3 : 1); s.om += acc * dt; s.om *= Math.exp(-1.9 * dt); s.th += s.om * dt;
        const d = Math.abs(s.th) > .56; if (d && !s.danger) ev('danger'); s.danger = d; if (Math.abs(s.th) > 1.05) s.live ? s.drop() : (s.th = sg(s.th) * 1.0, s.om = -sg(s.th) * 2.4);
      }
      s.v *= Math.exp(-.6 * dt); if (s.live && !f) s.v = Math.max(s.v, Math.min(1.1, .32 + s.falls * .13));
      s.a += s.av * dt * Math.min(1, .35 + s.v); s.av = damp(s.av, -s.a * .45, 1.7, dt); s.a = clamp(s.a, -1.1, 1.1); s.x += Math.sin(s.a) * s.v * dt + (s.live ? -s.x * .045 * dt : 0); s.z -= Math.cos(s.a) * s.v * dt;
      if (Math.abs(s.x) > 4.3) { s.x = sg(s.x) * 4.3; if (s.a * s.x > 0) { s.a *= -.35; s.av = 0; s.kick(sg(s.x) * 1.5); s.v *= .5; ev('bank'); } }
      if (!f) for (const r of ROCKS) { const dx = s.x - r[0], dz = s.z - r[1], e = r[2] + .5 + Math.min(.55, Math.abs(dz) * .55), D = Math.hypot(dx, dz * .7); if (D < e) { const n = sg(dx || 1); s.x += n * (e - D + .04); s.a = n * .3; s.av = 0; if (s.t - (r.t || -9) > 1.6) { r.t = s.t; s.v *= .25; s.bumps++; s.kick(-n * 2.7); ev('rock', r); } } }
      if (s.dog) { const g = s.dog; g.x = damp(g.x, g.look * .34, 7, dt); g.shake = Math.max(0, g.shake - dt); if (g.look && (g.t -= dt) <= 0) { g.look = 0; ev('dogback'); } }
      things(dt); if (s.live && !f) script();
    },
  };
  ROCKS.forEach((r) => { r.t = -9; });
  const once = (k, z) => { if (s.z > z || s.done.has(k)) return false; s.done.add(k); return true; };
  function script() {
    if (once('tip', -7)) ev('tip');
    if (once('by', -23)) { s.by = { t: 0, side: -1 }; ev('by'); }
    if (once('g1', -28)) look(); if (once('slow', -35)) ev('slow'); if (once('pass', -50)) ev('passed');
    if (once('co', -51)) { s.co = { m: 'go', x: s.x > 0 ? s.x - 2.500 : s.x + 2.500, z: s.z + 7, t: 0 }; ev('coach'); }
    if (once('br', -65)) ev('bridge'); if (once('g2', -70.500)) look(); if (s.z < END) { s.live = false; ev('end'); }
  }
  function look() { if (s.dog) { s.dog.look = rng() < .5 ? -1 : 1; s.dog.t = 3.1; ev('look', s.dog.look); } else { s.fj = { t: 0, side: rng() < .5 ? -1 : 1 }; ev('fish', s.fj.side); } }
  function things(dt) {
    const e = s.eg, d = Math.hypot(s.x - e.p[0], s.z - e.p[2]); e.t += dt; s.near = e.m === 'stand' && s.live && !s.fall && s.z > BIRD[1] - 3.500 && d < 8.500 ? d : 0;
    if (e.m === 'stand') { if (d < 9) { e.fear = Math.max(0, e.fear + (s.v > 1.3 ? (s.v - 1.1) * (s.shot ? .5 : 1.3) : s.v < .95 ? -.5 : -.12) * dt); if (s.fall?.hit && d < 6) e.fear = 2; } if (e.fear > .9) { e.m = 'fly'; e.t = 0; e.from = [...e.p]; e.to = !s.fall && rng() < .7; ev('flee', e.to); } }
    else if (e.m === 'fly') { const u = Math.min(1, e.t / (e.to ? 1.7 : 3)), g = e.to ? s.top() : [e.from[0] + 9, 9, e.from[2] - 26], q = e.to ? smooth(0, 1, u) : u * u; for (let i = 0; i < 3; i++) e.p[i] = e.from[i] + (g[i] - e.from[i]) * q; if (e.to) e.p[1] += Math.sin(u * PI) * 1.300; e.flap = 1; if (u === 1 && !(e.to && s.fall)) { if (e.to) { e.m = 'head'; e.t = 0; s.kick(sg(s.om || 1) * .9); ev('head1'); } else e.m = 'gone'; } }
    else if (e.m === 'head') { const g = s.top(), k = s.fall ? 7 : 30; for (let i = 0; i < 3; i++) e.p[i] = damp(e.p[i], g[i], k, dt); e.flap = damp(e.flap, s.fall && s.fall.t < FT.up + .3 || Math.abs(s.th) > .5 ? 1 : 0, 8, dt); }
    if (s.by) { const b = s.by; b.t += dt; if (!b.hit && b.t > .95) { b.hit = true; s.kick(b.side * -1.8); ev('byhit'); } if (b.t > 2.400) s.by = null; }
    if (s.fj) { const j = s.fj; j.t += dt; if (!j.hit && j.t > .62) { j.hit = true; if (!s.fall) { s.kick(-j.side * 2.7); ev('slap'); } } if (j.t > 1.35) { s.fj = null; ev('plop', -j.side); } }
    const c = s.co; if (c.m === 'go') { c.t += dt; c.z -= 4.6 * dt; if (!c.hit && c.z < s.z - 1) { c.hit = true; ev('wake', sg(s.x - c.x)); } if (c.wave == null && c.hit) c.wave = .7; if (c.wave > 0 && (c.wave -= dt) <= 0) s.kick(sg(s.x - c.x) * 2.700); if (c.z < END - 4.500) { c.m = 'end'; c.z = END - 4.500; } c.x = damp(c.x, c.z < s.z - 5 ? 1.7 : c.x, .5, dt); }
  }
  return s;
}

/* ================= 立槳：3D ================= */
async function view3D(k, w, st, creek, props, pals) {
  const T = st.T, V = T.Vector3, sc = st.scene, still = st.still; sc.add(creek);
  const wt = water(T, creek), sp = splash(T, sc), root = new T.Group(), lean = new T.Group(); sc.add(root); root.add(take(props, 'sup_board')); lean.position.set(0, .12, .25); root.add(lean);
  const me = w.person('player'), J = joints(me, 'player'); me.rotation.y = PI; lean.add(me); { const v = take(props, 'vest_player'); me.add(v); me.updateMatrixWorld(true); J.body.attach(v); }
  const pad = take(props, 'paddle'); lean.add(pad);
  const hound = new T.Group(); const up = !!pals, dg = up ? take(pals, 'dog_up') : w.person('dog'), DJ = (n) => dg.getObjectByName('dog_up_' + n), dj = up ? { head: DJ('head'), tail: DJ('tail') } : joints(dg, 'dog'), ears = [DJ('ear_L'), DJ('ear_R')], legs = ['FL', 'BR', 'FR', 'BL'].map((n) => DJ('leg_' + n)), tongue = DJ('tongue'); const db = DJ('body'); let sit = 1; if (up) { const vest = take(pals, 'vest_dog_up'); vest.position.set(0, -.29, .14); db.add(vest); } else dg.add(take(props, 'vest_dog')); hound.add(dg); hound.position.set(0, .12, -.8); root.add(hound);
  const co = new T.Group(), cg = take(props, 'coach'), cj = joints(cg, 'coach'), cb = take(props, 'sup_board'), cp = take(props, 'paddle'); co.add(cg, cb, cp); sc.add(co); cp.position.set(.17, 1.0, .33); cp.rotation.z = -.04;
  const eg = take(props, 'egret'), eh = eg.getObjectByName('egret_head'), ew = wings(eg); eg.scale.setScalar(1.2); sc.add(eg); const perch = take(props, 'rock_b'); perch.position.set(BIRD[0], -.05, BIRD[1]); sc.add(perch);
  const fb = new T.Box3().setFromObject(perch); perch.scale.setScalar(.5 / Math.max(.2, fb.max.y - perch.position.y));
  const duck = take(props, 'egret'), dw = wings(duck); duck.visible = false; duck.scale.setScalar(.8); sc.add(duck);
  const fish = take(props, 'fish'); fish.getObjectByName('fish_arm')?.removeFromParent(); fish.visible = false; sc.add(fish);
  ROCKS.forEach((r, i) => { const o = take(props, 'rock_' + 'abc'[i % 3]), b = new T.Box3().setFromObject(o), q = r[2] * 2 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z); o.scale.setScalar(q); o.position.set(r[0], -.08, r[1]); o.rotation.y = i * 1.9; sc.add(o); });
  const fans = [['granny', -1.1], ['kid', .2]].map(([n, x]) => { const g = w.person(n), j = joints(g, n); g.userData.j = j; g.userData.x = x; g.visible = false; sc.add(g); return g; });
  { const b = new T.Raycaster(new V(0, 30, -70), new V(0, -1, 0)), hit = b.intersectObject(creek, true).find((q) => q.point.y > 1.500 && q.point.y < 20 && !q.object.userData.sky); if (hit) fans.forEach((g) => { b.set(new V(g.userData.x, 30, -70), new V(0, -1, 0)); g.position.set(g.userData.x, hit.point.y, -69.9); g.userData.on = true; }); }
  const cam = st.cam, cp0 = new V(-1.7, 1.75, 1.9), cl0 = new V(-6, 1, .3), tp = cp0.clone(), tl = cl0.clone(), v = new V(), v2 = new V(), qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler(); let mode = 'intro', side = 0, wakeT = 0, look = 0, t = 0, roll = 0, cheer = 0, hop = null, flail = 0;
  /** 站著的狗：to 1 坐下、0 站起來；walk 走路快慢；q 甩水 */
  const pose = (to, dt, walk, hx, hy, q) => { sit = damp(sit, to, 9, dt); const D = PI / 180; db.rotation.set(-42 * D * sit, 0, q * .5); db.position.y = .29 - .175 * sit; legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 2 ? 42 : -40) * D * sit + (walk ? Math.sin(t * walk + (i > 1 ? PI : 0)) * 28 * D : 0); }); dj.head.rotation.set(32 * D * sit + hx, hy, -q * .5); dj.tail.rotation.x = -40 * D * sit; };
  const view = {
    ring: wt.ring, sp, get t() { return t; },
    mode(m, cut) { mode = m; if (cut) view.cut = true; }, cheer(on) { cheer = on; }, hop() { hop = { t: 0 }; },
    frame(dt, s) {
      t += dt; wt.step(dt); sp.step(dt); const f = s.fall, ex = wave(s.x, s.z, t), A = Math.abs(s.th);
      root.position.set(s.x, ex, s.z); root.rotation.set(Math.sin(t * 1.300) * .012 + clamp(s.v * .012, 0, .03), -s.a, -s.th * .22, 'YXZ');
      if (hop) hop.t = Math.min(1, hop.t + dt / .7); const e0 = hop ? hop.t : 0;
      // 身體
      side = damp(side, s.side, 13, dt); const u = s.t - s.tap, pull = u < .34 ? 1 - (1 - u / .34) ** 2.2 : 1, sw = u < .34 ? .75 - 1.4 * pull : -.65 + .85 * smooth(.34, .85, u), lift = u < .34 ? 0 : Math.sin(smooth(.34, .85, u) * PI) * .16;
      flail = damp(flail, f ? (f.t < FT.splash ? 1 : 0) : cheer ? 0 : smooth(.36, .6, A), 14, dt); lean.visible = true; lean.position.set(0, .12, .25); lean.rotation.set(0, 0, -s.th); me.rotation.set(0, PI, 0); me.scale.set(1, 1, 1);
      if (e0 < 1) { v.set(BEACH[0] + (s.x - BEACH[0]) * e0, BEACH[1] + Math.sin(e0 * PI) * 1.2, BEACH[2] + (s.z + .25 - BEACH[2]) * e0); lean.position.copy(root.worldToLocal(v)); me.rotation.y = PI * .62 + PI * .38 * e0; }
      if (f) {
        const d = f.side; if (f.t < FT.splash) { const e = f.t / FT.splash; lean.rotation.z = -d * (1.02 + e * e * .85); lean.position.set(d * e * .95, .12 + Math.sin(e * PI) * .3 - e * e * .55, .25); }
        else if (f.t < FT.up) lean.visible = false;
        else if (f.t < FT.climb) { const e = Math.min(1, (f.t - FT.up) / .38); lean.position.set(d * 1.3, -1.95 + back(e) * .72 + Math.sin(t * 3) * .02, .25); lean.rotation.z = Math.sin(t * 2) * .05; me.rotation.y = -d * .35; }
        else { const e = (f.t - FT.climb) / (FT.end - FT.climb); lean.position.set(d * 1.3 * (1 - e), -1.23 + 1.35 * back(e) + Math.sin(e * PI) * .35, .25); lean.rotation.z = -d * (1 - e) * .7; me.rotation.y = PI * e; }
      }
      const land = s.t - (view.landT ?? -9); if (land < .5) { const q = Math.exp(-land * 7) * Math.sin(land * 26) * .12; me.scale.set(1 + q, 1 - q, 1 + q); }
      const ashore = e0 < 1 ? 1 - e0 : 0, bob = u < .34 ? Math.sin(u / .34 * PI) : 0; J.body.rotation.x = .06 + bob * .16 * (1 - flail); J.body.rotation.y = side * bob * .22; J.body.rotation.z = -Math.sin(s.th) * .35 * flail; J.head.rotation.z = s.th * .45; J.head.rotation.y = s.near ? clamp(-Math.atan2(s.eg.p[0] - s.x, s.z - s.eg.p[2]), -1, 1) : 0; J.head.rotation.x = -.04 - bob * .05;
      const lk = flail * Math.sin(t * 15) * .28; J.leg_L.rotation.z = .12 + Math.max(0, lk); J.leg_R.rotation.z = -.12 + Math.min(0, lk);
      pad.position.set(side * .33 * (1 - flail * .4), .98 + lift * (1 - flail) + flail * .55, -.34); pad.rotation.set(sw * (1 - flail), 0, side * .3 + flail * (1.1 + Math.sin(t * 17) * .5)); if (f && f.t > FT.splash) { pad.position.y -= 9; }
      if (mode === 'photo') { pad.position.set(.42, .98, -.12); pad.rotation.set(.05, 0, -.08); side = 1; }
      if (cheer) { pad.position.set(.0, 2.0 + Math.sin(t * 9) * .06, -.05); pad.rotation.set(0, 0, PI / 2 + Math.sin(t * 9) * .1); }
      lean.updateWorldMatrix(true, true); const hiR = side < 0;
      for (const [arm, n, m] of [[J.arm_L, 'L', 1], [J.arm_R, 'R', -1]]) { const hi = (n === 'R') === hiR; v.set(0, cheer ? -m * -.32 : hi ? .4 : -.18, 0); pad.localToWorld(v); reach(T, arm, v, qa); qb.setFromEuler(eu.set(Math.sin(t * 19 + m) * .9, 0, m * (1.9 + Math.sin(t * 23 + m * 1.3) * .75))); arm.quaternion.copy(qa).slerp(qb, f && f.t > FT.splash ? 0 : flail); if (f && f.t > FT.splash) arm.rotation.set(0, 0, m * .5); }
      // 狗
      if (e0 < 1 && s.dog) { v.set(-5.150 + (s.x + 5.150) * e0, .1 + Math.sin(e0 * PI) * .9, .5 + (s.z - 1.1) * e0); hound.position.copy(root.worldToLocal(v)); dg.rotation.y = up ? 1.1 + (PI - 1.1) * e0 : .1 * ashore - PI / 2 * e0; if (up) pose(e0 ? 0 : 1, dt, e0 ? 20 : 0, 0, .25 + Math.sin(t * .8) * .25, 0); else dj.head.rotation.set(-.12, .5 + Math.sin(t * .8) * .2, 0); }
      else if (s.dog) {
        const g = s.dog, q = g.shake > 0 ? Math.sin(t * 46) * Math.min(1, g.shake * 3) : 0, X = Math.abs(g.x), go = Math.abs(g.look * .34 - g.x) > .05; hound.position.set(g.x - .08 * (1 - Math.abs(g.look)), .12 + (go ? Math.abs(Math.sin(t * 16)) * .07 : 0), -.62 - X * 1.2);
        hound.rotation.z = up ? s.th * .12 : q * .55 - g.x * .25; const see = f && f.t > FT.up ? f.side : 0;
        if (up) { dg.rotation.y = PI - g.x * 1.5 - see * .9 * (g.shake > 0 ? .4 : 1); pose(g.look || g.shake > 0 || go ? 0 : 1, dt, go ? 15 : 0, X * 1.7 * (1 - sit), -see * .9 + (g.look ? 0 : Math.sin(t * .7) * .35), q); }
        else { dg.rotation.y = -PI / 2 - g.x * 1.1; dj.head.rotation.set(X * 1.300, see ? (see > 0 ? 1.1 : .2) : .75 - (g.look ? .9 : 0) + Math.sin(t * .7) * .15, q * .45); }
        ears.forEach((e, i) => { if (e) e.rotation.z = q * 1.1 + (i ? -1 : 1) * (go ? Math.sin(t * 16) * .3 : 0); }); if (tongue) tongue.rotation.x = Math.sin(t * 9) * .15;
      }
      if (dj.tail) dj.tail.rotation.y = Math.sin(t * (s.dog?.look ? 21 : 8)) * .55;
      // 教練：永遠一樣冷靜
      const c = s.co; if (c.m === 'off') { co.position.set(-6.2, .06, -.3); co.rotation.y = 1.050; cb.visible = false; } else { cb.visible = true; co.position.set(c.x, wave(c.x, c.z, t), c.z); co.rotation.y = c.m === 'end' ? damp(co.rotation.y, .1, 4, dt) : PI; } cg.position.y = cb.visible ? .12 : 0; cp.position.y = cg.position.y + 1.2;
      if (cj.head) { cj.head.rotation.y = c.m === 'go' ? Math.sin(clamp(c.t * 1.1, 0, PI)) * sg(c.x - s.x) * -1 : 0; cj.head.rotation.x = view.talk > 0 ? Math.sin(t * 5) * .035 : 0; } view.talk = Math.max(0, (view.talk || 0) - dt);
      // 白鷺鷥、路過的鳥、魚
      const e = s.eg, fl = e.m === 'fly' ? 1 : e.m === 'head' ? mode === 'photo' ? (view.fold = damp(view.fold ?? 1, 0, 5, dt)) : e.flap : 0; eg.visible = e.m !== 'gone'; eg.position.set(...e.p); eg.rotation.y = e.m === 'stand' ? -PI / 2 + .5 : e.m === 'head' ? damp(eg.rotation.y, s.fall ? 0 : PI * .75, 6, dt) : Math.atan2(s.x - e.from[0], s.z - e.from[2]) + (e.to ? 0 : PI); eg.rotation.z = e.m === 'head' ? -s.th * .3 : 0; ew(fl, .15 + Math.sin(t * 19) * .75); if (eh) { eh.rotation.y = e.m === 'stand' ? Math.sin(t * .8) * .35 : Math.sin(t * 1.7) * .4; eh.rotation.x = e.m === 'stand' && s.near ? Math.min(.1, -e.fear * .3) : 0; }
      if (s.by) { const b = s.by, g = b.t / 1.9 - .5; duck.visible = true; duck.position.set(s.x + b.side * -g * 13, 1.55 + g * g * 5, s.z - 1.6 - g * 1.500); duck.rotation.y = b.side < 0 ? PI / 2 : -PI / 2; dw(1, .15 + Math.sin(t * 21) * .75); } else duck.visible = false;
      const j = s.fj; if (j) { const g = j.t / 1.24; fish.visible = true; fish.position.set(s.x + j.side * (1 - g * 2) * 2.3, 2.55 * Math.sin(clamp(g, 0, 1) * PI) - .4, s.z - .15); fish.rotation.set(0, j.side * -PI / 2, j.side * (g * 5.2 - 1), 'ZYX'); } else if (s.dog?.look) { const g = s.dog; fish.visible = true; fish.position.set(s.x + g.look * 1.05, -.32 + Math.min(.3, (3.1 - g.t) * .6) + Math.sin(t * 4) * .02, s.z - 1.5); fish.rotation.set(0, g.look > 0 ? -.9 : .9, 0, 'YXZ'); } else fish.visible = false;
      for (const g of fans) { g.visible = !!g.userData.on && s.z < -42 && s.z > -71; const q = g.userData.j; q.head.rotation.x = .3; const wv = s.falls && s.fall ? 1 : .35; if (q.arm_L) { q.arm_L.rotation.z = 2.300 + Math.sin(t * 8 + g.userData.x) * .4 * wv * 2; } }
      // 船尾的水痕
      wakeT -= dt * Math.max(.2, s.v); if (wakeT < 0 && !f) { wakeT = .75; wt.ring(s.x - Math.sin(s.a) * 1.5, s.z + 1.6, .5); }
      // 鏡頭
      const por = st.portrait; let kP = 4, kL = 6;
      if (mode === 'intro') { tp.set(por ? -1.7 : -2.3, 1.75, por ? 1.9 : 1.7); tl.set(-6, por ? .9 : 1, .3); kP = 3; }
      else if (mode === 'photo') { const g = e.m === 'head'; if (g) { tp.set(s.x - 1.1, 1.8, s.z - (por ? 5.2 : 3.5)); tl.set(s.x + .02, 1.88, s.z + .25); } else { const dx = s.x - e.p[0], dz = s.z - e.p[2], L = Math.hypot(dx, dz) || 1, D = por ? 2.7 : 2.4; tp.set(e.p[0] - dx / L * D - dz / L * .55, 1.3, e.p[2] - dz / L * D + dx / L * .55); tl.set(e.p[0] - dz / L * .22, 1.08, e.p[2] + dx / L * .22); } }
      else if (mode === 'end') { tp.set(s.x - 1.8, 1.7, s.z - (por ? 6 : 4.2)); tl.set(s.x, 1.150, s.z - .2); kP = 2.200; }
      else if (f && f.t > .05 && f.t < FT.climb + .2) { tp.set(s.x + f.side * 1.1, 1.25, s.z + (por ? 4.4 : 3.8)); tl.set(s.x + f.side * .85, .45, s.z - .2); kP = 7; kL = 8; }
      else { look = damp(look, s.eg.m === 'stand' && s.z < -33 && s.z > BIRD[1] - 1 ? 1 : 0, 1.6, dt); const b = s.a * .55, D = por ? 5.3 : 5.0; tp.set(s.x * .92 - Math.sin(b) * D - .9 - look * .5, por ? 3.3 : 2.9, s.z + Math.cos(b) * D); tl.set(s.x + Math.sin(b) * 3.500 + .55 + look * (por ? .75 : .3), por ? .75 : .7, s.z - 3.6); kP = 5; }
      if (view.cut) { cp0.copy(tp); cl0.copy(tl); view.cut = false; } else { cp0.x = damp(cp0.x, tp.x, kP, dt); cp0.y = damp(cp0.y, tp.y, kP, dt); cp0.z = damp(cp0.z, tp.z, mode === 'ride' && !f ? 9 : kP, dt); cl0.x = damp(cl0.x, tl.x, kL, dt); cl0.y = damp(cl0.y, tl.y, kL, dt); cl0.z = damp(cl0.z, tl.z, 9, dt); }
      cam.position.copy(cp0); cam.lookAt(cl0); roll = damp(roll, still || mode !== 'ride' || f ? 0 : -s.th * .1, 6, dt); cam.rotateZ(roll);
    },
    /** 狗留在岸上看你 */ nodog() { sc.add(hound); hound.position.set(-5.15, .1, .5); hound.rotation.set(0, 0, 0); dg.rotation.y = up ? 1.1 : .1; if (up) { sit = 1; pose(1, 0, 0, 0, .6, 0); } else dj.head.rotation.set(-.1, .9, 0); },
    snap: () => st.snap(), close() { wt.dispose(); sp.dispose(); st.close(); },
  };
  return view;
}

/* ================= 立槳：手繪版 ================= */
async function viewFlat(k) {
  const [bg, me] = await Promise.all([pic('creek'), pic('supdog')]), f = flat(k.root), x = f.x, rings = [], bits = []; let t = 0, cheer = false, mode = 'intro';
  const seat = .93;   // 圖裡板子接觸水面的高度比例
  return {
    ring(a, z, w) { rings.push({ a, z, w, t: 0 }); if (rings.length > 14) rings.shift(); }, get t() { return t; },
    sp: { burst(a, b, z, n, p = 1, size = .05) { for (let i = 0; i < n * .6; i++) { const g = Math.random() * 6.3, r = Math.random() * p; bits.push({ a, b, z, va: Math.cos(g) * r, vz: Math.sin(g) * r, vb: p * (1 + Math.random() * 1.2), s: size * 1.3 }); } }, crown() {} },
    mode(m) { mode = m; }, cheer(v) { cheer = v; }, hop() {}, talk: 0,
    frame(dt, s) {
      t += dt; f.begin(); const w = f.W, H = f.H, e = s.eg; f.cam.x = s.x * .8; f.cam.z = s.z + (w < H ? 5.6 : 4.900); f.back(bg, t, .44, 1 + smooth(0, 80, -s.z) * 1.1); for (const r of rings) { r.t += dt; f.ring(r.a, r.z, r.t, r.w); }
      const L = ROCKS.map((r) => [r[1], () => f.blob(r[0], .1, r[1], r[2], '#a9a79d')]); L.push([BIRD[1], () => f.blob(BIRD[0], .15, BIRD[1], .5, '#9d9c93', .6)]);
      const bird = (p, fl) => { const q = f.p(...p); if (q) f.egret(q, fl); }; if (e.m !== 'gone') L.push([e.m === 'head' ? s.z + .3 : e.p[2] + .01, () => bird(e.p, e.m === 'fly' || e.flap > .3 && e.m === 'head' ? Math.sin(t * 20) : null)]);
      if (s.by) { const g = s.by.t / 1.9 - .5; L.push([s.z + .2, () => bird([s.x + g * 11, 1.500 + g * g * 5, s.z - .4], Math.sin(t * 24))]); }
      if (s.dog?.look) L.push([s.z - .6, () => { const q = f.p(s.x + s.dog.look * 1.5, 0, s.z - .5); if (q) f.fish(q, .8, null, -s.dog.look); }]);
      if (s.co.m !== 'off') L.push([s.co.z, () => { f.blob(s.co.x, .05, s.co.z, 1, '#e9e2cf', .16); f.blob(s.co.x, .75, s.co.z, .2, '#c9553a', 2.600); f.blob(s.co.x, 1.45, s.co.z, .17, '#e8c3a0', 1.100); f.blob(s.co.x, 1.6, s.co.z, .24, '#d9c48c', .35); }]);
      L.push([s.z, () => {
        const F = s.fall, q = f.p(s.x, wave(s.x, s.z, t), s.z), g = q[2] * 2.35; if (!me) { f.blob(s.x, .05, s.z, 1, '#e9e2cf', .2); f.blob(s.x + Math.sin(s.th), .9, s.z, .3, '#c9553a', 2); return; }
        if (F && F.t > FT.splash && F.t < FT.climb) { f.blob(s.x, .04, s.z, 1.1, '#5fa89c', .17); f.blob(s.x, .08, s.z, 1.02, '#e9e2cf', .13); if (me) { const dw = g * .37, dh = dw * (.2 * me.height) / (.37 * me.width); x.save(); x.translate(q[0] + q[2] * .35, q[1] - q[2] * .06); x.rotate(s.dog?.shake > 0 ? Math.sin(t * 46) * .12 : 0); x.drawImage(me, .62 * me.width, .645 * me.height, .37 * me.width, .2 * me.height, -dw / 2, -dh, dw, dh); x.restore(); } if (F.t > FT.up) { const up = back(Math.min(1, (F.t - FT.up) / .38)), hw = q[2]; x.save(); x.beginPath(); x.rect(0, 0, w, q[1] + hw * .1); x.clip(); x.translate(q[0] + F.side * hw * 1.1, q[1] + (1 - up) * hw * .5); x.rotate(Math.sin(t * 2) * .06); headPic(x, hw); x.restore(); } return; }
        const iw = g * me.width / me.height, sh = s.dog?.shake > 0 ? Math.sin(t * 46) * .05 : 0, th = F && F.t < FT.splash ? F.side * (1 + F.t * 1.6) : s.th * .8, sink = F && F.t < FT.splash ? F.t * g * .4 : 0; x.save(); x.beginPath(); x.rect(0, 0, w, q[1] + g * .1); x.clip(); x.translate(q[0], q[1] + sink); x.rotate(th + sh); if (cheer) x.scale(1, 1 + Math.sin(t * 12) * .03); x.drawImage(me, -iw / 2, -g * seat, iw, g); x.restore();
      }]);
      L.sort((a, b) => a[0] - b[0]).forEach((o) => o[1]());
      if (s.fj) { const g = s.fj.t / 1.24, q = f.p(s.x + s.fj.side * (1 - g * 2) * 2.2, 0, s.z + .5); if (q) { x.save(); const y = q[1] - Math.sin(clamp(g, 0, 1) * PI) * q[2] * 2; x.translate(q[0], y); x.rotate(s.fj.side * (g * 5 - 1)); f.fish([0, 0, q[2]], 1); x.restore(); } }
      x.fillStyle = '#f7fcfa'; x.strokeStyle = '#7fa3a6'; x.lineWidth = 1; for (let i = bits.length; i--;) { const b = bits[i]; b.vb -= 9 * dt; b.a += b.va * dt; b.b += b.vb * dt; b.z += b.vz * dt; const q = b.b > 0 && f.p(b.a, b.b, b.z); if (!q) { bits.splice(i, 1); continue; } x.beginPath(); x.arc(q[0], q[1], q[2] * b.s, 0, 7); x.fill(); x.stroke(); }
    },
    snap: () => f.snap(), close() {},
  };
}
function headPic(x, s) {   // 只剩一顆頭浮在水上
  x.strokeStyle = '#3a3a3c'; x.lineWidth = Math.max(1.4, s * .016); x.fillStyle = '#f1cfae'; x.beginPath(); x.ellipse(0, -s * .1, s * .2, s * .24, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#4a3a30'; x.beginPath(); x.ellipse(0, -s * .2, s * .215, s * .17, 0, PI, 0); x.lineTo(s * .21, -s * .1); x.lineTo(s * .13, -s * .17); x.lineTo(s * .04, -s * .12); x.lineTo(-s * .07, -s * .17); x.lineTo(-s * .21, -s * .1); x.fill(); x.stroke();
  x.fillStyle = '#2b2d33'; for (const m of [-1, 1]) { x.beginPath(); x.arc(m * s * .075, -s * .07, s * .014, 0, 7); x.fill(); } x.beginPath(); x.moveTo(-s * .03, 0); x.lineTo(s * .03, 0); x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = s * .025; x.beginPath(); x.ellipse(0, s * .02, s * .3, s * .07, 0, 0, 7); x.stroke();
}

/* ================= 立槳：一局 ================= */
const STYLE = `.pl-sup-b{position:absolute;z-index:3;bottom:calc(12px + var(--sb));width:min(calc(50% - 16px),250px);height:92px;font:27px/1 var(--hand);color:var(--ink);background:url(../fallback/ui/chip.webp) center/100% 100%;display:flex;align-items:center;justify-content:center;gap:12px;transition:transform .16s var(--out),opacity .2s;touch-action:none}.pl-ph .pl-sup-b{opacity:0}
.pl-sup-b.L{left:10px}.pl-sup-b.R{right:10px;flex-direction:row-reverse}.pl-sup-b.dn{transform:scale(.93) translateY(3px);transition-duration:.04s}.pl-sup-b svg{width:26px;height:58px;fill:none;stroke:var(--ink);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .3s var(--out)}.pl-sup-b.L svg{transform:rotate(14deg)}.pl-sup-b.R svg{transform:rotate(-14deg)}.pl-sup-b.dn svg{transform:rotate(0) translateY(6px)}
.pl-sup-b.go{animation:pl-sup-go .7s ease-in-out infinite}@keyframes pl-sup-go{50%{transform:scale(1.05)}}.pl-sup-b.go,.pl-sup-b.go svg{color:var(--brick);stroke:var(--brick)}
.pl-sup-cam{position:absolute;z-index:4;left:50%;bottom:calc(116px + var(--sb));translate:-50% 0;width:auto;min-width:150px;animation:up .3s var(--out)}
@media(min-width:900px){.pl-sup-b.L{left:calc(50% - 270px)}.pl-sup-b.R{right:calc(50% - 270px)}}`;
const OAR = '<svg viewBox="0 0 26 58" aria-hidden="true"><path d="M9 3h8M13 3v34M13 36c-7 2-7 16-3 19h6c4-3 4-17-3-19z"/></svg>';
const C = '教練', FALL = ['嗯。水溫怎麼樣？', '剛剛那個，不是下板的方式。', '救生衣有用。記一下。', '你跟這條溪很熟了。', '板子在這邊。上面。', '要不要改報游泳。', '……', '你慢慢來。我有帶便當。', '這一段你剛剛也掉過。', '溪跟我說，不用客氣。'];
const pick = (a, r) => a[Math.min(a.length - 1, r() * a.length | 0)];
const url = (p) => new URL(p, import.meta.url).href;

export async function play({ w, host, sound, calm, dogWith, rng = Math.random }) {
  const k = kit(host, 'sup', STYLE.replace('../fallback/ui/chip.webp', url('../../fallback/ui/chip.webp')), sound, calm); let V, st = null, un = null, s = null;
  const fx = (f) => sound.fx(f), wet = (v = 1) => fx(({ burst, tone }) => { burst('lowpass', 1100, .6, .22 * v, .006, .55, 0, 260); burst('bandpass', 2600, .7, .1 * v, .02, .7, .04, 900); tone(170, 60, .16 * v, .22); });
  return guard(k, async () => {
    let creek, props, pals; const D3 = !w.flat && w.openScene;
    if (D3) try { st = w.openScene({ fov: 52, bg: '#cfe3e6' }); [creek, props, pals] = await Promise.race([Promise.all([st.load('creek'), st.load('river_props'), st.load('pals').catch(() => null)]), k.quit]); if (!pals?.getObjectByName('dog_up') || !pals.getObjectByName('vest_dog_up')) pals = null; } catch (e) { st?.close(); st = null; if (k.over) throw e; console.info('立槳改用圖片版：' + e.message); }
    let withDog = true; if (st) try { V = await view3D(k, w, st, creek.clone(true), props, pals); } catch (e) { st.close(); st = V = null; console.info('立槳改用圖片版：' + e.message); }
    V ||= await Promise.race([viewFlat(k), k.quit]);
    /* 事件 → 聲音、台詞、水花 */
    let run = true, n = 0, good = null, funny = null, wetPic = null, tune = 0, tried = 0, combo = 0, nag = 0, headed = false, passed = false; const coach = (t, sec) => { V.talk = 1.500; k.say(C, t, sec); };
    const TUNE = [392, 440, 523, 587, 523, 659, 587, 523, 440, 523, 587, 784, 659, 587, 523, 440];
    const EV = {
      stroke(d) { const x = s.x + d * .7; V.ring(x, s.z - .3, .55); V.sp.burst(x, 0, s.z - .1, 5, .9, .035, 0, .8); combo = s.run ? 0 : combo + 1; fx(({ burst, tone }) => { burst('bandpass', 620, 1.3, .1, .03, .26, 0, 1500); if (combo > 1) tone(TUNE[tune % 16] * .999, TUNE[tune++ % 16], .028, .3, .05, 'triangle'); }); if (s.run === 3 && nag++ < 2) coach('那邊的水快被你划完了。'); },
      tip() { if (!s.fall) coach('划右邊會往左轉。反的。習慣就好。', 3.500); },
      danger() { fx(({ tone }) => { tone(330, 520, .035, .22, 0, 'triangle'); tone(350, 560, .035, .22, .22, 'triangle'); }); navigator.vibrate?.(30); }, save() { fx(({ tone }) => { tone(523, 530, .04, .1, 0, 'triangle'); tone(784, 790, .045, .2, .09, 'triangle'); }); if (s.saves === 1 || s.saves % 4 === 0) coach('可以。', 1.500); },
      rock() { V.sp.burst(s.x, .1, s.z - 1.2, 9, 1.3, .045); fx(({ tone, burst }) => { tone(190, 80, .22, .12, 0, 'triangle'); burst('lowpass', 700, .8, .12, .003, .09); }); coach(pick(['石頭沒有動。是你。', '它比你早到。', '不用跟它打招呼。'], rng)); }, bank() { coach('岸邊沒有在賣東西。'); },
      by() { fx(({ tone }) => { for (let i = 0; i < 3; i++) tone(900, 640, .03, .12, i * .2, 'sawtooth'); }); }, byhit() { fx(({ burst }) => { for (let i = 0; i < 4; i++) burst('bandpass', 500, .8, .06, .02, .08, i * .1); }); coach('水鳥路過。牠沒在看你。'); },
      look() { fx(({ tone }) => { tone(420, 300, .06, .09, 0, 'sawtooth'); tone(460, 300, .06, .1, .16, 'sawtooth'); }); coach(n++ ? '牠又看到魚了。' : '狗在看魚。重心在牠那邊。'); V.ring(s.x + s.dog.look, s.z - 1.5, .6); }, dogback() {},
      fish(d) { V.sp.burst(s.x + d * 2.2, 0, s.z, 10, 1.5); V.ring(s.x + d * 2.2, s.z, .8); fx(({ burst }) => burst('bandpass', 900, 1, .1, .01, .2, 0, 2000)); }, slap() { fx(({ burst, tone }) => { burst('highpass', 1500, .7, .16, .002, .07); tone(300, 120, .12, .1); }); coach(n++ ? '同一條。我認得。' : '魚說牠有先按喇叭。'); }, plop(d) { V.ring(s.x + d * 2.2, s.z, .8); V.sp.burst(s.x + d * 2.2, 0, s.z, 8, 1.2); },
      slow() { coach('前面有白鷺鷥。慢慢划，牠怕吵。', 4); }, passed() { if (s.eg.m === 'stand' && !good) coach('牠站很久了。你都沒拍。'); passed = true; },
      flee(to) { fx(({ burst }) => { for (let i = 0; i < 9; i++) burst('bandpass', 420, .9, .07, .02, .07, i * .1); }); if (!to) coach('太快了。牠去別條溪了。'); },
      head1() { headed = true; fx(({ tone }) => tone(260, 200, .06, .12, 0, 'triangle')); shoot('head'); },
      coach() { coach('借過。', 1.600); }, wake(d) { for (let i = 0; i < 4; i++) V.ring(s.co.x, s.co.z + i * 1.2, 1.7); fx(({ burst }) => burst('bandpass', 420, .8, .13, .3, 1, 0, 900)); },
      bridge() { coach('橋上有人在看。站好。', 2.600); },
      fall() { k.hush(); fx(({ tone }) => { tone(720, 180, .06, .5, 0, 'triangle'); }); }, splash(d) { const x = s.x + d * 1.25; V.sp.burst(x, 0, s.z + .2, 46, 3, .06); V.sp.crown(x, s.z + .25, 1.150); V.ring(x, s.z + .2, 1.8); V.ring(x, s.z + .2, 1.1); wet(); navigator.vibrate?.(60); if (!calm) k.drops(5); },
      head(d) { const x = s.x + d * 1.3; V.ring(x, s.z + .25, .8); V.sp.burst(x, .1, s.z + .3, 6, .8, .04); fx(({ tone }) => { tone(240, 520, .07, .1); tone(300, 640, .05, .09, .12); }); const f = s.falls; k.wait(.38).then(() => { coach(FALL[f > 6 ? 6 + (f - 7) % 4 : f - 1], 2.100); wetPic ||= V.snap(); }).catch(() => {}); },
      shake() { fx(({ burst }) => { for (let i = 0; i < 10; i++) burst('highpass', 2200, .7, .05, .005, .05, i * .07); }); for (let i = 0; i < 3; i++) k.wait(i * .2).then(() => V.sp.burst(s.x, .45, s.z - .8, 12, 1.7, .035, 0, 1.500)).catch(() => {}); if (!calm) k.drops(9); }, back() { V.landT = s.t; V.ring(s.x, s.z, 1); fx(({ tone }) => tone(150, 90, .12, .12)); last = 0; if (s.falls === 4) coach('我推你一下。', 1.800); }, end() {},
    };
    const btn = (d, t) => { const b = h('button', { type: 'button', class: 'pl-sup-b ' + (d < 0 ? 'L' : 'R'), 'aria-label': t + '邊划' }, h('span', { html: OAR, style: 'display:flex' }), t); b.onclick = (e) => { if (!e.detail) tap(d); }; return b; };
    const B = { '-1': btn(-1, '左'), 1: btn(1, '右') }, snapB = h('button', { type: 'button', class: 'btn pl-sup-cam' }, '拍照'); let last = 0, idle = 0;
    const tap = (d) => { if (!run || !s?.stroke(d)) return; idle = 0; last = d; const b = B[d]; b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); };
    const inset = (px) => st?.setInset(px), low = () => st?.portrait ? 96 : 60;
    async function shoot(kind) {
      if (!run) return; run = false; const far = kind === 'bird' && s.near > 5; snapB.remove(); if (far) { k.flash(); const c = V.snap(); k.pola(c); coach('太遠了。那是一個白點。'); run = true; return; }
      try {
        V.mode('photo', true); inset(0); k.root.classList.add('pl-ph'); k.hush(); await k.wait(calm ? .3 : .65); k.flash(); const c = V.snap(); if (kind === 'head') funny = c; else { good = c; s.shot = true; } await k.wait(.5); k.pola(c); coach(kind === 'head' ? '不要動。牠選你了。' : '這張可以。白鷺鷥有拍好。你還好。', 3); await k.wait(.55); V.mode('ride', true); inset(low()); k.root.classList.remove('pl-ph'); run = true;
      } catch { /* 已經離開 */ }
    }
    snapB.onclick = () => { sound.tap(); shoot('bird'); };
    s = makeSim(true, rng, (e, a) => EV[e]?.(a));
    const frame = (dt) => {
      k.tick(dt); if (k.over) return; if (run) s.step(dt * (s.danger ? .62 : 1)); V.frame(dt, s); if (!s.live) return; idle += dt;
      const want = s.danger ? -sg(s.th) : idle > 2.200 ? -last || 1 : 0; for (const d of [-1, 1]) B[d].classList.toggle('go', want === d && !s.fall && run);
      const cam = run && s.near && !good && !s.danger; if (!!cam !== snapB.isConnected) cam ? k.root.append(snapB) : snapB.remove();
    };
    if (st) st.onFrame(frame); else un = loop(frame);
    await k.wait(.1); host.dispatchEvent(new Event('ready')); await k.wait(.35);
    /* 開場 */
    V.talk = 2; await k.ask(C, '救生衣穿好。扣起來。它不是裝飾。', ['扣好了'], inset); V.talk = 2; await k.ask(C, '左一下、右一下，輪流划。快倒了，就划另一邊。', ['聽起來很簡單'], inset);
    if (V.flat || !st) { await k.ask(C, '一板一隻狗，牠也有救生衣。你的狗已經穿好了。', ['好吧，一起'], inset); }
    else if (dogWith) await k.ask(C, '一板一隻狗，牠也有救生衣。你的狗已經穿好了。', ['走，一起'], inset);
    else withDog = await k.ask(C, '狗要不要一起？一板一隻，牠也有救生衣。', ['帶狗上', '自己上'], inset) === 0;
    if (!withDog) { s.dog = null; V.nodog?.(); }
    inset(low()); V.hop(); fx(({ burst }) => burst('bandpass', 700, .8, .06, .05, .3)); await k.wait(.3); V.mode('ride'); await k.wait(.4); V.landT = s.t; V.ring(s.x, s.z, 1.1); V.sp.burst(s.x, 0, s.z, 12, 1.2, .04); s.om = 1.500; fx(({ tone }) => tone(150, 85, .12, .14)); await k.wait(.6);
    k.root.append(B[-1], B[1]); s.live = true; coach('右邊先。', 1.600);
    k.on(host, 'pointerdown', (e) => { if (e.target.closest('.btn,.talk') || e.button > 0) return; const r = host.getBoundingClientRect(); tap(e.clientX - r.left < r.width / 2 ? -1 : 1); });
    k.on(window, 'keydown', (e) => { const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (d) { e.preventDefault(); if (!e.repeat) tap(d); } else if (e.code === 'Space' && snapB.isConnected) { e.preventDefault(); snapB.click(); } });
    await k.until(() => !s.live);
    /* 終點 */
    B[-1].remove(); B[1].remove(); snapB.remove(); await k.until(() => run && !s.fall); inset(0); V.mode('end'); await k.wait(.5); coach('到了。', 1.500); await k.wait(.9); V.cheer(true); fx(({ tone }) => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .05, .3, i * .11, 'triangle')); });
    await k.wait(1.300); V.cheer(false); s.om = 2.600; await k.wait(.75); coach('還沒靠岸。站好。', 2); await k.wait(.7); const endPic = V.snap(); await k.wait(1.200);
    const F = s.falls, sec = Math.round(s.time), dg = !!s.dog, R = (title, line) => ({ title, line });
    const r = F >= 5 ? R('北勢溪落水王', '你在水裡的時間，比在板子上久。') : headed && F < 3 ? R('白鷺鷥的停機坪', '牠很少停那麼久。你頭應該滿平的。') : F >= 3 ? R('人形浮標', '下次大家看到你，就知道那邊水深。') : s.bumps >= 4 ? R('石頭聯誼會會長', '每一顆你都認識了。') : !F && good ? R('北勢溪不沉板', '站得很穩，照片也有。我沒什麼好講的。') : !F ? R('全身乾到不像來玩水', '衣服可以直接穿回家。') : good ? R('濕透的生態攝影師', '人濕了，照片沒濕。順序對。') : dg ? R('狗的專屬船伕', '狗很滿意。牠問你下次什麼時候開船。') : R('水溫鑑定師', '有下去試過，才有資格說很涼。');
    return { ...r, wet: F > 0, stats: `落水 ${F} 次，划了 ${sec} 秒${good ? '，拍到白鷺鷥' : headed ? '，白鷺鷥拍到你' : ''}${dg ? '，狗是乾的' : ''}`, photo: funny || good || wetPic || endPic };
  }, () => { un?.(); V ? V.close() : st?.close(); });
}
