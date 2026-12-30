/* ================= Coming in, coming back, and what happened meanwhile ================= */
/* a friend's link opens the game in the friend's city: https://…/?visit=12 */
const visitK = (() => {
  const k = +new URLSearchParams(location.search).get('visit');
  return Number.isInteger(k) && k > 0 && k < 1e5 ? k : 0;
})();
let visitT = visitK ? 30 : 0;
function visitTick(dt) {
  if (visitT <= 0 || !play) return;
  visitT -= dt;
  if (!N.ready) return;
  const o = visitK !== G.k && ownerOf(visitK);
  if (o || N.all.size) visitT = 0;
  if (!o) return;
  go(visitK);
  setTimeout(() => say(`This is ${o.n}'s city`, 'Look around and say hello. Then press Go home and build your own.', 6), 1300);
}
async function invite(e) {
  const b = e.currentTarget,
    url = `${location.origin}/?visit=${G.k}`,
    was = b.textContent;
  try {
    if (touch && navigator.share) await navigator.share({ title: 'Classic City', text: `Visit my city on block ${G.k}.`, url });
    else {
      await navigator.clipboard.writeText(url);
      b.textContent = 'Link copied';
      setTimeout(() => (b.textContent = was), 2000);
    }
  } catch (x) {
    if (x?.name !== 'AbortError') b.textContent = url;
  }
}

/* what other players did, told in the same corner as the chat */
const NEWS = [],
  BIG = new Set(['tower', 'val', 'rpc', 'stake', 'explorer', 'relay', 'arch', 'port', 'launch', 'school', 'clinic', 'docs', 'art', 'amm']);
