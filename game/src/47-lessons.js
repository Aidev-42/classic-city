/* ================= The first minutes: six short lessons =================
   The first three you learn by doing them. The other three are one card each, and go on by themselves. */
const LESSONS = [
    ['Walk', () => (touch ? 'Drag anywhere to walk' : 'Walk with WASD or the arrow keys'), () => 'Follow the green arrow to a tree.'],
    [
      'Gather',
      () => (G.res.wood < 10 ? 'Stand next to a tree' : 'Now stand next to a rock'),
      () => `You ${G.res.wood < 10 ? 'chop it' : 'break it'} by yourself. Your first House needs 10 wood and 4 stone.`,
    ],
    [
      'Build',
      () => (touch ? 'Tap the green button to build a House' : 'Press E to build a House'),
      () => 'It goes up right here. Later you choose what and where with the Build button.',
    ],
    [
      'Block',
      () => `This is block ${G.k}, and it is yours`,
      () => 'Every player has one block. All blocks in a row are the chain. The road leads through a big link to the next one.',
    ],
    [
      'Nodes',
      () => 'Nodes keep your city connected',
      () => 'Later you build an RPC node. It takes in what your people send. When it turns red, stand next to it and it starts again.',
    ],
    [
      'Tower',
      () => 'All players build the Tower of Days',
      () => `Every day it needs one thing for one more floor. ${orderLine()} When you have some, press Contribute.`,
    ],
  ],
  LSN = { t: 0, len: 15, wait: 4, i: -1, was: 0, idle: 0, ok: 0 },
  /* when nothing happens for a while: the same thing in other words */
  STUCK = [
    () =>
      touch
        ? 'Put a finger on the ground, hold it there and pull. You walk the way you pull.'
        : 'Click on the game once. Then hold down W, A, S or D.',
    () => {
      const n = nearest(G.res.wood < 10 ? 'wood' : 'stone');
      return n
        ? `The arrow points at the closest one, ${Math.round(Math.hypot(n.x - P.p.x, n.z - P.p.z))} m away. Go right up to it and wait there.`
        : 'Follow the green arrow, go right up to it and wait there.';
    },
    () => (touch ? 'The big green button is in the lower right corner.' : 'Press the E key, or click the green button.'),
  ];
/* which lesson is on: 0 to 5, or -1 when there is none */
const lessonNow = () => {
  if (G.tu >= 6 || (G.step > 3 && G.tu < 3 && G.b.length > 2)) return -1;
  if (G.step < 3) return !G.b.length && home() ? (G.tu < 1 ? 0 : lack(TYPE.house.c) ? 1 : 2) : -1;
  return postNew() || LSN.wait > 0 || !G.nq || IN || RC.on || place1 ? -1 : Math.max(3, G.tu);
};
function lessonTick(dt) {
  // every finished lesson gets a tick, a sound and a sparkle
  const i = lessonNow(),
    bar = i < 0 ? 0 : P.ph + G.res.wood + G.res.stone;
  if (i !== LSN.i) {
    if (i > LSN.i && LSN.i >= 0 && LSN.i < 3 && !paused) {
      LSN.ok = 1.6;
      playSound('goal');
      craftFx(P.p);
    }
    LSN.i = i;
    LSN.idle = 0;
  } else if (i === 0 || i === 2 || (i === 1 && bar - LSN.was < 14)) LSN.idle += dt;
  if (i === 1 && G.res.wood + G.res.stone !== LSN.got) {
    LSN.got = G.res.wood + G.res.stone;
    LSN.was = bar;
    LSN.idle = 0;
  }
  if (LSN.ok > 0) LSN.ok -= dt;
  if (G.tu >= 6 || paused) return;
  if (G.tu < 1 && P.ph > 6) G.tu = 1;
  if (G.step < 3) return;
  if (LSN.wait > 0) return void (LSN.wait -= dt);
  if (lessonNow() < 3) return;
  if ((LSN.t += dt) > LSN.len) nextLesson();
}
function nextLesson(all) {
  LSN.t = 0;
  G.tu = all ? 6 : Math.max(3, G.tu) + 1;
  gT = 0;
  tone(all ? 300 : 620, 0.09, 'triangle', 0.06);
  save();
  document.activeElement?.blur();
}
/* what the box on top says while a lesson is on. The arrow keeps pointing at what comes next */
function lessonGoal() {
  const i = lessonNow();
  if (i < 0) return null;
  const L = LESSONS[i],
    g = i > 2 ? STEPS[Math.min(G.step, LAST)][1]() : i === 2 ? firstHouse() || {} : { at: nearest(G.res.wood < 10 ? 'wood' : 'stone') };
  return {
    ...g,
    s: L[1](),
    d: LSN.idle > (i === 1 ? 14 : 9) && STUCK[i] ? STUCK[i]() : L[2](),
    btn: i > 2 ? null : g.btn,
    n: i,
    bar:
      i > 2 ? LSN.t / LSN.len : i === 1 ? (Math.min(10, G.res.wood) + Math.min(4, G.res.stone)) / 14 : i === 0 ? Math.min(1, P.ph / 6) : 0,
  };
}
/* all six again, whenever you want */
function lessonSheet() {
  sheet('How to play', [
    ...LESSONS.map(([n, a, b], i) => el('div', { class: 'cd les' }, el('b', {}, `${i + 1}. ${a()}`), el('em', {}, b()))),
    el(
      'p',
      { class: 'fine' },
      touch
        ? 'Two fingers turn and zoom the view.'
        : 'Space jumps. The right mouse button turns the view, the wheel zooms. Enter opens the chat.',
    ),
  ]);
}
$('goN').onclick = () => nextLesson();
$('goS').onclick = () => nextLesson(true);
$('how').onclick = lessonSheet;
