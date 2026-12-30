/* ================= Daily contracts ================= */
const JOBS = [
  ['wood', 40, n => `Gather ${n} wood`],
  ['stone', 40, n => `Gather ${n} stone`],
  ['fix', 2, n => `Restart ${n} nodes`],
  ['new', 2, n => `Visit ${n} other blocks`],
  ['earn', 60, n => `Collect ${n} SOLC from your city`],
  ['give', 30, n => `Give ${n} to the Tower or Genesis`],
  ['build', 3, n => `Build ${n} things`],
  ['trade', 40, n => `Trade ${n} goods on the market`],
  ['post', 6, n => `Deliver ${n} parcels`],
  ['far', 1500, n => `Travel ${n} metres`],
  ['help', 2, n => `Help ${n} residents`],
  ['shift', 2, n => `Work ${n} shifts`],
  ['race', 1, () => 'Finish a lap of the slot race'],
  ['fish', 2, n => `Catch ${n} fish`],
  ['learn', 2, n => `Take ${n} lessons`],
  ['sign', 1, () => 'Check and sign a city'],
  ['gift', 1, () => 'Send someone a gift'],
];
const today = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
function jobs() {
  const d = today();
  if (G.day?.d !== d) {
    const r = seed(d * 7 + 3),
      p = JOBS.filter(j => (N.uid && others().length) || (j[0] !== 'sign' && j[0] !== 'gift'))
        .filter(
          j =>
            (j[0] !== 'trade' || has('amm')) &&
            (j[0] !== 'fix' || has('val')) &&
            (j[0] !== 'help' || G.step > 5) &&
            (j[0] !== 'shift' || has('workshop')) &&
            (j[0] !== 'learn' || has('school') || has('docs')),
        )
        .map(j => j[0]),
      o = [];
    while (o.length < 3) {
      const k = p[(r() * p.length) | 0];
      if (!o.includes(k)) o.push(k);
    }
    G.day = { d, j: o, c: {}, got: [] };
  }
  return G.day;
}
function tick(k, n) {
  weekTick(k, n);
  oneMore(k, n);
  const d = jobs();
  d.c[k] = (d.c[k] || 0) + n;
  const j = JOBS.find(j => j[0] === k);
  if (d.j.includes(k) && !d.got.includes(k) && d.c[k] >= j[1]) {
    d.got.push(k);
    const g = grant(PAYS.day * fl, 'for a goal');
    xp(60);
    sfx.build();
    say('Goal of the day done', `${j[2](j[1])}. ${g} SOLC.`, 3.5);
    if (d.got.length === d.j.length)
      setTimeout(() => {
        weekTick('full', 1);
        reward('All goals of the day', 'New ones come tomorrow', PAYS.all);
      }, 3600);
  }
}
