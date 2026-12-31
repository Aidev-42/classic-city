import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { MOST, checkPlayer, checkBlocks, link, mostIncome, mostPeople } from '../rules.js';
import { audit, awake, deliver, openBook, costOf, income, kindnessOf, DAY as FAIR } from '../ledger.js';
import { COST } from '../costs.js';
import { costs } from '../../tools/costs.mjs';
import { race, grid, TRACK, WAIT, week } from '../race.js';
import { DECO, boardOf, cityLevels, since } from '../board.js';
import { credit, like, likes, orderMsg, orderOf, visited, whileAway, DAY } from '../together.js';
import { watch, page, badge } from '../watch.js';
import { memoOf, merkleRoot, merklePath, climb } from '../proof.js';
const GEN = '0'.repeat(64);
// a real little history: every entry really follows from the one before
function hist(n, w = i => 'step ' + i) {
  const L = [{ h: GEN }];
  for (let i = 1; i <= n; i++) {
    const e = { d: 200, w: w(i) };
    e.h = link(L.at(-1).h, e);
    L.push(e);
  }
  return L;
}
function p(len = 3, o = {}, w) {
  const L = hist(len, w),
    hs = L.slice(1)
      .slice(-40)
      .map(e => e.h),
    l = L.slice(1).slice(-6);
  return {
    n: 'Ann',
    k: 1,
    b: [['house', 1, 2, 1]],
    len,
    hs,
    head: hs.at(-1),
    hold: 10,
    give: {},
    gift: {},
    mk: {},
    pn: len * 201,
    tail: { f: L[L.length - 1 - l.length].h, l },
    ...o,
  };
}
const all = { a: { ...p(), born: 1, at: Date.now() - 60000 } };
test('a normal step is accepted', () => assert.equal(checkPlayer('a', p(5, { hold: 60 }), all), ''));
test('history cannot be rewritten', () => {
  const d = p(5);
  d.hs[1] = 'f'.repeat(64);
  assert.equal(checkPlayer('a', d, all), 'history was rewritten');
  assert.equal(
    checkPlayer(
      'a',
      p(5, {}, i => 'other ' + i),
      all,
    ),
    'history was rewritten',
  );
});
test('history cannot shrink', () => assert.equal(checkPlayer('a', p(2), all), 'history got shorter'));
test('invented hashes are refused', () => {
  const d = p(5);
  d.head = d.hs[4] = d.tail.l[4].h = 'a'.repeat(64);
  assert.equal(checkPlayer('a', d, all), 'the hashes are wrong');
  const q = p(5);
  q.tail.l[4] = { ...q.tail.l[4], d: 100 };
  assert.equal(checkPlayer('a', q, all), 'the hashes are wrong');
});
test('nobody hashes faster than time', () =>
  assert.equal(checkPlayer('a', p(5, { pn: 5e6 }), all), 'that many hashes do not fit in that time'));
test('a block has one owner', () => assert.equal(checkPlayer('b', p(), all), 'block taken'));
test('no sudden riches', () => {
  assert.equal(checkPlayer('a', p(4, { hold: 90000 }), all), 'balance grew too fast');
  assert.notEqual(checkPlayer('b', p(3, { k: 2, hold: 90000 }), all), '');
});
test('gifts cannot be taken back', () => {
  const w = { a: { ...all.a, gift: { x: { wood: 10 } } } };
  assert.equal(checkPlayer('a', p(3, { gift: {} }), w), 'gifts cannot be taken back');
});
test('nonsense is refused', () => {
  for (const d of [
    null,
    [],
    'x',
    p(3, { n: 5 }),
    p(3, { k: -1 }),
    p(3, { hs: ['zz'] }),
    p(3, { give: { wood: -5 } }),
    p(3, { give: { wood: NaN } }),
    p(3, { mk: { wood: [1e9, 0, 0] } }),
    p(3, { b: [['house', 1, 2, 99]] }),
    p(3, { tail: null }),
  ])
    assert.notEqual(checkPlayer('c', d, {}), '');
});
test('a coin is launched once and stays', () => {
  const c = { n: 'SNAIL', t: 1, s: 100 },
    w = { a: { ...all.a, tk: c } };
  assert.equal(checkPlayer('a', p(4, { tk: c, tt: { a: [10, -5e6] } }), w), '');
  assert.equal(checkPlayer('a', p(4, { tk: { ...c, n: 'OTHER' } }), w), 'a coin cannot be changed');
  assert.equal(checkPlayer('b', p(3, { k: 2, tk: c }), w), 'this coin name is taken');
  assert.equal(checkPlayer('b', p(3, { k: 2, tk: { ...c, n: 'NEW', s: 1e9 } }), w), 'bad coin');
  assert.equal(checkPlayer('b', p(3, { k: 2, tt: { a: [NaN, 0] } }), w), 'bad trades');
});
test('only real blocks can be quoted', () => {
  const d = p(3, {}, i => (i === 3 ? 'block 50 ' + 'A'.repeat(44) : 'step ' + i));
  assert.equal(
    checkBlocks(d, (s, h) => s === 50 && h === 'A'.repeat(44)),
    '',
  );
  assert.equal(
    checkBlocks(d, () => false),
    'that is not a Solana Classic block',
  );
  assert.equal(
    checkBlocks(d, () => null),
    '',
  );
});
test('one changed city changes the fingerprint', () => {
  assert.notEqual(merkleRoot(['1:3:a', '2:4:b']), merkleRoot(['1:3:a', '2:4:c']));
  assert.match(memoOf(['1:3:a']), /^classiccity:v1:1:[0-9a-f]{64}$/);
});

test('a receipt leads from one line to the root, for every size of list', () => {
  for (let n = 1; n < 20; n++) {
    const l = Array.from({ length: n }, (_, i) => 'line ' + i),
      r = merkleRoot(l);
    l.forEach((x, i) => {
      assert.equal(climb(x, merklePath(l, i)), r);
      assert.notEqual(climb(x + '!', merklePath(l, i)), r);
    });
  }
});
test('names, votes, stake and pools have limits', () => {
  const w = { a: { ...all.a, dn: 'ale', fv: { wood: 5 } } },
    b = o => checkPlayer('b', p(3, { k: 2, ...o }), w);
  assert.equal(
    b({ dn: 'bea', sk: 5, vo: { fee: 2 }, lp: { wood: [4, 4] }, ed: { t: 1, n: 'Sky', p: 20, im: '0'.repeat(64) }, co: { a: 1 } }),
    '',
  );
  assert.equal(b({ dn: 'ale' }), 'this name is taken');
  assert.equal(b({ dn: 'A b' }), 'bad name');
  assert.equal(b({ sk: 500 }), 'bad stake');
  assert.equal(b({ vo: { fee: 9 } }), 'bad vote');
  assert.equal(b({ lp: { wood: [9000, 1] } }), 'bad pool');
  assert.equal(b({ ed: { t: 1, n: 'x', p: 1e9, im: '0'.repeat(64) } }), 'bad art');
  assert.equal(checkPlayer('a', p(4, { fv: { wood: 1 } }), w), 'fees cannot be taken back');
});

