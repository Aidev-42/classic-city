/* ================= The network of your city =================
   A small cluster that really does what a Solana cluster does: residents send transactions, RPC nodes take
   them in, one validator leads for four slots and puts them in a block, the others vote. With two thirds of
   the stake online a block is confirmed, and 32 slots later it is final. */
const INFRA = { val: 1, rpc: 1, relay: 1, arch: 1, port: 1 },
  NW = {
    pot: 0,
    s: 0,
    q: 0,
    frac: 0,
    lost: 0,
    tps: 0,
    base: 0,
    cap: 12,
    vcap: 12,
    on: 1,
    conf: 0,
    fin: 0,
    run: 0,
    h: 1,
    lead: null,
    blocks: [],
    acts: [],
    vals: [],
    stake: 0,
    made: 0,
    skips: 0,
    next: 60,
    jq: [],
    self: null,
    seen: { n: 0, last: '' },
    selfT: 8,
    relT: 6,
    smoke: 0,
    hurt: 0, // mood lost to dark nodes, up to six points
  };
const up1 = b => done(b) || b.lv > 1,
  lvl = b => (done(b) ? b.lv : b.lv - 1),
  live = b => up1(b) && !(b.off > 0),
  on1 = id => G.b.filter(b => b.id === id && live(b)),
  netOn = () => NW.vals.length || on1('rpc').length,
  netF = () => (netOn() ? 0.55 + 0.45 * NW.h : 1);
/* what one block takes in. A Validator at the highest level packs in parallel and keeps up with any number of RPC nodes:
   with a fixed limit the network of a city above a thousand people stayed slow, whatever the player built */
