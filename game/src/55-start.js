/* ================= Start ================= */
function begin() {
  play = true;
  $('start').hidden = true;
  $('hud').hidden = false;
  if (!G.born) G.born = Date.now();
  wave(true);
  try {
    ac ??= new AudioContext();
    mixer();
    ac.resume();
  } catch {}
  document.activeElement?.blur();
  look.copy(P.p);
  camD = 80;
}
$('play').onclick = begin;
function older(s) {
  if (s.v !== 5) return s;
  const L = [];
  return {
    ...s,
    v: 6,
    step: 0,
    ledger: L,
    len: 0,
    poh: { h: GEN, n: 0, s: 0, t: 0 },
    signs: {},
    mk: {},
    staked: 0,
    ep: wDay(),
    ride: '',
    won: false,
    b: (s.b || []).map(q => ({ ...q, lv: 1, t: 0 })),
  };
}
function restore(s) {
  s = older(s);
  if (s.v === 6) s = { ...s, v: 7, step: Math.min(s.step, 16), won: false };
  const b = [];
  G = { ...fresh(), ...s, b: [] };
  AW.from = Math.max(AW.from, +s.t || 0);
  if (!Array.isArray(G.rl)) G.rl = [];
  if (!Array.isArray(G.pr)) G.pr = null;
  if (!Array.isArray(G.iq)) G.iq = null;
  if (!Array.isArray(G.rk)) G.rk = null;
  if (!isO(G.hu) || !Array.isArray(G.hu.g)) G.hu = null;
  G.pg = num(G.pg, 0, 4) | 0;
  if (!Array.isArray(G.lg)) G.lg = [];
  if (!isO(G.fd) || !isO(G.fd.hand)) G.fd = null;
  G.nw = (Array.isArray(G.nw) ? G.nw : []).filter(k => Object.hasOwn(TYPE, k));
  if (s.tu === undefined) G.tu = G.step > 3 ? 6 : 0; // whoever has played for a while knows all this
  G.look = fixLook(s.look);
  for (const q of s.b || [])
    if (Object.hasOwn(TYPE, q.id)) {
      const n = newB(q.id, q.i | 0, q.j | 0, Math.max(1, Math.min(TYPE[q.id].max, q.lv | 0 || 1)), Math.max(0, +q.t || 0));
      n.t0 = Math.max(1, n.t, TYPE[q.id].t * (n.lv > 1 ? n.lv * 1.2 : 1));
      n.st = Math.max(0, +q.st || 0);
      n.co = num(q.co, 0, 3) | 0;
      n.pr = num(q.pr ?? 0, -1, 1) | 0;
      n.bo = num(q.bo, 0, 600);
      b.push(n);
    }
  G.b = b;
  for (const k in RES) G.res[k] = Math.max(0, +G.res[k] || 0);
  if (!Array.isArray(G.ledger)) G.ledger = [];
  if (!Array.isArray(G.hp)) G.hp = [];
  ph = h2w(/^[0-9a-f]{64}$/.test(G.poh?.h) ? G.poh.h : GEN);
  G.staked = Math.max(0, +G.staked || 0);
  G.hh = num(G.hh, 0, 1e6);
  for (const k of ['tr', 'vo', 'lp', 'lf', 'fv', 'co', 'dd']) if (!isO(G[k])) G[k] = {};
  if (!Array.isArray(G.rq)) G.rq = [];
  if (!Array.isArray(G.nt)) G.nt = [];
  G.br = (Array.isArray(G.br) ? G.br : [])
    .filter(q => q && RES[q.k] && q.n > 0 && typeof q.to === 'string')
    .map(q => ({ ...q, s: Math.min(+q.s || 0, wSlot()) }));
  G.fix |= 0;
  if (!G.tt || typeof G.tt !== 'object') G.tt = {};
  counts();
  wear();
  const k = Number.isInteger(s.at) && s.at >= 0 ? s.at : G.k;
  HERE.k = G.k;
  settleIn(G.k);
  oldGoals();
  if (k !== G.k) settleIn(k);
  P.p.set(Number.isFinite(+s.x) ? +s.x : 0, 0, Number.isFinite(+s.z) ? +s.z : 9);
  if (!inside(P.p.x, P.p.z) && !fly()) P.p.set(0, 0, k ? 9 : 14);
  safe.copy(P.p);
  look.copy(P.p);
  arrived = 1.5;
  if (N.room) enter();
}
function boot(d) {
  let s = d?.S;
  if (!s)
    try {
      s = JSON.parse(localStorage.getItem(KEY));
    } catch {}
  if (!s)
    try {
      s = JSON.parse(localStorage.getItem('yesterday-mp-v1'));
    } catch {}
  window.__load?.(0.93, 'Opening the gates');
  size();
  setPicture();
  if (s && s.v >= 5 && s.v <= 7 && Array.isArray(s.b)) restore(s);
  else {
    ph = h2w(GEN);
    wear();
    settleIn(1);
  }
  $('play').disabled = false;
  put($('play'), G.b.length ? 'Continue' : 'Play');
  startForm();
  if (d?.play) begin();
  requestAnimationFrame(frame);
  netStart().catch(() => {});
}
/* a phone that runs out of memory takes the picture away. The city is saved, so the page starts again */
cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  if (play && !wiped) save();
  $('start').hidden = false;
  put($('play'), 'Go on');
  $('play').onclick = () => location.reload();
});
addEventListener('resize', size);
addEventListener('pagehide', () => {
  if (play && !wiped) save();
});
addEventListener('visibilitychange', () => {
  if (document.hidden && play && !wiped) {
    save();
    publish();
    cloudSave();
  }
});
let last = 0,
  fdt = 1 / 60,
  owe = 0,
  slow = 0,
  cnt = 0,
  good = 0,
  tryAt = 0,
  frN = 0;