/* A stand-in for the public RPC of Solana Classic, with the answers its documentation describes. */
let genesis = 'DnysGa3U88dFuyTKMS9JzoP1sWRpJATw5GvcBYunrGPd',
  slot = 1000,
  sent = null,
  memoProgram = false,
  busy = 0;
const fake = http.createServer((q, r) => {
  let b = '';
  q.on('data', c => (b += c)).on('end', () => {
    if (busy-- > 0) {
      r.writeHead(429, { 'retry-after': '1' });
      return r.end();
    }
    const { method, params } = JSON.parse(b),
      R = {
        getGenesisHash: () => genesis,
        getLatestBlockhash: () => ({
          context: { slot: ++slot },
          value: { blockhash: 'EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N', lastValidBlockHeight: 1 },
        }),
        getFeeForMessage: () => ({ value: 5000 }),
        getAccountInfo: () => ({ value: memoProgram ? { executable: true } : null }),
        sendTransaction: () => {
          sent = Buffer.from(params[0], 'base64');
          return 'ok';
        },
        getSignatureStatuses: () => ({ value: [{ err: null, confirmationStatus: 'finalized' }] }),
      }[method];
    r.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: R() }));
  });
});
await new Promise(y => fake.listen(0, '127.0.0.1', y));
process.env.RPC_URL = `http://127.0.0.1:${fake.address().port}`;
const chain = await import('../chain.js');
test.after(() => fake.close());
test('it follows the chain and waits when asked to', async () => {
  busy = 1;
  const got = [];
  const f = chain.follow(b => got.push(b), 50);
  await new Promise(r => setTimeout(r, 4500));
  f.stop();
  assert.ok(got.length > 1 && got[1].s > got[0].s);
  assert.equal(f.knows(got[0].s, got[0].h), true);
  assert.equal(f.knows(got[0].s, 'x'), false);
  assert.equal(f.knows(1, 'x'), null);
});
test('a wallet links with a message and signs exactly one empty transfer', async t => {
  let web3;
  try {
    web3 = await import('@solana/web3.js');
  } catch {
    return t.skip('@solana/web3.js is not installed');
  }
  const w = await import('../wallet.js'),
    { sign, createPrivateKey } = await import('node:crypto'),
    key = web3.Keypair.generate(),
    addr = key.publicKey.toBase58();
  const pk = createPrivateKey({
      key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.from(key.secretKey.slice(0, 32))]),
      format: 'der',
      type: 'pkcs8',
    }),
    text = Buffer.from(w.linkText('city', 'code'));
  assert.equal(w.signedBy(addr, text, sign(null, text, pk)), true);
  assert.equal(w.signedBy(addr, Buffer.from(w.linkText('city', 'other')), sign(null, text, pk)), false);
  assert.equal(w.signedBy('x', text, Buffer.alloc(64)), false);
  const j = await w.prepare(addr, p(4)),
    tx = web3.Transaction.from(Buffer.from(j.tx, 'base64')),
    i = tx.instructions;
  assert.equal(i.length, 1);
  assert.equal(i[0].data.readBigUInt64LE(4), 0n);
  assert.equal(i[0].keys[1].pubkey.toBase58(), w.sealAddr(p(4)));
  assert.notEqual(w.sealAddr(p(4)), w.sealAddr(p(5)));
  const good = Buffer.concat([Buffer.from([1]), sign(null, j.message, pk), j.message]);
  assert.ok(w.checkSigned(good.toString('base64'), j, addr).sig);
  const bad = Buffer.from(j.message);
  bad[bad.length - 1] = 9;
  assert.match(w.checkSigned(Buffer.concat([Buffer.from([1]), sign(null, bad, pk), bad]).toString('base64'), j, addr).err, /changed/);
  assert.match(w.checkSigned(good.toString('base64'), j, web3.Keypair.generate().publicKey.toBase58()).err, /not valid/);
});
test('it refuses another chain', async () => {
  genesis = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
  await assert.rejects(chain.rightChain(), /Wrong chain/);
  genesis = chain.GENESIS;
});
for (const m of [false, true])
  test('a proof carries the fingerprint, ' + (m ? 'as a memo' : 'without a memo program'), async t => {
    let web3;
    try {
      web3 = await import('@solana/web3.js');
    } catch {
      return t.skip('@solana/web3.js is not installed');
    }
    const fs = await import('node:fs'),
      os = await import('node:os'),
      path = await import('node:path'),
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-')),
      key = web3.Keypair.generate(),
      memo = memoOf(['1:3:a']);
    fs.writeFileSync(path.join(dir, 'k.json'), JSON.stringify([...key.secretKey]));
    chain.env.KEYPAIR_FILE = path.join(dir, 'k.json');
    memoProgram = m;
    let early = '';
    const r = await chain.publishProof(memo, s => {
      early = s;
    });
    assert.equal(r.state, 'finalized');
    assert.equal(early, r.sig);
    const tx = web3.Transaction.from(sent);
    assert.ok(tx.verifySignatures());
    const i = tx.instructions[0];
    if (m) assert.equal(i.data.toString(), memo);
    else {
      assert.equal(i.keys[1].pubkey.toBuffer().toString('hex'), memo.split(':').at(-1));
      assert.equal(i.data.readBigUInt64LE(4), 0n);
    }
    fs.rmSync(dir, { recursive: true });
  });

