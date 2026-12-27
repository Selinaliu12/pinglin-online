// 看一場布袋戲。台詞、分支都在最上面，改字不用動程式
import { h } from '../ui.js';
import { kit, ready, clamp, bark, QUIT } from './dog.js';

const TXT = {
  // 選位子
  come: ['你', '整排椅子都是空的，只有一位阿嬤。要坐哪？'],
  mid1: ['隔壁阿嬤', '同學，那個位子有人坐了。'],
  mid2: ['你', '（左看，右看。沒有人啊。）'],
  mid3: ['隔壁阿嬤', '正中間是留給神明坐的。來，坐我旁邊，一樣清楚。'],
  mid4: ['你', '你小聲說了不好意思，往旁邊挪。'],
  side1: ['隔壁阿嬤', '內行喔。正中間是留給神明的，我們坐旁邊就好。'],
  dogseat: ['隔壁阿嬤', '狗也有位子？好啦，牠坐得比你直。'],
  // 扮仙：只有旁白和鑼鼓
  fairy1: ['', '鑼鼓響了。戲還沒開始，要先「扮仙」。'],
  fairy2: ['', '這一段是演給神明看的，唱的都是吉祥話。'],
  fairy3: ['', '祝大家平安，祝茶園好收成。'],
  fairy4: ['', '好，接下來換我們看。'],
  // 大俠出場
  hero1: ['大俠', '茶山，由我守護。我就是——茶大俠！'],
  hero2: ['大俠', '……今天觀眾，一位？'],
  hero3: ['隔壁阿嬤', '兩位啦。'],
  hero3d: ['隔壁阿嬤', '兩位啦。還有一隻狗。'],
  hero4: ['大俠', '好。人越少，我越不會緊張。'],
  hero5: ['大俠', '我行走江湖二十年，什麼都不怕！'],
  bug1: ['', '（喀滋。喀滋。喀滋。）'],
  hero6: ['大俠', '是誰，在我的茶園吃餅乾？'],
  // 第一次喊話：誠實
  a1: ['大俠', '後面？'], a2: ['大俠', '沒有啊。'], a3: ['台下', '後面啦！！'], a4: ['大俠', '你們是不是在……'],
  // 第一次喊話：騙他
  b1: ['大俠', '那就好。我來練劍。'], b2: ['偷茶蟲', '痛。'], b3: ['大俠', '不好意思。'], b4: ['偷茶蟲', '沒關係，你練你的。'], b5: ['大俠', '謝謝，你人真……'],
  scream: ['大俠', '蟲啊啊啊啊啊！'],
  up: ['', '大俠什麼都不怕。除了蟲。'],
  bug2: ['偷茶蟲', '他每次都這樣嗎？'],
  bug3: ['偷茶蟲', '我只吃最嫩的那兩片。老葉我不吃，我有原則。'],
  hero7: ['大俠', '把茶葉吐出來！'],
  bug4: ['偷茶蟲', '（嗝。）……來不及了。'],
  // 第二次喊話：打
  c1: ['大俠', '看我的——採茶十八式！第一式！'], c2: ['偷茶蟲', '第二式呢？'], c3: ['大俠', '我只學到第一式。'], c4: ['', '不管了，先追再說。'], c5: ['偷茶蟲', '等一下，現在是誰追誰？'],
  bonk: ['', '（叩。）'],
  c6: ['偷茶蟲', '奇怪，你的劍怎麼在我這？'], c7: ['大俠', '劍就算了，我的手也在你那。'],
  // 第二次喊話：談
  d1: ['大俠', '好，用講的。你一天吃幾片？'], d2: ['偷茶蟲', '三片。'], d3: ['大俠', '三片還好嘛。'], d4: ['偷茶蟲', '三片山坡。'], d5: ['大俠', '…………'], d6: ['大俠', '那你，會口渴嗎？'], d7: ['偷茶蟲', '會。從來沒有人問過我。'], d8: ['', '兩個人越聊越近，忘了自己是偶。'],
  // 阿嬤登場
  gran1: ['茶園阿嬤', '是誰在我的茶園跑來跑去！'],
  gran1d: ['茶園阿嬤', '是誰在我的茶園聊天！'],
  both: ['大俠、偷茶蟲', '他！'],
  gran2: ['茶園阿嬤', '台下的，你說，怎麼辦？'],
  // 結局
  all1: ['茶園阿嬤', '好，掃！'], all2: ['大俠', '等一下，我是主角耶——'], all3: ['茶園阿嬤', '主角也不能踩我的茶。'],
  swap1: ['茶園阿嬤', '手上有劍的，留下來當大俠。'], swap2: ['偷茶蟲', '我？'], swap3: ['大俠', '那我演什麼？'], swap4: ['茶園阿嬤', '蟲。'], swap5: ['大俠', '…………喀滋。'],
  work1: ['茶園阿嬤', '愛吃是不是？去吃雜草。'], work2: ['偷茶蟲', '有沒有嫩一點的雜草？'], work3: ['茶園阿嬤', '做滿三個月再說。'], work4: ['大俠', '阿嬤，那我呢？'], work5: ['茶園阿嬤', '你也還在試用期。'],
  pal1: ['大俠', '阿嬤不要掃！他是我朋友！'], pal2: ['茶園阿嬤', '認識多久了？'], pal3: ['大俠', '三分鐘。'], pal4: ['茶園阿嬤', '好。那你們兩個一起掃。'], pal5: ['偷茶蟲', '（小聲）當你的朋友好累。'],
  // 謝幕
  bowA: ['大俠', '剛剛喊「後面」的那位，謝謝。下次早一點。'],
  bowB: ['大俠', '剛剛說「沒有」的那位，我記住你了。'],
  note: ['', '這齣戲是我們編的。但十一月底，廟前真的會搭臨時的布袋戲台。'],
};
const ASK = [
  ['對台上喊話', '在你後面！', '沒有，你聽錯了'],
  ['對台上喊話', '大俠，上啊！', '你們先坐下來談'],
  ['對台上喊話', '阿嬤，掃出去！', '留下來做事啦'],
];
const SLOW = ['隔壁阿嬤', '不好意思喊喔？我幫你。']; // 太久沒選，阿嬤替你喊
const END = {
  all: { name: '全部掃出去', title: '掃把的共犯', line: '茶園阿嬤：「下次來，先幫我掃地再看戲。」' },
  swap: { name: '蟲當大俠', title: '最會換角的觀眾', line: '偷茶蟲：「謝謝你。我媽要是知道我當大俠，會哭。」' },
  work: { name: '試用期', title: '幫蟲找到工作的人', line: '偷茶蟲：「雜草其實還可以。你要不要吃一口？」' },
  pal: { name: '三分鐘的朋友', title: '台下的和事佬', line: '大俠：「都是你叫我們談。談完還要掃地。」' },
};

