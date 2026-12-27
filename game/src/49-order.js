/* ================= In order: one minute, messages without a time, and only the hashes to go by =================
   Every message carries the hash that came before it and the hash that came out. Follow them from the start to the end.
   Some messages begin at a true hash and lead nowhere: somebody tried to write another past. The hashes are real ones. */
const OG = { on: 0, t: 0, s: 0, r: 0, id: 0, STARS: [15, 30, 50] };
const MSGS = [
  'gm',
  'The snail has left the shell',
  'Rent is paid',
  'Ann sends Bob 5',
  'Bob sends Ann 4',
  'The light in the tower is on',
  'Two coffees, please',
  'And a beer',
  'The shark was seen at the bridge',
  'Block 7 has a new roof',
  'The mill stands still',
  'The mill turns again',
  'Somebody rang the bell',
  'The kart needs a wheel',
  'Vote: yes',
  'Vote: no',
  'The parcel is at the door',
  'The door is open',
  'It rains on Genesis',
  'The sun is back',
  'Leader, your turn',
  'My turn is over',
  'The cat is on the server',
  'The cat is off the server',
  'Bread is ready',
  'Who took my surfboard?',
  'Found the surfboard',
  'gn',
];
const mixUp = L => {
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
};
const chip = h => el('i', { class: 'chip c' + (parseInt(h[0], 16) & 7) }, h.slice(0, 4));
/* one row to put in order: n true messages, and f false ones */
function orderRow(n, f) {
  for (;;) {
    const M = mixUp([...MSGS]),
      hs = [sha('order' + Math.random())],
      L = [];
    for (let i = 0; i < n; i++) {
      hs.push(sha(hs[i] + '|' + M[i]));
      L.push({ a: hs[i], b: hs[i + 1], x: M[i], ok: true });
    }
    for (let i = 0; i < f; i++) {
      const at1 = Math.floor(Math.random() * n);
      L.push({ a: hs[at1], b: sha(hs[at1] + '|' + M[n + i]), x: M[n + i], ok: false });
    }
    if (new Set([hs[0], ...L.map(q => q.b)].map(h => h.slice(0, 4))).size === L.length + 1) return { hs, L: mixUp(L) };
  }
}
function orderGame() {
  if (RC.on || place1) return;
  const id = ++OG.id,
    tm = el('b', {}, '60'),
    pt = el('span', {}, '0 points'),
    row = el('div', { class: 'orow' }),
    cards = el('div', { class: 'ocards' }),
    say1 = el('p', { class: 'fine', ariaLive: 'polite' }, '');
  Object.assign(OG, { on: 1, t: 60, s: 0, r: 0 });
  let R = null,
    at1 = 0,
    was = performance.now(),
    wait = 0;
  const next = () => {
      const n = Math.min(5, 3 + (OG.r >> 1)),
        f = OG.r < 1 ? 0 : OG.r < 4 ? 1 : 2;
      R = orderRow(n, f);
      at1 = 0;
      put(
        say1,
        OG.r === 0 ? 'Which message comes right after the first hash?' : OG.r === 1 ? 'One of these is false. It leads nowhere.' : '',
      );
      row.replaceChildren(chip(R.hs[0]), el('span', {}, `${n} messages`), chip(R.hs[n]));
      cards.replaceChildren(
        ...R.L.map(q => {
          const b = el('button', { type: 'button' }, chip(q.a), el('span', {}, q.x), chip(q.b));
          b.onclick = () => pick(q, b);
          return b;
        }),
      );
    },
    pick = (q, b) => {
      if (!OG.on || b.disabled || wait > 0) return;
      if (q.ok && q.a === R.hs[at1]) {
        b.disabled = true;
        b.classList.add('ok');
        b.prepend(el('em', {}, String(at1 + 1)));
        at1++;
        OG.s++;
        tone(520 + at1 * 90, 0.1, 'triangle', 0.1);
        row.children[0].replaceWith(chip(R.hs[at1]));
        put(row.children[1], at1 < R.hs.length - 1 ? `${R.hs.length - 1 - at1} to go` : 'In order');
        if (at1 === R.hs.length - 1) {
          OG.s += 2;
          OG.r++;
          wait = 0.45;
          tone(1175, 0.2, 'triangle', 0.1, 0.08);
        }
      } else {
        OG.t -= 3;
        tone(170, 0.2, 'sawtooth', 0.06);
        b.classList.remove('no');
        void b.offsetWidth;
        b.classList.add('no');
        put(say1, q.ok ? 'Not yet. Another message comes first. 3 seconds.' : 'It begins at a true hash, but it leads nowhere. 3 seconds.');
        if (!q.ok) b.disabled = true;
      }
      put(pt, `${OG.s} ${OG.s === 1 ? 'point' : 'points'}`);
    };
  sheet('In order', [el('div', { class: 'ohead' }, tm, pt), row, cards, say1]);
  next();
  const loop = setInterval(() => {
    const now = performance.now(),
      dt = Math.min(0.5, (now - was) / 1000);
    was = now;
    // closed, or something else is open now
    if (OG.id !== id || !cards.isConnected || $('ins').hidden) {
      clearInterval(loop);
      if (OG.id === id) OG.on = 0;
      return;
    }
    const old1 = Math.ceil(OG.t);
    OG.t -= dt;
    if (wait > 0 && (wait -= dt) <= 0) next();
    if (Math.ceil(OG.t) !== old1 && OG.t < 5 && OG.t > 0) tone(620, 0.06, 'square', 0.04);
    put(tm, String(Math.max(0, Math.ceil(OG.t))));
    tm.classList.toggle('low', OG.t < 10);
    if (OG.t > 0) return;
    clearInterval(loop);
    orderEnd();
  }, 80);
}
function orderEnd() {
  OG.on = 0;
  const s = OG.s,
    was = num(G.iq?.[0], 0, 999),
    best = Math.max(was, s),
    stars = OG.STARS.filter(q => s >= q).length,
    next = OG.STARS.find(q => s < q);
  G.iq = [best, num(G.iq?.[1], 0, 1e6) + 1];
  let pay = 0;
  if (s > 2) {
    xp(4 + s);
    if (once('order', 5)) pay = grant(Math.min(14, 2 + s * 0.35), 'for putting messages in order');
    entry(`in order ${s}`);
  }
  sfx.build();
  save();
  sheet(`${s} ${s === 1 ? 'point' : 'points'}`, [
    el(
      'div',
      { class: 'stars', role: 'img', ariaLabel: `${stars} of 3 stars` },
      ...OG.STARS.map((q, i) => el('i', { class: i < stars ? 'on' : '' }, '★')),
    ),
    para(
      `${s > was ? 'Your best minute so far.' : `Your best is ${best}.`}${next ? ` The next star needs ${next}.` : ''}${pay ? ` ${pay} SOLC for you.` : ''}`,
    ),
    para('You put everything in order, and you never asked what time it was. That is Proof of History.'),
    el('div', { class: 'btns' }, btn('Again', orderGame, false, 'go'), ...(window.__server ? [btn('The Long Clock', clockSheet)] : [])),
  ]);
}
