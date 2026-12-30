/* ================= Easier to see, easier to bear =================
   Text size, stronger contrast, colours that everybody can tell apart, less motion, fewer effects.
   The page does its part with classes on the body, the world asks OKC and BADC for its colours. */
const EASE = { t: 0, hc: 0, cb: 0, lm: null, fx: 0 }, // text size, contrast, safe colours, less motion (null: as the device says), fewer effects
  sysCalm = matchMedia('(prefers-reduced-motion:reduce)');
for (const k in EASE) SET[k] ??= EASE[k];
/* green and red look alike to one man in twelve. Blue and orange do not */
const OKC = () => (SET.cb ? '#5db4ff' : '#4ae220'),
  BADC = () => (SET.cb ? '#ff9a1f' : '#ff2742');
function applyEase() {
  calm = SET.lm === null ? sysCalm.matches : !!SET.lm;
  const c = document.body.classList;
  c.toggle('t1', SET.t === 1);
  c.toggle('t2', SET.t === 2);
  c.toggle('hc', !!SET.hc);
  c.toggle('cb', !!SET.cb);
  c.toggle('still', calm);
  // the pillar, the ring and the arrow that show where to go
  const k = SET.cb ? [0.3, 0.85, 2.2] : [0.25, 1.5, 0.15];
  mark.children.forEach((m, i) => (m.material.uniforms?.k.value ?? m.material.color).setRGB(...k).multiplyScalar(i === 1 ? 1.6 : 0.95));
  arrow.material.color.setRGB(...(SET.cb ? [0.03, 0.3, 0.95] : ARROW0));
  arrowR.material.color.setRGB(...(SET.cb ? [0.98, 0.25, 0.01] : [0.95, 0.008, 0.02]));
}
const ARROW0 = arrow.material.color.toArray();
sysCalm.addEventListener?.('change', applyEase);
applyEase();
/* the part of the settings page */
function easeRows() {
  const pick = (n, x, L, is, f) =>
      el(
        'div',
        { class: 'pk' },
        el('span', {}, n, el('small', {}, x)),
        el(
          'div',
          { class: 'sw', role: 'group', 'aria-label': n },
          ...L.map(([l, v]) => {
            const b = btn(
              l,
              () => {
                f(v);
                saveSet();
                applyEase();
                setPicture();
                settingsSheet();
              },
              false,
              is(v) ? 'on' : '',
            );
            b.setAttribute('aria-pressed', String(is(v)));
            return b;
          }),
        ),
      ),
    onOff = (n, x, k, now1) =>
      pick(
        n,
        x,
        [
          ['Off', 0],
          ['On', 1],
        ],
        v => v === (now1 ? now1() : SET[k]),
        v => (SET[k] = v),
      );
  return [
    el('h3', {}, 'Easier to see'),
    pick(
      'Text size',
      'Buttons and pages',
      [
        ['Normal', 0],
        ['Large', 1],
        ['Very large', 2],
      ],
      v => v === SET.t,
      v => (SET.t = v),
    ),
    onOff('Strong contrast', 'Brighter text, darker pages', 'hc'),
    onOff('Safe colors', 'Blue and orange in place of green and red', 'cb'),
    onOff('Less motion', 'No shaking, no flashes, nothing that slides', 'lm', () => (calm ? 1 : 0)),
    onOff('Fewer effects', 'No glow, few particles', 'fx'),
  ];
}
