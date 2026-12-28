/* ================= Leaderboard: how your city stands among all cities =================
   It counts building levels, and only what the server has accepted: every building was paid for there. server/board.js
   works out the same order. Points for people, gifts, laps and votes have lists of their own. */
const isHouse = id => TYPE[id].g !== 'deco',
  builtOf = b => b.reduce((a, [id, , , l]) => a + (isHouse(id) ? l : 0), 0),
  housesOf = b => b.filter(q => isHouse(q[0])).length,
  myBuilt = () => G.b.filter(done).map(b => [b.id, b.i, b.j, b.lv]),
  /* your own city as the server knows it. Alone, what is in this browser counts */
  myRow = () => {
    const p = N.all.get(N.uid);
    if (p) return { ...p, n: G.name || p.n, me: 1 };
    if (window.__server || !G.b.length) return null;
    return { id: me1(), n: G.name || 'You', k: G.k, me: 1, pop: city.pop, give: G.give, b: myBuilt(), up: 0 };
  };
const lvs = n => `${n1(n)} ${n === 1 ? 'level' : 'levels'}`;
const RANKS = {
  all: ['Buildings', p => builtOf(p.b), lvs, ''],
  pop: ['People', p => p.pop, n => `${n1(n)} people`, 'The cities with the most people.'],
  give: ['Genesis', p => Math.round(points(p.give)), n => `${n1(n)} points`, 'Who gave the most to the block that belongs to everybody.'],
  race: ['Race', p => lapOf(p.id) || 0, n => `${sec(n)} s`, 'The fastest laps of this week.'],
  like: ['Votes', p => likesOf(p), n => `${n} ${n === 1 ? 'vote' : 'votes'}`, 'The most loved cities of this week.'],
};
let rankBy = 'all',
  rankAll = false;
