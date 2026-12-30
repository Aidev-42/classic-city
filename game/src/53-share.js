/* ================= Pictures to share: the city, its name and the proof on one card =================
   A photo, a seal and your numbers all get the same row of buttons. Nothing is sent anywhere by itself: X opens with a text
   that you can change, and the picture waits in the clipboard. */
const homeUrl = k => (window.__server ? `${location.origin}/?visit=${k}` : ''),
  sealLine = () => {
    const s = home() && !CH.own ? mySeal() : null;
    return s?.slot ? `Sealed on Solana Classic in slot ${n1(s.slot)}` : '';
  };
const saveFile = (blob, name) => {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
/* o: { c: the canvas, blob, name, text, url } */
function shareRow(o) {
  const says = el('p', { class: 'fine shN', role: 'status' }),
    file = () => new window.File([o.blob], o.name, { type: o.blob.type }),
    copy = async () => {
      // the clipboard only takes PNG, and a very large one would take seconds
      const k = Math.min(1, 1600 / Math.max(o.c.width, o.c.height)),
        c = el('canvas', { width: Math.round(o.c.width * k), height: Math.round(o.c.height * k) }),
        x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(o.c, 0, 0, c.width, c.height);
      try {
        // Safari wants the promise itself, not what comes out of it
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': new Promise(y => c.toBlob(y, 'image/png')) })]);
        return true;
      } catch {
        return false;
      }
    },
    b = {
      x: btn(
        'Post on X',
        async () => {
          const ok = await copy();
          put(says, ok ? 'The picture is copied. Paste it into your post.' : 'Save the picture, then add it to your post.');
          const u = `https://x.com/intent/post?text=${encodeURIComponent(o.text)}${o.url ? `&url=${encodeURIComponent(o.url)}` : ''}`,
            w = window.open(u, '_blank');
          if (w) w.opener = null;
          else says.append(' ', el('a', { href: u, target: '_blank', rel: 'noopener' }, 'Open X'));
        },
        false,
        'go',
      ),
      c: btn('Copy the picture', async () =>
        put(says, (await copy()) ? 'Copied. You can paste it anywhere.' : 'Copying is not allowed here. Save it instead.'),
      ),
      s: btn('Save', () => (saveFile(o.blob, o.name), put(says, 'Saved in your downloads.'))),
    };
  if (navigator.canShare?.({ files: [file()] }))
    b.o = btn('Share', () => navigator.share({ files: [file()], text: [o.text, o.url].filter(Boolean).join(' ') }).catch(() => {}));
  return el('div', { class: 'shR' }, el('div', { class: 'btns' }, ...Object.values(b)), says);
}

/* ---------- a card: 1200 by 675, the size that X shows whole ---------- */
/* your city from a little above, as it stands right now. Somewhere else it is simply what you see */
function cityView(c, w, h) {
  const p = cam.position.clone(),
    q = cam.quaternion.clone();
  if (home() && G.b.length && !IN) {
    const L = G.b.filter(b => b.id !== 'road'),
      l = L.length ? L : G.b,
      X = l.reduce((s, b) => s + b.x, 0) / l.length,
      Z = l.reduce((s, b) => s + b.z, 0) / l.length,
      far1 = l.map(b => Math.hypot(b.x - X, b.z - Z)).sort((m, n) => m - n)[Math.floor(l.length * 0.8)] || 0,
      r = Math.max(34, Math.min(88, 24 + far1 * 1.5));
    cam.clearViewOffset();
    cam.position.set(X + Math.sin(camA) * r * 0.86, 3 + r * 0.46, Z + Math.cos(camA) * r * 0.86);
    cam.lookAt(X, 2, Z);
    cam.updateMatrixWorld();
  }
  const asp = cam.aspect;
  try {
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    return photoDraw(c, w, h, true);
  } finally {
    cam.aspect = asp;
    cam.updateProjectionMatrix();
    cam.position.copy(p);
    cam.quaternion.copy(q);
    cam.updateMatrixWorld();
  }
}
/* the stamp of a seal as a picture. It is our own drawing, and it comes as data, so nothing is loaded */
const stampPic = print =>
  new Promise(y => {
    const s = stampArt(print).querySelector('svg'),
      i = new window.Image();
    s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    s.setAttribute('width', 460);
    s.setAttribute('height', 460);
    i.onload = () => y(i);
    i.onerror = () => y(null);
    i.src = 'data:image/svg+xml,' + encodeURIComponent(new window.XMLSerializer().serializeToString(s));
  });
const CARDW = 1200,
  CARDH = 675,
  BIGF = '"Big Shoulders Display",Impact,sans-serif';
/* o: { title, lines: [], nums: [[text, number]], print } */
async function makeCard(o) {
  await fonts;
  const c = el('canvas', { width: CARDW, height: CARDH, class: 'lcc', role: 'img', ariaLabel: `${o.title}. ${o.lines.join('. ')}` }),
    x = cityView(c, CARDW, CARDH),
    st = o.print ? await stampPic(o.print) : null,
    fade = (x0, y0, x1, y1, k) => {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(4,14,10,0)');
      g.addColorStop(1, `rgba(4,14,10,${k})`);
      x.fillStyle = g;
      x.fillRect(0, 0, CARDW, CARDH);
    },
    text = (t, X, Y, f, col = '#f3f1ea', most = CARDW - 112) => {
      x.fillStyle = col;
      x.font = f;
      // a long name gets a little narrower, it is never cut
      x.fillText(t, X, Y, most);
    };
  fade(0, 210, 0, CARDH, 0.93);
  x.textBaseline = 'alphabetic';
  if (st) {
    x.save();
    x.translate(CARDW - 176, 196);
    x.rotate(-0.12);
    x.shadowColor = 'rgba(0,0,0,.45)';
    x.shadowBlur = 26;
    x.drawImage(st, -130, -130, 260, 260);
    x.restore();
  }
  let y = CARDH - 40 - o.lines.length * 38 - (o.nums ? 160 : 0);
  text(o.title, 54, y - 6, `900 104px ${BIGF}`, '#fff');
  y += 36;
  if (o.nums) {
    const w = (CARDW - 108) / o.nums.length;
    o.nums.forEach(([t, v], i) => {
      text(v, 56 + i * w, y + 32, `900 60px ${BIGF}`, '#8dff6a', w - 24);
      text(t, 56 + i * w, y + 62, '600 21px Barlow,sans-serif', '#c6d6cb', w - 24);
    });
    y += 160;
  }
  o.lines.forEach((l, i) => text(l, 56, y + i * 38, '600 29px Barlow,sans-serif', i ? '#c6d6cb' : '#f3f1ea', CARDW - 440));
  x.textAlign = 'right';
  text('CLASSIC CITY', CARDW - 54, CARDH - (window.__server ? 74 : 42), `900 40px ${BIGF}`, '#fff');
  if (window.__server) text(location.host, CARDW - 54, CARDH - 42, '600 22px Barlow,sans-serif', '#8dff6a', 420);
  x.textAlign = 'left';
  return { c, blob: await new Promise(q => c.toBlob(q, 'image/jpeg', 0.93)) };
}
const whose = () => `${G.name}'s city, block ${G.k}, ${n1(city.pop)} ${city.pop === 1 ? 'person' : 'people'}`;
/* a page with a card on it. While the picture is drawn, the page says so */
async function cardSheet(h, make, o) {
  sheet(h, [fineP('Drawing the card.')]);
  await new Promise(y => setTimeout(y, 60));
  const r = await make();
  if (!r.blob) return nope('No card this time', 'Try again in a moment.');
  if ($('ins').hidden || $('insH').textContent !== h) return; // closed in the meantime
  sheet(h, [r.c, shareRow({ ...r, ...o })]);
}
const sealCard = (slot, print) =>
  cardSheet(
    'City sealed',
    () =>
      makeCard({
        title: 'CITY SEALED',
        lines: [whose(), `${CH.own ? 'Practice chain' : 'Solana Classic'}, slot ${n1(slot)}`, `Fingerprint ${short(print)}`],
        print,
      }),
    {
      name: `classic-city-seal-${slot}.jpg`,
      text: CH.own ? 'I sealed my city in Classic City' : `My city is sealed on Solana Classic, slot ${n1(slot)}`,
      url: homeUrl(G.k),
    },
  );
function statsCard() {
  const s = myStats();
  return cardSheet(
    'Your card',
    () =>
      makeCard({
        title: G.name.toUpperCase(),
        lines: [whose(), sealLine()].filter(Boolean),
        nums: s.top.map(([a, b]) => [a === 'Marks in the Long Clock' ? 'Long Clock marks' : a, b]),
      }),
    {
      name: `classic-city-${G.k}.jpg`,
      text: `${s.top[0][1]} in Classic City, and ${n1(city.pop)} people live on my block`,
      url: homeUrl(G.k),
    },
  );
}
