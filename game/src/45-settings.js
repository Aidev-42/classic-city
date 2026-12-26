/* ================= Settings: sound and picture, kept on this device ================= */
const PIC0 = { map: sun.shadow.mapSize.x, ao: aoOn, ql };
function shadowSize(n) {
  if (sun.shadow.mapSize.x === n) return;
  sun.shadow.mapSize.set(n, n);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
}
/* low is for old phones and laptops, high is for a good graphics card. Auto looks at how fast the pictures come */
function setPicture() {
  const q = SET.q,
    at = v => {
      const i = QL.findIndex(x => x <= v);
      return i < 0 ? QL.length - 1 : i;
    };
  if (q === 'low') {
    ql = at(0.7);
    aoOn = bloom = false;
    shEvery = 2;
    airF = 0.35;
    shadowSize(1024);
  } else if (q === 'medium') {
    ql = at(1);
    aoOn = false;
    bloom = true;
    shEvery = 1;
    airF = 0.7;
    shadowSize(1024);
  } else {
    ql = q === 'high' ? 0 : PIC0.ql;
    aoOn = q === 'high' || PIC0.ao;
    bloom = true;
    shEvery = 1;
    airF = 1;
    shadowSize(PIC0.map);
  }
  sun.castShadow = true;
  slow = cnt = good = 0;
  targets();
}
function settingsSheet() {
  const line = (n, k, x) => {
      const o = el('b', {}, `${Math.round(SET[k] * 100)}%`),
        i = el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(SET[k] * 100), 'aria-label': n });
      i.oninput = () => {
        SET[k] = +i.value / 100;
        put(o, i.value === '0' ? 'Off' : `${i.value}%`);
        saveSet();
      };
      i.onchange = () => sfx.coin(2);
      return el('label', { class: 'sl' }, el('span', {}, n, el('small', {}, x)), i, o);
    },
    was = SET.v || 0.8;
  sheet('Settings', [
    el('h3', {}, 'Sound'),
    line('Volume', 'v', 'Everything'),
    line('Effects', 'f', 'Tools, buildings, engines, steps'),
    line('Nature', 'a', 'Birds by day, crickets at night, wind and water'),
    line('Music', 'm', 'Changes when it gets dark'),
    btn(SET.v ? 'Turn all sound off' : 'Turn sound on', () => {
      SET.v = SET.v ? 0 : was;
      saveSet();
      settingsSheet();
    }),
    el('h3', {}, 'Picture'),
    el(
      'div',
      { class: 'sw' },
      ...[
        ['auto', 'Auto'],
        ['low', 'Low'],
        ['medium', 'Medium'],
        ['high', 'High'],
      ].map(([k, n]) =>
        btn(
          n,
          () => {
            SET.q = k;
            saveSet();
            setPicture();
            settingsSheet();
          },
          false,
          SET.q === k ? 'on' : '',
        ),
      ),
    ),
    fineP(
      {
        auto: 'Auto keeps the game fluid. It lowers the detail when your device is busy.',
        low: 'Less detail, and the least work for your device.',
        medium: 'A sharp picture without the most expensive effects.',
        high: 'All effects, all the time. It needs a good graphics card.',
      }[SET.q],
    ),
    fineP('These settings stay on this device.'),
  ]);
}
$('snd').onclick = $('setB').onclick = settingsSheet;
/* ---------- the third button on a phone: everything that is not needed all the time ---------- */
$('moB').onclick = () => {
  const go1 = f => () => (shutAll(), f());
  sheet('More', [
    el(
      'div',
      { class: 'more' },
      ...[
        has('workshop') && ['Craft', () => menu('craft'), 'cB'],
        has('amm') && ['Trade', () => menu('trade'), 'tB'],
        G.step > 3 && ['Goals', goalsSheet],
        ['Chat', () => $('gB').onclick()],
        ['Your look', dress],
        ['Map', bigMap],
        ['Change the view', nextView],
        ['Take a photo', photoOn],
        ['Settings', settingsSheet],
        ['How to play', () => $('how').onclick()],
      ]
        .filter(Boolean)
        .map(([n, f, k]) => btn(n, go1(f), false, k && G0?.btn === k ? 'go' : '')),
    ),
  ]);
};
