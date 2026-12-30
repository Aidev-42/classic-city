/* ================= A sealed city deserves a moment: light over the player, a stamp, and a card with the proof =================
   It stands next to the world and not over it, you can keep walking, and it goes away by itself. */
const SP = { t: 0, wait: null };
/* the picture on the stamp is drawn from the fingerprint, so every seal looks different and the same seal always looks the same */
function stampArt(print) {
  const h = sha(print),
    v = i => parseInt(h[i], 16),
    P2 = (r, a) => `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`,
    rim = Array.from({ length: 64 }, (_, i) => P2(i % 2 ? 46.6 : 49, (i / 64) * Math.PI * 2)).join(' '),
    cells = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++) {
      const q = v(y * 3 + x);
      if (q < 6) continue;
      for (const X of x === 2 ? [2] : [x, 4 - x])
        cells.push(
          `<rect x="${(28.4 + X * 8.8).toFixed(1)}" y="${(28.4 + y * 8.8).toFixed(1)}" width="8" height="8" rx="1.6" opacity="${q > 11 ? 1 : 0.62}" style="animation-delay:${(0.42 + (x + y) * 0.05).toFixed(2)}s"/>`,
        );
    }
  const d = el('div', { class: 'stp', 'aria-hidden': 'true' });
  // only numbers and our own letters go in here
  d.innerHTML = `<svg viewBox="0 0 100 100"><polygon points="${rim}" fill="#4ae220"/><circle cx="50" cy="50" r="42" fill="#0c2a17"/><circle cx="50" cy="50" r="38.6" fill="none" stroke="#4ae220" stroke-width="1.2" stroke-dasharray="1.6 2.2"/><g fill="#8dff6a">${cells.join('')}</g></svg><i></i>`;
  return d;
}
function sealParty(slot, print, sig, len) {
  shutAll();
  const copy = btn('Copy the fingerprint', () =>
      navigator.clipboard
        .writeText(print)
        .then(() => put(copy, 'Copied'))
        .catch(() => put(copy, 'Copying is not allowed here')),
    ),
    c = $('sealC');
  c.replaceChildren(
    stampArt(print),
    el(
      'div',
      { class: 'spB' },
      el('h2', {}, 'City sealed'),
      el('p', {}, `${n1(len)} steps of your history are now on ${cName()}. Nobody can change them.`),
      kv([
        ['Slot', n1(slot)],
        ['Fingerprint', short(print)],
      ]),
      el(
        'div',
        { class: 'two' },
        btn('Share it', () => (sealBye(), sealCard(slot, print)), false, 'go'),
        btn('Keep playing', sealBye),
      ),
      el('div', { class: 'two' }, copy),
      CH.own || !sig ? '' : txLink(sig),
    ),
  );
  c.hidden = false;
  SP.t = 18;
  // the stamp comes down after a third of a second, and light and sound wait for it
  if (!G.ride && !IN) gesture('cheer');
  tone(70, 0.4, 'sine', 0.34, 0.3, 34);
  tone(240, 0.07, 'square', 0.05, 0.3, 90);
  [392, 523, 659, 784].forEach((f, i) => tone(f, 0.55, 'triangle', 0.09, 0.42 + i * 0.09));
  tone(1568, 0.9, 'sine', 0.035, 0.78);
  setTimeout(() => {
    if (IN) return;
    const y = Math.max(0, ground(P.p.x, P.p.z));
    wakeUp(P.p.x, y, P.p.z, 15);
    burst(V(P.p.x, y + 1.4, P.p.z), 46, [GR, '#d9ffce', YE], 9, BIT.spark, 0.34);
    burst(V(P.p.x, y + 2, P.p.z), 34, [GR, CY, YE, '#ffffff'], 8);
  }, 320);
}
const sealBye = () => {
  SP.t = 0;
  $('sealC').hidden = true;
  document.activeElement?.blur();
};
/* the clock of the card stops while the mouse is on it. A seal that came late gets its moment too */
setInterval(() => {
  if (SP.t > 0 && !$('sealC').matches(':hover, :focus-within') && !document.hidden && --SP.t <= 0) sealBye();
  const w = SP.wait;
  if (!w || !play || RC.on || PHOTO.on) return;
  const s = mySeal();
  if (s?.sig === w.sig && s.slot) {
    SP.wait = null;
    sealDone(s.slot, w);
  }
}, 1000);
function sealDone(slot, w) {
  xp(50);
  oneMore('seal');
  entry(`sealed on chain in slot ${slot}`);
  sealParty(slot, w.print, w.sig, w.len);
}
