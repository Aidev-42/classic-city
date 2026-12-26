// Keeps a record of whether the public RPC of Solana Classic answers. Anybody can read it: /status, /status.json, /badge.svg
import fs from 'node:fs';
const HOUR = 3_600_000;
export function watch(file, changed = () => {}) {
  const S = { from: 0, up: null, since: 0, why: '', slot: 0, hash: '', last: 0, hours: {}, events: [] };
  try {
    if (file && fs.existsSync(file)) Object.assign(S, JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    console.error('The record of the chain could not be read. It starts again.');
  }
  let dirty = false,
    fails = 0;
  return {
    S,
    /* one try. A single failure can be bad luck, so only the third in a row counts as down */
    note(ok, { slot = 0, hash = '', ms = 0, why = '' } = {}, now = Date.now()) {
      S.from ||= now;
      S.last = now;
      fails = ok ? 0 : fails + 1;
      const h = (S.hours[Math.floor(now / HOUR)] ??= [0, 0, 0]);
      // one or two misses are a hiccup and not counted. From the third on they are, together with the two before
      h[1] += ok ? 1 : fails === 3 ? 3 : fails > 3 ? 1 : 0;
      if (ok) {
        h[0]++;
        h[2] += ms;
        S.slot = slot;
        S.hash = hash;
      }
      const up = ok ? true : fails > 2 || S.up === null ? false : S.up;
      if (up !== S.up) {
        S.up = up;
        S.since = now;
        S.why = up ? '' : String(why).slice(0, 80);
        S.events = [{ t: now, up, slot: S.slot, why: S.why }, ...S.events].slice(0, 60);
        changed();
      }
      const old = Math.floor(now / HOUR) - 24 * 30;
      for (const k in S.hours) if (+k < old) delete S.hours[k];
      dirty = true;
    },
    /* the part of the time that it answered, in per cent */
    share(hours = 24 * 30, now = Date.now()) {
      if (hours > 24 && now - S.from < (hours / 2) * HOUR) return null; // too early to speak of a week or a month
      let a = 0,
        n = 0;
      for (const [k, v] of Object.entries(S.hours))
        if (+k > Math.floor(now / HOUR) - hours && v[1]) {
          a += v[0] / v[1]; // every hour counts the same, however often it was asked
          n++;
        }
      return n ? (a / n) * 100 : null;
    },
    msg() {
      return { t: 'status', up: S.up, since: S.since, pct: this.share() ?? this.share(168) ?? this.share(24), why: S.why };
    },
    json(now = Date.now()) {
      const v = Object.entries(S.hours).filter(([k]) => +k > Math.floor(now / HOUR) - 24),
        ok = v.reduce((a, [, q]) => a + q[0], 0),
        ms = v.reduce((a, [, q]) => a + q[2], 0);
      return {
        chain: 'Solana Classic',
        up: S.up,
        since: S.since,
        reason: S.why,
        last_check: S.last,
        last_finalized_slot: S.slot,
        last_blockhash: S.hash,
        answer_ms: ok ? Math.round(ms / ok) : null,
        up_percent: { day: this.share(24, now), week: this.share(168, now), month: this.share(720, now) },
        watching_since: S.from,
        hours: Object.entries(S.hours).map(([k, q]) => ({ t: +k * HOUR, up: +(q[0] / q[1]).toFixed(3) })),
        events: S.events,
      };
    },
    flush() {
      if (!dirty || !file) return;
      dirty = false;
      try {
        fs.writeFileSync(file + '.tmp', JSON.stringify(S));
        fs.renameSync(file + '.tmp', file);
      } catch (e) {
        console.error('Could not save the record of the chain:', e.message);
      }
    },
  };
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  pc = v => (v === null ? 'too early' : (v > 99.99 ? '100' : v.toFixed(2)) + '%'),
  day = t => new Date(t).toISOString().slice(0, 10),
  time = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const long = ms => {
  const m = ms / 60_000;
  return m < 1.5
    ? 'a minute'
    : m < 90
      ? `${Math.round(m)} minutes`
      : m < 2880
        ? `${Math.round(m / 60)} hours`
        : `${Math.round(m / 1440)} days`;
};
export function badge(s) {
  const t = s.up === null ? 'no data' : s.up ? 'online' + (s.up_percent.month === null ? '' : ` · ${pc(s.up_percent.month)}`) : 'no answer',
    w = 22 + t.length * 7,
    k = s.up === null ? '#6b7570' : s.up ? '#2f8f16' : '#a5342a';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${104 + w}" height="22" role="img" aria-label="Solana Classic: ${t}"><rect width="${104 + w}" height="22" rx="4" fill="#06120e"/><path d="M104 0h${w - 4}a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H104z" fill="${k}"/><g fill="#fff" font-family="Verdana,Geneva,sans-serif" font-size="11"><text x="9" y="15">Solana Classic</text><text x="${104 + w / 2}" y="15" text-anchor="middle">${t}</text></g></svg>`;
}
/* one plain page: no scripts, nothing from other websites */
export function page(s, now = Date.now()) {
  const H = new Map(s.hours.map(q => [q.t, q.up])),
    h0 = Math.floor(now / HOUR) * HOUR,
    cell = (v, title) => `<i title="${esc(title)}" class="${v === undefined ? 'n' : v > 0.98 ? 'g' : v > 0.5 ? 'y' : 'r'}"></i>`,
    hours = Array.from({ length: 48 }, (_, i) => {
      const t = h0 - (47 - i) * HOUR,
        v = H.get(t);
      return cell(v, `${time(t)}: ${v === undefined ? 'no data' : pc(v * 100)}`);
    }).join(''),
    days = Array.from({ length: 30 }, (_, i) => {
      const d = Math.floor(now / 86_400_000) - 29 + i,
        L = s.hours.filter(q => Math.floor(q.t / 86_400_000) === d),
        v = L.length ? L.reduce((a, q) => a + q.up, 0) / L.length : undefined;
      return cell(v, `${day(d * 86_400_000)}: ${v === undefined ? 'no data' : pc(v * 100)}`);
    }).join('');
  const head = s.up === null ? 'No data yet' : s.up ? 'Solana Classic is online' : 'Solana Classic does not answer';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="60"><title>${head}</title><meta name="description" content="Is the public RPC of Solana Classic up? Checked all the time, with a record of the last 30 days."><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/style.css"><style>html,body{height:auto;overflow:auto;touch-action:auto;user-select:text;-webkit-user-select:text}body{background:#06120e;padding:clamp(20px,5vw,56px)}main{max-width:820px;margin:auto}h1{font-size:clamp(44px,8vw,84px);margin:10px 0 14px}h2{font-size:28px;margin:34px 0 10px}.dot{display:inline-block;width:14px;height:14px;border-radius:50%;background:${s.up ? '#4ae220' : s.up === null ? '#6b7570' : '#ff5a4a'};margin-right:9px}.big3{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:24px}.big3 div{background:#12251d;border-radius:9px;padding:13px 16px}.big3 b{display:block;font:900 34px/1.1 "Big Shoulders Display",Impact,sans-serif;overflow-wrap:anywhere}.big3 span,.fine{color:#a9c0b0;font-size:14px}.row{display:flex;gap:3px;flex-wrap:nowrap}.row i{flex:1;height:38px;border-radius:3px;background:#1a2c25}.row .g{background:#3fbf1c}.row .y{background:#d9a441}.row .r{background:#b53a30}ul{list-style:none}li{border-top:1px solid #29463a;padding:9px 0}a{color:#7dff52}code{font-size:13px;overflow-wrap:anywhere;color:#9df07f}</style></head><body><main>
<p><span class="dot"></span>${s.up === null ? 'Waiting for the first check' : `For ${long(now - s.since)}, since ${time(s.since)}`}</p>
<h1>${head}</h1>
<p class="fine">${s.reason ? `Reason: ${esc(s.reason)}. ` : ''}This server asks the public address solanaclassic.io/rpc for the newest finalized block${s.last_check ? `, last at ${time(s.last_check)}` : ''}. It only says whether that address answers, not whether every validator is running.</p>
<div class="big3"><div><b>${pc(s.up_percent.day)}</b><span>last 24 hours</span></div><div><b>${pc(s.up_percent.week)}</b><span>last 7 days</span></div><div><b>${pc(s.up_percent.month)}</b><span>last 30 days</span></div><div><b>${s.last_finalized_slot ? s.last_finalized_slot.toLocaleString('en') : 'none'}</b><span>last finalized slot seen</span></div></div>
<h2>Last 48 hours</h2><div class="row">${hours}</div><h2>Last 30 days</h2><div class="row">${days}</div>
<h2>What happened</h2><ul>${s.events.map(e => `<li>${time(e.t)}: ${e.up ? 'answers' : 'stopped answering'}${e.slot ? `, slot ${e.slot.toLocaleString('en')}` : ''}${e.why ? ` <span class="fine">(${esc(e.why)})</span>` : ''}</li>`).join('') || '<li>Nothing yet.</li>'}</ul>
<h2>Use it</h2><p class="fine">As data: <a href="/status.json">/status.json</a>. As a picture for your own page: <a href="/badge.svg">/badge.svg</a>. ${s.last_blockhash ? `Last block hash: <code>${esc(s.last_blockhash)}</code>. ` : ''}Watching since ${s.watching_since ? time(s.watching_since) : 'now'}.</p>
<p style="margin-top:26px"><a href="/">Play Classic City</a> <span class="fine">Unofficial. Not run by Solana Classic.</span></p></main></body></html>`;
}
