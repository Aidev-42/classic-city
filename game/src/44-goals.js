/* ================= Goals: the first steps, three for today, three for the week ================= */
/* [id, what to do, is it done, where to go for it] */
const FIRSTS = [
  ['house', 'Build your first House', () => has('house')],
  ['meet', 'Talk to somebody in your House', () => G.met > 0],
  ['post', 'Drive a parcel run', () => !!G.pr, () => runGo()],
  ['dig', 'Find the chest of the day', () => !!G.hu, () => huntSay()],
  ['homes', 'Build 3 homes', () => homes().filter(done).length >= 3, () => menu('build')],
  ['kart', 'Make a Kart in the Workshop', () => !!G.tools.kart, () => (has('workshop') ? menu('craft') : menu('build'))],
  ['tower', 'Contribute to the Tower of Days', () => points(G.give) > 0, () => social('give')],
  ['visit', 'Visit another city', () => !!G.mv, () => social('people')],
  ['race', 'Complete one race', () => !!(G.rc || G.gh), () => social('race')],
  ['vote', 'Vote for a city you like', () => (G.lk?.d.length || 0) > 0, () => social('best')],
  ['p30', 'Grow to 30 people', () => city.pop >= 30],
  ['safe', 'Make a recovery code', () => !!G.kc, () => keepSheet()],
  ['crew', 'Join a community or start one', () => !!G.in, () => social('crew')],
  ['val', 'Build a Validator', () => has('val')],
  ['fix', 'Restart a dark node', () => G.fix > 0],
  ['p120', 'Grow to 120 people', () => city.pop >= 120],
  ['stamp', 'Stamp a file in the Library', () => G.nt.length > 0, () => social('note')],
];
/* what some goals need to make sense */
const canDo = id => (id === 'safe' || id === 'vote' || id === 'visit' || id === 'crew' ? !!window.__server : true);
const firstsLeft = () => FIRSTS.filter(q => canDo(q[0]) && !G.ms?.[q[0]]);
/* the same things as today, only more of them */
const LONG = [
  ['wood', 400, n => `Gather ${n} wood`],
  ['stone', 400, n => `Gather ${n} stone`],
  ['earn', 600, n => `Collect ${n} SOLC from your city`],
  ['give', 150, n => `Give ${n} to the Tower or Genesis`],
  ['build', 20, n => `Build ${n} things`],
  ['race', 6, n => `Finish ${n} laps of the slot race`],
  ['post', 60, n => `Deliver ${n} parcels`],
  ['dig', 4, n => `Dig up ${n} chests`],
  ['far', 12000, n => `Travel ${n.toLocaleString('en')} metres`],
  ['fix', 10, n => `Restart ${n} nodes`],
  ['help', 10, n => `Help ${n} residents`],
  ['fish', 12, n => `Catch ${n} fish`],
  ['new', 10, n => `Visit ${n} other blocks`],
  ['full', 3, n => `Finish all goals of the day ${n} times`],
];
const PAYS = { first: 15, day: 40, all: 40, week: 120 };
function weekly() {
  const w = weekNow();
  if (G.week?.w !== w) {
    const r = seed(w * 11 + 5),
      p = LONG.filter(j => (j[0] !== 'fix' || has('val')) && (j[0] !== 'help' || G.step > 5)).map(j => j[0]),
      o = [];
    while (o.length < 3) {
      const k = p[(r() * p.length) | 0];
      if (!o.includes(k)) o.push(k);
    }
    G.week = { w, j: o, c: {}, got: [] };
  }
  return G.week;
}
function reward(title, text, n) {
  const g = grant(n * fl, 'for a goal');
  xp(n);
  playSound('goal');
  craftFx(P.p);
  say(title, `${text}. ${g} SOLC.`, 3.5);
  gesture('cheer');
}
function weekTick(k, n) {
  const d = weekly(),
    j = LONG.find(q => q[0] === k);
  if (!j || !d.j.includes(k) || d.got.includes(k)) return;
  d.c[k] = (d.c[k] || 0) + n;
  if (d.c[k] < j[1]) return;
  d.got.push(k);
  reward('Goal of the week done', j[2](j[1]), PAYS.week);
}
/* a city from before this list: what is done already is done, without a shower of messages */
function oldGoals() {
  if (isO(G.ms)) return;
  G.ms = {};
  if (G.step > 3) for (const q of FIRSTS) if (q[2]()) G.ms[q[0]] = 1;
}
let goalWait = 0;
function goalTick(dt) {
  if ((goalWait -= dt) > 0) return;
  goalWait = 1;
  if (!AW.done || paused) return;
  oldGoals();
  const q = firstsLeft().find(q => q[2]());
  if (!q) return;
  G.ms[q[0]] = 1;
  if (q[0] === 'house') return void grant(5 * fl, 'for a goal'); // the house has its own celebration
  reward('Step done', q[1], PAYS.first);
}
/* ---------- what opens when: every building names the step before it ---------- */
const AFTER = [
  'you have 10 wood',
  'you place a House',
  'your first House stands',
  'you met the people in it',
  'the PoH Clock runs',
  'you have a Farm',
  'you have a Workshop',
  'you made a Kart',
  'a Park touches a home',
  '15 people live here',
  'you have been to Genesis',
  'you gave something to Genesis',
  'you make power',
  'you have a Sawmill or a Stone cutter',
  'you upgraded a building',
  '30 people live here',
  'you have a Validator',
  'the bridge is open',
  'you have a Pickaxe',
  'you have a Wallet',
  'you have a Market',
  '60 people live here',
  'you have a Truck',
  'you have a Crystal drill or a Chip factory',
  'you have an RPC node',
  'the mood is 75',
  'you have Staking',
  'you have an Explorer',
  'you have a Relay',
  'you have an Archive',
  'you have a Bridge terminal',
  'you have 4 Validators',
  'you have a Launchpad',
  'you have a Hoverbike',
  '120 people live here',
];
const opensAfter = u => `Opens when ${AFTER[u - 1] || 'your city has grown'}.`;
/* new things on the build menu are announced, and marked until you have seen them */
function opened(step) {
  if (step < 5) return;
  const L = Object.entries(TYPE).filter(([, q]) => q.u === step && q.g !== 'deco'),
    C1 = has('workshop') ? Object.entries(CRAFT).filter(([, q]) => q.u === step) : [];
  for (const [k] of L) if (!(G.nw ??= []).includes(k)) G.nw.push(k);
  const n = [...L, ...C1].map(q => q[1].n);
  if (n.length)
    setTimeout(
      () => say('New for your city', n.length > 3 ? `${n.slice(0, 3).join(', ')} and ${n.length - 3} more.` : n.join(' and ') + '.', 3.6),
      3800,
    );
}
/* ---------- the page with all of it ---------- */
const funRow = (a, b, f) =>
  el(
    'li',
    {},
    el('b', {}, a),
    el('span', {}, b),
    btn('Play', () => (shutAll(), f())),
  );
