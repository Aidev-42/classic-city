/* ================= The order of the day =================
   Every day Genesis needs one thing. Everybody brings some, and when it is enough the tower grows by a floor.
   The server counts. Without a server you fill a small order of your own. */
const OD = { o: null, prev: null, tower: { n: 0, last: [] }, top: null },
  TW = V(15.5, 0, -8.5),
  SHARE = 10,
  utcDay = () => Math.floor(Date.now() / 86400000);
let towerG = null,
  dayT = 0;
function orderIn(m) {
  const up = OD.o && OD.tower.n < m.tower.n;
  Object.assign(OD, { o: m.o, prev: m.prev, tower: m.tower, top: m.top });
  if (HERE.k === 0 && land[0]) towerMesh(up);
  if (!$('soc').hidden && tab === 'give') drawSoc();
}
addEventListener('classic-order', e => orderIn(e.detail));
if (window.__order)
  Object.assign(OD, { o: window.__order.o, prev: window.__order.prev, tower: window.__order.tower, top: window.__order.top });
/* playing alone: the same thing, only smaller */
function orderAlone() {
  if (window.__server) return;
  const d = utcDay();
  if (G.lo?.d !== d) G.lo = { d, k: d % 2 ? 'stone' : 'wood', need: 60, got: 0, mine: 0, c: 1, done: 0 };
  OD.o = G.lo;
  OD.tower = { n: G.lt || 0, last: [] };
}
/* everything given to Genesis goes through here */
function give(k, n) {
  if (G.res[k] < n) return false;
  popUp(k, -n);
  const l = worldLv();
  G.res[k] -= n;
  logged(k, -n, 'to Genesis');
  G.give[k] = (G.give[k] || 0) + n;
  xp((n * WT[k]) / 3);
  tick('give', n);
  if (!window.__server && OD.o?.k === k && !OD.o.done) {
    OD.o.got += n;
    OD.o.mine += n;
    if (OD.o.got >= OD.o.need) {
      OD.o.done = Date.now();
      OD.tower.n = G.lt = (G.lt || 0) + 1;
    }
    towerMesh(!!OD.o.done);
  }
  const L = worldLv();
  if (L > l) {
    monument(L);
    sfx.build();
    entry(`genesis level ${L}`);
    say(`Genesis is level ${L}`, 'Everyone earns more now.', 4);
  } else playSound('goal');
  publish();
  save();
  return true;
}
/* your part of the reward, today or the day after */
function dayTick(dt) {
  if ((dayT -= dt) > 0) return;
  dayT = 1;
  orderAlone();
  likePay();
  const o = OD.o;
  if (!o) return;
  const d = o.done && o.mine >= SHARE && (G.od || 0) < o.d ? o.d : OD.prev && (G.od || 0) < OD.prev.d ? OD.prev.d : 0;
  if (!d) return;
  G.od = d;
  const g = grant(60 * fl, 'for the Tower of Days');
  xp(80);
  entry(`tower floor ${OD.tower.n}`);
  playSound('tower');
  say('The tower grew by a floor', `You helped: ${g} SOLC for you.${d === o.d ? ' The next order comes at midnight UTC.' : ''}`, 5);
  save();
}
const orderLine = () => {
  const o = OD.o;
  return !o
    ? ''
    : o.done
      ? `Today's floor is done. ${o.c} ${o.c === 1 ? 'player' : 'players'} helped.`
      : `Today the tower needs ${RES[o.k].n}: ${Math.min(o.need, o.got)} of ${o.need}.`;
};
/* the goal of the day for somebody who has nothing else to do */
function dayGoal() {
  const o = OD.o;
  if (!o || o.done || o.mine >= SHARE) return null;
  return (
    getting({ [o.k]: SHARE }, "Today's order") || {
      s: `You have enough. Press Contribute for the Tower of Days.`,
      day: 1,
    }
  );
}
const orderCard = () => {
  const o = OD.o;
  if (!o) return [];
  return [
    el(
      'div',
      { class: 'cd want' },
      el('b', {}, `Today: ${RES[o.k].n} for floor ${OD.tower.n + (o.done ? 0 : 1)}`),
      el(
        'em',
        {},
        `${orderLine()} ${o.mine >= SHARE ? `You gave ${o.mine}, so the reward is yours too.` : `Give at least ${SHARE} to share the reward.`}`,
      ),
      el('div', { class: 'barr' }, el('i', { style: `width:${Math.min(100, Math.max(2, (o.got / o.need) * 100))}%` })),
      el(
        'div',
        { class: 'two', style: 'margin-top:10px' },
        ...[10, 50].map(n =>
          btn(`Give ${n} ${RES[o.k].n}`, () => give(o.k, n) && (drawSoc(), gave()), G.res[o.k] < n, n === 10 ? 'go' : ''),
        ),
      ),
    ),
  ];
};
/* the card you gave to glows for a moment. The page has just been drawn anew */
const gave = () => {
  const c = $('socB').querySelector('.cd.want');
  if (c) yes(c);
};
function towerSheet() {
  const T1 = OD.tower;
  sheet('The Tower of Days', [
    para(`${T1.n || 'No'} ${T1.n === 1 ? 'floor' : 'floors'} so far. One for every day on which the players brought what Genesis needed.`),
    para(orderLine()),
    T1.last.length
      ? el(
          'ul',
          { class: 'notes' },
          ...T1.last
            .slice()
            .reverse()
            .map((f, i) =>
              el(
                'li',
                {},
                el('b', {}, `Floor ${T1.n - i} `),
                `${new Date(f.d * 864e5).toLocaleDateString('en', { timeZone: 'UTC', day: 'numeric', month: 'long' })}: ${num(f.n, 0, 1e6)} ${RES[f.k]?.n || ''} from ${num(f.c, 1, 1e5)} ${f.c === 1 ? 'player' : 'players'}. Most from ${(f.by || []).map(n => noLinks(str(n, 16))).join(', ')}.`,
              ),
            ),
        )
      : null,
    btn('Give something', () => social('give'), false, 'go'),
  ]);
}
function towerMesh(anim) {
  if (HERE.k !== 0 || !land[0]) return;
  if (towerG) {
    towerG.parent?.remove(towerG);
    towerG.traverse(o => o.geometry?.dispose());
  }
  for (const n of nodes)
    if (!n.dead && Math.hypot(n.x - TW.x, n.z - TW.z) < 5.5) {
      n.dead = true;
      plot(n);
    }
  const g = new T.Group(),
    b = new Batch(),
    K = kit(b, 21),
    n = OD.tower.n,
    h = n > 14 ? 25 / n : 1.8,
    y0 = 0.5,
    o = OD.o;
  b.of('concrete').box(0, -0.6, 0, 5.6, 1.1, 5.6, '#a39d91');
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h,
      w = i % 2 ? 3.9 : 4.1,
      wood = OD.tower.last.at(i - n)?.k === 'wood' || (i - n < -OD.tower.last.length && i % 2);
    b.of(wood ? 'boards' : 'brick').box(0, y, 0, w, h - 0.14, w, wood ? '#a07c54' : '#a5674d');
    b.of('concrete').box(0, y + h - 0.14, 0, w + 0.3, 0.14, w + 0.3, '#c6c1b5');
    if (h > 1.2)
      for (const s of [-1, 1])
        K.win('z', w / 2, s * 0.95, y + 0.42, 0.8, 0.95, { q: 1 }).win('x', w / 2, s * 0.95, y + 0.42, 0.8, 0.95, { q: 1 });
  }
  const top = y0 + n * h,
    p = o && !o.done ? Math.min(1, o.got / o.need) : 0;
  if (o && !o.done) {
    // the floor of today fills up inside its scaffold
    if (p > 0.02)
      b.of(o.k === 'wood' ? 'boards' : 'brick').box(0, top, 0, 3.8, Math.max(0.08, 1.7 * p), 3.8, o.k === 'wood' ? '#a07c54' : '#a5674d');
    b.of('metal');
    for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) b.cyl(x, top, z, 0.05, 0.05, 2.3, '#8a9194', 0, 8);
    for (const [x, z, w, d] of [
      [0, -2.2, 4.4, 0.08],
      [0, 2.2, 4.4, 0.08],
      [-2.2, 0, 0.08, 4.4],
      [2.2, 0, 0.08, 4.4],
    ])
      b.box(x, top + 1.1, z, w, 0.08, d, '#8a9194').box(x, top + 2.2, z, w, 0.08, d, '#8a9194');
  } else b.of('light').ball(0, top + 0.5, 0, 0.35, '#9dff7a', 2.4, 2);
  const s = sign('TOWER OF DAYS', 4.2, 0.9, 0, 0, '#12251d');
  s.position.set(0, 1.15, 3.35);
  b.of('metal').box(-1.9, -0.2, 3.25, 0.1, 1.8, 0.1, '#39413f').box(1.9, -0.2, 3.25, 0.1, 1.8, 0.1, '#39413f');
  g.add(b.mesh(0), s);
  g.position.copy(TW);
  land[0].add(g);
  towerG = g;
  if (anim) {
    burst(V(TW.x, top + 1, TW.z), 60, [GR, YE, CY, '#fff'], 10);
    playSound('tower');
  }
}

