// 還沒到坪林：流程與進度。3D 由 world.js 負責，開不了 WebGL 就換 fallback/flat.js（同一組方法）
import { $, h, img, link, toast, talkBox, sheet } from './ui.js';
import { sound } from './sound.js';
import { brew } from './tea.js';
import { cardPage, wrapPage } from './packet.js';
import * as C from '../data/content.js';
import { PLAY, PLAYORDER, FUN } from '../data/fun.js';
import { runPlay, resultPage, funPage, thumb, played as stamps } from './fun.js';

// 紙紋用完整網址：放在子資料夾（GitHub Pages）時，遊戲裡的樣式才找得到
document.documentElement.style.setProperty('--tex', `url("${new URL('../fallback/ui/paper.webp', import.meta.url)}")`);
// ---------- 進度：只存在這台裝置，只動自己的 key
const PRE = 'pinglin-online-', KEY = PRE + 'save', Q = new URLSearchParams(location.search);
const fresh = () => ({ v: 1, paper: false, tea: null, snack: null, sealed: null, met: {}, seen: {}, sound: true, calm: false, flat: false, trip: 'half', fun: {}, wet: false, dogOn: false });
let s = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) { s = { ...s, ...o }; if (s.snack && !C.GOODS[s.snack]) s.snack = null; if (!s.fun) s.fun = {}; } } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} hud(); };
const played = () => s.paper || Object.keys(s.met).length > 0;
const mm = matchMedia('(prefers-reduced-motion:reduce)'), calm = () => s.calm || mm.matches;

// ---------- 載入
let w = null, prog = 0, loading = null, near = null, entered = false, busy = null;
const mock = Q.has('mock'); let isFlat = false;
function setProg(p) { prog = Math.max(prog, p); roadTo(prog); }
async function load() {
  const o = { canvas: $('#canvas'), onProgress: setProg, onNear: (id) => { near = id; nearBtn(); }, onTap: (id) => go(id), onLost: () => toast('3D 畫面停了一下。等幾秒沒有回來，再重新整理。'), reduceMotion: calm() };
  if (!mock && !s.flat) {
    try { const m = await import('./world.js'); w = await m.createWorld(o); return; } catch (e) { console.warn('3D 開不起來，改用手繪版：', e?.message || e); prog = 0; }
  }
  isFlat = true; w = await (await import('../fallback/flat.js')).createWorld(o);
}

// ---------- 首頁
let road;
function home() {
  const go1 = h('button', { class: 'btn', type: 'button', onclick: enter }, played() ? C.HOME.again : C.HOME.go);
  const slot = h('div', {}, go1);
  $('#home').append(h('div', { class: 'l' }, h('h1', {}, C.HOME.title), h('div', { class: 'ft' }, h('p', { class: 'ln' }, C.HOME.line), slot, h('p', { class: 'nt' }, C.HOME.note))));
  home.slot = slot;
}
function roadTo(p) {
  if (!road) return; const t = [...C.HOME.road].reverse().find((r) => p >= r[0])[1]; if (road.p.textContent !== t && !road.slow) road.p.textContent = t;
  const L = road.path.getTotalLength(), q = road.path.getPointAtLength(L * p); road.dot.setAttribute('transform', `translate(${q.x} ${q.y})`); road.done.style.strokeDashoffset = L * (1 - p);
}
async function enter() {
  sound.init(s.sound); sound.tap();
  const d = 'M4 24C40 4 60 34 96 20S150 2 178 18s54 14 82 0 40-8 56 2', el = h('div', { class: 'road', role: 'status' }, h('p', {}, C.HOME.road[0][1]),
    h('div', { html: `<svg viewBox="0 0 320 36" aria-hidden="true" fill="none" stroke-linecap="round"><path d="${d}" stroke="#cfc8b8" stroke-width="4" stroke-dasharray="1 9"/><path class="dn" d="${d}" stroke="#a5432c" stroke-width="4"/><g class="dt"><circle r="8" fill="#a5432c" stroke="#fbf8f0" stroke-width="3"/></g></svg>` }));
  home.slot.replaceChildren(el);
  road = { p: $('p', el), path: $('.dn', el), done: $('.dn', el), dot: $('.dt', el) }; road.done.style.strokeDasharray = road.path.getTotalLength(); roadTo(prog);
  const slow = setTimeout(() => { road.p.textContent = C.HOME.slow; }, 20000);
  try { await loading; } catch { clearTimeout(slow); home.slot.replaceChildren(h('p', { class: 'ln' }, '檔案沒有載完。檢查網路後，再按一次。'), h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, '重新載入')); return; }
  clearTimeout(slow); setProg(1); await new Promise((r) => setTimeout(r, calm() ? 0 : 450));
  entered = true; $('#world').inert = false; w.start(); if (s.dogOn) w.follow?.(true); $('#home').classList.add('out'); setTimeout(() => $('#home').remove(), calm() ? 0 : 750);
  $('#hud').hidden = false; hud(); if (isFlat && !mock && !s.flat) toast(C.HOME.flat);
  setTimeout(hint, 700);
}

