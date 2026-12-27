/* ================= The lost paper =================
   In November 2017 Anatoly Yakovenko wrote down how to build a clock out of hashes. On every block the wind has spread
   four pages of it. Each page tells one idea, and where the next one lies. The words here are ours: the paper itself
   is at solana.com/solana-whitepaper.pdf. */
const PAGES = [
    [
      'Page 1: the question',
      'Computers that do not trust each other cannot agree on what time it is. So every message has to be discussed: did it come before the other one, or after?',
      'Next: where the wind works for its bread.',
    ],
    [
      'Page 2: the loop',
      'Take a hash. Hash it again. And again. Nobody can jump ahead, because each step needs the one before. The number of steps is time that has really passed.',
      'Next: where something slow was carved in stone.',
    ],
    [
      'Page 3: the photograph',
      'Mix an event into the loop, for example the hash of a photo. Now everybody can see that it existed before the next hash, and after the last one.',
      'Next: at the feet of whoever looks furthest.',
    ],
    [
      'Page 4: many eyes',
      'Making the row takes one computer and patience. Checking it can be cut into pieces and done by many at once. That is why it is fast to verify.',
      '',
    ],
  ],
  PGE = { m: null, i: -1, p: V(), told: 0, x: 0 },
  paperDone = () => (G.pg || 0) >= PAGES.length;
