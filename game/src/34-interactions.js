/* ================= One key for everything: what can you do right here? ================= */
let near1 = null,
  actT = 0,
  SIT = null,
  coffee = 0;
const seats = () => {
  const o = [];
  if (HERE.k)
    for (let q = 0; q < 4; q++) {
      const a = q * 1.571;
      o.push([Math.sin(a) * 4.6, Math.cos(a) * 4.6, a + Math.PI]);
    }
  for (const b of cur)
    if (b.g?.[0] && !(b.t > 0)) {
      if (b.id === 'park') o.push([b.x + 1.5, b.z + 2.55, 0], [b.x - 2.1, b.z + 0.55, 0]);
      if (b.id === 'lamp') o.push([b.x, b.z + 2.2, 0]);
      if (b.id === 'garden') o.push([b.x, b.z - 3.05, 0]);
    }
  return o;
};
const shore = () => {
  if (fly() || G.ride) return 0;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785,
      h = height(P.p.x + Math.sin(a) * 3, P.p.z + Math.cos(a) * 3);
    if (h < -1.4) return a || 0.001;
  }
  return 0;
};
function findAct() {
  const o = [],
    p = P.p,
    add = (d, r, n, f, s = 0, at = null) => {
      if (d < r) o.push([d - s, n, f, at]); // at: what gets the ring, with its size
    };
  if (IN) {
    const q = IN.p,
      b = IN.b;
    for (const w of IN.ppl) add(Math.hypot(w.x - q.x, w.z - q.z), 1.7, `Talk to ${w.n}`, () => talkIn(w), 0.3);
    for (const [x, z, n] of IN.use) add(Math.hypot(x - q.x, z - q.z), 1.35, n, () => useIn(n, b), 0.2);
    add(Math.hypot(IN.W1 - 1.2 - q.x, IN.D1 - 0.4 - q.z), 1, 'Go outside', leaveB);
    return o.sort((a, b) => a[0] - b[0])[0] || null;
  }
  if (SIT)
    return [
      0,
      'Stand up',
      () => {
        SIT = null;
      },
    ];
  if (RC.on)
    return RC.t > 1 || (RC.heat && RC.cd > 4)
      ? [
          0,
          RC.cd > 0 ? 'Leave the start' : 'Give up',
          () => (RC.run ? (RC.cd > 0 ? raceEnd('Another time, then.') : runDone()) : raceEnd('Race stopped.')),
        ]
      : null;
  if (G.ride === 'ship' || place1) return null;
  if (HU.near > 3) return [0, 'Dig here', dig];
  if (firstHouse()) return [0, 'Build your House here', quickHouse];
  if (!HERE.k) {
    add(Math.hypot(TRACK[0][0] - p.x, TRACK[0][1] - p.z), 8, 'Start the race', raceAsk, 9, {
      x: TRACK[0][0],
      z: TRACK[0][1],
      r: 5,
      h: 4.5,
    });
    add(Math.hypot(TW.x - p.x, TW.z - p.z), 6, 'Read the tower', towerSheet, 1, { x: TW.x, z: TW.z, r: 3.4, sq: 1, h: 3.4 });
    if (window.__server)
      add(Math.hypot(BOARD.x - p.x, BOARD.z - p.z), 4, 'Read the board', () => social('real'), 1, {
        x: BOARD.x,
        z: BOARD.z,
        r: 2.7,
        h: 4.4,
      });
  }
  if (P.hold) return [0, P.hold.K.round ? 'Throw the ball' : `Throw the ${P.hold.k}`, () => letGo(9.5 + Math.hypot(P.v.x, P.v.z) * 0.3)];
  if (bottleNear()) add(0, 1, 'Open the bottle', openBottle, 2, { x: BOT.x, z: BOT.z, r: 0.8, h: 0.4 });
  if (swims()) return o[0] || null;
  if (!G.ride) {
    const kb = nearB(1.55, b => b.K.round),
      cb = kb ? null : nearB(1.5, b => b.k === 'crate' || b.k === 'barrel' || b.k === 'cone');
    if (kb) add(0, 1, 'Kick the ball', () => shoot(kb), 0.9, { x: kb.p.x, z: kb.p.z, r: 0.75, h: 1.5 });
    if (cb) add(0.6, 1, `Pick up the ${cb.k}`, () => grab(cb), 0.4, { x: cb.p.x, z: cb.p.z, r: 0.95, h: cb.p.y + 1.3 });
    for (let i = 0; i < crowdN; i++) {
      const f = folk[i];
      add(Math.hypot(f.p.x - p.x, f.p.z - p.z), 1.9, `Talk to ${FN[i % FN.length]}`, () => talkOut(i), 1, { x: f.p.x, z: f.p.z, r: 0.85 });
    }
    for (const s of seats())
      add(
        Math.hypot(s[0] - p.x, s[1] - p.z),
        1.5,
        'Sit down',
        () => {
          SIT = s;
          G.sat = (G.sat || 0) + 1;
          tone(200, 0.1, 'triangle', 0.05);
        },
        0.6,
        { x: s[0], z: s[1], r: 0.9, h: 1.7 },
      );
    if (HERE.k) add(Math.hypot(p.x, p.z), 3.6, 'Toss a coin', toss, 0.3, { x: 0, z: 0, r: 2.7, h: 3.2 });
  }
  for (const b of cur)
    if (!(b.t > 0 && b.lv < 2) && b.id !== 'road') {
      const d = Math.max(Math.abs(b.x - p.x), Math.abs(b.z - p.z));
      if (goIn(b))
        add(d, 4.9, `Enter ${b.pj?.name || 'the ' + TYPE[b.id].n}`, () => enterB(b), G0?.enter === b ? 1 : -0.4, {
          x: b.x,
          z: b.z,
          r: 3.7,
          sq: 1,
          h: 3.6,
        });
      else if (OUT[b.id]) add(d, 4.4, OUT[b.id][0], () => OUT[b.id][1](b), -1.6, { x: b.x, z: b.z, r: 3.7, sq: 1, h: 3.2 });
    }
  if (!HERE.k)
    add(Math.hypot(BULLP.x - p.x, BULLP.z - p.z), 4.2, 'Say hello to the Classic Bull', bullHello, 0.6, {
      x: BULLP.x,
      z: BULLP.z,
      r: 1.9,
      h: 3,
    });
  if (!HERE.k)
    add(Math.hypot(DIS.gate.x - p.x, DIS.gate.z - p.z), 3.4, 'Read the sign', districtSheet, 0.4, {
      x: DIS.gate.x,
      z: DIS.gate.z,
      r: 3,
      h: 5.4,
    });
  if (HERE.k === 0 && LC.g) add(lcNear(), 6.6, 'The Long Clock', clockSheet, 0.5, { x: LCP.x, z: LCP.z, r: 4, h: 9 });
  if (HERE.k) add(postNear(), 2.6, 'Start a parcel run', runStart, 1.5, PO.at && { x: PO.at.x, z: PO.at.z, r: 1.1, h: 2 });
  for (const c of old)
    add(Math.max(Math.abs(c.x - p.x), Math.abs(c.z - p.z)), 4.6, 'Knock on the door', () => knock(c), -1, {
      x: c.x,
      z: c.z,
      r: 3.4,
      sq: 1,
      h: 3.6,
    });
  for (const q of POI)
    if (q.k !== 'whale' && G.poi.includes(q.id) && SPOT[q.k])
      add(Math.hypot(q.x - p.x, q.z - p.z), 6, SPOT[q.k][0], () => spotUse(q), -2, { x: q.x, z: q.z, r: 3.6, h: 4 });
  const a = o.length ? 0 : shore();
  if (a) add(0, 1, 'Go fishing', () => fish(a));
  return o.sort((a, b) => a[0] - b[0])[0] || null;
}
function act() {
  if (!play || paused || SK) return;
  near1 = findAct();
  if (near1) near1[2]();
}
const once = (k, n = 1) => {
  const d = wDay(),
    q = G.dd[k];
  return !q || q[0] !== d ? ((G.dd[k] = [d, 1]), true) : q[1] < n ? (q[1]++, true) : false;
};
const used = k => {
  const d = wDay();
  for (const q in G.dd) if (G.dd[q][0] !== d) delete G.dd[q];
  return G.dd[k]?.[1] || 0;
};
/* one sheet of paper for every talk and every desk */
function sheet(h, nodes, b) {
  shutAll();
  halt();
  $('ins').hidden = false;
  put($('insH'), h);
  $('insU').hidden = $('insR').hidden = true;
  $('insB').replaceChildren(...nodes.filter(Boolean));
  sheet.b = b;
}
const para = t => el('p', {}, t),
  fineP = t => el('p', { class: 'fine' }, t),
  pairs = L => el('div', { class: 'st' }, ...L.map(([a, v]) => el('div', {}, el('span', {}, a), el('b', {}, String(v)))));