// ---------- 固定介面
function hud() {
  if (!entered) return; const n = (s.tea ? 1 : 0) + (s.snack ? 1 : 0), b = $('#b-pack');
  $('img', b).src = `fallback/wrap/${s.sealed ? 'w3' : s.tea ? 'w0' : 'we'}.webp`; $('#pk-n').textContent = s.sealed ? '好了' : n + '/2';
  $('#b-fun').replaceChildren(FUN.chip, h('i', {}, `${stamps(s)}/${PLAYORDER.length}`));
  b.setAttribute('aria-label', s.sealed ? '你的紙包，已經包好' : `你的紙包，放了 ${n} 樣，共 2 樣`);
}
const popPack = () => { const b = $('#b-pack'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
function nearBtn() { const b = $('#near'), on = !!near && !busy && !talkBox.open; b.hidden = !on; if (on) b.textContent = C.NEAR[near] || '看看'; $('#hint').classList.toggle('low', !on); }
$('#near').onclick = () => near && open(near);
function hint() {
  const e = $('#hint'); if (s.met.xiuzhi || stamps(s) || talkBox.open || busy) return;
  e.replaceChildren(h('div', {}, isFlat ? C.HINT.flat : C.HINT.walk), h('button', { type: 'button', onclick: () => go(isFlat ? 'xiuzhi' : 'dog') }, isFlat ? '去找秀枝' : C.HINT.invitego)); e.hidden = false; nearBtn();
  if (!isFlat) e.firstChild.append(h('br'), C.HINT.invite);
}

// ---------- 走過去、打開
let trip = 0;
async function go(id) {
  if (busy) return; const me = ++trip; $('#hint').hidden = true; if (talkBox.open) await endTalk(true);
  if (near !== id || isFlat) { const ok = await w.goTo(id); if (!ok || me !== trip || busy) return; }
  open(id);
}
function open(id) {
  if (busy) return; sound.tap(); $('#hint').hidden = true;
  if (id === 'go') return tripPage(); if (id === 'snacks') return snacks(); talk(id);
}
// 打開整頁時讓 3D 停下來，關掉再繼續
function page(make) { busy = true; nearBtn(); w.pause(); return make((next) => { busy = null; w.resume(); nearBtn(); next?.(); }); }

// ---------- 對話
let cur = null;
async function talk(id) {
  const t = C.TALK[id]; if (!t) return; cur = id; w.focus(id); say(t, t.start(s)); s.met[id] = 1; save();
}
let mouth;
function say(t, key) {
  const n = t.n[key]; if (n.on === 'dry') { s.wet = false; save(); } if (n.on === 'dogtalk') { s.met.dogtalk = 1; save(); } if (n.on === 'paper' && !s.paper) { s.paper = true; save(); sound.paper(); popPack(); toast('拿到兩張包茶的紙。'); }
  const H = talkBox.show({ who: t.who, say: n.say, aside: t.aside, opts: n.c.map((o) => ({ t: o.t, on: () => { sound.tap(); o.act ? act(o.act) : say(t, typeof o.to === 'function' ? o.to(s) : o.to); } })) });
  w.setInsets({ bottom: H }); nearBtn(); if (!t.aside) { w.talk(cur, true); clearTimeout(mouth); const id = cur; mouth = setTimeout(() => w.talk(id, false), Math.min(4200, n.say.length * 85)); }
}
async function endTalk(quiet) { const id = cur; cur = null; talkBox.hide(); clearTimeout(mouth); if (id) w.talk(id, false); w.setInsets({ bottom: 0 }); const p = w.unfocus(); nearBtn(); if (!quiet) $('#b-where').focus({ preventScroll: true, focusVisible: false }); return p; }
function act(a) {
  if (a === 'zine') { window.open(C.ZINE, '_blank', 'noopener'); return endTalk(); }
  if (a === 'dogoff') { s.dogOn = false; save(); w.follow?.(false); return endTalk(); }
  endTalk(); if (a.startsWith('go:')) return go(a.slice(3)); if (a.startsWith('play:')) return play(a.slice(5));
  ({ end() {}, tea, food, wrap, trip: tripPage })[a]?.();
}

// ---------- 泡茶、包茶
function tea() {
  page((end) => brew({ has: () => !!s.tea, onDone: (p) => { brew.last = p; if (s.tea && !s.sealed) { s.tea = p; save(); } },
    onClose: (taken) => end(() => { if (taken && !s.tea) { s.tea = brew.last; s.paper = true; save(); popPack(); toast(C.TEA.got); } talk('xiuzhi'); }) }));
}
function wrap() {
  page((end) => wrapPage({ onSealed: () => { const d = new Date(); s.sealed = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); save(); }, onClose: (ok) => end(() => ok ? card() : talk('xiuzhi')) }));
}
const card = () => page((end) => { let to; return cardPage({ state: () => s, onTrip: () => { to ? to() : tripPage(); }, onClose: () => end() }); });

// ---------- 小遊戲：直接帶過去，玩完蓋章
let lastFun = null;
async function play(id) {
  if (busy) return; const P = PLAY[id]; $('#hint').hidden = true; if (talkBox.open) await endTalk(true);
  const street = ['dog', 'cat', 'show'].includes(id); if (street && !isFlat) { const ok = await w.goTo(P.at); if (!ok || busy) return; }
  busy = true; nearBtn(); if (!street) w.pause(); let r = null, bad = false;
  try { r = await runPlay(id, { w, calm: calm() }); } catch (e) { bad = true; console.warn('遊戲開不起來：', e?.message || e); }
  if (!street) w.resume(); busy = null; nearBtn(); if (bad) toast('這個活動沒有載好，檢查網路後再試一次。'); if (!r) return;
  const old = s.fun[id]; s.fun[id] = { t: r.title, th: (r.photo && thumb(r.photo)) || old?.th || null }; if (id === 'dog') { s.dogOn = true; w.follow?.(true); } if (id === 'sup' && r.wet) s.wet = true; save(); lastFun = id;
  page((end) => resultPage(id, r, { again: () => end(() => play(id)), next: () => end(fun), trip: () => end(tripPage), onClose: () => end(() => { if (id === 'dog' && !old && !isFlat) toast('狗站起來了，牠決定跟你走。'); }) }));
}
function fun() { page((end) => funPage(s, (id) => end(() => id && play(id)))); }

// ---------- 點心與特產
const srcs = (g) => h('p', { class: 'src' }, '資料：', g.src.flatMap(([t, u], i) => [i ? '、' : null, link(t, u)]));
function look(id, { next, pick } = {}) {
  const g = C.GOODS[id]; let it; s.seen[id] = 1; save(); const box = h('div', { class: 'box', 'aria-hidden': 'true' });
  const d = sheet('full', g.zh, h('div', { class: 'look' }, h('div', { class: 'pic' }, box, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '返回')),
    h('div', { class: 'tx' }, h('h2', {}, g.zh), h('p', { class: 'one' }, g.one), h('p', {}, g.text), srcs(g),
      pick ? h('button', { class: 'btn', type: 'button', onclick: () => { d.close2(); pick(id); } }, '選這個') : next && h('button', { class: 'btn l', type: 'button', onclick: () => { d.close2(); look(next[0], { next: next.length > 1 && next.slice(1) }); } }, '看' + C.GOODS[next[0]].zh))), () => { try { it?.close(); } catch {} });
  const still = () => box.append(img('item/' + (g.img || id)));
  (async () => { try { it = await w.showItem(g.item, box); } catch { if (!box.children.length) still(); } })(); return d;
}
function rows(list, open) { return h('div', { class: 'picks' }, list.map((id) => h('button', { type: 'button', onclick: () => open(id) }, img('item/' + (C.GOODS[id].img || id)), h('span', {}, h('b', {}, C.GOODS[id].zh), h('small', {}, C.GOODS[id].one), s.snack === id && h('i', {}, '　已選'))))); }
const listPage = (title, line, kids, end) => { const d = sheet('full', title, h('div', { class: 'scr wide' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '回老街'), h('h2', {}, title), h('p', {}, line), kids(() => d)), end); return d; };
function snacks() {
  s.met.snacks = 1; save(); let picked = false;
  page((end) => listPage(s.sealed ? '櫃台上的點心' : '挑一樣配茶的點心', s.sealed ? '點一樣，拿近一點看。' : '先點一樣拿近看，喜歡再放到紙包旁邊。', (d) => rows(C.SNACKS, (id) => look(id, s.sealed ? {} : { pick(k) { s.snack = k; picked = true; save(); d().close2(); } })),
    () => end(() => { if (!picked) return; sound.paper(); popPack(); toast(`${C.GOODS[s.snack].zh}放到紙包旁邊了。`); if (!isFlat) setTimeout(nextHint, 600); })));
}
function nextHint() { if (s.sealed || talkBox.open || busy) return; const e = $('#hint'); e.replaceChildren(h('button', { type: 'button', onclick: () => go('xiuzhi') }, s.tea ? '回去請秀枝包起來' : '去找秀枝泡茶')); e.hidden = false; nearBtn(); setTimeout(() => { e.hidden = true; }, 9000); }
function food() { page((end) => listPage('巷口小吃的桌上', '點一樣，拿近一點看。', () => rows(C.FOOD, (id) => { const i = C.FOOD.indexOf(id); look(id, { next: C.FOOD.slice(i + 1).length ? C.FOOD.slice(i + 1) : null }); }), () => end())); }

