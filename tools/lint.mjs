// The files in game/src share one scope, so they are checked as the one program they become.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
spawnSync(process.execPath, ['game/build.mjs'], { stdio: 'inherit' });
fs.mkdirSync('.lint', { recursive: true });
fs.copyFileSync('dist/game.js', '.lint/game.js');
const r = spawnSync(process.execPath, ['node_modules/eslint/bin/eslint.js', '.', '.lint/game.js'], { stdio: 'inherit' });
fs.rmSync('.lint', { recursive: true, force: true });
process.exit(r.status ?? 1);
