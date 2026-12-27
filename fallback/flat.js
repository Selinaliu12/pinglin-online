// 手繪版的街：沒有 WebGL 時用，方法和 js/world.js 一樣，所以對話、泡茶、紙包都共用同一套。?mock=1 也會走這裡
import { h, img } from '../js/ui.js';
const PANELS = [
  { bg: 'street', w: 1.6, pins: [['xiuzhi', '秀枝茶行', 77, 47], ['cook', '巷口小吃', 90, 66], ['temple', '廟埕', 24, 52], ['kid', '小孩', 32.7, 86], ['stage', '看戲', 46, 66], ['dog', '狗', 62, 88]] },
  { bg: 'shop', w: 1.6, pins: [['xiuzhi', '秀枝', 56, 58], ['snacks', '櫃台點心', 72, 70], ['cart', '冷泡茶', 27, 56], ['dog', '狗', 77, 88]] },
  { bg: 'back', w: 1280 / 860, pins: [['cat', '貓', 16, 72], ['granny', '阿嬤', 88, 62], ['go', '去坪林', 63, 30], ['river', '往溪邊', 40, 44], ['tea', '往茶園', 66, 50]],
    sp: [['cat', 'left:12%;bottom:4%;height:17%'], ['granny', 'left:81%;bottom:3%;height:30%']] },
];
const BG = { xiuzhi: 'inside', snacks: 'inside', cook: 'noodle', kid: 'temple', granny: 'back', cat: 'back', dog: 'shop', temple: 'temple', cart: 'shop', go: 'back', river: '../play/creek', tea: '../play/hill', stage: '../play/stage' };
const ITEM = (n) => 'item/' + n.replace('item_', '');

export async function createWorld({ canvas, onProgress = () => {}, onNear = () => {}, onTap = () => {} }) {
  const host = canvas.parentElement; canvas.style.display = 'none'; host.removeAttribute('aria-hidden');
  const strip = h('div', { class: 'strip' }), flat = h('div', { class: 'flat' }, strip); let spot, ends = [];
  for (const p of PANELS) strip.append(h('div', { class: 'pan', style: `aspect-ratio:${p.w}` }, img('scene/' + p.bg, { class: 'bg' }),
    (p.sp || []).map(([n, s]) => img('people/' + n, { class: 'sp', style: s })),
    p.pins.map(([id, t, x, y]) => h('button', { type: 'button', style: `left:${x}%;top:${y}%`, onclick: () => { if (!moved) onTap(id); } }, t))));
  host.append(flat);
  const pics = [...strip.querySelectorAll('.bg')]; let n = 0;
  await Promise.all(pics.map((i) => i.decode().catch(() => {}).then(() => onProgress(++n / pics.length))));
  let drag = null, moved = false;
  strip.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse') drag = [e.clientX, strip.scrollLeft]; });
  addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientX - drag[0]; if (Math.abs(d) > 5) moved = true; strip.scrollLeft = drag[1] - d; });
  addEventListener('pointerup', () => { drag = null; });
  const clear = () => { spot?.remove(); spot = null; };
  return {
    flat: true,
    start() { const p = strip.children[0]; strip.scrollLeft = p.offsetWidth * .8 - strip.clientWidth / 2; }, pause() {}, resume() {},
    async goTo(id) { const b = [...strip.querySelectorAll('button')][PANELS.flatMap((p) => p.pins).findIndex((p) => p[0] === id)]; b?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return true; },
    async focus(id) {
      clear(); const who = ['xiuzhi', 'cook', 'kid', 'granny', 'cat', 'dog'].includes(id);
      spot = h('div', { class: 'spot ' + id, style: `background-image:url(fallback/scene/${BG[id]}.webp)` }, who && img('people/' + id, { class: id === 'dog' ? 'lie' : '' })); flat.append(spot); return true;
    },
    async unfocus() { clear(); return true; }, talk() {},
    showItem(name, box) { const i = img(ITEM(name)); box.append(i); return { close() { i.remove(); } }; },
    setInsets({ bottom }) { flat.style.setProperty('--b', Math.max(0, bottom - 6) + 'px'); },
    setReduceMotion() {}, resize() {}, stats: () => ({}), dispose() { flat.remove(); },
  };
}
