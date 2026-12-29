// CLASSIC CITY game server: one shared world, live players, in step with Solana Classic.
// Players prove who they are with an Ed25519 key made in their browser. There are no passwords.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { WebSocketServer } from 'ws';
import { worldMemo, heads, memoOf, merklePath, noteLine } from './proof.js';
import { follow, publishProof, readProof, status, PRACTICE } from './chain.js';
import { checkPlayer, checkBlocks, mostPeople, levels, HEX, isObj } from './rules.js';
import { audit, awake, deliver, openBook, GOODS, KNOWN } from './ledger.js';
import { race, week, grid } from './race.js';
import { credit, like, likes, likesOf, orderMsg, orderOf, visited, whileAway } from './together.js';
import { LEARN, clockPage, longClock, markPage, wordsOf } from './clock.js';
import { gave, lapped, played, proved, seasonMsg, seasonOf, voted } from './season.js';
import { watch, page as statusPage, badge } from './watch.js';
import { boardOf, since } from './board.js';
import { ADDR, balance, checkSigned, linkText, prepare, readSeal, signedBy, submit } from './wallet.js';

const env = process.env;
const PORT = +(env.PORT || 8080),
  HOST = env.HOST || (env.RAILWAY_ENVIRONMENT || env.RENDER ? '0.0.0.0' : '127.0.0.1');
