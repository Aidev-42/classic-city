// The page of a mark in the Long Clock: makes the hashes again, here in your browser. It believes nothing that it can work out.
(() => {
  const $ = i => document.getElementById(i),
    go = $('go');
  if (!go) return;
  const K = new Int32Array(64),
    H = new Int32Array(8),
    W = new Int32Array(64);
  // the constants of SHA-256: the first bits of the roots of the first primes
  for (let n = 2, i = 0; i < 64; n++) {
    let p = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) p = false;
    if (!p) continue;
    const bits = x => ((x - Math.floor(x)) * 4294967296) | 0;
    if (i < 8) H[i] = bits(Math.sqrt(n));
    K[i++] = bits(Math.cbrt(n));
  }
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  /* the hash of a hash: 32 bytes in, 32 bytes out */
  function step(h) {
    for (let i = 0; i < 8; i++) W[i] = h[i];
    W[8] = 0x80000000 | 0;
    for (let i = 9; i < 15; i++) W[i] = 0;
    W[15] = 256;
    for (let i = 16; i < 64; i++) {
      const a = W[i - 15],
        b = W[i - 2];
      W[i] = (W[i - 16] + W[i - 7] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + (rr(b, 17) ^ rr(b, 19) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, j] = H;
    for (let i = 0; i < 64; i++) {
      const u = (j + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0,
        v = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      j = g;
      g = f;
      f = e;
      e = (d + u) | 0;
      d = c;
      c = b;
      b = a;
      a = (u + v) | 0;
    }
    h[0] = H[0] + a;
    h[1] = H[1] + b;
    h[2] = H[2] + c;
    h[3] = H[3] + d;
    h[4] = H[4] + e;
    h[5] = H[5] + f;
    h[6] = H[6] + g;
    h[7] = H[7] + j;
  }
  const words = s => Int32Array.from(s.match(/.{8}/g), v => parseInt(v, 16) | 0),
    hex = w => Array.from(w, v => (v >>> 0).toString(16).padStart(8, '0')).join(''),
    sha = async data => {
      const d = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      return Array.from(d, v => v.toString(16).padStart(2, '0')).join('');
    },
    mix = (h, d) => sha(new TextEncoder().encode(h + '|' + d)),
    breathe = () => new Promise(r => setTimeout(r));
  const say = (t, ok) => {
    $('out').textContent = t;
    $('out').style.color = ok ? '#7dff52' : '#ffb3a6';
  };
  go.onclick = async () => {
    go.disabled = true;
    try {
      const { p, b, d, a } = go.dataset;
      if ((await mix(b, d)) !== a) return say('It does not fit. The mark and the hashes around it do not belong together.');
      if (!p) return say('The mark fits between the two hashes. Come back in a few minutes for the whole piece.', true);
      const q = await (await fetch(`/clock/piece/${p}.json`)).json(),
        bar = $('bar'),
        t0 = performance.now();
      if (!q.events.some(e => e[1] === d)) return say('It does not fit. The mark is not in this piece.');
      bar.hidden = false;
      let h = words(q.start),
        n = 0;
      for (const [at, print] of [...q.events, [q.steps, '']]) {
        while (n < at) {
          for (const end = Math.min(at, n + 15000); n < end; n++) step(h);
          bar.value = n / q.steps;
          await breathe();
        }
        if (print) h = words(await mix(hex(h), print));
      }
      say(
        hex(h) === q.end
          ? `It fits. Ten minutes of the clock, ${q.steps.toLocaleString('en')} hashes, made again in ${((performance.now() - t0) / 1000).toFixed(1)} seconds.`
          : 'It does not fit. Somebody changed something afterwards.',
        hex(h) === q.end,
      );
    } catch {
      say('That did not work. Try again in a moment.');
    } finally {
      go.disabled = false;
    }
  };
  if ($('file'))
    $('file').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      const ok = (await sha(await f.arrayBuffer())) === e.target.dataset.f;
      $('fout').textContent = ok ? 'Yes, this is the file. Not one byte is different.' : 'No, this is another file, or it was changed.';
      $('fout').style.color = ok ? '#7dff52' : '#ffb3a6';
    };
})();
