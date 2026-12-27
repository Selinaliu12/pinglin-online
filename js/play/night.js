// 不能睡的那一晚：跟著燈的節拍左右搖茶葉，眼皮掉下來就往上撥
import { h } from '../ui.js';
import { ZINE } from '../../data/content.js';
import { kit, run, pics, photo, svg, clamp, lerp, damp, rnd, any } from './pick.js';

const LAMP = '<path d="M60 0v70"/><path fill="#34526b" d="M22 104q4-36 38-36t38 36z"/><circle cx="60" cy="110" r="15" fill="#fff3c4"/>';
const LEAF = '<path fill="#7fae4a" d="M150 14C250 60 282 170 250 270 236 330 190 372 150 388 110 372 64 330 50 270 18 170 50 60 150 14z"/><path stroke="#4c7f45" stroke-width="5" d="M150 24v350M150 120l-62-40M150 120l62-40M150 330l-54-30M150 330l54-30"/>';
const CSS = `§root{background:#1d2836}
§bg{position:absolute;inset:0;background:url(fallback/scene/inside.webp) 62% 40%/cover;filter:brightness(.4) saturate(.7) hue-rotate(-8deg);transition:filter 3s}§bg::after{content:"";position:absolute;inset:0;background:#24406a66;transition:opacity 3s}
§dawn §bg{filter:brightness(1.02)}§dawn §bg::after{opacity:0}
§glow{position:absolute;left:50%;top:-6%;width:130vmin;height:130vmin;margin-left:-65vmin;background:radial-gradient(closest-side,#ffe7a266,#ffe7a200);pointer-events:none;transition:opacity 2s}
§lamp{position:absolute;left:max(34%,calc(50% - 120px));top:-14px;width:112px;margin-left:-56px;transform-origin:50% 0;height:min(30vh,230px)}§lamp::before{content:"";position:absolute;left:50%;top:0;bottom:120px;border-left:4px solid #34363a;margin-left:-2px}§lamp img{position:absolute;bottom:0;left:0;width:100%}
§xz{position:absolute;height:min(48%,420px);bottom:min(47%,calc(66vw + 60px));right:max(-14px,calc(50% - 330px));transform-origin:50% 100%;filter:brightness(.82);transition:filter 3s}§xz img{height:100%;display:block}§dawn §xz{filter:none}@media(min-aspect-ratio:1/1){§xz{height:76%;bottom:0;right:max(10px,calc(50% - 470px))}}
§zz{position:absolute;left:18%;top:-6%;font-size:30px;color:#fff;animation:¤zz 2.4s linear infinite}@keyframes ¤zz{from{transform:translate(0,14px) scale(.6);opacity:0}30%{opacity:1}to{transform:translate(-26px,-44px) scale(1.2);opacity:0}}
§tray{position:absolute;left:50%;bottom:calc(20px + var(--sb));width:min(86vw,52vh,520px);will-change:transform;filter:drop-shadow(0 18px 14px #0008)}§tray>img:first-child{display:block;width:100%}
§lf{position:absolute;width:13%;will-change:transform}
§lid{position:absolute;z-index:20;left:-12%;right:-12%;height:104%;border:0;padding:0;background:#e9bd92;touch-action:none;cursor:grab}
§up{bottom:100%;border-bottom:7px solid #34363a;border-radius:0 0 50% 50%/0 0 90px 90px}§dn{top:100%;border-top:5px solid #34363a;border-radius:50% 50% 0 0/54px 54px 0 0;pointer-events:none}
§up::after{content:"";position:absolute;left:14%;right:14%;top:100%;height:26px;margin-top:-20px;background:repeating-linear-gradient(98deg,#34363a 0 5px,#0000 5px 34px);clip-path:polygon(0 0,50% 40%,100% 0,100% 66%,50% 100%,0 66%)}
§up span{position:absolute;left:0;right:0;bottom:44px;font-size:22px;line-height:1.3;color:#6b4325}§up span::before{content:"";display:block;margin:0 auto 4px;width:22px;height:16px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%);animation:¤nud .8s ease-in-out infinite alternate}@keyframes ¤nud{to{transform:translateY(-9px)}}
§tag§clock{left:12px;bottom:calc(14px + var(--sb));z-index:30}
§side{position:absolute;z-index:5;bottom:calc(20px + var(--sb) + min(43vw,26vh,260px));translate:0 50%;width:58px;height:58px;display:grid;place-items:center;pointer-events:none;opacity:.5;transition:opacity .12s}§side svg{width:44px;height:44px;fill:#fbf8f0;stroke:#34363a;stroke-width:2;stroke-linejoin:round}
§side§on{opacity:1}§side§l{left:max(4px,calc(50% - 330px))}§side§r{right:max(4px,calc(50% - 330px))}
§hit{position:absolute;z-index:6;left:50%;bottom:calc(min(86vw,52vh,520px) + 26px + var(--sb));font-size:25px;color:#fff;-webkit-text-stroke:5px #34363a;paint-order:stroke fill;translate:-50% 0;pointer-events:none;white-space:nowrap;animation:¤hit .6s var(--out) forwards}@keyframes ¤hit{from{transform:translateY(12px) scale(.7)}35%{transform:scale(1.1)}to{transform:translateY(-16px);opacity:0}}
§dream{position:absolute;inset:0;z-index:25;overflow:hidden;background:#cfe0c4;touch-action:none;animation:¤fade .5s}@keyframes ¤fade{from{opacity:0}}
§dream::before{content:"";position:absolute;inset:-60%;background:repeating-conic-gradient(#b9d3a4 0 18deg,#d8e6c3 18deg 36deg);animation:¤spin 26s linear infinite}@keyframes ¤spin{to{transform:rotate(1turn)}}
§me{position:absolute;left:50%;top:55%;width:min(46vw,38vh,290px);translate:-50% -50%}§me canvas{display:block;width:100%}
§pal{position:absolute;width:min(24vw,20vh,150px)}§pal img{display:block;width:100%}§pal span{position:absolute;left:50%;bottom:102%;translate:-28% 0;padding:3px 12px 5px;font-size:19px;line-height:1.35;width:max-content;max-width:min(44vw,240px);text-wrap:balance;background:var(--paper);border:2px solid var(--ink);border-radius:9px 12px 8px 13px}
§whiff{position:absolute;inset:0;z-index:8;pointer-events:none}§whiff svg{position:absolute;left:50%;bottom:16%;width:min(80vw,440px);margin-left:max(-40vw,-220px);overflow:visible}§whiff path{fill:none;stroke:#fff;stroke-width:9;stroke-linecap:round;opacity:.8;stroke-dasharray:90 260;animation:¤wh 3.4s linear infinite}§whiff path:nth-child(2){animation-delay:-1.2s}§whiff path:nth-child(3){animation-delay:-2.1s}@keyframes ¤wh{from{stroke-dashoffset:350}to{stroke-dashoffset:0}}
§cock{position:absolute;z-index:9;left:max(0px,calc(50% - 340px));bottom:-4%;height:min(56%,460px);transform-origin:40% 100%;animation:¤cock .5s cubic-bezier(.2,1.5,.4,1)}@keyframes ¤cock{from{transform:translateX(-110%) rotate(-20deg)}}§cock img{height:100%;display:block}
.calm §dream::before{animation:none}`;
// 秀枝越講越小聲
const TALK = [[2, '看燈。燈晃到哪邊，你就搖到哪邊。', 21], [8, '搖一搖，放著，再搖。整個晚上就是這樣。', 21], [14, '我年輕的時候啊，熬三個晚上都沒事……', 19], [20, '那個時候喔……有一次喔……', 17], [25, '……那個……茶……', 16], [29, '……', 16]];
const LIT = 60 / 84 * 1; // 一拍 0.71 秒，兩拍一來回

