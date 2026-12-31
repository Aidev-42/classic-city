/* ================= The books: what your city earns, what it pays, and why =================
   All numbers are SOLC a minute, right now. The same numbers move the money in 26-city.js. */
function books() {
  const c = city,
    slow = easy(),
    rows = [],
    sum = { homes: 0, food: 0, shop: 0, fun: 0, net: 0, tap: 0, wages: 0, fix: 0 },
    pay = new Map((EL?.w || []).map(([b, w]) => [b, w * c.eff * EC.wage * 60 * slow]));
  // validators are paid by the slot, so their share is worked out from the fees
  const val = NW.vals?.length ? ((FW?.fee || 0) * 30) / NW.vals.length : 0;
  let wait1 = 0,
    full = 0;
  for (const b of G.b) {
    const q = TYPE[b.id];
    if (q.g === 'deco') continue;
    const r = (b.rate || 0) * 60 + (b.id === 'val' && up1(b) ? val : 0),
      w = pay.get(b) || 0,
      f = up1(b) ? keepOf(lvl(b)) * 60 * slow : 0;
    wait1 += b.st;
    if (b.st >= stCap(b) - 0.5 && r > 0.05) full++;
    sum[
      q.pop
        ? 'homes'
        : b.id === 'val'
          ? 'net'
          : b.id === 'faucet'
            ? 'tap'
            : b.id === 'farm' || b.id === 'green'
              ? 'food'
              : SELLS[b.id]
                ? 'shop'
                : 'fun'
    ] += r;
    sum.wages += w;
    sum.fix += f;
    rows.push({ b, r, w, f, n: r - w - f });
  }
  const take = sum.homes + sum.food + sum.shop + sum.fun + sum.net + sum.tap;
  return { rows, sum, take, cost: sum.wages + sum.fix, net: take - sum.wages - sum.fix, wait: wait1, full, slow };
}
const signed = n => (n > 0.04 ? '+' : n < -0.04 ? '−' : '') + Math.abs(n).toFixed(1);
/* one bar with what comes in, one with what goes out, on the same scale */
const booksBars = o => {
  const m = Math.max(o.take, o.cost, 0.1),
    bar = (n, v, k) =>
      el(
        'div',
        { class: 'bk' },
        el('span', {}, n),
        el('u', {}, el('i', { style: `width:${Math.max(1, (v / m) * 100)}%;background:${k}` })),
        el('b', {}, v.toFixed(1)),
      );
  return [bar('Comes in', o.take, 'var(--ok)'), bar('Goes out', o.cost, '#ff8f5a')];
};
/* what to do about it, the most important thing first */
function booksHelp(o) {
  const L = [],
    miss = FW
      ? Object.entries(FW.miss)
          .filter(q => q[0] !== 'rent' && q[1] * 60 > 0.4)
          .sort((a, b) => b[1] - a[1])[0]
      : null,
    // only what still fits: there is one Museum, but as many Surf clubs as you like
    fun1 = ['museum', 'gallery', 'surf', 'clinic', 'school']
      .filter(k => !TYPE[k].one || !count(k))
      .map(k => TYPE[k].n)
      .slice(0, 3),
    h = holdings();
  if (o.slow < 1)
    L.push([
      'Your city takes it slow',
      longDay()
        ? 'After six hours of play in one day it works at a quarter until midnight UTC. It earns less, and it also pays less.'
        : 'You have not moved for a while. Take a step and it goes on.',
    ]);
  // empty already, or in less than five minutes. The tills count too: wages come out of them first
  const owe = OWE.r * 60,
    lasts = o.net < -5 ? (Math.max(0, G.res.solc - lastCoins(city.pop)) + o.wait) / -o.net : 99,
    dry = owe > 0.5 || (lasts < 5 && city.pop > 30);
  if (dry) {
    const st = Math.floor(G.staked || 0),
      lp = Math.floor(lpHeld()),
      n = tideOver(Math.max(owe, -o.net)),
      m = Math.floor(lasts),
      last = Math.floor(lastCoins(city.pop));
    L.push([
      owe > 0.5 ? 'Not everybody gets paid' : 'Your purse is almost empty',
      `${
        owe > 0.5
          ? `${owe.toFixed(1)} a minute stays unpaid, because your tills are empty.${last >= 10 ? ` The last ${last} SOLC stay with you, so that you can build what is missing.` : ''}`
          : `It lasts for ${m < 1 ? 'less than a minute' : m === 1 ? 'about a minute' : `about ${m} minutes`}. After that not everybody gets paid.`
      } Then people spend less, and your tills stay low. ${
        st >= 20
          ? `You have ${st.toLocaleString('en')} SOLC at stake. Unlock some of it, so that everybody gets paid.`
          : lp >= 20
            ? `You have about ${lp.toLocaleString('en')} SOLC in the market. Take some of it out in Trade.`
            : 'Sell goods in Trade, or take down what costs most.'
      }`,
      st >= 20 && [`Unlock ${n.toLocaleString('en')} SOLC`, () => (stake(-n, false), booksSheet())],
    ]);
  }
  if (o.full)
    L.push([
      `${o.full} ${o.full === 1 ? 'till is' : 'tills are'} full`,
      `A full till takes no more, so that money is lost for you. Walk past to collect it, or build a Wallet: it collects from everything within 3 tiles.`,
    ]);
  if (city.pop > 6 && miss) {
    // how many people are served, and how many buildings that would take
    const [k, v] = miss,
      n = { food: city.food, shop: EL?.shop || 0, fun: EL?.fun || 0 }[k] || 0,
      gap = Math.max(0, city.pop - n),
      many = (name, one, top = 3) => {
        const a = Math.ceil(gap / one),
          b = Math.ceil(gap / one / top);
        return `about ${a.toLocaleString('en')} more ${a === 1 ? name : name + 's'}${a > b ? `, or ${b.toLocaleString('en')} at level ${top}` : ''}`;
      },
      serve = `${Math.floor(Math.min(n, city.pop)).toLocaleString('en')} of ${city.pop.toLocaleString('en')} people`;
    L.push([
      `People would spend ${(v * 60).toFixed(1)} more a minute here`,
      k === 'fee'
        ? 'Nobody runs the network, so the fees go to other towns. Build a Validator.'
        : gap < 1
          ? 'You have enough to offer, but the mood keeps them at home. Parks, Fountains and a Town hall help.'
          : k === 'food'
            ? `Your farms feed ${serve}. Build ${many('Greenhouse', TYPE.green.food)}.`
            : k === 'shop'
              ? `Your shops and cafes serve ${serve}. Build ${many('Shop', SELLS.shop)}.`
              : `There is something to do for ${serve}. Build or upgrade a ${fun1.join(', a ')}. Each one counts, and nobody needs to serve them all.`,
    ]);
  }
  if (o.net < -0.5) {
    const w = o.rows
      .filter(r => r.n < -0.3 && r.w > 0)
      .sort((a, b) => a.n - b.n)
      .slice(0, 3)
      .map(r => nameOf(r.b));
    L.push([
      'It pays more than it earns',
      w.length
        ? `The most expensive ones: ${w.join(', ')}. What they pay stays in your city as long as people can spend it here. Sell what they make, or take down what nobody needs.`
        : 'Build more homes: people who live here pay rent.',
    ]);
  }
  const nap = o.rows.filter(r => r.b.nap === 'full');
  if (nap.length)
    L.push([
      `${nap.length} ${nap.length === 1 ? 'workshop rests' : 'workshops rest'}`,
      'Your stock is full, so they make nothing and cost no wages. Sell goods in Trade or build a Warehouse, and they start again.',
    ]);
  if (city.jobs > city.crew * 1.15 && city.crew)
    L.push([
      'More jobs than workers',
      `${city.jobs} jobs for ${city.crew} workers. New workshops cost repairs, but nobody is there to run them. Build homes first.`,
    ]);
  if (!dry && h > EC.aidHold * sizeOf(city.pop) * gv && aid(h, gv, city.pop) < 0.5)
    L.push([
      'You are rich',
      `You hold ${Math.round(h).toLocaleString('en')} SOLC. The reserve supports thin purses first, so your people get ${Math.round(aid(h, gv, city.pop) * 100)}% of the support. The rest your city has to earn.`,
    ]);
  if (city.mood < 45) L.push(['People are unhappy', 'They spend less when the mood is low. Parks, Shops and a Town hall help.']);
  if (!L.length) L.push(['All is well', 'Your city pays for itself. More people and more to do for them means more income.']);
  return L.slice(0, 4);
}
function booksSheet(sort = 'n') {
  if (!FW || !G.b.length) return sheet('City accounts', [para('Build your first House. Then people move in and pay rent.')]);
  const o = books(),
    good = o.net >= -0.05,
    line = (n, v, x) =>
      Math.abs(v) > 0.04 && el('li', {}, el('b', {}, n), el('em', {}, x), el('span', {}, (v < 0 ? '−' : '') + Math.abs(v).toFixed(1))),
    rows = o.rows
      .filter(r => r.r + r.w + r.f > 0.05)
      .sort((a, b) => (sort === 'n' ? a.n - b.n : sort === 'r' ? b.r - a.r : b.w + b.f - a.w - a.f));
  const list1 = (...q) => el('ul', { class: 'bkL' }, ...q.filter(Boolean));
  sheet('City accounts', [
    el('p', { class: 'fine' }, 'SOLC a minute, right now.'),
    el(
      'div',
      { class: 'cd bkT ' + (good ? 'up' : 'dn') },
      el('b', {}, signed(o.net)),
      el('em', {}, good ? 'left for you every minute' : 'missing every minute'),
      ...booksBars(o),
    ),
    el(
      'div',
      { class: 'cd' },
      el('b', {}, `${Math.floor(o.wait).toLocaleString('en')} SOLC wait in your buildings`),
      el('em', {}, 'It is yours when you walk past. Wages and repairs are paid out of these tills first, and only then out of your purse.'),
    ),
    ...booksHelp(o).map(([a, b, go]) =>
      el('div', { class: 'cd want' }, el('b', {}, a), el('em', {}, b), ...(go ? [btn(go[0], go[1], false, 'go')] : [])),
    ),
    el('h3', {}, 'Why both grow together'),
    fineP(
      'Wages go round: people earn them, spend them in your city, and they land in your tills again. So a larger city takes more and pays more. What stays with you, once the money has gone round:',
    ),
    list1(
      line(
        'Support',
        (FW.basic || 0) * 60,
        'From the reserve to your people. The more of them, the more. The fuller your purse, the less.',
      ),
      line('Other towns', -(FW.leak || 0) * 60, 'What people cannot buy here, half of it. The other half they keep for later.'),
      line('Builders from outside', -o.sum.fix * (1 - localPart(holdings(), gv, city.pop)), 'Their part of the repairs.'),
      line('Network', -(FW.fee || 0) * 30, 'Half of the fees goes to the network.'),
    ),
    el('h3', {}, 'What comes in'),
    list1(
      line('Rent', o.sum.homes, `${city.pop} people. Better neighbours bring more of them.`),
      line('Food', o.sum.food, 'What people buy from your farms and greenhouses.'),
      line('Shops', o.sum.shop, 'Shops and cafes.'),
      line('Going out', o.sum.fun, 'Museum, gallery, arena and the like.'),
      line('Network fees', o.sum.net, 'Your validators get half of them.'),
      line('Faucet', o.sum.tap, 'From the reserve.'),
    ),
    el('h3', {}, 'What goes out'),
    list1(
      line(
        'Wages',
        o.sum.wages,
        `${Math.min(city.jobs, city.crew)} people at work, ${(EC.wage * 60 * o.slow).toFixed(2)} each. They spend it again in your city.`,
      ),
      line(
        'Repairs',
        o.sum.fix,
        `${(EC.keep * 60 * o.slow).toFixed(2)} for each building, a bit more for every level. ${Math.round(localPart(holdings(), gv, city.pop) * 100)}% goes to builders who live here.`,
      ),
    ),
    el('h3', {}, 'Building by building'),
    el(
      'div',
      { class: 'flt' },
      ...[
        ['n', 'Costs most'],
        ['r', 'Earns most'],
        ['c', 'Biggest wages'],
      ].map(([k, n]) => btn(n, () => booksSheet(k), false, k === sort ? 'on' : '')),
    ),
    el(
      'ul',
      { class: 'bkL bkB' },
      ...rows.slice(0, 40).map(r => {
        const q = TYPE[r.b.id],
          also = [
            q.out && Object.entries(q.out).map(([k, n]) => `${n * r.b.lv} ${RES[k].n}`),
            q.gen && `${q.gen * r.b.lv} power`,
            q.mood && `${q.mood} mood`,
            q.food && `food for ${q.food * r.b.lv}`,
          ]
            .filter(Boolean)
            .join(', ');
        return el(
          'li',
          { class: r.n < -0.05 ? 'dn' : 'up' },
          el('b', {}, `${nameOf(r.b)}${r.b.lv > 1 ? ' ' + LVN[r.b.lv] : ''}`),
          el(
            'em',
            {},
            `Earns ${r.r.toFixed(1)}, pays ${(r.w + r.f).toFixed(1)}${r.b.nap ? `. Resting without pay: ${r.b.nap === 'full' ? 'the stock is full' : 'something it needs is missing'}` : also ? `. Also gives ${also}` : ''}`,
          ),
          el('span', {}, signed(r.n)),
        );
      }),
    ),
    fineP(
      `People have saved ${Math.round(G.hh).toLocaleString('en')} SOLC. They get ${((FW.basic || 0) * 60).toFixed(1)} a minute from the reserve and spend it here if you have something to offer.`,
    ),
    btn('Where every SOLC went', () => activitySheet()),
  ]);
}
/* the short version, for the page of your city */
const booksCard = () => {
  if (!FW || !G.b.length || !home()) return null;
  const o = books();
  return el(
    'div',
    { class: 'cd bkT ' + (o.net >= -0.05 ? 'up' : 'dn') },
    el('b', {}, `${signed(o.net)} a minute`),
    el('em', {}, booksHelp(o)[0][0] + '.'),
    ...booksBars(o),
    btn('City accounts', () => booksSheet(), false, 'go'),
  );
};
