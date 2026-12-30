/* ================= Day and night: where the sun and the moon stand =================
   The sun comes up on one side, is high and white at noon, and goes down on the other side, low and golden, with long shadows.
   Then both are dark for a moment, and the moon takes over. So the light never jumps, although there is only one lamp. */
const DN = { up: 1, gold: 0, moon: 0, late: 0, k: 1 },
  MOON = V(-0.8, 0.5, -0.33).normalize(),
  DNS = 110, // how far away the lamp stands
  dayAt = () => PHOTO.ph ?? (phase() + (window.__ph || 0)) % 1; // the camera can choose its own time
U.uGo = { value: 0 }; // golden hour, 0 to 1
U.uLa = { value: 0 }; // how late it is: one light after the other goes out behind the windows
function dayNight(out) {
  const p = dayAt();
  // the day begins in the middle of dawn and ends in the middle of dusk. A photo by day at midnight gets the light of the morning
  let x = (((p + 0.055) % 1) + 1) % 1;
  x = x > 0.725 ? (mix < 0.5 ? 0.24 : 1) : x / 0.725;
  const h = Math.sin(Math.PI * x);
  DN.up = h;
  DN.moon = mix > 0.62 ? 1 : 0;
  DN.gold = (1 - ss(0.22, 0.72, h)) * (1 - ss(0.5, 0.9, mix));
  DN.late = ss(0.74, 0.9, p) * mix;
  // each of the two is dark when they change places
  DN.k = DN.moon ? ss(0.62, 0.98, mix) : (1 - ss(0.02, 0.62, mix)) * (0.6 + 0.4 * ss(0, 0.5, h));
  U.uGo.value = DN.gold;
  U.uLa.value = DN.late;
  if (DN.moon) return out.copy(MOON);
  const e = 0.44 + 0.54 * h, // 25 degrees at the edges of the day, 56 at noon
    a = 1.15 - 2.05 * x; // from the right to the left, always a little in front of the houses
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
}
/* the colour and the strength of that light. It is called after the weather has been worked out */
const goldA = new T.Color('#ffac5c'),
  noonA = new T.Color('#ffe9cb'),
  moonA = new T.Color('#9fbcf2');
function dayLamp(l) {
  if (DN.moon) l.color.copy(moonA);
  else l.color.copy(noonA).lerp(goldA, DN.gold);
  l.intensity = (DN.moon ? LOOK[1].si : LOOK[0].si * (1 + 0.55 * DN.gold)) * DN.k;
}
/* how much of the light hangs in the air: a lot in the first and the last hour and in mist, a little in the middle of the day,
   and a breath of it under the moon. Heavy clouds leave nothing over */
function rayPower() {
  const sun1 = Math.max(0, 1 - Math.max(0, WX.cloud - 0.25) * (WX.fog > 0.5 && WX.rain < 0.1 ? 0.45 : 1.25)),
    air1 = DN.moon ? 0.1 + 0.16 * Math.min(1, WX.fog) : 0.16 + 0.7 * DN.gold + 0.55 * Math.min(1, WX.fog);
  return air1 * sun1 * DN.k * (DN.moon ? 1.1 : 1.5);
}
