/* ================= The Long Clock =================
   One row of hashes for the whole world, on Genesis. The server keeps it (server/clock.js), and this side counts along by
   itself: the row is the same for everybody until somebody mixes something in. */
const LC = {
    h: null,
    n: 0,
    pieces: 0,
    marks: 0,
    last: [],
    mine: 0,
    acc: 0,
    ask: 0,
    g: null,
    face: 0,
    busy: false,
    rate: 0,
    r0: null,
    r: null,
    pic: null,
  },
  LCP = { x: -24, z: -14, a: Math.atan2(24, 15) },
  PIECE = 600000;
const lcHex = s => /^[0-9a-f]{64}$/.test(s),
  lcMark = m => ({
    i: num(m?.i, 0, 1e9) | 0,
    n: noLinks(str(m?.n, 24)) || 'Somebody',
    k: num(m?.k, 0, 1e6) | 0,
    x: noLinks(str(m?.x, 60)),
    f: lcHex(m?.f) ? m.f : '',
    at: num(m?.at, 0, 9e15),
    t: num(m?.t, 0, 9e15),
    b: lcHex(m?.b) ? m.b : '',
    a: lcHex(m?.a) ? m.a : '',
    d: lcHex(m?.d) ? m.d : '',
    gone: !!m?.gone,
  }),
  lcSays = m => (m.gone ? '(words taken away)' : m.f ? 'the fingerprint of a file' : `“${m.x}”`),
  lcWhen = m => (!m.t ? '' : Date.now() - m.t < 20000 ? 'just now' : agoS((Date.now() - m.t) / 1000)),
  lcRate = () => (LC.rate ? n1(Math.round(LC.rate / 10) * 10) : 'about 1,000'),
  lcToday = () => !!LC.mine && Math.floor(LC.mine / 864e5) === utcDay();
function clockIn(m) {
  if (!lcHex(m?.h)) return;
  LC.h = h2w(m.h);
  LC.n = num(m.n, 0, 9e15);
  LC.pieces = num(m.pieces, 0, 1e9);
  LC.marks = num(m.marks, 0, 1e9);
  LC.acc = 0;
  // how fast it really goes: two answers of the server, at least twenty seconds apart
  const now = performance.now();
  if (!LC.r0 || LC.n < LC.r0[0]) LC.r0 = [LC.n, now];
  else if (now - LC.r0[1] > 20000) {
    const r = ((LC.n - LC.r0[0]) / (now - LC.r0[1])) * 1000;
    if (r < 1100) LC.rate = r; // more than a thousand can only be a mistake
    LC.r0 = [LC.n, now];
  }
  if (Array.isArray(m.last)) LC.last = m.last.map(lcMark);
  if (m.mine !== undefined) LC.mine = num(m.mine, 0, 9e15);
  if (m.m) {
    const q = lcMark(m.m);
    LC.last = [q, ...LC.last.filter(o => o.i !== q.i)].slice(0, 24);
    if (HERE.k === 0 && land[0]) {
      lcFlash();
      lcFloat(lcSays(q), q.n);
      if (play && !paused && !RC.on && q.n !== G.name) say(`${q.n} is in the Long Clock now`, lcSays(q), 4);
    }
  }
  if (LC.g) LC.g.word = '';
}
addEventListener('classic-clock', e => clockIn(e.detail));
if (window.__clock) clockIn(window.__clock);
const lcAsk = (s, more = {}) => window.__ask('clock', { s, ...more });