function pagePlace() {
  PGE.m?.parent?.remove(PGE.m);
  PGE.m = null;
  PGE.told = 0;
  if (paperDone() || !HERE.k || !land[0]) return;
  const i = (PGE.i = G.pg || 0),
    q = k => POI.find(p => p.k === k),
    mill = q('mill'),
    snail = q('snail'),
    tw = q('tower'),
    // the first one lies at the river bank, where nobody can build
    [x, z] =
      i === 0
        ? [riverX(-26) - 10.4, -26]
        : i === 1
          ? [mill.x - 1.2, mill.z + 4.1]
          : i === 2
            ? [snail.x + 3.4, snail.z + 3.4]
            : [tw.x + 2.9, tw.z + 1.2];
  PGE.p.set(x, Math.max(0, height(x, z)), z);
  const b = new Batch().of('cotton');
  const g = new T.PlaneGeometry(0.62, 0.84, 8, 8),
    a = g.attributes.position;
  for (let n = 0; n < a.count; n++) a.setZ(n, 0.07 * Math.sin(a.getX(n) * 6) + 0.05 * Math.cos(a.getY(n) * 5));
  g.computeVertexNormals();
  const h = g.clone(),
    r = h.index.array;
  for (let n = 0; n < r.length; n += 3) [r[n], r[n + 1]] = [r[n + 1], r[n]];
  for (let n = 0; n < h.attributes.normal.array.length; n++) h.attributes.normal.array[n] *= -1;
  b.add(g, 0, 0, 0, '#f3ead0').add(h, 0, 0, 0, '#e4d8b8');
  for (let n = 0; n < 7; n++)
    b.of('leather').box(-0.04 + (n % 3) * 0.02, 0.26 - n * 0.085, 0.062, 0.4 - (n % 3) * 0.07, 0.014, 0.004, '#4a4436');
  PGE.m = b.mesh(0);
  PGE.m.castShadow = true;
  land[0].add(PGE.m);
  LT0.push([x, PGE.p.y + 1.2, z, 4.5, '#ffe49a', 0.9]);
}
function pageTick(dt) {
  const L = PGE;
  if (!L.m || IN) return;
  // it hangs in the air and turns a little with the wind, as if it waited for somebody
  L.m.position.set(L.p.x, L.p.y + 1.15 + 0.14 * Math.sin(t * 1.7), L.p.z);
  L.m.rotation.set(0.25 * Math.sin(t * 1.3), WIND.a + 0.6 * Math.sin(t * 0.8), 0.2 * Math.sin(t * 1.9));
  const d = Math.hypot(L.p.x - P.p.x, L.p.z - P.p.z);
  if (d < 40 && (L.x -= dt) < 0) {
    L.x = 0.35;
    if (few(1, L.p.x, L.p.z, 45))
      mote(BIT.spark, L.p.x + rand(-0.4, 0.4), L.p.y + rand(0.7, 1.7), L.p.z + rand(-0.4, 0.4), 0, 0.4, 0, 0.3, '#ffe49a', 1, 0.9, 7);
  }
  if (d < 20 && !L.told && wait <= 0 && !RC.on) {
    L.told = 1;
    playSound('page', L.p);
    say('A page of paper', 'It flutters in the wind, close to you.', 3);
  }
  if (d > 1.9 || fly()) return;
  L.m.parent?.remove(L.m);
  L.m = null;
  const i = (G.pg = (G.pg || 0) + 1) - 1,
    [n, x, clue] = PAGES[i],
    all = paperDone(),
    g = grant(all ? 60 : 12, all ? 'for the lost paper' : 'for a page');
  xp(all ? 120 : 25);
  entry(`page ${i + 1}`);
  craftFx(P.p);
  playSound(all ? 'tower' : 'goal');
  save();
  sheet(n, [
    para(x),
    all
      ? para('You have all four pages. The Paper scroll and the Hash ring wait for you under Look.')
      : el('div', { class: 'cd want' }, el('b', {}, clue)),
    fineP(`Page ${i + 1} of ${PAGES.length}. ${g} SOLC for you.`),
    all ? btn('Read the whole paper', paperSheet, false, 'go') : btn('Keep it', shutAll, false, 'go'),
  ]);
  pagePlace();
}
/* ---------- the paper as something to try: a small clock of hashes ---------- */
const DEMO = { on: 0, n: 0, h: '', L: [], bad: -1 };
function paperSheet() {
  Object.assign(DEMO, { on: 0, n: 0, h: sha('Classic City'), L: [['start', 0, sha('Classic City')]], bad: -1 });
  const num1 = el('b', {}, '0'),
    hx = el('code', {}, DEMO.h.slice(0, 32)),
    list = el('ul', { class: 'notes' }),
    out = el('p', { class: 'fine' }, 'Start the clock and watch it count.'),
    who = el('input', { maxLength: 24, placeholder: 'Something that happened', autocomplete: 'off' }),
    show1 = () =>
      list.replaceChildren(
        ...DEMO.L.slice(-5).map(([w, n, h], i) => el('li', {}, el('b', {}, `${n.toLocaleString('en')} `), `${w} · ${h.slice(0, 12)}…`)),
      ),
    run = btn(
      'Start the clock',
      () => {
        DEMO.on = DEMO.on ? 0 : 1;
        run.textContent = DEMO.on ? 'Stop' : 'Go on';
        turn();
      },
      false,
      'go',
    ),
    turn = () => {
      if (!DEMO.on || !list.isConnected || $('ins').hidden) return void (DEMO.on = 0);
      for (let i = 0; i < 60; i++) DEMO.h = sha(DEMO.h);
      DEMO.n += 60;
      put(num1, DEMO.n.toLocaleString('en'));
      put(hx, DEMO.h.slice(0, 32));
      requestAnimationFrame(turn);
    };
  who.onkeydown = e => e.stopPropagation();
  show1();
  sheet('Proof of History', [
    el(
      'p',
      { class: 'fine' },
      'After “Solana: A new architecture for a high performance blockchain”, Anatoly Yakovenko, 2017. Told in our own words.',
    ),
    ...PAGES.map(([n, x]) =>
      el('div', { class: 'cd les' }, el('b', {}, n.replace(/^Page \d: t/, 'T').replace(/^Page \d: m/, 'M')), el('em', {}, x)),
    ),
    el('h3', {}, 'Try it: a clock made of SHA-256'),
    el('div', { class: 'cd' }, num1, el('em', {}, hx)),
    el(
      'div',
      { class: 'form' },
      who,
      btn('Put it into the clock', () => {
        const w = noLinks(str(who.value, 24)).trim() || 'something happened';
        DEMO.h = sha(DEMO.h + sha(w));
        DEMO.n++;
        DEMO.L.push([w, DEMO.n, DEMO.h]);
        who.value = '';
        put(out, `Everybody can see now: “${w}” came before hash ${(DEMO.n + 1).toLocaleString('en')}.`);
        playSound('coin1');
        show1();
      }),
    ),
    list,
    el(
      'div',
      { class: 'btns' },
      run,
      btn('Check it', () => {
        // the honest way: do it all again
        let h = DEMO.L[0][2],
          n = 0,
          ok = true;
        const t0 = performance.now();
        for (const [w, at1, was] of DEMO.L.slice(1)) {
          while (n < at1 - 1) ((h = sha(h)), n++);
          h = sha(h + sha(w));
          n++;
          if (h !== was) {
            ok = false;
            break;
          }
        }
        playSound(ok ? 'goal' : 'error');
        put(
          out,
          ok
            ? `Correct. ${n.toLocaleString('en')} hashes checked again in ${Math.max(1, Math.round(performance.now() - t0))} ms on one core. With more cores it is faster.`
            : `Caught. The row breaks at hash ${n.toLocaleString('en')}: somebody changed the past.`,
        );
      }),
      btn('Put messages in order', orderGame),
      btn('Try to cheat', () => {
        const q = DEMO.L[1];
        if (!q) return put(out, 'Put something into the clock first. Then try to change it.');
        q[0] = q[0].endsWith('!') ? q[0] + '!' : q[0] + '!';
        put(out, 'You changed an old entry a little. Now press “Check it”.');
        show1();
      }),
    ),
    out,
    el(
      'p',
      { class: 'fine' },
      'The original: ',
      el('a', { href: 'https://solana.com/solana-whitepaper.pdf', target: '_blank', rel: 'noopener' }, 'solana.com/solana-whitepaper.pdf'),
    ),
  ]);
}

