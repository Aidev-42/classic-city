// The Long Clock: one row of SHA-256 hashes for the whole world, after the paper by Anatoly Yakovenko from 2017.
// Every hash is made from the one before, so nobody can jump ahead. A few words of a player are mixed into the row, and from
// then on everybody can see that they came after one hash and before the next. Making ten minutes of the row takes ten
// minutes. Checking them takes a browser about a second, and many can check different pieces at the same time.
//
// What it proves is the order. This clock ticks a thousand times a second and not as fast as a computer can, so it does not
// prove how much time went by. A validator hashes as fast as it can, and its row shows that too.
import crypto from 'node:crypto';
import fs from 'node:fs';

export const RATE = 1000, // hashes a second
  PIECE = 600_000, // one piece is ten minutes
  WORDS = 60, // letters
  LEARN = 10, // minutes of play before somebody may leave words
  START = crypto.createHash('sha256').update('classic-city:the-long-clock:1').digest('hex');
const sha = s => crypto.createHash('sha256').update(s).digest('hex'),
  one = crypto.hash ? b => crypto.hash('sha256', b, 'buffer') : b => crypto.createHash('sha256').update(b).digest();
/* n steps on from a hash. Here and in game/src/08-proof-of-history.js it is the same work */
export function spin(h, n) {
  let b = Buffer.from(h, 'hex');
  while (n-- > 0) b = one(b);
  return b.toString('hex');
}
export const mix = (h, d) => sha(h + '|' + d),
  /* what goes into the row for a mark. Anybody can make it again from the words */
  printOf = m => sha(`${m.i}|${m.k}|${m.n}|${m.f ? 'file:' + m.f : m.x}`);
/* does this row lead from one hash to the other? ev: [[steps from the beginning, fingerprint], ...] */
export function replay(h, ev, n = PIECE) {
  let at = 0;
  for (const [o, d] of ev) {
    if (!(o >= at && o <= n)) return '';
    h = mix(spin(h, o - at), d);
    at = o;
  }
  return spin(h, n - at);
}

/* ---------- words that everybody can read ---------- */
const LINK = /(https?:\/\/|www\.)\S*|\b\S+\.(com|io|net|org|xyz|app|gg|fun|me|co|ru|sol|link|site)\b\S*/i,
  ADDRESS = /[1-9A-HJ-NP-Za-km-z]{30,}/,
  RUDE =
    /n[i1!]+gg|f[a4@]gg?[o0]t|\bk[i1]ke|\bsp[i1]c\b|\bch[i1]nk|tr[a4]nn[yi]|r[e3]t[a4]rd|\bcunt|wh[o0]re|h[i1]tler|s[i1]eg ?h[e3][i1]l|\brap(e|ist)|k[i1]ll ?y[o0]ur ?s[e3]lf|\bkys\b/i;
export function wordsOf(x) {
  const s = String(x ?? '')
    .normalize('NFKC')
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if ([...s].length < 2) return { err: 'Write a few words first.' };
  if ([...s].length > WORDS) return { err: `${WORDS} letters is the most.` };
  if (LINK.test(s) || ADDRESS.test(s)) return { err: 'No links and no addresses, please.' };
  if (RUDE.test(s.replace(/[._*-]/g, ''))) return { err: 'Not these words. They would stay here for good.' };
  return { x: s };
}

/* ---------- the clock itself ----------
   Full pieces and marks go into a file of their own, one line each, and are never changed. After a crash the clock goes on
   from the last thing that was written down, so a mark that somebody has seen can not get lost. */
