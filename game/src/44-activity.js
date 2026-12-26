/* ================= Activity: where everything came from and where it went ================= */
const FROM = { wood: 'from trees', stone: 'from rocks', crystal: 'from the crater', chips: 'from scrap heaps' },
  RUN = { pay: 0, make: {}, t: 0 }; // small steady amounts, written down once a minute
/* the same thing within half a minute becomes one line */
function logged(k, n, why) {
  if (!n || !why || !play) return;
  const L = (G.lg ??= []),
    now1 = Date.now(),
    o = L.slice(-5).find(q => q[1] === k && q[3] === why && now1 - q[0] < 30000);
  if (o) {
    o[2] = +(o[2] + n).toFixed(2);
    o[0] = now1;
  } else L.push([now1, k, +n.toFixed(2), why]);
  if (L.length > 60) L.splice(0, L.length - 60);
}
function runTick(dt) {
  if ((RUN.t += dt) < 60) return;
  RUN.t = 0;
  if (RUN.pay > 0.5) logged('solc', -RUN.pay, 'for wages and repairs');
  for (const k in RUN.make) if (RUN.make[k] >= 1) logged(k, RUN.make[k], 'from your workers');
  RUN.pay = 0;
  RUN.make = {};
}
const amount = n =>
  (n > 0 ? '+' : '−') + (Math.abs(n) >= 10 ? Math.round(Math.abs(n)) : Math.round(Math.abs(n) * 10) / 10).toLocaleString('en');
const activity = n => {
  const L = (G.lg || []).slice(-n).reverse();
  return L.length
    ? el(
        'ul',
        { class: 'acts' },
        ...L.map(([at, k, v, why]) =>
          el(
            'li',
            { class: v > 0 ? 'in' : 'out' },
            el('i', { style: `background:${RES[k]?.k || '#fff'}` }),
            el('b', {}, `${amount(v)} ${RES[k]?.n || k}`),
            el('span', {}, str(why, 60)),
            el('small', {}, ago(at)),
          ),
        ),
      )
    : el('p', { class: 'fine' }, 'Nothing yet. Chop a tree and look again.');
};
function activitySheet() {
  sheet('Activity', [para('Where your goods and SOLC came from, and where they went.'), activity(60)]);
}

/* ---------- the reserve, in one line and one bar ---------- */
const reserveNow = () => treasury() / SUPPLY;
const reserveCard = () => {
  const r = reserveNow(),
    s = Math.round(fl * 100);
  return el(
    'div',
    { class: 'cd' },
    el('b', {}, `Reserve: ${(r * 100).toFixed(r > 0.999 ? 2 : 1)}% full`),
    el('div', { class: 'barr' }, el('i', { style: `width:${Math.max(1, r * 100)}%` })),
    el(
      'em',
      {},
      `${Math.round(treasury()).toLocaleString('en')} of ${SUPPLY.toLocaleString('en')} SOLC. ${s >= 100 ? 'It supports every city in full right now.' : `It is careful now and pays ${s}% of the usual support.`} What people spend out of town flows back into it.`,
    ),
  );
};
