// 摸貓：看尾巴和耳朵，該停就停。摸過頭會被巴
import { h } from '../ui.js';
import { kit, hand, actor, ready, clamp, QUIT } from './dog.js';

const HI = '貓（心裡想）';
const LIKE = { cheek: ['臉頰。准。', '再過來一點。對。'], chin: ['下巴，可以。', '下巴繼續，不要講話。'], head: ['頭頂。好，你有禮貌。', '嗯。'], back: ['背可以，不要超過三下。', '第幾下了？你有在數嗎。'] };
const HATE = { belly: '那是肚子。你不要命了。', paw: '不要牽我的手。我們不是那種關係。', tail: '那條是我的，不是你的。' };
const WARN = ['尾巴開始甩了。你看不出來嗎。', '耳朵往後了。這是最後通知。', '我現在很冷靜。你不要逼我。'];
const SLAP = ['到此為止。', '我剛剛說過了。', '你是不是喜歡被打。', '好，這樣我手很痠。'];
const NICE = ['有停。這個人可以。', '懂得停手，加一分。', '好，准你再摸一次。'];
const END = {
  trap: ['明知是陷阱還是摸了的人', '肚子是給你看的，不是給你摸的。'],
  board: ['人形貓抓板', '你臉皮很厚，很好抓。明天再來。'],
  zen: ['懂得收手的人（罕見）', '這附近，你是第一個。'],
  thanks: ['被巴完還說謝謝的人', '打你是因為熟。不熟我直接走。'],
  fail: ['來面試，沒有錄取', '回去等通知。不會有通知。'],
};
const PAW = '<svg viewBox="0 0 100 100" fill="#a5432c" opacity=".88"><ellipse cx="50" cy="66" rx="25" ry="20"/><ellipse cx="20" cy="42" rx="10" ry="13" transform="rotate(-24 20 42)"/><ellipse cx="40" cy="24" rx="10" ry="14"/><ellipse cx="62" cy="24" rx="10" ry="14"/><ellipse cx="81" cy="42" rx="10" ry="13" transform="rotate(24 81 42)"/></svg>';