const ROOT = path.join(import.meta.dirname, '..');
const DATA = env.RAILWAY_VOLUME_MOUNT_PATH || env.DATA_DIR || path.join(ROOT, 'data');
const PUBLIC = path.join(ROOT, 'dist');
if (!fs.existsSync(path.join(PUBLIC, 'index.html'))) {
  console.error('The game is not built yet. Run: npm run build');
  process.exit(1);
}
const ORIGINS = (env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const ADMINS = new Set(
  (env.ADMIN_IDS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
);
const MODE = env.ANCHOR_MODE === 'send' ? 'send' : 'dry-run';
const EVERY = Math.max(1, +(env.ANCHOR_MINUTES || 60)) * 60_000;
const board = { t: 0, L: [] };
/* on: the server's own books decide. watch: they only write down what they would refuse. off: for trying things out */
const BOOKS = ['off', 'watch'].includes(env.ANTI_CHEAT) ? env.ANTI_CHEAT : 'on';
const MAX_PLAYERS = +(env.MAX_PLAYERS || 5000),
  MAX_PER_IP = +(env.MAX_PER_IP || 24),
  MAX_NEW = +(env.MAX_NEW || 12), // new cities an hour from one connection
  // the first letters of players whose grown city may join, see "A city that nobody knows" in docs/DEPLOY.md
  ADMIT = (env.ADMIT || '')
    .split(',')
    .map(s => /^([0-9a-f]{8,64})((?::\d+)*)$/.exec(s.trim().toLowerCase()))
    .filter(Boolean)
    .map(m => ({ who: m[1], blocks: m[2].split(':').slice(1).map(Number) })),
  admitted = id => ADMIT.some(a => !a.blocks.length && id.startsWith(a.who));

fs.mkdirSync(DATA, { recursive: true });
// inside a container only a mounted disk survives a restart
if ((env.RAILWAY_ENVIRONMENT || env.RENDER || fs.existsSync('/.dockerenv')) && fs.statSync(DATA).dev === fs.statSync('/').dev)
  console.warn('WARNING: no permanent disk. Every city is lost at the next restart. See docs/DEPLOY.md');
const FILE = path.join(DATA, 'world.json'),
  ANCHORS = path.join(DATA, 'anchors.jsonl');
const world = {
  players: {},
  saves: {},
  hidden: [],
  wallets: {},
  seals: {},
  late: {},
  stamps: {},
  race: {},
  codes: {},
  spares: {}, // the same for the code that each browser keeps by itself
  keys: {},
  grown: {}, // cities that went on growing under a lost key: their next page may be far ahead of the last one
  copies: {}, // older copies of a city whose owner lost the key: they stay on the map and leave the leaderboard
  order: null,
  prev: null,
  tower: [],
  likes: { w: 0, by: {} },
  visits: {},
  books: {}, // how much each player may still earn, give and send right now, see rules.js
};
if (fs.existsSync(FILE)) Object.assign(world, JSON.parse(fs.readFileSync(FILE, 'utf8')));
/* Cities from before the books begin with what their last save says. That save was written before anybody knew about this. */
if (BOOKS !== 'off')
  for (const [id, p] of Object.entries(world.players)) {
    const book = (world.books[id] ??= {});
    if (book.a) continue;
    let s = {};
    try {
      s = JSON.parse(world.saves[id].s);
    } catch {}
    const r = {};
    for (const k of GOODS)
      r[k] =
        (+s.res?.[k] || 0) +
        (+s.lp?.[k]?.[1] || 0) +
        (Array.isArray(s.br) ? s.br : []).reduce((a, q) => a + (q?.k === k ? +q.n || 0 : 0), 0);
    // without a save nobody knows what is in the purse: then it is a fair amount, not nothing
    openBook(book, p, s.res ? r : { wood: 400, stone: 400, crystal: 60, chips: 60 });
    book.all = Math.max(0, +s.time || 0) / 60; // minutes played so far
    p.ac = book.all >= KNOWN ? 1 : 0;
  }
/* Proofs stay on disk. Memory holds only where each one starts, or a year of proofs would fill it. */
const anchors = [],
  inProof = new Map(); // document -> number of the proof that holds it
let anchorEnd = 0;
function remember({ heads: list, ...a }, size) {
  for (const l of list || []) if (l.startsWith('note:') && !inProof.has(l.slice(5))) inProof.set(l.slice(5), anchors.length);
  anchors.push({ a, at: anchorEnd, size });
  anchorEnd += size + 1;
}
function headsOf(i) {
  const { at, size } = anchors[i],
    b = Buffer.alloc(size),
    f = fs.openSync(ANCHORS, 'r');
  try {
    fs.readSync(f, b, 0, size, at);
  } finally {
    fs.closeSync(f);
  }
  return JSON.parse(b.toString()).heads;
}
if (fs.existsSync(ANCHORS)) {
  const text = fs.readFileSync(ANCHORS, 'utf8');
  if (text && !text.endsWith('\n')) fs.appendFileSync(ANCHORS, '\n'); // the power went out in the middle of a line
  for (const l of text.split('\n').filter(Boolean)) {
    const size = Buffer.byteLength(l);
    try {
      remember(JSON.parse(l), size);
    } catch {
      anchorEnd += size + 1;
    }
  }
}
/* The Long Clock, see clock.js. CLOCK_HIDE=12,15 takes the words of these marks away, their fingerprints stay in the row. */
const clock = longClock({ file: path.join(DATA, 'clock.jsonl'), world });
clock.hide((env.CLOCK_HIDE || '').split(',').map(Number).filter(Boolean));
let dirty = false;
function flush() {
  if (!dirty) return;
  const tmp = FILE + '.tmp';
  try {
    fs.mkdirSync(DATA, { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(world), { mode: 0o600 });
    fs.renameSync(tmp, FILE); // atomic: a crash never leaves half a world
    dirty = false;
  } catch (e) {
    console.error('Could not save the world, trying again:', e.message);
  }
}
setInterval(flush, 4000).unref();

/* one copy a day, the last seven are kept, and one at every start, the last ten */
const BACKUPS = path.join(DATA, 'backups');
function backup(kind = 'world', keep = 7) {
  if (!fs.existsSync(FILE)) return;
  const at = new Date().toISOString().replaceAll(':', '-'),
    to = path.join(BACKUPS, `${kind}-${at.slice(0, kind === 'world' ? 10 : 19)}.json`);
  if (fs.existsSync(to)) return;
  try {
    fs.mkdirSync(BACKUPS, { recursive: true });
    fs.copyFileSync(FILE, to);
    fs.readdirSync(BACKUPS)
      .filter(f => f.startsWith(kind + '-') && f.endsWith('.json'))
      .sort()
      .slice(0, -keep)
      .forEach(f => fs.rmSync(path.join(BACKUPS, f)));
  } catch (e) {
    console.error('Could not make a backup:', e.message);
  }
}
backup('start', 10);
/* RESTORE=start-2026-12-26T15 brings back everybody who is in that copy and no longer in the world. Nobody else changes. */
if (env.RESTORE && fs.existsSync(BACKUPS)) {
  const f = fs.readdirSync(BACKUPS).find(n => n.startsWith(env.RESTORE) && n.endsWith('.json')),
    old = f ? JSON.parse(fs.readFileSync(path.join(BACKUPS, f), 'utf8')) : { players: {} },
    taken = new Set(Object.values(world.players).map(p => p.k));
  let n = 0;
  for (const [id, p] of Object.entries(old.players)) {
    if (world.players[id]) continue;
    for (const k of ['saves', 'wallets', 'seals', 'late', 'race']) if (old[k]?.[id] && !world[k][id]) world[k][id] = old[k][id];
    if (taken.has(p.k)) continue; // somebody else lives there now: the city comes back from its save, on a free block
    world.players[id] = p;
    taken.add(p.k);
    n++;
  }
  for (const [h, id] of Object.entries(old.codes || {})) if (!Object.values(world.codes).includes(id)) world.codes[h] = id;
  for (const [h, id] of Object.entries(old.spares || {})) if (world.players[id]) world.spares[h] ??= id;
  dirty = true;
  console.log(f ? `${n} cities came back from ${f}` : 'No such copy: ' + env.RESTORE);
}
backup();
setInterval(backup, 3_600_000).unref();
console.log(`${Object.keys(world.players).length} cities on the chain`);

/* ---------- Solana Classic is the clock of this world ---------- */
// a practice chain is not Solana Classic, so nothing is said about it
const WATCH = env.FOLLOW_CHAIN !== '0' && env.STATUS_PAGE !== '0' && !PRACTICE,
  watching = watch(WATCH ? path.join(DATA, 'chain-record.json') : '', () => all(watching.msg()));
setInterval(() => watching.flush(), 20_000).unref();
const classic =
  env.FOLLOW_CHAIN === '0'
    ? { now: () => null, knows: () => null, stop() {} }
    : follow(
        b => all({ t: 'chain', s: b.s, h: b.h, ago: 0, own: PRACTICE }),
        Math.max(2, +(env.CHAIN_SECONDS || 5)) * 1000,
        (ok, d) => WATCH && watching.note(ok, d),
      );
const chainMsg = () => {
  const b = classic.now();
  return b && { t: 'chain', s: b.s, h: b.h, ago: Date.now() - b.t, own: PRACTICE };
};

/* ---------- the notary: fingerprints of documents, never the documents ---------- */
const MAX_STAMPS = +(env.MAX_STAMPS || 50_000),
  quota = new Map();
function within(key, max) {
  const h = Math.floor(Date.now() / 3_600_000),
    q = quota.get(key);
  if (quota.size > 50_000) quota.clear();
  if (!q || q.h !== h) {
    quota.set(key, { h, n: 1 });
    return true;
  }
  return ++q.n <= max;
}
function stampDoc(h, who, max) {
  if (!HEX.test(h)) return { err: 'That is not a SHA-256 fingerprint.' };
  if (inProof.has(h) || world.stamps[h]) return receiptOf(h);
  if (!within(who, max)) return { err: 'That is enough for this hour.' };
  if (Object.keys(world.stamps).length >= MAX_STAMPS) return { err: 'The book is full until the next proof.' };
  world.stamps[h] = Date.now();
  dirty = true;
  return receiptOf(h);
}
function receiptOf(h) {
  if (!HEX.test(h)) return { err: 'That is not a SHA-256 fingerprint.' };
  const i = inProof.get(h);
  if (i === undefined)
    return world.stamps[h]
      ? { sha256: h, pending: true, since: world.stamps[h], every: EVERY / 60_000 }
      : { err: 'This fingerprint is not in the book.' };
  const a = anchors[i].a,
    line = noteLine(h),
    list = headsOf(i);
  return {
    sha256: h,
    line,
    path: merklePath(list, list.indexOf(line)),
    memo: a.memo,
    proof: a.t,
    state: a.state,
    sig: a.sig || '',
    slot: a.slot || 0,
    chain: PRACTICE ? 'practice chain' : 'Solana Classic',
    block: a.block,
  };
}

/* ---------- real wallets ---------- */
const jobs = new Map(),
  LATER = 'Solana Classic does not answer right now. Nothing was sent.';
const busyUntil = { t: 0, n: 0 }; // one address shares the public RPC, so everybody together makes at most 3 wallet requests a second
const room4 = () => {
  const t = Math.floor(Date.now() / 1000);
  if (busyUntil.t !== t) Object.assign(busyUntil, { t, n: 0 });
  return ++busyUntil.n <= 3;
};
function stamp(id) {
  const p = world.players[id];
  dirty = true;
  if (!p) return;
  p.wa = world.wallets[id];
  p.sl = world.seals[id];
  p.rc = world.race[id] || null;
  p.li = likes(world, id);
  all({ t: 'doc', id, d: p });
}
/* the empty city that a new browser started with, before its owner came back to the real one */
function forget(id) {
  delete world.season?.by[id];
  for (const k of ['players', 'saves', 'wallets', 'seals', 'late', 'race', 'visits', 'books']) delete world[k][id];
  delete world.likes.by[id];
  for (const l of [world.codes, world.spares]) for (const h in l) if (l[h] === id) delete l[h];
  delete world.grown[id];
  delete world.copies[id];
  all({ t: 'doc', id, d: null });
}
/* ADMIT=1a2b3c4d:91:70 says that this new key belongs to the owner of block 91, and that block 70 is an older copy of
   the same city. It counts once: after that the server knows the key. */
function sameOwner(key) {
  const a = ADMIT.find(q => q.blocks.length && key.startsWith(q.who));
  if (!a || world.keys[key] || world.players[key]) return;
  const [id, ...old] = a.blocks.map(k => Object.keys(world.players).find(i => world.players[i].k === k));
  if (!id) return console.warn('ADMIT: nobody lives on block', a.blocks[0]);
  world.keys[key] = id;
  world.grown[id] = 1;
  for (const i of old) if (i && i !== id) world.copies[i] = id;
  dirty = true;
  board.t = 0;
  console.log('ADMIT:', key.slice(0, 8), 'is the owner of block', a.blocks[0]);
}
/* somebody who came, built nothing and never returned gives the block back after thirty days */
const EMPTY = Math.max(1, +(env.EMPTY_DAYS || 30)) * 86_400_000;
setInterval(() => {
  const here = new Set([...socks].map(w => w.id));
  for (const [id, p] of Object.entries(world.players))
    if (!p.b.length && p.len <= 20 && !here.has(id) && !world.race[id] && !world.wallets[id] && Date.now() - p.at > EMPTY) {
      forget(id);
      dirty = true;
    }
}, 20_000).unref();
/* a connection, without its address: only this server can make the fingerprint, and it cannot be turned back */
world.salt ??= crypto.randomBytes(24).toString('hex');
const LOCAL = /^(::1|127\.|::ffff:127\.)/,
  netOf = ip => (LOCAL.test(ip) ? '' : crypto.createHmac('sha256', world.salt).update(String(ip)).digest('hex').slice(0, 16));
const passes = new Map(),
  whereOnGenesis = w => rooms.get('block-0')?.get(w),
  heats = grid((w, m) => tell(w, m), whereOnGenesis);
const tellOrder = () => {
  for (const w of socks) tell(w, orderMsg(world, w.id));
};
const tellSeason = w => tell(w, seasonMsg(world, w.id));
setInterval(() => {
  const was = world.season?.w;
  seasonOf(world, Date.now());
  if (was !== world.season.w) dirty = true;
  for (const w of socks) tellSeason(w);
}, 60_000).unref();
/* a new day, a new week */
setInterval(() => {
  const d = world.order?.d,
    k = world.likes.w;
  orderOf(world);
  likesOf(world);
  if (d === world.order.d && k === world.likes.w) return;
  dirty = true;
  for (const p in world.players) world.players[p].li = likes(world, p);
  tellOrder();
}, 15_000).unref();
/* the clock goes on, also when nobody is here. Its place is written down once a minute, and after every mark at once */
setInterval(() => clock.tick(), 1000).unref();
setInterval(() => (dirty = true), 60_000).unref();
const clockMsg = id => ({ ...clock.msg(), last: clock.latest(24), mine: clock.by(id)?.t || 0 });
function askClock(w, m) {
  clock.tick();
  const city = world.players[w.id];
  if (m.s === 'now') return clockMsg(w.id);
  if (m.s === 'put') {
    if (!w.in.has('block-0')) return { err: 'Go to the Long Clock on Genesis first.' };
    if (!city?.b.length || (BOOKS !== 'off' && (world.books[w.id]?.all || 0) < LEARN) || world.hidden.includes(w.id))
      return { err: `Build a house and play for ${LEARN} minutes first. Then you can leave your words here.` };
    const old = clock.by(w.id);
    if (old && new Date(old.t).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10))
      return { err: 'You were here today. Tomorrow you can leave new words.' };
    const f = HEX.test(m.f) ? m.f : '',
      q = f ? { x: '' } : wordsOf(m.x);
    if (q.err) return q;
    if (!within('clock:' + w.ip, 6)) return { err: 'That is enough for this hour.' };
    const name = wordsOf(city.n),
      k = clock.put({ id: w.id, n: name.x || 'Player ' + city.k, k: city.k }, { x: q.x, f });
    // the next proof of the world holds this mark, and with it everything that came before it in the row
    if (Object.keys(world.stamps).length < MAX_STAMPS) world.stamps[k.a] = Date.now();
    dirty = true;
    flush();
    for (const o of socks) tell(o, { ...clock.msg(), m: k });
    return { m: k };
  }
  if (m.s === 'piece') {
    if (!within('piece:' + w.id, 40)) return { err: 'That is enough for this hour.' };
    const q = clock.piece(clock.job(w.did));
    if (!q) return { err: 'The first ten minutes are not over yet. Come back in a moment.' };
    w.job = q.p;
    return { p: q.p, start: q.start, steps: q.steps, events: q.events, v: q.v };
  }
  if (m.s === 'done') {
    if (w.job !== m.p) return { err: 'This took too long. Try another piece.' };
    w.job = null;
    if (!clock.checked(m.p, String(m.h))) return { err: 'Your end is another one than ours. One of us made a mistake.' };
    w.did = m.p;
    dirty = true;
    const pts = !!city && proved(world, w.id);
    if (pts) tellSeason(w);
    return { ok: true, pts, v: clock.piece(m.p).v };
  }
  return { err: 'Unknown question' };
}
async function ask(w, m) {
  if (m.q === 'clock') return askClock(w, m);
  const mine = world.wallets[w.id],
    city = world.players[w.id];
  if (m.q === 'race') {
    const here = whereOnGenesis(w);
    if (m.s === 'heat') {
      if (!here) return { err: 'Go to Genesis first.' };
      if (!within('heat:' + w.id, 60)) return { err: 'That is enough for this hour.' };
      const r = heats.join(w, city?.n || 'Somebody new');
      if (r.first) for (const o of socks) if (o !== w && !o.race) tell(o, { t: 'call', n: city?.n || 'Somebody new', in: r.in });
      return r;
    }
    if (m.s === 'quit') {
      w.race = null;
      heats.leave(w);
      return {};
    }
    if (m.s === 'go') heats.leave(w);
    const { race: next, err, ms } = race(w.race, m, here);
    w.race = next || null;
    if (m.s === 'gate' || m.s === 'end') heats.at(w, { g: next?.n, ms, out: !!err });
    if (err) return { err };
    if (!ms) return {};
    const old = world.race[w.id];
    if (old?.[0] !== week() || ms < old[1]) {
      world.race[w.id] = [week(), ms];
      stamp(w.id);
    }
    if (world.players[w.id]) {
      lapped(world, w.id, ms, Date.now());
      dirty = true;
      tellSeason(w);
    }
    return { ms };
  }
  if (m.q === 'like') {
    const to = world.players[m.id];
    const r = like(world, w.id, String(m.id), !!to && w.in.has('block-' + to.k), Date.now(), netOf(w.ip));
    if (!r.err) {
      voted(world, m.id, r.n, Date.now());
      stamp(m.id);
    }
    return r;
  }
  if (m.q === 'away') {
    dirty = true;
    return whileAway(world, w.id);
  }
  /* For the step from a browser inside another app to the real one: works once, for a quarter of an hour. */
  if (m.q === 'pass') {
    if (!city || !within('pass:' + w.id, 20)) return { err: 'Try again later.' };
    for (const [k, v] of passes) if (Date.now() > v.t) passes.delete(k);
    const k = crypto.randomBytes(18).toString('base64url');
    passes.set(k, { id: w.id, t: Date.now() + 900_000 });
    return { pass: k };
  }
  /* A recovery code moves a city to a new browser. The code itself stays with the player: here is only its fingerprint. */
  if (m.q === 'keep') {
    if (!HEX.test(m.h) || !within('keep:' + w.id, 20)) return { err: 'Try again later.' };
    for (const h in world.codes) if (world.codes[h] === w.id) delete world.codes[h];
    world.codes[m.h] = w.id;
    dirty = true;
    return {};
  }
  /* Browsers sometimes throw the key away and keep the rest. So each one also keeps a code of its own, see net.js. */
  if (m.q === 'spare') {
    if (!HEX.test(m.h) || !world.players[w.id] || !within('spare:' + w.id, 60)) return { err: 'Try again later.' };
    if (world.spares[m.h] === w.id) return {};
    if (world.spares[m.h]) return { err: 'Try again later.' };
    world.spares[m.h] = w.id;
    const mine = Object.keys(world.spares).filter(h => world.spares[h] === w.id);
    for (const h of mine.slice(0, -8)) delete world.spares[h]; // the last eight browsers
    dirty = true;
    return {};
  }
  if (m.q === 'back') {
    if (!within('back:' + w.ip, 20)) return { err: 'Too many tries. Wait an hour.' };
    const pass = passes.get(String(m.code));
    passes.delete(String(m.code));
    const h = crypto.createHash('sha256').update(String(m.code)).digest('hex'),
      id = pass ? pass.t > Date.now() && world.players[pass.id] && pass.id : world.codes[h] || world.spares[h];
    if (!id) return { err: 'No city has this code.' };
    if (id !== w.id) {
      const mine = world.players[w.id];
      if (w.id === w.key && mine && (mine.len > 40 || mine.b.length > 8))
        return { err: 'This browser already has a grown city. Use another browser.' };
      if (w.id === w.key) forget(w.id);
      world.keys[w.key] = id;
      dirty = true;
    }
    return { k: world.players[id]?.k || 1 };
  }
  if (m.q === 'link-text') return { text: linkText(w.id, w.nonce) };
  if (m.q === 'link') {
    if (
      !ADDR.test(m.addr) ||
      !/^[0-9a-f]{128}$/.test(m.sig) ||
      !signedBy(m.addr, Buffer.from(linkText(w.id, w.nonce)), Buffer.from(m.sig, 'hex'))
    )
      return { err: 'The signature does not match this wallet.' };
    for (const [id, a] of Object.entries(world.wallets))
      if (a === m.addr && id !== w.id) {
        delete world.wallets[id];
        stamp(id);
      } // one wallet, one city
    world.wallets[w.id] = m.addr;
    jobs.delete(w.id);
    stamp(w.id);
    return { addr: m.addr };
  }
  if (m.q === 'unlink') {
    delete world.wallets[w.id];
    jobs.delete(w.id);
    stamp(w.id);
    return {};
  }
  if (m.q === 'stamp') return stampDoc(String(m.h), w.id, 60);
  if (m.q === 'receipt') return receiptOf(String(m.h));
  if (!room4()) return { err: 'Many players are asking. Try again in a moment.' };
  if (m.q === 'check') {
    const p = world.players[m.id],
      s = world.seals[m.id];
    if (!p || !s) return { err: 'This city has no seal.' };
    const r = await readSeal(s.sig, s);
    return { ...r, sig: s.sig };
  }
  if (!mine) return { err: 'Link a wallet first.' };
  if (m.q === 'balance') return { addr: mine, lamports: await balance(mine) };
  if (m.q === 'seal') {
    if (!city?.len) return { err: 'Build something first.' };
    if (jobs.get(w.id)?.sent) return { err: 'Your last seal is still on its way.' };
    const j = await prepare(mine, city);
    jobs.set(w.id, j);
    return { tx: j.tx, from: mine, to: j.to, fee: j.fee, len: j.city.len };
  }
  if (m.q === 'sealed') {
    const j = jobs.get(w.id);
    if (!j || j.sent || Date.now() - j.t > 90_000) {
      if (!j?.sent) jobs.delete(w.id);
      return { err: 'This took too long. Start again.' };
    }
    const c = checkSigned(String(m.tx), j, mine);
    if (c.err) return { err: `Not sent: ${c.err}.` };
    j.sent = true;
    const seal = { ...j.city, sig: c.sig, by: mine, t: Date.now(), slot: 0 };
    console.log('seal', w.id.slice(0, 8), c.sig);
    let st;
    try {
      st = await submit(String(m.tx), c.sig);
    } catch (e) {
      jobs.delete(w.id);
      console.error('A seal was refused:', e.message);
      return { err: 'The chain refused it. Does this wallet hold a little native SOLC for the fee?' };
    }
    jobs.delete(w.id);
    if (st === 'failed') return { err: 'The transaction failed on the chain.' };
    if (st === 'finalized') {
      const r = await readSeal(c.sig, seal).catch(() => null);
      if (r?.ok) {
        seal.slot = r.slot;
        world.seals[w.id] = seal;
        stamp(w.id);
        return { sig: c.sig, slot: r.slot };
      }
    }
    world.late[w.id] = seal;
    dirty = true;
    return {
      sig: c.sig,
      slot: 0,
      err: 'The chain has not confirmed it yet. It will show up here by itself if it arrives. Look up the signature in the explorer before you try again.',
    };
  }
  return { err: 'Unknown question' };
}

// seals that took longer than usual
setInterval(async () => {
  for (const [id, s] of Object.entries(world.late).slice(0, 5)) {
    const r = await readSeal(s.sig, s).catch(() => null);
    if (r?.ok) {
      world.seals[id] = { ...s, slot: r.slot };
      stamp(id);
    }
    if (r?.ok || Date.now() - s.t > 1_800_000) {
      delete world.late[id];
      dirty = true;
    }
  }
}, 60_000).unref();

/* ---------- web ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
/* Behind a proxy every player seems to have the same address. The proxy tells the real one in a header, and only
   the proxy you run may be believed. Railway and Render are known, for your own proxy set TRUST_PROXY=1. */
const IP_HEADER = (
  env.IP_HEADER ||
  (env.RAILWAY_ENVIRONMENT ? 'x-real-ip' : env.RENDER ? 'cf-connecting-ip' : env.TRUST_PROXY === '1' ? 'x-forwarded-for' : '')
).toLowerCase();
const ipOf = q =>
  (IP_HEADER &&
    String(q.headers[IP_HEADER] || '')
      .split(',')
      .at(-1)
      .trim()) ||
  q.socket.remoteAddress;
/* the game's own files, read once and kept ready, small and with a mark so that browsers load them only once */
const files = new Map();
for (const f of fs.readdirSync(PUBLIC, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const full = path.join(f.parentPath, f.name),
    body = fs.readFileSync(full),
    ext = path.extname(f.name),
    url = '/' + path.relative(PUBLIC, full).split(path.sep).join('/');
  files.set(url === '/index.html' ? '/' : url, {
    type: TYPES[ext] || 'application/octet-stream',
    body,
    gz: ['.html', '.js', '.css', '.txt'].includes(ext) ? gzipSync(body, { level: 9 }) : null,
    tag: '"' + crypto.createHash('sha256').update(body).digest('hex').slice(0, 20) + '"',
  });
}
const parse = (u, base) => {
  try {
    return new URL(u, base);
  } catch {
    return null; // strangers send all kinds of nonsense
  }
};
const server = http.createServer((q, r) => {
  const url = parse(q.url, 'http://x');
  if (!url) return void r.writeHead(400).end();
  const send = (code, type, body, more = {}) => {
    r.writeHead(code, {
      'cache-control': 'no-cache',
      'content-type': type,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': CSP,
      ...more,
    });
    r.end(q.method === 'HEAD' ? undefined : body);
  };
  const open = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }; // other projects may use the notary too
  if (url.pathname === '/stamp' && q.method === 'OPTIONS') return send(204, 'text/plain', '', open);
  if (url.pathname === '/stamp' && q.method === 'POST') {
    let b = '';
    q.on('data', c => {
      b += c;
      if (b.length > 500) q.destroy();
    });
    return void q.on('end', () => {
      let h = '';
      try {
        h = String(JSON.parse(b).sha256).toLowerCase();
      } catch {}
      const a = stampDoc(h, 'ip:' + ipOf(q), 60);
      send(a.err ? 400 : 200, 'application/json', JSON.stringify(a), open);
    });
  }
  const rc = url.pathname.match(/^\/receipt\/([0-9a-f]{64})$/);
  if (rc) {
    const a = receiptOf(rc[1]);
    return send(a.err ? 404 : 200, 'application/json', JSON.stringify(a), open);
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return send(405, 'text/plain', 'Method not allowed');
  if (url.pathname === '/health')
    return send(
      200,
      'application/json',
      JSON.stringify({ ok: true, players: Object.keys(world.players).length, online: socks.size, chain: chainMsg() }),
    );
  // the leaderboard as data: the same order as in the game, from what the server knows
  if (url.pathname === '/leaderboard.json') {
    if (Date.now() - board.t > 5000)
      Object.assign(board, { t: Date.now(), L: boardOf(world.players, [...world.hidden, ...Object.keys(world.copies)]) });
    return send(
      200,
      'application/json',
      JSON.stringify({ counts: 'building levels', updated: board.t, cities: board.L.length, top: board.L.slice(0, 100) }),
      open,
    );
  }
  if (!WATCH && /^\/(status(\.json)?|badge\.svg)$/.test(url.pathname)) return send(404, 'text/plain', 'Not here');
  if (url.pathname === '/status') return send(200, 'text/html; charset=utf-8', statusPage(watching.json()));
  if (url.pathname === '/status.json') return send(200, 'application/json', JSON.stringify(watching.json()), open);
  if (url.pathname === '/badge.svg')
    return send(200, 'image/svg+xml', badge(watching.json()), { ...open, 'cache-control': 'public, max-age=60' });
  const base =
      parse(`${/^(localhost|127\.|\[::1)/.test(q.headers.host || '') ? 'http' : 'https'}://${q.headers.host}`)?.origin ||
      'http://localhost',
    ck = url.pathname.match(/^\/clock(?:\/(\d{1,8})|\/piece\/(\d{1,8})\.json|\.json)?$/);
  if (ck) {
    clock.tick();
    if (ck[1]) {
      const h = markPage(clock, +ck[1], base);
      return h ? send(200, 'text/html; charset=utf-8', h) : send(404, 'text/plain', 'Not found');
    }
    if (ck[2]) {
      const p = clock.piece(+ck[2]);
      return p ? send(200, 'application/json', JSON.stringify(p), open) : send(404, 'application/json', '{}', open);
    }
    return url.pathname === '/clock'
      ? send(200, 'text/html; charset=utf-8', clockPage(clock, base))
      : send(200, 'application/json', JSON.stringify({ ...clock.msg(), t: undefined, last: clock.latest(100) }), open);
  }
  if (url.pathname === '/proof')
    return send(
      200,
      'application/json',
      JSON.stringify({ mode: MODE, now: worldMemo(world.players), anchors: anchors.slice(-50).map(x => x.a) }),
    );
  const c = url.pathname.match(/^\/city\/(\d{1,6})$/);
  if (c) {
    const e = Object.entries(world.players).find(([, p]) => p.k === +c[1]);
    return e
      ? send(
          200,
          'application/json',
          JSON.stringify({ k: e[1].k, len: e[1].len, head: e[1].head, hs: e[1].hs, seal: world.seals[e[0]] || null }),
        )
      : send(404, 'application/json', '{}');
  }
  const m = url.pathname.match(/^\/proof\/(\d{10,16})$/);
  if (m) {
    const i = anchors.findIndex(x => x.a.t === +m[1]);
    return i >= 0
      ? send(200, 'application/json', JSON.stringify({ ...anchors[i].a, heads: headsOf(i) }))
      : send(404, 'text/plain', 'Not found');
  }
  const f = files.get(url.pathname);
  if (!f) return send(404, 'text/plain', 'Not found');
  if (q.headers['if-none-match'] === f.tag) return send(304, f.type, undefined, { etag: f.tag });
  const zip = f.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || '');
  send(200, f.type, zip ? f.gz : f.body, { etag: f.tag, vary: 'accept-encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}) });
});

/* ---------- live connections ---------- */
const socks = new Set(),
  rooms = new Map(),
  perIp = new Map();
const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024, perMessageDeflate: { threshold: 4096, concurrencyLimit: 4 } });
server.on('upgrade', (q, s, h) => {
  const o = q.headers.origin || '',
    same = o && parse(o)?.host === q.headers.host;
  const ip = ipOf(q);
  if (q.url !== '/ws' || !(same || ORIGINS.includes(o)) || (perIp.get(ip) || 0) >= MAX_PER_IP) return s.destroy();
  wss.handleUpgrade(q, s, h, w => {
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    w.on('close', () => {
      const n = perIp.get(ip) - 1;
      n > 0 ? perIp.set(ip, n) : perIp.delete(ip);
    });
    connect(w, ip);
  });
});
const tell = (w, m) => {
  if (w.readyState === 1 && w.bufferedAmount < 2e6) w.send(JSON.stringify(m));
};
const all = m => {
  const s = JSON.stringify(m);
  for (const w of socks) if (w.readyState === 1) w.send(s);
};
function leave(w, name) {
  const r = rooms.get(name);
  if (!r?.delete(w)) return;
  w.in.delete(name);
  for (const o of r.keys()) tell(o, { t: 'left', r: name, peer: w.peer });
  if (!r.size) rooms.delete(name);
}

function connect(w, ip) {
  Object.assign(w, {
    ip,
    id: null,
    key: null,
    race: null,
    peer: crypto.randomBytes(9).toString('hex'),
    nonce: crypto.randomBytes(32).toString('hex'),
    in: new Set(),
    alive: true,
    tokens: 120,
    last: Date.now(),
    wrote: 0,
    since: Date.now(),
    spot: null, // where this player was last seen, and when
  });
  tell(w, { t: 'hello', nonce: w.nonce, peer: w.peer });
  const late = setTimeout(() => w.id || w.close(4001, 'sign in'), 15_000);
  w.on('pong', () => {
    w.alive = true;
  });
  w.on('close', () => {
    clearTimeout(late);
    socks.delete(w);
    heats.leave(w);
    for (const n of [...w.in]) leave(w, n);
  });
  w.on('error', () => {});
  w.on('message', raw => {
    const now = Date.now();
    w.tokens = Math.min(120, w.tokens + ((now - w.last) / 1000) * 45);
    w.last = now;
    if (--w.tokens < 0) return w.tokens < -200 ? w.close(4008, 'too fast') : undefined;
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (!isObj(m)) return;
    if (!w.id) {
      if (m.t !== 'auth' || !/^[0-9a-f]{64}$/.test(m.key) || !/^[0-9a-f]{128}$/.test(m.sig)) return w.close(4001, 'sign in');
      const key = crypto.createPublicKey({
        key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(m.key, 'hex')]),
        format: 'der',
        type: 'spki',
      });
      if (!crypto.verify(null, Buffer.from('classiccity-login:' + w.nonce), key, Buffer.from(m.sig, 'hex')))
        return w.close(4001, 'bad signature');
      w.key = m.key;
      sameOwner(m.key);
      w.id = world.keys[m.key] || m.key; // a browser that came back with a recovery code
      // one city, one open game: the newest wins, and the older one stops saving
      for (const o of socks) if (o.id === w.id) tell(o, { t: 'moved' });
      socks.add(w);
      return tell(w, {
        t: 'world',
        id: w.id,
        admin: ADMINS.has(w.id),
        players: world.players,
        save: world.saves[w.id] || null,
        hidden: world.hidden,
        chain: chainMsg(),
        order: orderMsg(world, w.id),
        season: seasonMsg(world, w.id),
        clock: clockMsg(w.id),
        status: WATCH ? watching.msg() : undefined,
      });
    }
    if (m.t === 'ask' && Number.isInteger(m.n))
      return void ask(w, m)
        .catch(e => {
          console.error('Wallet request failed:', e.message);
          return { err: LATER };
        })
        .then(a => tell(w, { t: 'answer', n: m.n, a }));
    if (m.t === 'set') return tell(w, { t: 'ack', n: m.n, err: safeWrite(w, String(m.path), m.data) });
    if (m.t === 'join' && /^[a-z0-9][a-z0-9_.-]{0,47}$/.test(m.r) && w.in.size < 4) {
      const r = rooms.get(m.r) || rooms.set(m.r, new Map()).get(m.r),
        k = /^block-(\d+)$/.exec(m.r)?.[1];
      if (k > 0) {
        const [owner] = Object.entries(world.players).find(([, p]) => p.k === +k) || [];
        if (owner && owner !== w.id && ![...socks].some(o => o.id === owner)) {
          visited(world, owner, w.id);
          dirty = true;
        }
      }
      r.set(w, {});
      w.in.add(m.r);
      return tell(w, { t: 'room', r: m.r, peers: [...r].filter(([o]) => o !== w).map(([o, p]) => ({ peer: o.peer, by: o.id, p })) });
    }
    if (m.t === 'leave') return leave(w, m.r);
    if (m.t === 'here' && w.in.has(m.r) && isObj(m.p) && JSON.stringify(m.p).length < 4096) {
      const r = rooms.get(m.r);
      r.set(w, m.p);
      if (m.r.startsWith('block-')) moved(w, m.p);
      const s = JSON.stringify({ t: 'peer', r: m.r, peer: w.peer, by: w.id, p: m.p });
      for (const o of r.keys()) if (o !== w && o.readyState === 1 && o.bufferedAmount < 5e5) o.send(s);
    }
  });
}
const bookOf = id => (world.players[id] ? (world.books[id] ??= {}) : null);
/* gifts that could not all arrive on one day */
setInterval(() => {
  if (BOOKS !== 'on') return;
  for (const [id, p] of Object.entries(world.players)) {
    const sent = world.books[id]?.g;
    if (!sent || !Object.keys(sent).some(k => GIFTS.some(q => (sent[k][q] || 0) > (p.gift?.[k]?.[q] || 0)))) continue;
    const g = deliver(sent, p.gift, bookOf, Date.now());
    if (JSON.stringify(g) === JSON.stringify(p.gift)) continue;
    p.gift = g;
    dirty = true;
    all({ t: 'doc', id, d: p });
  }
}, 600_000).unref();
/* one line in the log for each player, kind of trouble and ten minutes */
const GIFTS = [...GOODS, 'solc'],
  NEWER = 'there is a new version, reload the page',
  told = new Map();