/* [city, value], best first. A lap is better when it is shorter. The same number: who has had it longer is ahead */
function ranking(k) {
  const f = RANKS[k][1],
    s = k === 'race' ? 1 : -1,
    me = myRow();
  return others()
    .concat(me ? [me] : [])
    .map(p => [p, f(p)])
    .filter(q => q[1] > 0)
    .sort((a, b) => s * (a[1] - b[1]) || (k === 'all' ? (a[0].up || 0) - (b[0].up || 0) : 0) || a[0].k - b[0].k);
}
const myPlace = k => ranking(k).findIndex(q => q[0].me) + 1;
/* what is written on the button */
function topLine() {
  const L = ranking('all'),
    i = L.findIndex(q => q[0].me);
  return i < 0 ? 'Not on it yet' : `#${i + 1} of ${L.length}`;
}
/* how far it is to the city in front, and how close the one behind is */
function rankGap(L, i) {
  const up = L[i - 1],
    low = L[i + 1],
    behind = low ? `${low[0].n} is ${L[i][1] === low[1] ? 'level with you' : `${n1(L[i][1] - low[1])} behind you`}.` : '';
  if (!up) return low ? `You are first. ${behind}` : 'You are first, and nobody else is here yet.';
  const d = up[1] - L[i][1];
  return `${d ? `${n1(d)} behind ${up[0].n}. ${n1(d + 1)} more buildings or upgrades` : `Level with ${up[0].n}, who was there first. One more building`} and you pass. ${behind}`;
}
function rankTab(B) {
  const [name, , show, why] = RANKS[rankBy],
    all1 = rankBy === 'all',
    L = ranking(rankBy),
    i = L.findIndex(q => q[0].me),
    up = i > 0 && L[i - 1],
    more = all1 && i >= 0 ? builtOf(myBuilt()) - L[i][1] : 0,
    row = ([p, v], j) =>
      el(
        'li',
        { class: (p.me ? 'on ' : '') + (j < 3 ? 'top' : '') },
        el('i', {}, String(j + 1)),
        el(
          'div',
          {},
          p.me ? el('b', {}, p.n) : el('button', { class: 'nm', onclick: () => citySheet(p) }, p.n),
          p.me ? el('small', {}, 'Your city') : '',
        ),
        el('span', {}, show(v), all1 ? el('small', {}, `${n1(housesOf(p.b))} buildings`) : ''),
        p.k === HERE.k ? el('small', {}, 'You are here') : btn(p.me ? 'Go home' : 'Visit', () => go(p.k)),
      ),
    // the best ten, and the neighbours of your own place
    seen = j => rankAll || j < 10 || (i >= 0 && Math.abs(j - i) < 3),
    list = [];
  L.slice(0, rankAll ? 200 : L.length).forEach((q, j) => {
    if (seen(j)) list.push(row(q, j));
    else if (seen(j - 1)) list.push(el('li', { class: 'gap', ariaHidden: 'true' }, '…'));
  });
  if (rankAll && i >= 200) list.push(row(L[i], i));
  B.replaceChildren(
    el(
      'div',
      { class: 'sw' },
      ...Object.entries(RANKS).map(([k, q]) =>
        btn(q[0], () => ((rankBy = k), (rankAll = false), rankTab(B)), false, k === rankBy ? 'on' : ''),
      ),
    ),
    el(
      'div',
      { class: 'cd want' },
      el('b', {}, i < 0 ? `${name}: you are not on the list yet` : `${name}: place ${i + 1} of ${L.length}`),
      el(
        'em',
        {},
        i < 0
          ? all1
            ? publish.e?.startsWith('start here')
              ? 'The server does not know your city yet, so it cannot count it.'
              : 'Finish your first building, and your city is on the list.'
            : why
          : all1
            ? rankGap(L, i)
            : up
              ? `${rankBy === 'race' ? `${sec(L[i][1] - up[1])} s` : n1(up[1] - L[i][1] || 1)} ${rankBy === 'race' ? 'faster' : 'more'} and you pass ${up[0].n}.`
              : 'You are first. Hold on to it.',
      ),
      more > 0 ? el('small', {}, `${n1(more)} more ${more === 1 ? 'is' : 'are'} on the way to the server.`) : '',
    ),
    el('ol', { class: 'lb' }, ...list),
    !rankAll && list.length < L.length
      ? btn(L.length > 200 ? 'Show the first 200' : `Show all ${L.length}`, () => ((rankAll = true), rankTab(B)))
      : '',
    ...(all1
      ? [
          el('h3', {}, 'How it counts'),
          para(
            'Every building counts with its level. A new one is 1, and every upgrade is 1 more. Roads, trees and other decoration do not count.',
          ),
          fineP(
            'The same number? Who has had it longer is ahead. The server counts only what it has checked. You need no wallet, and the real SOLC token changes nothing here.',
          ),
        ]
      : [fineP(`${i < 0 ? '' : why + ' '}These lists are only for fun.`)]),
  );
}
/* a word when you pass somebody or somebody passes you. The place is kept for the next visit */
const RK = { was: 0, t: 90, said: -1e9 };
function rankTick(dt) {
  if ((RK.t -= dt) > 0) return;
  RK.t = 30;
  if (!N.ready || !G.b.length || paused) return;
  const L = ranking('all'),
    i = L.findIndex(q => q[0].me) + 1;
  if (!i) return;
  if (RK.was && i !== RK.was && t - RK.said > 300) {
    const it = i < RK.was ? L[i] : L[i - 2];
    if (it) {
      RK.said = t;
      if (i < RK.was) say(`Place ${i} of ${L.length}`, `Your city passed ${it[0].n}.`, 4);
      else say(`${it[0].n} passed you`, `You are in place ${i} now, ${n1(it[1] - L[i - 1][1])} behind.`, 5);
    }
  }
  RK.was = i;
  G.rk = [i, L.length];
}
/* for the page that greets you after a while: did somebody pass you? */
function rankLine() {
  const was = num(G.rk?.[0], 0, 1e6),
    L = ranking('all'),
    i = L.findIndex(q => q[0].me) + 1;
  if (!i) return '';
  G.rk = [i, L.length];
  RK.was = i;
  if (!was || i === was) return '';
  if (i < was) return `Your city went up from place ${was} to ${i} on the leaderboard.`;
  return `Your city went from place ${was} to ${i} on the leaderboard. ${rankGap(L, i - 1).replace(/ [^.]*(behind you|level with you)\.$/, '')}`;
}
