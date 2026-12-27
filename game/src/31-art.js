/* ================= Art: mint your wall as an edition of ten, collect what others made ================= */
const EDN = 10,
  copies = (id, t) => others().filter(p => p.co[id] === t).length + (G.co[id]?.t === t ? 1 : 0),
  imS = a => a.join('');
function mintArt(title, p) {
  if (!G.mural || !has('gallery')) return;
  title = noLinks(str(title, 20)).trim();
  if (title.length < 2) return say('Give it a title', 'At least two letters.');
  G.ed = { t: Date.now(), n: title, p: Math.round(num(p, 1, 200)), im: imS(G.mural) };
  entry(`mint edition ${title}`);
  xp(40);
  sfx.build();
  pubT = 1;
  save();
  say(`"${title}" is out`, `${EDN} copies at ${G.ed.p} SOLC each.`, 4);
}
function collect(p) {
  const e = p.ed;
  if (!e || G.co[p.id]?.t === e.t || copies(p.id, e.t) >= EDN || G.res.solc < e.p) return;
  G.res.solc -= e.p;
  logged('solc', -e.p, `for "${e.n}"`);
  const g = G.gift[p.id] || (G.gift[p.id] = {});
  g.solc = (g.solc || 0) + e.p * 0.95;
  G.co[p.id] = { t: e.t, im: e.im, n: e.n, by: p.n };
  entry(`collect ${e.n} by ${p.n}`);
  xp(25);
  sfx.build();
  pubT = Math.min(pubT, 1);
  save();
  say('Collected', `"${e.n}" hangs in your gallery. ${p.n} gets ${(e.p * 0.95).toFixed(1)} SOLC.`, 4);
}
const picture = (im, s = 96) => {
  const c = el('canvas', {
      width: 8,
      height: 8,
      style: `width:${s}px;height:${s}px;image-rendering:pixelated;border-radius:4px;display:block`,
    }),
    x = c.getContext('2d');
  [...im].forEach((k, i) => {
    x.fillStyle = PAL[k] || '#fff';
    x.fillRect(i % 8, i >> 3, 1, 1);
  });
  return c;
};
/* Is there a way out of here? Walks in thought over the ground around, a metre at a time.
   A place that ends after a few steps on every side is a trap, like a strip of shore under a cliff. */
