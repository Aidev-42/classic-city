/* ================= Other cities and other people: the card you see on a visit, and who is online ================= */
/* what a player is doing, in one short word that travels with their name */
const DOING = {
  race: 'Racing',
  build: 'Building',
  in: 'Inside a building',
  drive: 'Driving',
  fly: 'Flying',
  gather: 'Gathering',
  away: 'Away for a moment',
  walk: 'Walking',
};
let didT = 0,
  didWas = '',
  gatherT = 0;
const doing = () =>
  document.hidden
    ? 'away'
    : RC.on
      ? 'race'
      : place1
        ? 'build'
        : IN
          ? 'in'
          : t - gatherT < 12
            ? 'gather'
            : G.ride === 'ship'
              ? 'fly'
              : G.ride
                ? 'drive'
                : 'walk';
function didTick(dt) {
  if ((didT -= dt) > 0) return;
  didT = 5;
  const d = doing();
  if (d !== didWas) N.pr?.();
  didWas = d;
}
const idOf = q => q.presence.u || q.by,
  onNow = id => N.lobby.some(q => q.by === id || q.presence.u === id),
  placeName = (k, id) => {
    if (k === 0) return 'on Genesis';
    if (k === G.k) return 'in your city';
    const o = ownerOf(k);
    return !o ? `in the wild, block ${k}` : o.id === id ? 'at home' : `in ${o.n}'s city`;
  };
