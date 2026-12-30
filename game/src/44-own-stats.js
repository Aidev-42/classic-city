/* ================= Your stats: what you have done, in plain numbers =================
   Some of them the city has always known. The others are counted since 4.10, and the page says since when.
   They are only for you: no reward and no leaderboard looks at them. */
const COUNTED = ['wood', 'stone', 'tree', 'race', 'fish', 'dig', 'sign', 'gift', 'help', 'build', 'seal', 'mark', 'photo'];
/* t: when the counting began, o: whether the city is older than that */
function counts() {
  if (!isO(G.me)) {
    G.me = { t: Date.now(), o: G.time > 60 ? 1 : 0 };
    // what is known for sure about the time before
    if (G.gh || G.rc) G.me.race = 1;
  }
  return G.me;
}
function oneMore(k, n = 1) {
  if (!COUNTED.includes(k) || !(n > 0)) return;
  const m = counts();
  m[k] = num(m[k], 0, 1e12) + n;
}
const playedFor = s => {
  const m = Math.floor(s / 60),
    h = Math.floor(m / 60);
  return h > 9 ? `${n1(h)} hours` : h ? `${h} h ${m % 60} min` : `${m} min`;
};
function myStats() {
  const m = counts(),
    v = k => Math.floor(num(m[k], 0, 1e12)),
    lap = myRace();
  return {
    // the five that everybody asks for
    top: [
      ['Time played', playedFor(G.time)],
      ['Trees chopped', n1(v('tree'))],
      ['Races finished', n1(v('race'))],
      ['Cities sealed', n1(Math.max(v('seal'), mySeal()?.slot ? 1 : 0))],
      ['Marks in the Long Clock', n1(Math.max(v('mark'), LC.mine ? 1 : 0))],
    ],
    rest: [
      [
        'Work',
        [
          ['Wood gathered', n1(v('wood'))],
          ['Stone gathered', n1(v('stone'))],
          ['Things built', n1(v('build'))],
          ['Fish caught', n1(v('fish'))],
          ['Parcels delivered', n1(num(G.pr?.[2], 0, 1e7))],
          ['Chests dug up', n1(v('dig'))],
          ['SOLC your city earned', n1(Math.floor(G.total))],
        ],
      ],
      [
        'On the road',
        [
          ['Blocks visited', n1(G.vis.length)],
          ['Places found', `${G.poi.length} of ${POI.length}`],
          ['Best lap', lap ? sec(lap) : 'None this week'],
          ['Best parcel run', G.pr ? `${G.pr[0]} points` : 'None yet'],
          ['Photos taken', n1(v('photo'))],
        ],
      ],
      [
        'With the others',
        [
          ['Residents helped', n1(Math.max(v('help'), G.rqN))],
          ['Gifts sent', n1(v('gift'))],
          ['Points given to the Tower', n1(Math.round(points(G.give)))],
          ['Cities checked and signed', n1(v('sign'))],
        ],
      ],
      [
        'Your chain',
        [
          ['Entries in your history', n1(G.len)],
          ['Nodes restarted', n1(G.fix)],
          ['Files stamped', n1(G.nt.length)],
        ],
      ],
    ],
  };
}
function statsSheet() {
  const s = myStats(),
    m = counts();
  sheet('Your stats', [
    el('div', { class: 'nums' }, ...s.top.map(([a, b]) => el('div', {}, el('b', {}, b), el('span', {}, a)))),
    el('div', { class: 'btns' }, btn('Make a card', statsCard, false, 'go')),
    m.o
      ? fineP(
          `Trees, races, seals and some others are counted since ${new Date(m.t).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. What you did before that day is not in them.`,
        )
      : null,
    ...s.rest.flatMap(([h, L]) => [el('h3', {}, h), kv(L)]),
    fineP('Only you see this page. Nothing here gives points.'),
  ]);
}
$('statB').onclick = statsSheet;