function refused(id, e, d) {
  const k = id + e;
  if (Date.now() - (told.get(k) || 0) < 600_000) return;
  if (told.size > 5000) told.clear();
  told.set(k, Date.now());
  // enough to recognize an honest player who asks for help
  const more = e.startsWith('start here')
    ? ` name ${JSON.stringify(d.n)}, ${levels(d.b)} building levels, ${d.len} entries, ${Math.round(d.hold)} SOLC, ${Math.round(d.pn / 6e4)} minutes of hashes`
    : '';
  console.warn('refused', id.slice(0, 8), e + more);
}
function suspect(id, q) {
  const what = q.err || 'more than the books allow: ' + Object.keys(q.short).join(', '),
    k = id + what;
  if (Date.now() - (told.get(k) || 0) < 600_000) return;
  if (told.size > 5000) told.clear();
  told.set(k, Date.now());
  console.warn(
    `books (${BOOKS})`,
    id.slice(0, 8),
    what,
    JSON.stringify(q.short, (_, v) => (typeof v === 'number' ? Math.round(v) : v)),
  );
}
/* minutes of play: only those in which somebody moves through the world */
function moved(w, p) {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || p.i) return;
  const now = Date.now(),
    d = w.spot ? Math.hypot(p.x - w.spot[0], p.z - w.spot[1]) : 9;
  if (d < 0.6) return;
  const book = world.books[w.id];
  const step = w.spot ? Math.min(4, (now - w.spot[2]) / 1000) : 0.1;
  if (book) awake(book, now, step);
  if (world.players[w.id]?.b.length && played(world, w.id, step, w.in.has('block-0'), now)) {
    dirty = true;
    tellSeason(w);
  }
  w.spot = [p.x, p.z, now];
}
// one odd message must never take the world down
function safeWrite(w, path, data) {
  try {
    return write(w, path, data);
  } catch (e) {
    console.error('A write failed:', e);
    return 'something went wrong';
  }
}
function write(w, p, d) {
  if (p === 'players/' + w.id) {
    if (Date.now() - w.wrote < 400) return 'slow down';
    if (!world.players[w.id] && Object.keys(world.players).length >= MAX_PLAYERS) return 'the chain is full';
    if (!world.players[w.id] && !within('new:' + w.ip, MAX_NEW)) return 'many new cities came from your connection, try again in an hour';
    if (JSON.stringify(d)?.length > 48_000) return 'too large';
    // the host has let this one in: the page is read like the first one, and all that came before stays
    const grown = !!world.grown[w.id],
      { [w.id]: gone, ...others } = grown ? world.players : {},
      ground = grown ? others : world.players,
      known = grown || admitted(w.id);
    if (grown && d.len < gone.len) return 'history got shorter';
    const book = grown ? { all: world.books[w.id]?.all, hold: world.books[w.id]?.hold } : { ...world.books[w.id] },
      e = checkBlocks(d, classic.knows) || checkPlayer(w.id, d, ground, Date.now(), book, BOOKS === 'on', known);
    if (e) {
      refused(w.id, e, d);
      return e;
    }
    const old = world.players[w.id];
    if (BOOKS !== 'off') {
      const q = d.r ? audit(w.id, d, ground, Date.now(), book, w.since, mostPeople, known) : { err: old ? NEWER : '', short: {} };
      if (q.err || Object.keys(q.short).length) suspect(w.id, q);
      if (BOOKS === 'on') {
        if (q.err) return q.err;
        if (grown) book.a.solc = d.hold;
        else if (q.hold !== undefined) d.hold = q.hold;
        if (d.sk > d.hold) d.sk = d.hold;
      } else if (q.err || !d.r)
        delete book.a; // only watching: begin again from what the browser says
      else {
        book.a.solc = d.hold;
        for (const k of GOODS) book.a[k] = Math.max(0, Math.min(5000, +d.r[k] || 0));
      }
    }
    // what is in somebody's purse and what is still being built is between that player and the server
    delete d.r;
    book.w = d.w || [];
    book.net = netOf(w.ip);
    delete d.w;
    w.wrote = Date.now();
    world.books[w.id] = book;
    // what somebody sends you is yours to receive, on top of what you earn
    for (const k in d.gift || {}) {
      const n = (d.gift[k].solc || 0) - (old?.gift?.[k]?.solc || 0);
      if (n > 0 && world.books[k]) world.books[k].hold = Math.min(6000, (world.books[k].hold ?? 2500) + n);
    }
    if (BOOKS === 'on') d.gift = deliver(d.gift || {}, old?.gift, bookOf, Date.now());
    world.players[w.id] = {
      ...d,
      ac: BOOKS === 'off' || (book.all || 0) >= KNOWN ? 1 : 0,
      born: old?.born || Date.now(),
      at: Date.now(),
      up: since(old, d.b, Date.now()),
      wa: world.wallets[w.id],
      sl: world.seals[w.id],
      rc: world.race[w.id] || null,
      li: likes(world, w.id),
    };
    delete world.grown[w.id];
    dirty = true;
    all({ t: 'doc', id: w.id, d: world.players[w.id] });
    if (credit(world, w.id, grown ? null : old, d)) {
      tellOrder();
      if (gave(world, w.id, world.order.who[w.id], Date.now())) tellSeason(w);
    }
    return '';
  }
  if (p === `data/users/${w.id}/save`) {
    if (!isObj(d) || typeof d.s !== 'string' || d.s.length > 220_000) return 'bad save';
    world.saves[w.id] = { s: d.s, t: +d.t || 0 };
    dirty = true;
    return '';
  }
  if (p === 'mod/hidden' && ADMINS.has(w.id)) {
    world.hidden = (Array.isArray(d?.ids) ? d.ids : []).filter(i => HEX.test(i)).slice(0, 5000);
    clock.hideOf(world.hidden);
    dirty = true;
    all({ t: 'hidden', ids: world.hidden });
    return '';
  }
  return 'not yours';
}
setInterval(() => {
  for (const w of wss.clients) {
    if (!w.alive) {
      w.terminate();
      continue;
    }
    w.alive = false;
    w.ping();
  }
}, 30_000).unref();

