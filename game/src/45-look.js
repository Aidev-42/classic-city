/* ================= Look ================= */
let dressing = false,
  wasLook = '';
function dress() {
  if (!play) return;
  if (IN) closeRoom();
  if (place1) endPlace();
  shutAll();
  halt();
  dressing = true;
  wasLook = JSON.stringify(G.look);
  $('lk').hidden = false;
  $('nm').value = G.name;
  drawLook();
}
function drawLook() {
  const lv = level();
  $('lkB').replaceChildren(
    ...LK.map((q, i) =>
      el(
        'div',
        { class: 'lr' },
        el('span', {}, q.k),
        el(
          'div',
          { class: 'sw' },
          ...(q.c || q.o).map((c, j) => {
            const need = q.l?.[j] || 0,
              lock = need < 0 ? !G.cape : lv < need,
              b = el(
                'button',
                {
                  class: (q.c && c !== 'none' ? 'co ' : '') + (G.look[i] === j ? 'on' : ''),
                  disabled: lock,
                  onclick: () => {
                    G.look[i] = j;
                    wear();
                    drawLook();
                  },
                },
                q.c ? (c === 'none' ? 'None' : '') : lock ? `${c}, ${need < 0 ? 'cluster restart' : 'level ' + need}` : c,
              );
            if (q.c && c !== 'none') b.style.background = c;
            b.ariaLabel = `${q.k} ${q.c ? j + 1 : c}`;
            return b;
          }),
        ),
      ),
    ),
  );
  put($('lkL'), `Level ${lv}. ${Math.max(0, Math.ceil(XPn(lv + 1) - G.xp))} points to the next one.`);
}
$('lB').onclick = dress;
$('lkX').onclick = () => {
  const n = noLinks(str($('nm').value, 16)).trim();
  if (n) G.name = n;
  shutAll();
  save();
  publish();
  N.pr?.();
  wave(true);
};
$('lkR').onclick = () => {
  G.look = LK.map((q, i) => {
    const n = (q.c || q.o).length;
    for (;;) {
      const j = (Math.random() * n) | 0,
        k = q.l?.[j] || 0;
      if (k <= level() && k >= 0) return j;
    }
  });
  wear();
  drawLook();
};
$('ch').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    chat($('ch').value);
    $('ch').value = '';
    $('ch').blur();
  }
  if (e.key === 'Escape') $('ch').blur();
});
// on a phone the gestures have a sheet of their own
$('gB').onclick = () =>
  sheet('Moves', [
    para('Wave, dance, or sit down for a while. Everybody here sees it.'),
    el(
      'div',
      { class: 'two' },
      ...Object.keys(GEST)
        .map(x => btn(x, () => (shutAll(), chat(x), gesture(GEST[x]))))
        .concat(MOVES1.map(([x, k]) => btn(x, () => (shutAll(), gesture(k))))),
    ),
  ]);
$('emo').append(
  ...EMO.map(x =>
    btn(x, e => {
      chat(x);
      gesture(GEST[x]);
      e.currentTarget.blur();
    }),
  ),
  ...MOVES1.map(([x, k]) =>
    btn(x, e => {
      gesture(k);
      e.currentTarget.blur();
    }),
  ),
);
