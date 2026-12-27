/* ================= Quick chat: one tap for what people say most, and a line for everything else ================= */
const PHRASES = {
  Say: ['Hello!', 'Welcome!', 'Thank you!', 'Nice city!', 'Yes', 'No', 'One moment', 'Goodbye'],
  Together: ['Follow me', 'Wait for me', 'Come to my city', 'Let us race', 'Let us play football', 'Let us fill the tower'],
  Help: ['Help!', 'What should I build?', 'How do I get SOLC?', 'Where is the tower?'],
};
/* some words come with a move, and some need a detail */
const WITH = {
    'Hello!': 'hello',
    'Welcome!': 'hello',
    Goodbye: 'hello',
    'Thank you!': 'bow',
    'Nice city!': 'cheer',
    'Follow me': 'come',
    'Come to my city': 'come',
    'Help!': 'help',
  },
  SPELL = { 'Come to my city': () => `Come to my city on block ${G.k}` };
function quick(x) {
  chat(SPELL[x]?.() || x);
  if (WITH[x]) gesture(WITH[x]);
}
/* what you typed last, for one tap. It stays on this device */
const LASTK = 'classic-city-said',
  SAID = (() => {
    try {
      const l = JSON.parse(localStorage.getItem(LASTK));
      return Array.isArray(l) ? l.filter(x => typeof x === 'string').slice(0, 4) : [];
    } catch {
      return [];
    }
  })();
function said(x) {
  if (Object.values(PHRASES).flat().includes(x)) return;
  const i = SAID.indexOf(x);
  if (i >= 0) SAID.splice(i, 1);
  SAID.unshift(x);
  SAID.length = Math.min(4, SAID.length);
  try {
    localStorage.setItem(LASTK, JSON.stringify(SAID));
  } catch {}
}
/* the menu itself. done closes it */
const talkMenu = done => [
  SAID.length > 0 && el('div', { class: 'qg' }, el('h3', {}, 'You said'), el('div', {}, ...SAID.map(x => btn(x, () => (done(), chat(x)))))),
  ...Object.entries(PHRASES).map(([h, L]) =>
    el('div', { class: 'qg' }, el('h3', {}, h), el('div', {}, ...L.map(x => btn(x, () => (done(), quick(x)))))),
  ),
  el(
    'div',
    { class: 'qg' },
    el('h3', {}, 'Moves'),
    el('div', {}, ...[['Wave', 'hello'], ['Bow', 'bow'], ...MOVES1].map(([x, k]) => btn(x, () => (done(), gesture(k))))),
  ),
];
const sayOpen = on => {
  if (on) $('say').replaceChildren(...talkMenu(() => sayOpen(false)).filter(Boolean));
  $('say').hidden = !on;
  $('chB').setAttribute('aria-expanded', String(!!on));
  if (!on) document.activeElement?.blur();
};
$('chB').onclick = () => sayOpen($('say').hidden);
addEventListener('pointerdown', e => {
  if (!$('say').hidden && !$('talk').contains(e.target)) sayOpen(false);
});
function sendTyped(i) {
  const x = i.value.trim();
  if (!x) return false;
  chat(x);
  said(x);
  i.value = '';
  return true;
}
$('ch').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    sendTyped($('ch'));
    sayOpen(false);
  }
  if (e.key === 'Escape') sayOpen(false);
});
/* on a phone the same menu fills the lower half of the screen */
$('gB').onclick = () => {
  const i = el('input', { maxLength: 90, placeholder: 'Say something', autocomplete: 'off', enterKeyHint: 'send' }),
    go1 = () => sendTyped(i) && shutAll();
  i.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') go1();
  };
  const n = N.peers.length;
  sheet('Chat', [
    el(
      'p',
      { class: 'fine' },
      n ? `${n} ${n === 1 ? 'player is' : 'players are'} here with you.` : 'Nobody else is on this block right now.',
    ),
    el('div', { class: 'form' }, i, btn('Send', go1, false, 'go')),
    ...talkMenu(shutAll),
  ]);
};