/* ---------- the thing itself: a ring of sixty lamps for ten minutes, and in it the 64 signs of the hash as light ---------- */
const lcColor = v => col.setHSL(0.36 - v * 0.012, 0.85, 0.06 + (v / 15) ** 1.6 * 0.6);
function lcBuild() {
  const g = new T.Group(),
    b = new Batch();
  b.of('concrete').cyl(0, -0.4, 0, 4.7, 4.8, 0.56, '#a9a79d', 0, 56).cyl(0, 0.1, 0, 4.1, 4.2, 0.2, '#c4c1b5', 0, 56);
  b.of('concrete').box(0, 0.28, 0, 4.9, 1.04, 1.5, '#8f8d84').box(0, 1.3, 0, 4.2, 0.2, 1.2, '#b3b0a5');
  // two arms carry the ring
  b.of('metal');
  for (const s of [-1, 1]) b.box(s * 1.75, 1.3, 0, 0.42, 1.25, 0.6, '#3b4542');
  const y = 5.25;
  b.add(new T.TorusGeometry(3.55, 0.3, 26, 96), 0, y, 0, '#4a5552').add(new T.TorusGeometry(3.95, 0.1, 16, 96), 0, y, 0, '#c9a24a');
  b.add(new T.TorusGeometry(3.06, 0.07, 14, 96), 0, y, 0, '#c9a24a');
  b.add(new T.CylinderGeometry(3.1, 3.1, 0.18, 72).rotateX(Math.PI / 2), 0, y, 0, '#0d1512');
  g.add(b.mesh('free'));
  const light = () => new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    set = (geo, n) => {
      const m = new T.InstancedMesh(geo, light(), n);
      for (let i = 0; i < n; i++) m.setColorAt(i, col.set('#10231a'));
      m.frustumCulled = false;
      g.add(m);
      return m;
    };
  g.lamps = set(new T.BoxGeometry(0.2, 0.3, 0.66), 60);
  const o = new T.Object3D();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 6.2832;
    o.position.set(Math.sin(a) * 3.55, y + Math.cos(a) * 3.55, 0);
    o.rotation.set(0, 0, -a);
    o.updateMatrix();
    g.lamps.setMatrixAt(i, o.matrix);
  }
  // the hash as a picture, on both sides
  g.dots = set(new T.BoxGeometry(0.42, 0.42, 0.3), 64);
  o.rotation.set(0, 0, 0);
  for (let i = 0; i < 64; i++) {
    o.position.set(((i % 8) - 3.5) * 0.5, y + (3.5 - (i >> 3)) * 0.5, 0);
    o.updateMatrix();
    g.dots.setMatrixAt(i, o.matrix);
  }
  // the count and the last words, cut into the stone in light
  g.cv = document.createElement('canvas');
  g.cv.width = 1024;
  g.cv.height = 224;
  g.tx = new T.CanvasTexture(g.cv);
  g.tx.colorSpace = T.SRGBColorSpace;
  g.tx.anisotropy = 8;
  for (const s of [1, -1]) {
    const p = new T.Mesh(new T.PlaneGeometry(4.7, 1.03), new T.MeshBasicMaterial({ map: g.tx, toneMapped: false }));
    p.position.set(0, 0.79, s * 0.765);
    p.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(p);
  }
  // light around the ring. It beats once for every thousand hashes
  g.halo = new T.Mesh(
    new T.PlaneGeometry(14, 14),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { a: { value: 0 }, s: { value: 0 }, c: { value: new T.Color('#5dff3a') } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // the bright point runs around the ring, once in a thousand hashes
      fragmentShader: `varying vec2 u;uniform float a,s;uniform vec3 c;void main(){float r=length(u),k=fract(s-atan(u.x,u.y)/6.2832),b=smoothstep(0.,.07,k);
 float o=exp(-abs(r-3.7)*1.5)*smoothstep(7.,5.,r);gl_FragColor=vec4(mix(c,vec3(1.,.86,.45),b*pow(1.-k,6.))*o*a*(.45+1.9*b*pow(1.-k,5.)),1.);}`,
    }),
  );
  g.halo.position.y = y;
  g.halo.renderOrder = 3;
  g.add(g.halo);
  g.position.set(LCP.x, Math.max(0, height(LCP.x, LCP.z)), LCP.z);
  g.rotation.y = LCP.a;
  g.flash = 0;
  g.word = '';
  return g;
}
function longClock() {
  if (HERE.k !== 0 || !land[0] || !window.__server) return;
  LC.g ??= lcBuild();
  if (LC.g.parent !== land[0]) land[0].add(LC.g);
  for (const n of nodes)
    if (!n.dead && Math.hypot(n.x - LCP.x, n.z - LCP.z) < 6.5) {
      n.dead = true;
      plot(n);
    }
  LC.ask = 0;
}
function lcFlash() {
  if (!LC.g) return;
  LC.g.flash = 1;
  const p = LC.g.position;
  burst(V(p.x, p.y + 5.2, p.z), 60, [GR, YE, '#fff'], 10);
  playSound('tower', p);
}
const lcNear = () => (HERE.k === 0 && LC.g && !IN ? Math.hypot(P.p.x - LCP.x, P.p.z - LCP.z) : 99);
/* how far the piece is that is being made */
const lcPart = () => (LC.n % PIECE) / PIECE,
  lcLeft = () => {
    const m = Math.ceil(((1 - lcPart()) * PIECE) / (LC.rate || 1000) / 60);
    return m < 2 ? 'ready in a minute' : `ready in ${m} minutes`;
  },
  lcA = new T.Color('#fff2b8');
