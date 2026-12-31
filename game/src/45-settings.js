/* ================= Settings: sound and picture, kept on this device ================= */
const PIC0 = { ql },
  WEAK = (() => {
    // the name of the graphics card says a lot about what it can do
    const g = ren.getContext(),
      x = g.getExtension('WEBGL_debug_renderer_info'),
      n = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
    return /swiftshader|llvmpipe|basic render|intel.{0,20}(hd|uhd) graphics|mali-[4t]|adreno \(tm\) [2-5]/i.test(n);
  })();
function shadowSize(n) {
  if (sun.shadow.mapSize.x === n) return;
  sun.shadow.mapSize.set(n, n);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
}
/* What each step means:
          picture size    shadows              shade in corners   glow   mirrors in water   rooms behind windows   grass        particles
   Low    0.7             1024, every 3rd      no                 no     no                 no                     a third      very few
   Medium 1               1024, soft           no                 no     no                 yes                    two thirds   half
   High   up to the screen 2048, by distance   yes                yes    yes                yes                    all
   Ultra  above the screen 4096, by distance   stronger           more   yes                yes                    all
   High and Ultra also have rays of light in the air, and FXAA on top of the four samples for each pixel. Medium has two
   samples and Low none. The focus of a photo is for High and Ultra too.
   How far things go before they get simpler, in metres (07-far-trees.js):
          light copies   one card for a tree   grass and flowers of a house   short grass around you
   Low    26             46                    26                             none
   Medium 34             66                    48                             half
   High   46             92                    84                             all
   Ultra  62             128                   130                            all */
const PICS = {
  low: {
    px: 0.7,
    map: 1024,
    soft: 2.4,
    every: 3,
    ao: false,
    glow: false,
    mir: false,
    q: 0,
    air: 0.35,
    grass: 0.35,
    more: 1,
    ed: 0,
    bits: 0.12,
  },
  medium: {
    px: 1,
    map: 1024,
    soft: 2.4,
    every: 1,
    ao: false,
    glow: false,
    mir: false,
    q: 1,
    air: 0.7,
    grass: 0.65,
    more: 1,
    ed: 2,
    bits: 0.5,
  },
  high: { px: 9, map: 2048, soft: 12.4, every: 1, ao: true, glow: true, mir: true, q: 2, air: 1, grass: 1, more: 1, ed: 4, bits: 1 },
  ultra: { px: 9, map: 4096, soft: 12.4, every: 1, ao: true, glow: true, mir: true, q: 2, air: 1, grass: 1, more: 1.3, ed: 4, bits: 1 },
};
/* Auto starts in the middle on phones and simple graphics cards, and high on everything else. Then it watches the speed */
const autoPic = () => (touch || WEAK ? 'medium' : 'high');
function setPicture() {
  const auto = SET.q === 'auto',
    p = PICS[auto ? autoPic() : SET.q],
    i = QL.findIndex(x => x <= p.px);
  ql = auto ? Math.max(i, PIC0.ql) : i < 0 ? QL.length - 1 : i;
  aoOn = p.ao;
  bloom = p.glow;
  mirror = p.mir;
  rays = p.q > 1 && !SET.fx;
  fxaa = p.q > 1;
  shEvery = p.every;
  airF = p.air;
  grassF = p.grass;
  more = touch ? 1 : p.more;
  edges = touch ? Math.min(2, p.ed) : p.ed;
  PT.amount = p.bits;
  if (SET.fx) {
    bloom = false;
    PT.amount = Math.min(0.12, p.bits);
    airF = Math.min(0.3, airF);
  }
  PT.max = Math.round(PTMAX * (0.1 + 0.9 * PT.amount));
  PT.n = Math.min(PT.n, PT.max);
  U.uQ.value = p.q;
  bodyPic(p.q);
  sun.shadow.radius = p.soft;
  shadowSize(p.map);
  sun.castShadow = true;
  slow = cnt = good = 0;
  nsD = true; // the grass is counted anew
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
  };
  sheet('Settings', [
    el('h3', {}, 'Sound'),
    line('Volume', 'v', 'Everything'),
    line('Effects', 'f', 'Tools, buildings, engines, steps. You hear where they come from'),
    line('Nature', 'a', 'Birds, crickets, water, wind, rain and thunder'),
    line('Music', 'm', 'Changes when it gets dark'),
    btn(SET.x || !SET.v ? 'Sound is off. Turn it on (N)' : 'Mute all sound (N)', () => {
      mute();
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
        ['ultra', 'Ultra'],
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
        low: 'Simple shadows, calm water and no effects. For old phones and laptops.',
        medium: 'A sharp picture with waves and foam, without the most expensive effects.',
        high: 'Soft shadows, shade in every corner, a soft glow around lights, short grass at your feet, and water that mirrors the city.',
        ultra: 'The sharpest shadows and the smoothest edges. It needs a strong graphics card.',
      }[SET.q],
    ),
    ...easeRows(),
    fineP('These settings stay on this device.'),
  ]);
}
/* the button on the screen shows when the sound is off */
const muteSign = () => {
  $('setB').classList.toggle('off', !!SET.x || !SET.v);
};
muteSign();
$('snd').onclick = $('setB').onclick = settingsSheet;
/* ---------- the third button on a phone: everything that is not needed all the time ---------- */
$('moB').onclick = () => {
  const go1 = f => () => (shutAll(), f());
  sheet('More', [
    el(
      'div',
      { class: 'more' },
      ...[
        W < 821 && ['Proof of History', () => social('real')],
        has('workshop') && ['Craft', () => menu('craft'), 'cB'],
        has('amm') && ['Trade', () => menu('trade'), 'tB'],
        G.step > 3 && ['Goals', goalsSheet],
        home() && G.b.length > 0 && ['City accounts', () => booksSheet()],
        ['Leaderboard', () => social('rank')],
        G.step > 3 && ['Your stats', statsSheet],
        ['Chat', () => $('gB').onclick()],
        ['Your look', dress],
        ['Map', bigMap],
        ['Projects', districtSheet],
        ['Change the view', nextView],
        ['Take a photo', photoOn],
        ['Hide all buttons', () => (shutAll(), bare(true))],
        ['Settings', settingsSheet],
        ['How to play', () => $('how').onclick()],
      ]
        .filter(Boolean)
        .map(([n, f, k]) => btn(n, go1(f), false, k && G0?.btn === k ? 'go' : '')),
    ),
  ]);
};
