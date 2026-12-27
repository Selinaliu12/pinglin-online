// 採茶：45 秒，點剛冒出來的一心二葉。上半部是四個小遊戲（pick、night、duet、slurp）共用的小工具
import { h } from '../ui.js';

export const QUIT = Symbol('quit');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a), any = (a) => a[Math.random() * a.length | 0];
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const BASE = `§root{position:absolute;inset:0;overflow:hidden;overflow:clip;font-family:var(--hand);color:var(--ink);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
§root img{-webkit-user-drag:none;pointer-events:none}
§say{position:absolute;z-index:40;left:12px;top:calc(12px + var(--st));max-width:min(430px,calc(100% - 92px));padding:5px 16px 8px;background:var(--paper) var(--tex);border:2px solid var(--ink);border-radius:9px 13px 8px 12px;font-size:20px;line-height:1.4;pointer-events:none}
§say b{display:block;font-weight:400;font-size:17px;line-height:1.3;color:var(--brick)}
§say§on{animation:¤say .34s cubic-bezier(.2,1.5,.4,1)}@keyframes ¤say{from{transform:scale(.93) translateY(5px)}}
§panel{position:absolute;z-index:50;left:0;right:0;bottom:0;padding:10px max(22px,calc(50vw - 300px)) calc(18px + var(--sb));background:var(--paper) var(--tex);animation:¤up .35s var(--out)}
§panel::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:34px;background:url(fallback/ui/edge.webp) 0 100%/900px 34px repeat-x;pointer-events:none}
@keyframes ¤up{from{transform:translateY(40%);opacity:0}}
§panel b{display:block;font-weight:400;font-size:19px;color:var(--brick)}§panel p{font-size:21px;line-height:1.5;margin-bottom:12px;text-wrap:pretty}§panel p.s{font-size:17px;color:var(--mut)}
@media(max-height:700px){§panel p{font-size:19px;margin-bottom:8px}}
§tag{position:absolute;z-index:30;padding:3px 14px 5px;background:var(--paper) var(--tex);border:2px solid var(--ink);border-radius:9px 12px 8px 13px;font-size:20px;line-height:1.35;white-space:nowrap;pointer-events:none}
`;
/** 遊戲的外框：會停的時鐘（分頁切走就停）、監聽器、台詞框、下方紙條。離開時全部收乾淨 */
export function kit(host, id, css) {
  const P = `pl-${id}-`, c = (n) => n.split(' ').map((x) => P + x).join(' ');
  if (!document.getElementById(P + 'css')) document.head.append(h('style', { id: P + 'css' }, (BASE + css).replaceAll('§', '.' + P).replaceAll('¤', P)));
  const root = h('div', { class: c('root') }), offs = [], jobs = new Set(), fns = new Set(); host.append(root);
  let dead = false, raf = 0, last = 0, box;
  const job = (o) => new Promise((res, rej) => dead ? rej(QUIT) : jobs.add({ ...o, res, rej }));
  const tick = (now) => {
    if (dead) return; raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return;
    for (const f of [...fns]) f(dt);
    for (const j of [...jobs]) if (j.t != null ? (j.t -= dt) <= 0 : j.ok?.()) { jobs.delete(j); j.res(); }
  };
  raf = requestAnimationFrame((t) => { last = t; tick(t); });
  const k = {
    root, c, st: null, get dead() { return dead; },
    on(el, ev, f, o) { el.addEventListener(ev, f, o); offs.push(() => el.removeEventListener(ev, f, o)); },
    frame(f) { fns.add(f); return () => fns.delete(f); },
    wait: (t) => job({ t }), until: (ok) => job({ ok }), race: (p) => Promise.race([p, job({})]),
    /** 不等它做完的支線 */ go(f) { f().catch((e) => { if (e !== QUIT) throw e; }); },
    say(who, t) {
      if (!box) root.append(box = h('div', { class: c('say'), 'aria-live': 'polite' }));
      box.replaceChildren(h('b', {}, who), t); box.classList.remove(P + 'on'); void box.offsetWidth; box.classList.add(P + 'on');
    },
    hush() { box?.remove(); box = null; },
    /** 下方紙條，按了按鈕才往下走 */
    async panel(who, lines, btn, first) {
      let hit = false; const b = h('button', { class: 'btn', type: 'button', onclick: () => { hit = true; } }, btn);
      const e = h('section', { class: c('panel') }, h('b', {}, who), lines.map((t) => typeof t === 'string' ? h('p', {}, t) : t), b); root.append(e);
      if (first) host.dispatchEvent(new Event('ready')); b.focus({ preventScroll: true, focusVisible: false });
      await k.until(() => hit); e.remove(); return e;
    },
    end() { dead = true; cancelAnimationFrame(raf); offs.forEach((f) => f()); fns.clear(); k.st?.close(); root.remove(); },
  };
  k.on(host, 'quit', () => { dead = true; for (const j of jobs) j.rej(QUIT); jobs.clear(); });
  return k;
}
export async function run(k, main) { try { return await main(); } catch (e) { if (e !== QUIT) throw e; return null; } finally { k.end(); } }
/** 開 3D 場景並載入素材；不能用 3D 時回傳 null，改走圖片版 */
export async function open3d(k, w, names, opt) {
  if (w.flat || !w.openScene) return null; let st;
  try { const g = await k.race(Promise.all(names.map((n) => w.loadPack(n)))); st = w.openScene(opt); k.st = st; return { st, packs: g }; } catch (e) { if (e === QUIT) throw e; st?.close(); k.st = null; return null; }
}
/** 載一張圖，畫面和照片共用 */
export const pic = (src) => new Promise((res) => { const i = new Image(); i.alt = ''; i.draggable = false; i.onload = () => res(i); i.onerror = () => { i.onerror = null; i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'); }; /* 圖壞了就當透明 */ i.src = src.startsWith('<svg') ? 'data:image/svg+xml,' + encodeURIComponent(src) : `fallback/${src}.webp`; });
export const pics = async (o) => Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, s]) => [k, await pic(s)])));
/** 拼一張 4:3 的照片。layers 的 x、y 是圖的中心 */
export function photo(bg, layers, who, text) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 960; cv.height = 720;
  const iw = bg?.naturalWidth || bg?.width || 0, ih = bg?.naturalHeight || bg?.height || 0;
  if (typeof bg === 'string' || !iw) { x.fillStyle = typeof bg === 'string' ? bg : '#dfe6e4'; x.fillRect(0, 0, 960, 720); } else { const s = Math.max(960 / iw, 720 / ih); x.drawImage(bg, (960 - iw * s) / 2, (720 - ih * s) / 2, iw * s, ih * s); }
  for (const l of layers) {
    if (typeof l === 'function') { l(x); continue; } const W = l.im.naturalWidth || l.im.width; if (!W) continue; const hh = l.w * (l.im.naturalHeight || l.im.height) / W;
    x.save(); x.translate(l.x, l.y); x.rotate(l.r || 0); if (l.flip) x.scale(-1, 1); x.drawImage(l.im, -l.w / 2, -hh / 2, l.w, hh); x.restore();
  }
  if (text) {
    const hand = getComputedStyle(document.documentElement).getPropertyValue('--hand'); x.font = `38px ${hand}`; const rows = ['']; for (const ch of text) { if (x.measureText(rows.at(-1) + ch).width > 850 && !'，。？！」'.includes(ch)) rows.push(''); rows[rows.length - 1] += ch; }
    const H = 74 + rows.length * 50, y = 720 - H; x.fillStyle = '#fbf8f0'; x.fillRect(0, y, 960, H); x.fillStyle = '#2b2d33'; x.fillRect(0, y - 3, 960, 3);
    x.fillStyle = '#a5432c'; x.font = `28px ${hand}`; x.fillText(who, 40, y + 40); x.fillStyle = '#2b2d33'; x.font = `38px ${hand}`; rows.forEach((r, i) => x.fillText(r, 40, y + 86 + i * 50));
  }
  return cv;
}
export const svg = (w, hh, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}" fill="none" stroke="#34363a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;

