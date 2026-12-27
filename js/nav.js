// 可走範圍與找路。啟動時直接從 3D 網格量出障礙，模型改了不必另外維護一份地圖。
// 座標一律是 glTF 的 x,z（公尺）；每格一個 32 位元整數，第 n 個位元代表高度 n*0.25 公尺那一層有東西。
export const CELL = 0.25;
const X0 = -18, X1 = 16, Z0 = -31, Z1 = 28, NX = (X1 - X0) / CELL, NZ = (Z1 - Z0) / CELL, N = NX * NZ;
const BODY = 0b1111110;                       // 0.25–1.75 公尺：會撞到人的高度
// 允許範圍（blender 的 x0,x1,y0,y1）
const ZONES = [[-1.6, 6.4, -27, 30], [-17, 5, -9, 7.2], [-14.5, -2, 6.5, 11], [6.4, 11.6, -1.6, 6.3], [6.4, 10.2, -9.5, -4.5]];
const S2 = Math.SQRT2;

export class Nav {
  constructor() {
    this.solid = new Uint32Array(N); this.bulk = new Uint32Array(N); this.floor = new Float32Array(N); this.walk = new Uint8Array(N); this.near = new Uint8Array(N); this.roomy = new Uint8Array(N);
    this.discs = [];
  }
  i(x, z) { const a = Math.floor((x - X0) / CELL), b = Math.floor((z - Z0) / CELL); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a; }
  x(k) { return X0 + (k % NX + .5) * CELL; }
  z(k) { return Z0 + ((k / NX | 0) + .5) * CELL; }