export async function play({ w, host, sound, calm }) {
  const k = kit(host, calm); let c = null;
  try {
    c = await actor(w, k, 'cat'); const a = c.a; let t = 0, love = 0, temper = 0, held = 0, strokes = 0, slaps = 0, bumps = 0, trap = 0, fell = false, busy = false, warned = -1, photo = null, eye = null, tw = 0, combo = 0, sayT = 0, heartT = 0, purr = 0, phase = 1, over = false, lean = 0; const seen = {};
    const mood = .85 + Math.random() * .4, view = (o) => c.look({ w: .72, h: .62, y: .22, a: .12, e: .42, d: calm ? .1 : .9, below: 150, ...o }); view(); ready(host);
    k.say('你', '蹲下來。貓看你一眼，沒有走。這已經算同意了。'); k.tip('用手指摸，尾巴甩起來就放開');
    const eyes = (n) => { if (n !== eye) c.eyes(eye = n); };
    const RATE = { cheek: [.1, .13], chin: [.1, .14], head: [.08, .17], back: [.05, .3], paw: [0, .8], tail: [0, 1], belly: [0, 1.2] };
    const purrSnd = () => sound.fx(({ burst }) => { for (let i = 0; i < 6; i++) burst('lowpass', 150, 3, .22, .02, .05, i * .07); });
    async function slap(n = 1) {
      busy = true; hd.off = true; for (let i = 0; i < n; i++) {
        eyes('mad'); a.ear = 1; const up = k.loop((dt) => { a.pawR += (2.3 - a.pawR) * (1 - Math.exp(-14 * dt)); a.tilt = .15; }); await k.wait(.24); up();
        slaps++; sound.fx(({ tone, burst }) => { burst('highpass', 1200, .6, .3, .002, .07); tone(230, 70, .22, .1); }); c.shake = calm ? 0 : .045;
        const mark = h('div', { style: `position:absolute;left:${50 + (i - (n - 1) / 2) * 26 + (Math.random() - .5) * 14}%;top:${30 + Math.random() * 10}%;width:min(44vw,210px);translate:-50% -50%;rotate:${(Math.random() - .5) * 50}deg;transition:opacity .9s .5s;pointer-events:none`, html: PAW }); k.el.append(mark); requestAnimationFrame(() => requestAnimationFrame(() => { mark.style.opacity = 0; })); setTimeout(() => mark.remove(), 1700);
        k.pop('啪', k.el.clientWidth / 2, k.el.clientHeight * .5, { size: 84, color: 'var(--ink)' }); photo = c.snap() || photo; const dn = k.loop((dt) => { a.pawR *= Math.exp(-9 * dt); }); await k.wait(n > 1 ? .32 : .5); dn();
      }
      a.pawR = 0; a.tilt = 0; temper = .12; held = 0; combo = 0; eyes('wow'); await k.wait(.5); busy = false; hd.off = false; hd.down = false; hd.part = null;
    }
    const hd = hand(k, c, (part, px, x, y) => {
      if (busy || phase !== 1) return; strokes += px / 120;
      if (trap === 1) { if (part === 'belly' || part === 'paw') { fell = true; trap = 3; } return; }
      const [g, r] = RATE[part]; love = clamp(love + g * px / 600); temper += r * mood * px / 600 * (1 + held / 4); combo += px;
      if (g && (heartT -= px) < 0) { heartT = 190; if (temper < .5) k.pop('♥', x, y - 30); sound.leaf?.(); }
      if (sayT <= 0) { const n = seen[part] = (seen[part] || 0) + 1; if (HATE[part]) { k.say(HI, HATE[part]); sayT = 2.4; } else if (n <= 2) { k.say(HI, LIKE[part][n - 1]); sayT = 2.4; } }
    });
    if (c.onFrame) c.onFrame(() => c.live());
    k.loop((dt) => {
      t += dt; sayT -= dt; if (hd.down && hd.part) held += dt; else held = 0; if (!busy && !(hd.down && hd.part)) temper = Math.max(0, temper - dt * .3);
      if (!busy) { a.ear += (clamp((temper - .3) * 1.5) - a.ear) * (1 - Math.exp(-8 * dt)); eyes(temper > .74 ? 'mad' : temper > .48 ? 'wow' : null); }
      tw += dt * (1.5 + temper * 15); a.wag = Math.sin(tw) * (.1 + temper * .75); lean += ((hd.down && hd.part && temper < .45 ? 1 : 0) - lean) * (1 - Math.exp(-5 * dt));
      a.look += ((hd.down && hd.part ? clamp((hd.x - c.at('chin')[0]) / 260, -.45, .45) : Math.sin(t * .5) * .15) - a.look) * (1 - Math.exp(-4 * dt)); if (!busy) a.tilt = lean * .22 * Math.sin(t * 2.2); a.nod = -lean * .14; c.sq(1 + (calm ? 0 : Math.sin(t * (lean > .5 ? 9 : 2)) * .012));
      if (lean > .6 && (purr -= dt) < 0) { purr = .5; purrSnd(); }
    });
    // 主迴圈：摸、警告、收手、挨打、肚子陷阱
    while (!over) {
      let ev = null;
      await k.until(() => {
        if (trap === 3) ev = 'fell'; else if (temper >= 1) ev = 'slap'; else if (love >= 1) ev = 'love'; else if (t > 75) ev = 'time'; else if (!trap && love > .45 && temper < .3 && !hd.down) ev = 'trap';
        else if (!hd.down && combo > 500 && temper > .3) ev = 'nice'; else if (temper > .5 && held && warned < Math.floor((temper - .5) / .2)) ev = 'warn'; return ev;
      });
      if (ev === 'warn') { warned = Math.floor((temper - .5) / .2); k.say(HI, WARN[clamp(warned, 0, 2)]); sayT = 1.8; k.pop('！', ...c.at('head'), { color: 'var(--ink)' }); sound.fx(({ tone }) => tone(300, 210, .05, .3, 0, 'sawtooth')); if (warned === 0) k.tip('快放開！'); }
      else if (ev === 'nice') { combo = 0; warned = -1; bumps++; love = clamp(love + .12); k.tip(''); k.say(HI, NICE[(bumps - 1) % 3]); sayT = 2; const b = k.loop((dt) => { a.look *= .9; c.hop = Math.max(0, c.hop - dt * .2); }); c.hop = .04; k.pop('撞一下', ...c.at('head'), { size: 24 }); await k.wait(.6); b(); c.hop = 0; }
      else if (ev === 'slap') { warned = -1; k.say(HI, SLAP[Math.min(slaps, 3)]); await slap(); k.tip(''); if (slaps >= 4) over = 'board'; }
      else if (ev === 'trap') {
        trap = 1; combo = 0; busy = true; c.pose('belly'); view({ y: .14, e: .6 }); k.say('你', '牠倒下來，露出肚子。看起來非常軟。'); k.tip('要摸嗎？'); await k.wait(.7); busy = false; const t0 = t; await k.until(() => trap === 3 || t - t0 > 5);
        if (trap === 1) { trap = 2; k.say(HI, '你居然沒摸。……我本來想打你的。'); k.tip(''); love = clamp(love + .18); bumps++; await k.wait(1.4); c.pose('sit'); view(); await k.wait(.6); }
      } else if (ev === 'fell') { k.tip(''); k.say(HI, '那不是邀請，是考試。'); await slap(3); trap = 2; c.pose('sit'); view(); await k.wait(.6); }
      else over = ev;
    }
    phase = 2; hd.off = true; k.tip(''); eyes(null); temper = 0;
    if (over === 'love') { c.pose('tall'); k.say('你', '你把手收回來。牠伸出一隻手，按住你。'); view({ w: .6, h: .5 }); const l = k.loop((dt) => { a.pawR += (1.8 + Math.sin(t * 7.8) * .4 - a.pawR) * (1 - Math.exp(-6 * dt)); }); for (let i = 0; i < 3; i++) { await k.wait(.8); bumps++; k.pop('拍', ...c.at('paw'), { size: 26 }); sound.tap(); if (i === 1) photo ||= c.snap(); } k.say(HI, '不要動。換我摸你。'); await k.wait(2.2); l(); }
    else if (over === 'board') { eyes('mad'); k.say('你', '牠轉過去，舔了一下剛剛打你的那隻手。'); await k.wait(2.4); }
    else { c.pose('low'); k.say('你', '牠閉上眼睛，假裝你不在。'); photo ||= c.snap(); await k.wait(2.4); }
    const e = over === 'board' ? 'board' : fell ? 'trap' : over === 'time' && love < .6 ? 'fail' : slaps ? 'thanks' : 'zen', you = Math.max(1, Math.round(strokes)), cat = slaps + bumps;
    return { title: END[e][0], line: `貓：「${END[e][1]}」`, stats: [`你摸牠 ${you} 下`, `牠摸你 ${cat} 下${slaps ? `，其中 ${slaps} 下很大力` : ''}`, fell ? '肚子測驗：沒過' : trap === 2 ? '肚子測驗：通過' : '肚子測驗：沒考到'].join('、'), photo };
  } catch (e) { if (e === QUIT) return null; throw e; } finally { c?.close(); k.end(); }
}
