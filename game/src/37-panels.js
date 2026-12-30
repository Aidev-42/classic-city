/* ================= The numbers on both sides: bars, warnings, and an explanation for each ================= */
const STOCK = {
    wood: 'Stand next to a tree. A Sawmill cuts more while you do other things.',
    stone: 'Stand next to a rock. A Stone cutter brings more while you do other things.',
    crystal: 'Break crystals in the crater across the river. You need a pickaxe.',
    chips: 'Take apart the scrap heaps across the river. A Chip factory makes more.',
    solc: 'Play money. Your buildings earn it. Walk past them to collect it.',
  },
  capital = x => x[0].toUpperCase() + x.slice(1),
  goals1 = [15, 30, 60, 120, 250, 500, 1000, 2000, 5000];
/* what the box next to a number says */
function tipOf(k) {
  const c = city;
  if (RES[k]) {
    const v = Math.floor(G.res[k]),
      L = [`${capital(RES[k].n)}: ${v.toLocaleString('en')}`, STOCK[k]];
    if (k === 'solc')
      L.push(
        FW && home()
          ? `Your city earns ${books().take.toFixed(1)} a minute and pays ${books().cost.toFixed(1)}. ${touch ? 'Tap' : 'Press I'} for the accounts.`
          : `Your city earns ${rateOf().toFixed(1)} a minute.`,
        `The reserve of the world is ${(reserveNow() * 100).toFixed(1)}% full.`,
      );
    else
      L.push(v >= cap1k() ? `Your storage is full. A ${TYPE.store.n} gives more room.` : `Your workers fill the storage up to ${cap1k()}.`);
    if (short1(k)) L.push(`You need ${LACK.n} more for your next step.`);
    return L;
  }
  return {
    People: () => [`${c.pop} people live here`, `Next goal: ${goals1.find(n => n > c.pop) || c.pop}. Build homes, and Parks next to them.`],
    Jobs: () => [
      `${c.jobs} jobs for ${c.crew} workers`,
      c.eff < 1 ? 'Too few workers. Build more homes.' : 'Shops, Cafes and Sawmills give work.',
    ],
    Power: () => [
      `${c.use} of ${c.gen} power used`,
      c.pw < 1 ? 'Not enough. Everything runs slower. Build a Solar field.' : 'Solar fields and the Engine make more.',
    ],
    Food: () => [
      `Food for ${c.food}, and ${c.pop} people`,
      c.fed ? 'Farms and Cafes make food.' : 'Not enough. People get unhappy. Build a Farm.',
    ],
    Mood: () => [
      `Mood ${c.mood} of 100`,
      c.hurt
        ? `Dark nodes cost ${c.hurt} points. Restart them and it comes back.`
        : 'Parks, Shops and Schools help. Happy people spend more.',
    ],
    Network: () => [
      `Network: ${netState()[0]}`,
      G.b.some(b => b.off > 0)
        ? 'Follow the red arrow and restart the node.'
        : `${Math.round(NW.h * 100)}% of what people send gets through.`,
      ...(G.b.some(b => b.off > 0) || !NW.vals.length ? [] : [netFix() || 'Enough for busy nights too.']),
    ],
  }[k]?.();
}
const short1 = k => LACK.k === k && Date.now() - LACK.t < 700,
  TIP = { e: null, k: '', until: 0 };
