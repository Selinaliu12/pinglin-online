// 把茶包起來：折紙、綁線、蓋章；最後畫成一張可以存的圖（1080×1350）
import { h, img, sheet, toast } from './ui.js';
import { sound } from './sound.js';
import { PACK, GOODS } from '../data/content.js';
const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'fallback/' + s + '.webp'; });
const snackImg = (id) => 'item/' + (GOODS[id].img || id);
export const dateText = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y} 年 ${m} 月 ${d} 日`; };

export async function drawCard(s) {
  const W = 1080, H = 1350, c = h('canvas', { width: W, height: H, class: 'card', role: 'img', 'aria-label': `紙包圖片：${dateText(s.sealed)}包的包種茶，配${GOODS[s.snack].zh}。${PACK.lack}` }), x = c.getContext('2d');
  const F = '"Iansui","Klee One","Kaiti TC","BiauKai","DFKai-SB",cursive', words = ['還沒到坪林', '秀枝茶行', dateText(s.sealed) + '包', PACK.lack, '包種茶配' + GOODS[s.snack].zh, `${s.tea.temp === 100 ? '沸水' : s.tea.temp + '℃'}，泡 ${s.tea.min} 分鐘`];
  await Promise.race([Promise.all(words.map((w) => document.fonts.load('60px Iansui', w))).catch(() => {}), new Promise((r) => setTimeout(r, 3500))]);
  const [tex, scene, edge, pk, sn] = await Promise.all(['ui/paper', 'scene/street', 'ui/edge', 'wrap/w3', snackImg(s.snack)].map(load));
  const paper = () => { x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, W, H); x.fillStyle = x.createPattern(tex, 'repeat'); x.fillRect(0, 0, W, H); };
  paper();
  const top = 520; x.drawImage(scene, 60, 0, 1500, 722, 0, 0, W, top); x.save(); x.beginPath(); x.rect(0, top - 1, W, H); x.clip(); paper(); x.restore(); x.drawImage(edge, 0, top - 47, W, 48);
  const text = (t, px, X, Y, col = '#2b2d33', al = 'left', max = W - 140) => { x.font = `${px}px ${F}`; while (x.measureText(t).width > max && px > 24) x.font = `${--px}px ${F}`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, X, Y); };
  x.save(); x.shadowColor = '#4a321a70'; x.shadowBlur = 34; x.shadowOffsetY = 20; x.drawImage(pk, 130, 143, 350, 315, 56, 412, 630, 567);
  const k = Math.min(400 / sn.width, 320 / sn.height), sw = sn.width * k, sh = sn.height * k; x.drawImage(sn, 832 - sw / 2, 955 - sh, sw, sh); x.restore();
  text(words[2], 50, 72, 1082); text(words[4], 42, 72, 1146); text(words[5], 42, 72, 1204, '#5d6167');
  // 店章：方形、兩行兩字
  x.save(); x.translate(908, 1118); x.rotate(-.05); x.fillStyle = '#b5392b'; x.beginPath(); x.roundRect(-82, -82, 164, 164, [12, 20, 10, 16]); x.fill(); x.fillStyle = '#fbf8f0'; x.font = `66px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  [['秀', 36, -35], ['枝', 36, 37], ['茶', -36, -35], ['行', -36, 37]].forEach(([t, a, b]) => x.fillText(t, a, b)); x.restore();
  x.strokeStyle = '#cfc8b8'; x.lineWidth = 3; x.setLineDash([12, 10]); x.beginPath(); x.moveTo(72, 1240); x.lineTo(W - 72, 1240); x.stroke();
  text(words[3], 42, W / 2, 1303, '#a5432c', 'center');
  return c;
}

export async function saveCard(blob, name = '還沒到坪林_我的紙包.png') {
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = h('a', { href: URL.createObjectURL(blob), download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('圖片存好了。');
}

export function cardPage({ state, onTrip, onClose }) {
  let blob; const slot = h('div'), save = h('button', { class: 'btn l', type: 'button', disabled: true, onclick: () => blob && saveCard(blob) }, PACK.save);
  const d = sheet('full', PACK.title, h('div', { class: 'scr' }, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '回老街'), slot, h('div', { class: 'two' }, save, h('button', { class: 'btn', type: 'button', onclick: () => { d.close2(); onTrip(); } }, PACK.trip))), onClose);
  drawCard(state()).then((c) => { slot.replaceChildren(c); c.toBlob((b) => { blob = b; save.disabled = false; }, 'image/png'); }, () => slot.replaceChildren(h('p', { class: 'say' }, '圖片畫不出來，檢查網路後再打開一次。')));
  return d;
}

export function wrapPage({ onSealed, onClose }) {
  let n = 0, ok = false; const pic = h('div', { class: 'wr', 'data-s': 0 }, ['w0', 'w1', 'w2', 'w3'].map((k, i) => img('wrap/' + k, { class: k + (i ? '' : ' on') })));
  const say = h('p', { class: 'say' }), b = h('button', { class: 'btn', type: 'button', onclick: step });
  const d = sheet('full', '包茶', h('div', { class: 'tea' }, h('div', { class: 'stage wrapS' }, pic, h('button', { class: 'bk', type: 'button', onclick: () => d.close2() }, '先不包')), h('div', { class: 'tp' }, h('p', { class: 'who' }, '秀枝'), h('div', { 'aria-live': 'polite' }, say), h('div', { class: 'act' }, b))), () => onClose(ok));
  const label = () => { say.textContent = PACK.steps[n][1]; b.textContent = PACK.steps[n][0]; }; label();
  function step() {
    n++; pic.dataset.s = n; [...pic.children].forEach((e, i) => e.classList.toggle('on', i === n || (n >= 2 && i === n - 1))); [sound.paper, sound.string, sound.stamp][n - 1].call(sound);
    b.disabled = true; setTimeout(() => { b.disabled = false; if (n < 3) { label(); b.focus({ preventScroll: true, focusVisible: false }); } else { ok = true; onSealed(); d.close2(); } }, n < 3 ? 850 : 1200);
  }
  return d;
}