// ---------- 去哪裡
function where() {
  let to = null; page((end) => { const pick = (id) => () => { to = id; d.close2(); };
    const li = (id, t, sub) => h('li', {}, h('button', { type: 'button', onclick: pick(id) }, t, sub && h('small', {}, sub), s.met[id] && h('i', {}, '去過')));
    const d = sheet('drawer', '去哪裡', [h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '關起來'), h('h2', {}, '去哪裡'), h('ul', { class: 'lst' }, C.PLACES.map(([id, t, sub]) => li(id, t, sub)), h('li', { class: 'big' }, h('button', { type: 'button', onclick: pick('go') }, '我想去坪林', h('small', {}, '行程和搭車'))))], () => end(() => { if (!to) return; to === 'go' ? tripPage() : go(to); })); return d; });
}

// ---------- 紙包
function pack() {
  if (s.sealed) return card();
  const state = s.tea && s.snack ? 'ready' : s.tea ? 'needsnack' : s.snack ? 'needtea' : s.paper ? 'empty' : 'none';
  let to; page((end) => { const d = sheet('drawer r', C.PACK.title, [h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '關起來'), h('h2', {}, C.PACK.title),
    h('div', { class: 'pkp' }, img('wrap/' + (s.tea ? 'w0' : 'we'), state === 'none' ? { style: 'opacity:.35' } : {}), s.snack && img('item/' + s.snack, { class: 'sn' })), h('p', { class: 'pks' }, C.PACK[state]),
    h('button', { class: 'btn', type: 'button', onclick: () => { to = state === 'needsnack' ? 'snacks' : 'xiuzhi'; d.close2(); } }, state === 'needsnack' ? '去挑點心' : '去找秀枝')], () => end(() => to && go(to))); return d; });
}