const blockCap = v => (!v ? 12 : lvl(v) >= TYPE.val.max ? Math.max(20 * lvl(v), NW.cap) : 20 * lvl(v));
function netSum() {
  NW.vals = G.b.filter(b => b.id === 'val' && up1(b));
  NW.stake = NW.vals.reduce((a, b) => a + lvl(b), 0);
  NW.base =
    city.pop * 0.07 +
    G.b.reduce(
      (a, b) => a + ((live(b) && { shop: 0.6, cafe: 0.4, amm: 1.2, launch: 1, arena: 0.8, port: 0.5 }[b.id]) || 0) * (b.lv || 1),
      0,
    );
  NW.cap = 8 + on1('rpc').reduce((a, b) => a + 14 * lvl(b), 0) * (city.pw < 1 ? 0.6 : 1);
  NW.vcap = blockCap(NW.vals.length ? NW.lead || NW.vals[0] : null);
  NW.on = NW.stake ? NW.vals.filter(live).reduce((a, b) => a + lvl(b), 0) / NW.stake : 1;
}
/* four slots each, weighted by stake, the same for everybody who looks */
function leaderAt(s) {
  if (!NW.stake) return null;
  let r = Math.imul(Math.floor(s / 4) + 1, 2654435761) >>> 8;
  r %= NW.stake;
  for (const v of NW.vals) {
    r -= lvl(v);
    if (r < 0) return v;
  }
  return NW.vals[0];
}
const nameOf = b => (b ? `${TYPE[b.id].n}${NW.vals.length > 1 && b.id === 'val' ? ' ' + (NW.vals.indexOf(b) + 1) : ''}` : 'PoH Clock');
function netSlot(s) {
  const dt = CH.r / 1000,
    load = NW.base * (1 + 0.7 * night) * dt,
    L = leaderAt(s),
    ok = !L || live(L),
    alive = NW.on >= 2 / 3 - 1e-9,
    take = Math.min(load, NW.cap * dt);
  NW.lead = L;
  NW.vcap = blockCap(L);
  NW.lost += load - take;
  NW.q = Math.min(NW.q + take, NW.cap * 8);
  const n = ok ? Math.min(NW.q, NW.vcap * dt * 2.5) : 0;
  NW.q -= n;
  NW.frac += n;
  const tx = Math.floor(NW.frac);
  NW.frac -= tx;
  NW.tps += (n / dt - NW.tps) * 0.08;
  const h = load > 0.001 ? Math.min(1, take / load) * (NW.q > NW.cap * 3 ? 0.55 : 1) * (alive ? 1 : 0) : alive ? 1 : 0;
  NW.h += (h - NW.h) * 0.03;
  const b = {
    s,
    ln: nameOf(L),
    skip: !ok,
    tx,
    v: NW.vals.filter(live).length,
    w: ok ? NW.acts.splice(0, 40) : [],
    h: ok ? w2h(ph).slice(0, 24) : '',
  };
  NW.blocks.push(b);
  if (NW.blocks.length > 240) NW.blocks.splice(0, 60);
  if (ok) {
    NW.made++;
    if (L) {
      L.made = (L.made || 0) + 1;
      const f = NW.pot * 0.5;
      NW.pot = 0;
      X.back += f;
      const put = Math.min(f, Math.max(0, stCap(L) - L.st));
      L.fee = (L.fee || 0) + put;
      L.st += put;
      X.back += f - put;
    }
    orbit(L, b.w.length > 0);
  } else NW.skips++;
  if (alive) {
    if (ok) NW.conf = s;
    NW.fin = Math.max(NW.fin, s - 31);
    NW.run++;
  } else NW.run = 0;
  bridgeWork();
}
/* slow hashing jobs are cut into small pieces, so the picture never stutters */
function later(L, from, cb) {
  NW.jq.push({ L: L.slice(), h: h2w(from), i: 0, k: 0, n: 0, cb });
}
function netWork() {
  const j = NW.jq[0];
  if (!j) return;
  let left = 1500;
  while (left > 0 && j.i < j.L.length) {
    const e = j.L[j.i];
    if (!(e.d >= 0 && e.d <= CHECK + PER)) {
      NW.jq.shift();
      return j.cb(false, j.n);
    }
    const m = Math.min(left, e.d - j.k);
    spinHash(j.h, m);
    j.k += m;
    j.n += m;
    left -= m + 20;
    if (j.k >= e.d) {
      j.h = mixIn(j.h, e.w);
      if (w2h(j.h) !== e.h) {
        NW.jq.shift();
        return j.cb(false, j.n);
      }
      j.i++;
      j.k = 0;
    }
  }
  if (j.i >= j.L.length) {
    NW.jq.shift();
    j.cb(true, j.n);
  }
}
const headOk = p => {
  if (!(p.len > 0 && p.hs.length === Math.min(40, p.len) && p.hs.at(-1) === p.head && p.hs.every(Boolean))) return false;
  const s = G.signs[p.id];
  if (s && p.len >= s.i && p.len - s.i < p.hs.length && p.hs[p.hs.length - 1 - (p.len - s.i)].slice(0, 16) !== s.h) return false;
  return !!p.tail && p.tail.l.at(-1)?.h === p.head;
};
function netTick(dt) {
  const s = wSlot();
  if (!NW.s || s < NW.s) {
    NW.s = s - 1;
    NW.fin = 0;
    for (const q of G.br) q.s = Math.min(q.s, s);
  }
  let n = Math.min(4, s - NW.s);
  NW.s = s - n;
  while (n-- > 0) netSlot(++NW.s);
  if ((NW.selfT -= dt) <= 0) {
    NW.selfT = 30;
    const [L, h] = lastOf(6);
    if (L.length && h && on1('val').length && NW.jq.length < 3) later(L, h, (ok, n) => (NW.self = { ok, n }));
  }
  if ((NW.relT -= dt) <= 0) {
    const r = on1('relay')[0];
    NW.relT = r ? 20 / r.lv : 20;
    if (r && N.uid) {
      const p = others().find(p => p.len > 0 && G.signs[p.id]?.i !== p.len);
      if (p) {
        const bad = () => {
          NW.seen.last = `${p.n}: the history does not add up`;
        };
        if (!headOk(p)) bad();
        else
          later(p.tail.l, p.tail.f, (ok, n) => {
            if (!ok) return bad();
            G.signs[p.id] = { i: p.len, h: p.head.slice(0, 16) };
            NW.seen.n++;
            pubT = Math.min(pubT, 1);
            NW.seen.last = `${p.n}: ${n.toLocaleString('en')} hashes, all correct`;
            tick('sign', 1);
          });
      }
    }
  }
  {
    const n = G.b.filter(b => b.off > 0).length;
    NW.hurt = n ? Math.min(6, NW.hurt + dt * 0.1 * n) : Math.max(0, NW.hurt - dt * 0.3);
  }
  // nodes go down now and then. Whoever stands next to one restarts it
  for (const b of G.b)
    if (b.off > 0) {
      let near = 0;
      if (home()) {
        if (Math.hypot(b.x - P.p.x, b.z - P.p.z) < 8) near = 1;
        for (const a of AV.values()) if (Math.hypot(b.x - a.p.x, b.z - a.p.z) < 8) near++;
      }
      b.off -= dt;
      b.fx = Math.max(0, (b.fx || 0) + (near ? dt * near * (has('snap') ? 2 : 1) : -dt * 0.5));
      if (near && b.fx < 2.4) chargeFx(b, b.fx / 2.4, dt);
      if (b.fx >= 2.4 || b.off <= 0) restart(b, b.fx >= 2.4);
    }
  if (home() && play && G.step >= 17 && !NW.vals.some(b => b.off > 0) && (NW.next -= dt * (1 + night * 0.6)) <= 0) {
    const c = G.b.filter(b => INFRA[b.id] && live(b));
    NW.next = rand(100, 170);
    if (c.length) {
      const b = c[(Math.random() * c.length) | 0];
      b.off = 90;
      b.fx = 0;
      refresh();
      entry(`${b.id} offline ${b.i} ${b.j}`);
      playSound('off', b);
    }
  }
}
function restart(b, mine) {
  b.off = 0;
  b.fx = 0;
  refresh();
  entry(`${b.id} online ${b.i} ${b.j}`);
  if (home()) {
    burst(V(b.x, b.y + (b.top || 5), b.z), 46, [GR, CY, '#fff'], 9);
    wakeUp(b.x, b.y, b.z, 13);
  }
  if (mine) {
    G.fix++;
    tick('fix', 1);
    xp(10);
    {
      const g = grant(5, 'for restarting a node');
      playSound('boot', b);
      say(`${nameOf(b)} is back`, `${g} SOLC for the repair.`, 2.6);
    }
  } else say(`${nameOf(b)} is back`, 'The night shift restarted it.', 2.6);
}
const netState = () =>
  !netOn()
    ? ['Starting', 0]
    : NW.on < 2 / 3 - 1e-9
      ? ['No finality', 2]
      : G.b.some(b => b.off > 0)
        ? ['Node down', 1]
        : NW.h < 0.8
          ? ['Slow', 1]
          : ['Healthy', 0];