/* everybody else who is online, one line each */
function onlineList() {
  const L = N.lobby
    .filter(q => !q.sameTab && idOf(q) !== N.uid && Number.isInteger(q.presence.b))
    .filter((q, i, a) => a.findIndex(z => idOf(z) === idOf(q)) === i)
    .slice(0, 40);
  if (!L.length) return [];
  return [
    el('h3', {}, 'Online now'),
    el(
      'ul',
      { class: 'onl' },
      ...L.map(q => {
        const id = idOf(q),
          p = N.all.get(id),
          k = q.presence.b,
          c = p?.in && crewOf(p.in);
        return el(
          'li',
          {},
          el('b', {}, el('i', {}), noLinks(str(q.presence.n, 16)) || p?.n || 'Visitor'),
          el(
            'span',
            {},
            `${Object.hasOwn(DOING, q.presence.d) ? DOING[q.presence.d] : 'Here'} ${placeName(k, id)}${p ? `. Level ${p.lv}` : ''}${c ? `, ${c.n}` : ''}`,
          ),
          k === HERE.k ? el('small', {}, 'With you') : btn('Go there', () => go(k), RC.on),
        );
      }),
    ),
  ];
}
/* ---------- the card of the city you are in ---------- */
const lapOf = id => raceBoard().find(q => q[0] === id)?.[2];
let vkey = '';
function drawVisit() {
  const p = guest && N.all.get(guest.id),
    show = !!p && !IN && !RC.on && !place1;
  $('visit').hidden = !show;
  if (!show) return;
  const n = likesOf(p),
    v = votedFor(p.id),
    c = p.in && crewOf(p.in),
    lap = lapOf(p.id),
    on = onNow(p.id),
    can = window.__server && N.ready,
    key = [p.id, p.n, p.lv, p.pop, p.b.length, n, v, c?.n, lap, on, can, topNow(p.id), G.res.wood >= 10].join('|');
  if (key === vkey && $('visit').firstChild) return;
  vkey = key;
  $('visit').replaceChildren(
    el('small', {}, `Block ${p.k} · ${BIOME[biomeOf(p.k)].n}`),
    el('b', {}, `${p.n}'s city`),
    el('span', { class: on ? 'on' : '' }, on ? 'The owner is online' : 'The owner is not here now'),
    el(
      'div',
      { class: 'vs' },
      ...[
        ['Level', p.lv],
        ['People', p.pop],
        ['Buildings', p.b.filter(q => TYPE[q[0]].g !== 'deco').length],
        ['Votes', n],
      ].map(([a, b]) => el('p', {}, el('b', {}, String(b)), a)),
    ),
    ...(topNow(p.id) || c || lap
      ? [el('em', {}, [topNow(p.id) && 'City of the week', c && c.n, lap && `Best lap ${sec(lap)} s`].filter(Boolean).join(' · '))]
      : []),
    ...(can
      ? [
          el(
            'button',
            { id: 'like', class: v ? '' : 'go', disabled: v, onclick: () => vote4(p) },
            v ? 'You voted this week' : 'Vote for this city',
          ),
        ]
      : []),
    el(
      'div',
      { class: 'two' },
      btn('Send 10 wood', () => gift(p, 'wood', 10), G.res.wood < 10 || !N.uid),
      btn('More', () => citySheet(p)),
    ),
  );
}
/* everything there is to know about a city */
function citySheet(p) {
  const s = validSigns(p.id, p.hs, p.len),
    c = p.in && crewOf(p.in),
    lap = lapOf(p.id),
    n = id => p.b.filter(q => q[0] === id).length,
    did = G.signs[p.id]?.i === p.len;
  sheet(`${p.n}'s city`, [
    para(
      `Block ${p.k}, ${BIOME[biomeOf(p.k)].n.toLowerCase()}. ${onNow(p.id) ? 'The owner is online.' : 'The owner is not online.'}${p.born ? ` Here since ${new Date(p.born).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''}`,
    ),
    ...(p.post?.x ? [el('div', { class: 'cd' }, el('b', {}, 'Their note'), el('em', {}, p.post.x))] : []),
    pairs(
      [
        ['Level', p.lv],
        ['People', n1(p.pop)],
        ['Buildings', p.b.filter(q => TYPE[q[0]].g !== 'deco').length],
        n('val') && ['Validators', n('val')],
        ['Votes this week', likesOf(p)],
        ['Given to Genesis', `${n1(Math.round(points(p.give)))} points`],
        c && ['Community', c.n],
        lap && ['Best lap this week', `${sec(lap)} s`],
        ['Signatures from others', s],
        ['Seal on the chain', p.sl ? `slot ${n1(p.sl.slot)}` : 'none yet'],
      ].filter(Boolean),
    ),
    el(
      'div',
      { class: 'two', style: 'margin-top:12px' },
      ...(HERE.k === p.k ? [] : [btn('Visit', () => go(p.k), false, 'go')]),
      ...(HERE.k === p.k && window.__server
        ? [btn(votedFor(p.id) ? 'You voted this week' : 'Vote', () => (vote4(p), shutAll()), votedFor(p.id), 'go')]
        : []),
      btn('Send 20 SOLC', () => (gift(p, 'solc', 20), citySheet(p)), G.res.solc < 20 || !N.uid),
      btn(did ? 'Signed' : 'Check and sign', () => (signCity(p), shutAll()), did || !p.len || !N.uid),
      ...(p.sl ? sealBit(p) : []),
    ),
    fineP('Checking replays the last hashes of their history. Your signature tells others that they add up.'),
  ]);
}
function signCity(p) {
  if (!p.len || !checkCity(p)) return say('Their history does not add up.', 'Do not sign it.');
  G.signs[p.id] = { i: p.len, h: p.head.slice(0, 16) };
  tick('sign', 1);
  xp(20);
  publish();
  say('Signed', `You replayed ${p.tail.l.reduce((a, e) => a + e.d, 0).toLocaleString('en')} hashes of ${p.n}'s history.`, 4);
}
/* ---------- your community: who is in it, who is here, and how it stands ---------- */
const crewIds = () => [
    ...new Set([
      ...others()
        .filter(p => p.crew)
        .map(p => p.id),
      ...(G.crew && N.uid ? [N.uid] : []),
    ]),
  ],
  crewMem = id => others().filter(p => p.in === id),
  crewPts = id => crewMem(id).reduce((a, p) => a + points(p.give), 0) + (G.in === id ? points(G.give) : 0);
function crewCard() {
  const c = G.in && crewOf(G.in);
  if (!c) return [];
  const M = crewMem(G.in).sort((a, b) => onNow(b.id) - onNow(a.id) || b.pop - a.pop),
    ids = crewIds().sort((a, b) => crewPts(b) - crewPts(a)),
    here = M.filter(p => onNow(p.id)).length;
  return [
    el(
      'div',
      { class: 'cd want' },
      el('b', {}, el('i', { style: 'background:' + NE[c.c] }), ' ' + c.n),
      el('em', {}, c.m || 'No motto yet.'),
      pairs([
        ['Members', M.length + 1],
        ['Online now', here + 1],
        ['Extra income for you', `${Math.min(20, M.length * 4)}%`],
        ['Points given to Genesis', n1(Math.round(crewPts(G.in)))],
        ['Place among communities', `${ids.indexOf(G.in) + 1} of ${ids.length}`],
      ]),
    ),
    el(
      'ul',
      { class: 'onl' },
      el('li', {}, el('b', {}, el('i', {}), G.name), el('span', {}, `You. Level ${level()}, ${city.pop} people`)),
      ...M.slice(0, 40).map(p =>
        el(
          'li',
          { class: onNow(p.id) ? '' : 'off' },
          el('b', {}, el('i', {}), p.n),
          el('span', {}, `Block ${p.k}. Level ${p.lv}, ${p.pop} people`),
          p.k === HERE.k ? el('small', {}, 'You are here') : btn('Visit', () => go(p.k)),
        ),
      ),
    ),
  ];
}
