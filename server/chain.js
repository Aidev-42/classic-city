// Everything that talks to Solana Classic. Reading needs no key and no account.
// Writing a proof is optional and is paid by the server's own small wallet. Players' funds are never involved.
import fs from 'node:fs';
export const env = process.env;
export const RPC = env.RPC_URL || 'https://solanaclassic.io/rpc';
const CLASSIC = 'DnysGa3U88dFuyTKMS9JzoP1sWRpJATw5GvcBYunrGPd';
export const GENESIS = env.EXPECTED_GENESIS_HASH || CLASSIC,
  PRACTICE = GENESIS !== CLASSIC; // a chain of your own, for trying things out
const MEMO = env.MEMO_PROGRAM_ID || 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const FINAL = { commitment: 'finalized' },
  B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* One plain JSON-RPC call, because the public gateway takes single requests only. */
export async function rpc(method, params = [], { tries = 3 } = {}) {
  for (let i = 1; ; i++) {
    const r = await fetch(RPC, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 429 && i < tries) {
      await r.body?.cancel();
      await sleep(Math.min(30, +r.headers.get('retry-after') || 2 ** i) * 1000 + Math.random() * 500);
      continue;
    }
    if (!r.ok) throw Object.assign(new Error(`${method}: HTTP ${r.status}`), { wait: Math.min(300, +r.headers.get('retry-after') || 0) });
    const j = await r.json();
    if (j.error) throw Object.assign(new Error(`${method}: ${String(j.error.message).slice(0, 200)}`), { refused: true });
    return j.result;
  }
}
export async function rightChain() {
  const g = await rpc('getGenesisHash');
  if (g !== GENESIS) throw new Error(`Wrong chain: genesis hash is ${String(g).slice(0, 60)}`);
}

/* Follows the chain: a finalized slot and its block hash every few seconds. */
export function follow(onBlock, every = 5000, onTry = () => {}) {
  const seen = new Map();
  let now = null,
    checked = false,
    fails = 0,
    stop = false;
  const loop = async () => {
    while (!stop) {
      let pause = every;
      const t0 = Date.now();
      try {
        if (!checked) {
          await rightChain();
          checked = true;
        }
        const r = await rpc('getLatestBlockhash', [FINAL], { tries: 1 }),
          s = r?.context?.slot,
          h = r?.value?.blockhash;
        if (!Number.isSafeInteger(s) || !B58.test(h || '')) throw new Error('The answer does not look like a block');
        if (!now || s > now.s) {
          now = { s, h, t: Date.now() };
          seen.set(s, h);
          if (seen.size > 20000) seen.delete(seen.keys().next().value);
          onBlock(now);
        }
        onTry(true, { slot: s, hash: h, ms: Date.now() - t0 });
        if (fails) console.log('Reading Solana Classic again');
        fails = 0;
      } catch (e) {
        onTry(false, { why: e.message.replace(/^\w+: /, '') });
        if (!fails++) console.error('Cannot read Solana Classic, the game keeps counting on:', e.message);
        pause = Math.max(e.wait * 1000 || 0, Math.min(60_000, every * 2 ** Math.min(fails, 5)));
      }
      await new Promise(r => setTimeout(r, pause + Math.random() * 500).unref());
    }
  };
  loop();
  // true: we saw it, false: it is a lie, null: from before our time
  return {
    now: () => now,
    knows: (s, h) => (seen.has(s) ? seen.get(s) === h : null),
    stop: () => {
      stop = true;
    },
  };
}

/* A proof is a memo if the chain has a memo program. If it has none, the fingerprint (32 bytes, as long as
   an address) becomes the recipient of an empty transfer. Both put it in a finalized transaction for good. */
export async function buildProof(web3, payer, memo, blockhash, useMemo) {
  const root = Buffer.from(memo.split(':').at(-1), 'hex'),
    tx = new web3.Transaction({ feePayer: payer.publicKey, recentBlockhash: blockhash });
  if (useMemo)
    tx.add(
      new web3.TransactionInstruction({
        programId: new web3.PublicKey(MEMO),
        keys: [{ pubkey: payer.publicKey, isSigner: true, isWritable: false }],
        data: Buffer.from(memo),
      }),
    );
  else tx.add(web3.SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: new web3.PublicKey(root), lamports: 0 }));
  tx.sign(payer);
  return tx;
}
export async function publishProof(memo, onSigned = () => {}) {
  if (!env.KEYPAIR_FILE && !env.KEYPAIR_JSON) throw new Error('Set KEYPAIR_FILE or KEYPAIR_JSON');
  await rightChain();
  const web3 = await import('@solana/web3.js'),
    { default: bs58 } = await import('bs58');
  const payer = web3.Keypair.fromSecretKey(Uint8Array.from(JSON.parse(env.KEYPAIR_JSON || fs.readFileSync(env.KEYPAIR_FILE, 'utf8'))));
  const prog = await rpc('getAccountInfo', [MEMO, { ...FINAL, encoding: 'base64' }]),
    { value } = await rpc('getLatestBlockhash', [FINAL]);
  const tx = await buildProof(web3, payer, memo, value.blockhash, !!prog?.value?.executable),
    sig = bs58.encode(tx.signature);
  onSigned(sig); // saved before sending: whatever happens next, we know what to look for
  await rpc(
    'sendTransaction',
    [tx.serialize().toString('base64'), { encoding: 'base64', preflightCommitment: 'finalized', maxRetries: 2 }],
    { tries: 1 },
  );
  return { sig, state: await status(sig, 25) };
}
export async function status(sig, tries = 1) {
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(3000);
    const s = (await rpc('getSignatureStatuses', [[sig]]).catch(() => null))?.value?.[0];
    if (s?.err) return 'failed';
    if (s?.confirmationStatus === 'finalized') return 'finalized';
  }
  return 'unknown';
}
/* Does this finalized transaction carry exactly these 32 bytes as the recipient of an empty transfer? */
export async function readRecipient(sig, to) {
  await rightChain();
  const { default: bs58 } = await import('bs58'),
    tx = await rpc('getTransaction', [sig, { ...FINAL, encoding: 'json', maxSupportedTransactionVersion: 0 }]);
  if (!tx || tx.meta?.err) return { ok: false, slot: 0, signer: '' };
  const m = tx.transaction.message,
    k = m.accountKeys;
  return {
    ok: m.instructions.some(i => {
      const d = Buffer.from(bs58.decode(i.data));
      return (
        k[i.programIdIndex] === '11111111111111111111111111111111' && d.length === 12 && d.readUInt32LE(0) === 2 && k[i.accounts[1]] === to
      );
    }),
    slot: tx.slot,
    signer: k[0],
  };
}
export async function readProof(sig, memo) {
  await rightChain();
  const { default: bs58 } = await import('bs58'),
    tx = await rpc('getTransaction', [sig, { ...FINAL, encoding: 'json', maxSupportedTransactionVersion: 0 }]);
  if (!tx) throw new Error('Transaction not found');
  if (tx.meta?.err) throw new Error('The transaction failed');
  const m = tx.transaction.message,
    keys = m.accountKeys,
    root = bs58.encode(Buffer.from(memo.split(':').at(-1), 'hex'));
  const ok = m.instructions.some(i => {
    const p = keys[i.programIdIndex],
      d = Buffer.from(bs58.decode(i.data));
    return (
      (p === MEMO && d.toString('utf8') === memo) ||
      (p === '11111111111111111111111111111111' && d.length === 12 && d.readUInt32LE(0) === 2 && keys[i.accounts[1]] === root)
    );
  });
  return { ok, signer: keys[0], slot: tx.slot };
}
