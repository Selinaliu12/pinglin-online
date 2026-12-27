// 泡一杯包種茶：水溫 → 放茶葉 → 沖水 → 等 → 倒茶。沒有輸贏，每種選擇秀枝回的話不同
import { h, img, sheet } from './ui.js';
import { sound } from './sound.js';
import { TEA } from '../data/content.js';
const PER = 5.5 / 9, MAX = 10; // 畫面 9 秒＝5.5 分鐘
const F = ['0', '1', '2', '30', '31', '32', '40', '41', '42'];

export function brew({ has, onDone, onClose }) {
  const pics = Object.fromEntries(F.map((n) => [n, img('tea/' + n)]));
  const steam = h('div', { class: 'steam', html: '<svg viewBox="0 0 100 150" width="100%" height="100%" aria-hidden="true"><path d="M30 145C10 110 50 90 30 55S45 15 35 5"/><path d="M52 145C35 115 72 85 52 50S66 15 58 2"/><path d="M74 145C58 112 92 92 74 60S86 20 78 8"/></svg>' });
  const say = h('p', { class: 'say' }), box = h('div'), act = h('div', { class: 'act' }); let raf = 0, pick = {}, taken = false, alive = true;
  const bk = h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, TEA.back);
  const stage = h('div', { class: 'stage' }, h('div', { class: 'in' }, Object.values(pics), steam), bk);
  const d = sheet('full', '泡茶', h('div', { class: 'tea' }, stage, h('div', { class: 'tp' }, h('p', { class: 'who' }, '秀枝'), h('div', { 'aria-live': 'polite' }, say), box, act)),
    () => { alive = false; cancelAnimationFrame(raf); onClose(taken); });
  const show = (n) => { for (const k in pics) { pics[k].style.opacity = ''; pics[k].style.transition = ''; pics[k].classList.toggle('on', k === n); } };
  const tell = (t) => { say.replaceChildren(h('span', { class: 'ink' }, t)); };
  const btn = (t, on, l) => h('button', { class: 'btn' + (l ? ' l' : ''), type: 'button', onclick: on }, t);
  const acts = (cls, ...b) => { act.className = 'act ' + cls; act.replaceChildren(...b); if (d.contains(document.activeElement) && document.activeElement !== d) act.querySelector('button')?.focus({ preventScroll: true }); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function temp() {
    pick = {}; show('0'); steam.className = 'steam'; box.replaceChildren(); tell(TEA.temp.say);
    acts('three', ...TEA.temp.opts.map(([v, t]) => btn(t, () => { sound.tap(); pick.temp = v; leaf(); }, true)));
  }
  function leaf() { tell(TEA.tempSay[pick.temp] + TEA.leaf.say); acts('', btn(TEA.leaf.btn, () => { sound.leaf(); show('1'); pour(); })); }
  function pour() {
    tell(TEA.pour.say);
    acts('', btn(TEA.pour.btn, async (e) => {
      e.currentTarget.disabled = true; sound.pour(1.9); show('2'); steam.className = 'steam on' + (pick.temp > 85 ? ' hot' : ''); await wait(2100); if (alive) steep();
    }));
  }
  function steep() {
    const dot = h('i'), min = h('b', {}, '第 0 分鐘'), t0 = performance.now(); let m = 0, fin = false;
    show('30'); tell(TEA.wait.say); box.replaceChildren(h('div', { class: 'clock' }, min, h('div', { 'aria-hidden': 'true' }, dot)), h('p', { class: 'sm' }, TEA.wait.note));
    const end = () => { if (fin) return; fin = true; cancelAnimationFrame(raf); serve(m); };
    acts('', btn(TEA.wait.btn, end));
    for (const k of ['31', '32']) { pics[k].classList.add('on'); pics[k].style.transition = 'none'; pics[k].style.opacity = 0; }
    const tick = () => {
      m = Math.min(MAX, (performance.now() - t0) / 1000 * PER); const t = `第 ${Math.round(m)} 分鐘`; if (min.textContent !== t) min.textContent = t;
      dot.style.left = m / MAX * 100 + '%'; pics['31'].style.opacity = Math.min(1, m / 5); pics['32'].style.opacity = Math.max(0, Math.min(1, (m - 5.8) / 3.6));
      m >= MAX ? end() : raf = requestAnimationFrame(tick);
    }; tick();
  }
  function serve(m) {
    const r = Math.max(1, Math.round(m)), k = r < 5 ? 'early' : r > 6 ? 'late' : 'good'; pick.min = r; pick.kind = k;
    sound.pour(1.2); show({ early: '40', good: '41', late: '42' }[k]); box.replaceChildren();
    tell(TEA.time[k](r) + (k === 'good' || pick.temp === 80 ? TEA.heat[pick.temp] : TEA.same[k]));
    onDone({ ...pick });
    acts('two', btn(TEA.again, temp, true), btn(has() ? TEA.back : TEA.keep, () => { taken = true; sound.leaf(); d.close2(); }));
  }
  temp(); Object.values(pics).forEach((i) => i.decode?.().catch(() => {}));
  return d;
}
