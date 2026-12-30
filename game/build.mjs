// Puts the game together. No bundler: the files in game/src are joined in order and share one scope.
//   node game/build.mjs            dist/          the online game, served by the server
//   node game/build.mjs --solo     dist-solo/     single player, for any static host such as GitHub Pages
//   node game/build.mjs --single   dist-single/   single player, everything in one HTML file
//   node game/build.mjs --artifact dist-artifact/ one HTML file for a shared Claude artifact, which brings its own accounts and storage
import fs from 'node:fs';
import path from 'node:path';
import { readProjects } from './projects.mjs';
const here = import.meta.dirname,
  root = path.join(here, '..'),
  mode = process.argv.includes('--solo')
    ? 'solo'
    : process.argv.includes('--single')
      ? 'single'
      : process.argv.includes('--artifact')
        ? 'artifact'
        : 'online';
const out = path.join(root, mode === 'online' ? 'dist' : 'dist-' + mode);
const read = (...p) => fs.readFileSync(path.join(here, ...p), 'utf8');
const need = p => {
  const f = path.join(root, 'node_modules', p);
  if (!fs.existsSync(f)) throw new Error(`${p} is missing. Run npm install first.`);
  return f;
};
// The start screen links to the source code. In your own version, put your repository in package.json.
const source = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).repository.url.replace(/^git\+|\.git$/g, '');
// what X, Discord and others show when somebody posts the address
const home = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).homepage.replace(/\/$/, '');
const share = `<meta property="og:type" content="website">
<meta property="og:title" content="Classic City">
<meta property="og:description" content="Build a city on your own block of a shared 3D world. Free, multiplayer, in your browser.">
<meta property="og:url" content="${home}/">
<meta property="og:image" content="${home}/card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A small city with houses, trees and a river">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@PlayClassicCity">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#06120e">
`;
const three = need('three/build/three.min.js');
const fonts = [
  ['Barlow', 600, need('@fontsource/barlow/files/barlow-latin-600-normal.woff2')],
  ['Barlow', 800, need('@fontsource/barlow/files/barlow-latin-800-normal.woff2')],
  ['Big Shoulders Display', 900, need('@fontsource/big-shoulders-display/files/big-shoulders-display-latin-900-normal.woff2')],
];
const face = ([n, w], src) =>
  `@font-face{font-family:"${n}";font-style:normal;font-weight:${w};font-display:swap;src:url(${src}) format("woff2")}`;

// the Projects District: whoever is in game/projects.json has a building there
const projects = `const PROJECTS = ${JSON.stringify(readProjects(here))};\n`;
const body =
  projects +
  fs
    .readdirSync(path.join(here, 'src'))
    .filter(f => /^\d\d-.*\.js$/.test(f))
    .sort()
    .map(f => read('src', f))
    .join('\n');
const game = `{
const gl = document.createElement('canvas').getContext('webgl2');
gl?.getExtension('WEBGL_lose_context')?.loseContext();
if (!gl || !window.THREE) document.getElementById('ld').hidden = true; // nothing is on its way, so nothing moves
if (!gl) {
  document.getElementById('play').textContent = 'No 3D in this browser';
  document.querySelector('#start p').textContent = 'This game needs WebGL. Turn on hardware acceleration in the settings of your browser, or open the game in another one.';
} else if (!window.THREE) document.getElementById('play').textContent = 'The 3D library did not load. Reload the page.';
else {
${body}
}
}
`;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const b64 = f => fs.readFileSync(f).toString('base64'),
  tex = k => path.join(here, 'textures', k + '.webp');
const page = (style, scripts) =>
  read('page.html')
    .replace('<!-- fonts -->\n', '')
    .replace('<!-- source -->', () => source)
    .replace('<!-- share -->\n', () => (mode === 'online' ? share : ''))
    .replace('<!-- style -->', () => style)
    .replace('<!-- scripts -->', () => scripts);

if (mode === 'single' || mode === 'artifact') {
  const css = fonts.map(f => face(f, 'data:font/woff2;base64,' + b64(f[2]))).join('\n') + '\n' + read('style.css');
  const js = [
    fs.readFileSync(path.join(here, 'client', 'load.js'), 'utf8'),
    `${mode === 'single' ? 'window.__solo=true;' : ''}window.__tx={a:"${b64(tex('a'))}",n:"${b64(tex('n'))}",l:"${b64(tex('l'))}",h:"${b64(tex('h'))}"}`,
    fs.readFileSync(three, 'utf8'),
    game,
  ];
  fs.writeFileSync(
    path.join(out, mode === 'single' ? 'classic-city.html' : 'index.html'),
    page(`<style>\n${css}</style>`, js.map(s => `<script>${s.replaceAll('</script', '<\\/script')}</script>`).join('\n')),
  );
} else {
  for (const d of ['textures', 'fonts', 'vendor']) fs.mkdirSync(path.join(out, d));
  for (const k of ['a', 'n', 'l', 'h']) fs.copyFileSync(tex(k), path.join(out, 'textures', k + '.webp'));
  for (const f of fonts) fs.copyFileSync(f[2], path.join(out, 'fonts', path.basename(f[2])));
  fs.copyFileSync(three, path.join(out, 'vendor', 'three.min.js'));
  fs.copyFileSync(need('three/LICENSE'), path.join(out, 'vendor', 'three-LICENSE.txt'));
  fs.writeFileSync(
    path.join(out, 'style.css'),
    fonts.map(f => face(f, 'fonts/' + path.basename(f[2]))).join('\n') + '\n' + read('style.css'),
  );
  fs.writeFileSync(path.join(out, 'game.js'), game);
  fs.writeFileSync(
    path.join(out, 'config.js'),
    `window.__tx={url:true,a:"textures/a.webp",n:"textures/n.webp",l:"textures/l.webp",h:"textures/h.webp"};${mode === 'solo' ? 'window.__solo=true;' : ''}\n`,
  );
  fs.copyFileSync(path.join(here, 'client', 'load.js'), path.join(out, 'load.js'));
  const list = ['load.js', 'config.js'];
  if (mode === 'online')
    for (const f of ['net.js', 'wallet.js']) (list.push(f), fs.copyFileSync(path.join(here, 'client', f), path.join(out, f)));
  else fs.writeFileSync(path.join(out, '.nojekyll'), '');
  if (mode === 'online') {
    fs.copyFileSync(path.join(here, 'client', 'clock-page.js'), path.join(out, 'clock-page.js'));
    fs.cpSync(path.join(here, 'icons'), out, { recursive: true });
    fs.copyFileSync(need('@noble/ed25519/index.js'), path.join(out, 'vendor', 'ed25519.js'));
    fs.copyFileSync(need('@noble/ed25519/LICENSE'), path.join(out, 'vendor', 'ed25519-LICENSE.txt'));
    fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  }
  list.push('vendor/three.min.js', 'game.js');
  fs.writeFileSync(
    path.join(out, 'index.html'),
    page('<link rel="stylesheet" href="style.css">', list.map(f => `<script src="${f}"></script>`).join('\n')),
  );
}
const size = d =>
  fs
    .readdirSync(d, { recursive: true, withFileTypes: true })
    .reduce((a, f) => a + (f.isFile() ? fs.statSync(path.join(f.parentPath, f.name)).size : 0), 0);
console.log(`Built ${path.relative(root, out)}/ (${(size(out) / 1048576).toFixed(1)} MB)`);
