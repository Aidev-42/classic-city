// Two real browsers in one world. Needs: npx playwright install chromium
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PIECE, START, mix, printOf, spin } from '../clock.js';

const PORT = 8300 + Math.floor(Math.random() * 500),
  URL0 = `http://127.0.0.1:${PORT}`,
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'classic-'));
// the Long Clock has run for ten minutes already, and somebody has left words in it
{
  const m = { i: 1, id: 'f'.repeat(64), n: 'Ann', k: 9, x: 'first', at: 1000, p: 0, b: spin(START, 1000), t: Date.now() - 86_400_000 };
  m.d = printOf(m);
  m.a = mix(m.b, m.d);
  fs.writeFileSync(
    path.join(data, 'clock.jsonl'),
    JSON.stringify({ m }) + '\n' + JSON.stringify({ p: 0, h: spin(m.a, PIECE - 1000), t: Date.now() }) + '\n',
  );
}
const start = () =>
  spawn(process.execPath, ['server/server.js'], {
    env: { ...process.env, PORT, DATA_DIR: data, FOLLOW_CHAIN: '0', ANTI_CHEAT: 'off', RAILWAY_VOLUME_MOUNT_PATH: '' },
    stdio: 'inherit',
  });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, f, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(300)) if (await f()) return console.log('ok   ', what);
  throw new Error('Did not happen: ' + what);
};
let server = start();
const up = () =>
  fetch(URL0 + '/health').then(
    r => r.ok,
    () => false,
  );
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
});
const bad = [];
async function player(name, path = '/', old = false, unlucky = false) {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage();
  page.on('pageerror', e => bad.push(name + ': ' + e.message));
  page.on('console', m => m.type() === 'error' && bad.push(name + ': ' + m.text()));
  page.on(
    'request',
    r => !r.url().startsWith(URL0) && !/^(data|blob):/.test(r.url()) && bad.push(name + ' asked another site: ' + r.url()),
  );
  if (old)
    await page.addInitScript(() => {
      crypto.subtle.generateKey = () => Promise.reject(new DOMException('no Ed25519 here', 'NotSupportedError'));
    });
  if (unlucky)
    await page.addInitScript(() => {
      // a private window without a database, and a server that does not answer the first two times
      Object.defineProperty(window, 'indexedDB', { get: () => undefined });
      const W = window.WebSocket;
      let n = 0;
      window.WebSocket = function (...a) {
        if (n++ > 1) return new W(...a);
        const s = { readyState: 3, close() {}, send() {} };
        setTimeout(() => s.onclose?.(), 50);
        return s;
      };
    });
  await page.goto(URL0 + path);
  await page.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
  assert.equal(await page.evaluate(() => window.__tx), null, 'the pictures were loaded');
  await page.evaluate(n => {
    if (/^Player/.test(__y.G.name)) Object.assign(__y.G, { name: n, nq: 1 });
    document.querySelector('#play').click();
    __y.ren.render = () => {}; // no graphics card here: the picture was drawn once, that is enough
  }, name);
  return page;
}
const build = p =>
  p.evaluate(() => {
    const y = __y;
    Object.assign(y.G.res, { wood: 60, stone: 40, solc: 20 });
    for (let i = 1; i < 4 && !y.G.b.length; i++) y.build('house', i, 1);
    for (const b of y.G.b) y.finish(b);
    return y.publish();
  });
/* steers the kart from gate to gate, as a player would */
const drive = (p, together = false) =>
  p.evaluate(async together => {
    const y = __y;
    y.shutAll();
    if (together) await y.heatJoin();
    else {
      y.go(0, 0, true);
      await new Promise(r => setTimeout(r, 1500));
      y.P.p.set(-8, 0, -34);
      await y.raceStart();
    }
    if (!y.RC.on) return 'the race did not start';
    for (let i = 0; i < 2000 && y.RC.on; i++) {
      const [x, z] = y.TRACK[y.RC.n % y.TRACK.length],
        a = x - y.P.p.x,
        b = z - y.P.p.z,
        d = Math.hypot(a, b) || 1;
      y.steer(a / d, b / d);
      await new Promise(r => setTimeout(r, 40));
    }
    y.mv.x = y.mv.y = 0;
    await new Promise(r => setTimeout(r, 800));
    // on a slow machine the other car may still be on its way
    for (let i = 0; together && i < 150 && y.RC.heat && y.heatOrder().some(q => !q.ms); i++) await new Promise(r => setTimeout(r, 100));
    const h = together && y.RC.heat && y.heatOrder().map(q => [q.n, q.ms]);
    return h || (y.G.rc ? y.G.rc[1] : document.querySelector('#msg').textContent);
  }, together);
