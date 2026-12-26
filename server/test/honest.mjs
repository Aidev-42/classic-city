// Two questions for the server's own books. Does somebody who plays honestly never notice them? And does a cheater get anywhere?
//   npm run test:honest          a real browser plays by itself for MINUTES (3), then it cheats
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const PORT = 8447,
  URL0 = 'http://127.0.0.1:' + PORT,
  MINUTES = +(process.env.MINUTES || 3),
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'honest-')),
  log = [];
if (process.env.SEED) fs.copyFileSync(process.env.SEED, path.join(data, 'world.json'));
const server = spawn(process.execPath, ['server/server.js'], {
  env: { ...process.env, PORT, DATA_DIR: data, FOLLOW_CHAIN: '0', ANTI_CHEAT: 'on', RAILWAY_VOLUME_MOUNT_PATH: '' },
});
for (const s of [server.stdout, server.stderr])
  s.on('data', d => {
    log.push(...String(d).split('\n').filter(Boolean));
    process.stdout.write(d);
  });
const sleep = ms => new Promise(r => setTimeout(r, ms)),
  bad = () => log.filter(l => /^(books|refused)/.test(l));
await sleep(2000);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const p = await browser.newPage({ viewport: { width: 420, height: 300 } });
  p.on('pageerror', e => console.log('page error', e.message));
  await p.goto(URL0);
  await p.waitForSelector('#play:not([disabled])', { timeout: 90_000 });
  await p.evaluate(() => {
    document.querySelector('#play').click();
    const y = __y;
    y.ren.render = () => {}; // nobody watches
    y.G.tu = 6;
    y.G.nq = 1;
    // a plain player: goes where the arrow points and does what the goal says
    const free = id => {
      for (let r = 1; r < 9; r++)
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !y.canAt(id, i, j)) return [i, j];
    };
    let n = 0;
    setInterval(() => {
      const G = y.G,
        g = y.goal();
      if (y.paused && !y.SK) y.shutAll();
      if (y.SK) return void (n % 9 || y.skHit());
      n++;
      if (g.pick && y.home() && !y.lack(y.TYPE[g.pick].c)) {
        const q = free(g.pick);
        if (q) y.build(g.pick, ...q);
      } else if (g.make) y.craft(g.make);
      else if (g.up) y.upgrade(g.up);
      else if (g.btn === 'hB') y.go(G.k);
      else if ((g.act || g.enter || g.talk) && y.near1 && n % 8 === 0) y.near1[2]();
      if (n % 100 === 0 && y.HERE.k === 0 && G.res.wood >= 20) y.give('wood', 10);
      if (y.IN && g.talk) G.met ||= 1;
      if (y.IN && !g.talk) y.closeRoom();
      const at = g.at || (n % 200 < 100 ? { x: 40, z: 40 } : { x: -40, z: -30 }),
        a = at.x - y.P.p.x,
        b = at.z - y.P.p.z,
        d = Math.hypot(a, b);
      d > 1.4 ? y.steer(a / d, b / d) : y.steer(0, 0);
    }, 70);
  });
  for (let i = 0; i < MINUTES * 6; i++) {
    await sleep(10_000);
    if (i % 6 === 5)
      console.log(
        await p.evaluate(() => {
          const { G, city } = __y;
          return JSON.stringify([G.step, G.b.length, city.pop, Object.values(G.res).map(Math.round), __y.goal().s]);
        }),
      );
  }
  assert.ok(await p.evaluate(() => __y.G.b.length > 2), 'the player built something');
  assert.deepEqual(bad(), [], 'honest play is never questioned');
  console.log('ok    honest play is never questioned');

  // now the same browser cheats
  const world = async () => {
      await sleep(5500);
      return JSON.parse(fs.readFileSync(path.join(data, 'world.json')));
    },
    id = await p.evaluate(() => __y.N.uid),
    before = (await world()).players[id];
  await p.evaluate(() => {
    __y.G.res.solc += 500_000;
    return __y.publish();
  });
  const rich = (await world()).players[id];
  assert.ok(rich.hold < before.hold + 1500, `500,000 SOLC out of nothing count as ${rich.hold - before.hold}`);
  console.log(`ok    500,000 SOLC out of nothing: the world sees ${rich.hold}`);
  await p.evaluate(() => {
    const y = __y;
    Object.assign(y.G.res, { wood: 1e5, stone: 1e5, crystal: 1e5, chips: 1e5 });
    y.G.step = 40;
    y.go(y.G.k, 0, true);
    for (let i = -8; i < 9; i++) for (let j = -8; j < 9; j++) if (!y.canAt('tower', i, j) && y.G.b.length < 40) y.build('tower', i, j);
    for (const b of y.G.b) if (b.t > 0) y.finish(b);
    return y.publish();
  });
  const big = (await world()).players[id];
  assert.ok(!big.b.some(b => b[0] === 'tower'), 'towers without crystals');
  assert.ok(bad().some(l => /never (gathered|earned)/.test(l)));
  console.log('ok    towers from invented crystals do not exist for anybody else');
} finally {
  await browser.close();
  server.kill('SIGTERM');
  if (server.exitCode === null) await new Promise(r => server.once('exit', r)); // it saves once more
  await sleep(500);
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
