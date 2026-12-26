/* ================= Never stuck: a button when you push and nothing moves, and a way back that always works ================= */
const UN = { x: 0, z: 0, t: 0, until: 0 };
function unstuckTick(dt, m) {
  const b = $('unstk');
  if (m > 0.3 && !RC.on && !going && Math.hypot(P.p.x - UN.x, P.p.z - UN.z) < 0.5) {
    if ((UN.t += dt) > 3.5) UN.until = t + 6;
  } else if (m > 0.3 || UN.t > 0) {
    UN.t = 0;
    UN.x = P.p.x;
    UN.z = P.p.z;
  }
  const on = t < UN.until && !IN && !place1;
  if (b.hidden === on) b.hidden = !on;
}
/* to the square of the block you are on, whatever is going on right now */
function toSquare() {
  shutAll();
  UN.until = UN.t = 0;
  try {
    if (IN) closeRoom();
    if (RC.on) raceEnd('You left the race.');
    if (place1) endPlace();
  } catch (e) {
    console.error(e);
  }
  going = false; // a journey that never arrived must not hold you
  SIT = null;
  if (P.hold) letGo();
  go(HERE.k, 0, true);
  if (HERE.k && at(0, 2)) for (let i = 9; i < 60 && boxHit(0, i, 0.8); i++) P.p.z = i + 1;
  P.p.y = Math.max(0, height(P.p.x, P.p.z));
  P.stun = 0;
  look.copy(P.p);
  save();
  say('Back on the square', 'Nothing is lost.', 2.6);
}
$('unstk').onclick = toSquare;
/* whether the others have your city as it is now */
const savedLine = () => {
  if (!window.__server) return 'Saved in this browser.';
  if (publish.e) return `Not saved with the others: ${publish.e}. It is saved in this browser.`;
  if (!publish.at) return N.db ? 'Not sent to the others yet.' : 'No connection to the others. Your city is saved in this browser.';
  return `Saved with the others ${agoS((Date.now() - publish.at) / 1000)}.`;
};
