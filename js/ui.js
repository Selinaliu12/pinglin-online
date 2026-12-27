// 畫面元件：建 DOM、對話條、整頁、提示
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, at = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in at) { const v = at[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return e;
}
export const img = (src, at = {}) => h('img', { src: 'fallback/' + src + '.webp', alt: '', draggable: 'false', ...at });
export const link = (text, href, cls) => h('a', { href, target: '_blank', rel: 'noopener', class: cls }, text);

let toastT;
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

let kbd = false;
addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter') kbd = true; }, true);
addEventListener('pointerdown', () => { kbd = false; }, true);

// 對話條。live 區塊一直留在 DOM 裡，讀屏才會唸出每一句
export const talkBox = {
  el: null, open: false,
  show({ who, say, aside, opts }) {
    const el = this.el = $('#talk'), first = !this.open; this.open = true;
    if (!$('.live', el)) el.append(h('div', { class: 'live', 'aria-live': 'polite', 'aria-atomic': 'true' }), h('ul', { class: 'opts' }));
    el.classList.toggle('aside', !!aside); el.hidden = false;
    const put = () => $('.live', el).replaceChildren(h('p', { class: 'who' }, who), h('p', { class: 'say ink' }, say));
    first ? requestAnimationFrame(put) : put(); if (first) put();
    $('.opts', el).replaceChildren(...opts.map((o) => h('li', {}, h('button', { type: 'button', onclick: () => o.on() }, o.t))));
    el.scrollTop = 0;
    if (kbd || !first) $('.opts button', el)?.focus({ preventScroll: true, focusVisible: kbd });
    return el.offsetHeight;
  },
  hide() { if (!this.open) return; this.open = false; $('#talk').hidden = true; $('.live', this.el).replaceChildren(); },
};
addEventListener('keydown', (e) => {
  if (!talkBox.open || $('dialog[open]')) return; const b = [...talkBox.el.querySelectorAll('.opts button')], i = b.indexOf(document.activeElement);
  if (/^[1-3]$/.test(e.key) && b[e.key - 1]) b[e.key - 1].click();
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length]?.focus(); e.preventDefault(); }
});

// 整頁或側邊抽屜，用原生 dialog：焦點會留在裡面，Esc 能關
export function sheet(cls, label, kids, onclose) {
  const d = h('dialog', { class: cls, 'aria-label': label, tabindex: -1 }, kids), from = document.activeElement; let done = false;
  d.close2 = () => {
    if (done) return; done = true; if (d.open) d.close(); d.remove();
    if (!$('#toast')) ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(d.querySelector('#toast'));
    if (from?.isConnected) from.focus?.({ preventScroll: true, focusVisible: kbd }); onclose?.();
  };
  d.addEventListener('cancel', (e) => { e.preventDefault(); d.close2(); });
  if (!cls.includes('full')) d.addEventListener('click', (e) => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right)) d.close2(); });
  $('#toast').classList.remove('on'); document.body.append(d); d.append($('#toast')); d.showModal(); // 提示要在最上層才看得到
  if (!kbd) d.focus({ preventScroll: true, focusVisible: false });
  return d;
}
