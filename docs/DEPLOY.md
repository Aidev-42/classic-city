# Put Classic City online

You may run your own copy. If you change the game, give it another name, as [TRADEMARKS.md](../TRADEMARKS.md) explains. The start screen links to the repository named in `package.json`, so put yours there.

The game is one program that keeps its world in one folder. So every host needs two things: **HTTPS** and a **permanent disk**. Run one copy only, because two copies would be two different worlds.

## Railway

1. Fork this repository.
2. In Railway, choose **New project**, then your fork. It finds the `Dockerfile` by itself.
3. Right-click the service, choose **Attach volume** and mount it at `/data`.
4. In the service's settings, set the health check path to `/health` and generate a domain for port 8080.
5. On a trial account, connect GitHub at [railway.com/verify](https://railway.com/verify). Without it Railway restricts outgoing connections, and the game may not reach Solana Classic.

Every push to the main branch then updates the game. Players are reconnected after a short pause.

## Render

Create a **Blueprint** from your fork. `render.yaml` sets up the service and its disk. It needs a paid plan: free services have no disk and lose the world at every restart.

## Your own server

You need a Linux server with Docker and a domain that points to it.

```
git clone <your fork>
cd classic-city
DOMAIN=play.example.com docker compose --profile https up -d --build
```

Caddy gets the HTTPS certificate by itself.

Without Docker: `npm install`, copy `.env.example` to `.env`, set `TRUST_PROXY=1`, run `npm start` under systemd or pm2, and put any HTTPS proxy in front of port 8080.

## GitHub Pages: one player only

In your fork open **Settings, Pages** and choose **GitHub Actions** as the source. Then run the **Pages** workflow. Pages cannot run a server, so there are no other players and no link to the chain.

## After the first start

- `https://your-domain/health` must answer `"ok":true`.
- Restart once and check that your city is still there. A line in the log warns you if no permanent disk is found.
- Backups of the last seven days and of the last ten starts are in `backups` inside the data folder. They are on the same disk, so copy them elsewhere from time to time.

## A city that nobody knows

A newcomer starts small. If somebody arrives with a city that is already grown, the server refuses it, because it cannot know how it grew. That can be a cheat, but also an honest player whose connection did not work for the first hour. The city stays safe in that browser.

The log shows the name, the size and the first letters of the player, and the player sees the same letters. If you trust them, put the letters into `ADMIT` and start the server again:

```
ADMIT=1a2b3c4d
```

Sometimes it is a player you already know, whose browser lost the key. Then add the block of the city. The new key opens that city, with the same block, wallet and gifts, and the city goes on from what the player has built since. More blocks after it are older copies of the same city: they stay on the map and leave the leaderboard.

```
ADMIT=1a2b3c4d:91:70
```

## Settings

All settings are optional and explained in [.env.example](../.env.example). On a host, set them as environment variables.

To write the hourly proof on Solana Classic, set `ANCHOR_MODE=send` and give the server a key with `KEYPAIR_JSON` or `KEYPAIR_FILE`. Use a new key with only a little native SOLC for fees, never your main wallet.
