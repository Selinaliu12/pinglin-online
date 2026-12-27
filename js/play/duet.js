// 隔山對歌：對面山上的人唱兩句，你選兩句接回去。歌詞是我們編的，旋律也是這裡自己寫的五聲音階
import { h } from '../ui.js';
import { kit, run, open3d, pics, photo, svg, clamp, lerp, damp, HAT } from './pick.js';

// 每句七個字，四句押同一個韻。m 是旋律：五聲音階的第幾個音
const SONG = [
  { q: ['對面是誰在採茶', '半天只採一片渣'], m: [[5, 5, 7, 8, 7, 5, 4], [4, 5, 4, 2, 3, 2, 0]], a: [
    { k: 'hot', t: ['你的眼睛有夠差', '那片是我掉的牙'], r: '……牙還在嗎？' },
    { k: 'sweet', t: ['我的手腳是很差', '因為顧著看你家'], r: '（斗笠壓低）……你看的那間是倉庫。' },
    { k: 'odd', t: ['半天採到一隻蛙', '牠說牠要先回家'], r: '喔，那隻我認識。' }] },
  { q: ['太陽曬得頭發燙', '你的便當香不香'], m: [[4, 5, 7, 7, 8, 7, 5], [7, 5, 4, 5, 3, 2, 3]], a: [
    { k: 'hot', t: ['便當再香沒你嚐', '你去旁邊喝菜湯'], r: '菜湯也好。裡面有料嗎？' },
    { k: 'sweet', t: ['半顆滷蛋分你嚐', '走到對面湯已涼'], r: '（真的走過來了。走三步，太遠，又走回去。）' },
    { k: 'odd', t: ['便當剛剛長翅膀', '飛到你的頭頂上'], r: '（摸一下斗笠）……真的有飯粒。' }] },
  { q: ['你的斗笠歪一邊', '好像飛碟落田間'], m: [[7, 8, 9, 8, 7, 8, 5], [5, 7, 5, 4, 3, 4, 2]], a: [
    { k: 'hot', t: ['你的老花多少年', '這麼好看看不見'], r: '我有戴眼鏡。就是有戴，才這樣唱。' },
    { k: 'sweet', t: ['斗笠歪是風在牽', '它想飛到你身邊'], r: '（咳了一聲）今天……風是滿大的。' },
    { k: 'odd', t: ['飛碟今天要載麵', '茶油拌好送上天'], r: '那加一份，我要大碗。' }] },
  { q: ['太陽下山收竹簍', '你要留下還是走'], m: [[8, 7, 5, 7, 5, 4, 5], [4, 3, 2, 3, 4, 2, 0]], a: [
    { k: 'hot', t: ['你的歌聲嚇跑狗', '我留下來陪牠吼'], r: '（遠遠的狗：汪！）牠說你比較大聲。' },
    { k: 'sweet', t: ['茶還沒喝怎麼走', '隔座山也揮揮手'], r: '（他揮手。旁邊的人也跟著揮。）' },
    { k: 'odd', t: ['蹲了一天變石頭', '麻煩把我搬下樓'], r: '這座山沒有樓，你先用滾的。' }] },
];
// 三種接法，三種唱腔：嗆的往下砸、甜的往上飄、歪的亂跳
const TUNE = { hot: [[8, 8, 7, 8, 5, 4, 3], [7, 7, 5, 4, 5, 2, 0]], sweet: [[3, 4, 5, 7, 8, 9, 8], [7, 8, 7, 5, 7, 5, 5]], odd: [[0, 7, 1, 8, 2, 9, 4], [9, 2, 8, 1, 7, 0, 10]] };
const BEAT = { hot: [1, .6, 1, .6, .8, .8, 1.7], sweet: [1, 1, 1.5, .8, 1, 1.3, 2.3], odd: [.6, 1.4, .5, 1.3, .6, 1, 2], q: [1, .7, 1.3, 1, .8, 1, 2.1] };
const NAME = { hot: '嗆回去', sweet: '撒嬌', odd: '亂接' };
const PENTA = [0, 2, 4, 7, 9], hz = (n, base) => base * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12), VOW = [[800, 1200], [500, 1000], [420, 2000], [600, 1700]];
/** 一個字的歌聲：鋸齒波過兩個共鳴峰，加一點抖音和山谷回音 */
function voice(sound, f, d, v, vol = .2, from = f, late = 0) {
  sound.fx(({ ac, out }) => {
    const t = ac.currentTime + late, o = ac.createOscillator(), vib = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), sum = ac.createGain(), e = ac.createDelay(1), eg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); vib.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .014, t + d * .7); vib.connect(vg).connect(o.frequency);
    for (const [i, F] of VOW[v % 4].entries()) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = i ? 9 : 6; bg.gain.value = i ? .6 : 1; o.connect(b).connect(bg).connect(sum); }
    const low = ac.createBiquadFilter(), lg = ac.createGain(); low.type = 'lowpass'; low.frequency.value = f * 1.3; lg.gain.value = .22; o.connect(low).connect(lg).connect(sum);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .045); g.gain.setValueAtTime(vol * .85, t + d * .65); g.gain.exponentialRampToValueAtTime(.0001, t + d); sum.connect(g).connect(out); e.delayTime.value = .33; eg.gain.value = .24; g.connect(e).connect(eg).connect(out);
    for (const x of [o, vib]) { x.start(t); x.stop(t + d + .03); } setTimeout(() => { eg.disconnect(); }, (late + d + .6) * 1000);
  });
}
const CSS = `§ly{position:absolute;z-index:20;left:0;right:0;top:calc(112px + var(--st));display:grid;justify-items:center;gap:6px;pointer-events:none}
§ly p{display:flex;gap:.06em;font-size:clamp(34px,10.4vw,58px);line-height:1.25;height:1.75em;align-items:center}§ly span{display:block;color:#fff;-webkit-text-stroke:7px #34363a;paint-order:stroke fill;opacity:0}§ly span.in{opacity:1;animation:¤in .38s cubic-bezier(.2,1.7,.4,1)}@keyframes ¤in{from{scale:.3}}
§ly§me span{color:#ffe9a8}§ly§gone{opacity:0;transform:translateY(-16px);transition:.35s}
§ops{position:absolute;z-index:30;left:0;right:0;bottom:0;padding:8px max(18px,calc(50vw - 320px)) calc(12px + var(--sb));background:var(--paper) var(--tex);animation:¤up .3s var(--out)}
§ops p{font-size:18px;color:var(--brick)}§ops button{display:grid;grid-template-columns:74px 1fr;align-items:center;gap:8px;width:100%;min-height:66px;padding:4px 0;text-align:left;font:22px/1.3 var(--hand);color:var(--blue)}§ops button+button{border-top:1px dashed var(--line)}§ops i{font-style:normal;font-size:17px;color:#fff;background:var(--brick);padding:3px 0 4px;text-align:center;border-radius:8px 11px 7px 12px}§ops button:hover{color:var(--brick)}§ops em{font-style:normal;display:block}
@media(min-width:700px){§ops em{display:inline-block;margin-right:.7em}}
§map{position:absolute;top:0;left:50%;height:100%;min-width:100%;aspect-ratio:1.6;translate:-59.8% 0;transform-origin:59.8% 58%}§map>img{display:block;width:100%;height:100%;object-fit:cover}
@media(min-aspect-ratio:8/5){§map{height:auto;width:112%}}
@media(min-aspect-ratio:13/10){§map{height:122%;top:-12%;translate:-54% 0}}
§you{position:absolute;left:50%;bottom:0;width:min(74vw,44vh);transform-origin:50% 100%}§you img{display:block;width:100%}
§ppl{position:absolute;width:3.4%;transform-origin:50% 100%;translate:-50% -100%;transition:transform .4s cubic-bezier(.2,1.6,.4,1)}§ppl img{display:block;width:100%}§ppl img+img{position:absolute;left:-14%;width:128%;top:-16%}
§ppl§off{transform:scale(1,0)}`;