/* ================= Votes for cities: one for each city and week ================= */
const likesOf = p => (p?.li && p.li[0] === weekNow() ? p.li[1] : 0),
  myLikes = () => likesOf(N.all.get(N.uid)),
  votedFor = id => G.lk?.w === weekNow() && G.lk.d.includes(id),
  topNow = id => OD.top?.id === id;
async function vote4(p) {
  const r = await window.__ask('like', { id: p.id });
  if (r.err && !/already voted/.test(r.err)) return nope('No vote yet', r.err, 3);
  if (G.lk?.w !== weekNow()) G.lk = { w: weekNow(), d: [] };
  G.lk.d.push(p.id);
  if (!r.err) {
    xp(15);
    sfx.coin(5);
    burst(P.p.clone().add(V(0, 2.5, 0)), 26, [PK, YE, '#fff'], 7);
    say(`Your vote is for ${p.n}`, 'You can vote for every city once a week.', 3.5);
  }
  save();
  if (!$('soc').hidden) drawSoc();
}
/* five SOLC for the owner, for every vote */
function likePay() {
  const w = weekNow(),
    n = myLikes();
  if (G.li?.[0] !== w) G.li = [w, 0];
  if (n <= G.li[1]) return;
  const k = n - G.li[1],
    g = grant(5 * k, 'for votes');
  G.li[1] = n;
  AW.votes += k;
  save();
  if (AW.done) say(k === 1 ? 'Somebody voted for your city' : `${k} players voted for your city`, `${g} SOLC for you.`, 4);
}
function bestTab(B) {
  const L = others()
      .map(p => [p, likesOf(p)])
      .concat(G.b.length ? [[{ id: me1(), n: G.name, k: G.k, pop: city.pop, me: 1 }, myLikes()]] : [])
      .sort((a, b) => b[1] - a[1] || b[0].pop - a[0].pop),
    top = OD.top && (OD.top.id === N.uid ? { n: G.name } : N.all.get(OD.top.id));
  B.replaceChildren(
    el('p', {}, 'Visit a city and vote for it. You have one vote a week for each city, and its owner gets 5 SOLC.'),
    ...(top
      ? [
          el(
            'div',
            { class: 'cd want' },
            el('b', {}, `City of the week: ${top.n}`),
            el('em', {}, `First of last week, with ${OD.top.n} votes.`),
          ),
        ]
      : []),
    el(
      'div',
      { class: 'cols' },
      ...L.slice(0, 40).map(([p, n], i) =>
        el(
          'div',
          { class: 'cd' + (p.me ? ' want' : '') },
          el('b', {}, `${i + 1}. ${p.n}`),
          el('em', {}, `${n} ${n === 1 ? 'vote' : 'votes'} this week. ${p.pop} people on block ${p.k}.`),
          ...(p.me ? [] : [btn(votedFor(p.id) ? 'Visit again' : 'Visit and vote', () => go(p.k))]),
        ),
      ),
    ),
  );
}