/* the ring in every picture: a lamp for ten seconds of the piece, and a point of light that runs around once in a thousand
   hashes. A ring on the ground goes out from it at the same beat */
const lcWave = zone();
let lcBeat = 0;
function lcGlow(dt, d) {
  const g = LC.g,
    s = calm ? 0 : ((LC.n + Math.min(400, LC.acc)) % 1000) / 1000,
    on = lcPart() * 60,
    near = ss(60, 12, d);
  for (let i = 0; i < 60; i++) {
    col.set(i < Math.floor(on) ? '#5fe03a' : i < on ? '#ffd24a' : i % 5 ? '#13261d' : '#2b4a3a');
    const k = (s * 60 - i + 60) % 60;
    if (!calm && k < 16) col.lerp(lcA, (1 - k / 16) ** 2 * 0.95);
    g.lamps.setColorAt(i, col);
  }
  g.lamps.instanceColor.needsUpdate = true;
  lcBeat += (Math.max(0, 1 - s * 1.6) - lcBeat) * Math.min(1, dt * 14);
  const u = g.halo.material.uniforms;
  u.s.value = s;
  u.a.value = (0.1 + 0.16 * lcBeat + g.flash * 0.8) * (0.5 + 0.8 * night) * (0.4 + 0.6 * near);
  if (!calm && near > 0.02 && U.uQ.value > 0) {
    const p = g.position;
    setZone(lcWave, p.x, p.y + 0.3, p.z, 4.6 + s * 4.2, '#7dff52', (1 - s) ** 1.6 * 0.4 * near, { w: 0.1 });
  }
}
/* the words of a new mark rise out of the ring */
let lcF = null;
function lcFloat(a, b) {
  if (!LC.g?.parent || lcNear() > 70) return;
  if (lcF) lcF.t = 0;
  else {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 160;
    const tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    lcF = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
    lcF.scale.set(9.6, 1.5, 1);
    lcF.renderOrder = 5;
    LC.g.add(lcF);
    lcF.t = 0;
  }
  const c = lcF.material.map.image.getContext('2d'),
    line = (s, y, z, f, k) => {
      c.font = f.replace('#', z);
      z = Math.min(z, (z * 990) / c.measureText(s).width);
      c.font = f.replace('#', z);
      c.lineWidth = z / 6;
      c.strokeStyle = '#06120e';
      c.strokeText(s, 512, y);
      c.fillStyle = k;
      c.fillText(s, 512, y);
    };
  c.clearRect(0, 0, 1024, 160);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  line(a, 54, 72, '900 #px "Big Shoulders Display",Impact,sans-serif', '#fff2b8');
  line(b, 126, 44, '700 #px Barlow,sans-serif', '#7dff52');
  lcF.material.map.needsUpdate = true;
  lcF.visible = true;
}
function clockTick(dt) {
  lcWave.visible = false;
  if (lcF?.visible) {
    lcF.t += dt;
    lcF.position.set(0, 9.6 + lcF.t * 0.45, 0);
    lcF.material.opacity = Math.min(1, lcF.t * 3, (7 - lcF.t) * 0.8);
    if (lcF.t > 7) lcF.visible = false;
  }
  const d = lcNear(),
    open = !!$('lcN')?.isConnected && !$('ins').hidden;
  if (!LC.h || (d > 70 && !open)) return;
  LC.acc = Math.min(3000, LC.acc + dt * 1000);
  const k = Math.min(400, Math.floor(LC.acc));
  spinHash(LC.h, k);
  LC.n += k;
  LC.acc -= k;
  if ((LC.ask -= dt) <= 0) {
    LC.ask = LC.rate ? 60 : 21; // the second answer tells how fast it goes
    lcAsk('now').then(clockIn, () => {});
  }
  if (d < 70 && LC.g) lcGlow(dt, d);
  if ((LC.face -= dt) > 0) return;
  LC.face = 0.25;
  const h = w2h(LC.h);
  if (open) {
    put($('lcN'), LC.n.toLocaleString('en'));
    put($('lcH'), h);
    $('lcP').value = lcPart();
    if (LC.pic) drawHash(LC.pic, h);
    lcFacts();
  }
  const g = LC.g;
  if (d > 70 || !g) return;
  for (let i = 0; i < 64; i++) g.dots.setColorAt(i, g.flash > 0 ? col.set(i % 3 ? '#fff6c8' : '#7dff52') : lcColor(parseInt(h[i], 16)));
  g.dots.instanceColor.needsUpdate = true;
  g.flash = Math.max(0, g.flash - 0.3);
  // three lines: the count, the piece that is being made, and by turns the last words
  const c = g.cv.getContext('2d'),
    L = LC.last.slice(0, 5),
    q = L[Math.floor(t / 5) % (L.length || 1)],
    line = (s, y, z, f, k) => {
      c.fillStyle = k;
      c.font = f.replace('#', z);
      z = Math.min(z, (z * 970) / c.measureText(s).width);
      c.font = f.replace('#', z);
      c.fillText(s, 512, y);
    };
  c.fillStyle = '#0b1511';
  c.fillRect(0, 0, 1024, 224);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  line('HASH ' + LC.n.toLocaleString('en'), 48, 74, '900 #px "Big Shoulders Display",Impact,sans-serif', '#7dff52');
  line(
    `Piece ${n1(LC.pieces + 1)}: ${Math.floor(lcPart() * 100)}%, ${lcRate()} hashes a second`,
    114,
    44,
    '700 #px Barlow,sans-serif',
    '#ffd24a',
  );
  line(q ? `${lcSays(q)} ${q.n}, ${lcWhen(q)}` : 'Nobody has left words here yet', 178, 46, '600 #px Barlow,sans-serif', '#f3f1ea');
  g.tx.needsUpdate = true;
}