/* a needle moves over a bar: stop it in the green part */
let SK = null;
function skill(h, n, cb) {
  shutAll();
  halt();
  SK = { n, i: 0, ok: 0, x: 0, d: 1, w: 0.24, z: rand(0.2, 0.7), cb, v: 0.75, t: 0 };
  put($('skH'), h);
  $('sk').hidden = false;
  $('skB').focus({ preventScroll: true });
  skDraw();
}
function skDraw() {
  $('skZ').style.left = (SK.z - SK.w / 2) * 100 + '%';
  $('skZ').style.width = SK.w * 100 + '%';
  $('skN').style.left = SK.x * 100 + '%';
  put($('skP'), `${SK.ok} of ${SK.n}`);
}
function skHit() {
  if (!SK || SK.t < 0.25) return;
  const ok = Math.abs(SK.x - SK.z) < SK.w / 2 + 0.012;
  if (ok) SK.ok++;
  tone(ok ? 660 + SK.ok * 110 : 180, 0.12, ok ? 'triangle' : 'square', 0.08);
  SK.i++;
  SK.t = 0.0;
  if (SK.i >= SK.n) {
    const q = SK;
    SK = null;
    $('sk').hidden = true;
    paused = false;
    document.activeElement?.blur();
    q.cb(q.ok);
    return;
  }
  SK.z = rand(0.18, 0.82);
  SK.w = Math.max(0.13, SK.w - 0.03);
  SK.v += 0.13;
  skDraw();
}
function skTick(dt) {
  if (!SK) return;
  SK.t += dt;
  SK.x += SK.d * SK.v * dt;
  if (SK.x > 1) {
    SK.x = 2 - SK.x;
    SK.d = -1;
  }
  if (SK.x < 0) {
    SK.x = -SK.x;
    SK.d = 1;
  }
  $('skN').style.left = SK.x * 100 + '%';
}

