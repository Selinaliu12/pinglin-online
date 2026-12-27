// 全部用 WebAudio 合成：溪水、鳥、倒水、紙、蓋章。音量都很小。
let ac, out, on = true, birdT, noiseBuf;
const now = () => ac.currentTime;
function noise() {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
}
function burst(type, f, q, vol, a, d, t = 0, f2) {
  if (!ac || !on) return;
  const s = noise(), b = ac.createBiquadFilter(), g = ac.createGain(), t0 = now() + t;
  b.type = type; b.frequency.setValueAtTime(f, t0); if (f2) b.frequency.linearRampToValueAtTime(f2, t0 + a + d); b.Q.value = q;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d);
  s.connect(b).connect(g).connect(out); s.start(t0, Math.random() * 2); s.stop(t0 + a + d + .05);
}
function tone(f, f2, vol, dur, t = 0, type = 'sine') {
  if (!ac || !on) return;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = now() + t; o.type = type;
  o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur + .03);
}
function bird() {
  if (!document.hidden) { const f = 2600 + Math.random() * 1300, n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) tone(f, f * (1.12 + Math.random() * .2), .012, .1, i * .17); }
  birdT = setTimeout(bird, 5000 + Math.random() * 9000);
}
export const sound = {
  // 要在使用者點擊時呼叫
  init(enabled) {
    on = enabled;
    if (ac) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(ac.destination);
    for (const [f, q, v, r] of [[520, .7, .022, .13], [1500, 1.2, .009, .31]]) { // 溪水
      const s = noise(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; l.frequency.value = r; lg.gain.value = f * .25; l.connect(lg).connect(b.frequency); l.start();
      s.connect(b).connect(g).connect(out); s.start();
    }
    birdT = setTimeout(bird, 2500);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
  },
  set(v) { on = v; if (!ac) return this.init(v); ac.resume(); out.gain.setTargetAtTime(v ? 1 : 0, now(), .15); },
  fx(fn) { if (ac && on) fn({ tone, burst, ac, out }); },
  tap() { tone(420, 260, .03, .07, 0, 'triangle'); },
  leaf() { for (let i = 0; i < 7; i++) burst('highpass', 3500, .5, .03, .005, .06, i * .07 + Math.random() * .03); },
  pour(sec = 1.8) { burst('bandpass', 700, 2.2, .09, .2, sec, 0, 1500); burst('bandpass', 2300, 1.5, .025, .2, sec); },
  paper() { for (let i = 0; i < 5; i++) burst('bandpass', 2200 + Math.random() * 1800, .8, .06, .02, .1, i * .11 + Math.random() * .05); },
  string() { burst('bandpass', 1800, 3, .04, .1, .5, 0, 3000); },
  stamp() { tone(150, 55, .28, .16); burst('lowpass', 900, .7, .12, .004, .09); },
};