export async function play({ w, host, sound, calm }) {
  const k = kit(host, 'duet', CSS), { root, c } = k;
  return run(k, async () => {
    const P = await k.race(pics({ hill: 'play/hill', cook: 'people/cook', gran: 'people/granny', xz: 'people/xiuzhi', kid: 'people/kid', hat: svg(240, 140, HAT), face: 'play/face' }));
    const d3 = await open3d(k, w, ['hill', 'hill_props'], { fov: 40, bg: '#cfe3e6' }); let mode = 'wide', singing = 0, mine = 0, wave = 0, crowd = 0, bow = 0;
    if (d3) {
      const { st, packs: [hill, props] } = d3, T = st.T; st.scene.add(hill);
      const one = (v) => { const g = props.getObjectByName('singer').clone(true); g.position.copy(v); st.scene.add(g); return g; }, S = hill.getObjectByName('anchor_singer').position, s0 = one(S);
      const me = w.person('player'), hat = props.getObjectByName('hat').clone(true); me.getObjectByName('player_head').add(hat); me.rotation.y = Math.PI; me.position.copy(hill.getObjectByName('anchor_player').position); st.scene.add(me);
      // 其他山上的人：從上面往下找地面
      hill.updateMatrixWorld(true); const ray = new T.Raycaster(), soil = hill.getObjectByName('field_hill_ground'), O = [[-.4, -23.5], [4.6, -24.6], [-1.6, -28.5], [5.4, -31.5], [.4, -33], [3.4, -36], [-6.5, -26], [9.5, -28]];
      const others = O.map(([x, z]) => { ray.set(new T.Vector3(x, 60, z), new T.Vector3(0, -1, 0)); const hit = ray.intersectObject(soil, true)[0], g = one(new T.Vector3(x, hit ? hit.point.y : 0, z)); g.visible = false; return { g, s: 0, v: 0 }; });
      const pos = new T.Vector3(0, 2, 4), tgt = new T.Vector3(0, 2, -10), p2 = new T.Vector3(), t2 = new T.Vector3(); let t = 0, first = true;
      const pose = (g, n, a, wv) => { const q = (s) => g.getObjectByName(n + '_' + s); const L = q('arm_L'), R = q('arm_R'), H = q('head'); if (L) { L.rotation.z = lerp(0, .5 + Math.sin(t * 3) * .12, a); R.rotation.z = lerp(0, wv ? -2.4 + Math.sin(t * 9) * .35 : -.5 - Math.sin(t * 3) * .12, Math.max(a, wv)); } if (H) H.rotation.x = -a * .2 + Math.sin(t * 7) * .05 * a + bow * .3 * (n === 'singer'); g.rotation.z = Math.sin(t * 2.4) * .06 * a; };
      let sa = 0, ma = 0, big = 1;
      st.onFrame((dt) => {
        t += dt; sa = damp(sa, singing, 8, dt); ma = damp(ma, mine, 8, dt); pose(s0, 'singer', sa, wave); big = damp(big, mode === 'hill' ? 1.7 : 1, 4, dt); s0.scale.setScalar(big); pose(me, 'player', ma, 0);
        const tall = st.portrait; if (mode === 'sing') { p2.set(S.x - .5, S.y + 2.3, S.z + (tall ? 5.4 : 4.6)); t2.set(S.x, S.y + (tall ? 1.25 : 1.15), S.z); } else if (mode === 'hill') { p2.set(1.9, 6.6, tall ? -6 : -13); t2.set(1.9, tall ? 2.4 : 3, -28); } else if (mode === 'me') { p2.set(.7, 1.7, tall ? 3 : 2.5); t2.set(0, 1.5, -4); } else { p2.set(.45, 2, tall ? 3.4 : 3); t2.set(1.1, tall ? 1.2 : 2, -20); }
        const kk = calm || first ? 1e3 : 3.4; first = false; for (const a of ['x', 'y', 'z']) { pos[a] = damp(pos[a], p2[a], kk, dt); tgt[a] = damp(tgt[a], t2[a], kk, dt); } st.cam.position.copy(pos); st.cam.lookAt(tgt);
        others.forEach((o, i) => { const on = crowd > i ? 1 : 0; o.v += ((on - o.s) * 160 - o.v * 11) * dt; o.s += o.v * dt; o.g.visible = o.s > .02; o.g.scale.set(1.7, Math.max(.02, o.s * 1.7), 1.7); if (on) pose(o.g, 'singer', singing, i % 2); });
      });
    } else {
      // 圖片版：hill.webp 裡已經有阿嬤和歌手，唱歌時把圖推近歌手；輪到你就把你的大臉升上來
      const map = h('div', { class: c('map') }, P.hill.cloneNode()), you = h('div', { class: c('you') }, P.face.cloneNode()); root.append(map, you);
      const o = [[P.gran, 45, 59], [P.kid, 71, 60], [P.xz, 66, 47], [P.cook, 53, 50], [P.kid, 40, 49], [P.gran, 74, 52], [P.cook, 48, 42], [P.xz, 80, 60]].map(([im, x, y]) => { const e = h('div', { class: c('ppl off'), style: `left:${x}%;top:${y}%` }, im.cloneNode(), P.hat.cloneNode()); map.append(e); return e; });
      let t = 0, z = 1, up = 0; k.frame((dt) => {
        t += dt; const kk = calm ? 1e3 : 4; z = damp(z, mode === 'sing' ? 2.5 : mode === 'hill' ? 1.45 : 1, kk, dt); up = damp(up, mode === 'me' ? 1 : 0, calm ? 1e3 : 9, dt); map.style.transform = `scale(${z * (1 + singing * Math.sin(t * 6) * .012)})`;
        you.style.transform = `translate(-50%,${(1 - up) * 104}%) rotate(${Math.sin(t * 6) * 4 * mine}deg)`; o.forEach((e, i) => e.classList.toggle(c('off'), crowd <= i));
      });
    }

    /** 唱：一個字一個音，字的高低就是音的高低 */
    async function sing(lines, tune, beat, base, vol, cls, many) {
      root.querySelector('.' + c('ly'))?.remove(); const rows = lines.map((l, r) => h('p', {}, [...l].map((ch, i) => h('span', { style: `translate:0 ${-(tune[r][i] - 4.5) * .055}em` }, ch)))), box = h('div', { class: c('ly' + (cls || '')), 'aria-label': lines.join('，'), role: 'img' }, rows); root.append(box);
      let prev;
      for (const [r, l] of lines.entries()) {
        for (let i = 0; i < l.length; i++) {
          const f = hz(tune[r][i], base), d = beat[i] * .275; rows[r].children[i].className = 'in'; voice(sound, f, d * 1.12, l.charCodeAt(i), vol, prev || f * .92); if (many) for (let j = 1; j < 4; j++) voice(sound, f * [1, 2, .5, 1.004][j], d, i + j, vol * .35, f, j * .13); prev = f; await k.wait(d);
        } await k.wait(.16);
      }
      return box;
    }
    const gone = (b) => { b.classList.add(c('gone')); k.go(async () => { await k.wait(.4); b.remove(); }); };
    const choose = async (a) => {
      let hit = null; const ord = a.map((o) => o).sort(() => Math.random() - .5), bs = ord.map((o) => h('button', { type: 'button', onclick: () => { hit ||= o; } }, h('i', {}, NAME[o.k]), h('span', {}, o.t.map((s) => h('em', {}, s))))), e = h('section', { class: c('ops'), 'aria-label': '選兩句接回去' }, h('p', {}, '換你接：'), bs), key = (ev) => { if (/^[1-3]$/.test(ev.key)) hit ||= ord[ev.key - 1]; else if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); const i = bs.indexOf(document.activeElement); bs[(i + (ev.key === 'ArrowDown' ? 1 : 2) + 3) % 3].focus(); } };
      root.append(e); window.addEventListener('keydown', key); bs[0].focus({ preventScroll: true, focusVisible: false }); try { await k.until(() => hit); } finally { window.removeEventListener('keydown', key); } e.remove(); sound.tap(); return hit;
    };

    await k.panel('採茶阿嬤', ['對面山上那個，每天都要找人對歌。他唱兩句，你選兩句接回去。', h('p', { class: 's' }, '歌詞是我們編的，七個字一句。')], '喂——我在這裡', true);
    const n = { hot: 0, sweet: 0, odd: 0 }; let lastA, shot = null, best = -1; const GR = ['（阿嬤在後面笑到斗笠掉了。）', null, '（旁邊那座山有人探頭。）', null];
    for (const [i, s] of SONG.entries()) {
      mode = 'sing'; await k.wait(i ? .5 : .8); k.say('對面的人', ['喂——有人嗎——', '再來。', '這句你接不住。', '最後一句了喔。'][i]); await k.wait(1.1); k.hush(); singing = 1; const b = await sing(s.q, s.m, BEAT.q, 196, .24); singing = 0; await k.wait(.25);
      mode = 'wide'; const a = await choose(s.a); lastA = a; n[a.k]++; gone(b); mode = 'me'; await k.wait(.55); mine = 1; const b2 = await sing(a.t, TUNE[a.k], BEAT[a.k], a.k === 'sweet' ? 294 : 262, .2, ' me'); mine = 0;
      mode = 'sing'; bow = a.k === 'sweet' ? 1 : 0; wave = a === SONG[3].a[1] ? 1 : 0; gone(b2); await k.wait(a.k === 'odd' ? 1.15 : .75); // 停一拍才好笑
      k.say('對面的人', a.r); sound.fx(({ tone }) => { if (a.k === 'hot') { tone(300, 180, .08, .3, 0, 'triangle'); } else if (a.k === 'sweet') { tone(520, 700, .06, .2); tone(700, 880, .05, .3, .2); } else { tone(240, 480, .07, .12, 0, 'triangle'); tone(480, 200, .07, .25, .14, 'triangle'); } });
      const sc = { odd: 2, hot: 1, sweet: 1.5 }[a.k] + i * .2; await k.wait(.45); if (sc > best) { best = sc; shot = photo(d3 ? k.st.snap() : P.hill, d3 ? [] : [{ im: P.face, x: 480, y: 330, w: 430 }], `你唱「${a.t[1]}」`, a.r); }
      await k.wait(1.55); bow = 0; if (GR[i]) { k.say('旁白', GR[i]); await k.wait(1.5); } k.hush();
    }
    // 整座山的回音
    wave = 0; mode = 'hill'; await k.wait(1); k.say('旁白', '（安靜了一下。）'); await k.wait(1.3); k.hush(); singing = 1; k.go(async () => { for (let i = 0; i < 8; i++) { crowd++; sound.fx(({ tone }) => tone(260 + i * 50, 420 + i * 60, .05, .1, 0, 'triangle')); await k.wait(.28); } });
    const last = await sing([lastA.t[1], lastA.t[1]], [TUNE[lastA.k][1], TUNE.sweet[1]], BEAT.sweet, 220, .17, '', true); singing = 0; await k.wait(.5); k.say('旁白', '原來整座山都在聽。'); if (d3) { const p = k.st.snap(); shot = best >= 2.4 ? shot : photo(p, [], '整座山', `「${lastA.t[1]}——」`); } await k.wait(1.4); gone(last);
    const [title, line] = n.hot >= 3 ? ['隔山嗆聲冠軍', '你嘴巴這麼利，拿去剪茶枝剛好。'] : n.sweet >= 3 ? ['茶園告白未遂', '他今天茶都採錯排了，你要負責。'] : n.odd >= 3 ? ['整座山最歪的人', '我採茶五十年，第一次聽到便當會飛。'] : n.hot && n.sweet && n.odd ? ['見招拆招山歌手', '有嗆有甜還有歪的，明天再來一場。'] : ['忽冷忽熱山歌手', '你這樣唱，他今天晚上會睡不著。'];
    k.hush(); await k.panel('採茶阿嬤', ['剛才的歌詞是我們編的。真的這種歌叫「相褒歌」：採茶的人隔著茶園對唱，歌詞當場編，可以開玩笑，也可以告白。'], '唱完了，喝水');
    return { title, line, stats: `嗆 ${n.hot} 次、撒嬌 ${n.sweet} 次、亂接 ${n.odd} 次`, photo: shot };
  });
}
