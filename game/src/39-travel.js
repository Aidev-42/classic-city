/* ================= Travel along the chain ================= */
let guest = null,
  cur = [],
  arrived = 0,
  going = false;
function tearCity() {
  for (const b of cur)
    b.g?.forEach(g => {
      if (g) {
        W0.remove(g);
        g.traverse(o => o.geometry?.dispose());
      }
    });
  for (const b of cur) b.g = null;
  if (BR.g) {
    BR.g.forEach(g => {
      W0.remove(g);
      g.traverse(o => o.geometry?.dispose());
    });
    BR.g = null;
  }
  grid.clear();
  spin.length = 0;
  grow.length = 0;
  hands = [];
  rocket = chart = muralM = null;
}
function settleIn(k) {
  tearCity();
  HERE.k = k;
  generate(k);
  guest = home() ? null : ownerOf(k);
  viewKey = guest ? JSON.stringify([guest.b, guest.m]) : '';
  cur = home() ? G.b : guest ? guest.b.map(([id, i, j, l]) => newB(id, i, j, l)) : k ? [] : projectLots();
  for (const b of cur) addB(b);
  if (brOpen()) bridge();
  refresh();
  mapAll = home() ? has('explorer') : false;
  monument(HERE.k ? 0 : worldLv());
  raceTrack();
  projectStreet();
  towerMesh();
  relicPlace();
  pagePlace();
  statusBoard();
  seasonBoard();
  longClock();
  propsHere();
  falling.length = 0;
  hot1.clear();
  coins.length = 0;
  for (const f of folk) {
    f.p.set(rand(-6, 6), 0, rand(4, 8));
    f.t = null;
  }
  const c = G.b.find(b => b.id === 'clock');
  if (c && home()) ARENA.set(c.x, 0, c.z);
  if (!G.vis.includes(k)) G.vis.push(k);
  if (guest) G.mv = 1; // has been in somebody else's city
}
const brOpen = () => (home() ? !!G.bridge : true);
/* side: -1 came from the left, 1 from the right, 0 lands on the square */
function go(k, side = 0, quiet = false, stay = false, then = null) {
  if (k < 0 || going) return;
  if (IN) closeRoom();
  SIT = null;
  P.hold = null;
  P.act = '';
  P.roll = -1;
  P.air = P.vy = 0;
  going = true;
  const x = P.p.x,
    z = P.p.z,
    work = () => {
      if (place1) endPlace();
      try {
        settleIn(k);
      } catch (e) {
        // a block that cannot be drawn must not keep anybody
        console.error(e);
        going = false;
        $('jump').className = '';
        if (k !== G.k) return void setTimeout(() => go(G.k, 0, true));
      }
      if (!stay) {
        P.p.set(side ? side * (GATE - 9) : 0, 0, side ? 0 : k ? 9 : 14);
        P.v.set(0, 0, 0);
        P.dir = side ? (-side * Math.PI) / 2 : Math.PI * 0.25;
        if (G.ride === 'ship') P.p.y = 9;
        look.copy(P.p);
      } else {
        P.p.x = x;
        P.p.z = z;
      }
      then?.();
      safe.copy(P.p);
      arrived = 1.5;
      trail[0] = -1;
      arrive(quiet);
      going = false;
      enter();
      if (!quiet) {
        sfx.flip(1);
        const o = guest;
        say(
          k ? `Block ${k} · ${F.b.n}` : 'Genesis',
          home()
            ? 'Home again.'
            : o
              ? `${o.n}'s city, ${o.pop} people. ${o.b.length} buildings.`
              : k
                ? 'Nobody lives here yet. Explore and gather freely.'
                : 'The shared block. Give, meet, and restart the cluster together.',
          4,
        );
        if (!G.seenB.includes(k)) {
          G.seenB.push(k);
          xp(20);
        }
        save();
      }
    };
  if (quiet) {
    work();
    return;
  }
  {
    const o = k === G.k ? null : ownerOf(k),
      b = BIOME[biomeOf(k)];
    put($('jumpK'), k ? `Block ${k}` : 'Genesis');
    put(
      $('jumpN'),
      k === G.k ? 'Going home' : !k ? 'Where everybody meets' : o ? `${o.n}'s city, ${o.pop} people` : `Wild land, ${b.n.toLowerCase()}`,
    );
    put($('jumpH'), blockHash(k).slice(0, 32));
    $('jump').style.setProperty('--bk', b.c);
    $('jump').className = k >= HERE.k ? 'on fwd' : 'on back';
  }
  shutAll();
  for (const q in keys) keys[q] = 0;
  setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(work)), 460);
}
/* the curtain stays until the new place has been drawn a few times, and then the camera comes down to you */
function arrive(quiet) {
  if (quiet) return void ($('jump').className = '');
  if (!calm && play) camD = Math.max(camD, 84 * Math.max(0.8, zoomU));
  let n = 0;
  const wait1 = () => (++n < 4 ? requestAnimationFrame(wait1) : ($('jump').className = ''));
  requestAnimationFrame(wait1);
}
const BH = ['0'.repeat(64)];
const blockHash = k => {
  for (let i = BH.length; i <= k + 1; i++) BH[i] = sha(BH[i - 1] + '|block|' + (i - 1));
  return BH[k + 1];
};