let errN = 0;
function frame(n) {
  requestAnimationFrame(frame);
  try {
    tickFrame(n);
  } catch (e) {
    if (errN++ < 3) console.error(e);
  }
}
function tickFrame(n) {
  const raw = last ? (n - last) / 1000 : 1 / 60,
    d0 = Math.min(0.1, Math.max(0.001, raw));
  last = n;
  // screens do not deliver frames evenly: follow the average, and pay back the difference slowly
  if (Math.abs(d0 - fdt) > 0.012) {
    fdt = d0;
    owe = 0;
  } else {
    fdt += (d0 - fdt) * 0.12;
    owe += d0 - fdt;
  }
  const pay = owe * 0.08;
  owe -= pay;
  const dt = Math.min(0.1, Math.max(0.001, fdt + pay));
  skTick(dt);
  night = nightNow();
  if (play && !paused) {
    let left = dt;
    while (left > 1e-5) {
      const h = Math.min(left, 1 / 30);
      step(h);
      left -= h;
    }
  } else {
    t += dt;
    if (play) {
      // the game waits while a page is open, but the clocks on it go on
      economy(dt);
      clockTick(dt);
      ownTick(dt);
    }
  }
  if (play) {
    poh(raw > 2 ? 0 : Math.min(raw, 1));
    netWork();
  }
  // people, cars and animals are finished one by one while you look at the start screen
  if (LATER.length && frN > 5 && frN % 3 === 0) {
    LATER.shift()();
    slow = cnt = 0;
  }
  music();
  nature(dt);
  worldSound(dt);
  // a few pictures have to be there before the curtain opens
  if (++frN === 4) window.__loaded?.();
  ren.shadowMap.autoUpdate = false;
  ren.shadowMap.needsUpdate = sun.castShadow && frN % shEvery === 0;
  draw(dt);
  render();
  if (!document.hidden && raw < 0.4) {
    slow += raw;
    if (++cnt === 50) {
      const a = slow / cnt;
      slow = cnt = 0;
      tune(a, n);
    }
  }
}
/* keeps the picture fluid: first a little less resolution, then lighter shadows. It climbs back when there is room */
function tune(a, n) {
  if (SET.q !== 'auto' || PHOTO.on) return;
  if (a > 0.0205) {
    good = 0;
    tryAt = n + 45000;
    if (ql < QL.length - 1 && QL[ql] > 1) {
      ql++;
      targets();
    } else if (mirror) mirror = false;
    else if (sun.shadow.radius > 10) sun.shadow.radius = 2.4;
    else if (ql < QL.length - 1) {
      ql++;
      targets();
    } else if (aoOn) aoOn = false;
    else if (PT.amount > 0.5) PT.amount = 0.5;
    else if (grassF > 0.4) {
      grassF = 0.35;
      nsD = true;
    } else if (shEvery < 2) shEvery = 2;
    else if (a > 0.025 && U.uQ.value > 0) {
      U.uQ.value = 0;
      bodyPic(0);
    } else if (a > 0.027 && sun.shadow.mapSize.x > 1024) shadowSize(1024);
    else if (a > 0.03 && airF > 0.4) airF = 0.35;
    else if (a > 0.034 && bloom) bloom = false;
    else if (a > 0.034 && sun.castShadow) sun.castShadow = false;
  } else if (a < 0.0175 && ++good > 8 && n > tryAt) {
    // room to spare: one step up, as far as this device should go by itself
    const p = PICS[autoPic()];
    good = 0;
    tryAt = n + 20000;
    if (p.q > U.uQ.value) {
      U.uQ.value = p.q;
      bodyPic(p.q);
    } else if (QL[ql] < 1 && ql > 0) {
      ql--;
      targets();
    } else if (p.ao && !aoOn) aoOn = true;
    else if (p.soft > 10 && sun.shadow.radius < 10) sun.shadow.radius = p.soft;
    else if (p.mir && !mirror) mirror = true;
    else if (ql > 0) {
      ql--;
      targets();
    }
  }
}
const fonts = Promise.race([document.fonts.load('900 60px "Big Shoulders Display"'), new Promise(r => setTimeout(r, 1500))]).catch(
  () => {},
);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S: pack(), play }));
Promise.all([fonts, loadTex().catch(e => console.error('textures', e))]).then(() => {
  if (hot?.ready) hot.ready(boot);
  else boot(hot?.data);
});
/* for tests and for the curious: open the console and look at __y. Not on public servers */
if (!window.__server || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
  window.__y = {
    /* the picture for a test: what is on at this setting */
    pic(q) {
      SET.q = q;
      setPicture();
      G.ride = '';
      zoomU = zoomS = 0.3;
      for (let i = 0; i < 24; i++) draw(0.1);
      render();
      PHOTO.on = PHOTO.dof = 1;
      const o = {
        grass: nrG.visible,
        cards: NS.reduce((a, w) => a + (w.card ? w.card[0].count : 0), 0),
        trees: NS.reduce((a, w) => a + (w.card ? w.ms[0].count : 0), 0),
        focus: !!photoFocus(),
        heavy: [aoOn, bloom, mirror, rays, fxaa].filter(Boolean).length,
        near: NF.value.x === cam.near,
      };
      PHOTO.on = PHOTO.dof = 0;
      SET.q = 'auto';
      setPicture();
      zoomU = zoomS = 1;
      return o;
    },
    OWE,
    netFix,
    booksSheet,
    avatar,
    LATER,
    LOOKS: LK,
    CROWD,
    get swimmers() {
      return [whale, shark];
    },
    phase1: phase,
    others1: others,
    ranking,
    rankTick,
    seasonTick,
    PO,
    HU,
    LC,
    LCP,
    OG,
    clockSheet,
    orderGame,
    lcCard,
    statsSheet,
    statsCard,
    sealCard,
    counts,
    toDistrict,
    BULLP,
    bullHello,
    get bull() {
      return bull;
    },
    districtSheet,
    projectSheet,
    DIS,
    PROJECTS,
    weekColors,
    runStart,
    runGo,
    dig,
    postNew,
    RK,
    wireOf: () => wire,
    netSlot,
    netWork,
    leaderAt,
    mintCoin,
    tradeCoin,
    poolOf,
    lock,
    restart,
    netTick,
    refresh,
    coinsAll,
    get place1() {
      return place1;
    },
    get q() {
      return [QL[ql], shEvery, bloom, sun.castShadow, aoOn];
    },
    ren,
    route,
    V,
    N,
    HERE,
    go,
    home,
    social,
    chat,
    worldRoot,
    memo,
    publish,
    save,
    entry,
    wb,
    PYL,
    AV,
    level,
    treasury,
    ownerOf,
    mine1,
    get G() {
      return G;
    },
    get city() {
      return city;
    },
    P,
    keys,
    mv,
    step,
    draw,
    render,
    dash,
    goal,
    RC,
    TRACK,
    raceStart,
    camOf: () => [camA, camE],
    steer(x, z) {
      // the stick that goes to a direction in the world
      const c = Math.cos(aimF()),
        s = Math.sin(aimF());
      mv.x = x * c - z * s;
      mv.y = -x * s - z * c;
    },
    set turn(v) {
      camA = v;
    },
    WX,
    PHOTO,
    sealParty,
    wxAt,
    wxLine,
    strike,
    applyEase,
    WIND,
    bare,
    isBare,
    nope,
    photoOn,
    photoOff,
    photoTake,
    bodies,
    BALL,
    PITCH,
    RAMP,
    ST,
    veh,
    nextView,
    heatJoin,
    outLink,
    heatOrder,
    CALL,
    OD,
    gain1,
    unstuckTick,
    FA,
    fair,
    handful,
    easy,
    SET,
    HUM,
    FIRSTS,
    firstsLeft,
    weekly,
    jobs,
    tick,
    goalsSheet,
    settingsSheet,
    opensAfter,
    logged,
    PRF,
    chainRows,
    doing,
    AW,
    give,
    vote4,
    RELICS,
    relicOf,
    quickHouse,
    towerMesh,
    get RELIC() {
      return RELIC;
    },
    raceBoard,
    NEWS,
    NW,
    coins,
    chainOk,
    sha,
    build,
    upgrade,
    craft,
    canAt,
    at,
    TYPE,
    CRAFT,
    lack,
    homePop,
    inspect,
    replay,
    lastOf,
    poh,
    finish,
    done,
    get ph() {
      return ph;
    },
    get paused() {
      return paused;
    },
    set paused(v) {
      paused = v;
    },
    setLook(x, y, z) {
      look.set(x, y, z);
    },
    setD(d) {
      camD = d;
      camB = d / camZ;
    },
    set night(v) {
      night = mix = v;
    },
    set zoomU(v) {
      zoomU = zoomS = v;
    },
    scene,
    cam,
    show,
    settle: settleIn,
    enterB,
    buildRoom,
    closeRoom,
    talkIn,
    useIn,
    act,
    econ: economy,
    OUT,
    SPOT,
    get old() {
      return old;
    },
    findAct,
    get cur() {
      return cur;
    },
    get IN() {
      return IN;
    },
    get near1() {
      return near1;
    },
    skHit,
    get SK() {
      return SK;
    },
    vote,
    lend,
    unlend,
    stampNote,
    takeName,
    mintArt,
    collect,
    holdings,
    get X() {
      return X;
    },
    get FW() {
      return FW;
    },
    get EL() {
      return EL;
    },
    ROOMS,
    sheet,
    give1,
    askTick,
    knock,
    fish,
    toss,
    spotUse,
    lawOf,
    forMe,
    stakeDay,
    shutAll,
    set tab(v) {
      tab = v;
    },
    biome: i => BIOME[biomeOf(i)].n,
    RIDE,
    LK,
    wear,
    sun,
    height,
    get nodes() {
      return nodes;
    },
    trade,
    sellFor,
    buyFor,
    priceOf,
    get STEPS() {
      return STEPS;
    },
    startPlace,
    endPlace,
    menu,
    get POI() {
      return POI;
    },
    ride,
    gesture,
    grab,
    letGo,
    swims,
    dress,
    get F() {
      return F;
    },
    gift,
    spinHash,
    h2w,
    w2h,
    GEN,
  };