const CSS = `.pl-show .pl-k-b{min-height:calc(150px + var(--sb))}.pl-show .pl-k-t{font-size:clamp(25px,7vw,32px);line-height:1.35;min-height:2.7em}.pl-show .pl-k-w{font-size:19px}
.pl-show-c{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:2px}.pl-show-c .btn{min-height:60px;font-size:21px;padding:4px 10px 6px}.pl-show-m{height:5px;margin:0 2px 8px;background:var(--brick);transform-origin:0 50%;border-radius:3px}
.pl-show-f{position:absolute;inset:0;overflow:hidden;background:linear-gradient(#5b8443 45%,#aaa89f 45%)}.pl-show-g{--o:min(92vw,640px,84vh);position:absolute;left:50%;top:36%;width:calc(var(--o)/.319);aspect-ratio:1280/800;translate:-50% -50.5%;background:url(fallback/play/stage.webp) 0 0/100% 100%}
.pl-show-v{position:absolute;left:33.9%;top:39%;width:32.2%;height:23.2%;overflow:hidden;background:radial-gradient(circle at 18% 22%,#e08a5a 0 7%,#0000 7.5%),radial-gradient(ellipse 60% 55% at 25% 100%,#7fa36a 98%,#0000),radial-gradient(ellipse 70% 70% at 80% 105%,#94b57c 98%,#0000),#f0dcae}
.pl-show-v>div{position:absolute;left:50%;bottom:0;width:22%;transform-origin:50% 90%}.pl-show-v svg{display:block;width:100%;overflow:visible}.pl-show-v i{position:absolute;top:0;bottom:0;width:50.5%;background:repeating-linear-gradient(90deg,#a5302a 0 14px,#8c241f 14px 24px);z-index:5}.pl-show-v i:nth-of-type(1){left:0;transform-origin:0 0}.pl-show-v i:nth-of-type(2){right:0;transform-origin:100% 0}`;
const face = (extra) => `<circle cx="50" cy="42" r="21" fill="#f3d3b4"/>${extra}`, svg = (s) => `<svg viewBox="0 0 100 120" fill="none" stroke="#2b2d33" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
const ART = {
  hero: svg('<g class="ar"><path d="M34 74 6 66" stroke-width="11" stroke="#4f8a5b"/><path d="M8 66 0 22l8-10 5 12z" fill="#8fbf7a"/></g><path d="M36 60h28l14 58H22z" fill="#4f8a5b"/>' + face('<path d="M18 34 50 8l32 26z" fill="#d9b56a"/><path d="M39 42h7M55 42h7M43 53q7 4 14 0"/>')),
  bug: svg('<path d="M24 62q26-14 52 0l6 50H18z" fill="#9fc25d"/><circle cx="50" cy="42" r="26" fill="#b5d36e"/><path d="M40 18 34 4M60 18l6-14"/><path d="M28 30l17 5M72 30l-17 5" stroke-width="8"/><path d="M39 44v1M61 44v1" stroke-width="7"/><path d="M42 56q8 5 16 0"/>'),
  gran: svg('<g class="ar"><path d="M34 74 12 68" stroke-width="11" stroke="#8b5a8c"/><path d="M12 100V18" stroke="#8a6a4a" stroke-width="5"/><path d="M2 18h20L18-6H6z" fill="#d9b56a"/></g><path d="M36 60h28l12 58H24z" fill="#8b5a8c"/>' + face('<path d="M29 40q0-24 21-24t21 24q-20-14-42 0z" fill="#b9bcc0"/><circle cx="50" cy="13" r="8" fill="#b9bcc0"/><path d="M38 44h8M55 44h8M43 55q7-4 14 0"/>')),
};

const BIG = 1.5; // 戲偶放大一點，手機上才看得清楚表情
export async function play({ w, host, sound, calm, dogWith, seat, picks = [] }) {
  const k = kit(host, calm), adds = []; let c = null, stage = null; k.el.classList.add('pl-show'); if (!document.getElementById('pl-show-css')) document.head.append(h('style', { id: 'pl-show-css' }, CSS));
  try {
    if (!w.flat && w.cine) { stage = w.stage; if (!stage) stage = await Promise.race([w.loadStage().catch(() => null), k.wait(12).then(() => null)]); if (stage) c = w.cine(); }
    /* ---------- 台上三個偶：同一組數字，3D 和手繪版各自畫 ---------- */
    const P = {}; let t = 0, talk = null, curtain = 0, cur = 0, turn = false, V = null, draw;
    for (const n of ['hero', 'bug', 'gran']) P[n] = { n, x: 0, y: 0, ry: 0, rz: 0, hd: 0, aL: 0, aR: 0, on: false, jit: 0, walk: 0, dizzy: 0 };
    const extra = (p) => { const m = calm ? .4 : 1, j = p.jit * m; return [Math.sin(t * 61) * .02 * j, (talk === p.n ? Math.abs(Math.sin(t * 11)) * .028 * m : 0) + Math.abs(Math.sin(t * 13)) * .045 * p.walk * m + Math.sin(t * 2 + p.n.length) * .004, Math.sin(t * 13) * .09 * p.walk * m + (talk === p.n ? Math.sin(t * 7) * .05 * m : 0) + Math.sin(t * 53) * .05 * j]; };
    if (c) {
      const N = {}; for (const n in P) { const g = stage.getObjectByName('pp_' + n); N[n] = { g, H: stage.getObjectByName(`pp_${n}_head`), L: stage.getObjectByName(`pp_${n}_arm_L`), R: stage.getObjectByName(`pp_${n}_arm_R`) }; }
      const cl = stage.getObjectByName('curtain_L'), cr = stage.getObjectByName('curtain_R'), spare = N.hero.R.clone(true); spare.position.copy(N.bug.R.position); spare.visible = false; N.bug.g.add(spare); adds.push(spare);
      draw = () => { for (const n in P) { const p = P[n], q = N[n]; q.g.visible = p.on; if (!p.on) continue; const [bx, by, brz] = extra(p); q.g.scale.setScalar(BIG); q.g.position.set(p.x + bx, 1.35 + p.y * (p.y < 0 ? BIG : 1) + by, -.36 + (n === 'gran' ? .14 : n === 'bug' ? -.05 : 0)); q.g.rotation.set(0, p.ry, p.rz + brz); q.H.rotation.z = p.hd + p.dizzy * Math.sin(t * 9) * .35; q.L.rotation.z = p.aL; q.R.rotation.z = -p.aR; }
        N.hero.R.visible = !P.hero.lost; spare.visible = !!P.hero.lost; N.bug.R.visible = !P.hero.lost; spare.rotation.z = -P.bug.aR; cl.scale.x = cr.scale.x = 1 - cur * .86; };
    } else {
      const v = h('div', { class: 'pl-show-v' }), I = [h('i'), h('i')], E = {}; for (const n in P) v.append(E[n] = h('div', { html: ART[n], hidden: true })); v.append(...I); k.el.prepend(h('div', { class: 'pl-show-f' }, h('div', { class: 'pl-show-g' }, v))); V = v;
      draw = () => { for (const n in P) { const p = P[n], e = E[n]; e.hidden = !p.on; if (!p.on) continue; const [bx, by, brz] = extra(p), W = v.clientWidth / 2.4; e.style.transform = `translate(${(p.x + bx) * W - e.offsetWidth / 2}px,${-(p.y + by) * W}px) rotate(${-(p.rz + brz + p.hd * .4) * 57}deg) scaleX(${Math.cos(p.ry) < -.2 ? -1 : 1})`; const a = e.querySelector('.ar'); if (a) { a.style.transformOrigin = '34px 74px'; a.style.transform = `rotate(${p.aR * 57}deg)`; a.style.opacity = n === 'hero' && P.hero.lost ? 0 : 1; } } I.forEach((e) => { e.style.transform = `scaleX(${1 - cur * .9})`; }); };
    }
    /* ---------- 台下 ---------- */
    let me = null, gran = null, look = () => Promise.resolve(), dogUp = 0;
    if (c) {
      const W = (x, y, z) => stage.localToWorld(new c.T.Vector3(x, y, z)).toArray(); c.hide('player', 'granny');
      const put = (n, x, y, z) => { const g = c.person(n); g.position.set(x, y, z); g.rotation.y = Math.PI; stage.add(g); adds.push(g); return g; };
      gran = put('granny', 1.56, -.03, 2.23); me = put('player', .78, -.24, 2.5); for (const s of 'LR') { me.getObjectByName('player_leg_' + s).rotation.x = -1.45; me.getObjectByName('player_arm_' + s).rotation.x = -.55; } me.visible = false;
      if (dogWith) { const [x, y, z] = W(-.78, .43, 2.45); c.seatDog(x, y, z, 0); }
      const sub = 190;
      look = (kind, x = 0, d = .8) => { if (calm) d = .01; if (kind === 'seat') { const D = c.dist(3.3, 2, sub); return c.view(W(.25, 2.7, 2.6 + D * .86), W(.25, .9, 1.4), d); } if (kind === 'side') return c.portrait ? c.view(W(-.1, 2.3, 5.3), W(.85, .95, 2.2), d) : c.view(W(-.25, 1.75, 3.9), W(1.2, 1.05, 2.3), d); if (kind === 'dog') return c.view(W(-.62, 1.25, .95), W(-.8, .66, 2.45), d); if (kind === 'crowd') return c.view(c.portrait ? W(.75, 2.9, .4) : W(.25, 2.3, .55), c.portrait ? W(1.12, .45, 2.6) : W(.3, .55, 2.9), d); const near = kind === 'close', w0 = near ? 1.45 : 2.5, D = Math.max(1.9, c.dist(w0, near ? .8 : 1.35, sub)), lim = Math.max(0, 1.25 - w0 / 2); x = clamp(x, -lim, lim); return c.view(W(x * .9 + (near ? 0 : .06), 1.98, D - .3), W(x, near ? 1.72 : 1.78, -.3), d); };
      c.onFrame(() => { if (dogWith) { const a = c.dogRig.a; a.wag = Math.sin(t * 9) * .3; a.look = clamp((P.bug.on ? P.bug.x : P.hero.x) * -.3, -.5, .5); a.nod = -.18 - dogUp * .3; dogUp *= .95; } gran.getObjectByName('granny_head').rotation.set(talk === 'g' ? Math.sin(t * 8) * .05 : -.1, talk === 'g' && turn ? .7 : 0, 0); me.getObjectByName('player_head').rotation.y = turn ? -.6 : 0; });
    }
    k.loop((dt) => { t += dt; cur += (curtain - cur) * (1 - Math.exp(-3.2 * dt)); draw(); });
    /* ---------- 演出用的小工具 ---------- */
    const luo = (s, v = 1) => sound.fx(({ tone, burst }) => { [...s].forEach((q, i) => { const a = i * .15; if (q === '咚') { tone(130, 55, .24 * v, .16, a); burst('lowpass', 500, .8, .1 * v, .002, .06, a); } if (q === '鏘') { burst('bandpass', 5200, .8, .12 * v, .002, .5, a); tone(820, 790, .03 * v, .5, a, 'square'); } if (q === '匡') { tone(196, 172, .16 * v, 1.3, a); tone(431, 402, .07 * v, .9, a); burst('bandpass', 1800, 2, .08 * v, .002, .4, a); } if (q === '喀') { tone(1050, 900, .1 * v, .05, a, 'triangle'); } }); });
    const crunch = () => sound.fx(({ burst }) => { for (let i = 0; i < 3; i++) burst('highpass', 1900, .8, .13, .002, .09, i * .42); });
    let tapped = false; k.on(k.el, 'pointerdown', (e) => { if (!e.target.closest('button')) tapped = true; });
    const WHO = { 大俠: 'hero', 偷茶蟲: 'bug', 茶園阿嬤: 'gran', 隔壁阿嬤: 'g' }, boom = (v) => { if (c && !calm) c.shake = v; };
    /** 說一句；點畫面可以跳下一句 */
    const L = async (key, min = 0) => { const [a, b] = TXT[key] || key; k.say(a, b); talk = WHO[a] || null; if (key === 'both') P.hero.jit = P.bug.jit = .5; tapped = false; let q = 0; const end = Math.max(min, 1 + b.length * .1); await k.until((dt) => { q += dt; if (q > end * .72) talk = null; return q > end || (tapped && q > Math.max(.4, min * .6)); }); talk = null; if (key === 'both') P.hero.jit = P.bug.jit = 0; };
    const out = (x) => 1 - (1 - x) ** 3, lin = (x) => x, sq = (x) => x * x, back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
    const tw = (o, to, s, e = out) => { const fr = {}; for (const n in to) fr[n] = o[n] || 0; let q = 0; const p = k.until((dt) => { q = Math.min(1, q + dt / s); for (const n in to) o[n] = fr[n] + (to[n] - fr[n]) * e(q); return q === 1; }); p.catch(() => {}); return p; };
    const walk = async (o, x, s) => { const d = Math.sign(x - o.x); o.ry = d * .75; o.walk = 1; await tw(o, { x }, s, lin); o.walk = 0; o.ry = 0; };
    const enter = (n, x, y = 0) => Object.assign(P[n], { on: true, x, y, rz: 0, ry: 0, hd: 0, aL: 0, aR: 0 }), picked = [];
    /** 二選一。8 秒沒按，阿嬤幫你喊 */
    const ask = async (i) => {
      const [t0, a, b] = ASK[i]; let r = picks[i] ?? null; k.say('', t0); luo('喀喀'); const m = h('div', { class: 'pl-show-m' }), box = h('div', { class: 'pl-show-c' }, [a, b].map((s, j) => h('button', { class: 'btn' + (j ? ' l' : ''), type: 'button', onclick: () => { r = j; } }, s))), tx = k.bar.querySelector('.pl-k-t'); k.bar.append(m, box); tx.style.minHeight = '0'; let q = 0;
      try { await k.until((dt) => { q += dt; m.style.transform = `scaleX(${clamp(1 - q / 8)})`; return (r != null && q > .5) || q > 8; }); } finally { m.remove(); box.remove(); tx.style.minHeight = ''; }
      if (r == null) { await L(SLOW, 1.2); r = 0; } else sound.tap(); picked.push(r); luo('咚'); k.say('你', ASK[i][r + 1]); if (dogWith) bark(sound); await k.wait(.9); return r;
    };
    /* ---------- 1. 選位子 ---------- */
    look('seat', 0, .9); setTimeout(() => ready(host), 60); k.say(...TXT.come);
    let mid = seat; if (mid == null) { const box = h('div', { class: 'pl-show-c' }, h('button', { class: 'btn l', type: 'button', onclick: () => { mid = true; } }, '正中間那張'), h('button', { class: 'btn l', type: 'button', onclick: () => { mid = false; } }, '旁邊那張')); k.bar.append(box); let q = 0; try { await k.until((dt) => (q += dt) > 25 || mid != null); } finally { box.remove(); } }
    sound.tap(); if (me) { me.visible = true; me.position.x = mid ? 0 : .78; }
    turn = true; look('side', 0, .8);
    if (mid) { await L('mid1', 1.6); turn = false; await L('mid2'); turn = true; await L('mid3', 2); const o = { x: 0 }, mv = me && k.loop(() => { me.position.x = o.x; me.position.y = -.24 + Math.sin(o.x / .78 * Math.PI) * .16; }); await tw(o, { x: .78 }, .8); mv?.(); await L('mid4'); } else await L('side1', 2);
    if (dogWith) { look('dog', 0, .01); await L('dogseat'); } turn = false;
    /* ---------- 2. 扮仙帶過 ---------- */
    look('wide', 0, dogWith ? .01 : 1.2); luo('咚咚鏘咚咚鏘匡'); await L('fairy1', 1.8); luo('咚鏘咚鏘匡', .7); await L('fairy2'); await L('fairy3'); luo('鏘鏘匡', .7); await L('fairy4');
    /* ---------- 3. 大俠出場 ---------- */
    const { hero, bug, gran: gr } = P; curtain = 1; k.say('', '《茶大俠大戰偷茶蟲》'); luo('咚咚咚咚咚咚鏘'); await k.wait(1.3); enter('hero', -1.55).aR = .4; await walk(hero, -.1, .75); tw(hero, { ry: Math.PI * 2 }, .55); await k.wait(.6); hero.ry = 0; hero.aR = 1; hero.aL = .8; luo('鏘匡'); boom(.01); look('close', -.1, .4); await L('hero1', 1.8);
    hero.aR = 0; hero.aL = 0; await k.wait(.7); luo('喀'); tw(hero, { hd: -.22 }, .3); look('crowd', 0, .01); await L('hero2', 1.8); await L(dogWith ? 'hero3d' : 'hero3'); hero.hd = 0; look('close', -.1, .01); await L('hero4'); hero.aR = 1.1; luo('鏘'); await L('hero5'); hero.aR = 0;
    look('wide', 0, .6); enter('bug', .62, -.46); crunch(); tw(bug, { y: -.12 }, .9); await L('bug1', 1.5); if (dogWith) { dogUp = 1; bark(sound); } tw(hero, { ry: .5, hd: .15 }, .25); await L('hero6');
    /* ---------- 喊話一 ---------- */
    const q1 = await ask(0);
    if (q1 === 0) {
      tw(bug, { y: -.5 }, .18); hero.hd = 0; tw(hero, { ry: 2.4 }, .3); await L('a1'); bug.x = -.75; tw(bug, { y: 0 }, .3); tw(hero, { ry: 0 }, .3); luo('喀'); await L('a2');
      await L('a3'); tw(bug, { y: -.5 }, .15); await tw(hero, { ry: -2.4 }, .22); bug.x = .3; tw(bug, { y: 0 }, .25); await k.wait(.25); tw(hero, { ry: 1.1, x: -.12 }, .5); bug.ry = -1; luo('喀喀'); await L('a4', 1.6);
    } else {
      hero.hd = 0; await L('b1'); look('close', .3, .4); tw(bug, { y: 0 }, .3); for (let i = 0; i < 3; i++) { await tw(hero, { aR: 1.5, x: hero.x + .08 }, .16); await tw(hero, { aR: -.5 }, .12); luo(i === 2 ? '咚' : '喀'); } bug.jit = 1; tw(bug, { rz: -.35 }, .15); await L('b2', .9); bug.jit = 0; tw(bug, { rz: 0 }, .4); tw(hero, { ry: 1 }, .2); await L('b3'); bug.ry = -.8; await L('b4'); await L('b5', 1.2);
    }
    await k.wait(.35); luo('匡'); hero.jit = 1; look('close', 0, .2); hero.aL = hero.aR = 2; boom(.02); sound.fx(({ tone }) => tone(420, 1100, .1, .8, 0, 'sawtooth')); k.say(...TXT.scream); await k.wait(.55); look('wide', 0, .3); await tw(hero, { y: 1.5 }, .45, sq); hero.jit = 0; await L('up', 1.6); tw(bug, { hd: .25, ry: 0 }, .3); await L('bug2'); luo('咚'); hero.x = -.55; hero.rz = .5; hero.aL = hero.aR = 0; await tw(hero, { y: 0 }, .3, sq); boom(.015); luo('咚鏘'); await tw(hero, { rz: 0 }, .5, back); bug.hd = 0; look('close', bug.x, .5); await L('bug3', 2); look('wide', 0, .5); hero.ry = .8; hero.aR = 1.2; await L('hero7'); hero.aR = .3; bug.ry = -.4; await L('bug4', 1.6);
    /* ---------- 喊話二 ---------- */
    const q2 = await ask(1); let photo = null;
    if (q2 === 0) {
      hero.aR = 1.6; luo('咚咚鏘'); await L('c1'); await tw(hero, { x: bug.x - .3, aR: -.6 }, .18); await tw(bug, { x: .85 }, .14); hero.aR = 0; await tw(hero, { rz: -.7 }, .2); await L('c2'); tw(hero, { rz: 0 }, .4, back); await L('c3', 1.3); k.say(...TXT.c4);
      const run = async (a, b, dir, s, gap = .42) => { a.walk = b.walk = 1; a.ry = b.ry = dir * .9; a.x = -1.6 * dir; b.x = -1.6 * dir - gap * dir; const e = 1.65 * dir; await Promise.all([tw(a, { x: e }, s, lin), tw(b, { x: e - gap * dir }, s, lin)]); }; // 後面那個停在台邊，看不到
      luo('咚咚咚咚咚咚咚咚'); await tw(bug, { x: 1.6 }, .3, lin); hero.aR = 1.2; hero.walk = 1; await tw(hero, { x: 1.6 }, .5, lin); await run(bug, hero, -1, .95); luo('咚咚咚咚咚咚咚咚'); await run(bug, hero, 1, .8); k.say(...TXT.c5); hero.aR = 0; await run(hero, bug, -1, .85); luo('咚咚咚咚'); await k.wait(.4);
      hero.x = -1.6; bug.x = 1.6; hero.ry = .9; bug.ry = -.9;
    } else {
      hero.aR = 0; tw(bug, { x: .36, y: -.08, ry: -.6 }, .5); await tw(hero, { x: -.34, y: -.08 }, .5); look('close', 0, .5); hero.ry = .6; await L('d1'); await L('d2'); hero.hd = .15; await L('d3'); luo('喀'); await L('d4', 1.4); hero.hd = 0; hero.ry = 0; await L('d5', 1.4); hero.ry = .6; await L('d6'); bug.hd = -.2; await L('d7', 1.6); bug.hd = 0; tw(hero, { x: -.26 }, 1.4); tw(bug, { x: .28 }, 1.4); await L('d8', 1.7); hero.y = bug.y = 0;
    }
    { // 撞在一起：兩條路線都會撞
      hero.walk = bug.walk = 1; tw(bug, { x: .17 }, .3, lin); await tw(hero, { x: -.17 }, .3, lin); hero.walk = bug.walk = 0; look('close', 0, .12); luo('咚匡'); hero.rz = .25; bug.rz = -.25; hero.jit = bug.jit = 1; k.say(...TXT.bonk); k.pop('叩', k.el.clientWidth / 2, k.el.clientHeight * (V ? .35 : .24), { size: 72 }); await k.wait(.2); photo = c ? c.snap() : null; boom(.035); tw(hero, { x: -.45, rz: .5 }, .35); tw(bug, { x: .48, rz: -.5 }, .35); await k.wait(.5); hero.jit = bug.jit = 0; hero.dizzy = bug.dizzy = 1; if (q2 === 0) hero.lost = true; await k.wait(.6); tw(hero, { rz: 0 }, .5, back); tw(bug, { rz: 0 }, .5, back); hero.ry = .4; bug.ry = -.4; await k.wait(.6); hero.dizzy = bug.dizzy = 0; if (q2 === 0) { tw(bug, { aR: 1.2 }, .3); await L('c6', 1.4); await L('c7', 1.5); bug.aR = .2; }
    }
    /* ---------- 4. 阿嬤拿掃把 ---------- */
    luo('匡'); look('wide', 0, .4); hero.jit = bug.jit = .6; enter('gran', 1.6).aR = .5; await k.wait(.4); hero.jit = bug.jit = 0; luo('咚　咚　咚　鏘'); tw(bug, { x: -.35 }, .8); tw(hero, { x: -.8 }, .8); await walk(gr, .55, 1.2); gr.ry = -.6; if (dogWith) dogUp = 1; await L(q2 ? 'gran1d' : 'gran1', 1.6); hero.ry = 1.2; bug.ry = -1.2; hero.aL = bug.aL = 1; await L('both', 1.1); hero.aL = bug.aL = 0; gr.ry = 0; hero.ry = bug.ry = 0; await L('gran2');
    const q3 = await ask(2), end = q3 === 0 ? (q2 === 0 ? 'all' : 'pal') : q2 === 0 ? 'swap' : 'work';
    const sweep = async (o, y = 1.6) => { gr.ry = -.9; await tw(gr, { aR: 1.7 }, .2); tw(gr, { aR: -.7 }, .14); await k.wait(.1); luo('匡'); boom(.02); await tw(o, { x: o.x - .9, y, rz: 7 }, .5, lin); o.on = false; };
    if (end === 'all') {
      gr.aR = 1; await L('all1', 1); await tw(gr, { x: .05 }, .3); await sweep(bug); hero.ry = .7; talk = 'hero'; k.say(...TXT.all2); await k.wait(1); photo = c?.snap() || photo; await tw(gr, { x: -.4 }, .3); await sweep(hero); talk = null; await walk(gr, 0, .6); look('close', 0, .5); gr.aR = .4; luo('鏘'); await L('all3', 1.8);
    } else if (end === 'swap') {
      await L('swap1', 1.7); bug.ry = .4; bug.hd = .2; await L('swap2'); hero.ry = .7; await L('swap3'); luo('喀'); await L('swap4', 1); await tw(hero, { x: -.95 }, .4); tw(bug, { x: 0 }, .5); await k.wait(.4); bug.hd = 0; bug.ry = 0; tw(bug, { aR: 1.5, aL: .8 }, .25); luo('咚咚鏘匡'); await k.wait(.9); photo = c?.snap() || photo; crunch(); hero.y = -.14; look('close', -.55, .5); await L('swap5', 1.8);
    } else if (end === 'work') {
      await L('work1', 1.6); bug.ry = .5; await L('work2'); gr.aR = 1.1; luo('咚'); await L('work3', 1.5); gr.aR = .3; photo = c?.snap() || photo; tw(bug, { y: -.12, rz: .2 }, .4); crunch(); hero.ry = .6; await L('work4'); luo('喀'); await L('work5', 1.6);
    } else {
      gr.aR = 1.2; await tw(hero, { x: -.02 }, .25); hero.ry = .9; hero.aL = hero.aR = 1.3; luo('鏘'); await L('pal1', 1.6); photo = c?.snap() || photo; await L('pal2'); await L('pal3', 1.2); hero.aL = hero.aR = 0; luo('喀'); gr.aR = .3; await L('pal4', 1.6); tw(hero, { x: -.02 }, .3); const s = k.loop(() => { hero.rz = Math.sin(t * 6) * .16; bug.rz = Math.sin(t * 6 + 1) * .16; }); sound.fx(({ burst }) => { for (let i = 0; i < 4; i++) burst('bandpass', 2600, .7, .07, .08, .2, i * .5); }); await L('pal5', 2); s(); hero.rz = bug.rz = 0;
    }
    /* ---------- 5. 謝幕 ---------- */
    luo('咚咚鏘咚咚鏘匡'); look('wide', 0, .6); hero.lost = false; [[hero, -.6], [bug, 0], [gr, .6]].forEach(([o, x]) => Object.assign(o, { on: true, x, y: 0, rz: 0, ry: 0, hd: 0, aL: 0, aR: .2, jit: 0, walk: 0 })); await k.wait(.3); const bow = k.loop(() => { hero.y = bug.y = gr.y = -Math.max(0, Math.sin(t * 2.4)) * .07; }); await L(q1 ? 'bowB' : 'bowA', 1.6); if (dogWith) bark(sound, 2); bow(); curtain = 0; luo('鏘　匡'); await L('note', 3.6);
    const e = END[end]; return { title: e.title, line: e.line, stats: [`結局：〈${e.name}〉，共 4 種`, mid ? '位子：差點坐到神明的' : '位子：一開始就坐對', '這齣戲是我們編的'].join('。') + '。', photo };
  } catch (e) { if (e === QUIT) return null; throw e; } finally {
    for (const g of adds) g.removeFromParent();
    if (c) { for (const n of ['hero', 'bug', 'gran']) { const g = stage.getObjectByName('pp_' + n); g.visible = false; g.scale.setScalar(1); stage.getObjectByName(`pp_${n}_arm_R`).visible = true; } stage.getObjectByName('curtain_L').scale.x = stage.getObjectByName('curtain_R').scale.x = 1; c.close(); } k.end();
  }
}
