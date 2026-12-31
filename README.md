# Classic City

**Build a city on your own block of a shared 3D world. Free, open source, in your browser.** In step with [Solana Classic](https://solanaclassic.io).

[![Tests](https://github.com/Aidev-42/classic-city/actions/workflows/ci.yml/badge.svg)](https://github.com/Aidev-42/classic-city/actions/workflows/ci.yml) ![Three.js](https://img.shields.io/badge/3D-Three.js-06120e) ![Node.js 22](https://img.shields.io/badge/Node.js-22-06120e) [![Licence: MIT](https://img.shields.io/badge/licence-MIT-4AE220)](LICENSE)

### [Play now](https://classic-city-production.up.railway.app) · [News on X](https://x.com/PlayClassicCity)

@PlayClassicCity is the only official account of the game. There is no token, and none is planned.

![A city by day](docs/images/day.jpg)

- **Multiplayer in the browser.** Every player has one island on a chain of islands. Visit, trade, give, found crews.
- **The city leaderboard.** One number: building levels. A new building counts one, every upgrade counts one more, roads and decoration count nothing. The server counts it, you see your place, who is ahead and by how much, and you can visit every city on the list. No wallet needed, and burning real $SOLC changes nothing. The data is at `/leaderboard.json`.
- **The slot race.** One lap on Genesis, alone or side by side with others who are online. Everybody has the same kart, the server times every lap, and every week starts a new board.
- **The Projects District.** Everybody who builds on Solana Classic can have a house on Genesis. Players walk in, read about the project and open its site. The list is one file: [docs/PROJECTS.md](docs/PROJECTS.md).
- **The Classic Bull.** He stands next to the district, wears sunglasses and laughs. Say hello to him.
- **The Tower of Days.** Every day Genesis needs one thing. When the players bring enough, the shared tower grows by a floor.
- **The parcel run.** As soon as your first house stands you get a borrowed kart. Bring the post to your neighbours before the time is up, knock trees down on the way, beat your best.
- **A chest every day.** Something is buried on your block. The closer you come, the faster it beeps. Twelve finds make a set.
- **The Long Clock.** A real row of SHA-256 hashes for the whole world, after the Solana paper of 2017. Put a few words in it, get a card, and anybody can check in a browser that they came after one hash and before the next.
- **In order.** One minute, messages that arrive mixed up, and only the hashes to go by. It is how Proof of History works, as a game.
- **A season every week.** Points for coming back: a day of play, the order of the day, a lap, votes, and a meeting of everybody on Genesis on Sunday, 20:00 UTC. Rich and new cities start equal, and the first three get a badge.
- **Votes for cities.** Visit a city and vote for it. The best one becomes the city of the week.
- **Hidden relics and a lost paper.** Twelve small pieces of the history of Solana, one on every block. And four pages of the Proof of History paper, which you can try out once you have them all.
- **One wind for everybody.** It carries the balloon, turns the turbines, bends the flight of a ball and flies the flags.
- **City accounts.** What comes in, what goes out, building by building, and what to do about it.
- **A world you can touch.** Run, jump, roll, swim and climb. Carry crates and throw them. Karts slide and jump, crates tumble, trees fall, one football for everybody, rain, mist and snow.
- **Weather for everybody.** Clear skies, drizzle, heavy rain, storms with lightning, mist, fog and snow. It is worked out from the slot, so all players on a block see the same sky.
- **Easy to see.** Text size, strong contrast, safe colors, less motion and fewer effects are in the settings.
- **Sounds with a place.** You hear a tree fall on your left, a kart come closer and the windmill turn. Every sound is made by the game, there is no sound file.
- **Is Solana Classic up?** Your server keeps the record: a page at `/status`, the data at `/status.json`, a badge at `/badge.svg`.
- **Real Proof of History.** Each browser runs a SHA-256 hash chain and the server checks it.
- **A working network in every city.** Leaders, votes, two thirds to confirm, finality after 32 slots.
- **A closed economy.** 10,000,000 SOLC of play money, and none is ever made up.
- **A public notary.** One small transaction can prove that thousands of files existed at a given time.

This is an unofficial fan project. SOLC inside the game is play money.

## Play

Walk with **WASD** or the arrow keys. **E** uses what is in front of you. On a phone, use the stick and the green button. Six short lessons explain the start, and **How to play** under **Your city** shows them again. A green arrow always points at your next goal. A red one points at a node that went dark: stand next to it and it starts again.

**Space** jumps. Press it again in the air to roll. In the water it dives, in a kart it boosts, in the balloon it is the burner. **E** also picks up a crate, throws it, or kicks a ball. **1** to **7** are gestures: wave, dance, sit down. On a phone they are under **More, Chat**, together with quick messages. You can swim, but without a bridge the river is too strong to cross.

Turn the view with the right mouse button or two fingers, zoom right down to the street, or press **V**. **P** takes a photo of your city, and with High or Ultra it can keep only you sharp, **H** hides all buttons, **J** opens your goals, **I** the accounts of your city and **O** the settings for sound and picture. **N** turns all sound off and on. On a phone these are under **More**. **Your city** has a page with your own numbers. A photo, a seal and those numbers can all become a card for X.

| | |
| --- | --- |
| ![The same city at night](docs/images/night.jpg) | ![Inside a house](docs/images/inside.jpg) |

![The slot race on Genesis](docs/images/race.jpg)

## Host your own

You need [Node.js 22](https://nodejs.org) or newer.

```
npm install
npm start
```

Open http://localhost:8080. Open it in a second browser to see two players.

With Docker instead: `docker compose up -d`

The game loads nothing from other websites, so it also works on a network without internet.

## Put it online

[docs/DEPLOY.md](docs/DEPLOY.md) covers Railway, Render, your own server and GitHub Pages.

## Good to know

- **Do not give the game's SOLC real value.** The server keeps its own books: what a city had, what it could gather, make, earn or receive, and what it spent. Buildings, gifts and trades from goods that were never earned are refused, and money that nobody can explain does not count. What it cannot see is who is playing. But a day has an end for everybody: a program that never sleeps gets about as much as a long day of play, and gifts from many accounts to one city are limited.
- For the votes the server keeps a fingerprint of your connection, not your address: at most three votes for a city can come from one connection.
- Your city belongs to a key in your browser. Make a recovery code under **Your city**: it brings the city back on another device, or after you clear the browser.
- When Solana Classic does not answer, the game counts slots by itself and catches up later.
- Seals and the notary were tested on a local chain with Agave 3.0.14, not yet on Solana Classic itself. By default the server writes nothing to any chain.

## The code

| Folder | What is in it |
| --- | --- |
| `game/src` | The game, in 87 files that are joined in order |
| `game/client` | Connection to the server and to wallets |
| `game/build.mjs` | Makes the playable version |
| `server` | Web server, rules, saving, Solana Classic |
| `tools` | Economy simulation and code check |

| Command | What it does |
| --- | --- |
| `npm test` | Tests the server |
| `npm run test:browser` | Plays with two real browsers (first run `npx playwright install chromium`) |
| `npm run lint` | Checks the code for mistakes |
| `npm run simulate` | Runs the economy with up to 20,000 cities |
| `npm run build:single` | Puts the whole game in one HTML file, for one player |

More: [how it uses Solana Classic](docs/CHAIN.md), [the economy](docs/ECONOMY.md), [security](SECURITY.md).

## Help build it

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Nothing enters the official game before the owner approves it.

## Licence

- **The code is open source** under the [MIT licence](LICENSE). You may run it, change it, share it and sell it, as long as you keep the licence text.
- **The name is not included.** "Classic City" and its logo stay with the owner. A changed version needs its own name. See [TRADEMARKS.md](TRADEMARKS.md).
- **Pictures, fonts and libraries** by other people keep their own licences, listed in [CREDITS.md](CREDITS.md).
