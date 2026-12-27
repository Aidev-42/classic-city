/* ================= Leaderboard: how your city stands among all cities =================
   Only things that the server checks count: people have to fit into the homes, buildings and gifts to Genesis have to be paid. */
const builtOf = b => b.reduce((a, [id, , , l]) => a + (TYPE[id].g === 'deco' ? 0 : l), 0),
  scoreOf = p => p.pop * 10 + builtOf(p.b) * 25 + Math.round(points(p.give)),
  myRow = () => ({
    id: me1(),
    n: G.name || 'You',
    k: G.k,
    me: 1,
    pop: city.pop,
    give: G.give,
    b: G.b.filter(done).map(b => [b.id, b.i, b.j, b.lv]),
    li: N.all.get(N.uid)?.li,
  });
const RANKS = {
  all: [
    'City score',
    scoreOf,
    n => n1(n),
    '10 points for each person, 25 for each level of a building, and what the city gave to Genesis.',
  ],
  pop: ['People', p => p.pop, n => `${n1(n)} people`, 'The cities with the most people.'],
  give: ['Genesis', p => Math.round(points(p.give)), n => `${n1(n)} points`, 'Who gave the most to the block that belongs to everybody.'],
  race: ['Race', p => lapOf(p.id) || 0, n => `${sec(n)} s`, 'The fastest laps of this week.'],
  like: ['Votes', p => likesOf(p), n => `${n} ${n === 1 ? 'vote' : 'votes'}`, 'The most loved cities of this week.'],
};
let rankBy = 'all';
/* [city, value], best first. A lap is better when it is shorter */
function ranking(k) {
  const f = RANKS[k][1],
    s = k === 'race' ? 1 : -1;
  return others()
    .concat(G.b.length ? [myRow()] : [])
    .map(p => [p, f(p)])
    .filter(q => q[1] > 0)
    .sort((a, b) => s * (a[1] - b[1]) || a[0].k - b[0].k);
}
const myPlace = k => ranking(k).findIndex(q => q[0].me) + 1;
function rankTab(B) {
  const [name, , show, why] = RANKS[rankBy],
    L = ranking(rankBy),
    i = L.findIndex(q => q[0].me),
    up = i > 0 && L[i - 1],
    row = ([p, v], j) =>
      el(
        'li',
        { class: (p.me ? 'on ' : '') + (j < 3 ? 'top' : '') },
        el('i', {}, String(j + 1)),
        el('b', {}, p.n),
        el('span', {}, show(v)),
        p.me ? el('small', {}, 'You') : btn('See', () => citySheet(p)),
      );
  B.replaceChildren(
    el(
      'div',
      { class: 'sw' },
      ...Object.entries(RANKS).map(([k, q]) => btn(q[0], () => ((rankBy = k), rankTab(B)), false, k === rankBy ? 'on' : '')),
    ),
    el(
      'div',
      { class: 'cd want' },
      el('b', {}, i < 0 ? `${name}: you are not on the list yet` : `${name}: place ${i + 1} of ${L.length}`),
      el(
        'em',
        {},
        i < 0
          ? why
          : up
            ? `${rankBy === 'race' ? `${sec(L[i][1] - up[1])} s` : n1(up[1] - L[i][1] || 1)} ${rankBy === 'race' ? 'faster' : 'more'} and you pass ${up[0].n}.`
            : 'You are first. Hold on to it.',
      ),
    ),
    el('ol', { class: 'lb' }, ...L.slice(0, 50).map(row), ...(i >= 50 ? [row(L[i], i)] : [])),
    el('p', { class: 'fine' }, `${i < 0 ? '' : why + ' '}These points are only for fun and win no prizes. The season has its own points.`),
  );
}
/* a word when you pass somebody, at most once in five minutes */
const RK = { was: 0, t: 90, said: -1e9 };
function rankTick(dt) {
  if ((RK.t -= dt) > 0) return;
  RK.t = 30;
  if (!N.ready || !G.b.length || paused) return;
  const L = ranking('all'),
    i = L.findIndex(q => q[0].me) + 1;
  if (RK.was && i && i < RK.was && t - RK.said > 300 && L[i]) {
    RK.said = t;
    say(`Place ${i} of ${L.length}`, `Your city passed ${L[i][0].n}. See the leaderboard under Together.`, 4);
  }
  if (i) RK.was = i;
}