/* drives a lap at a given speed, and hands back what the server says at the finish */
function lap(speed, o = {}) {
  let t = 1_000_000,
    r = race(null, { s: 'go' }, { x: 0, z: 0 }, t).race;
  const at = i => ({ x: TRACK[i][0], z: TRACK[i][1] });
  t += o.wait ?? 3000;
  const t0 = t;
  let q = race(r, { s: 'off' }, at(0), t);
  for (let i = 1; i <= TRACK.length && !q.err; i++) {
    if (i === o.skip) continue;
    const j = i % TRACK.length;
    t += (Math.hypot(TRACK[j][0] - TRACK[i - 1][0], TRACK[j][1] - TRACK[i - 1][1]) / speed) * 1000;
    q = race(q.race, j ? { s: 'gate', i } : { s: 'end', ms: (t - t0) * (o.lie || 1) }, o.still ? at(0) : at(j), t);
  }
  return { ...q, took: t - t0 };
}
test('an honest lap counts', () => {
  const q = lap(22);
  assert.ok(Math.abs(q.ms - q.took) < 2, JSON.stringify(q));
});
test('a slow connection does not spoil an honest lap', () => {
  const at = i => ({ x: TRACK[i][0], z: TRACK[i][1] });
  let t = 0,
    held = 0,
    q = race({ s: 'ready', t: -3000 }, { s: 'off' }, at(0), 0);
  for (let i = 1; i <= TRACK.length; i++) {
    const j = i % TRACK.length;
    t += (Math.hypot(TRACK[j][0] - TRACK[i - 1][0], TRACK[j][1] - TRACK[i - 1][1]) / 22) * 1000;
    if (i === 4) held = t + 2500; // nothing arrives for two and a half seconds, then everything at once
    q = race(q.race, j ? { s: 'gate', i } : { s: 'end', ms: t }, at(j), Math.max(t, held));
    assert.equal(q.err, undefined);
  }
  assert.equal(q.ms, Math.round(t));
});
test('a lap cannot be invented', () => {
  assert.match(lap(80).err, /faster than a kart/);
  assert.match(lap(22, { still: true }).err, /faster than a kart/);
  assert.match(lap(22, { skip: 4 }).err, /missed a gate/);
  assert.match(lap(22, { wait: 100 }).err, /too early/);
  assert.match(lap(22, { lie: 0.5 }).err, /too slow to time/);
  const q = lap(22, { lie: 0.93 });
  assert.ok(q.ms >= q.took - 251, 'at most a quarter of a second better than the clock of the server');
  assert.match(race({ s: 'on', t: 0, way: 0, n: 3 }, { s: 'end', ms: 20000 }, { x: -10, z: -34 }, 20000).err, /missed a gate/);
  assert.match(race(null, { s: 'end', ms: 20000 }, { x: -10, z: -34 }).err, /Start again/);
  assert.equal(week(604_800_000 * 3 + 5), 3);
});
test('the game and the server know the same course', () => {
  const m = /const TRACK = (\[\[.*\]\]);/.exec(fs.readFileSync(new URL('../../game/src/03-world.js', import.meta.url), 'utf8'));
  assert.deepEqual(JSON.parse(m[1]), TRACK);
});

