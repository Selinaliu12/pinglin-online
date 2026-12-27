// 好玩的：開始小遊戲、成績頁、到此一遊的章、糗照。每個遊戲在 js/play/<id>.js，介面見 docs/好玩版規格.md
import { $, h, img, link, sheet, toast } from './ui.js';
import { sound } from './sound.js';
import { PLAY, PLAYORDER, FUN } from '../data/fun.js';
const LOAD = { dog: () => import('./play/dog.js'), cat: () => import('./play/cat.js'), sup: () => import('./play/sup.js'), skip: () => import('./play/skip.js'), pick: () => import('./play/pick.js'), night: () => import('./play/night.js'), duet: () => import('./play/duet.js'), slurp: () => import('./play/slurp.js'), show: () => import('./play/show.js') };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const played = (s) => PLAYORDER.filter((id) => s.fun[id]).length;

/** 跑一個遊戲。先蓋上一張紙，遊戲準備好才掀開；回傳成績，中途離開回傳 null */
export async function runPlay(id, { w, calm }) {
  const P = PLAY[id], root = h('div', { class: 'play', role: 'region', 'aria-label': P.zh }), host = h('div', { class: 'phost' }), cur = h('div', { class: 'curtain', role: 'status' }, img('wrap/w3', { class: 'cw' }), h('p', {}, P.travel)), out = h('button', { class: 'chip pq', type: 'button' }, '先不玩');
  root.append(host, out, cur); document.body.append(root); document.body.classList.add('playing'); out.onclick = () => { out.disabled = true; host.dispatchEvent(new Event('quit')); };
  const t0 = performance.now(); let up = false; const lift = async () => { if (up) return; up = true; await wait(Math.max(0, (calm ? 300 : 1500) - (performance.now() - t0))); cur.classList.add('up'); setTimeout(() => cur.remove(), 600); }; host.addEventListener('ready', lift);
  const late = setTimeout(() => { $('p', cur)?.replaceChildren('還在路上，東西有點重。'); }, 9000);
  try { const m = await LOAD[id](); const r = await m.play({ w, host, sound, calm, dogWith: !!w.dogWith, toast }); return r; }
  finally { clearTimeout(late); root.remove(); document.body.classList.remove('playing'); }
}

/** 成績頁：稱號、照片、真的坪林怎麼玩 */
export function resultPage(id, r, { again, next, trip, onClose }) {
  const P = PLAY[id], shot = r.photo ? h('div', { class: 'shot' }, r.photo) : null; if (r.photo) { r.photo.setAttribute('role', 'img'); r.photo.setAttribute('aria-label', '照片：' + r.title); }
  let then = null; const leave = (f) => () => { then = f; d.close2(); };
  const d = sheet('full', '成績', h('div', { class: 'scr res' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '回老街'),
    h('p', { class: 'rt' }, FUN.got), h('h2', {}, r.title), shot, h('p', { class: 'say' }, r.line), r.stats && h('p', { class: 'sm' }, r.stats),
    h('div', { class: 'two' }, h('button', { class: 'btn l', type: 'button', onclick: leave(again) }, '再玩一次'), h('button', { class: 'btn', type: 'button', onclick: leave(next) }, FUN.next)),
    r.photo && h('button', { class: 'lk', type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await savePhoto(r); } finally { b.disabled = false; } } }, FUN.save),
    h('div', { class: 'real' }, h('h3', {}, P.realHead || FUN.real), h('p', {}, P.real), P.src && h('p', { class: 'src' }, '資料：', link(...P.src)), P.trip && h('button', { class: 'lk', type: 'button', onclick: leave(trip) }, FUN.trip))), () => (then || onClose)());
  sound.stamp(); return d;
}

/** 糗照：1080×1350，照片加稱號 */
async function savePhoto(r) {
  const c = h('canvas', { width: 1080, height: 1350 }), x = c.getContext('2d'), F = '"Iansui","Klee One","Kaiti TC","BiauKai","DFKai-SB",cursive', { saveCard } = await import('./packet.js');
  await Promise.race([Promise.all([r.title, r.line, FUN.foot].map((t) => document.fonts.load('60px Iansui', t))).catch(() => {}), wait(3500)]);
  x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, 1080, 1350); x.save(); x.translate(540, 440); x.rotate(-.018); x.fillStyle = '#fff'; x.shadowColor = '#4a321a55'; x.shadowBlur = 30; x.shadowOffsetY = 14; x.fillRect(-490, -375, 980, 750); x.shadowColor = 'transparent'; x.drawImage(r.photo, -464, -349, 928, 696); x.restore();
  const fit = (t, px, y, col, max = 940) => { x.font = `${px}px ${F}`; while (x.measureText(t).width > max && px > 26) x.font = `${--px}px ${F}`; x.fillStyle = col; x.textAlign = 'center'; x.fillText(t, 540, y); };
  fit(r.title, 104, 985, '#a5432c'); const L = r.line.length > 20 ? [r.line.slice(0, cut(r.line)), r.line.slice(cut(r.line))] : [r.line]; L.forEach((t, i) => fit(t, 46, 1080 + i * 62, '#2b2d33')); fit(FUN.foot, 40, 1290, '#5d6167');
  await saveCard(await new Promise((ok) => c.toBlob(ok, 'image/png')), `坪林_${r.title}.png`);
}
const cut = (t) => { const m = Math.ceil(t.length / 2); for (let i = 0; i < 8; i++) for (const k of [m + i, m - i]) if (/[，。！？、]/.test(t[k - 1] || '')) return k; return m; };
/** 存在手機裡的小圖，給集章頁看 */
export function thumb(photo) { try { const c = h('canvas', { width: 240, height: 180 }); c.getContext('2d').drawImage(photo, 0, 0, 240, 180); return c.toDataURL('image/jpeg', .72); } catch { return null; } }

/** 玩什麼：九個章。點了就直接過去 */
export function funPage(s, onPick) {
  let to = null; const n = played(s), d = sheet('full', FUN.title, h('div', { class: 'scr wide' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '回老街'), h('h2', {}, FUN.title), h('p', {}, n === PLAYORDER.length ? FUN.all : FUN.lead(n)),
    h('ul', { class: 'stamps' }, PLAYORDER.map((id) => { const P = PLAY[id], g = s.fun[id]; return h('li', {}, h('button', { type: 'button', onclick: () => { to = id; d.close2(); } }, h('span', { class: 'pic' }, g?.th ? h('img', { src: g.th, alt: '' }) : img(P.img), g && h('i', { class: 'st', 'aria-hidden': 'true' }, '到此', h('br'), '一遊')), h('b', {}, P.zh), h('small', {}, g ? g.t : P.one))); })),
    h('p', { class: 'sm' }, FUN.realStamp)), () => onPick(to));
  return d;
}
