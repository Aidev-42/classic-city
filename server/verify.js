// Anyone can run this:
//   node verify.js https://your-game.example <time of the proof>
//   node verify.js https://your-game.example city <block number>
//   node verify.js https://your-game.example file <a file on your disk>
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { memoOf, climb, noteLine } from './proof.js';
import { readProof, PRACTICE } from './chain.js';
const [site, t, block] = process.argv.slice(2);
if (!site || !t) {
  console.log('Usage: node verify.js <site> <time of the proof>   or   city <block number>   or   file <path>');
  process.exit(2);
}
if (t === 'city') {
  const { readSeal, sealAddr } = await import('./wallet.js'),
    c = await (await fetch(new URL('/city/' + (block | 0), site))).json();
  if (!c.seal) {
    console.log('NOTE  this city has no seal');
    process.exit(1);
  }
  const r = await readSeal(c.seal.sig, c.seal),
    later = c.len >= c.seal.len,
    at = later && c.len - c.seal.len < c.hs.length ? c.hs[c.hs.length - 1 - (c.len - c.seal.len)] === c.seal.head : null;
  console.log(
    r.ok
      ? `OK    entry ${c.seal.len} of block ${c.k} is on ${PRACTICE ? 'the practice chain' : 'Solana Classic'}, slot ${r.slot}, signed by ${r.signer}`
      : 'WRONG this seal is not on the chain',
  );
  console.log(
    at === null
      ? 'NOTE  the city has grown a lot since then, so the seal is older than the published part of its history'
      : at
        ? 'OK    the city shown today continues from exactly that point'
        : 'WRONG the city shown today has a different history',
  );
  console.log(`NOTE  the fingerprint is the address ${sealAddr(c.seal)}`);
  process.exit(r.ok && at !== false ? 0 : 1);
}
if (t === 'file') {
  const h = createHash('sha256').update(fs.readFileSync(block)).digest('hex'),
    r = await (await fetch(new URL('/receipt/' + h, site))).json();
  console.log(`NOTE  the fingerprint of this file is ${h}`);
  if (r.err) {
    console.log('WRONG ' + r.err);
    process.exit(1);
  }
  if (r.pending) {
    console.log('NOTE  it waits for the next proof');
    process.exit(1);
  }
  const same = climb(noteLine(h), r.path) === r.memo.split(':').at(-1); // worked out here, not taken from the server
  console.log(same ? 'OK    this file is part of the proof' : 'WRONG this file is not part of the proof');
  if (!r.sig) {
    console.log('NOTE  this proof was a dry run, so nothing is on the chain');
    process.exit(same ? 0 : 1);
  }
  const m = await readProof(r.sig, r.memo);
  console.log(
    m.ok ? `OK    the proof is on the ${r.chain}, slot ${m.slot}, signed by ${m.signer}` : 'WRONG the chain holds a different fingerprint',
  );
  process.exit(m.ok && same ? 0 : 1);
}
const a = await (await fetch(new URL('/proof/' + t, site))).json();
const again = memoOf(a.heads),
  same = again === a.memo;
console.log(same ? 'OK    the list of cities gives this fingerprint' : 'WRONG the list of cities does not give this fingerprint');
if (a.block) console.log(`NOTE  the server read Solana Classic block ${a.block.s} (${a.block.h}) just before`);
if (!a.sig) {
  console.log('NOTE  this proof was a dry run, so nothing is on the chain');
  process.exitCode = same ? 0 : 1;
} else {
  const m = await readProof(a.sig, again);
  console.log(
    m.ok
      ? `OK    the same fingerprint is on ${PRACTICE ? 'the practice chain' : 'Solana Classic'}, slot ${m.slot}, signed by ${m.signer}`
      : 'WRONG the chain holds a different fingerprint',
  );
  process.exitCode = m.ok && same ? 0 : 1;
}