/* ---------- the page at the clock ---------- */
async function lcPut(x, f, out, b) {
  b.disabled = true;
  put(out, 'Mixing it in.');
  try {
    const r = await lcAsk('put', f ? { f } : { x });
    if (r?.m) {
      LC.mine = Date.now();
      oneMore('mark');
      xp(30);
      entry(`long clock ${num(r.m.i, 0, 1e9)}`);
      save();
      return lcCard(lcMark(r.m));
    }
    put(out, str(r?.err, 160) || 'That did not work.');
  } catch {
    put(out, 'The server does not answer. Try again in a moment.');
  }
  b.disabled = false;
}
/* ten minutes of somebody else's time, made again here. Many can do that at once, and that is the point of the paper */
async function lcCheck(out, bar, b) {
  if (LC.busy) return;
  LC.busy = b.disabled = true;
  try {
    const q = await lcAsk('piece');
    if (!q?.start) return put(out, str(q?.err, 160) || 'That did not work.');
    bar.hidden = false;
    const t0 = performance.now(),
      ev = Array.isArray(q.events) ? q.events : [];
    let h = h2w(q.start),
      n = 0;
    for (const [at1, d] of [...ev, [num(q.steps, 0, 2e6), '']]) {
      while (n < at1) {
        const k = Math.min(12000, at1 - n);
        spinHash(h, k);
        n += k;
        bar.value = n / q.steps;
        put(out, `${n.toLocaleString('en')} of ${q.steps.toLocaleString('en')} hashes`);
        await new Promise(r => setTimeout(r));
      }
      if (d) h = mixIn(h, d);
    }
    const s = ((performance.now() - t0) / 1000).toFixed(1),
      r = await lcAsk('done', { p: q.p, h: w2h(h) });
    if (!r?.ok) return put(out, str(r?.err, 160) || 'That did not work.');
    playSound('goal');
    if (once('lc', 3)) xp(15);
    put(
      out,
      `It is right. The clock needed ten minutes for this piece, and you needed ${s} seconds.${ev.length ? ` ${ev.length} ${ev.length === 1 ? 'mark lies' : 'marks lie'} in it.` : ''}${r.pts ? ' 10 season points.' : ''}`,
    );
  } catch {
    put(out, 'The server does not answer. Try again in a moment.');
  } finally {
    LC.busy = b.disabled = false;
  }
}
function lcFacts() {
  $('lcF')?.replaceChildren(
    kv([
      ['Speed', `${lcRate()} hashes a second`],
      ['Being made now', `Piece ${n1(LC.pieces + 1)}, ${lcLeft()}`],
      ['Finished pieces', n1(LC.pieces)],
      ['Marks of players', n1(LC.marks)],
    ]),
  );
}
function clockSheet() {
  if (!window.__server)
    return sheet('The Long Clock', [
      para('It belongs to the online version: one row of hashes for everybody.'),
      btn('Put messages in order', orderGame, false, 'go'),
    ]);
  LC.ask = LC.face = 0; // the newest count, right now
  LC.pic = hashPic(84);
  const here = HERE.k === 0,
    inp = el('input', { maxLength: 60, placeholder: 'A few words that stay here', ariaLabel: 'Your words', autocomplete: 'off' }),
    file = el('input', { type: 'file', hidden: true }),
    out = el('output', { class: 'fine' }),
    out2 = el('output', { class: 'fine' }),
    bar = el('progress', { max: 1, value: 0, hidden: true }),
    b1 = btn(
      'Put it in',
      () => (inp.value.trim().length < 2 ? put(out, 'Write a few words first.') : lcPut(inp.value, '', out, b1)),
      false,
      'go',
    ),
    b2 = btn('Check ten minutes', () => lcCheck(out2, bar, b2));
  inp.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') b1.click();
  };
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > 5e7) return put(out, 'This file is too big. 50 MB is the most.');
    lcPut(
      '',
      [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join(''),
      out,
      b1,
    );
  };
  sheet('The Long Clock', [
    el(
      'div',
      { class: 'cd lc' },
      el(
        'div',
        { class: 'pnow' },
        LC.pic,
        el('div', {}, el('b', { id: 'lcN' }, LC.n.toLocaleString('en')), el('code', { id: 'lcH' }, LC.h ? w2h(LC.h) : '')),
      ),
      el('progress', { id: 'lcP', max: 1, value: lcPart(), ariaLabel: 'The piece that is being made' }),
      el('div', { id: 'lcF' }),
    ),
    para('Every hash is made from the one before. What you put between two of them has its place in time, and nobody can move it later.'),
    ...(lcToday()
      ? [para('You are in the clock today. Tomorrow you can leave new words.')]
      : here
        ? [
            el('div', { class: 'form' }, inp, b1),
            el(
              'p',
              { class: 'fine' },
              'Everybody can read it, and it stays. Or put in a photo: ',
              el('label', { class: 'lk' }, 'choose a file', file),
              '. It never leaves your device, only its fingerprint does.',
            ),
            out,
          ]
        : [
            para('It stands on Genesis, on the grass in the west of the square. There you can leave a few words in it.'),
            btn('Go there', lcGo, false, 'go'),
          ]),
    ...(LC.last.length
      ? [
          el('h3', {}, 'Recent marks'),
          el(
            'ul',
            { class: 'notes' },
            ...LC.last
              .slice(0, 12)
              .map(m =>
                el(
                  'li',
                  {},
                  el('b', {}, lcSays(m)),
                  ` ${m.n}, block ${m.k}${m.t ? ', ' + lcWhen(m) : ''}. After hash ${m.at.toLocaleString('en')}. `,
                  el('a', { class: 'lk', href: '/clock/' + m.i, target: '_blank', rel: 'noopener' }, 'Check it'),
                ),
              ),
          ),
        ]
      : []),
    el('h3', {}, 'Is it right?'),
    para(
      `Ten minutes of the clock take your device a few seconds to check. ${SE.m?.me.today[3] ? 'You did it today.' : 'The first time each day gives 10 season points.'}`,
    ),
    el('div', { class: 'btns' }, b2),
    bar,
    out2,
    el('h3', {}, 'Play it'),
    para('Messages arrive in the wrong order. Only the hashes know which one was first.'),
    el(
      'div',
      { class: 'btns' },
      btn('Put them in order', orderGame, false, 'go'),
      btn('The four pages', () =>
        paperDone() ? paperSheet() : say('Not found yet', 'They lie on your own block. The first one is where the wind works.', 4),
      ),
    ),
    fineP(
      'It proves the order, not how much time went by: this clock ticks a thousand times a second, a validator hashes as fast as it can. After the paper by Anatoly Yakovenko, 2017.',
    ),
  ]);
}
function lcGo() {
  shutAll();
  if (HERE.k !== 0) go(0);
  setTimeout(() => say('The Long Clock', 'The ring of lights in the west of the square.', 4), HERE.k ? 1500 : 200);
}

