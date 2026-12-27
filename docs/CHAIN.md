# How it uses Solana Classic

## In step with Solana Classic

The server reads the newest finalized slot and block hash from the public RPC, `https://solanaclassic.io/rpc`, every 5 seconds. It needs no key and no wallet. It first checks the genesis hash and refuses any other chain.

- The slot is the clock of the game. Day, night and stake rewards follow it. A city day is 1,600 slots.
- Every minute the real block hash is mixed into each player's own Proof of History. What comes after it provably happened after that block.
- The server refuses entries that quote a block hash it knows to be wrong.
- If the RPC does not answer, the game keeps counting and the slot shows `≈` until the chain is back.

`http://localhost:8080/health` shows the last block it read.

## Is it up? A public record

Every reading of the chain is also a check. The server keeps the result for 30 days and shows it to anybody:

- `/status` is a plain page: is it answering, for how long, and the last 48 hours and 30 days.
- `/status.json` is the same as data, open to other websites.
- `/badge.svg` is a small picture. In Markdown: `![Solana Classic](https://your-server.example/badge.svg)`

Three failed readings in a row count as down, one good answer as up. It only says whether the public RPC answers this server. The validators can be fine while the RPC is not. Set `STATUS_PAGE=0` to turn the page and the board on Genesis off. On a practice chain it is always off.

## The network inside each city

Validators, RPC nodes, the relay, the archive and the bridge terminal run a small network in the player's browser. It follows the rules of Solana Classic: four slots for each leader, votes, two thirds of the stake to confirm, finality after 32 slots. Its blocks belong to the game and are not blocks of the real chain. The hash chain behind them is real, and the server checks it.

## Real wallets and seals

**Together, On the chain** says for each part of the game whether it is real, practice, a dry run or not on yet, with the current slot and the last known block hash. Players also seal their city there. The steps and the fingerprint show without a wallet too.

- **Link a wallet:** the player signs a message. No transaction, no cost. It works with wallets that follow the Wallet Standard.
- **Real SOLC:** the game reads the balance of that wallet. It cannot move it.
- **Seal my city:** the player signs one transaction of 0 SOLC. Its recipient is the 32-byte fingerprint of the city and its history. Only the network fee is paid. The server checks that exactly this transaction comes back, sends it, waits for finality and reads it back.
- **Check the real seal:** other players can have a seal read from the chain again.

Anyone can check a seal without the game:

```
npm run verify -- https://your-domain.example city 1
```

`1` is the block number of the city. There is no deposit and no payout: real SOLC never enters the game.

## The notary: proof that a file existed

Players open **Together, Notary**, or go to the desk in their Library. The browser works out the SHA-256 fingerprint of a file. Only the fingerprint is sent, never the file.

With the next proof (see below), all new fingerprints and all cities become one Merkle root. So one small transaction covers thousands of files. Each file gets a receipt with the few hashes that lead to that root.

Other websites and programs can use it too, without an account:

```
POST /stamp      {"sha256": "<64 hex letters>"}
GET  /receipt/<sha256>
```

Each address gets 60 new fingerprints an hour. Anyone can check a file against the chain without trusting the server:

```
npm run verify -- https://your-domain.example file contract.pdf
```

This only reaches Solana Classic with `ANCHOR_MODE=send`. In `dry-run` the receipt says so. It proves that the file existed at that time. It does not prove who wrote it.

## The Long Clock: Proof of History for the whole world

On Genesis stands a clock that is one row of SHA-256 hashes, each made from the one before (`server/clock.js`). It follows the idea of "Solana: A new architecture for a high performance blockchain" by Anatoly Yakovenko from 2017.

- It makes 1,000 hashes a second. 600,000 of them, ten minutes, are one piece.
- A mark is mixed in like this: `next = SHA-256(hex of the last hash + "|" + fingerprint)`. The fingerprint of a mark is `SHA-256(number|block|name|words)`, or `number|block|name|file:sha256` for a file.
- Every mark has a page, `/clock/12`. It makes the whole piece again in the browser of the visitor. The data is at `/clock/piece/0.json`, for programs of your own.
- Players check pieces too. The server does not tell them the end, they send it. Ten minutes take a computer about a second, and many people can check different pieces at once.
- The hash after each mark goes into the next proof of the world, so when the proofs are sent to Solana Classic, the clock is on the chain too: `/receipt/<hash>`.

What it does not do: it proves the order, not the time that went by, because it does not hash as fast as a computer can. And as long as no proof is on the chain, you trust the server not to begin a second row.

Full pieces and marks are in `clock.jsonl` in the data folder. Lines are only added. To take words away, set `CLOCK_HIDE=12,15`: their fingerprints stay, so the row can still be checked.

## Practise on a chain of your own

You need no real SOLC to try all this. Install the Solana tools and start a local node. It runs a real chain with Proof of History:

```
solana-test-validator
```

Read its genesis hash with `solana genesis-hash --url localhost`. Then set in `.env`:

```
RPC_URL=http://127.0.0.1:8899
EXPECTED_GENESIS_HASH=<that hash>
```

The game then says "practice chain" everywhere. Give your wallet test coins with `solana airdrop 1 <address> --url localhost`.

## Proofs on Solana Classic

Every hour the server makes one fingerprint of all cities. By default (`dry-run`) it only saves it.

To write it on the chain, set `ANCHOR_MODE=send` and `KEYPAIR_FILE` (or `KEYPAIR_JSON`) in `.env`. Use a new key with only a little native SOLC for fees, never your main wallet.

On 25 December 2026 the explorer showed no memo program on Solana Classic. So the server looks for one, and without it sends an empty transfer of 0 SOLC whose recipient address is the 32-byte fingerprint. Only the network fee is paid.

Proofs, receipts and seals were tested on a local node with Agave 3.0.14, the version Solana Classic names in its network file. They have not been sent to Solana Classic itself yet: try one and look at it in the explorer.

Anyone can check a proof:

```
npm run verify -- https://your-domain.example 1798232786514
```

The number is `t` in `https://your-domain.example/proof`.

A proof shows that the world was in that state by that time. It does not show that every player earned it honestly.
