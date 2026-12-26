// Opens a running game with two real browsers and plays the first minute: npm run test:live -- https://your-domain.example
// The two testers stay on the chain for a while, so use it on a test server and not on a busy game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const url = (process.argv[2] || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(url)) throw new Error('Say which address to test.');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const health = async () => (await fetch(url + '/health')).json();
const until = async (what, f, ms = 150_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) if (await f()) return console.log('ok   ', what);
  throw new Error('Did not happen: ' + what);
};
console.log('before', JSON.stringify(await health()));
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
fs.mkdirSync('live', { recursive: true });
async function player(name, phone) {
  const page = await (
    await browser.newContext(
      phone ? { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true } : { viewport: { width: 640, height: 400 } },
    )
  ).newPage();
  page.on('pageerror', e => bad.push(name + ': ' + e.message));
  page.on('console', m => m.type() === 'error' && bad.push(name + ': ' + m.text()));
  const t = Date.now();
  await page.goto(url);
  await page.waitForSelector('#play:not([disabled])', { timeout: 120_000 });
  console.log('ok    loaded for', name, 'in', ((Date.now() - t) / 1000).toFixed(1), 'seconds');
  // without a graphics card a picture takes seconds, so the test presses the buttons directly
  page.setDefaultTimeout(120_000);
  await page.evaluate(n => {
    document.querySelector('#nick').value = n;
    document.querySelector('#play').click();
  }, name);
  return page;
}
try {
  const a = await player('Tester A'),
    b = await player('Tester B', true);
  await until('both are online in the same world', async () => /^2 online|^[3-9]|^\d\d+ online/.test(await a.textContent('#togN')));
  await a.evaluate(() => document.querySelector('#togB').click());
  await until('A sees B in the list', async () => /Tester B/.test(await a.textContent('#socB')));
  assert.ok(await a.getByText('Invite a friend').count());
  await a.evaluate(() => [...document.querySelectorAll('#tabs button')].find(b => b.textContent === 'Race').click());
  assert.match(await a.textContent('#socB'), /The server times every lap itself/);
  await a.screenshot({ path: 'live/computer.png', timeout: 120_000 });
  await b.screenshot({ path: 'live/phone.png', timeout: 120_000 });
  console.log('during', JSON.stringify(await health()));
  assert.deepEqual(bad, []);
  console.log('Everything works.');
} finally {
  await browser.close();
}