/* what to do about a slow network, in one line. People send most at night, that is when it has to be enough.
   A block takes in up to 50 transactions a second for each level of the Validator that leads, and at level 3 as many as the
   RPC nodes hand over, see blockCap */
function netFix() {
  const peak = NW.base * 1.7,
    more = Math.ceil((peak - NW.cap) / (city.pw < 1 ? 8.4 : 14)),
    lv = Math.min(TYPE.val.max, Math.ceil(peak / 50)),
    weak = NW.vals.filter(b => lvl(b) < lv).length,
    L = [];
  if (city.pw < 1) L.push('RPC nodes are slow without enough power.');
  if (more > 0) L.push(`Build or upgrade RPC nodes, ${more} more ${more === 1 ? 'level' : 'levels'} in all.`);
  if (weak) L.push(`Upgrade ${NW.vals.length === 1 ? 'your Validator' : 'all Validators'} to level ${lv}.`);
  return L.join(' ');
}
/* what the network needs most, if anything */
function netNeed() {
  if (!NW.vals.length) return null;
  const peak = NW.base * 1.7;
  if (peak > NW.cap) {
    const b = on1('rpc').filter(b => done(b) && b.lv < 3)[0];
    return b ? ['up', b, 'More transactions than your RPC node can take'] : ['rpc', null, 'More transactions than your RPC nodes can take'];
  }
  if (peak > 20 * Math.min(...NW.vals.map(lvl))) {
    const b = NW.vals.filter(b => done(b) && b.lv < 3).sort((a, b) => a.lv - b.lv)[0];
    if (b) return ['up', b, 'Blocks are full. Upgrade a Validator'];
  }
  return null;
}