/* ---------- proofs ---------- */
async function anchor() {
  const notes = Object.keys(world.stamps),
    list = [...heads(world.players), ...notes.map(noteLine)].sort(),
    memo = memoOf(list);
  if (!memo || memo === anchors.at(-1)?.a.memo) return null;
  const a = { t: Date.now(), n: list.length, memo, heads: list, block: classic.now(), sig: '', state: MODE };
  if (MODE === 'send')
    try {
      a.state = (
        await publishProof(memo, s => {
          a.sig = s;
        })
      ).state;
    } catch (e) {
      console.error(e.refused || !a.sig ? 'The proof was not sent:' : 'The proof may not have arrived:', e.message);
      if (!a.sig || e.refused) return null;
      a.state = await status(a.sig, 5);
    }
  if (a.state === 'failed') return null;
  if (a.sig) a.slot = (await readProof(a.sig, memo).catch(() => null))?.slot || 0;
  const line = JSON.stringify(a);
  fs.appendFileSync(ANCHORS, line + '\n'); // first on disk, then in memory
  remember(a, Buffer.byteLength(line));
  for (const h of notes) delete world.stamps[h];
  dirty = true;
  console.log(a.state, memo, a.sig);
  return a;
}
setInterval(() => anchor().catch(e => console.error(e)), EVERY).unref();
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, () => {
    flush();
    watching.flush();
    for (const w of wss.clients) w.close(1001, 'restart'); // players come back by themselves
    process.exit(0);
  });
server.listen(PORT, HOST, () => console.log(`CLASSIC CITY on http://${HOST}:${PORT} (proofs: ${MODE}, every ${EVERY / 60_000} min)`));