  /** 把一個網格的三角面記進格子。mesh 的 matrixWorld 要先更新好 */
  addMesh(mesh) {
    const g = mesh.geometry, p = g.attributes.position, ix = g.index, e = mesh.matrixWorld.elements, n = p.count, V = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      V[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    const m = ix ? ix.count : n;
    for (let t = 0; t < m; t += 3) {
      const a = (ix ? ix.getX(t) : t) * 3, b = (ix ? ix.getX(t + 1) : t + 1) * 3, c = (ix ? ix.getX(t + 2) : t + 2) * 3;
      const ax = V[a], ay = V[a + 1], az = V[a + 2], ux = V[b] - ax, uy = V[b + 1] - ay, uz = V[b + 2] - az, vx = V[c] - ax, vy = V[c + 1] - ay, vz = V[c + 2] - az;
      const lo = ay + Math.min(0, uy, vy), hi = ay + Math.max(0, uy, vy);
      if (hi < .012 || lo > 7.9) continue;
      if (ax + Math.max(0, ux, vx) < X0 || ax + Math.min(0, ux, vx) > X1 || az + Math.max(0, uz, vz) < Z0 || az + Math.min(0, uz, vz) > Z1) continue;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, flat = Math.abs(ny) > .7 * Math.hypot(nx, ny, nz);
      const s = Math.min(400, Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / .17)));
      for (let q = 0; q <= s; q++) for (let r = 0; r <= s - q; r++) {
        const f = q / s, h = r / s, y = ay + uy * f + vy * h; if (y < 0 || y >= 8) continue;
        const k = this.i(ax + ux * f + vx * h, az + uz * f + vz * h); if (k < 0) continue;
        const L = y / CELL | 0; this.solid[k] |= 1 << L;
        if (!L && flat && y > this.floor[k]) this.floor[k] = y;
      }
    }
  }
  /** 人物等圓形障礙 */
  addDisc(x, z, r) { this.discs.push([x, z, r]); }

  /** 收尾：算出可走格子，只留下從起點走得到的 */
  build(sx, sz) {
    const raw = new Uint8Array(N), R = 1;
    for (let k = 0; k < N; k++) {
      const x = this.x(k), y = -this.z(k);
      if (this.solid[k] & BODY || !ZONES.some(q => x > q[0] && x < q[1] && y > q[2] && y < q[3])) continue;
      if (this.discs.some(d => Math.hypot(d[0] - x, d[1] + y) < d[2])) continue;
      raw[k] = 1;
    }
    // roomy：四周留得下肩膀，平常走這裡；只有窄門、桌椅間才用 raw
    const seen = new Uint8Array(N); this.walk = raw; const s = this.snap(sx, sz, true), st = [s]; seen[s] = 1;
    while (st.length) { const k = st.pop(); for (const d of [1, -1, NX, -NX]) if (raw[k + d] && !seen[k + d]) { seen[k + d] = 1; st.push(k + d); } }
    this.walk = seen; let c = 0; const all = (k, w) => w[k - 1] && w[k + 1] && w[k - NX] && w[k + NX] && w[k - NX - 1] && w[k - NX + 1] && w[k + NX - 1] && w[k + NX + 1];
    for (let k = NX + 1; k < N - NX - 1; k++) { c += seen[k]; this.roomy[k] = seen[k] && seen[k - 1] && seen[k + 1] && seen[k - NX] && seen[k + NX] ? 1 : 0; }
    for (let k = NX + 1; k < N - NX - 1; k++) this.near[k] = !this.roomy[k] ? 2 : all(k, this.roomy) ? 0 : 1;
    return this.cells = c;
  }
  /** 鏡頭用的障礙：去掉細桿、電線、機車、盆栽這類小東西（牆和屋簷會連成一大片，留著），免得鏡頭一直被彈開 */
  thicken() {
    const mk = new Uint8Array(N); this.bulk.set(this.solid);
    for (let L = 0; L < 32; L++) {
      mk.fill(0); const bit = 1 << L;
      for (let k = NX; k < N - NX; k++) {
        if (mk[k] || !(this.solid[k] & bit)) continue; const q = [k]; mk[k] = 1;
        for (let h = 0; h < q.length; h++) for (const d of [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) { const m = q[h] + d; if (m >= 0 && m < N && !mk[m] && this.solid[m] & bit) { mk[m] = 1; q.push(m); } }
        if (q.length <= 30) for (const m of q) this.bulk[m] &= ~bit;
      }
    }
  }
  can(x, z) { const k = this.i(x, z); return k >= 0 && this.walk[k] === 1; }
  y(x, z) { const k = this.i(x, z); return k < 0 ? 0 : this.floor[k]; }
  /** 最近的可走格；附近有寬敞的格子就優先用 */
  snap(x, z, any = false) {
    const W = any ? this.walk : this.roomy; if (!any) { const k = this._snap(x, z, W); if (k >= 0 && Math.hypot(this.x(k) - x, this.z(k) - z) < .8) return k; }
    return this._snap(x, z, this.walk);
  }
  _snap(x, z, W) {
    const a = Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / CELL))), b = Math.min(NZ - 1, Math.max(0, Math.floor((z - Z0) / CELL)));
    let best = -1, bd = 1e9;
    for (let r = 0; r < Math.max(NX, NZ) && r * CELL <= bd + CELL; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r || !r ? 1 : 2 * r) {
      const p = a + i, q = b + j; if (p < 0 || q < 0 || p >= NX || q >= NZ) continue; const k = q * NX + p; if (!W[k]) continue;
      const d = Math.hypot(this.x(k) - x, this.z(k) - z); if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  /** 兩點之間走直線會不會撞到 */
  clear(ax, az, bx, bz, extra) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .06); for (let i = 0; i <= n; i++) { const k = this.i(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (k < 0 || !(this.roomy[k] || extra?.has(k))) return false; } return true;
  }
  /** A* 找路再拉直，回傳 [[x,z],...]（不含起點） */
  path(ax, az, bx, bz) {
    const s = this.snap(ax, az, true), t = this.snap(bx, bz); if (s < 0 || t < 0) return [];
    const end = this.i(bx, bz) === t ? [bx, bz] : [this.x(t), this.z(t)];
    if (this.clear(ax, az, ...end)) return [end];
    const G = new Float32Array(N).fill(1e9), P = new Int32Array(N).fill(-1), done = new Uint8Array(N), H = [], F = [];
    const tx = t % NX, tz = t / NX | 0, h = k => { const a = Math.abs(k % NX - tx), b = Math.abs((k / NX | 0) - tz); return Math.max(a, b) + (S2 - 1) * Math.min(a, b); };
    const push = (k, f) => { let i = H.length; H.push(k); F.push(f); while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = k; F[i] = f; };
    const pop = () => { const r = H[0], k = H.pop(), f = F.pop(), n = H.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = k; F[i] = f; } return r; };
    G[s] = 0; push(s, h(s));
    while (H.length) {
      const k = pop(); if (k === t) break; if (done[k]) continue; done[k] = 1;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue; const m = k + j * NX + i; if (!this.walk[m] || done[m] || i && j && !(this.walk[k + i] && this.walk[k + j * NX])) continue;
        const g = G[k] + (i && j ? S2 : 1) * [1, 1.6, 3.2][this.near[m]]; if (g < G[m]) { G[m] = g; P[m] = k; push(m, g + h(m)); }
      }
    }
    if (P[t] < 0) return [];
    const L = [end], E = new Set([s, t]); for (let k = P[t]; k !== s && k >= 0; k = P[k]) E.add(k), L.push([this.x(k), this.z(k)]); L.reverse();
    const out = []; let cx = ax, cz = az, i = 0;
    while (i < L.length) { let j = L.length - 1; while (j > i && !this.clear(cx, cz, ...L[j], E)) j--; out.push(L[j]); [cx, cz] = L[j]; i = j + 1; }
    return out;
  }
  /** 空間中一點是不是在實物裡 */
  hit(x, y, z) { if (y < 0) return true; if (y >= 8) return false; const k = this.i(x, z); return k >= 0 && (this.bulk[k] >>> (y / CELL | 0) & 1) === 1; }
  /** 含小東西的版本 */
  touch(x, y, z) { if (y < 0 || y >= 8) return false; const k = this.i(x, z); return k >= 0 && (this.solid[k] >>> (y / CELL | 0) & 1) === 1; }
  /** 從 a 往 b 走，回傳第一次碰到東西前的距離；沒碰到就是全長。skip：開頭略過幾公尺 */
  ray(ax, ay, az, bx, by, bz, skip = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, D = Math.hypot(dx, dy, dz) || 1e-6;
    for (let s = skip; s <= D; s += .08) if (this.hit(ax + dx * s / D, ay + dy * s / D, az + dz * s / D)) return s; return D;
  }
  /** 除錯用文字地圖（北在上）；marks: [[x,z,'字']] */
  ascii(x0 = -18, x1 = 14, y0 = -28, y1 = 30, marks = []) {
    const r = []; for (let y = y1; y > y0; y -= CELL) { let s = y.toFixed(1).padStart(6) + ' '; for (let x = x0; x < x1; x += CELL) { const k = this.i(x + .1, -y + .1), m = marks.find(q => this.i(q[0], q[1]) === k); s += m ? m[2] : k < 0 ? ' ' : this.walk[k] ? '.' : this.solid[k] & BODY ? '#' : '-'; } r.push(s); } return r.join('\n');
  }
}