/* ---- outside ---- */
function toss() {
  if (G.res.solc < 1) return nope('Your purse is empty', 'Come back with one SOLC.', 2);
  if (!home()) return say('A fine fountain', 'Toss a coin in your own city: your people pick it up.', 3);
  G.res.solc -= 1;
  logged('solc', -1, 'into the fountain');
  G.hh += 1;
  burst(V(0, 2.4, 0), 14, [YE, '#dcecf0'], 4);
  sfx.coin(6);
  const n = used('toss');
  if (once('toss', 1)) {
    G.fm = Math.min(12, (G.fm || 0) + 3);
    G.fe = wDay();
    refresh();
    say('Plop', 'People like it. Mood +3 for today.', 2.6);
  } else say('Plop', n > 3 ? 'The children wait for the next one already.' : 'Somebody will pick it up tonight.', 2);
}
function shift(b) {
  skill(`A shift in the ${TYPE[b.id].n}`, 3, ok => {
    if (!ok) return nope('Not your day', 'Try again.', 2);
    b.bo = Math.min(300, (b.bo || 0) + 45 * ok);
    xp(4 * ok);
    tick('shift', 1);
    flT = 0;
    refresh();
    say('Good work', `The ${TYPE[b.id].n} works at double speed for ${Math.round(b.bo)} seconds.`, 3);
  });
}
const OUT = {
  park: [
    'Water the trees',
    b => {
      if (!once('water' + gk(b.i, b.j))) return nope('Still wet', 'Once a day is enough.', 2);
      G.fm = Math.min(12, (G.fm || 0) + 2);
      G.fe = wDay();
      refresh();
      burst(V(b.x, b.y + 2, b.z), 20, ['#bfe4ff', '#8fd06a'], 4);
      xp(4);
      say('The park is green', 'Mood +2 for today.', 2.4);
    },
  ],
  fountain: ['Toss a coin', toss],
  statue: ['Read the plate', () => say('The snail', 'Slow, steady, still here. One hash after the other.', 3.4)],
  farm: [
    'Harvest by hand',
    b =>
      skill('Harvest', 3, ok => {
        if (!ok) return nope('The stalks bend but do not break', 'Try again.', 2);
        const e = wDay();
        G.pan = { n: Math.min(40, (G.pan?.e === e ? G.pan.n : 0) + 4 * ok), e };
        b.bo = Math.min(300, (b.bo || 0) + 30 * ok);
        refresh();
        xp(3 * ok);
        say(`${4 * ok} more meals`, `Your pantry feeds ${G.pan.n} extra people today.`, 3);
      }),
  ],
  solar: [
    'Clean the panels',
    b => {
      if (!once('clean' + gk(b.i, b.j))) return say('They shine already', 'Come back tomorrow.', 2);
      xp(5);
      const g = grant(2, 'for clean panels');
      say('Spotless', `${g} SOLC for the work.`, 2);
    },
  ],
  play: [
    'Go down the slide',
    () => {
      once('slide') ? (xp(3), say('Wheee', 'Nobody is too old for this.', 2)) : say('Again', 'The children are waiting in line.', 1.8);
    },
  ],
  gate: [
    'Read the arch',
    () => say('Solana Classic', `You are on block ${HERE.k}. Slot ${wSlot().toLocaleString('en', { maximumFractionDigits: 0 })}.`, 3),
  ],
  turbine: [
    'Look at the wind',
    () =>
      say(
        `Wind: ${WIND.v.toFixed(1)} metres a second`,
        WIND.v > 4 ? 'A good day for the turbine. Hold on to your hat.' : 'A breeze. It is enough.',
        2.6,
      ),
  ],
  green: [
    'Pick some tomatoes',
    () => {
      if (!once('tomato')) return nope('Still green', 'Come back tomorrow.', 2);
      const e = wDay();
      G.pan = { n: Math.min(40, (G.pan?.e === e ? G.pan.n : 0) + 8), e };
      refresh();
      xp(4);
      say('8 more meals', `Your pantry feeds ${G.pan.n} extra people today.`, 2.6);
    },
  ],
  faucet: [
    'Fill your bottle',
    () => {
      if (!once('faucet')) return nope('One bottle a day', 'That is how a faucet stays open for everybody.', 3);
      const g = grant(8, 'from the Faucet');
      sfx.coin(4);
      say(`${g} SOLC`, 'From the reserve. Thin purses get more.', 3);
    },
  ],
  flag: [
    'Salute',
    () =>
      say(
        'Solana Classic',
        G.in && crewOf(G.in)
          ? `Your city flies it together with ${crewOf(G.in).n}.`
          : 'The clock on the flag stands at four in the morning, when it all started.',
        3,
      ),
  ],
  garden: [
    'Smell the flowers',
    () => {
      once('smell') ? (xp(3), say('Lavender', 'And a little rain.', 2)) : say('Lavender', 'Still.', 1.6);
    },
  ],
  lamp: [
    'Lean on the lamp',
    () => say(night > 0.5 ? 'Good evening' : 'Off duty', night > 0.5 ? 'The street is yours.' : 'It wakes up at dusk.', 2),
  ],
};
/* the old cottages: people of their own, open for barter */
function knock(c) {
  const id = `${HERE.k}:${Math.round(c.x)}:${Math.round(c.z)}`,
    r = seed((Math.abs(Math.round(c.x * 17 + c.z * 31) + wDay() * 7) % 99991) + 1);
  r();
  const nm = FN[Math.abs(Math.round(c.x * 3 + c.z * 5)) % FN.length],
    own = r() < 0.16 && !used('k' + id);
  if (own) return say(`${nm} is out`, 'Try another door.', 2);
  const ks = ['wood', 'stone', ...(G.tools.pick ? ['crystal'] : []), ...(G.step > 17 ? ['chips'] : [])],
    a = ks[(r() * ks.length) | 0];
  let b;
  do b = ['wood', 'stone', 'crystal', 'chips'][(r() * 4) | 0];
  while (b === a);
  const V1 = { wood: 1, stone: 1, crystal: 3, chips: 5 },
    n = a === 'wood' || a === 'stone' ? 10 + ((r() * 3) | 0) * 5 : 3 + ((r() * 3) | 0),
    m = Math.max(1, Math.round((n * V1[a] * (0.85 + r() * 0.5)) / V1[b])),
    done1 = used('k' + id);
  sheet(nm, [
    para(
      done1
        ? '"Nice doing business with you. Come back tomorrow."'
        : `"${['Who is there? Oh, it is you.', 'Good to see a face.', 'The kettle is on.', 'I heard hammers all day.'][(r() * 4) | 0]} I could use ${n} ${a}. I have ${m} ${b} to spare."`,
    ),
    done1
      ? null
      : el(
          'div',
          { class: 'btns' },
          btn(
            `Give ${n} ${a}, get ${m} ${b}`,
            () => {
              if (G.res[a] < n || !once('k' + id)) return;
              G.res[a] -= n;
              logged(a, -n, `to ${nm}`);
              gain1(b, m, `from ${nm}`);
              entry(`barter ${n} ${a} for ${m} ${b}`);
              xp(6);
              tick('trade', n);
              shutAll();
              say('Deal', `${m} ${b} from ${nm}.`, 2.4);
            },
            G.res[a] < n,
            'go',
          ),
        ),
    fineP('Cottages belong to nobody. Every day they look for something else.'),
  ]);
}
const SPOT = {
  geode: [
    'Chip off a crystal',
    q =>
      skill('Find the crack', 3, ok => {
        if (ok) gain1('crystal', ok + 1, 'from a geode');
        say(ok ? `${ok + 1} crystal` : 'It rings like a bell', ok ? 'The rest grows back by tomorrow.' : 'Nothing came off.', 2.4);
      }),
  ],
  servers: [
    'Search the racks',
    q =>
      skill('Pull out the good boards', 3, ok => {
        if (ok) gain1('chips', ok + 1, 'from old servers');
        say(ok ? `${ok + 1} chips` : 'Rust and dust', ok ? 'Still good after all these years.' : 'Try again tomorrow.', 2.4);
      }),
  ],
  mill: [
    'Grind some flour',
    q => {
      G.pan = { n: Math.min(40, (G.pan?.e === wDay() ? G.pan.n : 0) + 10), e: wDay() };
      refresh();
      say('A sack of flour', 'It feeds 10 extra people today.', 2.6);
    },
  ],
  tower: [
    'Climb up',
    q => {
      const sn = G.seen[HERE.k] || (G.seen[HERE.k] = []),
        a = Math.floor((q.x + HALF) / 10),
        b = Math.floor((q.z + HALF) / 10);
      for (let i = -9; i < 10; i++)
        for (let j = -9; j < 10; j++)
          if (i * i + j * j < 82 && a + i >= 0 && a + i < CELLS && b + j >= 0 && b + j < CELLS) {
            const k = (a + i) * CELLS + b + j;
            if (!sn.includes(k)) sn.push(k);
          }
      xp(5);
      say('What a view', 'The land around is on your map now.', 2.6);
    },
  ],
  light: [
    'Polish the lamp',
    q => {
      const g = grant(4, 'for the lamp');
      xp(4);
      say(`${g} SOLC`, 'The harbour master says thanks.', 2.4);
    },
  ],
  snail: [
    'Touch the shell',
    q => {
      xp(8);
      say('Cold and smooth', 'You feel in no hurry at all.', 2.6);
    },
  ],
  rocket: [
    'Knock on the hull',
    q => {
      xp(5);
      say('Hollow', 'It never flew. It is still the first.', 2.6);
    },
  ],
};
function spotUse(q) {
  if (!once('p' + q.id)) return nope('Not again today', 'Come back on the next day of the chain.', 2.4);
  SPOT[q.k][1](q);
}
function fish(a) {
  if (used('fish') >= 6) return nope('They stopped biting', 'Come back tomorrow.', 2.4);
  P.dir = a;
  gesture('');
  skill('Wait for the bite', 2, ok => {
    once('fish', 6);
    if (!ok) return nope('It got away', 'A big one, of course.', 2);
    const e = wDay();
    G.pan = { n: Math.min(40, (G.pan?.e === e ? G.pan.n : 0) + 3 * ok), e };
    let m = '';
    if (home() && G.hh >= 2 * ok) {
      G.hh -= 2 * ok;
      gain1('solc', 2 * ok, 'for your fish');
      m = ` Your people paid ${2 * ok} SOLC for it.`;
    }
    refresh();
    xp(4 * ok);
    tick('fish', 1);
    gesture('cheer');
    say(ok > 1 ? 'A fat perch' : 'A small roach', `It feeds ${3 * ok} people today.${m}`, 3);
  });
  SK.fish = true;
}