/* ---------- 採茶 ---------- */
export const HAT = '<path fill="#e3c48a" d="M12 112C40 84 88 36 112 14q8-6 16 0c24 22 72 70 100 98 6 8-4 14-12 15-64 9-128 9-192 0-8-1-18-7-12-15z"/><path stroke="#b58d4e" stroke-width="3" d="M118 16C92 60 74 96 66 128M122 16c26 44 44 80 52 112M120 16v116M44 84c50 12 102 12 152 0M72 54c32 8 64 8 96 0"/>';
const FROG = '<path fill="#8fb04a" d="M30 128c-12-46 20-74 80-74s92 28 80 74c-2 10-158 10-160 0z"/><path fill="#8fb04a" d="M52 66c-4-28 34-34 40-8M168 66c4-28-34-34-40-8"/><path d="M58 60q12 9 24 0M138 60q12 9 24 0"/><path d="M66 92q44 24 88 0"/><path fill="#a9c566" d="M34 130c10-22 40-22 46 0M140 130c6-22 36-22 46 0"/><g stroke="#34526b"><path d="M176 34h18l-18 20h18M202 8h12l-12 14h12"/></g>';
const FROG2 = FROG.replace('M58 60q12 9 24 0M138 60q12 9 24 0', 'M56 48l26 10M164 48l-26 10M70 60v3M150 60v3').replace(/<g.*g>/, '').replace('q44 24 88 0', 'q44-18 88 0');
const GLASS = '<g stroke-width="7"><circle cx="62" cy="76" r="38" fill="#dcecef" fill-opacity=".7"/><circle cx="160" cy="76" r="38" fill="#dcecef" fill-opacity=".7"/><path d="M100 70q11-10 22 0M24 70L8 44M198 70l16-26"/></g><path stroke="#fff" d="M44 66l14-14M142 66l14-14"/>';
const EYES = '<path fill="#f0c9a0" d="M60 104c0-34 28-50 60-50s60 16 60 50c0 20-120 20-120 0z"/><circle cx="98" cy="84" r="6" fill="#34363a"/><circle cx="142" cy="84" r="6" fill="#34363a"/><path d="M86 66l20 4M154 66l-20 4M112 100h16"/>';
const BASK = '<path fill="#c99b5c" d="M22 50h196l-22 118c-2 12-150 12-152 0z"/><path stroke="#8d6532" stroke-width="3" d="M30 84h180M36 114h168M42 144h156M72 52l10 122M120 52v126M168 52l-10 122"/><ellipse cx="120" cy="50" rx="100" ry="24" fill="#8d6532"/>';
const heap = (n) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * 9.4, r = 78 * (1 - i / n); s += `<path stroke-width="2.500" fill="${['#8dbb4e', '#6fa343', '#a8cc62'][i % 3]}" transform="translate(${120 + Math.cos(a * 5) * r} ${46 - i / n * 40 + Math.sin(a * 5) * 8}) rotate(${i * 67})" d="M-17 0Q0-13 17 0Q0 13-17 0z"/>`; } return s; };
/** 一排前景的茶樹 */
function hedge(tone) {
  let s = `<path stroke="none" fill="${tone[0]}" d="M0 70Q100 34 200 62T400 56T600 62T800 56T1000 62T1200 56T1400 60V260H0z"/>`;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 48; i++) s += `<path stroke-width="2" stroke="#2f4a35" fill="${any(tone)}" transform="translate(${i * 30 + rnd(-12, 12)} ${50 + r * 46 + Math.sin(i * .95) * 9 + rnd(-10, 10)}) rotate(${rnd(-150, -30)}) scale(${rnd(.85, 1.25)})" d="M-8 0Q12-17 36 0Q12 17-8 0zM-6 0H26"/>`;
  return svg(1400, 260, s);
}
const CSS = `§bed{position:absolute;inset:44% 0 0}
§row{position:absolute;left:50%;width:1400px;height:260px;margin-left:-700px;pointer-events:none}
§it{position:absolute;padding:0;border:0;background:none;touch-action:none;will-change:transform}
§it img{position:absolute;left:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
§it:focus-visible{outline:4px solid var(--brick);outline-offset:-4px;border-radius:14px}
§fly{position:absolute;z-index:26;left:0;top:0;pointer-events:none}
§bk{position:absolute;z-index:24;right:10px;bottom:calc(8px + var(--sb));width:clamp(104px,28vw,150px);pointer-events:none;transform-origin:50% 100%}§bk img{display:block;width:100%}
§n{position:absolute;left:0;right:0;bottom:12%;text-align:center;font-size:30px;line-height:1;color:#fff;-webkit-text-stroke:5px #34363a;paint-order:stroke fill}
§tag§time{left:12px;bottom:calc(14px + var(--sb))}
§pop{position:absolute;z-index:27;font-size:24px;color:#fff;-webkit-text-stroke:5px #34363a;paint-order:stroke fill;pointer-events:none;white-space:nowrap;animation:¤pop .8s var(--out) forwards}@keyframes ¤pop{from{transform:translate(-50%,0) scale(.6)}30%{transform:translate(-50%,-26px) scale(1.1)}to{transform:translate(-50%,-52px);opacity:0}}
§big{position:absolute;z-index:28;left:50%;top:46%;width:min(64vw,330px);translate:-50% -50%;pointer-events:none;animation:¤big .9s linear forwards}@keyframes ¤big{0%{transform:scale(.2)}14%{transform:scale(1.15) rotate(-6deg)}24%{transform:scale(.96) rotate(5deg)}34%{transform:rotate(-4deg)}80%{transform:rotate(3deg)}100%{transform:translateY(70vh) rotate(40deg)}}
§hill{position:absolute;inset:0 0 38%;background:url(fallback/play/hill.webp) 7% 100%/cover}
§end{position:absolute;inset:0;z-index:29;pointer-events:none}§end>div{position:absolute;text-align:center;font-size:21px}§end img{display:block;width:100%}
§end span{background:var(--paper);border:2px solid var(--ink);border-radius:8px 11px 7px 12px;padding:1px 10px 3px;white-space:nowrap}
§end>div{animation:¤thud .42s cubic-bezier(.4,1.5,.5,1)}@keyframes ¤thud{0%{transform:translateY(-120px) scale(1.1);opacity:0}55%{transform:scale(1.08,.86)}}
`;
const OLD = ['那片比我還老。', '老葉給它留著，它在樹上好好的。', '那片泡起來像在喝桌子。'];
const BUG = ['那個不能泡。', '牠比你早來，牠先吃。', '喔，有加料。'];
const PRAISE = { 4: '嗯。', 8: '嗯，嗯。', 12: '喔？', 17: '（眉毛動了一下）', 23: '你……以前採過？', 30: '（她停下來看你了。就一秒。）' };