export async function play({ w, host, sound, calm }) {
  const k = kit(host, 'night', CSS), { root, c } = k;
  return run(k, async () => {
    const P = await k.race(pics({ tray: 'play/tray', cock: 'play/rooster', xz: 'people/xiuzhi', bg: 'scene/inside', shoot: 'play/shoot', lamp: svg(120, 130, LAMP), face: 'play/face', me: svg(300, 400, LEAF), pal: svg(300, 400, LEAF + '<path stroke-width="6" d="M100 196q16 12 32 0M168 196q16 12 32 0M132 244q18 12 36 0"/>'), leaf: svg(100, 56, '<path fill="#7fae4a" d="M6 30Q40-6 94 26 50 60 6 30zM14 30h60"/>'), leaf2: svg(100, 56, '<path fill="#5b8f45" d="M6 30Q40-6 94 26 50 60 6 30zM14 30h60"/>') }));
    const me = h('canvas', { width: 600, height: 800 }), mx = me.getContext('2d'); mx.drawImage(P.me, 0, 0, 600, 800); mx.beginPath(); mx.ellipse(300, 400, 178, 196, 0, 0, 7); mx.clip(); mx.drawImage(P.face, 92, 196, 416, 480); // 你的臉長在葉子上
    const lamp = h('div', { class: c('lamp') }, P.lamp), xz = h('div', { class: c('xz') }, P.xz), tray = h('div', { class: c('tray') }, P.tray), glow = h('div', { class: c('glow') });
    const arrow = (d) => h('div', { class: c('side ' + (d < 0 ? 'l' : 'r')), html: `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M16 4L6 12l10 8z' : 'M8 4l10 8-10 8z'}"/></svg>` }), AL = arrow(-1), AR = arrow(1);
    const up = h('button', { class: c('lid up'), type: 'button', 'aria-label': '把眼皮往上撥' }, h('span', {}, '往上撥')), dn = h('div', { class: c('lid dn') }), clock = h('div', { class: c('tag clock') }, '晚上十點');
    root.append(h('div', { class: c('bg') }), glow, xz, lamp, tray, AL, AR, dn, up, clock);
    const leaves = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 16) * 31, e = P[i % 3 ? 'leaf' : 'leaf2'].cloneNode(); e.className = c('lf'); e.style.left = 43.5 + Math.cos(a) * r + '%'; e.style.top = 46 + Math.sin(a) * r + '%'; tray.append(e); return { e, x: 0, v: 0, r: rnd(0, 360), k: rnd(60, 130), g: rnd(.7, 1.3) }; });

    // 手感：竹篩是一根彈簧，葉子慢半拍跟上；眼皮照重力往下掉
    let t = 0, live = false, tx = 0, x = 0, v = 0, lid = .08, lv = 0, drag = null, lastSide = 0, lastT = -9, good = 0, all = 0, rush = 0, lifts = 0, naps = 0, wild = 0, dreaming = false, asleep = false, shot = null, sleepy = 1;
    const beat = () => Math.sin(t / LIT * Math.PI); // +1 燈在右，-1 燈在左
    const word = (s) => { root.querySelector('.' + c('hit'))?.remove(); const e = h('div', { class: c('hit') }, s); root.append(e); k.go(async () => { await k.wait(.6); e.remove(); }); };
    const rustle = (g) => sound.fx(({ burst }) => { burst('bandpass', 2600, .7, .05 * g, .03, .16); burst('highpass', 4200, .5, .03 * g, .05, .2, .06); });
    function shake(d) {
      if (!live || dreaming) return; const gap = t - lastT, ok = d * beat() > .62; tx = d; v += d * 5; all++;
      if (gap < .3) { rush++; if (rush === 4) { k.say('秀枝', asleep ? '……輕一點……葉子會破……' : '輕一點，葉子會破。'); wild++; } rustle(1.8); word('太急了'); }
      else { rush = 0; if (ok && d !== lastSide) { good++; word(any(['剛好', '沙——', '順'])); rustle(1); sound.fx(({ tone }) => tone(d < 0 ? 262 : 330, d < 0 ? 262 : 330, .045, .22)); } else { word(d === lastSide ? '換邊' : '慢慢來'); rustle(.6); } }
      lastSide = d; lastT = t; k.wait(LIT * .8).then(() => { if (t - lastT > LIT * .7) tx = 0; }, () => {});
    }
    const lift = (a) => { lid = Math.max(0, lid - a); lv = 0; lifts++; sound.fx(({ tone }) => tone(240, 520, .05, .14, 0, 'triangle')); };
    const H = () => root.clientHeight;
    k.frame((dt) => {
      if (live && !dreaming) { t += dt; }
      const b = beat(); lamp.style.transform = `rotate(${-b * (calm ? 7 : 15)}deg)`; glow.style.transform = `translateX(${b * 10}vmin)`; AL.classList.toggle(c('on'), live && b < -.62); AR.classList.toggle(c('on'), live && b > .62);
      v += ((tx - x) * 95 - v * 8.5) * dt; x += v * dt; tray.style.transform = `translate(calc(-50% + ${x * 26}px),${-Math.abs(x) * 7}px) rotate(${x * 6}deg)`;
      for (const l of leaves) { l.v += ((x * l.g - l.x) * l.k - l.v * 6) * dt; l.x += l.v * dt; l.e.style.transform = `translateX(${(l.x - x) * 95 + x * 16}%) rotate(${l.r + l.x * 38}deg)`; }
      if (live && !drag && !dreaming) { lv += (.03 + t * .0011) * sleepy * dt; lv = Math.min(lv, .16 + t * .0035); lid += lv * dt; }
      const L = clamp(lid); up.style.transform = `translateY(${L * H() * .6 + 46 * (1 + Math.min(0, lid) * 5)}px)`; dn.style.transform = `translateY(${-L * H() * .43}px)`; up.firstChild.style.opacity = L > .22 && live ? 1 : 0;
      xz.style.transform = asleep ? `rotate(${7 + Math.sin(t * 1.6) * 1.6}deg)` : `rotate(${Math.sin(t * 2) * .8}deg)`;
    });

    // 眼皮拖著走；其他地方按左右就搖
    k.on(root, 'pointerdown', (e) => {
      if (e.target.closest('.btn,a') || drag || !live || dreaming) return; const r = root.getBoundingClientRect(), onLid = e.target.closest('.' + c('up'));
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: lid, on: !!onLid, d: 0, lifted: false }; try { root.setPointerCapture(e.pointerId); } catch {}
      if (!onLid) { drag.d = e.clientX - r.left < r.width / 2 ? -1 : 1; shake(drag.d); }
    });
    k.on(root, 'pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (drag.on || drag.lifted || dy < -28 && Math.abs(dy) > Math.abs(dx) * 1.3) { drag.lifted = true; lid = clamp(drag.l + dy / (H() * .6) * 1.25, 0, .97); return; }
      if (Math.abs(dx) > 44) { const d = Math.sign(dx); drag.x = e.clientX; if (d !== drag.d) { drag.d = d; shake(d); } }
    });
    const drop = (e) => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.on || d.lifted) { if (d.on && Math.abs(e.clientY - d.y) < 8) lift(.22); else if (lid < d.l - .03) lift(.03); lv = 0; } };
    k.on(root, 'pointerup', drop); k.on(root, 'pointercancel', drop);
    up.onclick = (e) => { if (!e.detail) lift(.3); };
    k.on(window, 'keydown', (e) => {
      if (!live) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (dreaming ? /^(Arrow|Enter| )/.test(e.key) : 0) { e.preventDefault(); if (!e.repeat) flip?.(); } else if (d) { e.preventDefault(); if (!e.repeat) shake(d); } else if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); if (!e.repeat) lift(.3); }
    });

    let flip = null;
    async function dream() { // 夢到自己是茶葉
      dreaming = true; drag = null; let a = 0, av = 0, n = 0; sound.fx(({ tone }) => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, .05, .7, i * .13)));
      const mb = h('div', { class: c('me') }, me), pal = (css, t2) => h('div', { class: c('pal'), style: css }, P.pal.cloneNode(), t2 && h('span', {}, t2)), D = h('div', { class: c('dream') }, mb); root.append(D);
      const p1 = pal('left:5%;top:39%;rotate:-14deg'), p2 = pal('right:5%;top:47%;rotate:12deg'); D.append(p1, p2);
      const talk = (p, s) => { p.querySelector('span')?.remove(); if (s) p.append(h('span', { style: `rotate:${p === p1 ? 14 : -12}deg;translate:${p === p1 ? -28 : -76}% 0` }, s)); };
      const off = k.frame((dt) => { av += (n * 180 - a) * 60 * dt - av * 7 * dt; a += av * dt; mb.style.transform = `rotate(${a + Math.sin(performance.now() / 500) * 5}deg)`; });
      k.say('你', '我……怎麼是一片茶葉？'); await k.wait(1.7); talk(p1, '你也是今天採的？'); sound.fx(({ tone }) => tone(330, 420, .06, .16, 0, 'triangle')); await k.wait(1.7); talk(p1); talk(p2, '我是下午三點那批。'); sound.fx(({ tone }) => tone(260, 220, .06, .2, 0, 'triangle')); await k.wait(1.6);
      shot = photo('#cfe0c4', [{ im: P.pal, x: 170, y: 250, w: 200, r: -.3 }, { im: P.pal, x: 800, y: 270, w: 200, r: .25 }, { im: me, x: 480, y: 290, w: 400, r: .1 }], '隔壁的茶葉', '新來的？等一下會有人搖我們，你跟著翻。');
      talk(p2, '要翻了，點一下！'); k.say('夢裡', '大家一起翻身。點三下。'); flip = () => { n++; sound.leaf(); sound.fx(({ tone }) => tone(300 + n * 90, 600 + n * 90, .06, .14, 0, 'triangle')); };
      D.addEventListener('pointerdown', flip); let ms = 5; const off2 = k.frame((dt) => { ms -= dt; }); await k.until(() => n >= 3 || ms <= 0); off2(); flip = null; talk(p2, '翻得不錯。'); await k.wait(1);
      sound.fx(({ burst, tone }) => { burst('lowpass', 1400, .8, .3, .002, .09); tone(200, 90, .2, .12); }); off(); D.remove(); dreaming = false; lid = .02; lv = 0; lastT = t;
      k.say(asleep ? '秀枝（說夢話）' : '秀枝', asleep ? '……不可以睡……' : '欸，不可以睡！');
    }

    await k.panel('秀枝', ['做茶這一晚不能睡。燈晃到哪邊，就點哪邊搖茶葉；眼皮掉下來，往上撥。', h('p', { class: 's' }, '鍵盤用左右鍵搖、上鍵撐眼皮。')], '我不會睡著', true);
    live = true; const HOURS = ['晚上十點', '晚上十一點', '半夜十二點', '半夜一點', '半夜兩點', '半夜三點', '半夜三點四十']; let ti = 0, dreamt = false, hr = 0, END = 46;
    while (t < END) {
      await k.until(() => t >= END || lid >= 1 || !dreamt && t > 31 || ti < TALK.length && t >= TALK[ti][0] || Math.min(6, t / END * 7 | 0) !== hr);
      const n = Math.min(6, t / END * 7 | 0); if (n !== hr) { hr = n; clock.textContent = HOURS[n]; }
      if (ti < TALK.length && t >= TALK[ti][0]) { const [, s, z] = TALK[ti++]; k.say('秀枝', s); root.querySelector('.' + c('say')).style.fontSize = z + 'px'; if (ti === TALK.length) { asleep = true; xz.append(h('span', { class: c('zz') }, 'Z z')); await k.wait(.9); k.say('你', '……她先睡了。'); root.querySelector('.' + c('say')).style.fontSize = ''; } }
      if (lid >= 1 || !dreamt && t > 31 && ti === TALK.length) {
        const self = lid >= 1; if (self) naps++; if (!dreamt && (self || t > 31)) { dreamt = true; live = false; while (lid < 1) { lid += .05; await k.wait(.03); } await k.wait(.5); live = true; await dream(); }
        else { live = false; await k.wait(.9); sound.fx(({ burst, tone }) => { burst('lowpass', 1400, .8, .3, .002, .09); tone(200, 90, .2, .12); }); lid = .04; lv = 0; k.say('你', any(['沒有睡，我在用鼻子顧。', '我只是眨眼，眨比較久。', '剛剛那個是在思考。'])); live = true; }
      }
    }
    // 公雞提早叫，天亮，花香
    live = false; drag = null; lid = Math.min(lid, .6); while (lid > 0) { lid -= .06; await k.wait(.02); } lid = -.2; clock.textContent = '半夜三點五十';
    const cock = h('div', { class: c('cock') }, P.cock); root.append(cock); const crow = () => sound.fx(({ tone }) => { for (const [f, g, d, s] of [[520, 760, .16, 0], [700, 760, .14, .2], [760, 1080, .3, .36], [1080, 560, .75, .66]]) { tone(f, g, .07, d, s, 'sawtooth'); tone(f * 2, g * 2, .025, d, s, 'square'); } });
    crow(); k.say('公雞', '咕咕咕——'); await k.wait(1.7); k.say('秀枝', '牠每天都提早叫。不要理牠。'); await k.wait(2); clock.textContent = '天亮了'; root.classList.add(c('dawn')); glow.style.opacity = 0; crow(); await k.wait(1.3);
    root.append(h('div', { class: c('whiff'), html: '<svg viewBox="0 0 440 360"><path d="M90 340C20 250 170 210 90 110S130 30 110 0"/><path d="M220 350C140 260 300 200 220 110S260 20 230-10"/><path d="M350 340C280 250 430 210 350 110S390 30 360 0"/></svg>' })); asleep = false; xz.querySelector('span')?.remove(); sound.fx(({ tone }) => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, .045, 1.1, i * .16)));
    k.say('秀枝', '（聞）……有了，花香出來了。我就說我有在顧。'); await k.wait(1.6);
    const acc = all ? good / all : 0, [title, line] = naps >= 3 ? ['眼睛閉著的顧茶人', '你有顧，我也有顧，我們都是閉著顧的。'] : wild >= 3 ? ['人體搖茶機', '你那個不是搖茶，是在洗茶葉。'] : all < 8 ? ['陪茶葉過夜的人', '你都沒在搖，茶葉今天睡得很好。'] : acc > .72 && !naps ? ['坪林不睡覺冠軍', '年輕人，明天晚上也來。'] : lifts >= 16 ? ['眼皮舉重選手', '你今天晚上，手都在搬眼皮。'] : ['半夢半醒製茶師', '茶是你搖的，夢也是你做的。'];
    k.hush(); await k.panel('秀枝', ['葉子剛採下來只有草味，現在怎麼會有花香？你去坪林誌找。', h('p', { class: 's' }, h('a', { href: ZINE, target: '_blank', rel: 'noopener', style: 'display:inline-flex;min-height:44px;align-items:center' }, '看坪林誌〈沒有人睡的那一晚〉'))], '去洗把臉');
    return { title, line, stats: `搖對 ${good} 下、撐眼皮 ${lifts} 次、睡著 ${naps} 次`, photo: shot };
  });
}