/* ---- people ---- */
const homeOf = i => {
  const h = homes().filter(done);
  return h.length ? h[i % h.length] : null;
};
function mind() {
  const c = city,
    o = [];
  if (c.pw < 1) o.push('The lights flicker again. We need more power.');
  if (!c.fed) o.push('Bread was gone before noon. Another farm would help.');
  if (FW) {
    const m = Object.entries(FW.miss)
      .filter(q => q[0] !== 'fee')
      .sort((a, b) => b[1] - a[1])[0];
    if (m && m[1] * 60 > 1.2)
      o.push(
        {
          food: 'I buy my food out of town. It is a long way.',
          shop: 'There is hardly a shop here. I spend my money elsewhere.',
          fun: 'Nothing to do in the evening. We take the road to other blocks.',
        }[m[0]] || 'Rent is due, as always.',
      );
  }
  if (c.mood < 50) o.push('Honestly? People are not happy here. A park would do wonders.');
  if (c.pop > 14 && c.busy < 0.5) o.push('Half of my street is looking for work.');
  if (NW.vals.length && NW.on < 2 / 3 - 1e-9) o.push('My payment has been hanging for minutes. Is the network down?');
  if (night > 0.6) o.push('Listen how quiet it is. Only the racks hum.');
  if (c.mood >= 75) o.push('I would not live anywhere else.', 'My sister wants to move here too.');
  o.push(
    'Every block has a leader. For four slots it is all theirs.',
    'I like the clock. It never forgets the order of things.',
    'The rent goes up, the wages go up. As long as it stays in town.',
  );
  return o;
}
const wants = () => [
  ...(G.step >= 5
    ? [
        ['wood', 10, 'to mend my fence'],
        ['stone', 8, 'for the garden wall'],
      ]
    : []),
  ...(G.tools.pick ? [['crystal', 2, 'for a lamp I am building']] : []),
  ...(G.step > 18 ? [['chips', 2, 'to repair my radio']] : []),
];
/* residents ask for things and pay out of their own purse */
function askTick(dt) {
  if (!home() || G.step < 5) return;
  if ((askTick.t = (askTick.t ?? 25) - dt) > 0) return;
  askTick.t = rand(45, 80);
  G.rq = G.rq.filter(q => at(q.i, q.j) && TYPE[at(q.i, q.j).id].pop);
  if (G.rq.length >= 3) return;
  const h = homes().filter(b => done(b) && !G.rq.some(q => q.i === b.i && q.j === b.j)),
    w = wants();
  if (!h.length || !w.length) return;
  const b = h[(Math.random() * h.length) | 0],
    [k, n, why] = w[(Math.random() * w.length) | 0];
  G.rq.push({
    i: b.i,
    j: b.j,
    k,
    n: n + (b.lv - 1) * (n > 4 ? 4 : 1),
    why,
    p: Math.round((n + (b.lv - 1) * (n > 4 ? 4 : 1)) * { wood: 1.7, stone: 1.8, crystal: 5, chips: 8 }[k]),
  });
  const nm = whoIs(b, 0);
  if (G.rqN < 3) say(`${nm} needs something`, `Go inside the ${TYPE[b.id].n} with the yellow light.`, 3.4);
}
const payOf = q => Math.min(q.p, Math.floor(G.hh * 0.6));
function give1(q) {
  if (G.res[q.k] < q.n) return;
  const p = payOf(q);
  G.res[q.k] -= q.n;
  G.hh -= p;
  logged(q.k, -q.n, 'to a resident');
  gain1('solc', p, 'from a resident');
  G.rq.splice(G.rq.indexOf(q), 1);
  G.rqN++;
  G.fm = Math.min(12, (G.fm || 0) + 2);
  G.fe = wDay();
  entry(`help ${q.n} ${q.k} for ${p}`);
  xp(18);
  tick('help', 1);
  sfx.build();
  refresh();
  shutAll();
  say('Thank you!', `${p} SOLC from their own purse, and a better mood in the street.`, 3.4);
}
function talkIn(w) {
  if (IN.b.pj) return projectSheet(IN.b.pj, null, w);
  const b = IN.b,
    q = w.role < 2 && home() ? G.rq.find(q => q.i === b.i && q.j === b.j) : null,
    L = home()
      ? mind()
      : ['Welcome! Not from here, are you?', `${guest?.n || 'The owner'} keeps this place in good order.`, 'Tell the others about us.'],
    line = L[(w.i * 3 + (talkIn.n = (talkIn.n || 0) + 1)) % L.length];
  if (!G.met) G.met = 0;
  G.met++;
  const role = ROLE[w.role];
  if (role === 'teacher') return lesson();
  const job = {
    shopkeeper:
      b.id === 'arena'
        ? 'The kiosk opens an hour before the game.'
        : 'Raise the prices and you earn more on each, but people grumble. Lower them and they stay in town.',
    foreman: 'Do a shift with us and everything here runs twice as fast for a while.',
    doctor: 'Rest, water, and no staring at the chart all night.',
    artist: 'Ten copies, not one more. That is what makes it an edition.',
    operator: NW.vals.length
      ? `${NW.vals.length} validators, ${Math.round(NW.on * 100)}% of the stake online. Below two thirds nothing gets final.`
      : 'As soon as you have a Validator, this gets busy.',
    cashier: 'The reserve helps thin purses first. That is why it never runs dry.',
    librarian: 'A fingerprint takes 64 letters. It proves a whole book and gives away none of it.',
    broker: 'x times y stays the same. Buy a lot and you pay for it.',
  }[role];
  sheet(`${w.n}, ${role}`, [
    para(`"${job && talkIn.n % 2 ? job : line}"`),
    q
      ? el(
          'div',
          { class: 'cd' },
          el('b', {}, `"Could you bring me ${q.n} ${RES[q.k].n} ${q.why}?"`),
          el(
            'em',
            {},
            `You have ${Math.floor(G.res[q.k])}. ${payOf(q) < q.p ? `They can pay ${payOf(q)} SOLC right now.` : `They pay ${q.p} SOLC.`}`,
          ),
          el(
            'div',
            { class: 'two' },
            btn(`Give ${q.n} ${RES[q.k].n}`, () => give1(q), G.res[q.k] < q.n, 'go'),
            btn('Not now', shutAll),
          ),
        )
      : null,
    TYPE[b.id].pop && home()
      ? pairs([
          ['People here', b.pop || 0],
          ['Rent', `${((b.rate || 0) * 60).toFixed(1)} SOLC a minute`],
          ['In the till', `${b.st.toFixed(1)} SOLC`],
          ['Comfort', `${b.co || 0} of 3`],
        ])
      : null,
  ]);
}
function talkOut(i) {
  G.met = (G.met || 0) + 1;
  const f = folk[i],
    h = homeOf(i),
    L = home() ? mind() : ['Just visiting?', 'Nice block, is it not?'];
  f.w = 3;
  f.t = f.p.clone();
  f.a = Math.atan2(P.p.x - f.p.x, P.p.z - f.p.z);
  const x = L[(i + Math.floor(t / 6)) % L.length];
  BUB = { i, x, t: 4.5 };
  tone(300 + (i % 7) * 40, 0.08, 'triangle', 0.05);
  const q = h && home() && G.rq.find(q => q.i === h.i && q.j === h.j);
  if (q) BUB.x = `We need ${q.n} ${RES[q.k].n} at home. Can you drop by?`;
  if (once('t' + i)) xp(2);
}
let BUB = null;

