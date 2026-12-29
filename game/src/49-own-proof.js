/* ================= Your Proof of History =================
   The hash chain of this player, to look at and to check. There is one card, and it moves between "Your city" and "Together",
   so a check that runs goes on while the page around it is drawn again. The work is done in small pieces: nothing stands still. */
const OP = { box: null, run: 0, busy: false, ok: null, bad: 0, len: -1, look: -1, at: -1, marks: new Map(), fake: null, t: 0, r: {} },
  OPN = 6, // entries you see
  OPV = 12; // entries the button checks
/* the 64 signs of a hash as a square of light, the same picture as on the Long Clock */
const hashPic = (size = 48) => el('canvas', { width: 64, height: 64, class: 'hpic', style: `width:${size}px`, ariaHidden: 'true' });
function drawHash(c, h) {
  if (c.h === h) return;
  c.h = h;
  const x = c.getContext('2d');
  x.fillStyle = '#06120e';
  x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i++) {
    x.fillStyle = '#' + lcColor(parseInt(h[i], 16) || 0).getHexString();
    x.fillRect((i % 8) * 8 + 1, (i >> 3) * 8 + 1, 6, 6);
  }
}
/* the last real block that went into this chain, and how many hashes lie on top of it */
function lastBlock() {
  let n = G.poh.s;
  for (let i = G.ledger.length - 1; i >= 0; i--) {
    const m = /^block (\d+) ([1-9A-HJ-NP-Za-km-z]{32,44})$/.exec(G.ledger[i].w);
    if (m) return { s: +m[1], h: m[2], n };
    n += G.ledger[i].d + 1;
  }
  return null;
}
/* the same work again, entry by entry. on(i, ok) hears about each one. Returns the place of the first wrong one, or -1 */
async function checkChain(L, from, on, step) {
  const run = ++OP.run; // a new check ends the one before
  let h = h2w(from),
    n = 0,
    t0 = performance.now();
  const all = L.reduce((a, e) => a + e.d, 0) || 1;
  for (let i = 0; i < L.length; i++) {
    const e = L[i];
    if (!(e.d >= 0 && e.d <= CHECK + PER)) return i;
    for (let k = e.d; k > 0; k -= 4000) {
      spinHash(h, Math.min(k, 4000));
      n += Math.min(k, 4000);
      if (performance.now() - t0 < 28) continue;
      step?.(n / all, n);
      await new Promise(r => setTimeout(r));
      if (run !== OP.run) return null;
      t0 = performance.now();
    }
    h = mixIn(h, e.w);
    const ok = w2h(h) === e.h;
    on?.(i, ok);
    if (!ok) return i;
  }
  step?.(1, n);
  return -1;
}
/* a look at the newest entries whenever the card opens */
async function ownLook() {
  if (OP.busy || OP.look === G.len || OP.len === G.len || !G.ledger.length) return;
  const [L, h] = lastOf(3),
    len = G.len;
  if (!h) return;
  OP.look = len;
  const bad = await checkChain(L, h, (i, ok) => OP.marks.set(len - L.length + i + 1, ok));
  OP.look = -1;
  if (bad === null) return;
  OP.len = len;
  OP.ok = bad < 0;
  OP.bad = bad < 0 ? 0 : len - L.length + bad + 1;
  ownDraw();
}
async function ownVerify() {
  if (OP.busy) return;
  const { bar, out } = OP.r,
    [L, h] = lastOf(OPV),
    len = G.len;
  if (!L.length || !h) return put(out, 'Do something first, or wait a minute.');
  OP.busy = true;
  OP.fake = null;
  OP.marks.clear();
  ownDraw();
  bar.hidden = false;
  put(out, '');
  const t0 = performance.now();
  let n = 0;
  const bad = await checkChain(
    L,
    h,
    (i, ok) => {
      OP.marks.set(len - L.length + i + 1, ok);
      ownRows();
    },
    (p, m) => {
      bar.value = p;
      n = m;
    },
  );
  bar.hidden = true;
  OP.busy = false;
  OP.len = len;
  OP.ok = bad < 0;
  OP.bad = bad < 0 ? 0 : len - L.length + bad + 1;
  ownDraw();
  playSound(bad < 0 ? 'goal' : 'error');
  put(
    out,
    bad < 0
      ? `Your browser made ${n1(n)} hashes again in ${((performance.now() - t0) / 1000).toFixed(1)} seconds. The last ${L.length === 1 ? 'entry is' : L.length + ' entries are'} correct.`
      : `Entry ${n1(OP.bad)} does not fit its hash. The history on this device was changed or damaged.`,
  );
}
/* what happens to somebody who changes the past. It is done to a copy */
async function ownCheat() {
  if (OP.busy) return;
  const { bar, out } = OP.r,
    [L, h] = lastOf(OPN),
    len = G.len;
  if (L.length < 2 || !h) return put(out, 'There is not enough history yet. Come back in a minute.');
  const at = Math.floor(L.length / 2) - 1,
    no = len - L.length + 1,
    copy = L.map((e, i) => (i === at ? { ...e, w: 'one million SOLC for me' } : e));
  OP.busy = true;
  OP.fake = { no: no + at, w: copy[at].w };
  OP.marks.clear();
  ownRows();
  bar.hidden = false;
  put(out, `Somebody writes a lie into entry ${n1(no + at)}. Checking.`);
  await checkChain(
    copy,
    h,
    (i, ok) => {
      OP.marks.set(no + i, ok);
      ownRows();
    },
    p => (bar.value = p),
  );
  for (let i = at; i < L.length; i++) OP.marks.set(no + i, false);
  bar.hidden = true;
  OP.busy = false;
  ownRows();
  playSound('error');
  put(
    out,
    `Caught. One changed line gives another hash, and everything after it stands on that hash. This was only a copy: your own chain is untouched.`,
  );
}
function ownRows() {
  const L = G.ledger.slice(-OPN),
    first = G.len - L.length + 1;
  OP.at = G.len;
  OP.r.rows.replaceChildren(
    ...L.map((e, i) => {
      const no = first + i,
        lie = OP.fake?.no === no,
        ok = OP.marks.get(no),
        c = hashPic(42);
      drawHash(c, e.h);
      return el(
        'li',
        { class: ok === undefined ? '' : ok ? 'ok' : 'bad' },
        c,
        el(
          'div',
          {},
          el('b', {}, `${n1(no)}. ${cap1(lie ? OP.fake.w : label(e.w))}`),
          el('span', {}, `after ${n1(e.d)} ${e.d === 1 ? 'hash' : 'hashes'}`),
          el('code', {}, e.h.slice(0, 24) + '…'),
        ),
        el('i', {}, ok === undefined ? '' : ok ? 'Correct' : 'Wrong'),
      );
    }).reverse(),
  );
}
function ownFacts() {
  const k = chainKind(),
    o = window.__server && N.uid ? N.all.get(N.uid) : null;
  OP.r.facts.replaceChildren(
    kv([
      [k === 'guess' ? 'Current slot, estimated' : `Current slot of ${cName()}`, (k === 'guess' ? '≈' : '') + n1(wSlot())],
      ['Entries in your chain', n1(G.len)],
      ...(o?.len ? [['Checked by the server', o.len >= G.len ? 'all of them' : `up to entry ${n1(o.len)}`]] : []),
    ]),
  );
}
/* all that does not change every moment */
function ownDraw() {
  const R = OP.r,
    k = chainKind(),
    b = lastBlock(),
    no = OP.ok === false,
    refused = !no && publish.e,
    cls = !G.len || OP.ok === null ? 'wait' : no || refused ? 'bad' : 'ok';
  R.sign.className = 'pst ' + cls;
  put(
    R.stat,
    !G.len
      ? 'No history yet'
      : OP.ok === null
        ? 'Checking'
        : no
          ? 'Something is off'
          : refused
            ? 'Not accepted by the server'
            : 'Chain valid',
  );
  put(
    R.why,
    !G.len
      ? 'Do something, and it is written down here.'
      : OP.ok === null
        ? 'Your browser looks at the newest entries.'
        : no
          ? `Entry ${n1(OP.bad)} does not fit its hash.`
          : refused
            ? `It said: ${publish.e}`
            : 'Every entry fits the one before it.',
  );
  ownFacts();
  R.block.replaceChildren(
    el('h3', {}, 'The last real block in your chain'),
    ...(b
      ? [
          el('code', { class: 'root' }, b.h),
          fineP(
            `Block hash of slot ${n1(b.s)} on ${cName()}. You have made ${n1(b.n)} hashes since. Nobody could know this hash before the block was there, so all of them came after it.${k === 'guess' ? ' The chain does not answer right now. Your own chain goes on, and the next block goes in as soon as it is back.' : ''}`,
          ),
        ]
      : [
          fineP(
            window.__server
              ? 'None yet. About once a minute the newest block hash of Solana Classic goes into your chain.'
              : 'Only the online version can read real blocks. Your own chain works without them.',
          ),
        ]),
  );
  ownRows();
}
function ownProof() {
  if (!OP.box) {
    const R = OP.r;
    R.pic = hashPic(84);
    R.n = el('b', {});
    R.now = el('code', {});
    R.stat = el('b', {});
    R.why = el('span', {});
    R.sign = el('div', { class: 'pst wait', role: 'status' }, R.stat, R.why);
    R.facts = el('div', {});
    R.block = el('div', {});
    R.rows = el('ol', { class: 'prow' });
    R.bar = el('progress', { max: 1, value: 0, hidden: true, ariaLabel: 'How much is checked' });
    R.out = el('output', { class: 'fine' });
    OP.box = el(
      'div',
      { class: 'poh' },
      R.sign,
      el('div', { class: 'pnow' }, R.pic, el('div', {}, R.n, R.now)),
      el(
        'p',
        {},
        'Your browser makes 1,000 hashes a second, each one from the one before. What you do is mixed in between. So everybody can see what came first, and nobody can change it later without being caught.',
      ),
      R.facts,
      el('div', { class: 'btns' }, btn('Verify my chain', ownVerify, false, 'go'), btn('What if somebody cheats?', ownCheat)),
      R.bar,
      R.out,
      R.rows,
      R.block,
    );
  }
  // a page that is only drawn again keeps what you have just read
  if (!OP.busy && !(OP.box.isConnected && OP.box.offsetParent)) {
    OP.marks.clear();
    OP.fake = null;
    put(OP.r.out, '');
  }
  ownDraw();
  OP.t = 0;
  ownLook();
  return OP.box;
}
/* the count and the newest hash, four times a second and only while somebody looks */
function ownTick(dt) {
  if (!OP.box?.isConnected || (OP.t -= dt) > 0 || OP.box.offsetParent === null) return;
  OP.t = 0.25;
  const h = w2h(ph);
  put(OP.r.n, `Hash ${G.poh.n.toLocaleString('en')}`);
  put(OP.r.now, h);
  drawHash(OP.r.pic, h);
  ownFacts();
  if (OP.at !== G.len && !OP.busy && !OP.fake) {
    ownDraw();
    ownLook();
  }
}
