# Notes for coding agents

Classic City is a browser game (`game/`) with one Node.js server (`server/`). There is no framework and no bundler.

- `game/build.mjs` joins `game/src/*.js` in the order of their numbers into one scope. Do not add `import` or `export` there. Never edit `dist/`.
- The server must not trust the browser. Every rule about what a player may write is in `server/rules.js`, with a test in `server/test/server.test.js`.
- The supply of play money is fixed. Never create or destroy SOLC: move it between the reserve, players and pools. Check with `npm run simulate`.
- The game must not load anything from other websites. The content security policy in `server/server.js` blocks it.
- Never add code that asks for a private key or a recovery phrase, or that moves real funds.
- All text is in simple English. Players always have one clear next goal.

Before you finish: `npm run lint`, `npm test`, and `npm run test:browser` if you changed the game or the connection.
