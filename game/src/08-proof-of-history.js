/* ================= Proof of History =================
   A real chain of SHA-256 hashes, each made from the one before. Everything you do is mixed in,
   so the chain shows in which order it happened and how much work lies between two actions. */
const PW = new Int32Array(64),
  PB = new Int32Array(16);
function comp(h, m) {
  for (let i = 0; i < 16; i++) PW[i] = m[i];
  for (let i = 16; i < 64; i++) {
    const a = PW[i - 15],
      b = PW[i - 2];
    PW[i] = (PW[i - 16] + PW[i - 7] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + (rr(b, 17) ^ rr(b, 19) ^ (b >>> 10))) | 0;
  }
  let a = h[0],
    b = h[1],
    c = h[2],
    d = h[3],
    e = h[4],
    f = h[5],
    g = h[6],
    j = h[7];
  for (let i = 0; i < 64; i++) {
    const u = (j + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + PW[i]) | 0,
      v = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    j = g;
    g = f;
    f = e;
    e = (d + u) | 0;
    d = c;
    c = b;
    b = a;
    a = (u + v) | 0;
  }
  h[0] += a;
  h[1] += b;
  h[2] += c;
  h[3] += d;
  h[4] += e;
  h[5] += f;
  h[6] += g;
  h[7] += j;
}
const h2w = s => Int32Array.from(s.match(/.{8}/g), v => parseInt(v, 16) | 0),
  w2h = w => Array.from(w, v => (v >>> 0).toString(16).padStart(8, '0')).join('');
function spinHash(h, n) {
  for (let i = 0; i < n; i++) {
    PB.set(h);
    PB[8] = 0x80000000 | 0;
    PB.fill(0, 9, 15);
    PB[15] = 256;
    h.set(H0);
    comp(h, PB);
  }
  return h;
}
const mixIn = (h, w) => h2w(sha(w2h(h) + '|' + w)),
  PER = 400,
  SLOT = 0.4,
  CHECK = 60000;
let ph = null,
  pohA = 0;
function entry(w) {
  G.ledger.push({ d: G.poh.s, w, h: w2h((ph = mixIn(ph, w))) });
  G.poh.s = 0;
  G.poh.n++;
  G.len++;
  if (G.ledger.length > LIM()) G.ledger.splice(0, 60);
  if (w !== 'clock' && !/^block /.test(w)) NW.acts.push(w);
}
function poh(dt) {
  pohA = Math.min(pohA + dt, 2);
  while (pohA >= SLOT) {
    pohA -= SLOT;
    spinHash(ph, PER);
    G.poh.n += PER;
    G.poh.s += PER;
    G.poh.t++;
    if (G.poh.s >= CHECK) entry(checkpoint());
  }
}
function replay(L, from) {
  let h = h2w(from),
    n = 0;
  for (const e of L) {
    if (!(e.d >= 0 && e.d <= CHECK + PER)) return { ok: false, n };
    spinHash(h, e.d);
    n += e.d;
    h = mixIn(h, e.w);
    if (w2h(h) !== e.h) return { ok: false, n };
  }
  return { ok: true, n };
}
const lastOf = n => {
  const L = G.ledger.slice(-n - 1);
  return L.length > n ? [L.slice(1), L[0].h] : [L, G.len === L.length ? GEN : null];
};