let newsT = 0;
const tell1 = x => {
  NEWS.unshift({ t: Date.now(), x });
  if (NEWS.length > 30) NEWS.pop();
  NEWS.q = [...(NEWS.q || []), x].slice(-4);
};
function newsFrom(was, now) {
  if (!was.size) return;
  for (const [id, p] of now) {
    if (id === N.uid || N.hid.has(id) || G.mut.includes(id)) continue;
    const o = was.get(id);
    if (!o) {
      tell1(`${p.n} started a city on block ${p.k}.`);
      continue;
    }
    const had = new Set(o.b.map(q => q[0])),
      q = p.b.find(q => BIG.has(q[0]) && !had.has(q[0]));
    if (q) tell1(`${p.n} built ${/^[aeiou]/i.test(TYPE[q[0]].n) ? 'an' : 'a'} ${TYPE[q[0]].n}.`);
    for (const n of [50, 100, 200, 400]) if (o.pop < n && p.pop >= n) tell1(`${p.n}'s city has ${n} people now.`);
    if (p.rc && p.rc[0] === weekNow() && (o.rc?.[0] !== p.rc[0] || p.rc[1] < o.rc[1])) {
      const at = raceBoard().findIndex(r => r[0] === id) + 1;
      if (at && at < 4) tell1(`${p.n} drove ${sec(p.rc[1])} seconds. Place ${at} in the slot race.`);
    }
    if (p.tk && !o.tk) tell1(`${p.n} launched the coin ${p.tk.n}.`);
    if (p.crew && !o.crew) tell1(`${p.n} started the community ${p.crew.n}.`);
  }
}
function newsTick(dt) {
  if ((newsT -= dt) > 0 || !NEWS.q?.length) return;
  newsT = 5;
  logLine('News', NEWS.q.shift());
}
const ago = t => {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`;
};
const newsList = () =>
  NEWS.length
    ? [
        el('h3', {}, 'News'),
        el('ul', { class: 'notes' }, ...NEWS.slice(0, 5).map(q => el('li', {}, q.x + ' ', el('span', { class: 'fine' }, ago(q.t))))),
      ]
    : [];

/* The key of a city lives in one browser. A recovery code brings the city back in any other one.
   The code is made here, and the server only learns its fingerprint. */
const AZ = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
  canKeep = () => !!window.__server && !!N.uid;
function newCode() {
  const r = crypto.getRandomValues(new Uint8Array(25));
  return [...r].map((v, i) => (i && i % 5 === 0 ? '-' : '') + AZ[v & 31]).join('');
}
const tidy = s => {
  const x = String(s)
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
  return x.length === 25 ? x.match(/.{5}/g).join('-') : '';
};
function keepSheet() {
  const L = [
    para(
      'Your city belongs to a key in this browser. If you clear the browser or change your device, only a recovery code brings it back.',
    ),
  ];
  if (!canKeep()) L.push(para('The game server cannot be reached right now. Try again in a moment.'));
  else
    L.push(
      btn(
        G.kc ? 'Make a new code' : 'Make my recovery code',
        async () => {
          const c = newCode(),
            r = await window.__ask('keep', { h: sha(c) });
          if (r.err) return sheet('Keep your city safe', [para(r.err)]);
          G.kc = Date.now();
          save();
          await cloudSave();
          const b = btn('Copy the code', async () => {
            try {
              await navigator.clipboard.writeText(c);
              b.textContent = 'Copied';
            } catch {
              b.textContent = 'Copy it by hand';
            }
          });
          sheet('Your recovery code', [
            el('code', { class: 'root code' }, c),
            para('Write it down or keep it in your password manager. It is shown only once, and an older code stops working.'),
            el('p', { class: 'fine' }, 'Whoever has this code can play as you. It opens this game only. It is not a wallet key.'),
            el('div', { class: 'two' }, b, btn('I saved it', shutAll, false, 'go')),
          ]);
        },
        false,
        'go',
      ),
    );
  sheet('Keep your city safe', L);
}
const keepCard = () =>
  !window.__server
    ? []
    : [
        ...outCard(),
        el('b', {}, G.kc ? 'Your city is safe' : 'Keep your city safe'),
        el(
          'em',
          {},
          G.kc
            ? `Recovery code made on ${new Date(G.kc).toLocaleDateString('en')}.`
            : 'It lives only in this browser. Make a recovery code.',
        ),
        btn(G.kc ? 'Change the code' : 'Make a code', keepSheet, false, G.kc ? '' : 'go'),
      ];
async function bringBack(pass) {
  const n = $('backN'),
    c = pass || tidy($('backI').value);
  if (!c) return put(n, 'A code has 25 letters and numbers.');
  put(n, 'Looking for your city.');
  await window.claude.use('user');
  const r = await window.__ask('back', { code: c });
  if (r.err) return put(n, r.err);
  wiped = true;
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem('yesterday-mp-v1');
  } catch {}
  put(n, `Found it: block ${r.k}. Loading.`);
  location.href = location.pathname;
}
$('backB').onclick = () => {
  $('back').hidden = !$('back').hidden;
  if (!$('back').hidden) $('backI').focus();
};
$('backY').onclick = () => bringBack();
$('backI').onkeydown = e => e.key === 'Enter' && bringBack();
/* the same city was opened in another tab or on another device */
let toldKey = false;
addEventListener('classic-nokey', () => {
  if (toldKey) return;
  toldKey = true;
  nope('Your browser cannot open your key', 'You play alone until it can. Close other tabs of the game and start the browser again.', 9);
});
addEventListener('classic-moved', () => {
  wiped = true;
  N.write = false;
  if (!play) {
    put($('play'), 'Play here');
    $('play').onclick = () => location.reload();
    return;
  }
  const show = () => {
    if (!$('ins').hidden && $('insH').textContent === 'Your city is open somewhere else') return;
    sheet('Your city is open somewhere else', [
      para('One city can only be open once. This page has stopped saving, so nothing gets mixed up.'),
      btn('Play here instead', () => location.reload(), false, 'go'),
    ]);
  };
  show();
  setInterval(show, 1500);
});
/* the first screen has one button. The way back is a small one */
function startForm() {
  $('backB').hidden = !window.__server || !!G.b.length || !!G.step;
}
/* once the first house stands, the city wants to know who built it */
let nameT = 3;
function nameTick(dt) {
  if (G.nq || G.step < 3 || paused || IN || RC.on || place1 || !AW.done || (nameT -= dt) > 0) return;
  G.nq = 1;
  if (!/^Player \d+$/.test(G.name)) return;
  const i = el('input', { id: 'who', maxLength: 16, placeholder: 'Your name', autocomplete: 'nickname', spellcheck: false }),
    ok = () => {
      const n = noLinks(str(i.value, 16)).trim();
      if (n) G.name = n;
      N.pr?.();
      save();
      publish();
      shutAll();
      if (n) say(`Welcome, ${n}`, IN_APP ? 'Open Your city to keep this city in your own browser.' : 'Your city is on the chain.', 4);
    };
  i.onkeydown = e => e.key === 'Enter' && ok();
  sheet('Who built this?', [
    para('Your first house stands. Which name should the other players see?'),
    el('div', { class: 'form' }, i),
    el('div', { class: 'two', style: 'margin-top:12px' }, btn('That is me', ok, false, 'go'), btn('Later', shutAll)),
  ]);
}

/* Links in X and other apps open inside the app. That browser is small and forgets things, so offer the real one.
   A city that already exists comes along: the link carries a pass that works once. */
const IN_APP = /Twitter|FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat/i.test(navigator.userAgent),
  APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent);
async function outLink() {
  let q = '';
  if (G.b.length && window.__server && N.uid) {
    save();
    await publish();
    await cloudSave();
    const r = await window.__ask('pass');
    if (r.pass) q = '?pass=' + r.pass;
  } else if (visitK) q = '?visit=' + visitK;
  return location.host + '/' + q;
}
async function openOut() {
  const u = await outLink();
  location.href = APPLE ? 'x-safari-https://' + u : `intent://${u}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
}
async function copyOut(e) {
  const b = e.currentTarget,
    u = 'https://' + (await outLink());
  try {
    await navigator.clipboard.writeText(u);
    b.textContent = 'Copied. Paste it in your browser';
  } catch {
    b.textContent = u;
  }
}
const outCard = () =>
  IN_APP
    ? [
        el('b', {}, 'Play in your own browser'),
        el('em', {}, 'You are inside another app now. Your city comes along. The link works once and for 15 minutes.'),
        el('div', { class: 'two' }, btn('Open my browser', openOut, false, 'go'), btn('Copy the link', copyOut)),
      ]
    : [];
$('app').hidden = !IN_APP || !window.__server;
$('appO').onclick = openOut;
$('appC').onclick = copyOut;
const passK = window.__server ? new URLSearchParams(location.search).get('pass') : '';
if (passK) {
  $('back').hidden = false;
  put($('backN'), 'Bringing your city here.');
  window.history.replaceState(null, '', location.pathname);
  bringBack(passK);
}