// ---------- 我想去
function tripPage() {
  s.met.go = 1; save();
  page((end) => {
    const list = h('ol', { class: 'route' }), T = C.TRIP, seg = ['half', 'full'].map((k) => h('button', { type: 'button', onclick: () => { s.trip = k; save(); draw(); } }, T[k]));
    const draw = () => { seg.forEach((b, i) => b.setAttribute('aria-pressed', (i ? 'full' : 'half') === s.trip)); list.replaceChildren(...T.stops(s.trip, s).map(([a, t, x]) => h('li', {}, h('b', {}, a), h('span', {}, t), h('p', {}, x)))); }; draw();
    const text = () => [`${T.title}（${T[s.trip]}）`, ...T.stops(s.trip, s).map(([a, t, x], i) => `${i + 1}. ${a}，${t}。${x}`), T.guess, '', T.bus, ...C.BUS.map(([a, x, u]) => `${a}：${x} ${u}`), `博物館：${C.MUSEUM}`, `坪林誌：${C.ZINE}`].join('\n');
    const copy = async () => { try { await navigator.clipboard.writeText(text()); toast('行程複製好了，可以貼給朋友。'); } catch { toast('沒有複製成功，請直接截圖。'); } };
    const d = sheet('full', T.title, h('div', { class: 'scr' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '回老街'), h('h2', {}, T.title), h('div', { class: 'seg', role: 'group', 'aria-label': '選時間' }, seg), h('p', { class: 'sm' }, T.guess), list,
      h('button', { class: 'lk', type: 'button', onclick: copy }, T.copy),
      h('h3', {}, T.bus), h('p', { class: 'sm' }, T.busNote), h('ul', { class: 'bus' }, C.BUS.map(([a, x, u]) => h('li', {}, h('b', {}, a), h('div', {}, x, ' ', h('br'), link('看 ' + a + ' 官方班次', u))))), link(T.museum, C.MUSEUM, 'ext'),
      h('h3', {}, T.manners), h('ol', { class: 'man' }, C.MANNERS.map((m) => h('li', {}, m))),
      h('div', { class: 'end' }, T.zineSay, link(T.zine, C.ZINE, 'btn'))), () => end()); return d;
  });
}