/* ================= Small secrets ================= */
/* two coffees and a beer: he tells the story himself */
const FOUR = { t: 0 };
function secondCup() {
  sheet('Two coffees', [
    para('That was your second one today. The barista looks at the clock, then at you.'),
    para('“There is a man who had two coffees and a beer once. He did not sleep that night.”'),
    btn(
      'And a beer, please',
      () => {
        shutAll();
        FOUR.t = 45;
        leaveB();
        const first = once('four');
        setTimeout(() => {
          say('Four in the morning', 'What if a hash is a clock?', 5);
          playSound('tower');
          if (first) xp(20);
          if (!G.aha) {
            G.aha = 1;
            entry('four in the morning');
            save();
          }
        }, 900);
      },
      false,
      'go',
    ),
    btn('Just the bill', shutAll),
    fineP('Anatoly Yakovenko tells it like this: two coffees, a beer, and at four in the morning he had the idea of Proof of History.'),
  ]);
}
/* words that do something when you say them. Only you see it */
const SPELLS = {
  gm: () => {
    say('gm', 'Every slot starts with one.', 2.4);
    for (let i = 0; i < 3; i++) burst(A.set(P.p.x, P.p.y + 2.4, P.p.z), 14, ['#ffd24a', '#fff2b0'], 6, BIT.spark, 0.4);
  },
  toly: () =>
    say(
      'He is not here',
      paperDone() ? 'But you have his paper.' : 'But his paper is. Four pages, and the first one lies at the river.',
      4,
    ),
  '400ms': () => {
    say('0.4 seconds', 'That was one slot.', 1.4);
    craftFx(P.p);
  },
  loom: () => say('Loom', 'That was the first name. Another project had almost the same one.', 3.4),
  wen: () => say('Now', 'And in 0.4 seconds again.', 2.4),
  sha256: () => sheet('SHA-256', [para('Of your name:'), el('p', {}, el('code', { style: 'overflow-wrap:anywhere' }, sha(G.name)))]),
};
const spell = x => SPELLS[x.toLowerCase().replace(/[^a-z0-9]/g, '')]?.();
/* ---------- a bottle that the river brings, again and again ---------- */
const NOTES = [
    'A lamport is the smallest piece of a SOL, a billionth. It has its name from Leslie Lamport, who thought about clocks in networks in 1978.',
    'An epoch on Solana has 432,000 slots. After it, the leaders are drawn anew.',
    'Turbine, Gulf Stream and Sealevel: many parts of Solana have names from wind and water. Three of its builders surfed at Solana Beach.',
    'Block zero of Solana was made in March 2020. Somebody had to start counting.',
    'One leader, four slots, 1.6 seconds. Use them well.',
    'If you can read this, the current was kind. Hash it and send it on.',
    'The validator that found this bottle voted for it. Two thirds agreed. It is final.',
    'SHA-256 always gives 64 letters and numbers, for one word and for a whole library.',
  ],
  BOT = { m: null, x: 0, z: 0, y: 0, a: 0, k: -1 };
