// A browser that loses its key and keeps the rest: the city must come back by itself, and with ADMIT when it could not.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const PORT = 8900 + Math.floor(Math.random() * 90),
  URL0 = `http://127.0.0.1:${PORT}`,
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'classic-key-'));
const start = (more = {}) =>
  spawn(process.execPath, ['server/server.js'], {
    env: { ...process.env, PORT, DATA_DIR: data, FOLLOW_CHAIN: '0', ANTI_CHEAT: 'on', RAILWAY_VOLUME_MOUNT_PATH: '', ...more },
    stdio: 'inherit',
  });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, f, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(300)) if (await f()) return console.log('ok   ', what);
  throw new Error('Did not happen: ' + what);
};
const json = p => fetch(URL0 + p).then(r => r.json());
const up = () =>
  fetch(URL0 + '/health').then(
    r => r.ok,
    () => false,
  );
let server = start({ ANTI_CHEAT: 'off' });
const again = async more => {
  await sleep(4500); // saved every four seconds
  server.kill('SIGTERM');
  await new Promise(r => server.once('exit', r));
  server = start(more);
  await until('the server comes back', up);
};
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  await until('the server starts', up);
  const page = await (await browser.newContext({ viewport: { width: 640, height: 400 } })).newPage();
  const play = async first => {
    await page.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
    if (first) console.log('built', await grow(...first));
    await page.evaluate(() => {
      if (!document.querySelector('#play').closest('[hidden]')) document.querySelector('#play').click();
      __y.ren.render = () => {};
    });
    await until('the game is with the others', () => page.evaluate(() => __y.N.ready && !!__y.N.uid).catch(() => false), 90_000);
  };
  const me = () =>
    page.evaluate(() => ({ id: __y.N.uid, k: __y.G.k, b: __y.G.b.length, len: __y.G.len, hold: Math.round(__y.G.res.solc) }));
  const grow = (n, solc) =>
    page.evaluate(
      ([n, solc]) => {
        const y = __y;
        y.G.nq = 1;
        y.G.name = 'Kim';
        y.G.res.solc = solc;
        const used = new Set(y.G.b.map(q => q.x + ',' + q.z));
        let made = 0;
        for (let x = -20; x < 20 && made < n; x++)
          for (let z = -20; z < 20 && made < n; z++) {
            if (used.has(x + ',' + z)) continue;
            Object.assign(y.G.res, { wood: 4000, stone: 4000, crystal: 900, chips: 900 });
            const was = y.G.b.length;
            try {
              y.build('house', x, z);
            } catch {}
            if (y.G.b.length > was) (made++, y.finish(y.G.b.at(-1)));
          }
        y.G.res.solc = solc;
        y.save?.();
        return made;
      },
      [n, solc],
    );
  // only the database with the key goes away, as when the disk is nearly full
  const loseKey = more =>
    page.evaluate(async more => {
      for (const k of more) localStorage.removeItem(k);
      const db = await new Promise(y => (indexedDB.open('classic-city-id', 1).onsuccess = e => y(e.target.result)));
      await new Promise(y => (db.transaction('k', 'readwrite').objectStore('k').clear().onsuccess = y));
      db.close();
    }, more);
  await page.goto(URL0);
  await play([12, 200]);
  const levels = async () => (await json('/leaderboard.json')).top.map(q => [q.block, q.levels]);
  await until('the city is on the leaderboard', async () => (await levels())[0]?.[1] >= 12, 90_000);
  const a = await me();
  await until('a spare is kept', () => page.evaluate(() => /^\S{64} \S{64}$/.test(localStorage.getItem('classic-city-spare'))));
  await loseKey([]);
  await page.reload();
  await play();
  const b = await me();
  assert.deepEqual([b.id, b.k, b.b], [a.id, a.k, a.b]);
  console.log('ok    the same city, although the key was lost');
  // the same as it was before there were spares: the player is a stranger, and plays on alone
  await loseKey(['classic-city-spare']);
  await page.reload();
  await play([60, 8284]);
  const c = await me();
  assert.notEqual(c.id, a.id);
  await page.waitForSelector('#insB .code', { timeout: 60_000 });
  assert.equal(await page.textContent('#insB .code'), c.id.slice(0, 8));
  const d = await me(),
    before = await levels();
  await again({ ADMIT: `${c.id.slice(0, 8)}:${a.k}:77` });
  await until('the new key opens the old city', () => page.evaluate(i => window.__y?.N.uid === i, a.id).catch(() => false), 90_000);
  await play();
  await until('all that was built alone is there', async () => (await levels())[0]?.[1] > before[0][1] + 50, 90_000);
  const e = await me(),
    L = await levels();
  console.log(JSON.stringify({ a, c, d, e, before, L }));
  assert.equal(e.b, d.b);
  assert.equal(e.k, a.k);
  assert.ok(e.hold > 8000, 'the money stays');
  assert.equal(L.length, 1);
  await again({ ADMIT: `${c.id.slice(0, 8)}:${a.k}:77` });
  await loseKey([]);
  await page.reload();
  await play();
  assert.equal((await me()).id, a.id);
  const w = JSON.parse(fs.readFileSync(path.join(data, 'world.json'), 'utf8'));
  assert.deepEqual([Object.keys(w.players).length, w.grown], [1, {}]);
  assert.ok(w.players[a.id].hold > 8000, 'the server knows the money');
  console.log('Everything works.');
} finally {
  await browser.close();
  server.kill('SIGTERM');
  if (server.exitCode === null) await new Promise(r => server.once('exit', r));
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