/* ---------- what everybody does together ---------- */
const NOW = 20_000 * DAY + 3_600_000; // an even day: wood
const newWorld = () => ({
  players: { a: { n: 'Ann', b: [1], pop: 5, at: NOW, k: 1 }, b: { n: 'Bob', b: [1], pop: 9, at: NOW, k: 2 } },
  order: null,
  prev: null,
  tower: [],
  likes: { w: 0, by: {} },
  visits: {},
});
test('the order of the day fills up and the tower grows once', () => {
  const w = newWorld();
  assert.equal(orderOf(w, NOW).k, 'wood');
  assert.equal(w.order.need, 100);
  assert.equal(credit(w, 'c', null, { give: { wood: 3000 }, n: 'New' }, NOW), false, 'a new city brings nothing from before');
  assert.equal(
    credit(w, 'a', { give: { wood: 500 } }, { give: { wood: 500, stone: 900 }, n: 'Ann' }, NOW),
    false,
    'only what is needed counts',
  );
  credit(w, 'a', { give: { wood: 500 } }, { give: { wood: 560 }, n: 'Ann' }, NOW);
  assert.equal(orderMsg(w, 'a', NOW).o.mine, 60);
  assert.equal(orderMsg(w, 'b', NOW).o.mine, 0);
  assert.equal(w.tower.length, 0);
  credit(w, 'b', { give: {} }, { give: { wood: 40 }, n: 'Bob' }, NOW);
  credit(w, 'b', { give: { wood: 40 } }, { give: { wood: 90 }, n: 'Bob' }, NOW);
  assert.deepEqual(w.tower, [{ d: 20_000, k: 'wood', n: 100, c: 2, by: ['Ann', 'Bob'] }]);
  const next = orderMsg(w, 'a', NOW + DAY);
  assert.equal(next.o.k, 'stone');
  assert.deepEqual(next.prev, { d: 20_000 }, 'who helped yesterday still gets the reward');
  assert.equal(orderMsg(w, 'c', NOW + DAY).prev, null);
});
test('one vote for each city and week', () => {
  const w = newWorld();
  assert.ok(like(w, 'a', 'a', true, NOW).err);
  assert.ok(like(w, 'a', 'b', false, NOW).err, 'only a visitor can vote');
  assert.ok(like(w, 'zz', 'b', true, NOW).err, 'only somebody with a house');
  assert.deepEqual(like(w, 'a', 'b', true, NOW), { n: 1 });
  assert.ok(like(w, 'a', 'b', true, NOW).err);
  assert.deepEqual(likes(w, 'b', NOW), [week(NOW), 1]);
  assert.deepEqual(likes(w, 'b', NOW + 7 * DAY), [week(NOW) + 1, 0]);
  assert.deepEqual(orderMsg(w, 'a', NOW + 7 * DAY).top, { id: 'b', n: 1 });
  assert.deepEqual(like(w, 'a', 'b', true, NOW + 7 * DAY), { n: 1 }, 'a new week, a new vote');
});
test('visits are told once', () => {
  const w = newWorld();
  visited(w, 'a', 'b');
  visited(w, 'a', 'b');
  assert.deepEqual(whileAway(w, 'a'), { who: ['Bob'] });
  assert.deepEqual(whileAway(w, 'a'), { who: [] });
});
test('a race together starts everybody at once, and only at the start line', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: NOW });
  const at = new Map(),
    got = [],
    h = grid(
      (w, m) => got.push([w.id, m]),
      w => at.get(w),
    ),
    [a, b, c] = ['a', 'b', 'c'].map(id => ({ id, race: null })),
    [x, z] = TRACK[0];
  at.set(a, { x, z })
    .set(b, { x: x + 3, z })
    .set(c, { x: 100, z: 100 });
  assert.equal(h.join(a, 'Ann').first, true);
  t.mock.timers.tick(5000);
  assert.equal(h.join(b, 'Bob').in, WAIT - 5000);
  h.join(c, 'Cid');
  h.leave(c);
  h.join(c, 'Cid');
  t.mock.timers.tick(WAIT - 5000);
  assert.equal(a.race.t, NOW + WAIT);
  assert.deepEqual(a.race, b.race);
  assert.equal(c.race, null, 'too far from the line');
  h.at(a, { g: 2 });
  const last = got.at(-1)[1];
  assert.deepEqual(
    last.who.map(q => [q.n, q.g, q.out]),
    [
      ['Ann', 2, false],
      ['Bob', 1, false],
      ['Cid', 1, true],
    ],
  );
});
test('the record of the chain: one failure is bad luck, three in a row are down', () => {
  let said = 0;
  const w = watch('', () => said++),
    H = 3_600_000,
    t = Math.floor(NOW / H) * H,
    bad = { why: '<b>402</b>' };
  assert.equal(w.share(24, t), null);
  assert.match(page(w.json(t), t), /No data yet/);
  w.note(true, { slot: 77, hash: 'abc', ms: 40 }, t);
  w.note(false, bad, t + 1000);
  w.note(false, bad, t + 2000);
  assert.equal(w.S.up, true, 'two failures are not enough');
  assert.equal(w.share(24, t + 2000), 100, 'and a hiccup is not counted');
  w.note(false, bad, t + 3000);
  assert.equal(w.S.up, false);
  assert.equal(w.S.since, t + 3000);
  assert.equal(said, 2);
  assert.equal(w.share(24, t + H), 25, 'now all three count');
  w.note(true, { slot: 90, hash: 'def', ms: 60 }, t + H);
  assert.equal(w.S.up, true, 'one answer is enough to be back');
  assert.equal(w.share(24, t + H), 62.5, 'every hour counts the same');
  assert.equal(w.share(720, t + H), null, 'nobody can speak of a month after an hour');
  assert.equal(w.share(168, t + 90 * H), 62.5);
  const j = w.json(t + H),
    html = page(j, t + H);
  assert.equal(j.answer_ms, 50);
  assert.equal(j.last_finalized_slot, 90);
  assert.match(html, /Solana Classic is online/);
  assert.doesNotMatch(html, /<b>402/, 'nothing from the chain becomes HTML');
  assert.match(badge(j), /online/);
  assert.doesNotMatch(badge(j), /early/);
  w.note(true, { slot: 91, hash: 'x', ms: 1 }, t + 31 * 24 * H);
  assert.equal(Object.keys(w.S.hours).length, 1, 'older than 30 days is forgotten');
});
test('nobody earns faster than a city can: many small steps are counted together', () => {
  const now = NOW,
    b = [
      ['house', 1, 2, 3],
      ['rows', 2, 2, 2],
    ],
    at = (hold, t, o = {}) => ({ ...p(3), b, hold, at: t, ...o }),
    all = { a: at(100, now) },
    book = {};
  // a script that adds a little every half second
  let hold = 100,
    n = 0,
    t = now;
  for (; n < 2000; n++) {
    t += 500;
    const e = checkPlayer('a', at(hold + 50, t), all, t, book);
    if (e) {
      assert.equal(e, 'balance grew too fast');
      break;
    }
    hold += 50;
    all.a = at(hold, t);
  }
  assert.ok(hold <= 100 + 2600, 'it stops after what fits at once: ' + hold);
  // a refused step costs nothing, and time heals it
  assert.equal(checkPlayer('a', at(hold + 50, t + 60_000), all, t + 60_000, book), '');
  assert.ok(mostIncome(b, 0) > 80 && mostIncome(b, 0) < 290, String(mostIncome(b, 0)));
  assert.ok(mostIncome(b, 20_000) < mostIncome(b, 0) / 2, 'a full purse gets less support');
  // eight hours without a connection
  assert.equal(checkPlayer('a', at(hold + 9000, t + 8 * 3_600_000), all, t + 8 * 3_600_000, { ...book }), '');
  assert.match(checkPlayer('a', at(hold + 3e5, t + 8 * 3_600_000), all, t + 8 * 3_600_000, { ...book }), /too fast/);
});
test('people, buildings and the supply have to add up', () => {
  const b = [['house', 1, 2, 1]],
    all = { a: { ...p(3), b, hold: 100, at: NOW }, b: { ...p(3), k: 9, hold: 9_999_000, at: NOW } };
  assert.equal(mostPeople(b), 8);
  assert.match(checkPlayer('a', { ...p(3), b, pop: 40 }, all, NOW + 5000), /more people/);
  assert.equal(checkPlayer('a', { ...p(3), b, pop: 8, hold: 100 }, all, NOW + 5000), '');
  assert.match(checkPlayer('a', { ...p(3), b, hold: 1500 }, all, NOW + 5000), /not that much SOLC/);
  const many = Array.from({ length: 60 }, (_, i) => ['tower', i % 20, (i / 20) | 0, 4]);
  assert.match(checkPlayer('a', { ...p(3), b: many }, all, NOW + 5000), /buildings do not fit/);
});

/* ---------- the server's own books ---------- */
const MIN = 60_000,
  T0 = 1_800_000_000_000,
  city = (o = {}) => ({
    b: [['house', 1, 2, 1]],
    hold: 50,
    give: {},
    gift: {},
    lp: {},
    tt: {},
    mk: {},
    tr: {},
    r: {},
    w: [],
    at: T0,
    born: 1,
    ...o,
  });