try {
  await until('the server answers', up);
  // nonsense from strangers must not take the server down
  const raw = text =>
    new Promise(y => {
      const s = net.connect(PORT, '127.0.0.1', () => s.write(text));
      s.on('close', y);
      s.on('error', y);
      setTimeout(() => s.destroy(), 700);
    });
  await raw(
    'GET /ws HTTP/1.1\r\nHost: x\r\nOrigin: null\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: AAAAAAAAAAAAAAAAAAAAAA==\r\n\r\n',
  );
  await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');
  await until('it survives nonsense', up);
  const page = await fetch(URL0, { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(page.headers.get('content-encoding'), 'gzip');
  assert.equal((await fetch(URL0, { headers: { 'if-none-match': page.headers.get('etag') } })).status, 304);
  for (const p of ['/../package.json', '/%2e%2e/server/server.js', '/.env']) assert.equal((await fetch(URL0 + p)).status, 404);
  const look = await (await browser.newContext()).newPage();
  await look.goto(URL0);
  await look.waitForFunction(() => window.__y?.N.ready, null, { timeout: 90_000 });
  await sleep(1500);
  assert.equal((await (await fetch(URL0 + '/health')).json()).players, 0, 'looking takes no block');
  await look.close();
  const a = await player('Ada'),
    b = await player('Bruno');
  await until('both are in the same world', () => a.evaluate(() => __y.N.lobby.length === 2));
  assert.notEqual(await a.evaluate(() => __y.G.k), await b.evaluate(() => __y.G.k));
  // the first lesson is on, and it knows when it is learned
  assert.equal(await a.evaluate(() => __y.goal().n), 0);
  await a.evaluate(() => __y.steer(1, 0));
  await until('walking ends the first lesson', () => a.evaluate(() => __y.G.tu === 1 && __y.goal().n === 1));
  await a.evaluate(() => __y.steer(0, 0));
  await build(a);
  await build(b);
  await until('Ada sees the city of Bruno', () => a.evaluate(() => [...__y.N.all.values()].some(p => p.n === 'Bruno' && p.b.length)));
  await b.evaluate(() => __y.go([...__y.N.all.values()].find(p => p.n === 'Ada').k));
  await until('they meet on one block', () => a.evaluate(() => __y.N.peers.some(p => p.presence.n === 'Bruno')));
  await until('Ada reads in the news what Bruno built', async () => {
    await b.evaluate(() => {
      const y = __y;
      if (y.G.b.some(q => q.id === 'school')) return;
      Object.assign(y.G.res, { wood: 300, stone: 300, solc: 60, crystal: 60, chips: 60 });
      y.go(y.G.k, 0, true);
      y.G.step = 40;
      for (let i = -3; i < 4 && !y.G.b.some(q => q.id === 'school'); i++)
        for (let j = 2; j < 4; j++) if (!y.G.b.some(q => q.id === 'school')) y.build('school', i, j);
      for (const q of y.G.b) y.finish(q);
      return y.publish();
    });
    return a.evaluate(() => __y.NEWS.some(q => /Bruno built a School/.test(q.x)));
  });
  // the page closed before it saved: this browser remembers an older history than the server
  await b.evaluate(() => {
    const y = __y;
    for (let i = 0; i < 3; i++) y.entry('test ' + i);
    y.save();
    window.__old = localStorage.getItem('classic-city-v1');
    for (let i = 3; i < 8; i++) y.entry('test ' + i);
    return y.publish();
  });
  await until('Bruno wrote more history', () =>
    a.evaluate(() => [...__y.N.all.values()].some(p => p.n === 'Bruno' && p.tail?.l.at(-1).w === 'test 7')),
  );
  const seen = await a.evaluate(() => [...__y.N.all.values()].find(p => p.n === 'Bruno').len);
  await b.evaluate(() => {
    const s = window.__old;
    __y.N.write = false;
    Storage.prototype.setItem = () => {};
    localStorage['classic-city-v1'] = s;
  });
  await b.reload();
  await b.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
  await b.evaluate(() => {
    __y.ren.render = () => {};
    document.querySelector('#play').click();
  });
  await until('after a lost save the history goes on instead of being refused', () =>
    a.evaluate(n => {
      const p = [...__y.N.all.values()].find(q => q.n === 'Bruno');
      return p.len > n && p.tail.l.some(e => e.w === 'rejoin');
    }, seen),
  );
  const twin = await b.context().newPage();
  await twin.goto(URL0);
  await until('a second tab stops the first one', async () => /open somewhere else/.test(await b.textContent('body')));
  await twin.close();
  await b.reload();
  await b.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
  await b.evaluate(() => {
    __y.ren.render = () => {};
    document.querySelector('#play').click();
  });
  await until('Bruno is back', () => a.evaluate(() => __y.N.lobby.length >= 2));
  const ms = await drive(b);
  assert.ok(ms > 13_000 && ms < 60_000, 'lap: ' + ms);
  console.log('ok    Bruno drove a lap in', ms / 1000, 'seconds');
  await until('Ada sees his time', () => a.evaluate(() => __y.raceBoard()[0]?.[1] === 'Bruno'));
  // the order of the day: what everybody gives builds one tower
  await a.evaluate(() => {
    const y = __y;
    y.go(0, 0, true);
    y.G.res[y.OD.o.k] += 200;
    y.give(y.OD.o.k, y.OD.o.need);
  });
  await until('the tower grows for everybody', () => b.evaluate(() => __y.OD.tower.n === 1 && __y.OD.o.done > 0));
  await until('who helped is paid', () => a.evaluate(() => __y.G.od === __y.OD.o.d));
  assert.equal(await b.evaluate(() => __y.G.od), 0, 'who did not help is not');
  // the last three lessons are cards, then the tower is always in sight
  await a.evaluate(() => {
    __y.go(__y.G.k, 0, true);
    __y.shutAll();
    __y.G.tu = 3; // they may have gone on by themselves in the meantime
  });
  await until('the lessons go on after the first house', () => a.evaluate(() => __y.goal().n === 3));
  await a.evaluate(() => [1, 2, 3].forEach(() => document.querySelector('#goN').click()));
  assert.equal(await a.evaluate(() => __y.G.tu), 6);
  await a.evaluate(() => {
    const y = __y;
    y.G.step = Math.max(y.G.step, 5);
    y.G.res[y.OD.o.k] += 60;
  });
  await until('a new number rises when you gather', () =>
    a.evaluate(() => (__y.gain1('wood', 3), [...document.querySelectorAll('.pop')].some(e => /\+\d+ wood/.test(e.textContent)))),
  );
  // a node goes dark: one message, which leaves by itself, then a small line. The mood drops and comes back
  await b.evaluate(() => {
    const y = __y;
    y.go(y.G.k, 0, true);
    y.shutAll();
    y.G.tu = 6;
    Object.assign(y.G.res, { wood: 300, stone: 300, solc: 300, crystal: 60, chips: 60 });
    y.build('rpc', 3, 3);
    y.G.b.forEach(q => q.t > 0 && y.finish(q));
    Object.assign(
      y.G.b.find(q => q.id === 'rpc'),
      { off: 90, fx: 0 },
    );
    y.P.p.set(-12, 0, 6);
  });
  await until('the message about a dark node is there', () => b.evaluate(() => !!__y.goal().warn));
  await until('and goes away while the node is still dark', () =>
    b.evaluate(() => !__y.goal().warn && __y.G.b.some(q => q.off > 0) && !document.querySelector('#boss').hidden),
  );
  await until('the mood pays for it', () => b.evaluate(() => __y.city.hurt > 0));
  await b.evaluate(() => {
    const y = __y,
      q = y.G.b.find(q => q.id === 'rpc');
    y.P.p.set(q.x - 5, 0, q.z);
  });
  await until('standing next to it restarts it', () => b.evaluate(() => !__y.G.b.some(q => q.off > 0)));
  await until('and people forgive', () => b.evaluate(() => __y.city.hurt === 0));
  // a race together
  const both = Promise.all([
    drive(a, true),
    until('Bruno is asked to join', () => b.evaluate(() => __y.CALL.till > Date.now() && !document.querySelector('#call').hidden)).then(
      () => drive(b, true),
    ),
  ]);
  const [ra, rb] = await both;
  assert.equal(ra.length, 2, JSON.stringify(ra));
  assert.ok(
    rb.every(q => q[1] > 13_000),
    JSON.stringify(rb),
  );
  console.log('ok    they raced together:', JSON.stringify(rb));
  // the football on Genesis is the same ball for both
  await b.evaluate(() => __y.steer(0, 0));
  await until('Bruno sees where Ada kicked the ball', async () => {
    const at = await a.evaluate(() => {
      const y = __y,
        q = y.bodies.find(o => o.shared);
      if (!q) return null;
      y.shutAll();
      y.P.p.set(q.p.x, 0, q.p.z - 1.2);
      y.steer(0, 1);
      setTimeout(() => y.steer(0, 0), 300);
      return new Promise(r => setTimeout(() => r([q.p.x, q.p.z]), 2500));
    });
    if (!at) return false;
    await sleep(600);
    return b.evaluate(([x, z]) => {
      const y = __y,
        q = y.bodies.find(o => o.shared);
      return !!q && y.BALL.n > 0 && !y.BALL.by && Math.hypot(q.p.x - x, q.p.z - z) < 3;
    }, at);
  });
  // the chat menu
  await a.evaluate(() => {
    document.querySelector('#chB').click();
    [...document.querySelectorAll('#say button')].find(e => e.textContent === 'Nice city!').click();
  });
  await until('Bruno reads a quick message', () => b.evaluate(() => /Nice city!/.test(document.querySelector('#log').textContent)));
  assert.equal(await a.evaluate(() => document.querySelector('#say').hidden), true);
  // what one does, the other sees
  const seen1 = f => a.evaluate(f);
  await a.evaluate(() => __y.steer(0, 0));
  await b.evaluate(() => {
    const y = __y;
    y.shutAll();
    y.steer(0, 0);
    y.gesture('dance');
  });
  await until('Ada sees Bruno dance', () => seen1(() => [...__y.AV.values()].some(p => p.act === 'dance')));
  await b.evaluate(() => {
    const y = __y,
      q = y.bodies.find(o => o.k === 'crate');
    y.gesture('');
    y.P.p.set(q.p.x - 1.2, 0, q.p.z);
    y.grab(q);
  });
  await until('Ada sees him carry a crate', () => seen1(() => [...__y.AV.values()].some(p => p.s?.hold)));
  const crates = await a.evaluate(() => __y.bodies.length);
  await b.evaluate(() => __y.letGo(9));
  await until('and it flies through her world too', () => a.evaluate(n => __y.bodies.length > n, crates));
  await b.evaluate(() => {
    const y = __y;
    y.P.p.set(0, 0, 14);
    y.dash();
  });
  await until('a jump comes back to the ground', () =>
    b.evaluate(() => __y.P.air === 0 && Math.abs(__y.P.p.y - __y.height(__y.P.p.x, __y.P.p.z)) < 0.2),
  );
  // into the river: it carries you, and without a bridge it stops you
  assert.ok(
    await b.evaluate(async () => {
      const y = __y;
      y.go(y.G.k, 0, true);
      await new Promise(r => setTimeout(r, 1500));
      let x = 30;
      while (y.height(x, 30) > -3) x += 0.5;
      y.P.p.set(x, -1.9, 30);
      y.steer(1, 0);
      await new Promise(r => setTimeout(r, 6000));
      y.steer(0, 0);
      const ok = y.swims() && y.P.p.x < 52;
      y.go(0, 0, true);
      await new Promise(r => setTimeout(r, 1500));
      return ok;
    }),
    'swimming',
  );
  // the Projects District: a house for every project, a way in and out, and only safe links
  const dis = await b.evaluate(async () => {
    const y = __y,
      rest = ms => new Promise(r => setTimeout(r, ms)),
      wait = async f => {
        for (let i = 0; i < 200 && !f(); i++) await rest(100);
        return !!f();
      };
    y.shutAll();
    y.toDistrict();
    const there = await wait(() => y.HERE.k === 0 && Math.abs(y.P.p.z - y.DIS.gate.z) < 4),
      L = y.cur.filter(q => q.pj),
      out = { there, houses: L.length, all: y.PROJECTS.length, lots: y.cur.length };
    y.shutAll();
    y.P.p.set(L[0].x, 0, L[0].z + 4.2);
    out.door = y.findAct()?.[1];
    y.enterB(L[0]);
    out.in = await wait(() => y.IN);
    y.projectSheet(L[0].pj);
    out.links = [...document.querySelectorAll('#insB a')].map(q => [q.protocol, q.target, q.rel].join());
    y.shutAll();
    y.go(1, 0, true);
    out.back = !y.IN && y.HERE.k === 1;
    return out;
  });
  assert.ok(dis.there && dis.in && dis.back, JSON.stringify(dis));
  assert.equal(dis.houses, dis.all);
  assert.ok(dis.lots >= 6 && /^Enter /.test(dis.door), JSON.stringify(dis));
  assert.ok(dis.links.length > 0 && dis.links.every(l => l === 'https:,_blank,noopener noreferrer'), JSON.stringify(dis.links));
  console.log('ok    the Projects District');
  // the picture settings keep their word: Low has nothing heavy, High has it all
  const pics = await b.evaluate(() => {
    const y = __y;
    y.shutAll();
    y.go(1, 0, true);
    y.P.p.set(-40, y.height(-40, 40), 40);
    y.setLook(-40, 0, 40);
    return { low: y.pic('low'), medium: y.pic('medium'), high: y.pic('high') };
  });
  assert.ok(!pics.low.grass && !pics.low.heavy && !pics.low.focus, JSON.stringify(pics));
  assert.ok(pics.medium.grass && !pics.medium.heavy && !pics.medium.focus, JSON.stringify(pics));
  assert.ok(pics.high.grass && pics.high.heavy === 5 && pics.high.focus && pics.high.near, JSON.stringify(pics));
  assert.ok(pics.low.cards > pics.high.cards && pics.low.trees < pics.high.trees, JSON.stringify(pics));
  console.log('ok    the picture settings');
  // the camera close up: it stops in front of the walker, it never jumps, and it comes back from far away
  const view = await b.evaluate(() => {
    const y = __y,
      dt = 1 / 30,
      far = () => y.cam.position.distanceTo(y.P.p),
      run = (n, x, z) => {
        let most = 0,
          c = y.cam.position.clone();
        for (let i = 0; i < n; i++) {
          y.steer(x, z);
          y.step(dt);
          y.draw(dt);
          most = Math.max(most, y.cam.position.distanceTo(c));
          c = y.cam.position.clone();
        }
        y.steer(0, 0);
        return most;
      },
      wheel = d => document.querySelector('#c').dispatchEvent(new window.WheelEvent('wheel', { deltaY: d }));
    y.shutAll();
    y.go(0, 0, true);
    y.P.p.set(-20, 0, 56);
    y.setLook(-20, 0, 56);
    y.zoomU = 1;
    run(60, 0, 0);
    const start = far();
    for (let i = 0; i < 40; i++) wheel(-100);
    run(120, 0, 0);
    const near = far(),
      step = run(60, 1, 0),
      speed = Math.hypot(y.P.v.x, y.P.v.z);
    run(20, 0, 0);
    for (let i = 0; i < 60; i++) wheel(100);
    run(120, 0, 0);
    const out = { start, near, step, speed, far: far(), cut: y.cam.near };
    y.zoomU = 1;
    run(60, 0, 0);
    y.go(1, 0, true);
    return out;
  });
  assert.ok(view.near > 2.4 && view.near < 16 && view.near < view.start / 3, JSON.stringify(view));
  assert.ok(view.step < 1.2 && view.speed > 2 && view.speed < 8, JSON.stringify(view));
  assert.ok(view.far > view.start && view.far < 130, JSON.stringify(view));
  console.log('ok    the camera close up');
  // with a mouse the ring for the thumb never shows, also after a click into the world
  assert.equal(
    await b.evaluate(() => {
      const c = document.querySelector('#c'),
        o = { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 300, clientY: 150, bubbles: true };
      c.setPointerCapture = () => {};
      c.dispatchEvent(new window.PointerEvent('pointerdown', o));
      c.dispatchEvent(new window.PointerEvent('pointerup', o));
      delete c.setPointerCapture;
      return document.querySelector('#stickG').hidden && document.querySelector('#stick').hidden;
    }),
    true,
    'no stick on a computer',
  );
  // the first picture is gone, and the way to another block ends
  await until('the curtains are open', () =>
    b.evaluate(() => !document.querySelector('#veil') && !document.querySelector('#jump').className),
  );
  // a photo with the name of the city on it
  await b.evaluate(() => (__y.photoOn(), __y.photoTake()));
  await until('a photo can be taken', () => b.evaluate(() => __y.PHOTO.blob?.size > 2000 && !document.querySelector('#shot').hidden));
  // a large one with another look, at another time of the day. Afterwards everything is as it was
  const px = await b.evaluate(async () => {
    const say1 = t => [...document.querySelectorAll('#phoO button')].find(q => q.textContent === t).click(),
      c = document.querySelector('#c'),
      was = [c.width, c.height];
    say1('Black and white');
    say1('Night');
    say1('Large');
    await __y.photoTake();
    const i = await createImageBitmap(__y.PHOTO.blob);
    return { big: Math.max(i.width, i.height), same: c.width === was[0] && c.height === was[1] };
  });
  assert.equal(px.big, 2560, 'a large photo has more pixels than the screen');
  assert.equal(px.same, true, 'the screen keeps its size');
  await b.evaluate(() => (document.querySelector('#shotX').click(), document.querySelector('#phoH').click()));
  assert.equal(await b.evaluate(() => getComputedStyle(document.querySelector('#pho')).visibility), 'hidden', 'nothing but the world');
  await b.keyboard.press('h');
  assert.equal(await b.evaluate(() => getComputedStyle(document.querySelector('#pho')).visibility), 'visible', 'and back');
  await b.evaluate(() => document.querySelector('#phoX').click());
  assert.equal(await b.evaluate(() => __y.PHOTO.on), 0);
  // a seal: the card shows the slot and the fingerprint, you can go on playing, and one press closes it
  await b.evaluate(() => __y.sealParty(123456, '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', '5'.repeat(88), 12));
  assert.match(await b.evaluate(() => document.querySelector('#sealC').textContent), /City sealed.*123,456.*9xQeWv…usVFin/s);
  assert.equal(await b.evaluate(() => __y.paused), false, 'the game goes on');
  await b.keyboard.press('Escape');
  assert.equal(await b.evaluate(() => document.querySelector('#sealC').hidden), true);
  // the card of a seal and the card with the own numbers: 1200 by 675, with the buttons to share them. The camera stays where it was
  const cards = await b.evaluate(async () => {
    const y = __y,
      n0 = y.counts().tree || 0,
      out = [];
    for (const f of [() => y.sealCard(123456, '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin'), y.statsCard]) {
      await f();
      const c = document.querySelector('#insB canvas');
      out.push(c.width, c.height, [...document.querySelectorAll('#insB .shR button')].map(q => q.textContent).join());
    }
    y.statsSheet();
    out.push(document.querySelector('#insB').textContent);
    y.shutAll();
    return { out, n0, asp: Math.abs(y.cam.aspect - window.innerWidth / window.innerHeight) };
  });
  assert.deepEqual(cards.out.slice(0, 2), [1200, 675]);
  assert.match(cards.out[2], /Post on X,Copy the picture,Save/);
  assert.match(cards.out[6], /Time played.*Trees chopped.*Races finished.*Cities sealed.*Long Clock/s);
  assert.ok(cards.asp < 0.01, 'the screen keeps its shape');
  // two players on one block have the same sky. It is worked out from the slot, nobody sends it
  const sky = p =>
    p.evaluate(() => {
      const L = [];
      for (let s = 5000; s < 5400; s++) L.push(__y.wxAt(s, 7));
      return L.join();
    });
  assert.equal(await sky(a), await sky(b), 'the same weather for everybody');
  assert.deepEqual([...new Set((await sky(a)).split(','))].sort(), ['clear', 'cloudy', 'drizzle', 'fog', 'mist', 'rain', 'storm']);
  // a storm: rain, wet ground, more wind, lightning. And then it clears up again
  await b.evaluate(() => {
    __y.WX.force = 'storm';
    __y.WX.new = 1;
  });
  await until('a storm', () => b.evaluate(() => __y.WX.storm > 0.9 && __y.WX.rain > 0.9 && __y.WIND.v > 3));
  await b.evaluate(() => __y.strike(0.3, 0.1));
  await b.evaluate(() => {
    __y.WX.force = 'clear';
    __y.WX.new = 1;
  });
  await until('a clear sky', () => b.evaluate(() => __y.WX.rain < 0.05));
  await b.evaluate(() => (__y.WX.force = ''));
  // easier to see: the choice changes the page, and it stays on this device
  const eased = await b.evaluate(() => {
    Object.assign(__y.SET, { t: 1, cb: 1, lm: 1 });
    __y.applyEase();
    const c = document.body.className;
    Object.assign(__y.SET, { t: 0, cb: 0, lm: null });
    __y.applyEase();
    return [c, document.body.className];
  });
  assert.match(eased[0], /t1.*cb.*still/);
  assert.doesNotMatch(eased[1], /t1|cb|still/);
  // the cross in the corner closes a page
  await b.evaluate(() => (__y.social('people'), document.querySelector('#soc .shutX').click()));
  assert.equal(await b.evaluate(() => document.querySelector('#soc').hidden), true);
  // a vote
  await a.evaluate(() => __y.shutAll());
  await b.evaluate(() => __y.go([...__y.N.all.values()].find(p => p.n === 'Ada').k, 0, true));
  await sleep(1500);
  await b.evaluate(() => __y.vote4([...__y.N.all.values()].find(p => p.n === 'Ada')));
  await until('Ada gets a vote and is paid for it', () => a.evaluate(() => __y.G.li?.[1] === 1));
  for (const f of ['status', 'status.json', 'badge.svg'])
    assert.equal((await fetch(URL0 + '/' + f)).status, 404, f + ' is off without a chain');
  for (const f of ['card.jpg', 'favicon.ico', 'apple-touch-icon.png', 'robots.txt'])
    assert.equal((await fetch(URL0 + '/' + f)).status, 200, f);
  // a friend's link, a recovery code, and a browser that has never been here
  const c = await player('Carla', '/?visit=' + (await a.evaluate(() => __y.G.k)), true);
  await until('a browser without Ed25519 plays with the others', () =>
    a.evaluate(() => [...__y.N.all.values()].some(p => p.n === 'Carla')),
  );
  await until('a link opens the city of a friend', async () => (await c.evaluate(() => __y.HERE.k)) === (await a.evaluate(() => __y.G.k)));
  await a.evaluate(() => {
    __y.shutAll();
    document.querySelector('#ecoB').click();
    document.querySelector('#safe button').click();
  });
  await a.click('#insB button.go');
  await a.waitForSelector('#insB .code');
  const code = await a.textContent('#insB .code');
  assert.match(code, /^([0-9A-Z]{5}-){4}[0-9A-Z]{5}$/);
  assert.ok(!fs.existsSync(path.join(data, 'world.json')) || !fs.readFileSync(path.join(data, 'world.json'), 'utf8').includes(code));
  const id = await a.evaluate(() => __y.N.uid),
    houses = await a.evaluate(() => __y.G.b.length);
  await a.close();
  const d = await (await browser.newContext()).newPage();
  await d.goto(URL0);
  await d.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
  await d.click('#backB');
  await d.fill('#backI', 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA');
  await d.click('#backY');
  await until('a wrong code opens nothing', async () => /No city/.test(await d.textContent('#backN')));
  await d.fill('#backI', code.toLowerCase().replaceAll('-', ' '));
  await d.click('#backY');
  await until('the code brings the city back in a new browser', () =>
    d.evaluate(([i, n]) => window.__y?.N.uid === i && __y.G.b.length === n && __y.G.name === 'Ada', [id, houses]).catch(() => false),
  );
  await d.close();
  // the strip of shore under the cliff, where a player once had to fish forever
  await c.evaluate(() => {
    const y = __y;
    y.go(1, 0, true);
    setTimeout(() => {
      y.P.p.set(21, y.height(21, 124), 124);
      y.mv.y = 1;
      window.put1 = true;
    }, 1500);
  });
  await until('nobody stays stuck under the cliff', () =>
    c.evaluate(
      () =>
        window.put1 &&
        (/Back on your feet/.test(document.querySelector('#msg').textContent) || Math.hypot(__y.P.p.x - 21, __y.P.p.z - 124) > 25),
    ),
  );
  // coming back after three hours, and moving from the browser of an app to the real one
  await c.evaluate(() => {
    __y.mv.y = 0;
    __y.go(__y.G.k, 0, true);
  });
  await sleep(1000);
  await build(c);
  await c.evaluate(() => {
    const y = __y;
    y.shutAll();
    y.G.b[0].st = 0;
    Object.assign(y.AW, { done: false, t: 0, from: Date.now() - 3 * 3600e3 });
  });
  await until('the city tells what happened', async () => /You were away for 3 hours/.test(await c.textContent('#ins')));
  assert.match(await c.textContent('#ins'), /Your city earned \d+ SOLC/);
  // pushing against something shows a way out, and it works even in the middle of a journey that never ends
  await c.evaluate(() => {
    const y = __y;
    y.shutAll();
    y.P.p.set(40, 0, 60);
    y.unstuckTick(1, 1);
    for (let i = 0; i < 5; i++) y.unstuckTick(1, 1);
  });
  await c.evaluate(() => document.querySelector('#unstk').click());
  assert.ok(await c.evaluate(() => Math.hypot(__y.P.p.x, __y.P.p.z) < 40 && !__y.paused));
  // goals, the record of what came and went, settings, the chain page and the card on a visit
  await c.evaluate(() => {
    const y = __y;
    y.shutAll();
    window.solc = y.G.res.solc;
    const [k] = y.weekly().j;
    y.tick(k, 1e6);
    window.wk = k;
  });
  assert.ok(
    await c.evaluate(() => __y.weekly().got.includes(window.wk) && __y.G.res.solc > window.solc && __y.G.lg.at(-1)[3] === 'for a goal'),
  );
  // your own hash chain: it can be checked, a lie is found, and a damaged entry shows
  await c.evaluate(() => {
    for (const w of ['one', 'two', 'three']) __y.entry(w);
    __y.social('proof');
  });
  const pohSays = () =>
      c.evaluate(() => document.querySelector('.poh output').textContent + ' | ' + document.querySelector('.pst b').textContent),
    pohDo = i => c.evaluate(i => document.querySelectorAll('.poh .btns button')[i].click(), i);
  await until('the own chain is valid', async () => /Chain valid/.test(await pohSays()));
  await pohDo(0);
  await until('and can be checked again', async () => /entries are correct.*Chain valid/.test(await pohSays()));
  await pohDo(1);
  await until('a lie is caught', async () => /^Caught/.test(await pohSays()));
  assert.ok(await c.evaluate(() => document.querySelectorAll('.prow .bad').length > 1 && __y.chainOk()));
  // the Long Clock: words go in, a card comes out, and ten minutes of it can be checked, here and on its own page
  await c.evaluate(() => {
    __y.shutAll();
    __y.go(0, 0, true);
  });
  await until('the Long Clock stands on Genesis', () => c.evaluate(() => !!__y.LC.g?.parent && __y.LC.last.length === 1));
  await until('words go into the clock', async () => {
    await c.evaluate(() => {
      __y.clockSheet();
      document.querySelector('#insB .form input').value = 'gm from the test';
      document.querySelector('#insB .form button').click();
    });
    await sleep(1500);
    return /You are in the clock/.test(await c.textContent('#insH'));
  });
  assert.ok(await c.evaluate(() => document.querySelector('.lcc').width === 1200));
  await c.evaluate(() => __y.clockSheet());
  const lcAt = await c.evaluate(() => __y.LC.n);
  await until('the clock goes on while its page is open', () =>
    c.evaluate(n => __y.LC.n > n && /Piece 2, ready/.test(document.querySelector('#lcF').textContent), lcAt),
  );
  assert.match(await c.textContent('#insB .notes'), /gm from the test.*just now/);
  await c.evaluate(() => {
    __y.clockSheet();
    [...document.querySelectorAll('#insB button')].find(b => b.textContent === 'Check ten minutes').click();
  });
  await until('ten minutes are checked in the game', async () => /It is right/.test(await c.textContent('#insB')));
  {
    const q = await browser.newPage();
    await q.goto(URL0 + '/clock/1');
    await q.click('#go');
    await until('ten minutes are checked on the page', async () => /It fits/.test(await q.textContent('#out')));
    await q.goto(URL0 + '/clock');
    assert.match(await q.textContent('body'), /gm from the test/);
    await q.close();
  }
  await c.evaluate(() => {
    __y.shutAll();
    __y.orderGame();
  });
  await until('messages wait to be put in order', () =>
    c.evaluate(() => __y.OG.on && document.querySelectorAll('.ocards button').length === 3),
  );
  // the parcel run: a borrowed kart, a parcel on the first door, and a page with the points at the end
  await c.evaluate(() => {
    __y.shutAll();
    __y.runGo();
  });
  await until('a parcel run begins', () => c.evaluate(() => !!__y.RC.run && __y.G.ride === 'kart' && __y.RC.cd <= 0));
  await c.evaluate(() => __y.P.p.copy(__y.RC.run.to));
  await until('a parcel is delivered', () => c.evaluate(() => __y.RC.run?.n > 0));
  await c.evaluate(() => (__y.RC.run.left = 0.01));
  await until('the run ends with points', () =>
    c.evaluate(() => !__y.RC.on && __y.G.pr?.[0] > 0 && /point/.test(document.querySelector('#insH').textContent)),
  );
  await c.evaluate(() => __y.shutAll());
  assert.ok(await c.evaluate(() => __y.G.ride !== 'kart' || !!__y.G.tools.kart), 'the kart was only borrowed');
  await c.evaluate(() => __y.gain1('wood', 5, 'from trees'));
  await c.evaluate(() => __y.gain1('wood', 7, 'from trees'));
  await c.click('#ecoB');
  assert.match(await c.textContent('#actv'), /\+12 wood ?from trees/);
  assert.match(await c.textContent('#resv'), /of 10,000,000 SOLC/);
  await until('the chain section knows what the server does', async () => /Dry run/.test(await c.textContent('#chn')));
  assert.match(await c.textContent('#rankB'), /place \d+ of \d+/);
  await c.click('#rankB');
  await until('the season counts the checked piece', () =>
    c.evaluate(() => window.__season?.me.clock === 10 && window.__season.me.sum >= 10),
  );
  assert.ok(await c.evaluate(() => __y.ranking('all').every((q, i, a) => !i || a[i - 1][1] >= q[1])));
  assert.match(await c.textContent('#soc'), /Buildings: place \d+ of \d+/);
  // the game and the server have the same leaderboard, and a finished building moves the city up
  const ranks = async () => (await (await fetch(URL0 + '/leaderboard.json')).json()).top.map(q => `${q.block} ${q.levels}`).join(),
    inGame = () =>
      c.evaluate(() =>
        __y
          .ranking('all')
          .map(q => `${q[0].k} ${q[1]}`)
          .join(),
      );
  await until('the leaderboard is the same everywhere', async () => (await ranks()) === (await inGame()));
  const lv0 = await c.evaluate(() => __y.ranking('all').find(q => q[0].me)[1]);
  await c.evaluate(() => {
    const y = __y;
    Object.assign(y.G.res, { wood: y.G.res.wood + 40, stone: y.G.res.stone + 40 });
    const free = [];
    for (let i = -8; i < 9; i++) for (let j = -8; j < 9; j++) if (!y.canAt('house', i, j)) free.push([i, j]);
    y.build('house', ...free[0]);
    // without a graphics card the game runs slower than the clock, so the builders and the post are sent off at once
    y.finish(y.G.b.at(-1));
    return y.publish();
  });
  await until('a new building counts on the server', async () => {
    const n = await c.evaluate(() => __y.ranking('all').find(q => q[0].me)[1]);
    return n > lv0 && (await ranks()) === (await inGame());
  });
  for (const n of ['People', 'Genesis', 'Race', 'Votes']) await c.click(`#soc .sw button:text-is("${n}")`);
  await c.evaluate(() => __y.shutAll());
  // every part of every look makes a whole figure, and nobody in the street or in the water is missing
  await until('people, cars and animals are built', () => c.evaluate(() => !__y.LATER.length));
  assert.equal(
    await c.evaluate(() => {
      const bad = [],
        fine = m => {
          const p = m.geometry.attributes.position.array;
          return p.length > 300 && p.every(Number.isFinite);
        };
      __y.LOOKS.forEach((q, i) =>
        (q.c || q.o).forEach((_, j) => {
          if (q.c && j > 1) return;
          const l = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
          l[i] = j;
          const g = __y.avatar(l);
          if (!fine(g.skin) || g.skin.skeleton.bones.length !== 14) bad.push(q.k + j);
          g.traverse(o => o.geometry?.dispose());
        }),
      );
      for (const id in __y.veh) if (!fine(__y.veh[id])) bad.push(id);
      for (const m of __y.CROWD) if (!fine(m)) bad.push('crowd');
      for (const m of __y.swimmers) if (!fine(m.skin)) bad.push('water');
      return bad.join();
    }),
    '',
  );
  await c.click('#ecoB');
  await c.click('#goalB');
  assert.match(await c.textContent('#insB'), /First steps[\s\S]*Today[\s\S]*This week/);
  await c.evaluate(() => __y.settingsSheet());
  await c.click('#insB .sw button:nth-child(2)');
  assert.deepEqual(await c.evaluate(() => [__y.q[2], __y.q[4], JSON.parse(localStorage['classic-city-settings']).q]), [
    false,
    false,
    'low',
  ]);
  await c.click('#insB .sw button:nth-child(1)');
  // everything at stake and an empty purse: the accounts say so, and one tap helps
  const purse = await c.evaluate(() => {
    const y = __y,
      was = [y.G.res.solc, y.G.staked];
    y.G.res.solc = 0;
    y.G.staked = 1000;
    y.OWE.r = 1;
    y.booksSheet();
    const text = document.querySelector('#insB').textContent;
    [...document.querySelectorAll('#insB button')].find(b => b.textContent === 'Unlock 600 SOLC')?.click();
    const after = [y.G.res.solc, y.G.staked, /Not everybody gets paid/.test(document.querySelector('#insB').textContent)];
    [y.G.res.solc, y.G.staked] = was;
    return { text, after };
  });
  assert.match(purse.text, /Not everybody gets paid60\.0 a minute stays unpaid/);
  assert.doesNotMatch(purse.text, /You are rich/);
  assert.deepEqual(purse.after, [600, 400, false]);
  // a large city that cannot pay everybody still leaves its owner the last coins, a small one pays with all it has
  const last = await c.evaluate(() => {
    const y = __y,
      G = y.G,
      was = [G.res.solc, G.staked, G.hh, y.city.pop, G.b.map(b => b.st)],
      left = pop => {
        Object.assign(G, { staked: 5e6, hh: 0 }); // so rich that no support comes in
        G.b.forEach(b => (b.st = 0));
        G.res.solc = 100;
        y.city.pop = pop;
        for (let i = 0; i < 50; i++) y.econ(20);
        return Math.round(G.res.solc);
      },
      r = [left(1000), left(20)];
    [G.res.solc, G.staked, G.hh, y.city.pop] = was;
    G.b.forEach((b, i) => (b.st = was[4][i]));
    y.OWE.r = 0;
    return r;
  });
  // everything that feeds people also gets their money: a greenhouse did not for a while
  const fed = await c.evaluate(() => {
    const y = __y,
      G = y.G,
      b = G.b.find(q => q.id === 'house'),
      was = [G.hh, y.city.food, b.st];
    return ['farm', 'green', 'cafe', 'surf'].filter(id => {
      b.id = id;
      G.hh = 100;
      y.city.food = 100;
      y.econ(1.1);
      const ok = y.EL.L.food.some(q => q[0] === b) && b.rate > 0;
      b.id = 'house';
      [G.hh, y.city.food, b.st] = was;
      y.econ(1.1);
      return ok;
    });
  });
  assert.deepEqual(fed, ['farm', 'green', 'cafe', 'surf']);
  assert.ok(last[0] >= 100 && last[0] <= 150 && last[1] < 100, String(last));
  await c.evaluate(() => {
    const y = __y;
    y.shutAll();
    y.go(y.others1()[0].k, 0, true);
  });
  await c.waitForSelector('#visit #like');
  assert.ok(await c.evaluate(() => document.querySelector('#visit').textContent.includes(__y.others1()[0].n)));
  await c.evaluate(() => __y.go(__y.G.k, 0, true));
  await until('home again, and the card is gone', () => c.evaluate(() => document.querySelector('#visit').hidden));
  const link = 'http://' + (await c.evaluate(() => __y.outLink())),
    cid = await c.evaluate(() => __y.N.uid),
    e = await (await browser.newContext()).newPage();
  await e.goto(link);
  await until('a link brings the city along', () => e.evaluate(i => window.__y?.N.uid === i && __y.G.b.length > 0, cid).catch(() => false));
  assert.equal(new URL(e.url()).search, '');
  await e.close();
  const again = await (await browser.newContext()).newPage();
  await again.goto(link);
  await until('the link works only once', async () => /No city/.test(await again.textContent('#backN')));
  await again.close();
  await c.close();
  const u = await player('Dora', '/', false, true);
  await until('a player joins by herself after two failed tries', () =>
    u.evaluate(() => __y.N.ready && !!__y.N.uid && __y.N.all.has(__y.N.uid)),
  );
  const uid = await u.evaluate(() => __y.N.uid);
  await u.reload();
  await until('and keeps her key without a database', () => u.evaluate(i => window.__y?.N.uid === i, uid).catch(() => false));
  await u.close();
  // a database that fails for a moment, or for good, never turns a player into a stranger
  const v = await player('Eva');
  await until('Eva joins', () => v.evaluate(() => __y.N.ready && !!__y.N.uid));
  const eva = await v.evaluate(() => __y.N.uid);
  await v.addInitScript(() => {
    const real = window.indexedDB.open.bind(window.indexedDB),
      left = +(window.sessionStorage.fails || 0);
    let n = 0;
    window.IDBFactory.prototype.open = function (...a) {
      if (n++ >= left) return real(...a);
      throw new DOMException('busy', 'UnknownError');
    };
  });
  await v.evaluate(() => (window.sessionStorage.fails = 2));
  await v.reload();
  await until('she keeps her key when the database is busy', () => v.evaluate(i => window.__y?.N.uid === i, eva).catch(() => false));
  await v.evaluate(() => (window.sessionStorage.fails = 1e6));
  await v.reload();
  await until('no new key when it stays closed', () => v.evaluate(() => window.__noKey === true).catch(() => false));
  assert.deepEqual(await v.evaluate(() => [window.__y?.N.uid ?? null, localStorage.getItem('classic-city-seed')]), [null, null]);
  // and a slow network says what to build
  const tip = await v.evaluate(() => {
    const y = __y;
    y.NW.base = 95;
    y.NW.cap = 50;
    y.NW.vals = [{ id: 'val', lv: 1, t: 0 }];
    return y.netFix();
  });
  assert.equal(tip, 'Build or upgrade RPC nodes, 8 more levels in all. Upgrade your Validator to level 3.');
  await v.close();
  const h = 'ab'.repeat(32),
    post = await fetch(URL0 + '/stamp', { method: 'POST', body: JSON.stringify({ sha256: h }) });
  assert.equal((await post.json()).pending, true);
  await sleep(4500); // saved every four seconds
  server.kill('SIGTERM');
  await sleep(800);
  server = start();
  await until('the server comes back', up);
  assert.equal((await (await fetch(`${URL0}/receipt/${h}`)).json()).pending, true);
  assert.equal((await (await fetch(URL0 + '/health')).json()).players, 5);
  await until('the player is back by himself', () => b.evaluate(() => __y.N.state !== 'alone' && __y.N.lobby.length === 1));
  assert.deepEqual(
    bad.filter(x => !/WebSocket|ERR_CONNECTION/.test(x)),
    [],
  );
  console.log('Everything works.');
} finally {
  await browser.close();
  server.kill('SIGTERM');
  if (server.exitCode === null) await new Promise(r => server.once('exit', r)); // it saves once more
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