export async function play({ w, host, sound, calm }) {
  const k = kit(host, 'pick', CSS), { root, c } = k;
  return run(k, async () => {
    const P = await k.race(pics({ shoot: 'play/shoot', old: 'play/oldleaf', bug: 'play/bug', hill: 'play/hill', hat: svg(240, 140, HAT), man: svg(240, 130, EYES), frog: svg(220, 144, FROG), frog2: svg(220, 144, FROG2), glass: svg(222, 124, GLASS), b0: svg(240, 184, BASK), b1: svg(240, 184, BASK + heap(9)), b2: svg(240, 184, BASK + heap(26)), b3: svg(240, 184, BASK + heap(70)), h0: hedge(['#5f8c42', '#76a24c', '#4f7b3e']), h1: hedge(['#537f3e', '#699647', '#467039']), h2: hedge(['#477338', '#5b8842', '#3c6435']) }));
    const d3 = await open3d(k, w, ['hill', 'hill_props'], { fov: 42, bg: '#cfe3e6' }); let gran = null, nod = 0, busy = 1, look = 0;
    if (d3) {
      const { st, packs: [hill, props] } = d3; st.scene.add(hill); gran = props.getObjectByName('teagran').clone(true); gran.position.copy(hill.getObjectByName('anchor_gran').position); gran.rotation.y = .12; const at = gran.position; st.scene.add(gran);
      const g = (n) => gran.getObjectByName('teagran_' + n), head = g('head'), L = g('arm_L'), Rr = g('arm_R'); let t = 0;
      st.onFrame((dt) => {
        const tall = st.portrait; st.cam.position.set(at.x + (tall ? .3 : 1.5), 1.35, at.z + (tall ? 3.1 : 3)); st.cam.lookAt(at.x + (tall ? .3 : 1.3), tall ? .62 : .78, at.z);
        t += dt * (calm ? 1.2 : 5 * busy); nod = damp(nod, 0, 5, dt); look = damp(look, busy ? 0 : 1, 6, dt);
        if (L) { L.rotation.x = lerp(-1 + Math.sin(t) * .5, 0, look); Rr.rotation.x = lerp(-1 + Math.sin(t + 2.6) * .5, 0, look); } if (head) head.rotation.set(.28 * (1 - look) + nod * .35, look * .3, 0);
      });
    } else { root.append(h('div', { class: c('hill') })); }

    const bed = h('div', { class: c('bed') }); root.append(bed);
    const rows = [0, 1, 2].map((r) => { const e = P['h' + r]; e.className = c('row'); e.style.zIndex = r * 2 + 2; bed.append(e); return e; });
    let cols, size, spots = [];
    const lay = () => {
      const W = root.clientWidth, H = bed.clientHeight; cols = clamp(Math.floor(W / 118), 3, 7); size = clamp(Math.min(W / cols * .82, H * .3), 84, 128);
      rows.forEach((e, r) => { e.style.top = H * (.12 + r * .27) + 'px'; }); spots.length = 0;
      for (let r = 0; r < 3; r++) for (let i = 0; i < cols; i++) spots.push({ r, x: (i + .5 + (r % 2 ? .12 : -.08)) * W / cols, y: H * (.12 + r * .27) + 42, it: null });
      for (const s of spots) if (s.r === 2 && s.x > W - 130 || s.r === 2 && s.x < 100) s.no = true;
    };
    lay(); k.on(window, 'resize', () => { for (const s of [...live]) s.kill(); lay(); });

    const bi = P.b0.cloneNode(), num = h('span', { class: c('n') }), basket = h('div', { class: c('bk') }, bi, num), clock = h('div', { class: c('tag time') }, '45 秒'); root.append(basket, clock);
    const live = new Set(), got = { shoot: 0, old: 0, bug: 0, odd: 0 }; let combo = 0, best = 0, bounce = 0, T = 45, on = false, talked = 0, shot = null, rank = 0;
    const keep = (r, f) => { if (r > rank) { rank = r; shot = f(); } }, bg = () => k.st ? k.st.snap() : P.hill;
    const say = (t, s = 1.8) => { k.say('採茶阿嬤', t); talked = s; nod = 1; };
    const pop = (x, y, t) => { const e = h('div', { class: c('pop'), style: `left:${clamp(x, 60, root.clientWidth - 60)}px;top:${y}px` }, t); root.append(e); k.go(async () => { await k.wait(.8); e.remove(); }); };
    const fly = (im, x, y, s) => k.go(async () => { // 弧線飛進茶簍
      const e = im.cloneNode(); e.className = c('fly'); e.style.width = s + 'px'; root.append(e); const b = basket.getBoundingClientRect(), o = root.getBoundingClientRect(), tx = b.left - o.left + b.width / 2, ty = b.top - o.top + b.height * .25, up = rnd(90, 150); let t = 0;
      const off = k.frame((dt) => { t = Math.min(1, t + dt / .42); const q = t * t * (3 - 2 * t); e.style.transform = `translate(${lerp(x, tx, q) - s / 2}px,${lerp(y, ty, q) - up * 4 * t * (1 - t) - s / 2}px) rotate(${t * 400}deg) scale(${1 - t * .55})`; });
      await k.until(() => t >= 1); off(); e.remove(); bounce = 1; const n = got.shoot + got.old + got.bug; num.textContent = got.shoot; const lv = P[n > 17 ? 'b2' : n > 0 ? 'b1' : 'b0']; if (bi.src !== lv.src) bi.src = lv.src;
      sound.fx(({ tone }) => tone(190, 120, .07, .09, 0, 'triangle'));
    });
    let vb = 0; k.frame((dt) => { vb += (-bounce * 260 - vb * 13) * dt; bounce += vb * dt; basket.style.transform = `scale(${1 + bounce * .12},${1 - bounce * .16})`; });

    function grow(kind) {
      const free = spots.filter((s) => !s.it && !s.no); if (!free.length) return; const s = any(free), im = P[kind === 'hat' ? 'hat' : kind], sz = size * (kind === 'shoot' ? 1 : kind === 'old' ? .92 : kind === 'bug' ? .85 : 1.12);
      const e = h('button', { class: c('it'), type: 'button', 'aria-label': { shoot: '嫩芽', old: '老葉', bug: '蟲', hat: '斗笠', frog: '青蛙', glass: '老花眼鏡' }[kind], style: `left:${s.x - sz / 2}px;top:${s.y - sz}px;width:${sz}px;height:${sz}px;z-index:${s.r * 2 + 1}` }, im.cloneNode());
      let y = 1, v = 0, t = 0, up = true, dead = false, hit = false; const life = lerp(2.3, 1.45, 1 - T / 45) + (kind === 'shoot' ? .35 : .5), ph = rnd(0, 6); s.it = e; bed.append(e);
      const kill = () => { if (dead) return; dead = true; off(); const had = document.activeElement === e; e.remove(); s.it = null; live.delete(me); if (had) step(1); };
      const off = k.frame((dt) => { // 彈出來：彈簧；縮回去：直線加速
        t += dt; if (up) { v += ((0 - y) * 210 - v * 15) * dt; y += v * dt; if (t > life && !hit) { up = false; v = 0; } } else { v += 9 * dt; y += v * dt; if (y > 1) return kill(); }
        e.style.transform = `translateY(${y * sz * .95}px) rotate(${calm ? 0 : Math.sin(t * 3 + ph) * 4}deg)`;
      });
      const me = { e, kill, x: s.x, take() {
        if (hit || !on) return; hit = true; const o = bed.offsetTop, x = s.x, yy = o + s.y - sz * .55;
        if (kind === 'shoot') {
          got.shoot++; combo++; best = Math.max(best, combo); const n = Math.min(combo, 12); sound.fx(({ tone, burst }) => { tone(420 + n * 34, 720 + n * 40, .07, .08); burst('highpass', 4200, .6, .035, .003, .05); });
          pop(x, yy - 20, combo > 2 ? `連 ${combo}` : '啵'); if (PRAISE[combo]) say(PRAISE[combo], 2.2); fly(P.shoot, x, yy, sz * .8); return kill();
        }
        if (/old|bug/.test(kind)) combo = 0;
        if (kind === 'old') { got.old++; say(any(OLD)); sound.fx(({ burst }) => { burst('lowpass', 700, 1, .16, .004, .12); burst('bandpass', 1500, 2, .05, .01, .15, .05); }); pop(x, yy, '喀'); fly(P.old, x, yy, sz * .8); return kill(); }
        if (kind === 'bug') {
          got.bug++; say(any(BUG)); sound.fx(({ tone }) => { tone(300, 900, .08, .16, 0, 'square'); tone(900, 340, .06, .3, .16, 'triangle'); }); const b = P.bug.cloneNode(); b.className = c('big'); root.append(b); k.go(async () => { await k.wait(.88); b.remove(); });
          keep(2, () => photo(bg(), [{ im: P.bug, x: 480, y: 290, w: 520, r: -.12 }], '採茶阿嬤', '那個不能泡。')); return kill();
        }
        got.odd++;
        if (kind === 'hat') { // 斗笠底下有人
          say('那頂是別人的。人還在下面。', 2.6); const q = P.man.cloneNode(); e.prepend(q); const top = e.lastChild; top.style.transition = calm ? '' : 'transform .3s cubic-bezier(.2,1.6,.4,1)'; top.style.transform = 'translateY(-46%) rotate(-10deg)'; sound.fx(({ tone }) => { tone(340, 520, .07, .12); tone(300, 210, .06, .3, .35, 'triangle'); });
          keep(4, () => photo(bg(), [{ im: P.man, x: 480, y: 420, w: 480 }, { im: P.hat, x: 465, y: 215, w: 540, r: -.14 }, { im: P.h1, x: 480, y: 610, w: 1400 }], '斗笠的主人', '……你採到我了。'));
        } else if (kind === 'frog') { say('不要吵牠，牠昨天叫整晚。', 2.4); e.firstChild.src = P.frog2.src; sound.fx(({ tone }) => { tone(150, 95, .16, .22, 0, 'sawtooth'); tone(140, 90, .13, .26, .3, 'sawtooth'); }); keep(3, () => photo(bg(), [{ im: P.frog2, x: 480, y: 330, w: 560 }, { im: P.h1, x: 480, y: 610, w: 1400 }], '青蛙', '我在睡覺。')); } else { say('啊！我找三天了。', 2.4); sound.fx(({ tone }) => { tone(660, 660, .06, .12); tone(990, 990, .06, .25, .12); }); fly(P.glass, x, yy, sz); return kill(); }
        k.go(async () => { await k.wait(1.1); up = false; v = 0; });
      } };
      live.add(me); k.on(e, 'pointerdown', (ev) => { ev.preventDefault(); me.take(); }); e.onclick = () => me.take();
    }
    // 鍵盤：左右鍵選、Enter 摘
    const step = (d) => { const a = [...live].filter((o) => o.e.isConnected).sort((p, q) => p.x - q.x); if (!a.length) return; const i = a.findIndex((o) => o.e === document.activeElement); a[(i + d + a.length) % a.length].e.focus({ preventScroll: true }); };
    k.on(window, 'keydown', (e) => { if (!on) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } });

    await k.panel('採茶阿嬤', ['點剛冒出來的嫩芽，一個芽帶兩片葉。老的不要，會動的也不要。', h('p', { class: 's' }, '45 秒。鍵盤用左右鍵選、Enter 摘。')], '開始採', true);
    say('好，你採你的，我採我的。', 3); on = true; let next = .2, odd = ['hat', 'frog', 'glass'].sort(() => Math.random() - .5), oddAt = [36, 25, 13], sec = 45;
    const off = k.frame((dt) => {
      T = Math.max(0, T - dt); next -= dt; talked -= dt; const s = Math.ceil(T); if (s !== sec) { sec = s; clock.textContent = s + ' 秒'; if (s <= 5 && s) sound.fx(({ tone }) => tone(700, 690, .04, .07)); }
      if (odd.length && T < oddAt[0]) { oddAt.shift(); grow(odd.shift()); }
      if (next <= 0 && live.size < cols * 2) { const r = Math.random(); grow(r < .66 ? 'shoot' : r < .86 ? 'old' : 'bug'); next = lerp(.78, .4, 1 - T / 45) * rnd(.75, 1.2); }
      if (talked < -5 && T > 6) say(any(['（她兩隻手都沒停過。）', '（她沒在看樹。她在看你。）', '等一下要不要吃飯？', '（她那邊的聲音像下雨。）']), 2);
    });
    await k.until(() => T <= 0); off(); on = false; for (const o of [...live]) o.kill(); busy = 0; clock.remove(); sound.fx(({ tone }) => { tone(520, 510, .07, .3); tone(390, 385, .07, .5, .25); });
    say('好，停。'); await k.wait(1.1);

    // 阿嬤的三大簍
    const n = got.shoot, end = h('div', { class: c('end') }), W = root.clientWidth, U = Math.min(W * .4, root.clientHeight * (W > 700 ? .3 : .175), 240), y0 = Math.min(root.clientHeight * .5, root.clientHeight - 280 - U * .95); root.append(end); basket.style.visibility = 'hidden';
    const thud = async (im, x, y, s, label, f) => { end.append(h('div', { style: `left:${x - s / 2}px;top:${y - s * .75}px;width:${s}px` }, im.cloneNode(), label && h('span', {}, label))); sound.fx(({ tone, burst }) => { tone(f, f * .4, .26, .2, .1); burst('lowpass', 600, .7, .14, .004, .1, .1); }); await k.wait(.55); };
    say(n ? `你的，${n} 個芽。` : '你的……有風。', 9); await thud(n > 17 ? P.b2 : n ? P.b1 : P.b0, W / 2 - U * 1.02, y0 + U * .95, U * .42, '你', 260); await k.wait(.7); say('我的。', 9);
    await thud(P.b3, W / 2 - U * .52, y0 + U * .2, U, null, 150); await thud(P.b3, W / 2 + U * .56, y0 + U * .26, U, null, 130); await k.wait(.35); await thud(P.b3, W / 2 + U * .06, y0 + U * .95, U * 1.1, '阿嬤，同樣 45 秒', 100);
    keep(1, () => photo(bg(), [{ im: P.b3, x: 420, y: 250, w: 330 }, { im: P.b3, x: 700, y: 260, w: 330 }, { im: P.b3, x: 570, y: 390, w: 350 }, { im: n ? P.b1 : P.b0, x: 180, y: 470, w: 130 }], '採茶阿嬤', '左邊那個小的是你的。')); await k.wait(.9);
    const [title, line] = got.bug >= 3 ? ['茶蟲經紀人', '你採的那幾隻，牠們自己會走回去。'] : got.old >= 6 ? ['老葉鑑賞家', '你專挑老的，是在敬老嗎？'] : got.odd >= 3 ? ['茶園失物招領處', '叫你採茶，你去找東西。眼鏡謝謝啦。'] : n >= 26 && !got.old && !got.bug ? ['阿嬤認證的手', '明天五點，我在這裡等你。'] : n >= 26 ? ['快手學徒', '手很快。再練個四十年。'] : n < 6 ? ['來茶園吹風的', '沒關係，風也是我們這裡的特產。'] : ['一心二葉實習生', '不錯，可以泡一杯。小杯的。'];
    k.hush(); await k.panel('採茶阿嬤', ['我剛剛還接了兩通電話。', h('p', { class: 's' }, `最多連續摘對 ${best} 個。`)], '收工');
    return { title, line, stats: `摘到 ${n} 個嫩芽、${got.bug} 隻蟲` + (got.old ? `、${got.old} 片老葉` : ''), photo: shot };
  });
}
