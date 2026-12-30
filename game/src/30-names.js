/* ================= Names: like an account on Solana, a name needs a deposit that you get back ================= */
const DEP = 20,
  nameOk = s => /^[a-z][a-z0-9]{2,11}$/.test(s),
  nameBy = s => (G.dn === s ? N.uid || 'me' : others().find(p => p.dn === s)?.id);
function takeName(s) {
  s = String(s).toLowerCase().trim();
  if (!nameOk(s)) return nope('Choose another name', '3 to 12 letters or numbers, starting with a letter.');
  if (nameBy(s)) return nope('Taken', `${s}.classic belongs to somebody else.`);
  if (G.dn || G.res.solc < DEP) return;
  G.res.solc -= DEP;
  logged('solc', -DEP, 'deposit for your name');
  G.dn = s;
  entry(`name ${s}`);
  xp(30);
  sfx.build();
  pubT = Math.min(pubT, 1);
  save();
  say(`${s}.classic is yours`, 'It stands next to your name, and others can send to it.', 4);
}
function dropName() {
  if (!G.dn) return;
  entry(`release ${G.dn}`);
  G.dn = '';
  G.res.solc += DEP;
  logged('solc', DEP, 'deposit for your name back');
  pubT = Math.min(pubT, 1);
  save();
}
