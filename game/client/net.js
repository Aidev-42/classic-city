// Connects the game to its own server. It offers the same three services the game already uses:
// a shared book of cities (db), who is here (room) and who you are (user).
(() => {
  window.__server = true;
  const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  const wait = ms => new Promise(y => setTimeout(y, ms));
  const idb = () =>
    new Promise((y, n) => {
      const r = indexedDB.open('classic-city-id', 1);
      setTimeout(() => n(new Error('no answer')), 4000);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => y(r.result);
      r.onerror = () => n(r.error);
    });
  /* The key is who you are: with another one the server sees a stranger, and refuses a city that is already grown. So a
     database that does not answer for a moment is asked again, and a key that worked before is never replaced silently. */
  const HAS = 'classic-city-has-key';
  const had = () => {
    try {
      return localStorage.getItem(HAS);
    } catch {
      return null;
    }
  };
  async function identity() {
    for (let i = 0; ; i++)
      try {
        const k = await stored();
        try {
          localStorage.setItem(HAS, k.pub);
        } catch {}
        return k;
      } catch (e) {
        if (typeof indexedDB !== 'undefined' && indexedDB && i < 3) await wait(300 * 2 ** i);
        else if (had()) throw Object.assign(new Error('the key cannot be read'), { key: e });
        else break;
      }
    {
      // some private windows have no database: the key lives in the simple store of this page then
      const K = 'classic-city-seed',
        old = localStorage.getItem(K),
        seed = /^[0-9a-f]{64}$/.test(old || '')
          ? Uint8Array.from(old.match(/../g), h => parseInt(h, 16))
          : crypto.getRandomValues(new Uint8Array(32));
      localStorage.setItem(K, hex(seed));
      return signer(seed);
    }
  }
  async function signer(seed) {
    const lib = await import('./vendor/ed25519.js');
    return { pub: hex(await lib.getPublicKeyAsync(seed)), sign: async b => hex(await lib.signAsync(b, seed)) };
  }
  async function stored() {
    // the private key never leaves this browser and cannot be exported. A recovery code lets another key open the same city
    const db = await idb(),
      ask = q =>
        new Promise((y, n) => {
          q.onsuccess = () => y(q.result);
          q.onerror = () => n(q.error);
        });
    let k = await ask(db.transaction('k').objectStore('k').get('me'));
    if (!k) {
      if (had()) window.__newKey = true; // the browser has thrown the old one away, see unknownCity
      try {
        k = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
      } catch {
        k = { seed: crypto.getRandomValues(new Uint8Array(32)) }; // an older browser: a small library signs instead
      }
      await ask(db.transaction('k', 'readwrite').objectStore('k').put(k, 'me'));
    }
    navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clean it up
    if (k.seed) return signer(k.seed);
    return {
      pub: hex(await crypto.subtle.exportKey('raw', k.publicKey)),
      sign: async b => hex(await crypto.subtle.sign('Ed25519', k.privateKey, b)),
    };
  }
  /* Some browsers drop the database when the disk is nearly full and keep the simple store, so the city is there and its
     key is gone. A second secret waits in the simple store. The server knows only its fingerprint, and gives the city back. */
  const SPARE = 'classic-city-spare',
    spare = () => {
      try {
        const [id, s] = (localStorage.getItem(SPARE) || '').split(' ');
        return /^[0-9a-f]{64}$/.test(s) ? { id, s } : null;
      } catch {
        return null;
      }
    };
  let spared = false;
  async function keepSpare() {
    if (spared || !S.id || !S.docs.players.has(S.id)) return;
    spared = true;
    let q = spare();
    if (q?.id !== S.id) q = { id: S.id, s: hex(crypto.getRandomValues(new Uint8Array(32))) };
    const h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(q.s))),
      r = await window.__ask('spare', { h });
    if (r.err) return void (spared = false);
    try {
      localStorage.setItem(SPARE, q.id + ' ' + q.s);
    } catch {}
  }
  const S = {
    ws: null,
    id: null,
    admin: false,
    docs: { players: new Map(), mod: new Map() },
    save: null,
    subs: [],
    rooms: new Map(),
    wait: new Map(),
    asks: new Map(),
    n: 0,
    peer: '',
    ready: null,
  };
  const snap = (id, d) => ({
    id,
    exists: d !== undefined && d !== null,
    data: () => d ?? undefined,
    metadata: { fromCache: false, hasPendingWrites: false },
  });
  const fire = c => {
    for (const f of S.subs) if (f.c === c) f.cb({ docs: [...S.docs[c]].map(([i, d]) => snap(i, d)), metadata: { fromCache: false } });
  };
  const me = r => ({
    peer: S.peer,
    by: S.id,
    isMe: true,
    sameTab: true,
    kind: 'viewer',
    guest: false,
    presence: r.mine,
    updatedAt: Date.now(),
  });
  const peers = r => [me(r), ...r.peers.values()],
    tell = r => {
      const p = peers(r);
      r.cbs.forEach(f => f({ peers: p, joined: [], left: [], updated: [] }));
    };
  const put = (r, m) =>
    r.peers.set(m.peer, {
      peer: m.peer,
      by: m.by,
      isMe: m.by === S.id,
      sameTab: false,
      kind: 'viewer',
      guest: false,
      presence: m.p || {},
      updatedAt: Date.now(),
    });
  const send = m => {
    if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(m));
  };
  // the newest finalized block of Solana Classic, as the server read it
  const chain = m =>
    window.dispatchEvent(new CustomEvent('classic-chain', { detail: { s: m.s, h: m.h, own: !!m.own, t: Date.now() - (m.ago || 0) } }));
  // the order of the day, and races with others
  const news = m => {
    if (m.t === 'order' || m.t === 'status' || m.t === 'season' || m.t === 'clock') window['__' + m.t] = m; // it can come before the game is ready to listen
    window.dispatchEvent(new CustomEvent('classic-' + m.t, { detail: m }));
  };
  let tries = 0,
    mine = null; // read once: the key stays the same for as long as the page is open
  const again = () => setTimeout(() => open().catch(() => {}), Math.min(20000, 800 * 2 ** tries++) + Math.random() * 600);
  async function open() {
    let key;
    try {
      key = mine ??= await identity();
    } catch (e) {
      window.__noKey = true;
      window.dispatchEvent(new Event('classic-nokey'));
      again();
      throw e;
    }
    window.__noKey = false;
    return new Promise((done, fail) => {
      const ws = (S.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'));
      ws.onmessage = async e => {
        const m = JSON.parse(e.data);
        if (m.t === 'hello') {
          S.peer = m.peer;
          send({
            t: 'auth',
            key: key.pub,
            sig: await key.sign(new TextEncoder().encode('classiccity-login:' + m.nonce)),
          });
        } else if (m.t === 'world') {
          tries = 0;
          const q = spare();
          if (q && q.id !== m.id && !m.players[m.id] && m.players[q.id] && !S.back) {
            S.back = true; // one try: the server then opens the old city for the new key
            const r = await window.__ask('back', { code: q.s });
            if (!r.err) return ws.close();
            if (ws.readyState !== 1) return void (S.back = false); // the line broke before the answer
          }
          if (S.id && S.id !== m.id) return location.reload(); // this key has another city now
          S.joined();
          S.id = m.id;
          S.admin = m.admin;
          S.save = m.save;
          S.docs.players = new Map(Object.entries(m.players));
          S.docs.mod = new Map([['hidden', { ids: m.hidden }]]);
          for (const [n, r] of S.rooms) {
            r.peers.clear();
            send({ t: 'join', r: n });
            send({ t: 'here', r: n, p: r.mine });
          }
          fire('players');
          fire('mod');
          if (m.chain) chain(m.chain);
          if (m.order) news(m.order);
          if (m.status) news(m.status);
          if (m.season) news(m.season);
          if (m.clock) news(m.clock);
          done();
          keepSpare();
        } else if (m.t === 'moved') {
          S.moved = true;
          ws.close();
          window.dispatchEvent(new Event('classic-moved'));
        } else if (m.t === 'chain') chain(m);
        else if (m.t === 'order' || m.t === 'heat' || m.t === 'call' || m.t === 'status' || m.t === 'season' || m.t === 'clock') news(m);
        else if (m.t === 'doc') {
          m.d ? S.docs.players.set(m.id, m.d) : S.docs.players.delete(m.id);
          fire('players');
          if (m.id === S.id) keepSpare();
        } else if (m.t === 'hidden') {
          S.docs.mod.set('hidden', { ids: m.ids });
          fire('mod');
        } else if (m.t === 'answer') {
          S.asks.get(m.n)?.(m.a);
          S.asks.delete(m.n);
        } else if (m.t === 'ack') {
          const w = S.wait.get(m.n);
          S.wait.delete(m.n);
          m.err ? w?.n({ code: m.err === 'slow down' ? 'unavailable' : 'refused', message: m.err }) : w?.y();
        } else {
          const r = S.rooms.get(m.r);
          if (!r) return;
          if (m.t === 'room') m.peers.forEach(p => put(r, p));
          if (m.t === 'peer') put(r, m);
          if (m.t === 'left') r.peers.delete(m.peer);
          tell(r);
        }
      };
      ws.onclose = () => {
        for (const w of S.wait.values()) w.n({ code: 'unavailable', message: 'offline' });
        S.wait.clear();
        for (const f of S.asks.values()) f({ err: 'The game server is offline.' });
        S.asks.clear();
        for (const r of S.rooms.values()) {
          r.peers.clear();
          tell(r);
        }
        fail(new Error('offline'));
        if (S.moved) return;
        again();
      };
    });
  }
  const set = (path, data) =>
    new Promise((y, n) => {
      if (S.ws?.readyState !== 1) return n({ code: 'unavailable', message: 'offline' });
      const k = ++S.n;
      S.wait.set(k, { y, n });
      send({ t: 'set', n: k, path, data });
    });
  const db = {
    doc: p => ({
      set: d => set(p, d),
      get: async () => {
        const [c, i] = p.split('/');
        return snap(p.split('/').pop(), p.startsWith('data/users/') ? S.save : S.docs[c]?.get(i));
      },
    }),
    collection: c => ({
      limit() {
        return this;
      },
      onSnapshot(cb) {
        S.subs.push({ c, cb });
        setTimeout(() => fire(c));
        return () => {};
      },
    }),
  };
  function room(name) {
    const r = { mine: {}, peers: new Map(), cbs: [] };
    S.rooms.set(name, r);
    send({ t: 'join', r: name });
    let due = null;
    const push = () => {
      due = null;
      send({ t: 'here', r: name, p: r.mine });
    };
    return {
      presence: async q => {
        for (const k in q) q[k] === null && k !== 'w' && k !== 'q' ? delete r.mine[k] : (r.mine[k] = q[k]);
        due ??= setTimeout(push, 45);
      },
      peers: () => peers(r),
      onPeers(f) {
        r.cbs.push(f);
        setTimeout(() => tell(r));
        return () => {};
      },
      connected: () => S.ws?.readyState === 1,
      leave: async () => {
        S.rooms.delete(name);
        send({ t: 'leave', r: name });
      },
      join: async n => room(n),
    };
  }
  // questions about real wallets and the real chain
  window.__ask = (q, more = {}) =>
    new Promise(y => {
      if (S.ws?.readyState !== 1) return y({ err: 'The game server is offline.' });
      const n = ++S.n;
      S.asks.set(n, y);
      send({ ...more, t: 'ask', q, n });
    });
  let lobby = null;
  // a first try can fail, for example while the server starts again. The game then joins as soon as one works:
  // who builds alone for hours has a city that the server never saw grow
  const start = (S.ready = new Promise(y => (S.joined = y)));
  open().catch(() => {});
  window.claude = {
    use: async k => {
      await start;
      return { db, user: { id: async () => S.id, isOwner: async () => S.admin }, room: (lobby ??= room('lobby')) }[k] || null;
    },
  };
})();