function books(o, res) {
  const all = { a: city(o) },
    book = {};
  openBook(book, all.a, res);
  book.at = T0;
  for (const k in book.x) book.x[k] = 0; // no room for small things, so the sums are exact
  return { all, book };
}
const step = (q, d, min = 1, act = 0) => {
  q.book.act = act * 60;
  q.book.mv = q.book.cnt = Math.max(q.book.at, T0 + (min - 9) * MIN); // took a step not long ago
  const n = { ...q.all.a, ...d },
    r = audit('a', n, q.all, T0 + min * MIN, q.book, T0, mostPeople);
  if (!r.err) q.all.a = { ...n, hold: r.hold, at: T0 + min * MIN };
  return r;
};
test('the server knows the prices of the game', () => {
  assert.equal(fs.readFileSync(new URL('../costs.js', import.meta.url), 'utf8'), costs(), 'run: node tools/costs.mjs');
  assert.deepEqual(costOf('house', 0, 2, false), { wood: 25, stone: 10, solc: 20 });
});
test('nobody builds with goods that were never gathered', () => {
  const d = {
    b: [
      ['house', 1, 2, 1],
      ['house', 2, 2, 1],
    ],
  };
  assert.equal(step(books({}, { wood: 3, stone: 9 }), d).err, 'that wood was never gathered');
  assert.equal(step(books({}, { wood: 10, stone: 4 }), d).err, '');
  assert.equal(step(books({}, {}), d, 1, 1).err, '', 'a minute of gathering is enough');
  assert.equal(step(books({}, {}), { w: [['house', 2, 2, 1]] }).err, 'that wood was never gathered', 'a building site costs the same');
});
test('a building is paid once: as a site, not again when it stands', () => {
  const q = books({}, { wood: 10, stone: 4 }),
    w = [['house', 2, 2, 1]];
  assert.equal(step(q, { w }).err, '');
  q.book.w = w;
  assert.equal(
    step(
      q,
      {
        w: [],
        b: [
          ['house', 1, 2, 1],
          ['house', 2, 2, 1],
        ],
      },
      2,
    ).err,
    '',
  );
});
test('eight seconds at a heap with a truck are honest, and the day still has an end', () => {
  // one chip every 0.14 seconds, and no small extras left that could hide a wrong number
  const q = books({}, { chips: 100 });
  Object.assign(q.book, { x: { solc: 0, wood: 0, stone: 0, crystal: 0, chips: 0 } });
  const r = step(q, { r: { chips: 157 } }, 8 / 60, 8);
  assert.deepEqual([r.err, r.short], ['', {}]);
  const all = step(books({}, {}), { r: { chips: 4000 } }, 60, 3600);
  assert.ok(all.short.chips > 4000 - FAIR.hand.chips - 200, String(all.short.chips));
});
test('standing still gathers nothing', () => {
  const q = books({}, {}),
    r = step(q, { r: { wood: 500 } }, 60);
  assert.ok(r.short.wood > 480 && q.book.a.wood < 20, 'only what neighbours may have given');
});
test('money that nobody can explain does not count', () => {
  const q = books(),
    r = step(q, { hold: 100_000 });
  assert.ok(r.hold < 80 && r.short.solc > 99_000, String(r.hold));
  assert.equal(step(books(), { hold: 0, give: { solc: 5000 } }).err, 'that SOLC was never earned');
});
test('an old save does not bring spent goods back', () => {
  const q = books({}, { wood: 200, stone: 200 });
  assert.equal(step(q, { r: { wood: 200, stone: 200 }, give: { wood: 150 } }).short.wood > 149, true);
});
test('a gift can be picked up later, and only once', () => {
  const q = books();
  deliver({ a: { solc: 40, wood: 30 } }, { a: { wood: 10 } }, () => q.book, T0);
  assert.equal(step(q, { r: { wood: 0 } }).err, '');
  assert.deepEqual(step(q, { hold: 90, r: { wood: 20 } }, 2).short, {});
  assert.ok(step(q, { hold: 200, r: { wood: 40 } }, 3).short.wood > 19);
});
test('ten cities cannot make the eleventh rich', () => {
  const to = {};
  let got = 0;
  const sent = Array.from({ length: 10 }, () => ({ x: { solc: 200, wood: 200 } })),
    has = sent.map(() => ({}));
  for (let d = 0; d < 2; d++) {
    sent.forEach((s, i) => (has[i] = deliver(s, has[i], () => to, T0 + d * DAY)));
    const sum = k => has.reduce((a, g) => a + (g.x?.[k] || 0), 0);
    got = [sum('solc'), sum('wood')];
    assert.deepEqual(got, [FAIR.gets.solc * (d + 1), FAIR.gets.goods * (d + 1)]);
  }
});
test('a program that never sleeps gets no more than a long day of play', () => {
  const day = hours => {
    const q = books({ b: Array.from({ length: 12 }, (_, i) => ['tower', i, 0, 2]) });
    let wood = 0,
      last = 0;
    for (let m = 1; m <= hours * 60; m++) {
      q.book.x = { solc: 600, wood: 0 };
      const now = T0 + m * MIN;
      awake(q.book, now - 1, 60);
      const n = { ...q.all.a, hold: 1e6, r: { wood: 1e6 } },
        r = audit('a', n, q.all, now, q.book, T0, mostPeople);
      wood = q.book.a.wood;
      last = r.hold;
      q.all.a = { ...n, hold: r.hold, at: now };
    }
    return [wood, last];
  };
  const [w6, s6] = day(6),
    [w15, s15] = day(15);
  assert.ok(w6 >= 4999 && w15 < 5700, `wood ${w6}, ${w15}`);
  assert.ok(s15 < s6 * 1.6, `SOLC ${s6}, ${s15}`);
});
test('resting is not playing', () => {
  const b = {};
  awake(b, T0, 1);
  awake(b, T0 + 60 * MIN, 0);
  assert.equal(b.full, FAIR.idle * 60);
  awake(b, T0 + 90 * MIN, 0);
  assert.equal(b.full, FAIR.idle * 60);
});
test('trades pay what the pool says, and leave the right mark', () => {
  const sell = { r: { wood: 0 }, tr: { wood: [100, 5000, 0, 0] }, mk: { wood: [-5000, 100, T0 + MIN] }, hold: 5050 },
    q = books({}, { wood: 100 }),
    r = step(q, sell);
  assert.ok(r.hold < 160, `100 wood for ${r.hold - 50}`);
  const m = q.all.a.mk.wood;
  assert.ok(m[0] <= 0, 'mark ' + m);
  const f = step(books({}, {}), { r: { wood: 0 }, mk: { wood: [15000, -100, T0 + MIN] } });
  assert.equal(f.err, '');
  const c = books({}, {});
  const d = { ...c.all.a, r: {}, mk: { wood: [15000, -100, T0 + MIN] } };
  audit('a', d, c.all, T0 + MIN, c.book, T0, mostPeople);
  assert.ok(Math.abs(d.mk.wood[0]) < 1 && Math.abs(d.mk.wood[1]) < 1, 'no trade, no mark');
  assert.equal(step(books({}, {}), { r: {}, tr: { wood: [50, 40, 0, 0] } }).err, 'that wood was never gathered');
  assert.match(step(books({ tr: { wood: [50, 40, 0, 0] } }, {}), { tr: {} }).err, /taken back/);
});
test('a grown city that nobody knows joins only when the host lets it in', () => {
  const d = p(60, {
    b: Array.from({ length: 30 }, (_, i) => ['house', (i % 6) + 1, ((i / 6) | 0) + 1, 2]),
    hold: 9000,
    r: { wood: 300, crystal: 80 },
  });
  assert.match(checkPlayer('n', d, {}), /start here/);
  assert.equal(checkPlayer('n', d, {}, Date.now(), {}, true, true), '');
  const book = {},
    q = audit('n', structuredClone(d), {}, Date.now(), book, 0, mostPeople, true);
  assert.equal(q.err, '');
  assert.equal(q.hold, 5000, 'no fortune comes along');
  assert.equal(book.a.crystal, 80);
  assert.equal(
    audit('n', structuredClone(d), {}, Date.now(), {}, 0, mostPeople).hold < 5000,
    true,
    'without the host the purse is that of a beginner',
  );
});
test('coins of players give back what they are worth', () => {
  const q = books({ tt: { c: [50, -3e8] } });
  assert.match(step(q, { tt: { c: [-5000, -2e8] } }).err, /not worth/);
  assert.match(step(books(), { tt: { c: [0, 5e8] } }).err, /without having/);
  assert.match(step(books(), { hold: 0, tt: { c: [1, -9e8] } }).err, /never earned/);
});
test('the leaderboard counts building levels, and a tie goes to the city that was there first', () => {
  const b = (...L) => L.map(([id, l], i) => [id, i, 0, l]),
    P = (n, k, up, ...L) => ({ n, k, up, born: 1, b: b(...L) });
  assert.equal(cityLevels(b(['house', 3], ['road', 1], ['gate', 1], ['flag', 1], ['farm', 1])), 4, 'decoration does not count');
  const all = {
      a: P('late', 2, 50, ['house', 4]),
      b: P('early', 9, 20, ['farm', 2], ['shop', 2]),
      c: P('big', 5, 99, ['house', 4], ['shop', 1]),
      d: P('empty', 7, 1, ['road', 1]),
      e: P('hidden', 8, 1, ['house', 4], ['tower', 4]),
      f: P('same time', 1, 50, ['house', 4]),
      g: { ...P('old', 3, 0, ['house', 1]), up: undefined }, // saved before the leaderboard counted
    },
    L = boardOf(all, ['e']);
  assert.deepEqual(
    L.map(q => q.name),
    ['big', 'early', 'same time', 'late', 'old'],
  );
  assert.deepEqual([L[0].place, L[0].levels, L[0].buildings], [1, 5, 2]);
  // the time changes only when the number changes, up or down
  const old = { b: b(['house', 2]), born: 5, up: 30 };
  assert.equal(since(undefined, [], 100), 100);
  assert.equal(since(old, b(['house', 2], ['road', 1]), 100), 30);
  assert.equal(since({ ...old, up: undefined }, old.b, 100), 5, 'a city from before keeps its first day');
  assert.equal(since(old, b(['house', 3]), 100), 100);
  assert.equal(since(old, b(['house', 1]), 100), 100);
  // the same things are decoration in the game
  const src = fs.readFileSync(new URL('../../game/src/10-building-types.js', import.meta.url), 'utf8');
  assert.deepEqual([...src.matchAll(/^  (\w+): \{ n: '[^']+', g: 'deco'/gm)].map(m => m[1]).sort(), [...DECO].sort());
});
test('a large city that offers its people what they need earns money, and the server allows it', () => {
  const src = fs.readFileSync(new URL('../../game/src/18-economy-model.js', import.meta.url), 'utf8'),
    { EC, keepOf, localPart, circuit, aided, aid, kindness, sizeOf, lastCoins } = new Function(
      src + ';return{EC,keepOf,localPart,circuit,aided,aid,kindness,sizeOf,lastCoins}',
    )(),
    // serve: how much of what people want the city has. fun: there is only one Museum, so in a large city never enough to do for all
    left = (pop, serve, hold, fun = serve, own) => {
      // for 450 people 83 buildings with 212 levels and 200 at work, for others in proportion, until the money goes round evenly
      const wages = (200 / 450) * pop * EC.wage,
        fix = own ? own[0] * keepOf(own[1] / own[0]) : (83 / 450) * pop * keepOf(212 / 83);
      let hh = 0,
        f;
      for (let i = 0; i < 4000; i++) {
        f = circuit({
          hh,
          pop,
          hold,
          food: pop * serve,
          shop: pop * serve,
          fun: pop * fun,
          mood: 85,
          net: 1,
          live: true,
          perk: 1.2,
          fl: 1,
        });
        hh += f.basic + wages + fix * localPart(hold, 1, pop) - f.spend;
      }
      return (f.rent + f.food + f.shop + f.fun + f.fee / 2 - wages - fix) * 60;
    };
  assert.ok(left(450, 1, 4000) > 5, 'it pays off');
  // growing never makes a good city poorer, and not even a very large one loses money with an ordinary purse
  for (const hold of [300, 1000, 3600])
    for (const pop of [30, 60, 120, 250, 500, 1000, 2000]) {
      const [small, large] = [left(pop, 1, hold), left(pop * 2, 1, hold)];
      assert.ok(large > small * 0.97, `${pop} people with ${hold} SOLC: ${small}, twice as many: ${large}`);
    }
  // the same with real cities: 83 buildings, 233, 383 and 458, measured in the game. Each has less to do in the evening than the one before
  for (const hold of [300, 3000]) {
    const real = [
      [427, 0.61, [83, 212]],
      [865, 0.4, [233, 414]],
      [1451, 0.36, [383, 682]],
      [1744, 0.35, [458, 816]],
    ].map(([pop, fun, own]) => left(pop, 1, hold, fun, own));
    real.forEach((v, i) => assert.ok(!i || v > real[i - 1], `with ${hold} SOLC a larger city keeps more: ${real.map(Math.round)}`));
    assert.ok(real[3] > real[0] * 1.5, `${real.map(Math.round)}`);
  }
  // the extra support for large cities stops when the reserve is needed for everybody
  assert.ok(aided(2000, 1) > aided(2000, 0.01) * 1.8 && aided(2000, 0.01) < 105 && aided(60, 1) === aided(60, 0.01));
  assert.ok(left(4000, 1, 60_000) < 0, 'nor does the fortune of a large city');
  assert.ok(sizeOf(6) < 1.02 && sizeOf(1e6) <= 6);
  assert.deepEqual([6, 30, 100, 5000].map(lastCoins), [0, 0, 25, 150]);
  assert.ok(left(450, 0.3, 4000) < left(450, 1, 4000) - 15, 'shops and places to go are worth it');
  assert.ok(left(450, 1, 40_000) < 0, 'a fortune does not grow by itself');
  // the server lets through what the game pays, for a full reserve and for one that ten thousand cities share
  for (const n of [1, 65, 10_000]) {
    const all = Object.fromEntries(Array.from({ length: n }, (_, i) => ['c' + i, { hold: 800, at: NOW, give: {}, b: [] }])),
      g = kindness(1 - (n * 800) / 1e7),
      G1 = kindnessOf(all, NOW);
    assert.ok(G1 >= g && G1 < g * 1.2 + 0.02, `${n} cities: ${g}, ${G1}`);
    for (const pop of [5, 60, 450, 2000, 5000, 60_000])
      for (const hold of [0, 300, 4000, 20_000]) {
        const most = income(city({ hold }), {}, pop, G1),
          pays = aided(pop, g) * aid(hold, g, pop) * EC.basic * 60 * 1.32;
        assert.ok(pays < most, `${pays} of ${most}`);
      }
  }
  // a city that nobody has played for two weeks lends its SOLC to the reserve
  const old = { a: { hold: 5e6, at: NOW - 15 * 86_400_000, give: {} }, b: { hold: 5e6, at: NOW, give: {} } };
  assert.ok(Math.abs(kindnessOf(old, NOW) - 0.515 ** 3) < 1e-9);
});
test('a rich city gets less support, and time away counts a quarter', () => {
  const all = { a: city() };
  assert.ok(income(city({ hold: 25_000 }), all, 100) < income(city(), all, 100) / 6);
  const q = books({ b: Array.from({ length: 20 }, (_, i) => ['tower', i, 0, 4]) });
  q.book.at = T0 - 1440 * MIN;
  // a day away brings what the first minutes are worth, and then at most 150
  const { hold } = step(q, { hold: 90_000 }, 0.01),
    minute = income({ ...q.all.a, hold: 800 }, q.all, mostPeople(q.all.a.b));
  assert.ok(hold < 800 + 150 + minute * 12, `${hold}, a minute is worth ${minute}`);
});
test('ten cities from one connection cannot vote for the eleventh', () => {
  const home = { b: [['house', 1, 1, 1]], pop: 4, n: 'A', born: 1 },
    w = {
      players: Object.fromEntries('abcdefg'.split('').map(k => [k, home])),
      likes: { w: 0, by: {} },
      books: { ...Object.fromEntries('abcde'.split('').map(k => [k, { all: 70 }])), g: { net: 'own' } },
    },
    v = (a, net) => like(w, a, 'g', true, T0, net);
  assert.match(v('a', 'own').err, /same connection/);
  for (const k of 'abc') assert.equal(v(k, 'x').err, undefined);
  assert.match(v('d', 'x').err, /Three votes/);
  assert.equal(v('d', 'y').n, 4);
  assert.match(v('f', 'z').err, /after an hour/);
});

/* ---------- the season ---------- */
test('a season counts days of play, and more hours in one day bring no more points', async () => {
  const S = await import('../season.js'),
    w0 = 2980,
    t0 = w0 * 604_800_000 + 3_600_000,
    world = { players: { a: { n: 'Ann', k: 1 }, b: { n: 'Bob', k: 2 } } };
  assert.equal(S.played(world, 'a', 899, false, t0), false);
  assert.equal(S.played(world, 'a', 2, false, t0), true);
  for (let i = 0; i < 40; i++) S.played(world, 'a', 900, false, t0 + 1000 * i);
  assert.equal(S.table(world)[0].sum, 20);
  for (const d of [0, 1, 2]) S.played(world, 'b', 901, false, t0 + d * 86_400_000);
  assert.deepEqual(
    S.table(world).map(q => [q.id, q.sum, q.days]),
    [
      ['b', 60, 3],
      ['a', 20, 1],
    ],
  );
});
test('the order, a lap and the meeting count once', async () => {
  const S = await import('../season.js'),
    w0 = 2980,
    t0 = w0 * 604_800_000,
    [m0, m1] = S.meeting(w0),
    world = { players: { a: { n: 'Ann', k: 1 }, b: { n: 'Bob', k: 2 } } };
  assert.equal(new Date(m0).toUTCString().slice(0, 3), 'Sun');
  assert.equal(new Date(m0).getUTCHours(), 20);
  assert.equal(S.gave(world, 'a', 9, t0), false, 'too little');
  assert.equal(S.gave(world, 'a', 10, t0), true);
  assert.equal(S.gave(world, 'a', 50, t0), false, 'once a day');
  S.lapped(world, 'a', 17_000, t0);
  S.lapped(world, 'a', 16_000, t0);
  S.lapped(world, 'b', 15_000, t0);
  S.played(world, 'b', 700, true, m0 - 1000); // too early
  S.played(world, 'b', 599, true, m0);
  const sum = id => S.table(world).find(q => q.id === id).sum;
  assert.equal(sum('a'), 15 + 10 + 40);
  assert.equal(sum('b'), 10 + 60 + 20);
  S.played(world, 'b', 1, true, m1 - 1);
  assert.equal(sum('b'), 10 + 60 + 20 + 30);
  S.voted(world, 'a', 40, t0);
  assert.equal(sum('a'), 65 + 50, 'votes have an end');
});
test('a new week starts at zero and remembers the first three', async () => {
  const S = await import('../season.js'),
    t0 = 2980 * 604_800_000,
    world = { players: Object.fromEntries(['a', 'b', 'c', 'd'].map((id, i) => [id, { n: id.toUpperCase(), k: i + 1 }])) };
  ['d', 'c', 'b', 'a'].forEach((id, i) => {
    for (let d = 0; d <= i; d++) S.played(world, id, 901, false, t0 + d * 86_400_000);
  });
  const m = S.seasonMsg(world, 'd', t0 + 604_800_000);
  assert.equal(m.n, 0);
  assert.deepEqual(
    m.last[0].top.map(q => q.id),
    ['a', 'b', 'c'],
  );
  assert.equal(m.me.won, 0);
  assert.equal(S.seasonMsg(world, 'a', t0 + 604_800_000).me.won, 1);
  // an empty week leaves no trace, and nobody is counted twice
  S.seasonMsg(world, 'a', t0 + 5 * 604_800_000);
  assert.equal(world.seasons.length, 1);
});

/* ---------- the Long Clock ---------- */
test('the Long Clock can be made again, piece by piece, and shows every change', async () => {
  const C = await import('../clock.js'),
    f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'clock-')), 'clock.jsonl');
  let t = 1_800_000_000_000;
  const world = {},
    opt = { file: f, world, now: () => t, log() {} },
    A = C.longClock(opt),
    go = s => {
      for (let i = 0; i < s; i++) ((t += 1000), A.tick());
    };
  go(100);
  const m = A.put({ id: 'a', n: 'Ann', k: 3 }, { x: 'gm from block 3' });
  assert.equal(m.at, 100_000);
  assert.equal(C.mix(m.b, C.printOf(m)), m.a);
  go(510);
  const p = A.piece(0);
  assert.equal(C.replay(p.start, p.events), p.end);
  assert.notEqual(C.replay(p.start, [[p.events[0][0] + 1, p.events[0][1]]]), p.end, 'another moment');
  assert.notEqual(C.replay(p.start, [[p.events[0][0], C.printOf({ ...m, x: 'gm from block 4' })]]), p.end, 'another word');
  assert.equal(A.piece(1), null, 'not over yet');
  assert.equal(A.checked(0, 'x'), false);
  assert.equal(A.checked(0, p.end), true);
  // the world file is older than the last mark: nothing that somebody has seen gets lost
  const old = structuredClone(world);
  const m2 = A.put({ id: 'b', n: 'Bob', k: 4 }, { f: 'a'.repeat(64) });
  const B = C.longClock({ ...opt, world: { clock: old.clock } });
  assert.equal(B.msg().h, m2.a);
  assert.equal(B.marks.length, 2);
  assert.equal(B.piece(0).end, p.end);
  // no world file at all
  assert.equal(C.longClock({ ...opt, world: {} }).msg().h, m2.a);
  // words can go, the row stays
  B.hide([1]);
  assert.equal(B.of(1).x, '');
  assert.equal(C.replay(B.piece(0).start, B.piece(0).events), p.end);
});
test('a pause of the server does not make the clock jump', async () => {
  const C = await import('../clock.js');
  let t = 0;
  const A = C.longClock({ world: {}, now: () => t, log() {} });
  t = 3_600_000;
  A.tick();
  assert.equal(A.msg().n, 5000);
});
test('words for the Long Clock: no links, no addresses, no hate, no tricks', async () => {
  const { wordsOf } = await import('../clock.js');
  assert.equal(wordsOf('  gm \n  from\u202e block 7 ').x, 'gm from block 7');
  for (const x of [
    '',
    'a',
    'x'.repeat(61),
    'look at evil.com now',
    'https://x',
    'send to So11111111111111111111111111111111111111112',
    'n1gg3r',
  ])
    assert.ok(wordsOf(x).err, x);
  assert.equal(wordsOf('Ünï çødé 数字 is fine').err, undefined);
});

