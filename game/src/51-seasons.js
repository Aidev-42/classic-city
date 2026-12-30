/* ================= The colours of the week =================
   Every season lasts a week, for everybody at the same time, and the leaves and the grass follow it a little. In the first
   twelve hours the old colours go over into the new ones, so nobody ever sees them change. */
const TINTS = [
    // name, colour of the leaves, how much of it
    ['Spring', [1.0, 1.2, 0.66], 0.5],
    ['Summer', [0.8, 1.1, 0.72], 0.45],
    ['Autumn', [1.62, 0.92, 0.36], 0.76],
    ['Winter', [0.95, 1.03, 1.1], 0.62],
  ],
  // where the plants have a strong colour of their own, or are white, there is little left to change
  TINTB = { Meadow: 1, Autumn: 0.3, Blossom: 0.25, Desert: 0.3, Ashland: 0.15, Snowfield: 0 },
  weekTint = w => TINTS[((w % 4) + 4) % 4],
  weekColors = () => weekTint(weekNow())[0];
let tintT = 0;
function seasonColors(dt) {
  if ((tintT -= dt) > 0) return;
  tintT = 2;
  const w = window.__week ?? Date.now() / WEEK,
    a = weekTint(Math.floor(w) - 1),
    b = weekTint(Math.floor(w)),
    u = ss(0, 1 / 14, w - Math.floor(w)),
    k = TINTB[F?.b.n] ?? 0,
    m = i => a[1][i] + (b[1][i] - a[1][i]) * u;
  U.uSe.value.set(m(0), m(1), m(2), (a[2] + (b[2] - a[2]) * u) * k);
}
