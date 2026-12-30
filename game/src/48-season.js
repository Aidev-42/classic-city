/* ================= The season: a reason to come back =================
   One week, points for every day you play. The server counts, this page only shows it. The first three of a week get
   a badge for their clothes. Nothing here has a value. */
const SE = { m: null, off: 0, wait: 20, sum: -1, week: 0, told: 0, boom: 0 },
  SEB = { x: 2.6, z: -15.5 };
let seasonG = null,
  seasonKey = '';
const seNow = () => Date.now() + SE.off,
  inTime = ms => {
    const m = Math.max(1, Math.round(ms / 60000)),
      h = Math.round(m / 60);
    return m < 90 ? `${m} minutes` : h < 48 ? `${h} hours` : `${Math.floor(h / 24)} days`;
  },
  meetOn = () => !!SE.m && seNow() >= SE.m.meet[0] && seNow() < SE.m.meet[1];
function seasonIn(m) {
  if (!isO(m?.me) || !Array.isArray(m.top) || !Array.isArray(m.meet)) return;
  const a = SE.m,
    me = m.me;
  SE.m = m;
  SE.off = num(m.now, 0, 1e14) - Date.now();
  if (a && a.w === m.w && me.sum > a.me.sum && !RC.on) {
    const day = me.days > a.me.days;
    setTimeout(
      () =>
        say(
          `${me.sum - a.me.sum} season points`,
          day
            ? `Day ${me.days} of play this week. Come back tomorrow for the next one.`
            : `You are at place ${me.i + 1} of ${m.n} this week.`,
          3.5,
        ),
      2500,
    );
  }
  if (a && a.w !== m.w) say('A new season begins', 'Everybody starts at zero. See it under Together.', 5);
  if (HERE.k === 0 && land[0]) seasonBoard();
  if (!$('soc').hidden && tab === 'season') drawSoc();
}
addEventListener('classic-season', e => seasonIn(e.detail));
if (window.__season) {
  SE.m = window.__season;
  SE.off = num(SE.m.now, 0, 1e14) - Date.now();
}
/* the meeting: a word ten minutes before, a word when it starts, and fireworks for everybody who came */
function seasonTick(dt) {
  if (!SE.m || (SE.wait -= dt) > 0) return;
  SE.wait = 1;
  if (paused || IN || RC.on || G.step < 10) return;
  const left = SE.m.meet[0] - seNow(),
    k = left > 0 && left < 600_000 ? 1 : meetOn() ? 2 : 0;
  if (k && SE.told !== SE.m.w * 3 + k) {
    SE.told = SE.m.w * 3 + k;
    say(
      k === 1 ? `Everybody meets on Genesis in ${inTime(left)}` : 'Everybody meets on Genesis now',
      'Be there for ten minutes: 30 season points.',
      6,
    );
  }
  if (k === 2 && HERE.k === 0 && (SE.boom -= 1) <= 0) {
    SE.boom = 14;
    for (let i = 0; i < 3; i++)
      setTimeout(
        () =>
          HERE.k === 0 &&
          burst(V((Math.random() - 0.5) * 26, 14 + Math.random() * 8, (Math.random() - 0.5) * 26), 46, [GR, YE, CY, PK, '#fff'], 11),
        i * 420,
      );
  }
}
/* ---------- the board on Genesis: how long it lasts and who leads ---------- */
function seasonBoard() {
  if (HERE.k !== 0 || !land[0] || !SE.m) return;
  const m = SE.m,
    left = m.end - seNow(),
    mid = m.top[0] ? `FIRST: ${(seName(m.top[0].id) || 'SOMEBODY').toUpperCase()}` : 'WHO IS FIRST?',
    low = `ENDS IN ${inTime(left).toUpperCase()}`,
    key = mid + low + land[0].uuid;
  if (seasonG?.parent && key === seasonKey) return;
  seasonKey = key;
  if (seasonG) {
    seasonG.parent?.remove(seasonG);
    seasonG.traverse(o => {
      o.geometry?.dispose();
      if (o.material?.map?.isCanvasTexture) (o.material.map.dispose(), o.material.dispose());
    });
  }
  const g = new T.Group(),
    b = new Batch(),
    { x, z } = SEB;
  b.of('metal')
    .box(x - 3, -0.3, z, 0.2, 5.4, 0.2, '#39413f')
    .box(x + 3, -0.3, z, 0.2, 5.4, 0.2, '#39413f')
    .box(x, 1.5, z, 6.3, 3.6, 0.16, '#1c2422')
    .box(x, 5.1, z + 0.12, 6.5, 0.12, 0.5, '#39413f');
  for (const i of [-2, 0, 2]) b.of('light').box(x + i, 5.02, z + 0.24, 0.5, 0.06, 0.16, '#ffe6b8', 2.2);
  for (const [s, y, w, h, c] of [
    ['THE SEASON', 4.4, 5.6, 0.95, '#12251d'],
    [mid, 3.3, 5.8, 1.05, '#1c5a2c'],
    [low, 2.2, 5.6, 0.8, '#12251d'],
  ]) {
    const q = sign(s, w, h, 0, 0, c);
    q.position.set(x, y, z + 0.1);
    g.add(q);
  }
  g.add(b.mesh(0));
  for (const n of nodes)
    if (!n.dead && Math.abs(n.x - x) < 5 && n.z > z - 3 && n.z < z + 8) {
      n.dead = true;
      plot(n);
    }
  land[0].add(g);
  seasonG = g;
}
/* ---------- the page ---------- */
const seName = id => (id === N.uid ? G.name || 'You' : others().find(p => p.id === id)?.n || '');
function seasonTab(B) {
  const m = SE.m;
  if (!m)
    return B.replaceChildren(
      el(
        'p',
        {},
        window.__server
          ? 'The game server does not answer right now. Your points are safe there.'
          : 'The season is part of the online version, where everybody plays in one world.',
      ),
    );
  const me = m.me,
    left = m.end - seNow(),
    names = ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'],
    today = Math.floor(seNow() / 864e5) - m.w * 7,
    met = meetOn();
  const over = seNow() >= m.meet[1],
    nextMeet = m.meet[0] + (over ? 6048e5 : 0) - seNow();
  const past = m.last
    .filter(isO)
    .map(q =>
      el(
        'li',
        {},
        el(
          'b',
          {},
          `Week until ${new Date((q.w + 1) * 6048e5).toLocaleDateString('en', { day: 'numeric', month: 'long', timeZone: 'UTC' })} `,
        ),
        (q.top || []).map((x, i) => `${i + 1}. ${noLinks(str(x.n, 16)) || 'Somebody'}, ${num(x.p, 0, 1e4)} points`).join(', ') + '.',
      ),
    );
  B.replaceChildren(
    el(
      'div',
      { class: 'cd want' },
      el(
        'b',
        {},
        me.i < 0 ? 'You have no points yet this week' : `Place ${me.i + 1} of ${m.n} with ${me.sum} ${me.sum === 1 ? 'point' : 'points'}`,
      ),
      el(
        'em',
        {},
        `${me.i > 0 && me.next ? `${me.next.p + 1} more and you pass ${noLinks(str(me.next.n, 16)) || 'the next one'}. ` : ''}The week ends in ${inTime(left)}.`,
      ),
      el(
        'div',
        { class: 'sdays' },
        ...me.week.map((v, i) => el('span', { class: (v ? 'on ' : '') + (i === today ? 'now' : '') }, names[i], el('i', {}, v ? '✓' : ''))),
      ),
    ),
    fineP(`${weekColors()} colors this week. The leaves and the grass follow the season.`),
    el('h3', {}, 'What gives points'),
    el(
      'ul',
      { class: 'gl' },
      goalRow('Play for 15 minutes today: 20 points', me.today[0], 15, me.today[0] >= 15),
      goalRow("Help with today's order: 15 points", OD.o?.mine || 0, SHARE, !!me.today[1], () => social('give')),
      goalRow('Finish a lap today: 10 points', 0, 1, !!me.today[2], () => social('race')),
      goalRow(
        met
          ? 'The meeting is now! Be on Genesis for 10 minutes: 30 points'
          : `Meet everybody on Genesis, Sunday 20:00 UTC, in ${inTime(nextMeet)}: 30 points`,
        me.met,
        10,
        me.met >= 10,
        met && HERE.k ? () => go(0) : null,
      ),
      goalRow('Check ten minutes of the Long Clock today: 10 points', 0, 1, !!me.today[3], clockSheet),
      goalRow('Votes for your city: 5 points each, up to 50', me.vote / 5, 10, me.vote >= 50),
      goalRow('Be one of the five fastest of the week: 60, 40, 25, 15 or 10 points', 0, 1, me.fast > 0, () => social('race')),
    ),
    el(
      'p',
      { class: 'fine' },
      'How rich or how big your city is does not matter here. The first three of a week can wear the Season badge.',
    ),
    el('h3', {}, 'This week'),
    el(
      'ol',
      { class: 'lb' },
      ...m.top
        .filter(q => seName(q.id))
        .map((q, i) => {
          const p = others().find(o => o.id === q.id);
          return el(
            'li',
            { class: (q.id === N.uid ? 'on ' : '') + (i < 3 ? 'top' : '') },
            el('i', {}, String(i + 1)),
            el('b', {}, seName(q.id)),
            el('span', {}, `${num(q.p, 0, 1e4)} · ${num(q.d, 0, 7)} ${q.d === 1 ? 'day' : 'days'}`),
            p ? btn('See', () => citySheet(p)) : el('small', {}, 'You'),
          );
        }),
    ),
    ...(past.length ? [el('h3', {}, 'Past weeks'), el('ul', { class: 'notes' }, ...past)] : []),
  );
}
const seasonLine = () =>
  !SE.m
    ? ''
    : `The season ends in ${inTime(SE.m.end - seNow())}. ${SE.m.me.i < 0 ? 'Fifteen minutes of play give you the first points.' : `You are at place ${SE.m.me.i + 1} of ${SE.m.n}.`}`;
