# Help build Classic City

Be kind, stay on the subject, and criticise code, not people. The owner removes what does not fit.

## Send a change

1. Fork, then `npm install` and `npm start`.
2. Make one change at a time. For something big, open an issue first.
3. Run `npm run lint` and `npm test`.
4. Open a pull request. Say what a player will notice, and add a picture if it can be seen.

Your change is published under the same licence as the code, MIT. The owner decides what enters the game.

## Good to know

- The files in `game/src` are joined in the order of their numbers and share one scope. A name defined in one file can be used in all the others.
- After a change in `game/`, run `npm run build` and reload the page. After a change in `server/`, restart.
- If you change what players can own or do, change it in both places: `game/src` and `server/rules.js`.
- If you change money, run `npm run simulate` and tell us the result.
- Text in the game is in simple English.
- New pictures and sounds must be your own or have a licence that allows reuse. Add them to `CREDITS.md`.
- Tools like Claude are welcome. Read and play what they made before you send it.
