/* ================= In step with Solana Classic =================
   The slot of the real chain is the clock of this world. The online server sends finalized slots and block hashes.
   Without it the page starts from the last real reading and estimates. */
const CH = { s: 1168611, t: 1798234722574, r: 356, h: '', live: 0, hist: [], real: 1168611, at: 1798234722574 },
  DAYS = 1600;
const slotF = () => Math.max(0, CH.s + (Date.now() - CH.t) / CH.r),
  wSlot = () => Math.floor(slotF()),
  wDay = () => Math.floor(slotF() / DAYS),
  phase = () => (slotF() % DAYS) / DAYS,
  liveNow = () => CH.live && Date.now() - CH.live < 45000;
function chainRead(m, live) {
  const s = +m.s,
    t = +m.t;
  if (live && !liveNow()) CH.real = CH.at = 0; // the server knows better than an old reading
  if (!Number.isSafeInteger(s) || s < 1 || !Number.isFinite(t) || s < CH.real || t > Date.now() + 5000) return;
  if (t - CH.at > 8000 && s > CH.real) {
    const r = (t - CH.at) / (s - CH.real);
    if (r > 150 && r < 2000) CH.r = live && CH.live ? CH.r * 0.8 + r * 0.2 : r;
  }
  CH.real = CH.s = s;
  CH.at = CH.t = t;
  if (live) {
    CH.live = Date.now();
    CH.own = !!m.own;
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m.h || '')) {
      CH.h = m.h;
      CH.hist.push({ s, h: m.h });
      if (CH.hist.length > 20) CH.hist.shift();
    }
  }
}
addEventListener('classic-chain', e => chainRead(e.detail, true));
const checkpoint = () => (liveNow() && CH.h ? `block ${CH.real} ${CH.h}` : 'clock');
const nightNow = () => {
    if (PHOTO.n !== null) return PHOTO.n;
    if (FOUR.t > 0) return 1; // somebody had two coffees and a beer
    const p = (phase() + (window.__ph || 0)) % 1;
    return ss(0.6, 0.68, p) * (1 - ss(0.93, 1, p));
  },
  isNight = () => nightNow() > 0.55;
