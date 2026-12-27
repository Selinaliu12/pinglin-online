// 吸麵線：按住吸、放開喘氣。麵線的另一頭在老闆手上，他越走越遠
import { h } from '../ui.js';
import { kit, run, pics, photo, clamp, lerp, damp, rnd, any } from './pick.js';

const CSS = `§root{background:#dfe6e4;cursor:pointer}
§bg{position:absolute;overflow:hidden}§bg img{display:block;width:100%;height:100%}
§boss{position:absolute;transform-origin:50% 100%;will-change:transform;height:300px;left:0;top:-300px}§boss img{height:100%;display:block}
§m{position:absolute;z-index:4;translate:-50% -100%;padding:0 10px 2px;background:var(--paper);border:2px solid var(--ink);border-radius:8px 11px 7px 12px;white-space:nowrap;pointer-events:none;font-size:20px;line-height:1.35;text-align:center}§m small{display:block;font-size:16px;color:var(--mut)}
§cv{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none}
§face{position:absolute;z-index:5;left:50%;bottom:0;will-change:transform;transform-origin:50% 90%}§face>img{display:block;width:100%}
§st{position:absolute;transform-origin:50% 0}§st img{width:100%;display:block}
§air{position:absolute;z-index:30;left:12px;bottom:calc(14px + var(--sb));width:66px;height:min(30vh,210px);pointer-events:none;border:2px solid var(--ink);border-radius:12px 15px 11px 14px;background:var(--paper);overflow:hidden}§air i{position:absolute;left:0;right:0;bottom:0;background:#9cc3d6;transition:background .2s}§air b{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-weight:400;font-size:18px}§air s{position:absolute;left:0;right:0;height:22%;top:0;background:repeating-linear-gradient(135deg,#a5432c55 0 6px,#0000 6px 13px)}
§btn{position:absolute;z-index:31;right:12px;bottom:calc(14px + var(--sb));width:108px;height:108px;border-radius:50% 47% 52% 48%;border:3px solid var(--ink);background:var(--brick);color:#fff;font:27px/1.1 var(--hand);touch-action:none;transition:transform .1s}§btn§on{transform:scale(.9);background:#7f3020}
.calm §btn{transition:none}`;
const MARK = [[0, '店裡'], [12, '店門口'], [32, '隔壁再隔壁'], [60, '老街中間'], [95, '快到街尾'], [130, '街尾'], [170, '街尾的轉角後面']];
const BOSS = [[8, '我幫你拿另一頭。'], [30, '還有喔，慢慢吃。'], [58, '欸——還沒完——'], [92, '這條是我早上拉的——'], [128, '我到街尾了————'], [168, '（揮手。聽不到他在講什麼。）']];
const HIT = ['啪。甩到臉上了。', '啪。這條算敷臉。', '啪。臉比嘴巴先吃飽。', '啪。旁邊的人假裝沒看到。'];

