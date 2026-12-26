/* ================= A fair day: a program that never sleeps gets no more than somebody who plays =================
   The server counts with the same numbers and has the last word (DAY in server/ledger.js). Here they are a little
   smaller, so that nobody runs into the server. */
const DAYMAX = {
    hand: { wood: 4900, stone: 4900, crystal: 980, chips: 980 },
    full: 350, // minutes in which the city earns in full, afterwards a quarter
    idle: 9.5, // minutes without a step until the city takes it slow
    sell: 1450,
    coin: 190,
  },
  FA = { x: 0, z: 0, mv: Date.now(), slow: false, told: {} };
function fair() {
  const d = Math.floor(Date.now() / 86400000);
  if (G.fd?.d !== d) {
    G.fd = { d, hand: {}, play: 0, sell: 0, coin: 0 };
    FA.told = {};
  }
  return G.fd;
}
const onceToday = (k, a, b) => {
  fair();
  if (FA.told[k]) return;
  FA.told[k] = 1;
  say(a, b, 5);
};
/* how much of what you gather is still yours today */
function handful(k, n) {
  const f = fair(),
    left = DAYMAX.hand[k] - (f.hand[k] || 0);
  n = Math.max(0, Math.min(n, left));
  if (!n)
    onceToday(
      k,
      `Enough ${RES[k].n} for today`,
      `${DAYMAX.hand[k].toLocaleString('en')} by hand is a lot. Your workers go on, and tomorrow you can gather again.`,
    );
  f.hand[k] = (f.hand[k] || 0) + n;
  return n;
}
const resting = () => Date.now() - FA.mv > DAYMAX.idle * 60000,
  longDay = () => fair().play > DAYMAX.full * 60,
  /* a quarter while you rest, and after a very long day */
  easy = () => (resting() || longDay() ? 0.25 : 1);
function fairTick(dt) {
  const f = fair();
  if (!IN && Math.hypot(P.p.x - FA.x, P.p.z - FA.z) > 0.7) {
    FA.x = P.p.x;
    FA.z = P.p.z;
    FA.mv = Date.now();
  }
  const r = resting();
  if (!r) f.play += dt;
  if (r && !FA.slow && G.step > 3)
    say('Your city takes it slow', 'You have not moved for a while, so it earns a quarter. Take a step and it goes on.', 6);
  FA.slow = r;
  if (longDay())
    onceToday('long', 'That was a long day', 'After six hours the city earns a quarter until tomorrow. This keeps it fair for everybody.');
}
/* false when today's sales are over */
function mayEarn(k, n) {
  const f = fair();
  if (f[k] + n > DAYMAX[k]) {
    say(
      'Enough for today',
      k === 'sell'
        ? 'Nobody can sell for more than 1,450 SOLC a day. Tomorrow the market opens again.'
        : 'Coins can bring you 190 SOLC more than you paid, each day.',
      5,
    );
    return false;
  }
  f[k] += n;
  return true;
}
const fairCard = () => {
  const f = fair(),
    line = (n, v, m, x = '') => [n, `${Math.floor(v).toLocaleString('en')} of ${m.toLocaleString('en')}${x}`];
  return el(
    'div',
    { class: 'cd' },
    el('b', {}, 'A fair day'),
    el(
      'em',
      {},
      'Every city has the same limits a day, so a program that never sleeps gets no more than you. They start again at midnight UTC.',
    ),
    pairs([
      line('Full income', f.play / 60, DAYMAX.full, ' minutes'),
      ...Object.keys(DAYMAX.hand)
        .filter(k => k === 'wood' || k === 'stone' || f.hand[k])
        .map(k => line(`${capital(RES[k].n)} by hand`, f.hand[k] || 0, DAYMAX.hand[k])),
      line('Sold in Trade', f.sell, DAYMAX.sell, ' SOLC'),
    ]),
    el(
      'p',
      { class: 'fine' },
      'One city can receive 300 goods and 300 SOLC as gifts a day, from everybody together. The rest arrives on the next days.',
    ),
  );
};
