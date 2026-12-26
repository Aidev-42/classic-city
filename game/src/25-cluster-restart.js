/* ================= Every fifteen minutes the whole cluster stops =================
   On Genesis all players bring it back together. As on the real network, 80% of the stake has to return. */
const wb = { id: 0, my: 0, at: -1, k: 0, t0: 0 },
  WBP = 900000,
  WBL = 300000,
  wbNow = () => Math.floor(Date.now() / WBP) + 1,
  wbLeft = () => WBL - (Date.now() % WBP),
  wbMask = () => N.peers.reduce((a, p) => a | (p.presence.w?.e === wb.id ? num(p.presence.w.d, 0, 31) | 0 : 0), wb.my),
  bits = m => [0, 1, 2, 3, 4].filter(i => (m >> i) & 1).length;
const PYL = [0, 1, 2, 3, 4].map(i => {
  const a = i * 1.2566 + 0.5;
  return V(Math.cos(a) * 23, 0, Math.sin(a) * 23);
});
function clusterRestart(dt) {
  const on = HERE.k === 0 && G.step > 11 && wbLeft() > 0 && G.wb !== wbNow();
  if (on && !wb.id && wipe >= 1) {
    Object.assign(wb, { id: wbNow(), my: 0, at: -1, k: 0, t0: t });
    tone(200, 0.9, 'sawtooth', 0.05, 0, 60);
  }
  if (!wb.id) return;
  const m = wbMask();
  if (bits(m) >= 4) {
    const mine = wb.my > 0;
    G.wb = wb.id;
    wb.id = 0;
    for (const p of PYL) burst(V(p.x, 4, p.z), 30, [GR, CY, YE, '#fff'], 11);
    if (mine) {
      const g = grant(80, 'for the cluster restart');
      G.cape = 1;
      xp(80);
      entry('cluster restart');
      say('The cluster is running', `80% of the stake is back. ${g} SOLC and the light cape are yours.`, 5);
    } else say('The cluster is running', 'Help next time to share the reward.', 4);
    sfx.build();
    save();
    return;
  }
  if (HERE.k !== 0 || wbLeft() <= 0) {
    wb.id = 0;
    return;
  }
  let at = -1;
  PYL.forEach((p, i) => {
    if (!((m >> i) & 1) && Math.hypot(p.x - P.p.x, p.z - P.p.z) < 4.2) at = i;
  });
  if (at !== wb.at) {
    wb.at = at;
    wb.k = 0;
  } else if (at >= 0 && (wb.k += dt) > 2.2) {
    wb.my |= 1 << at;
    wb.at = -1;
    wb.k = 0;
    wave(true);
    sfx.build();
    burst(V(PYL[at].x, 4, PYL[at].z), 30, [GR, '#fff'], 9);
    wakeUp(PYL[at].x, Math.max(0, height(PYL[at].x, PYL[at].z)), PYL[at].z, 9);
  }
}
