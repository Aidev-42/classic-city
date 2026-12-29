# Security

Found a way to break the server, read private data or fake a proof? Please report it with **Security, Report a vulnerability** in this repository, not in a public issue.

## What the server refuses

- Writing on somebody else's page
- Changing or shortening a city's history, or hashes that do not add up
- More hashes than fit in the time that passed
- Two players on one block
- Balances, trades and gifts that go beyond the game's limits
- Changing a coin after its launch, or taking a name that is already used
- Stakes and pool shares larger than the balance, votes and art outside the rules
- Connections from other websites, floods and oversized messages

The economy itself still runs in the browser. A cheater can stay under these limits and collect faster than an honest player. **Do not attach real value to balances until the server runs the economy itself.**

## Who are you?

Each browser makes its own Ed25519 key and signs a one-time challenge. There is no password, and the private key cannot be exported. Browsers without Ed25519 use a small library instead, and there the key is ordinary data of the browser. A player can make a recovery code of 125 random bits, which lets a new browser open the same city. The server keeps only the SHA-256 of that code. Some browsers drop the key when the disk is nearly full and keep the simple store of the page, so each browser also keeps a random code of its own there, which opens the same city again. Whoever can read the data of that browser can play as that player, and nothing more. Wallets only sign a message, or one transaction of 0 SOLC that the player sees first. The game never asks for a recovery phrase.