test('a big city with many roads and trees is welcome, up to a limit', () => {
  const city = n => ({
    ...p(),
    b: Array.from({ length: n }, (_, i) => ['road', (i % 45) - 22, ((i / 45) | 0) - 22, 1]),
  });
  for (const n of [200, 201, 420, MOST]) assert.equal(checkPlayer('a'.repeat(64), city(n), {}, Date.now(), {}, true, true), '', n);
  assert.match(checkPlayer('a'.repeat(64), city(MOST + 1), {}, Date.now(), {}, true, true), /room for 600/);
});

/* The network of a city, taken from the game itself: with enough RPC nodes and Validators at level 3 it is never slow */
function cluster({ pop, shops = 0, vals, rpc }) {
  const src = fs.readFileSync(new URL('../../game/src/22-network.js', import.meta.url), 'utf8'),
    b = (id, lv, n) => Array.from({ length: n }, (_, i) => ({ id, lv, i, j: 0, st: 0 })),
    G = { b: [...vals.map(lv => b('val', lv, 1)[0]), ...rpc.map(lv => b('rpc', lv, 1)[0]), ...b('shop', 3, shops)] },
    at = src.slice(src.indexOf('const up1'), src.indexOf('/* slow hashing jobs')),
    nw = src.slice(src.indexOf('const INFRA'), src.indexOf('const up1')),
    fix = src.slice(src.indexOf('function netFix'), src.indexOf('/* what the network needs most'));
  return new Function(
    'G',
    'city',
    'night',
    `const done = () => true, TYPE = { val: { n: 'Validator', max: 3 } }, CH = { r: 400 }, X = { back: 0 }, ph = [0],
       w2h = () => '', stCap = () => 1e9, orbit = () => {}, bridgeWork = () => {};
     ${nw} ${at} ${fix}
     netSum();
     for (let s = 1; s < 3000; s++) netSlot(s);
     return { h: NW.h, tip: netFix() };`,
  )(G, { pop, pw: 1 }, 1);
}
test('a big city can have a fast network, and the tip says how', () => {
  const three = (n, lv = 3) => Array(n).fill(lv);
  const slow = cluster({ pop: 1806, shops: 30, vals: three(4), rpc: three(4) });
  assert.ok(slow.h < 0.8, 'too few RPC nodes: ' + slow.h);
  const levels = +/(\d+) more level/.exec(slow.tip)[1];
  const good = cluster({ pop: 1806, shops: 30, vals: three(4), rpc: [...three(4), ...three(Math.ceil(levels / 3))] });
  assert.deepEqual([good.tip, good.h > 0.98], ['', true], JSON.stringify(good));
  assert.ok(cluster({ pop: 9000, shops: 80, vals: three(4), rpc: three(34) }).h > 0.98);
  const weak = cluster({ pop: 1806, shops: 30, vals: three(4, 2), rpc: three(12) });
  assert.ok(weak.h < 0.8 && /all Validators to level 3/.test(weak.tip));
});