export async function play({ w, host, sound, calm }) {
  const k = kit(host, 'slurp', CSS), { root, c } = k;
  return run(k, async () => {
    const P = await k.race(pics({ face: 'play/face', strand: 'play/strand', bg: 'scene/back', boss: 'people/cook', bowl: 'item/noodle' }));
    const bg = h('div', { class: c('bg') }, P.bg), face = h('div', { class: c('face') }, P.face), boss = h('div', { class: c('boss') }, P.boss), mark = h('div', { class: c('m') }), cv = h('canvas', { class: c('cv') }), g = cv.getContext('2d');
    const air = h('i'), gauge = h('div', { class: c('air'), 'aria-hidden': 'true' }, air, h('s'), h('b', {}, '吸力')), btn = h('button', { class: c('btn'), type: 'button' }, '按住吸'); bg.append(boss); root.append(bg, mark, face, cv, gauge, btn);
    let W, H, S, bx, by, FW, FH, cx; const MX = .5, MY = .66; // 嘴巴在臉圖上的位置
    const lay = () => {
      W = root.clientWidth; H = root.clientHeight; const wide = W / H > 1; S = Math.max(W / 1200, H * (wide ? 1 : .8) / 806); bx = clamp(W / 2 - 1200 * S * (wide ? .52 : .6), W - 1200 * S, 0); by = 0;
      Object.assign(bg.style, { left: bx + 'px', top: by + 'px', width: 1200 * S + 'px', height: 806 * S + 'px' }); FW = Math.min(W * .88, H * .56, 470); FH = FW * (P.face.naturalHeight / P.face.naturalWidth || 1); face.style.width = FW + 'px'; face.style.marginLeft = -FW / 2 + 'px'; cx = wide ? Math.max(W * .28, FW / 2 + 60) : W / 2; face.style.left = cx + 'px';
      const d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    }; lay(); k.on(window, 'resize', lay);

    let on = false, hold = false, sp = 0, hot = 0, idle = 0, far = 0, ph = 0, puff = 0, jolt = 0, whip = 0, T = 38, stuck = [], added = 0, bi = 0, len = 0, shot = null, rest = 0, pathT = 0, snd = 0;
    const say = (s) => k.say('老闆', s);
    // 老闆在圖上的位置：從左邊的店走到右後方街尾
    const at = (m) => { const q = clamp(m / 170) ** .62; return [lerp(600, 895, q), lerp(700, 372, q), lerp(1.05, .13, q)]; };
    function stick() { // 吸太快，甩到臉上
      hot = 0; sp = 0; rest = .55; jolt = 1; const n = stuck.length, [x, y, r] = [[.3, .3, 38], [.66, .2, -30], [.5, .08, 82], [.22, .5, 12], [.76, .46, -16], [.42, .36, 64], [.6, .52, -58], [.36, .14, -70]][n % 8];
      const e = h('div', { class: c('st'), style: `left:${x * 100 - 3.5}%;top:${y * 100}%;width:7%;transform:rotate(${r}deg)` }, P.strand.cloneNode()); stuck.push({ e, r, v: 260, a: 0, x, y }); face.append(e); say(HIT[n % HIT.length]);
      sound.fx(({ burst, tone }) => { burst('bandpass', 1300, .8, .34, .002, .07); tone(240, 90, .16, .14); burst('highpass', 3000, .5, .08, .01, .2, .05); });
      if (stuck.length <= 4) shot = snap(stuck.length > 2 ? '還好我們有賣面紙。' : '嘴巴在下面喔。');
    }
    const snap = (t) => photo(P.bg, [{ im: P.boss, x: 830, y: 330, w: 90 }, { im: P.face, x: 480, y: 330, w: 560 }, ...stuck.map((s) => (x) => { const hh = 560 * FH / FW, im = P.strand, ww = 40; x.save(); x.translate(200 + s.x * 560, 330 - hh / 2 + s.y * hh); x.rotate(s.r * Math.PI / 180); x.drawImage(im, -ww / 2, 0, ww, ww * (im.naturalHeight / im.naturalWidth || 1)); x.restore(); })], '老闆', t);
    const add = () => { idle = 0; added++; say(any(['吃這麼慢，是不夠吧？再給你加。', '不用客氣，再來一把。', '我看你停下來，就幫你加了。'])); whip = .8; sound.fx(({ tone, burst }) => { tone(180, 120, .12, .12); burst('lowpass', 900, .8, .12, .01, .12); }); };
    k.frame((dt) => {
      if (on) {
        T -= dt; rest -= dt; const h0 = hold && rest <= 0; sp = h0 ? Math.min(1.12, sp + dt * lerp(.95, .42, sp)) : Math.max(0, sp - dt * 1.9); far += sp * dt * 9.5; idle = sp > .12 ? 0 : idle + dt;
        hot = sp > .8 ? hot + dt : 0; if (hot > .32) stick(); if (idle > 2.6) add();
        if (h0 && (snd -= dt) < 0) { snd = .11; sound.fx(({ burst }) => burst('bandpass', 700 + sp * 1900, 3.5, .05 + sp * .05, .03, .11, 0, 900 + sp * 2300)); }
        if (bi < BOSS.length && far > BOSS[bi][0]) say(BOSS[bi++][1]);
      }
      puff = damp(puff, hold && on ? 1 : 0, 11, dt); jolt = damp(jolt, 0, 6, dt); whip = damp(whip, 0, 2.2, dt); ph += dt * (2 + sp * 17); len += sp * dt * 520;
      const [px, py, ps] = at(far), bob = on && sp > .05 ? Math.abs(Math.sin(ph * .7)) * 6 * ps : 0; boss.style.transform = `translate(${px * S}px,${(py - bob) * S}px) translateX(-50%) scale(${ps * S * 1.15 * (px > 700 ? -1 : 1)},${ps * S * 1.15})`;
      const name = MARK.findLast((m) => far >= m[0])[1], top = py * S + by - 300 * 1.15 * ps * S; const s = Math.floor(far) + ' 公尺'; if (mark.dataset.s !== s + name) { mark.dataset.s = s + name; mark.replaceChildren(s, h('small', {}, name)); }
      mark.style.left = clamp(px * S + bx, 70, W - 70) + 'px'; mark.style.top = Math.max(top - 6, 168) + 'px';
      face.style.transform = `translate(${jolt * Math.sin(jolt * 24) * (calm ? 0 : 16)}px,${(1 - puff) * 5}px) scale(${1 - puff * .035},${1 + puff * .03}) rotate(${calm ? 0 : Math.sin(ph) * sp * 1.6}deg)`;
      for (const q of stuck) { q.v += (-q.a * 260 - q.v * 5) * dt; q.a += q.v * dt; q.e.style.transform = `rotate(${q.r + q.a}deg)`; }
      air.style.height = clamp(sp / 1.02) * 100 + '%'; air.style.background = sp > .8 ? '#c9614a' : sp > .3 ? '#a8c86a' : '#9cc3d6'; btn.classList.toggle(c('on'), hold); draw(px * S + bx - 14 * ps * S * 3, py * S + by - 175 * ps * S, ps);
    });
    // 麵線：從嘴巴垂下去，再繞過臉旁邊，一路細到老闆手上
    function draw(ex, ey, ps, cut) {
      g.clearRect(0, 0, W, H); if (cut) return; const mx = cx + (MX - .5) * FW, my = H - FH * (1 - MY), sag = Math.min(H - 14, my + FH * .2 + 16 - sp * 26), sx = Math.min(W - 26, mx + FW * .53), N = 46, pts = [];
      for (let i = 0; i <= N; i++) { const q = i / N, u = 1 - q, a = u * u * u, b = 3 * u * u * q, d = 3 * u * q * q, e = q * q * q; let x = a * mx + b * (mx + 6) + d * (sx + FW * .3) + e * ex, y = a * my + b * (sag + FH * .28) + d * (my + FH * .02) + e * ey; const am = (sp * 11 + whip * 26) * Math.sin(q * Math.PI) * (1 - q * .6); x += Math.sin(q * 17 + ph * 1.3) * am * .6; y += Math.sin(q * 21 + ph * 1.7) * am; pts.push([x, y, lerp(15, Math.max(2.4, 9 * ps), q ** .55)]); }
      const line = (col, add) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < N; i++) { g.lineWidth = (pts[i][2] + pts[i + 1][2]) / 2 + add; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); } };
      line('#34363a', 5); line('#ecd8a6', 0); g.strokeStyle = '#fdf4d8'; for (let i = 0; i < N * .6; i++) { g.lineWidth = pts[i][2] * .25; g.beginPath(); g.moveTo(pts[i][0] - 2, pts[i][1] - 2); g.lineTo(pts[i + 1][0] - 2, pts[i + 1][1] - 2); g.stroke(); }
      for (let i = 0; i < 9; i++) { const q = 1 - ((i / 9 + len / 3600) % 1), p = pts[Math.min(N, Math.floor(q * N))]; if (p[2] < 5) continue; g.fillStyle = '#d9692f'; g.strokeStyle = '#34363a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(p[0], p[1] - p[2] * .2, p[2] * .5, p[2] * .22, i, 0, 7); g.fill(); g.stroke(); } // 紅蘿蔔絲跟著麵線跑，看得出速度
    }

    const press = (v) => { hold = v && on; };
    k.on(root, 'pointerdown', (e) => { if (e.target.closest('.btn')) return; e.preventDefault(); press(true); }); for (const ev of ['pointerup', 'pointercancel', 'blur']) k.on(window, ev, () => press(false));
    k.on(document, 'visibilitychange', () => press(false)); k.on(root, 'contextmenu', (e) => e.preventDefault());
    k.on(window, 'keydown', (e) => { if (on && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(true); } }); k.on(window, 'keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') press(false); });

    await k.panel('老闆', ['按住就吸，放開就喘。吸太快會甩到臉上，吸太慢我會幫你加麵。', h('p', { class: 's' }, '一根手指就好。鍵盤按住空白鍵。')], '開動', true);
    on = true; btn.focus({ preventScroll: true, focusVisible: false }); await k.until(() => T <= 0); on = false; hold = false; const m = Math.floor(far);
    k.say('你', '（決定咬斷。）'); await k.wait(1.2); sound.fx(({ burst }) => burst('highpass', 2600, 1, .12, .002, .05)); await k.wait(.45);
    // 咬斷以後，整條彈回來
    sound.fx(({ tone }) => tone(180, 1500, .06, .4, 0, 'triangle')); await k.wait(.4); on = false; const before = stuck.length; stick(); stick(); stick(); say('（從很遠的地方）好吃嗎——'); k.frame(() => draw(0, 0, 0, true)); shot = snap(m > 128 ? '好吃嗎——（他在街尾）' : '好吃嗎——'); await k.wait(2.4);
    const [title, line] = before >= 6 ? ['人形麵線架', '你的臉吃得比你多。'] : added >= 3 ? ['加麵不用講的人', '你停一下，我就加一次。我手很痠。'] : m < 40 ? ['細嚼慢嚥代表', '吃一口麵線，我孫子都長大了。'] : !before && m >= 100 ? ['一條麵線吃到街尾', '前面臉上都乾乾淨淨。最後那一下不算。'] : m >= 110 ? ['坪林麵線吸塵器', '下次不要坐電扇前面，我怕連電扇都吸走。'] : ['邊吃邊敷臉的客人', '油的，對皮膚好不好我不知道，但是很香。'];
    return { title, line, stats: `麵線吸了 ${m} 公尺、甩到臉上 ${before + 1} 次、被加麵 ${added} 次`, photo: shot };
  });
}
