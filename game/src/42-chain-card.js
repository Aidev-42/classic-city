/* ================= Your city on the chain: what is real, what is practice, and what is not on yet ================= */
const PRF = { mode: '', n: 0, sent: 0, last: null, at: 0 };
/* what the server does with its proofs. Asked at most once a minute, and only while somebody looks */
function askProof() {
  if (!window.__server || Date.now() - PRF.at < 60000) return;
  PRF.at = Date.now();
  fetch('/proof')
    .then(r => r.json())
    .then(p => {
      const a = Array.isArray(p.anchors) ? p.anchors : [];
      Object.assign(PRF, {
        mode: p.mode === 'send' ? 'send' : 'dry',
        n: a.length,
        sent: a.filter(q => q.sig).length,
        last: a.at(-1) || null,
      });
      if (!$('soc').hidden && tab === 'real') drawReal();
      if (!$('led').hidden) $('chn').replaceChildren(...chainRows());
    })
    .catch(() => {});
}
const agoS = s =>
    s < 90
      ? `${Math.max(0, Math.round(s))} seconds ago`
      : s < 5400
        ? `${Math.round(s / 60)} minutes ago`
        : `${Math.round(s / 3600)} hours ago`,
  readAgo = () => agoS((Date.now() - CH.live) / 1000),
  /* the word on the left of each line, and its color */
  BADGE = { real: 'Real', practice: 'Practice', dry: 'Dry run', guess: 'Estimated', off: 'Not yet', play: 'Play money' },
  crow = (kind, title, text) => el('li', { class: kind }, el('i', {}, BADGE[kind]), el('b', {}, title), el('span', {}, text)),
  chainKind = () => (liveNow() ? (CH.own ? 'practice' : 'real') : 'guess'),
  sealPrint = () => sha(`classiccity:city:v1:${G.k}:${G.len}:${G.ledger.at(-1)?.h || ''}`);
function chainRows() {
  const k = chainKind(),
    sl = mySeal(),
    L = PRF.last,
    nt = G.nt.length;
  return [
    el(
      'ul',
      { class: 'ch' },
      crow(
        k,
        'The clock',
        k === 'guess'
          ? `Slot ≈${n1(wSlot())}, counted on from the last real reading. ${window.__server ? 'The chain does not answer right now.' : 'This page cannot reach the chain.'}`
          : `Slot ${n1(CH.real)} of ${cName()}, final, read ${readAgo()}.`,
      ),
      crow(
        sl ? (CH.own ? 'practice' : 'real') : 'off',
        'Your seal',
        sl
          ? `Your city is written on ${cName()} in slot ${n1(sl.slot)}. You have done ${n1(Math.max(0, G.len - sl.len))} more things since.`
          : 'You can write the fingerprint of your city on the chain yourself, with your own wallet. It moves 0 SOLC and costs only the network fee.',
      ),
      crow(
        !window.__server || !PRF.mode ? 'off' : PRF.mode === 'dry' ? 'dry' : CH.own ? 'practice' : 'real',
        'Proofs of the whole world',
        !window.__server
          ? 'Only the online version makes them.'
          : !PRF.mode
            ? 'Asking the server.'
            : `The server works out one fingerprint of all cities ${L ? `(last one ${agoS((Date.now() - L.t) / 1000)}, ${L.n} cities)` : 'regularly'}. ${PRF.mode === 'dry' ? 'It keeps them, and does not send them to the chain yet.' : `It writes them on ${cName()}.`}`,
      ),
      crow(
        !nt ? 'off' : !window.__server || PRF.mode !== 'send' ? 'dry' : CH.own ? 'practice' : 'real',
        'Notary',
        nt
          ? `${nt} ${nt === 1 ? 'file' : 'files'} stamped in your own hash chain.${window.__server ? ` The stamps are part of the world proofs${PRF.mode === 'send' ? '.' : ', which are not sent yet.'}` : ''}`
          : 'In the Library you can stamp the fingerprint of a file, to prove later that it existed today.',
      ),
      crow(
        'play',
        'SOLC in the game',
        'It has no value and never leaves the game. Real SOLC stays in your wallet, and the game cannot move it.',
      ),
    ),
    ...(CH.h ? [el('p', { class: 'fine' }, `Last known block hash, slot ${n1(CH.real)}`), el('code', { class: 'root' }, CH.h)] : []),
  ];
}
/* the way to a seal, step by step. You can read it without a wallet */
function sealSteps() {
  const wa = myWallet(),
    sl = mySeal(),
    j = RL.job;
  return [
    el('h3', {}, 'How a seal works'),
    el(
      'ol',
      { class: 'steps' },
      ...[
        ['Link your wallet. You sign a message, nothing is sent.', !!wa],
        ['The server prepares a transaction of 0 SOLC to the fingerprint of your city. You check it.', !!j || !!sl],
        ['You sign it in your wallet. The server never sees your key.', !!sl],
        [`When the slot is final, the seal shows here and to everybody who visits you.`, !!sl],
      ].map(([x, ok]) => el('li', { class: ok ? 'on' : '' }, x)),
    ),
    el('p', { class: 'fine' }, `The fingerprint of your city right now, entry ${n1(G.len)}`),
    el('code', { class: 'root' }, G.len ? sealPrint() : 'Build something first.'),
  ];
}
/* the small clock on the right */
function drawClock() {
  const k = chainKind();
  put($('poS'), `Slot ${k === 'guess' ? '≈' : ''}${wSlot().toLocaleString('en')}`);
  put($('poE'), `Day ${wDay()}, ${k === 'real' ? 'live' : k === 'practice' ? 'practice' : 'estimated'}`);
  put($('poH'), (k !== 'guess' && CH.h ? CH.h : w2h(ph)).slice(0, 14));
  $('poB').classList.toggle('live', k === 'real');
  $('poR').style.background = `conic-gradient(var(--ok) ${phase() * 360}deg,#29463a 0)`;
}
