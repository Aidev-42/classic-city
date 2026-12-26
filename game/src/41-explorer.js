/* ================= Explorer: the blocks of your own city, live ================= */
const SITE = 'https://solanaclassic.io',
  REAL = {
    val: ['Validators', '/roadmap'],
    rpc: ['Public RPC', '/docs#rpc'],
    port: ['Bridge', '/bridge'],
    amm: ['Markets', '/markets'],
    launch: ['Launchpad', '/launchpad'],
    explorer: ['Explorer', '/explorer'],
    wallet: ['Wallet', '/wallet'],
    arch: ['Explorer', '/explorer'],
    relay: ['Network page', '/network'],
    clock: ['Proof of History page', '/about'],
    docs: ['Docs', '/docs'],
  };
const out1 = id =>
    REAL[id]
      ? el(
          'a',
          { class: 'lnk', href: SITE + REAL[id][1], target: '_blank', rel: 'noopener noreferrer' },
          `${REAL[id][0]} on the real Solana Classic`,
        )
      : '',
  n1 = n => Math.round(n).toLocaleString('en'),
  kv = L => el('div', { class: 'st' }, ...L.map(([a, v]) => el('div', {}, el('span', {}, a), el('b', {}, String(v)))));
let pickS = 0,
  find = '';
function chainTab(B) {
  const q = el('input', {
    id: 'xs',
    placeholder: has('explorer') ? 'Entry number, slot, hash or word' : 'Build the Explorer to search',
    disabled: !has('explorer'),
    value: find,
    oninput: e => {
      find = e.target.value.trim().toLowerCase();
      chainFind();
    },
  });
  B.replaceChildren(
    el(
      'p',
      {},
      'This is the network of your own city. It works by the rules of Solana Classic: a leader for every four slots, votes, and finality after 32 slots.',
    ),
    el('div', { class: 'cols n', id: 'xt' }),
    el('div', { class: 'form' }, q),
    el('div', { id: 'xf' }),
    el('div', { id: 'xb' }),
    out1('explorer'),
  );
  chainFind();
  chainLive(true);
}
function chainFind() {
  const h = $('xf');
  if (!h) return;
  if (!find) {
    h.replaceChildren();
    return;
  }
  const base = G.len - G.ledger.length,
    n = /^#?\d+$/.test(find) ? +find.replace('#', '') : 0,
    R = [];
  G.ledger.forEach((e, i) => {
    const k = base + i + 1;
    if ((n && k === n) || (e.h.startsWith(find) && find.length > 3) || (!n && e.w.toLowerCase().includes(find)))
      R.push([`#${k} ${label(e.w)}`, e.h]);
  });
  if (n) for (const b of NW.blocks) if (b.s === n) R.push([`Slot ${n1(b.s)}, ${b.skip ? 'skipped' : b.ln + ', ' + b.tx + ' transactions'}`, b.h]);
  h.replaceChildren(
    el(
      'ul',
      { class: 'notes' },
      ...(R.length
        ? R.slice(-8)
            .reverse()
            .map(([a, c]) => el('li', {}, a, el('code', { class: 'root' }, c || 'no block')))
        : [
            el('li', {}, n && n <= base && n > 0 ? 'This entry is older than your ledger keeps. A Ledger archive keeps more.' : 'Nothing found.'),
          ]),
    ),
  );
}
let xT = 0;
function chainLive(force) {
  const T1 = $('xt'),
    B = $('xb');
  if (!T1 || !B || (!force && (xT = (xT + 1) % 2))) return;
  const [st] = netState();
  T1.replaceChildren(
    ...[
      ['Network', st],
      ['Transactions a second', `${NW.tps.toFixed(1)} of ${Math.min(NW.cap, NW.vcap).toFixed(0)}`],
      ['Stake online', NW.stake ? Math.round(NW.on * 100) + '%' : 'none yet'],
      ['Finalized slot', n1(NW.fin)],
    ].map(([a, b]) => el('div', { class: 'cd' }, el('b', {}, String(b)), el('em', {}, a))),
  );
  const L = NW.blocks.slice(-12).reverse(),
    row1 = b =>
      el(
        'button',
        {
          class: 'bk' + (b.skip ? ' sk' : '') + (pickS === b.s ? ' on' : ''),
          onclick: () => {
            pickS = pickS === b.s ? 0 : b.s;
            chainLive(true);
          },
        },
        el('b', {}, n1(b.s)),
        el('span', {}, b.ln),
        el('span', {}, b.skip ? 'no block' : `${b.tx} tx, ${b.v} ${b.v === 1 ? 'vote' : 'votes'}`),
        el(
          'i',
          { class: b.skip ? '' : b.s <= NW.fin ? 'f' : b.s <= NW.conf ? 'c' : '' },
          b.skip ? 'Skipped' : b.s <= NW.fin ? 'Finalized' : b.s <= NW.conf ? 'Confirmed' : 'Processed',
        ),
      );
  const S = pickS && NW.blocks.find(b => b.s === pickS);
  B.replaceChildren(
    ...(S
      ? [
          el(
            'div',
            { class: 'cd' },
            el('b', {}, `Slot ${n1(S.s)}`),
            el(
              'em',
              {},
              S.skip
                ? `${S.ln} was offline, so this slot has no block.`
                : `Made by ${S.ln}. ${S.tx} transactions from residents. ${S.w.length ? 'From you: ' + S.w.map(label).join(', ') + '.' : 'Nothing from you.'}`,
            ),
            S.h ? el('code', { class: 'root' }, S.h) : '',
          ),
        ]
      : []),
    ...L.map(row1),
  );
}