// ---------- 設定、來源
function applyCalm() { document.documentElement.classList.toggle('calm', calm()); w?.setReduceMotion(calm()); }
function settings() {
  page((end) => { let sure = false;
    const sw = (t, on, f) => { const i = h('i'), b = h('button', { type: 'button', role: 'switch', onclick: () => { on = !on; put(); f(on); } }, t, i), put = () => { b.setAttribute('aria-checked', on); i.textContent = on ? '開' : '關'; }; put(); return h('li', {}, b); };
    const d = sheet('drawer r', '設定', [h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '關起來'), h('h2', {}, '設定'), h('ul', { class: 'lst' },
      sw('聲音', s.sound, (v) => { s.sound = v; sound.set(v); save(); }), sw('減少動態', calm(), (v) => { s.calm = v; save(); applyCalm(); }),
      sw('手繪版', s.flat || isFlat, (v) => { s.flat = v; save(); location.reload(); }),
      h('li', {}, h('button', { type: 'button', onclick: about }, '來源與授權')),
      h('li', {}, h('button', { type: 'button', onclick: (e) => { if (!sure) { sure = true; e.currentTarget.replaceChildren('再按一次就清掉', h('small', {}, '茶和點心要重新拿')); return; } for (const k of Object.keys(localStorage)) if (k.startsWith(PRE)) localStorage.removeItem(k); location.reload(); } }, '重新開始'))),
      h('p', { class: 'sm', style: 'margin-top:14px' }, '3D 走起來卡卡的，就打開手繪版。')], () => end()); return d; });
}
function about() {
  const A = C.ABOUT, d = sheet('full', '來源與授權', h('div', { class: 'scr' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '返回'), h('h2', {}, '來源與授權'), h('p', {}, A.fiction),
    h('dl', { class: 'abt' }, A.list.map(([k, t, u]) => [h('dt', {}, k), h('dd', {}, link(t, u))]))));
}

$('#b-where').onclick = () => { if (!busy) { if (talkBox.open) endTalk(true); sound.tap(); where(); } };
$('#b-fun').onclick = () => { if (!busy) { if (talkBox.open) endTalk(true); sound.tap(); fun(); } };
$('#b-pack').onclick = () => { if (!busy) { if (talkBox.open) endTalk(true); sound.tap(); pack(); } };
$('#b-set').onclick = () => { if (!busy) { if (talkBox.open) endTalk(true); settings(); } };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && talkBox.open && !busy) endTalk(); });
$('#canvas').addEventListener('pointerdown', () => { if (!$('#hint').hidden) setTimeout(() => { $('#hint').hidden = true; }, 1200); });
addEventListener('resize', () => { w?.resize(); if (talkBox.open) w?.setInsets({ bottom: $('#talk').offsetHeight }); });
applyCalm(); home(); loading = load(); loading.catch(() => {}); loading.then(applyCalm, () => {});
if (Q.has('debug')) window.__app = { get s() { return s; }, get w() { return w; }, go, open, play };
