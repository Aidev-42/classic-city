/* ================= Votes: everybody decides, weighted by stake ================= */
const LAWS = [
  {
    k: 'fee',
    n: 'Market fee',
    t: 'Paid on every trade. It goes to the players who lend goods and SOLC to the market.',
    o: ['0.5%', '1%', '2%'],
    v: [0.005, 0.01, 0.02],
    d: 1,
  },
  {
    k: 'mix',
    n: 'Support from the reserve',
    t: 'Who gets more: the people in the cities or those who stake.',
    o: ['Balanced', 'People first', 'Stakers first'],
    v: [0, 1, 2],
    d: 0,
  },
  {
    k: 'gen',
    n: 'Bonus for each level of Genesis',
    t: 'How much more support every city gets when the monument grows.',
    o: ['2%', '3%', '4%'],
    v: [0.02, 0.03, 0.04],
    d: 1,
  },
];
let lawC = {},
  lawT = 0;
function tally(k) {
  const q = LAWS.find(q => q.k === k),
    w = q.o.map((_, i) => (i === q.d ? 100 : 0));
  for (const p of others()) if (p.vo[k] !== undefined && w[p.vo[k]] !== undefined) w[p.vo[k]] += 10 + p.sk;
  if (G.vo[k] !== undefined) w[G.vo[k]] += 10 + G.staked;
  return w;
}
const lawOf = k => {
    if (performance.now() > lawT) {
      lawT = performance.now() + 3000;
      for (const q of LAWS) {
        const w = tally(q.k);
        lawC[q.k] = w.indexOf(Math.max(...w));
      }
    }
    return lawC[k] ?? LAWS.find(q => q.k === k).d;
  },
  lawV = k => LAWS.find(q => q.k === k).v[lawOf(k)];
function vote(k, i) {
  G.vo[k] = i;
  lawT = 0;
  entry(`vote ${k} ${i}`);
  xp(10);
  tick('vote', 1);
  sfx.coin(3);
  pubT = Math.min(pubT, 1);
  save();
  say('Vote counted', `${LAWS.find(q => q.k === k).n}: ${LAWS.find(q => q.k === k).o[i]}. Your vote weighs ${Math.round(10 + G.staked)}.`, 3);
}
