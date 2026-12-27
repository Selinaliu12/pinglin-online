// 摸狗。前半段是摸狗、摸貓、看戲共用的小工具（計時、字幕、手、平面版替身），後半段是遊戲
import { h, img } from '../ui.js';

/* ---------- 共用 ---------- */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const QUIT = Symbol('quit');
const CSS = `.pl-k{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;color:var(--ink)}
.pl-k-b{position:absolute;left:0;right:0;bottom:0;background:var(--paper) var(--tex);padding:8px max(20px,calc(50vw - 330px)) calc(14px + var(--sb));min-height:calc(124px + var(--sb))}
.pl-k-b::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:34px;background:url(fallback/ui/edge.webp) 0 100%/900px 34px repeat-x;pointer-events:none}
.pl-k-w{font:18px/1.3 var(--hand);color:var(--brick);min-height:23px}.pl-k-t{font:23px/1.45 var(--hand);min-height:2.9em;text-wrap:pretty}
.pl-k-h{position:absolute;left:50%;top:calc(14px + var(--st));translate:-50% 0;max-width:calc(100% - 208px);width:max-content;font:19px/1.35 var(--hand);padding:7px 18px 9px;text-align:center;text-wrap:balance;background:url(fallback/ui/chip.webp) center/100% 100%}
.pl-k-e{position:absolute;left:0;top:0;font:30px/1 var(--hand);white-space:nowrap;pointer-events:none;color:var(--brick);text-shadow:-2px 0 #fffdf6,2px 0 #fffdf6,0 -2px #fffdf6,0 2px #fffdf6,1px 1px #fffdf6,-1px -1px #fffdf6;animation:pl-k-e 1.1s ease-out both}
@keyframes pl-k-e{0%{opacity:0;transform:translate(-50%,-30%) scale(.5)}18%{opacity:1;transform:translate(-50%,-70%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-210%) scale(1)}}
.pl-k-hand{position:absolute;left:0;top:0;width:74px;height:84px;margin:-14px 0 0 -30px;pointer-events:none;transition:opacity .2s}.pl-k-hand svg{display:block;width:100%;height:100%;overflow:visible}
.pl-k-flat{position:absolute;inset:0;background:#d9ddd6 center 70%/cover}.pl-k-flat img{position:absolute;left:50%;transform-origin:50% 50%}
.calm .pl-k-e{animation:pl-k-e2 1.1s both}@keyframes pl-k-e2{0%{opacity:0;transform:translate(-50%,-100%)}20%,70%{opacity:1;transform:translate(-50%,-100%)}100%{opacity:0;transform:translate(-50%,-100%)}}`;
const HAND = `<svg viewBox="0 0 74 84" aria-hidden="true" stroke="#2b2d33" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M22 58 20 84H58L56 56z" fill="#d9a032"/><path d="M20 60C10 50 6 44 6 39c0-4 5-5 8-1l6 7-3-28c0-6 8-7 9 0l2 18 0-24c0-6 9-6 9 0l1 24 2-20c1-6 9-5 9 1l-1 22 4-13c2-5 9-3 8 3-1 11-3 22-7 32z" fill="#f3cfae"/></svg>`;
/** 開一個遊戲用的底：k.loop 每格呼叫、k.wait 秒、k.say 字幕；離開時所有等待都會停下 */
export function kit(host, calm) {
  if (!document.getElementById('pl-k-css')) document.head.append(h('style', { id: 'pl-k-css' }, CSS));
  const el = h('div', { class: 'pl-k' }), who = h('div', { class: 'pl-k-w' }), txt = h('div', { class: 'pl-k-t' }), bar = h('div', { class: 'pl-k-b', 'aria-live': 'polite' }, who, txt), tip = h('div', { class: 'pl-k-h', hidden: true }); el.append(tip, bar); host.append(el);
  let raf = 0, last = performance.now(), dead = false, gone = false; const fns = new Set(), waits = new Set(), offs = [];
  const tick = (now) => { if (dead) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; for (const f of [...fns]) f(dt); for (const q of [...waits]) if (q.f(dt)) { waits.delete(q); q.r(); } };
  raf = requestAnimationFrame(tick);
  const k = {
    el, bar, calm, get dead() { return dead; },
    on(t, e, f, o) { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); },
    loop(f) { fns.add(f); return () => fns.delete(f); },
    until(f) { return dead || gone ? Promise.reject(QUIT) : new Promise((r, j) => waits.add({ f, r, j })); },
    wait(s) { let t = 0; return k.until((dt) => (t += dt) >= s); },
    say(a, b) { who.textContent = a || ''; txt.classList.remove('ink'); void txt.offsetWidth; txt.classList.add('ink'); txt.textContent = b; },
    tip(t) { tip.hidden = !t; if (t) tip.textContent = t; },
    /** 冒出來的字或符號 */ pop(t, x, y, o = {}) { const e = h('span', { class: 'pl-k-e', style: `left:${clamp(x, 40, el.clientWidth - 40)}px;top:${Math.max(110, y)}px;${o.size ? `font-size:${o.size}px;` : ''}${o.color ? `color:${o.color}` : ''}` }, t); el.append(e); setTimeout(() => e.remove(), 1150); },
    end() { if (dead) return; dead = true; cancelAnimationFrame(raf); offs.forEach((f) => f()); for (const q of waits) q.j(QUIT); waits.clear(); el.remove(); },
  };
  k.on(host, 'quit', () => { for (const q of waits) q.j(QUIT); waits.clear(); gone = true; });
  return k;
}
/** 畫面上那隻手：跟著手指走，f(部位, 移動px, x, y) */
export function hand(k, actor, f) {
  const e = h('div', { class: 'pl-k-hand', html: HAND }); k.el.insertBefore(e, k.bar); const s = { el: e, x: 0, y: 0, down: false, part: null, idle: 0, demo: true, total: 0, off: false }; let id = null, t = 0;
  const put = () => { e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${s.down ? -6 : 0}deg)`; }, xy = (ev) => { const r = k.el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  k.on(k.el, 'pointerdown', (ev) => { if (s.off || ev.target.closest('button')) return; id = ev.pointerId; try { k.el.setPointerCapture(id); } catch {} s.demo = false; s.down = true; s.idle = 0; [s.x, s.y] = xy(ev); s.part = actor.hit(s.x, s.y); put(); if (s.part) f(s.part, 14, s.x, s.y); });
  k.on(k.el, 'pointermove', (ev) => { if (s.off || (s.down && ev.pointerId !== id) || (!s.down && ev.pointerType !== 'mouse')) return; const [x, y] = xy(ev), d = Math.hypot(x - s.x, y - s.y); if (s.demo && !s.down) return; s.x = x; s.y = y; put(); if (!s.down) return; s.idle = 0; s.part = actor.hit(x, y); if (s.part) { s.total += d; f(s.part, Math.min(d, 90) * 500 / clamp(Math.min(k.el.clientWidth, k.el.clientHeight), 340, 760), x, y); } });
  const up = (ev) => { if (ev.pointerId === id) { s.down = false; s.part = null; id = null; put(); } }; k.on(k.el, 'pointerup', up); k.on(k.el, 'pointercancel', up);
  k.loop((dt) => { t += dt; if (!s.down) s.idle += dt; if (s.demo) { const [x, y] = actor.at('back'); s.x = x + (k.calm ? 0 : Math.sin(t * 3) * 46); s.y = y; put(); } e.style.opacity = s.off ? 0 : 1; });
  return s;
}
/** 主角：3D 用 world 的 pet()，手繪版用一張圖做同樣的動作 */
export async function actor(w, k, id, below = 150) {
  if (!w.flat && w.pet) { await Promise.race([w.loadPals?.().catch(() => {}), k.wait(8)]); const c = w.pet(id); c.eyes = (n) => c.rig.eyes(n); c.sq = (v) => { c.rig.sq = v; }; c.spin = (v) => { c.rig.spin = v; }; c.hop = 0; c.live = () => { const g = c.rig.root; g.position.y += c.hop; }; return c; }
  const dog = id === 'dog', pic = img('people/' + id), box = h('div', { class: 'pl-k-flat', style: `background-image:url(fallback/scene/${dog ? 'shop' : 'back'}.webp)` }, pic); k.el.prepend(box); await pic.decode().catch(() => {});
  const Z = dog ? { head: [.14, .16], ear: [.27, .4], chin: [.16, .72], back: [.5, .12], butt: [.78, .22], belly: [.55, .66], paw: [.3, .9], tail: [.94, .75] } : { head: [.45, .06], cheek: [.65, .28], chin: [.45, .42], back: [.85, .55], belly: [.45, .68], paw: [.35, .93], tail: [.9, .88] };
  const c = { flat: true, a: { look: 0, nod: 0, tilt: 0, wag: 0, kick: 0, ear: 0, pawL: 0, pawR: 0 }, zones: Object.keys(Z), shake: 0, hop: 0, _p: dog ? 'lie' : 'sit', _q: 1, _s: 0, live() {}, eyes() {}, pose(n) { c._p = n; }, sq(v) { c._q = v; }, spin(v) { c._s = v; }, hide() {}, look() { return Promise.resolve(true); }, snap: () => null, close() { box.remove(); },
    at(n) { const r = pic.getBoundingClientRect(), b = k.el.getBoundingClientRect(); const m = c._p === 'belly', [u, v] = Z[n]; return [r.left - b.left + (m ? 1 - u : u) * r.width, r.top - b.top + (m ? 1 - v : v) * r.height]; },
    hit(x, y, zs = c.zones) { let b = null, bd = Math.max(60, pic.clientWidth * .3); for (const n of zs) { const [u, v] = c.at(n), d = Math.hypot(u - x, v - y); if (d < bd) { bd = d; b = n; } } return b; } };
  const W = Math.min(k.el.clientWidth * .7, 420) * (dog ? 1 : .62); pic.style.cssText = `width:${W}px;margin-left:${-W / 2}px;bottom:${below + 40}px`; let r = 0;
  k.loop(() => { const t = c._p === 'belly' ? 180 : c._p === 'stand' ? -6 : 0; r += (t - r) * .15; const a = c.a, j = c.shake ? (Math.random() - .5) * 200 * c.shake : 0; c.shake *= .85; pic.style.transform = `translate(${j}px,${-c.hop * 300}px) rotate(${r + c._s * 57 + a.tilt * 12 + a.wag * 2 + a.kick * 5 - a.pawR * 6}deg) scale(${1 / Math.sqrt(c._q)},${c._q})`; });
  return c;
}
export const ready = (host) => host.dispatchEvent(new Event('ready'));
export const bark = (s, n = 1) => s.fx(({ tone, burst }) => { for (let i = 0; i < n; i++) { tone(520, 190, .13, .13, i * .24, 'sawtooth'); burst('bandpass', 900, 1.2, .1, .01, .1, i * .24); } });

/* ---------- 摸狗：文字 ---------- */
const HI = '狗（心裡想）';
const WRONG = {
  head: '摸頭。嗯，大家都從這裡開始。', ear: '耳朵不錯。但不是最不錯的地方。', chin: '下巴給你抬一下。只是禮貌。', back: '背很長，你慢慢找。', butt: '屁股？你跟我很熟嗎。',
  belly: '肚子要熟的人才能摸。', paw: '腳還我。', tail: '尾巴在忙，不要跟它握手。',
};
const AGAIN = ['這裡剛剛摸過了。你有在記嗎。', '又是這裡。你是不是迷路了。', '好啦，這裡也不是不行。'];
const MORE = '還有一個地方更癢。我不講，你猜。';
const YES = { ear: '等一下。耳朵後面那裡，再一次。', chin: '下巴。對，下巴。你是專業的。', butt: '尾巴前面那一塊！我自己抓不到！', back: '背的正中間！八年了，終於有人懂。' };
const HOT = { head: ['ear', 'chin'], ear: ['head', 'back'], chin: ['head', 'paw'], back: ['butt', 'ear', 'belly'], butt: ['back', 'tail'], belly: ['back'], paw: ['chin'], tail: ['butt'] };
const END = {
  self: ['人肉抓癢板', '你都不動，我自己來比較快。'],
  fly: ['狗界直升機駕駛', '我剛剛有離開地球表面。你也看到了吧。'],
  lost: ['一直摸錯還是被原諒的人', '全身你都摸過一遍了。也算有誠意。'],
  first: ['一出手就中的人', '你是不是先問過別的狗？'],
  nap: ['催眠系按摩師', '太舒服了，我中間睡著三次。'],
};

/* ---------- 摸狗：玩法 ---------- */
export async function play({ w, host, sound, calm, dogWith, fav }) {
  const k = kit(host, calm); let d = null;
  try {
    d = await actor(w, k, 'dog'); const a = d.a; const all = ['ear', 'chin', 'butt', 'back'].sort(() => Math.random() - .5); fav ||= all[0]; let sayT = 0, again = 0;
    let t = 0, wag = .15, heat = 0, phase = 1, power = 0, top = 0, kickT = 0, spin = 0, vs = 0, hop = 0, rubs = 0, love = 0, found = false, heartT = 0, photo = null, nod = 0, shakeT = 0, nap = false, shook = false, scratchT = 0; const tried = new Set(), acc = {};
    d.look({ w: 1.02, h: .75, y: .16, a: .12, e: .62, d: calm ? .1 : .9, below: 150 }); ready(host);
    k.say('你', dogWith ? '又想摸牠了。牠好像早就在等。' : '蹲下來，手慢慢伸過去。'); k.tip('用手指摸摸看，找牠最喜歡的地方');
    const hd = hand(k, d, (part, px, x, y) => {
      rubs += px / 130; acc[part] = (acc[part] || 0) + px; if (phase === 3) return;
      if (phase === 2) { power = clamp(power + px / 3000); return; }
      heat = part === fav ? 1 : HOT[fav].includes(part) ? .5 : .12; a.look += ((x < d.at('head')[0] ? -.3 : .3) - a.look) * .05;
      if ((scratchT -= px) < 0) { scratchT = 150; sound.fx(({ burst }) => burst('bandpass', 2400, .8, .035, .02, .1)); }
      if (part === fav) { love += px; if ((heartT -= px) < 0) { heartT = 110; k.pop('♥', x, y - 30); } if (!found && acc[part] > 130) { found = true; sayT = 2; k.say(HI, YES[fav]); k.tip('就是這裡，不要停'); bark(sound); } }
      else if (!found && sayT <= 0 && tried.has(part) && acc[part] > 420) { acc[part] = 0; sayT = 1.6; k.say(HI, AGAIN[again++ % 3]); }
      else if (!found && sayT <= 0 && !tried.has(part) && acc[part] > 170) { tried.add(part); sayT = 1.6; k.say(HI, WRONG[part]); if (part === 'paw' || part === 'tail') { nod = .5; k.pop('？', ...d.at('head')); } else k.pop(heat > .3 ? '！' : '…', ...d.at('head')); if (tried.size === 2) k.tip('看尾巴：搖越快，越接近'); }
    });
    k.loop((dt) => {
      t += dt; sayT -= dt; const hot = hd.down && hd.part ? heat : found ? .3 : .08; wag += (hot - wag) * (1 - Math.exp(-6 * dt)); nod *= Math.exp(-4 * dt);
      if (phase === 1) { a.wag = Math.sin(t * (3 + wag * 16)) * (.12 + wag * .6); a.nod = (calm ? 0 : Math.sin(t * 1.7) * .02) - nod - (hot > .9 ? .22 : 0); a.tilt += ((hot > .9 ? .35 * Math.sin(t * 5) : 0) - a.tilt) * .1; d.sq(1 + (hot > .9 && !calm ? Math.sin(t * 13) * .02 : 0)); }
      if (phase === 2) {
        power = clamp(power - dt * (hd.down ? .12 : .3)); top = Math.max(top, power); kickT += dt * (4 + power * 34); a.kick = Math.sin(kickT) * (.2 + power * .75); a.wag = Math.sin(t * 9) * (.2 + power * .4); a.tilt = Math.sin(t * 3) * .12 * power; a.nod = -.1;
        if (kickT % 6.283 < dt * (4 + power * 34)) sound.fx(({ tone }) => tone(70 + power * 130, 45 + power * 60, .1 + power * .1, .07, 0, 'triangle'));
        vs += ((power > .68 ? (power - .6) * 34 : 0) - vs) * (1 - Math.exp(-2.5 * dt)); spin += vs * dt * (calm ? .35 : 1); d.spin(spin); hop += ((power > .85 ? .16 + Math.sin(t * 20) * .02 : 0) - hop) * (1 - Math.exp(-5 * dt)); if (power > .7 && !calm) d.shake = .006 * power;
      } else if (phase === 3) { hop *= Math.exp(-6 * dt); spin += (Math.round(spin / 6.2832) * 6.2832 - spin) * (1 - Math.exp(-4 * dt)); if (shakeT <= 0 && !shook) d.spin(spin); if (shakeT > 0) { shakeT -= dt; d.spin(spin + Math.sin(t * 48) * .16 * clamp(shakeT * 2)); a.look = Math.sin(t * 40) * .7 * clamp(shakeT * 2); } }
      d.hop = hop; d.live();
    });
    if (d.onFrame) d.onFrame(() => d.live());
    // 1. 找地方
    let self = false, gave = false; await k.until(() => { if (hd.idle > (hd.demo ? 14 : 9) && !found) self = true; return self || love > 900 || (!found && t > 50); });
    if (!self && found) {                                                                 // 第二個地方
      bark(sound); k.say(HI, MORE); k.tip('還有一個地方，再找找'); fav = all.find((x) => x !== fav); found = false; love = 0; for (const n in acc) acc[n] = 0; tried.delete(fav); sayT = 1.8; const t0 = t; hd.idle = 0; await k.until(() => love > 900 || (!found && (t - t0 > 32 || hd.idle > 10)));
    }
    if (self) {
      k.tip(''); phase = 3; hd.off = false; k.say('你', '手停在那裡，沒有動。'); d.pose('stand'); d.look({ w: 1.25, h: 1.05, y: .3, a: .12, e: .42, d: calm ? .1 : .8, below: 150 }); await k.wait(1); k.say(HI, '好，我自己來。'); bark(sound);
      const go = k.loop((dt) => { hd.demo = false; const [x, y] = d.at('back'); hd.x = x; hd.y = y - 6; hd.el.style.transform = `translate(${x}px,${y - 6}px)`; a.wag = Math.sin(t * 14) * .6; a.tilt = Math.sin(t * 7) * .3; d.spin(Math.sin(t * 6) * .16); if ((heartT -= dt * 300) < 0) { heartT = 120; k.pop('♥', x + Math.sin(t * 9) * 50, y - 20); } });
      await k.wait(2.6); photo = d.snap(); await k.wait(.6); go();
    } else {
      if (!found) { k.say(HI, `算了，直接跟你說，是${{ ear: '耳朵後面', chin: '下巴', butt: '尾巴前面', back: '背' }[fav]}。`); gave = true; await k.wait(2.2); }
      // 2. 翻肚
      hd.off = true; k.tip(''); k.say(HI, '好了好了，肚子也給你。'); d.pose('belly'); a.look = 0; bark(sound, 2); d.look({ w: 1.05, h: .85, y: .18, a: .1, e: .85, d: calm ? .1 : .7, below: 150 }); phase = 2; await k.wait(1); hd.off = false; hd.down = false;
      const g = h('div', { style: 'position:absolute;left:50%;top:calc(94px + var(--st));translate:-50% 0;width:min(250px,64vw);font:18px/1.3 var(--hand);text-align:center;pointer-events:none' }, h('div', { style: 'height:16px;border:2px solid var(--ink);border-radius:9px 7px 10px 8px;background:#fffdf6;overflow:hidden' }, h('i', { style: 'display:block;height:100%;background:var(--brick);transform-origin:0 50%' })), h('span', { style: 'display:inline-block;margin-top:3px;padding:0 10px;background:#fffdf6;border-radius:6px' }, '後腳轉速：怠速')), fill = g.querySelector('i'), lab = g.querySelector('span'); k.el.append(g);
      k.tip('用力搓肚子，看後腳會怎樣'); let p2 = 0, up = 0, said = 0; const said1 = ['後腳不是我在動的。', '它自己會這樣。', '等等，地板在轉。', '停——不對，不要停！'];
      await k.until((dt) => {
        p2 += dt; fill.style.transform = `scaleX(${power.toFixed(3)})`; lab.textContent = '後腳轉速：' + (power < .15 ? '怠速' : power < .45 ? '騎腳踏車' : power < .7 ? '騎機車' : power < .88 ? '準備起飛' : '起飛');
        const s = power > .85 ? 4 : power > .62 ? 3 : power > .38 ? 2 : power > .15 ? 1 : 0; if (s > said && sayT <= 0) { said = s; sayT = 1.5; k.say(HI, said1[s - 1]); if (s > 2) k.pop('！！', ...d.at('head')); }
        if (power > .85) { up += dt; if (up > .5 && !photo) photo = d.snap(); } return up > 3 || p2 > 19 || (p2 > 7 && hd.idle > 4.5);
      });
      g.remove(); hd.off = true; k.tip(''); phase = 3; a.kick = 0;
      if (up <= .5) { nap = true; k.say('你', '牠的後腳慢慢停下來。睡著了。'); sound.fx(({ burst }) => { for (let i = 0; i < 2; i++) burst('lowpass', 260, 2, .16, .4, .6, i * 1.4); }); a.wag = 0; for (let i = 0; i < 3; i++) { k.pop('Z', d.at('head')[0] + i * 14, d.at('head')[1], { color: 'var(--blue)' }); if (i === 1) photo ||= d.snap(); await k.wait(.7); } }
      else { k.say(HI, '（正在降落）'); sound.fx(({ tone }) => tone(420, 70, .1, .9, 0, 'triangle')); await k.wait(1.2); }
    }
    // 3. 起來、甩一甩、跟你走
    d.look({ w: 1.5, h: 1, y: .3, a: -.45, e: .3, d: calm ? .1 : .8, below: 150 }); a.nod = a.tilt = a.look = 0; d.pose('stand'); await k.wait(.6); shakeT = 1.1; shook = true; sound.fx(({ burst }) => { for (let i = 0; i < 9; i++) burst('bandpass', 700, 1, .09, .01, .06, i * .1); }); await k.wait(1.3); d.pose('sit'); d.spin(spin); bark(sound); k.loop(() => { a.wag = Math.sin(t * 12) * .5; });
    k.say('你', dogWith ? '牠本來就跟著你。現在更甩不掉了。' : '你站起來要走，牠也站起來了。'); await k.wait(2.2);
    const e = self ? 'self' : gave || tried.size >= 5 ? 'lost' : nap ? 'nap' : tried.size === 0 ? 'first' : 'fly';
    return { title: END[e][0], line: `狗：「汪。」（意思是：${END[e][1]}）`, stats: (self ? ['牠自己蹭了 23 下', '你出的力：0'] : [`摸了 ${Math.max(1, Math.round(rubs))} 下`, `找了 ${Math.min(8, tried.size + 1)} 個地方`, `後腳最高 ${Math.round(top * 420)} 轉`]).join('、'), photo };
  } catch (e) { if (e === QUIT) return null; throw e; } finally { d?.close(); k.end(); }
}