function tipShow(e, k, ms) {
  const L = tipOf(k);
  if (!L) return;
  Object.assign(TIP, { e, k, until: ms ? performance.now() + ms : 0 });
  $('tipB').replaceChildren(el('b', {}, L[0]), ...L.slice(1).map(x => el('span', {}, x)));
  $('tipB').hidden = false;
  const r = e.getBoundingClientRect(),
    q = $('tipB').getBoundingClientRect(),
    left = r.left < W / 2;
  $('tipB').style.left = Math.max(8, Math.min(W - q.width - 8, left ? r.right + 10 : r.left - q.width - 10)) + 'px';
  $('tipB').style.top = Math.max(8, Math.min(H - q.height - 8, W < 821 ? r.bottom + 8 : r.top)) + 'px';
}
const tipHide = () => {
  TIP.e = null;
  $('tipB').hidden = true;
};
const tipOn = (e, k) => {
  e.addEventListener('pointerenter', q => q.pointerType === 'mouse' && tipShow(e, k));
  e.addEventListener('pointerleave', q => q.pointerType === 'mouse' && tipHide());
  e.addEventListener('click', () => tipShow(e, k, 4500));
};
/* one row: name, value and a bar. They stay the same elements, so the pointer can rest on them */
const ROWS = new Map();
function stat(k, v, f, bad, n = k) {
  let r = ROWS.get(k);
  if (!r) {
    r = el('div', {}, el('span', {}, k), el('b', {}), el('u', {}, el('i', {})));
    if (tipOf(k)) tipOn(r, k);
    ROWS.set(k, r);
  }
  put(r.children[0], n);
  put(r.children[1], String(v));
  r.children[2].hidden = f === null;
  if (f !== null) r.children[2].firstChild.style.width = Math.max(3, Math.min(100, f * 100)) + '%';
  r.className = ['', 'warn', 'bad'][bad | 0];
  return r;
}
function drawStats() {
  const c = city,
    L = home()
      ? [
          stat('People', c.pop, c.pop / (goals1.find(n => n > c.pop) || c.pop || 1), 0),
          c.jobs && stat('Jobs', `${c.jobs}/${c.crew}`, c.crew ? c.jobs / c.crew : 1, c.eff < 1 || (c.pop > 14 && c.busy < 0.4) ? 1 : 0),
          (c.use || c.gen) && stat('Power', `${c.use}/${c.gen}`, c.gen ? c.use / c.gen : 1, c.pw < 1 ? 2 : c.use > c.gen * 0.9 ? 1 : 0),
          (c.pop > 6 || c.food) &&
            stat('Food', `${c.pop}/${c.food}`, c.food ? c.pop / c.food : 1, !c.fed ? 2 : c.pop > c.food * 0.9 ? 1 : 0),
          stat('Mood', c.mood, c.mood / 100, c.mood < 35 ? 2 : c.mood < 45 || c.hurt ? 1 : 0),
          netOn() && stat('Network', netState()[0], G.b.some(b => b.off > 0) ? NW.on * NW.h : NW.h, netState()[1]),
        ].filter(Boolean)
      : [stat('here', HERE.k ? (guest ? guest.n : F.b.n) : 'level ' + worldLv(), null, 0, HERE.k ? `Block ${HERE.k}` : 'Genesis')],
    B = $('city');
  // a small screen shows how many people, how happy they are, and what is wrong
  if (home() && W < 821)
    for (let i = L.length - 1; i >= 0; i--) if (!L[i].className && !/^(People|Mood)$/.test(L[i].firstChild.textContent)) L.splice(i, 1);
  B.hidden = home() && !G.b.length;
  if (L.length !== B.children.length || L.some((e, i) => B.children[i] !== e)) B.replaceChildren(...L);
}
/* ---------- the Tower of Days, always in sight ---------- */
function drawDay() {
  const o = OD.o,
    can = !!o && !o.done && G.res[o.k] >= SHARE && o.mine < SHARE,
    show =
      !!o &&
      G.tu >= 6 &&
      G.step > 3 &&
      !guest &&
      (W > 820 || can || !firstsLeft().length) &&
      !RC.on &&
      !place1 &&
      !IN &&
      !(W < 821 && !$('boss').hidden);
  $('day').hidden = !show;
  if (!show) return;
  const have = Math.floor(G.res[o.k]),
    ok = !o.done && have >= SHARE;
  put($('dayT'), o.done ? 'Done for today' : `${Math.min(o.need, o.got)} of ${o.need} ${RES[o.k].n}`);
  $('dayI').style.width = Math.min(100, Math.max(3, (o.got / o.need) * 100)) + '%';
  $('dayI').style.background = o.done ? 'var(--ok)' : RES[o.k].k;
  put(
    $('dayN'),
    o.done
      ? `Floor ${OD.tower.n} stands. The next order comes at midnight UTC.`
      : o.mine >= SHARE
        ? `You gave ${o.mine}. You share the reward.`
        : ok
          ? 'You have enough to help.'
          : `Bring ${SHARE - have} more ${RES[o.k].n} to help.`,
  );
  $('dayB').hidden = !ok;
  put($('dayB'), `Contribute ${SHARE}`);
  $('day').classList.toggle('small', !!o.done || (o.mine >= SHARE && !ok));
  $('dayB').classList.toggle('hot', !!G0?.day);
}
$('dayB').onclick = () => {
  const o = OD.o;
  document.activeElement?.blur();
  if (!o || o.done || !give(o.k, SHARE)) return;
  yes($('day'));
  burst(P.p.clone().add(V(0, 2.2, 0)), 16, [RES[o.k].k, GR], 6);
  if (o.mine < SHARE) say('Thank you', 'You share the reward when the floor is done.', 3);
  gT = 0;
};
$('dayH').onclick = () => {
  document.activeElement?.blur();
  social('give');
};
for (const k in RES) tipOn($('r_' + k), k);
$('r_solc').addEventListener('click', () => play && home() && G.b.length && booksSheet());