function bottle(dt) {
  const B = BOT;
  if (!B.m) {
    const b = new Batch();
    b.of('glass')
      .add(new T.CylinderGeometry(0.15, 0.15, 0.42, 18), 0, 0, 0, '#7fd0a0')
      .add(new T.CylinderGeometry(0.055, 0.15, 0.16, 18), 0, 0.29, 0, '#7fd0a0')
      .add(new T.CylinderGeometry(0.055, 0.055, 0.14, 14), 0, 0.43, 0, '#7fd0a0')
      .of('boards')
      .cyl(0, 0.47, 0, 0.05, 0.045, 0.1, '#b08a5c', 0, 12)
      .of('cotton')
      .add(new T.CylinderGeometry(0.06, 0.06, 0.3, 12), 0.02, -0.02, 0, '#f3ead0', 0, 0, 0, 0.15);
    B.m = b.mesh(0);
    scene.add(B.m);
  }
  if (B.k !== F.i) {
    // it starts a little way up the river
    B.k = F.i;
    B.z = 58 * F.mz;
    B.x = riverX(B.z) + 1.5;
  }
  const [cx, cz] = current(B.x, B.z);
  B.x += (cx * 0.8 + (riverX(B.z) + 2.2 * Math.sin(t * 0.17) - B.x) * 0.25 + WIND.x * 0.02) * dt;
  B.z += cz * 0.8 * dt;
  if (B.z * F.mz < -100) B.k = -1;
  B.a += dt * 0.35;
  B.m.visible = G.bo2 !== wDay() + ':' + HERE.k && Math.hypot(B.x - look.x, B.z - look.z) < 90;
  if (!B.m.visible) return;
  B.m.position.set(B.x, -1.02 + 0.06 * Math.sin(t * 1.9 + B.x), B.z);
  B.m.rotation.set(1.15 + 0.16 * Math.sin(t * 1.5), B.a, 0.14 * Math.sin(t * 1.1), 'YXZ');
  if (Math.random() < dt * 0.7) ripple(B.x, B.z, 0.9, 0.4);
}
const bottleNear = () => BOT.m?.visible && Math.hypot(BOT.x - P.p.x, BOT.z - P.p.z) < (swims() ? 2.6 : 7.5) && !fly();
function openBottle() {
  G.bo2 = wDay() + ':' + HERE.k;
  G.bn = ((G.bn ?? -1) + 1) % NOTES.length;
  BOT.m.visible = false;
  xp(6);
  dropFx(BOT.x, BOT.z, 0.8, 10, 2.6);
  playSound('page');
  save();
  sheet('A message in a bottle', [para(NOTES[G.bn]), btn('Throw it back', () => (shutAll(), splash(BOT.x, BOT.z, 0.6)), false, 'go')]);
}
/* ---------- somebody surfs out there, day after day. Solana Beach is where the name comes from ---------- */
const SURF = { g: null, b: null, a: 0, s: {} };
function surfer(dt) {
  const S = SURF,
    far = Math.hypot(look.x + 150, look.z) > 95 || F.b.n === 'Snowfield';
  if (!S.g) {
    if (far || LATER.length) return;
    S.g = avatar([1, 6, 2, 5, 9, 0, 6, 0, 0, 0, 0, 0], 1.5);
    const b = new Batch();
    b.of('paint')
      .add(new T.SphereGeometry(1, 28, 16).scale(0.29, 0.05, 1.25), 0, 0, 0, '#f1ead8')
      .add(new T.SphereGeometry(1, 24, 12).scale(0.06, 0.054, 1.22), 0, 0, 0, '#1f9a3a');
    S.b = b.mesh('body');
    S.b.castShadow = true;
    scene.add(S.g, S.b);
  }
  S.g.visible = S.b.visible = !far && play && !IN;
  if (!S.g.visible) return;
  // along the coast, up the face of the wave and down again
  S.a += dt * 0.16;
  const z = 46 * Math.sin(S.a),
    dir = Math.cos(S.a) > 0 ? 0 : Math.PI,
    carve = Math.sin(t * 1.3) * 0.55,
    x = -176 + 2.4 * Math.sin(t * 0.65),
    y = -0.9 + 0.22 * Math.sin(t * 1.3 + 0.8),
    v = 46 * 0.16 * Math.abs(Math.cos(S.a));
  S.b.position.set(x, y, z);
  S.b.rotation.set(-0.1 + 0.1 * Math.sin(t * 1.3), dir + carve * 0.5, -carve * 0.4, 'YXZ');
  S.g.position.set(x, y + 0.04, z);
  S.g.rotation.set(0, dir + carve * 0.5 + 1.25, 0);
  const near2 = Math.hypot(P.p.x - x, P.p.z - z) < 34;
  rig(S.g, { v: 0, act: near2 && Math.sin(t * 0.5) > 0 ? 'hello' : '', T: (t * 1) % 2, lean: carve }, dt);
  S.g.position.y -= 0.08;
  if (v > 2) {
    const s = dir ? -1 : 1;
    for (let i = few(dt * 40, x, z, 95); i-- > 0;)
      mote(
        BIT.drop,
        x + rand(-0.3, 0.3),
        y,
        z - s * 1.2,
        rand(-1.4, 1.4),
        rand(1, 2.6),
        -s * rand(0.5, 2),
        rand(0.12, 0.26),
        '#eaf7fb',
        0.9,
        0.9,
        0,
        -0.98,
      );
    if (Math.random() < dt * 5) ripple(x, z - s * 1.4, 2.4, 0.7);
  }
}