export function longClock({ file, world, now = Date.now, log = console.log }) {
  const ends = [],
    marks = [];
  const S = (world.clock ??= { h: START, n: 0, born: now() });
  S.v ??= {};
  S.gone ??= [];
  let last = now();
  if (file && fs.existsSync(file)) {
    const text = fs.readFileSync(file, 'utf8');
    if (text && !text.endsWith('\n')) fs.appendFileSync(file, '\n');
    for (const l of text.split('\n').filter(Boolean)) {
      let q;
      try {
        q = JSON.parse(l);
      } catch {
        continue; // half a line, from the moment the power went out
      }
      if (q.m && q.m.i === marks.length + 1) marks.push(q.m);
      else if (q.p === ends.length) ends.push([q.h, q.t]);
    }
    if (ends.length * PIECE > S.n) ((S.h = ends.at(-1)[0]), (S.n = ends.length * PIECE));
    const m = marks.at(-1);
    if (m && (m.at > S.n || (m.at === S.n && S.h === m.b))) ((S.h = m.a), (S.n = m.at));
  }
  const write = o => file && fs.appendFileSync(file, JSON.stringify(o) + '\n');
  /* goes on to the hash of this moment. After a pause it does not run after the lost time */
  function tick(t = now()) {
    let n = Math.floor(((Math.min(t - last, 5000) || 0) * RATE) / 1000);
    if (n <= 0) return S;
    last = t;
    while (n > 0) {
      const left = PIECE - (S.n % PIECE),
        k = Math.min(n, left);
      S.h = spin(S.h, k);
      S.n += k;
      n -= k;
      if (k === left && S.n / PIECE > ends.length) {
        ends.push([S.h, t]);
        write({ p: ends.length - 1, h: S.h, t });
      }
    }
    return S;
  }
  const startOf = p => (p ? ends[p - 1]?.[0] : START),
    marksIn = p => marks.filter(m => m.p === p),
    seen = m => ({
      ...m,
      id: undefined,
      x: S.gone.includes(m.i) ? '' : m.x,
      gone: S.gone.includes(m.i) || undefined,
      full: m.p < ends.length || undefined,
      v: S.v[m.p] || 0,
    });
  return {
    tick,
    marks,
    get pieces() {
      return ends.length;
    },
    /* words or the fingerprint of a file. Returns the mark */
    put(who, { x = '', f = '' }, t = now()) {
      tick(t);
      const m = {
        i: marks.length + 1,
        id: who.id,
        n: who.n,
        k: who.k,
        x,
        f: f || undefined,
        at: S.n,
        p: Math.floor(S.n / PIECE),
        b: S.h,
        t,
      };
      m.d = printOf(m);
      m.a = S.h = mix(m.b, m.d);
      marks.push(m);
      write({ m });
      log(`The Long Clock: mark ${m.i} at ${m.at}`);
      return seen(m);
    },
    of: i => (marks[i - 1] ? seen(marks[i - 1]) : null),
    by: id => marks.findLast(m => m.id === id) || null,
    latest: (n = 20) => marks.slice(-n).reverse().map(seen),
    hide(L) {
      S.gone = [...new Set([...S.gone, ...L.filter(i => marks[i - 1])])];
    },
    hideOf(ids) {
      this.hide(marks.filter(m => ids.includes(m.id)).map(m => m.i));
    },
    /* one full piece. The end is only told to people who ask for it on the web page, a player has to work it out */
    piece(p) {
      if (!(p >= 0 && p < ends.length)) return null;
      return {
        p,
        start: startOf(p),
        end: ends[p][0],
        steps: PIECE,
        t: ends[p][1],
        v: S.v[p] || 0,
        events: marksIn(p).map(m => [m.at - p * PIECE, m.d]),
      };
    },
    /* the piece that needs a pair of eyes the most: first those with words in them, then the ones that few have checked */
    job(not = -1) {
      if (!ends.length) return null;
      const from = Math.max(0, ends.length - 1008);
      let best = -1,
        s0 = 1e9;
      const full = new Set(marks.map(m => m.p));
      for (let p = from; p < ends.length; p++) {
        const s = (S.v[p] || 0) * 10 - (full.has(p) ? 15 : 0) + (p === not ? 1000 : 0) + Math.random();
        if (s < s0) ((s0 = s), (best = p));
      }
      return best;
    },
    checked(p, h) {
      if (ends[p]?.[0] !== h) return false;
      S.v[p] = (S.v[p] || 0) + 1;
      return true;
    },
    msg: () => ({ t: 'clock', h: S.h, n: S.n, pieces: ends.length, marks: marks.length }),
  };
}