const FREE = 260;
function trapped(x0, z0) {
  const key = (i, j) => i * 1000 + j,
    seen = new Set([key(0, 0)]),
    q = [[0, 0]];
  const way = (x, z, a, b) => {
    for (let t = 0; t < 4; t++) if (!canGo(x + (a * (t + 1)) / 4, z + (b * (t + 1)) / 4, x + (a * t) / 4, z + (b * t) / 4)) return false;
    return true;
  };
  while (q.length) {
    const [i, j] = q.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      const k = key(i + a, j + b);
      if (seen.has(k) || !way(x0 + i, z0 + j, a, b)) continue;
      if (seen.add(k).size > FREE) return false;
      q.push([i + a, j + b]);
    }
  }
  return true;
}
let tryT = 0;
/* somebody who walks around in such a place is lifted to the closest free ground */
function rescue(dt, m) {
  if (m < 0.2 || fly() || RC.on || height(P.p.x, P.p.z) < -0.75) return;
  if ((tryT += dt) < 2) return;
  tryT = 0;
  if (!trapped(P.p.x, P.p.z)) return;
  for (let r = 3; r < 70; r += 2)
    for (let a = 0; a < 24; a++) {
      const x = P.p.x + Math.cos(a * 0.2618) * r,
        z = P.p.z + Math.sin(a * 0.2618) * r;
      if (east(V(x, 0, z)) !== east(P.p) || !flatAt(x, z, 4) || boxHit(x, z, 1.2) || trapped(x, z)) continue;
      P.p.set(x, height(x, z), z);
      P.v.set(0, 0, 0);
      safe.set(x, 0, z);
      return say('Back on your feet', 'That was a dead end.', 2.5);
    }
  go(HERE.k, 0, true);
}
function step(dt) {
  if (stop > 0) {
    stop -= dt;
    return;
  }
  t += dt;
  G.time += dt;
  P.cd -= dt;
  P.inv -= dt;
  P.stun -= dt;
  boost -= dt;
  night = nightNow();
  if (wait > 0 && (wait -= dt) <= 0) $('msg').className = '';
  while (G.step <= LAST && STEPS[G.step][0]()) {
    G.step++;
    if (G.step > 1) sfx.coin(5);
    opened(G.step);
  }
  askTick(dt);
  coffee -= dt;
  if ((actT -= dt) <= 0) {
    actT = 0.12;
    near1 = findAct();
  }
  if (IN) {
    stepIn(dt);
    tail1x(dt);
    return;
  }
  const held = raceStep(dt);
  let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + mv.x,
    iy = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) + mv.y,
    m = Math.hypot(ix, iy);
  if (m > 1) {
    ix /= m;
    iy /= m;
    m = 1;
  }
  if (held) {
    ix = iy = m = 0;
    P.v.set(0, 0, 0);
  }
  if (SIT) {
    if (m > 0.2) SIT = null;
    else ix = iy = m = 0;
  }
  rescue(dt, m);
  unstuckTick(dt, m);
  const wx = steerX(ix, iy),
    wz = steerZ(ix, iy),
    R = RIDE[G.ride],
    rd = at(Math.round(P.p.x / TS), Math.round(P.p.z / TS))?.id === 'road',
    sp = (R ? R.sp : 9.6) * (rd ? 1.3 : 1) * (boost > 0 ? 1.7 : 1) * (coffee > 0 && !R ? 1.3 : 1),
    ac2 = R ? 4.2 : 13;
  if (R && !fly() && P.stun <= 0) drive(dt, wx, wz, m, sp);
  else if (!R && P.stun <= 0) walk(dt, wx, wz, m, sp);
  else if (P.stun <= 0) {
    P.v.x += (wx * sp - P.v.x) * Math.min(1, dt * ac2);
    P.v.z += (wz * sp - P.v.z) * Math.min(1, dt * ac2);
    if (m > 0.1) {
      P.lean = wrapA(Math.atan2(wx, wz) - P.dir);
      P.dir += P.lean * Math.min(1, dt * 7);
    } else P.lean = 0;
  } else P.v.multiplyScalar(1 - dt * 4);
  const okGo = (...q) => canGo(...q) || canSwim(...q);
  let nx = P.p.x + P.v.x * dt,
    nz = P.p.z + P.v.z * dt;
  if (!okGo(nx, P.p.z, P.p.x, P.p.z)) {
    nx = P.p.x;
    P.v.x *= 0.5;
  }
  if (!okGo(nx, nz, P.p.x, P.p.z)) {
    nz = P.p.z;
    P.v.z *= 0.5;
  }
  if (!fly() && rampH(nx, nz) - P.p.y > 0.75) {
    bump1(P.p.x - nx, P.p.z - nz);
    nx = P.p.x;
    nz = P.p.z;
  }
  if (!fly()) {
    const r = R ? R.r : 0.5,
      x0 = nx,
      z0 = nz;
    for (let i = 0; i < 3; i++) {
      const b = boxHit(nx, nz, r);
      if (!b) break;
      const ox = b[2] + r - Math.abs(nx - b[0]),
        oz = b[2] + r - Math.abs(nz - b[1]);
      if (ox < oz) nx += (nx < b[0] ? -1 : 1) * (ox + 0.001);
      else nz += (nz < b[1] ? -1 : 1) * (oz + 0.001);
    }
    if (G.ride !== 'truck') {
      const n = near(nx, nz, 0.9 + r * 0.6, n => alive(n, 0));
      if (n) {
        const d = Math.hypot(nx - n.x, nz - n.z) || 0.01,
          q = 0.9 + r * 0.6;
        nx = n.x + ((nx - n.x) / d) * q;
        nz = n.z + ((nz - n.z) / d) * q;
      }
    }
    if (R) bump1(nx - x0, nz - z0);
  }
  {
    const d = Math.hypot(nx - P.p.x, nz - P.p.z);
    if (d < 3) far += d;
    if (far > 25) {
      tick('far', Math.round(far));
      far = 0;
    }
  }
  P.p.x = nx;
  P.p.z = nz;
  const gy = fly() ? Math.max(0, height(nx, nz)) + RIDE.ship.fly : Math.max(hover() ? -0.7 : -9, ground(nx, nz));
  actTick(dt);
  if (R && !fly() && !hover()) heave(dt, gy);
  else if (!R) climb(dt, gy);
  else {
    P.vy = P.air = 0;
    P.p.y += (gy - P.p.y) * Math.min(1, dt * (fly() ? 3 : 14));
  }
  if (R && !fly()) springs(dt);
  physics(dt);
  drawFalling(dt);
  P.ph += Math.hypot(P.v.x, P.v.z) * dt;
  if (inside(nx, nz)) safe.set(nx, 0, nz);
  else if (R && !fly() && !hover()) {
    P.p.copy(safe);
    P.v.set(0, 0, 0);
    say('Splash!', 'The water carried you back to the shore.', 2);
  }
  hitT -= dt;
  if (hitT <= 0 && !RC.on && !fly() && P.roll < 0 && !P.hold) {
    const tr = G.ride === 'truck',
      n = near(P.p.x, P.p.z, tr ? 4.6 : G.ride ? 2.7 : 2.5, n => alive(n, 0));
    if (n) {
      const k = KIND[n.kind];
      if (k === 'crystal' && !G.tools.pick) {
        if (wait <= 0) say('Too hard for bare hands.', 'You need a pickaxe.', 2);
        hitT = 0.5;
      } else {
        hitT = tr ? 0.14 : 0.32;
        if (!R) {
          P.act = 'chop';
          P.aT = 0;
          P.tn = [Math.atan2(n.x - P.p.x, n.z - P.p.z), k === 'wood' ? (G.tools.axe ? 'axe' : '') : G.tools.pick ? 'pick' : ''];
        }
        n.hp[0]--;
        n.t[0] = 0.1;
        const n1 = handful(k, (k === 'wood' && G.tools.axe) || (k === 'stone' && G.tools.pick) ? 2 : 1);
        if (n1) gain1(k, n1, FROM[k]);
        sfx.blow(k);
        gatherT = t;
        burst(V(n.x, n.y + 1.2, n.z), 5, [RES[k].k, '#fff'], 4.5);
        if (n.hp[0] <= 0) {
          n.back = 70;
          burst(V(n.x, n.y + 1.4, n.z), n.kind === 'tree' ? 6 : 16, [RES[k].k, n.kind === 'tree' ? '#5fb350' : '#fff'], 7);
          broken(n);
          sfx.fall();
          shake = Math.max(shake, 0.12);
        }
        plot(n);
        hot1.add(n);
      }
    }
  }
  for (const n of hot1) {
    let live = false;
    if (n.t[0] > 0) {
      n.t[0] -= dt;
      live = true;
      if (n.t[0] <= 0) plot(n);
    }
    if (n.hp[0] <= 0 && n.back) {
      live = true;
      if ((n.back -= dt) <= 0) {
        n.hp[0] = 3;
        plot(n);
      }
    }
    if (!live) hot1.delete(n);
  }
  const pull = has('launch') ? 6 : 3;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i],
      fl = ground(c.p.x, c.p.z);
    c.age += dt;
    c.v.y -= 26 * dt;
    c.p.addScaledVector(c.v, dt);
    if (c.p.y < fl + 0.6) {
      c.p.y = fl + 0.6;
      c.v.y *= -0.4;
      c.v.x *= 0.7;
      c.v.z *= 0.7;
    }
    if (c.age > 16) {
      coins.splice(i, 1);
      continue;
    }
    if (c.age < 0.45) continue;
    const d = Math.hypot(c.p.x - P.p.x, c.p.z - P.p.z);
    if (d < pull) {
      const k = Math.min(1, dt * (6 + (pull - d) * 5));
      c.p.x += (P.p.x - c.p.x) * k;
      c.p.z += (P.p.z - c.p.z) * k;
    }
    if (d < 1) {
      gain1('solc', 1, 'found on the ground');
      coins.splice(i, 1);
    }
  }
  tail1x(dt);
  if (home())
    for (const b of G.b)
      if (b.st >= 1 && Math.hypot(b.x - P.p.x, b.z - P.p.z) < (G.ride ? 7 : 5.6)) {
        b.tk = (b.tk || 0) - dt;
        if (b.tk <= 0) {
          b.tk = 0.05;
          const x = Math.min(b.st, b.id === 'wallet' ? 6 : 1);
          b.st -= x;
          G.earned += x;
          tick('earn', x);
          gain1('solc', x, 'from your buildings');
          const j = fxN++ % FX;
          fx[j] = { p: V(b.x, b.y + 2.6, b.z), v: V((P.p.x - b.x) * 2, 6, (P.p.z - b.z) * 2), l: 0.5, r: 0 };
          fxI.setColorAt(j, col.set(YE).multiplyScalar(1.6));
          fxI.instanceColor.needsUpdate = true;
        }
      }
  pool.k += dt;
  if (pool.k > 3) {
    pool.k = 0;
    pool.c.push({ o: pool.o, c: price() });
    pool.o = price();
    if (pool.c.length > 13) pool.c.shift();
  }
  if (home() && G.step >= 17 && !G.bridge && Math.hypot(P.p.x - 35.5, P.p.z) < 2.6) {
    const c = { wood: 30, stone: 30, solc: 20 };
    if (!lack(c)) {
      pay(c, 'for the bridge');
      G.bridge = 1;
      bridge(true);
      entry('build bridge');
      xp(40);
      shake = 0.5;
      sfx.build();
      say('The bridge is open', 'Crystals and scrap wait on the other side.', 4.5);
    }
  }
  const ci = Math.floor((P.p.x + HALF) / 10) * CELLS + Math.floor((P.p.z + HALF) / 10);
  if (!mapAll && trail[0] !== ci) {
    trail[0] = ci;
    const sn = G.seen[HERE.k] || (G.seen[HERE.k] = []),
      a = Math.floor(ci / CELLS),
      b = ci % CELLS;
    for (let i = -3; i < 4; i++)
      for (let j = -3; j < 4; j++)
        if (i * i + j * j < 11 && a + i >= 0 && a + i < CELLS && b + j >= 0 && b + j < CELLS) {
          const k = (a + i) * CELLS + b + j;
          if (!sn.includes(k)) sn.push(k);
        }
    const ks = Object.keys(G.seen);
    if (ks.length > 16) delete G.seen[ks.find(k => +k !== HERE.k && +k !== G.k)];
  }
  for (const p of POI)
    if (!G.poi.includes(p.id) && Math.hypot(p.x - P.p.x, p.z - P.p.z) < 10) {
      G.poi.push(p.id);
      const pg = grant(25, 'for a discovery');
      xp(40);
      burst(P.p.clone().add(V(0, 2, 0)), 40, [YE, PK, CY, GR], 10);
      sfx.build();
      entry(`discover ${p.id}`);
      say(p.n, `Discovered. ${pg} SOLC. ${POI.filter(q => !G.poi.includes(q.id)).length} places left on this block.`, 4);
    }
  relicTick();
  clusterRestart(dt);
  arrived -= dt;
  if (arrived <= 0 && !going && Math.abs(P.p.z) < 5 && Math.abs(Math.abs(P.p.x) - GATE) < 2.4 && !(P.p.x < 0 && HERE.k === 0))
    P.p.x > 0 ? go(HERE.k + 1, -1) : go(HERE.k - 1, 1);
  if (HERE.k === 0) {
    const a = Math.hypot(P.p.x + 15, P.p.z - 11.5) < 2.6 ? 'board' : Math.hypot(P.p.x - 15, P.p.z - 11.5) < 2.6 ? 'give' : '';
    if (a && stand !== a) social(a);
    stand = a;
  }
}
/* what goes on wherever you are */
function tail1x(dt) {
  economy(dt);
  newsTick(dt);
  dayTick(dt);
  awayTick(dt);
  nameTick(dt);
  lessonTick(dt);
  goalTick(dt);
  rankTick(dt);
  didTick(dt);
  runTick(dt);
  visitTick(dt);
  if ((sT -= dt) <= 0) {
    sT = 1;
    refresh();
  }
  if ((wvT -= dt) <= 0) {
    wvT = 0.07;
    wave();
  }
  if ((pubT -= dt) <= 0) {
    pubT = 7;
    publish();
  }
  if ((cloudT -= dt) <= 0) {
    cloudT = 40;
    cloudSave();
  }
  if ((saveT += dt) > 12) {
    saveT = 0;
    save();
  }
}
function bridge(anim) {
  const g = make(BR);
  BR.g = [g];
  if (anim) {
    g.userData.grow = 0;
    grow.push(g);
  }
}