/* ---------- the card: I was here, between these two hashes ---------- */
async function lcCard(m) {
  await fonts;
  const W = 1200,
    H = 675,
    c = el('canvas', { width: W, height: H, class: 'lcc', role: 'img', ariaLabel: `${m.n} was here, between two hashes` }),
    x = c.getContext('2d'),
    big = '"Big Shoulders Display",Impact,sans-serif',
    url = `${location.origin}/clock/${m.i}`;
  x.fillStyle = '#06120e';
  x.fillRect(0, 0, W, H);
  const pic = (h, X, Y, s) => {
    for (let i = 0; i < 64; i++) {
      x.fillStyle = '#' + lcColor(parseInt(h[i], 16)).getHexString();
      x.fillRect(X + (i % 8) * s, Y + (i >> 3) * s, s - 4, s - 4);
    }
  };
  pic(m.b, 60, 330, 30);
  pic(m.a, 900, 330, 30);
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#7dff52';
  x.font = `900 60px ${big}`;
  x.fillText('I WAS HERE', 60, 100);
  x.fillStyle = '#f3f1ea';
  // the words, as big as they fit in two lines
  const words = m.f ? 'with a file, and nobody can say it came later' : m.x;
  let z = 92,
    L = [];
  for (; z > 34; z -= 4) {
    x.font = `900 ${z}px ${big}`;
    L = [''];
    for (const w of words.split(' ')) {
      const q = (L.at(-1) + ' ' + w).trim();
      if (x.measureText(q).width > W - 120 && L.at(-1)) L.push(w);
      else L[L.length - 1] = q;
    }
    if (L.length < 3 && L.every(l => x.measureText(l).width <= W - 120)) break;
  }
  L.slice(0, 3).forEach((l, i) => x.fillText(l, 60, 118 + z * (i + 0.95)));
  // the row between the two pictures
  x.strokeStyle = '#7dff52';
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(320, 448);
  x.lineTo(880, 448);
  x.stroke();
  x.fillStyle = '#7dff52';
  x.beginPath();
  x.arc(600, 448, 17, 0, 7);
  x.fill();
  x.textAlign = 'center';
  x.fillStyle = '#f3f1ea';
  x.font = '800 34px Barlow,sans-serif';
  x.fillText(`${m.n}, block ${m.k}`, 600, 408);
  x.font = '600 25px Barlow,sans-serif';
  x.fillText('after hash ' + m.at.toLocaleString('en'), 600, 506);
  x.fillText('and before the next one', 600, 540);
  x.font = '600 24px Barlow,sans-serif';
  x.fillStyle = '#a9c0b0';
  x.textAlign = 'left';
  x.fillText(m.b.slice(0, 16), 60, 602);
  x.textAlign = 'right';
  x.fillText(m.a.slice(0, 16), W - 64, 602);
  x.fillText(url.replace(/^https?:\/\//, ''), W - 64, 648);
  x.textAlign = 'left';
  x.fillStyle = '#7dff52';
  x.fillText('CLASSIC CITY, THE LONG CLOCK', 60, 648);
  const blob = await new Promise(y => c.toBlob(y, 'image/png'));
  const saveIt = () => {
      const a = el('a', { href: URL.createObjectURL(blob), download: `long-clock-${m.i}.png` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    text = m.f ? 'i put a file into the long clock. nobody can say it came later' : `“${m.x}” is in the long clock now`;
  sheet('You are in the clock', [
    c,
    para('Everything after this moment is built on your words. Whoever changes them breaks the row.'),
    el(
      'div',
      { class: 'btns' },
      btn('Save the card', saveIt, false, 'go'),
      btn('Post on X', () =>
        window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener'),
      ),
      btn('Open its page', () => window.open('/clock/' + m.i, '_blank', 'noopener')),
    ),
    fineP('On that page anybody can check it, without the game.'),
  ]);
}