/* ---------- the pages for everybody ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  num = n => Number(n).toLocaleString('en'),
  when = t => new Date(t).toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
  said = m =>
    m.gone ? 'These words were taken away. Their fingerprint stays in the row.' : m.f ? 'The fingerprint of a file' : `“${esc(m.x)}”`;
const frame = (
  title,
  text,
  url,
  body,
) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(new URL('/card.jpg', url).href)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@PlayClassicCity">
<link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/style.css"><style>html,body{height:auto;overflow:auto;touch-action:auto;user-select:text;-webkit-user-select:text}body{background:#06120e;padding:clamp(20px,5vw,56px)}main{max-width:760px;margin:auto}h1{font-size:clamp(38px,7vw,68px);line-height:1;margin:8px 0 18px;overflow-wrap:anywhere}h2{font-size:26px;margin:36px 0 10px}p{max-width:62ch;margin:14px 0}ol{list-style:none;padding:0;margin:0}.row li{border-left:3px solid #29463a;padding:6px 0 18px 18px}.row .me{border-color:#7dff52}code{display:block;font-size:13px;line-height:1.5;color:#9df07f;overflow-wrap:anywhere}.list li{border-top:1px solid #29463a;padding:12px 0}.list small{display:block;color:#a9c0b0}.fine{color:#a9c0b0;font-size:14px;line-height:1.5}a{color:#7dff52}button,.pick{font:inherit;font-weight:800;background:#7dff52;color:#06120e;border:0;border-radius:8px;padding:12px 20px;cursor:pointer;display:inline-block}button:disabled{opacity:.5}output{display:block;min-height:1.6em;margin-top:12px;font-weight:800}progress{width:100%;margin-top:14px;accent-color:#7dff52}</style></head><body><main>
${body}
<p><a href="/clock">The Long Clock</a> &nbsp; <a href="/">Play Classic City</a></p></main><script src="/clock-page.js"></script></body></html>`;
const LIMITS = `<p class="fine">This row proves the order of things. It runs on the server of the game and ticks ${num(RATE)} times a second, so it does not prove by itself how much time went by, and you still trust the server not to begin a second row. The idea comes from “Solana: A new architecture for a high performance blockchain” by Anatoly Yakovenko, 2017: <a href="https://solana.com/solana-whitepaper.pdf" rel="noopener">read the paper</a>. He has nothing to do with this game.</p>`;
export function markPage(C, i, base) {
  const m = C.of(i);
  if (!m) return null;
  const url = `${base}/clock/${m.i}`;
  return frame(
    m.gone ? `Mark ${m.i} in the Long Clock` : m.f ? `${m.n} was here, with a file` : `${m.n} was here: ${m.x}`,
    `After hash ${num(m.at)} and before hash ${num(m.at + 1)}. Check it yourself.`,
    url,
    `<p class="fine">Mark ${m.i} in the Long Clock of Classic City</p><h1>${said(m)}</h1><p><b>${esc(m.n)}</b>, block ${m.k}, ${when(m.t)}</p>
<ol class="row"><li>Hash ${num(m.at)}, the one before<code>${m.b}</code></li><li class="me">The fingerprint of the mark, mixed in<code>${m.d}</code></li><li>What came out, and what everything after is built on<code>${m.a}</code></li></ol>
<h2>Check it yourself</h2><p>${m.full ? `Your browser makes the ${num(PIECE)} hashes of these ten minutes again, with everything that was mixed in. If one letter was changed later, the end does not fit.` : 'These ten minutes are not over yet. You can check the mark itself now, and the whole piece in a few minutes.'}</p>
<p><button id="go" data-p="${m.full ? m.p : ''}" data-b="${m.b}" data-d="${m.d}" data-a="${m.a}">Check it</button></p><progress id="bar" max="1" value="0" hidden></progress><output id="out"></output>
${m.f ? `<h2>Do you have the file?</h2><p>It stays on your device. Only its fingerprint is worked out here.</p><p><label class="pick">Choose the file<input id="file" type="file" hidden data-f="${m.f}"></label></p><output id="fout"></output>` : ''}
<p class="fine">${m.v ? `${num(m.v)} ${m.v === 1 ? 'player has' : 'players have'} checked this piece in the game.` : ''} The fingerprint is SHA-256 of <span>number|block|name|words</span>. <a href="/receipt/${m.a}">Is it in a proof of the world?</a></p>${LIMITS}`,
  );
}
export function clockPage(C, base) {
  const S = C.tick(),
    L = C.latest(100);
  return frame(
    'The Long Clock',
    'One row of hashes for a whole world, and the words of everybody who was there.',
    `${base}/clock`,
    `<p class="fine">Classic City</p><h1>The Long Clock</h1><p>Every hash is made from the one before. Players put their words between two of them, and nobody can move them to another place afterwards.</p>
<ol class="row"><li class="me">Right now, hash ${num(S.n)}<code>${S.h}</code></li></ol>
<h2>${C.marks.length ? `${num(C.marks.length)} ${C.marks.length === 1 ? 'mark' : 'marks'}` : 'Nobody has left words yet'}</h2><ol class="list">${L.map(m => `<li><a href="/clock/${m.i}">${said(m)}</a><small>${esc(m.n)}, block ${m.k}, after hash ${num(m.at)}</small></li>`).join('')}</ol>${LIMITS}`,
  );
}
