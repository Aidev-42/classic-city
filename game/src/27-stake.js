/* ================= Stake: with your own validators, or with somebody else's ================= */
const allStaked = () => others().reduce((a, p) => a + p.sk, 0) + (G.staked || 0),
  mixS = () => (lawOf('mix') === 2 ? 1.5 : lawOf('mix') === 1 ? 0.6 : 1),
  ownVal = () => on1('val').length > 0,
  backed = () => (G.dg ? others().find(p => p.id === G.dg && p.b.some(q => q[0] === 'val')) : null);
const dayYield = () => stakeYield(treasury(), allStaked(), mixS()),
  forMe = () =>
    N.uid && ownVal()
      ? others()
          .filter(p => p.dg === N.uid)
          .reduce((a, p) => a + p.sk, 0)
      : 0;
function stakeDay() {
  const y = dayYield(),
    v = backed(),
    k = v ? 0.9 : ownVal() ? Math.max(0.3, NW.h) : 0,
    r = G.staked * y * k,
    c = forMe() * y * 0.1;
  if (r > 0) G.staked += r;
  if (c > 0) {
    G.res.solc += c;
    logged('solc', c, 'commission from delegators');
    G.dc = (G.dc || 0) + c;
  }
  G.total += r + c;
  return r + c;
}