/* ---- inside: what each place does ---- */
function useIn(n, b) {
  if (b.pj) return projectSheet(b.pj);
  const mine = home();
  if (
    !mine &&
    ![
      'Order a coffee',
      'Trade',
      'Look at the blocks',
      'The real chain',
      'Take a lesson',
      'Read the paper',
      'Look at the relics',
      'Ask about the waves',
    ].includes(n)
  )
    return nope('Not your building', 'Only the owner can do this. Talk to the people.', 2.4);
  if (n === 'Workbench') return menu('craft');
  if (n === 'Work a shift' || n === 'Tune the machine') {
    if (b.off > 0) return restart(b, true);
    return shift(b);
  }
  if (n === 'Trade') return menu('trade');
  if (n === 'Lend to the pool') {
    menu('trade');
    $('cards').querySelector('.lp')?.scrollIntoView({ block: 'center' });
    return;
  }
  if (n === 'Watch the blocks' || n === 'Look at the blocks' || n === 'Traffic' || n === 'Gossip')
    return n === 'Traffic' || n === 'Gossip' ? inspect(b) : social('chain');
  if (n === 'The real chain' || n === 'Real wallet') return social('real');
  if (n === 'Prove it' || n === 'Read the ledger' || n === 'The hash engine')
    return n === 'Prove it' ? social('proof') : n === 'Read the ledger' ? panel() : inspect(b);
  if (n === 'Validator desk' || n === 'Send goods' || n === 'Your coin' || n === 'Output' || n === 'Stock') return inspect(b);
  if (n === 'Lock and unlock') return inspect(b);
  if (n === 'Money in town') return social('eco');
  if (n === 'City accounts') return booksSheet();
  if (n === 'Read the paper') {
    if (paperDone()) return paperSheet();
    const i = G.pg || 0;
    return sheet('The lost paper', [
      para(
        `In 2017 Anatoly Yakovenko wrote down how to make a clock out of hashes. The wind took it. ${i ? `You have ${i} of 4 pages.` : 'All four pages are still out there.'}`,
      ),
      el('div', { class: 'cd want' }, el('b', {}, i ? PAGES[i - 1][2] : 'The first page lies at the bank of the river.')),
      ...PAGES.slice(0, i).map(([a, b]) => el('div', { class: 'cd les' }, el('b', {}, a), el('em', {}, b))),
    ]);
  }
  if (n === 'Look at the relics') {
    const L = relicList();
    return sheet('Relics', L.length ? L : [para('The stands are still empty. Every block hides one relic behind an old house.')]);
  }
  if (n === 'Ask about the waves')
    return sheet('The waves', [
      para(RELICS[0][2]),
      para('“Go down to the west coast. Somebody is out there every day. Wave, and he waves back.”'),
    ]);
  if (n === 'Take a lesson') return lesson();
  if (n === 'Paint your wall') return openArt();
  if (n === 'Mint and collect') return social('art');
  if (n === 'Notary desk') return social('note');
  if (n === 'Your name') return nameSheet();
  if (n === 'Delegate') return delegSheet();
  if (n === 'Order a coffee') {
    if (G.res.solc < 3) return nope('3 SOLC', 'A coffee is not free, not even here.', 2);
    G.res.solc -= 3;
    logged('solc', -3, 'for a coffee');
    if (mine) b.st += 3;
    else if (guest) {
      const g = G.gift[guest.id] || (G.gift[guest.id] = {});
      g.solc = (g.solc || 0) + 3;
    }
    coffee = 90;
    once('cup', 99);
    if (used('cup') === 2) return secondCup();
    tone(520, 0.1, 'sine', 0.08);
    tone(620, 0.1, 'sine', 0.08, 0.1);
    return say('A strong one', `You walk faster for a while.${mine ? '' : ` ${guest?.n || 'The owner'} gets the 3 SOLC.`}`, 2.8);
  }
  if (n === 'Prices')
    return sheet('Prices', [
      para('What should things cost here?'),
      el(
        'div',
        { class: 'btns' },
        ...[
          [-1, 'Low'],
          [0, 'Fair'],
          [1, 'High'],
        ].map(([v, x]) =>
          btn(
            x,
            () => {
              b.pr = v;
              flT = 0;
              refresh();
              entry(`price ${b.id} ${v}`);
              useIn('Prices', b);
            },
            false,
            (b.pr || 0) === v ? 'go' : '',
          ),
        ),
      ),
      fineP(
        [
          'Low: more people buy here instead of out of town. Mood +2, a little less in this till.',
          'Fair: nobody complains.',
          'High: this till takes a bigger share, but fewer people buy here. Mood -3.',
        ][(b.pr || 0) + 1],
      ),
    ]);
  if (n === 'Renovate') {
    const l = b.co || 0,
      c = [
        { wood: 20, solc: 10 },
        { wood: 25, stone: 20, solc: 25 },
        { wood: 20, chips: 4, solc: 50 },
      ][l];
    return sheet('Renovate', [
      para(
        l >= 3
          ? 'It could not be nicer.'
          : ['A plant and a coat of paint.', 'Shelves and a screen on the wall.', 'A desk to work from home.'][l],
      ),
      pairs([
        ['Comfort', `${l} of 3`],
        ['Rent', `+${7 * l}%`],
      ]),
      c ? el('div', { class: 'cd', innerHTML: `<b>Comfort ${l + 1}</b><em>7% more rent and a better mood.</em><u>${costs(c)}</u>` }) : null,
      c
        ? el(
            'div',
            { class: 'btns' },
            btn(
              'Do it',
              () => {
                if (lack(c)) return;
                pay(c, 'for more comfort');
                b.co = l + 1;
                xp(20);
                entry(`renovate ${b.id} ${b.i} ${b.j}`);
                sfx.build();
                shutAll();
                const o = IN;
                closeRoom();
                buildRoom(o.b);
                refresh();
                save();
                say('Looks good', 'They will never move out.', 2.6);
              },
              !!lack(c),
              'go',
            ),
          )
        : null,
    ]);
  }
  if (n === 'Check-up') {
    if (!once('clinic')) return say('All fine', 'See you tomorrow.', 2);
    xp(6);
    G.fm = Math.min(12, (G.fm || 0) + 2);
    G.fe = wDay();
    refresh();
    return say('Healthy as a horse', 'People trust a doctor the mayor goes to. Mood +2 today.', 3);
  }
  if (n === 'Game night') {
    const c = 25 * b.lv,
      on = G.dd.game?.[0] === wDay();
    return sheet('Game night', [
      para(
        on
          ? 'Tonight is sold out.'
          : 'Hire two teams and open the gates. The whole block comes, spends its money here and goes home happy.',
      ),
      pairs([
        ['Costs', `${c} SOLC, paid to the players and helpers`],
        ['Mood', '+8 for the day'],
        ['Tickets', 'double for five minutes'],
      ]),
      on
        ? null
        : el(
            'div',
            { class: 'btns' },
            btn(
              'Open the gates',
              () => {
                if (G.res.solc < c || !once('game')) return;
                G.res.solc -= c;
                logged('solc', -c, 'for game night');
                G.hh += c;
                b.bo = 300;
                G.fm = Math.min(14, (G.fm || 0) + 8);
                G.fe = wDay();
                flT = 0;
                refresh();
                entry('game night');
                xp(25);
                sfx.build();
                shutAll();
                say('What a night', 'Mood +8 today.', 3);
              },
              G.res.solc < c,
              'go',
            ),
          ),
    ]);
  }
}
/* short lessons about how the chain works. Everything here can be looked up in the Solana documentation */
const QUIZ = [
  [
    'How long should one slot take on Solana?',
    ['About 0.4 seconds', 'About 12 seconds', 'About 10 minutes'],
    'A slot aims at 400 milliseconds.',
  ],
  [
    'How many slots in a row does a leader get?',
    ['Four', 'One', 'Thirty-two'],
    'Leaders take turns, four slots each, by a schedule that depends on stake.',
  ],
  [
    'How much of the stake must vote for a block?',
    ['More than two thirds', 'More than half', 'All of it'],
    'With two thirds online the chain goes on. Below that, nothing becomes final.',
  ],
  [
    'What does Proof of History show?',
    ['The order and spacing of events', 'Who owns an account', 'The price of a coin'],
    'It is a long row of SHA-256 hashes, each made from the one before.',
  ],
  [
    'Why does an account need a deposit?',
    ['It pays for the space it uses', 'To vote', 'To become a validator'],
    'It is called rent exemption. You get the deposit back when you close the account.',
  ],
  ['What is the base fee for one signature on Solana?', ['5,000 lamports', '1 SOL', 'Nothing'], 'A lamport is a billionth of a SOL.'],
  [
    'In an AMM pool with x times y, what happens when you buy a lot at once?',
    ['The price moves against you', 'The price stays the same', 'The pool closes'],
    'That is slippage. More liquidity makes it smaller.',
  ],
  [
    'What should you never type into a website?',
    ['Your seed phrase', 'Your public address', 'A transaction signature'],
    'Whoever has the seed phrase has everything. Nobody honest asks for it.',
  ],
  [
    'What is a Merkle root good for?',
    ['One line that stands for many records', 'Making blocks faster', 'Hiding your address'],
    'Change one record and the root changes. That is how the notary here works.',
  ],
  [
    'What does delegating stake mean?',
    ['Your coins back a validator and stay yours', 'You give your coins away', 'You lend them to a trader'],
    'The validator cannot spend them. It only gets a share of the rewards.',
  ],
];
function lesson() {
  const d = wDay(),
    i = ((G.les || 0) + d) % QUIZ.length,
    [q, o, why] = QUIZ[i],
    ord = [0, 1, 2].sort((a, b) => hash2(i + a * 3, d) - hash2(i + b * 3, d));
  sheet('A short lesson', [
    para(q),
    el(
      'div',
      { class: 'btns' },
      ...ord.map(k =>
        btn(o[k], () => {
          const ok = k === 0;
          G.les = (G.les || 0) + 1;
          let m = '';
          if (ok && once('lesson', 3)) {
            xp(15);
            for (const b of cur) if (b.id === 'school' || b.id === 'docs') b.bo = Math.max(b.bo || 0, 120);
            m = ' The class liked it.';
          }
          tone(ok ? 880 : 200, 0.15, 'triangle', 0.08);
          tick('learn', 1);
          sheet(ok ? 'Right' : 'Not quite', [
            para(ok ? why + m : `${why}`),
            el('div', { class: 'btns' }, btn('Another one', lesson, false, 'go'), btn('Enough', shutAll)),
          ]);
        }),
      ),
    ),
  ]);
}
function nameSheet() {
  const i = el('input', { id: 'nmi', maxLength: 12, placeholder: 'yourname', autocomplete: 'off' });
  sheet('Your name', [
    para(
      G.dn
        ? `${G.dn}.classic is yours.`
        : 'A name is easier than an address. It costs a deposit of 20 SOLC, which you get back when you let it go. Accounts on Solana work the same way.',
    ),
    G.dn
      ? el(
          'div',
          { class: 'btns' },
          btn('Release it and take the 20 SOLC back', () => {
            dropName();
            nameSheet();
          }),
        )
      : el(
          'div',
          { class: 'form' },
          i,
          btn(
            'Take it',
            () => {
              takeName(i.value);
              if (G.dn) nameSheet();
            },
            G.res.solc < DEP,
            'go',
          ),
        ),
  ]);
}
function delegSheet() {
  const L = others()
      .filter(p => p.b.some(q => q[0] === 'val'))
      .sort((a, b) => b.sk - a.sk)
      .slice(0, 20),
    me = backed();
  sheet('Delegate', [
    para(
      me
        ? `Your stake backs ${me.n}. They keep a tenth of the rewards.`
        : ownVal()
          ? 'Your stake backs your own validators.'
          : "You have no running Validator. Back somebody else's and your stake earns too.",
    ),
    pairs([
      ['Your stake', `${G.staked.toFixed(1)} SOLC`],
      ['Yield today', `${(dayYield() * 100).toFixed(2)}% a day`],
      ['Backing you', `${Math.round(forMe())} SOLC`],
      ['Earned from that', `${(G.dc || 0).toFixed(1)} SOLC`],
    ]),
    el(
      'div',
      { class: 'btns' },
      ...(G.dg
        ? [
            btn('Back to my own', () => {
              G.dg = '';
              entry('undelegate');
              pubT = 1;
              delegSheet();
            }),
          ]
        : []),
      ...L.map(p =>
        btn(
          `${p.n}, block ${p.k}`,
          () => {
            G.dg = p.id;
            entry(`delegate to block ${p.k}`);
            xp(10);
            pubT = 1;
            delegSheet();
          },
          G.dg === p.id,
        ),
      ),
    ),
    L.length ? null : fineP('No other city has a Validator yet.'),
  ]);
}