const goalRow = (text, v, n, ok, go1) =>
  el(
    'li',
    { class: ok ? 'on' : '' },
    el('b', {}, text),
    el('span', {}, ok ? 'Done' : n > 1 ? `${Math.floor(v).toLocaleString('en')} of ${n.toLocaleString('en')}` : 'Not yet'),
    ...(ok ? [] : n > 1 ? [el('u', {}, el('i', { style: `width:${Math.max(2, Math.min(100, (v / n) * 100))}%` }))] : []),
    ...(go1 && !ok ? [btn('Go', () => (shutAll(), go1()))] : []),
  );
function goalsSheet() {
  const d = jobs(),
    w = weekly(),
    left = firstsLeft(),
    all = FIRSTS.filter(q => canDo(q[0])).length,
    now1 = G0?.s && !G0.warn && G0.n === undefined ? G0.s : goal().s;
  sheet('Goals', [
    el('div', { class: 'cd want' }, el('b', {}, 'Right now'), el('em', {}, now1)),
    ...(left.length
      ? [
          el('h3', {}, `First steps: ${all - left.length} of ${all}`),
          el('p', { class: 'fine' }, `Each one gives up to ${PAYS.first} SOLC.`),
          el('ul', { class: 'gl' }, ...left.slice(0, 4).map(q => goalRow(q[1], 0, 1, false, q[3]))),
        ]
      : []),
    ...(G.step > 3
      ? [
          el('h3', {}, 'Just for fun'),
          el(
            'ul',
            { class: 'gl' },
            funRow('In order', G.iq ? `Best: ${num(G.iq[0], 0, 999)} points` : 'One minute, and no clock but the hashes', orderGame),
            funRow('Parcel run', runBest() ? `Best: ${runBest()} points` : 'How many before the time is up?', runGo),
            goalRow(
              huntToday() ? 'The chest of today is yours' : `Buried today. ${huntHint() || 'It is on your own block.'}`,
              0,
              1,
              huntToday(),
            ),
          ),
        ]
      : []),
    el('h3', {}, 'Today'),
    el('p', { class: 'fine' }, `Each one gives up to ${PAYS.day} SOLC, and all three together ${PAYS.all} more.`),
    el(
      'ul',
      { class: 'gl' },
      ...d.j.map(k => {
        const j = JOBS.find(q => q[0] === k);
        return goalRow(j[2](j[1]), d.c[k] || 0, j[1], d.got.includes(k));
      }),
      ...(OD.o
        ? [
            goalRow('Help with the Tower of Days', Math.min(SHARE, OD.o.mine), SHARE, OD.o.mine >= SHARE || !!OD.o.done, () =>
              social('give'),
            ),
          ]
        : []),
    ),
    ...(SE.m ? [el('h3', {}, 'The season'), el('p', {}, seasonLine()), btn('Open the season', () => social('season'), false, 'go')] : []),
    el('h3', {}, 'This week'),
    el('p', { class: 'fine' }, `Each one gives up to ${PAYS.week} SOLC. New ones come every Thursday.`),
    el(
      'ul',
      { class: 'gl' },
      ...w.j.map(k => {
        const j = LONG.find(q => q[0] === k);
        return goalRow(j[2](j[1]), w.c[k] || 0, j[1], w.got.includes(k));
      }),
    ),
    ...huntList(),
    el('p', { class: 'fine' }, 'Thin purses get the full reward. The more you hold, the less you need it.'),
  ]);
}
/* the small line on the left */
function drawNext() {
  const e = $('next'),
    show = G.step > 3 && G.tu >= 6 && !RC.on && !place1 && !IN && !guest && !(W < 821 && !$('boss').hidden);
  e.hidden = !show;
  if (!show) return;
  const l = firstsLeft()[0],
    d = jobs(),
    w = weekly();
  put($('nextT'), l ? l[1] : 'All first steps done');
  put(
    $('nextN'),
    `Today ${d.got.length} of ${d.j.length} · ${SE.m?.me.i >= 0 ? `Season place ${SE.m.me.i + 1}` : `Week ${w.got.length} of ${w.j.length}`}`,
  );
}
$('next').onclick = goalsSheet;
