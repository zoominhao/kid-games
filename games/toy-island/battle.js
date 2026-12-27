const W = 1280, H = 840, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const point = (x, y) => ({ x, y });
const shift = (o, a, d) => point(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d);
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

let p, enemies, shots, blocks, drops, fx, t, info, wave, countdown, clearTime, shake, buffs, focusTarget, aimedEnemy;
let selectedShell = 1;
let oneCd = 0;
let timeLeft = 120;
let lowTimeWarned = false;
let failed = false;
let bushShake = [];
let rescueMission = null; // { animal, dir, reward, isPartner, partnerId, startedAt }
let rescueAnims = [];     // [{ animal, sx, sy, age, dur }]
let tankTrail = [];       // [{ x, y, body }] for smooth articulated toy trailer

const has = (i) => buffs[i] || 0;

function ensureUnlockedStarterAmmo() {
  if (!save.ammo || typeof save.ammo !== 'object') save.ammo = { ...INITIAL_AMMO };
  if (!Array.isArray(save.giftedShells)) save.giftedShells = [];
  for (const power of info.deck) {
    if (SHELL_TYPES[power].free) continue;
    if (!save.giftedShells.includes(power)) {
      save.ammo[power] = Math.max(save.ammo[power] || 0, INITIAL_AMMO[power] || 4);
      save.giftedShells.push(power);
    }
  }
  store();
}

function getStock(power) {
  if (SHELL_TYPES[power]?.free) return Infinity;
  return save.ammo?.[power] || 0;
}

function selectShell(power, silent = false) {
  if (!info.deck.includes(power)) return;
  if (getStock(power) <= 0) {
    AUDIO.playVoice('v-no-ammo', { force: true });
    shop(power);
    return;
  }
  selectedShell = power;
  if (!silent) AUDIO.playSfx('sfx-select', 0.65);
  renderRack();
  hud();
}

let lastSceneId = null;

function begin() {
  const randomScene = pickRandomScene(lastSceneId);
  lastSceneId = randomScene.id;
  info = stage(save.n, randomScene);
  t = wave = shake = clearTime = 0;
  oneCd = 0;
  timeLeft = info.timeLimit;
  lowTimeWarned = false;
  failed = false;
  bushShake = grass.map(() => 0);
  countdown = -1;
  focusTarget = null;
  aimedEnemy = null;
  rescueMission = null;
  rescueAnims = [];
  enemies = [];
  shots = [];
  blocks = [];
  drops = [];
  fx = [];
  buffs = {};

  ensureUnlockedStarterAmmo();
  const preferred = info.deck.find((v) => !SHELL_TYPES[v].free && getStock(v) > 0) || 1;
  selectedShell = preferred;

  p = {
    x: 640, y: 545, hp: 100, a: -Math.PI / 2, body: -Math.PI / 2,
    cd: 0, immune: 2.2, kick: 0, shield: 0, charge: 0, cheer: 0, wheel: 0,
  };
  tankTrail = Array.from({ length: 14 }, (_, i) => ({ x: p.x, y: p.y + i * 6, body: p.body }));
  if (save.homes.includes(0)) p.shield = 6;
  if (save.homes.includes(4)) p.charge = 50;

  // 中央风车 / 圣诞树实体碰撞（坦克和炮弹不能直接碾穿！）
  blocks.push({ x: 640, y: 390, r: 28, hp: Infinity, kind: 'landmark' });

  // 场景主题实体岩石/装饰障碍物（不可碾压）
  blocks.push({ x: 485, y: 255, r: 22, hp: Infinity, kind: 'rock', variant: 0 });
  blocks.push({ x: 795, y: 555, r: 22, hp: Infinity, kind: 'rock', variant: 1 });

  const flip = save.n % 2 ? 1 : -1;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      blocks.push({ x: 640 + side * (160 + i * 46), y: 408 + flip * side * (62 + info.zone * 28), r: 23, hp: 3, kind: 'brick' });
    }
    for (const y of [255, 585]) {
      blocks.push({ x: 640 + side * 320, y, r: 26, hp: 1, kind: 'box' });
    }
    for (const y of [270, 322, 374, 478, 530, 582]) {
      blocks.push({ x: 640 + side * 430, y, r: 26, hp: Infinity, kind: 'pond' });
    }
  }

  setupMission();
  spawnWave();
  resetControls();
  renderRack();
  hud();
}

function robot(x, y, type, boss = false) {
  const target = pickEnemyTarget(save.n, wave, boss, 0);
  enemies.push({
    x, y, type, boss,
    max: target,
    progress: 0,
    hp: target,
    hits: [],
    a: Math.PI / 2,
    body: 0,
    cd: 2.2 + Math.random() * 1.1,
    kick: 0,
    slow: 0,
    flash: 0,
    bounceFlash: 0,
    wind: 0,
    dash: 0,
    phase: 0,
    plates: boss ? 2 : 0,
    plateIdx: 0,
  });
}

function spawnWave() {
  wave++;
  countdown = -1;
  rescueMission = null;
  markers = [];
  const isBossWave = wave === 3 && info.boss;
  timeLeft = waveTimeLimit(save.n, wave, isBossWave);
  lowTimeWarned = false;

  if (isBossWave) {
    robot(640, 178, 6, true);
    notify(`${chiefs[info.zone]} 来了！分段凑满数字击破它！`);
    AUDIO.playVoice('v-boss', { force: true });
    return;
  }

  const spots = [
    [520, 300], [760, 300], [410, 190], [870, 190],
    [410, 620], [870, 620], [640, 180], [640, 660],
  ];
  const total = wave === 1 && save.n === 1 ? 2 : Math.min(4, 2 + (wave >= 2 ? 1 : 0) + (save.n >= 5 ? 1 : 0));
  for (let i = 0; i < total; i++) {
    const [sx, sy] = spots[(i + 2 * (wave - 1)) % spots.length];
    const spawn = point(sx, sy);
    while (terrain(spawn, 20)) spawn.y -= 46;
    if (dist(spawn, p) < 150) spawn.y = p.y > 400 ? 155 : 675;
    robot(spawn.x, spawn.y, Math.floor(Math.random() * Math.min(6, save.n + 1)));
  }
}

// 清完一波守卫坦克后，围绕中央风车生成 4 个方位的神秘营地帐篷，真人语音呼救播报正确方位！
function retryCurrentWave() {
  failed = false;
  shots = [];
  enemies = [];
  markers = [];
  rescueMission = null;
  p.hp = 100;
  p.immune = 2.5;
  wave = Math.max(0, wave - 1);
  spawnWave();
  resetControls();
  renderRack();
  hud();
}

function startDirectionalRescue() {
  const dirs = rescueDirectionSet(save.n);
  // 尽量选离玩家稍微有点距离的方位，避免原地直接碰对
  const farDirs = dirs.filter((d) => dist(d, p) > 150);
  const chosen = rand(farDirs.length ? farDirs : dirs);

  const partnerIdx = rescues.indexOf(save.n);
  const isNewPartner = wave === 1 && partnerIdx >= 0 && !save.friends.includes(partnerIdx);
  const animal = isNewPartner
    ? { icon: pals[partnerIdx], name: palNames[partnerIdx] }
    : waveAnimals[(save.n * 3 + wave) % waveAnimals.length];

  const reward = rescueReward(save.n, wave, info.boss);

  rescueMission = {
    animal,
    dir: chosen,
    baseReward: reward,
    reward,
    misses: 0,
    isPartner: isNewPartner,
    partnerId: isNewPartner ? partnerIdx : -1,
    startedAt: t,
  };

  markers = dirs.map((d) => ({
    x: d.x,
    y: d.y,
    dir: d,
    tent: true,
    correct: d.key === chosen.key,
    checked: false,
    done: false,
    animal,
    reward,
  }));

  shots = [];
  notify(`📣 ${animal.icon} ${chosen.label}（奖 ${money(reward)}）`);
  AUDIO.playVoice(chosen.voice, { force: true });
}

function terrain(o, r) {
  return blocks.find((b) => b.hp > 0 && Math.abs(o.x - b.x) < b.r + r && Math.abs(o.y - b.y) < b.r + r);
}

function move(o, a, d) {
  const next = shift(o, a, d);
  const r = o.boss ? 31 : 18;
  const x = clamp(next.x, 44, W - 44);
  const y = clamp(next.y, 66, H - 48);
  if (!terrain(point(x, o.y), r)) o.x = x;
  if (!terrain(point(o.x, y), r)) o.y = y;
}

function burst(o, color, n = 10) {
  for (let i = 0; i < n; i++) {
    fx.push({ ...point(o.x, o.y), a: Math.random() * TAU, v: 35 + Math.random() * 175, color, life: 0.25 + Math.random() * 0.35 });
  }
}

function label(o, text, color = '#fff9be') {
  fx.push({ x: o.x, y: o.y - 34, text, color, a: -Math.PI / 2, v: 42, life: 1.25 });
}

function hurt(d) {
  if (p.immune > 0 || p.shield > 0 || clearTime) return;
  const dmg = Math.max(2, d - 2 * has(2));
  p.hp = Math.max(0, p.hp - dmg);
  p.immune = 1.25;
  shake = 5;
  label(p, `-${dmg}`, '#ffb0a1');
  AUDIO.playSfx('sfx-hit', 0.5);
  if (!p.hp) {
    p.hp = 100;
    p.immune = 5;
    burst(p, '#66edff', 24);
    notify('维修车来帮忙啦！满血重新出发');
    AUDIO.playVoice('v-repair', { force: true });
  }
}

function damage(e, power) {
  if (e.hp <= 0) return;
  if (!Array.isArray(e.hits)) e.hits = [];
  const res = applyShellHit(e.progress, e.max, power);

  if (res.outcome === 'partial') {
    e.hits.push(power);
    e.progress = res.progress;
    e.hp = e.max - e.progress;
    e.flash = 0.14;
    if (has(4)) e.slow = 1.8;
    burst(e, SHELL_TYPES[power]?.color || '#ffce55', 7);
    AUDIO.playSfx('sfx-hit', 0.65);
    label(e, `+${power} → ${e.progress}/${e.max}`, '#fff59d');
    return;
  }

  if (res.outcome === 'overshoot') {
    // 空中误撞其他残血敌车：不清空原进度，只弹开提醒
    e.bounceFlash = 0.55;
    burst(e, '#ff9f43', 8);
    AUDIO.playSfx('sfx-bounce', 0.65);
    label(e, `太大啦！留着 ${e.progress}/${e.max}`, '#ffd166');
    return;
  }

  // outcome === 'exact': 正好凑满生命值！
  e.hits.push(power);
  if (e.plates > 0) {
    e.plates--;
    e.plateIdx++;
    e.max = pickEnemyTarget(save.n, wave, true, e.plateIdx);
    e.progress = 0;
    e.hp = e.max;
    e.hits = [];
    shake = 7;
    burst(e, '#ffce44', 24);
    fx.push({ x: e.x, y: e.y, ring: true, color: '#ffdf49', life: 0.45, maxLife: 0.45, a: 0, v: 0 });
    AUDIO.playSfx('sfx-boom', 0.85);
    AUDIO.playVoice('v-boss-plate', { force: true });
    label(e, '装甲碎裂！', '#ffdf49');
    notify(`击碎一层装甲！下一层数字是 ${e.max}`);
    return;
  }

  e.progress = e.max;
  e.hp = 0;
  p.cheer = 0.45;
  shake = e.boss ? 10 : 4;
  burst(e, '#ff9f43', 24);
  fx.push({ x: e.x, y: e.y, ring: true, color: '#ffdf49', life: 0.42, maxLife: 0.42, a: 0, v: 0 });
  AUDIO.playSfx('sfx-boom', 0.85);
  AUDIO.playVoice(rand(['v-exact-1', 'v-exact-2', 'v-exact-3']), { cooldownMs: 2200 });
  label(e, `正好 ${e.max}！击破！`, '#ffdf49');
  const coinBonus = (e.boss ? 500 : save.n >= 5 ? 100 : 50) * (1 + has(6));
  drops.push({ ...point(e.x, e.y), cash: coinBonus, age: 0 });
  p.charge = Math.min(100, p.charge + 35);
  if (has(7)) repair(6);
}

function shoot(o, a, v, power, hostile = false, target = null) {
  shots.push({
    ...shift(o, a, 22),
    a,
    v,
    power,
    hostile,
    target: hostile ? null : target,
    life: hostile ? 3.8 : 2.6,
    color: hostile ? '#ff443b' : (SHELL_TYPES[power]?.color || '#ffdc27'),
  });
  o.kick = 1;
}

function playerStep(dt) {
  const { x, y } = steer();
  if (x || y) {
    p.body = Math.atan2(y, x);
    const spd = 212 + 26 * has(0) + (save.pal === 0 ? 22 : 0);
    const ox = p.x, oy = p.y;
    move(p, p.body, dt * spd * Math.min(1, Math.hypot(x, y)));
    const moved = Math.hypot(p.x - ox, p.y - oy);
    if (moved > 0.5) {
      p.wheel = (p.wheel || 0) + moved * 0.25;
      const head = tankTrail[0];
      if (!head || dist(head, p) >= 6) {
        tankTrail.unshift({ x: p.x, y: p.y, body: p.body });
        if (tankTrail.length > 26) tankTrail.pop();
      }
      // 坦克钻过草丛时，草丛沙沙晃动并抖落树叶！
      grass.forEach(([gx, gy], idx) => {
        if (Math.abs(p.x - gx - 32) < 52 && Math.abs(p.y - gy) < 28) {
          bushShake[idx] = 0.45;
          if (Math.random() < 0.22) {
            fx.push({ x: p.x + (Math.random() - 0.5) * 28, y: p.y - 8, a: Math.random() * TAU, v: 36, color: '#a3e635', life: 0.45 });
          }
        }
      });
    }
    if (Math.floor(t * 16) !== Math.floor((t - dt) * 16)) {
      fx.push({ ...shift(p, p.body, -19), a: p.body, v: 0, life: 0.5, track: true });
    }
  }
  oneCd = Math.max(0, oneCd - dt);
  for (const k of ['immune', 'kick', 'cd', 'shield', 'cheer']) {
    p[k] = Math.max(0, p[k] - dt * (k === 'kick' ? 7 : 1));
  }
  aim();
}

// 稳态锁定：一旦锁定了某辆敌车，就一直锁死直到打爆或小朋友手动点另一辆车，绝不因为别的敌车走近而偷偷换目标！
function aim() {
  const targets = enemies.filter((e) => e.hp > 0).sort((a, b) => dist(p, a) - dist(p, b));
  if (!targets.length) {
    focusTarget = null;
    aimedEnemy = null;
    p.a = p.body;
    return;
  }
  if (!targets.includes(focusTarget)) {
    focusTarget = targets[0];
  }
  aimedEnemy = focusTarget;
  p.a = angle(p, aimedEnemy);
}

function pressFire() {
  unlock();
  if (p.cd > 0) return;
  aim();

  if (getStock(selectedShell) <= 0) {
    selectedShell = 1;
    renderRack();
  }

  const power = selectedShell;
  // +1 免费炮弹有 2 秒冷却，防无脑狂按；其他付费大炮弹不受 +1 CD 限制
  if (power === 1 && oneCd > 0) {
    AUDIO.playSfx('sfx-select', 0.35);
    return;
  }

  // 防超发保护：如果这发炮弹会让当前锁定敌车超过目标生命值，直接发不出去，不浪费炮弹也不清空进度！
  if (aimedEnemy && wouldOvershoot(aimedEnemy.progress, aimedEnemy.max, power)) {
    AUDIO.playSfx('sfx-bounce', 0.72);
    AUDIO.playVoice('v-overshoot-2', { cooldownMs: 3200 });
    const fireBtn = $('fire');
    if (fireBtn) {
      fireBtn.classList.remove('blocked');
      void fireBtn.offsetWidth;
      fireBtn.classList.add('blocked');
    }
    const attempted = aimedEnemy.progress + power;
    const msg = aimedEnemy.progress > 0
      ? `🚫 ${aimedEnemy.progress}+${power}=${attempted} 超过 ${aimedEnemy.max}，换小炮弹！`
      : `🚫 +${power} 超过 ${aimedEnemy.max}，换小炮弹！`;
    notify(msg);
    label(p, '太大发不出！', '#ffd166');
    return;
  }

  const spec = SHELL_TYPES[power];
  if (!spec.free) {
    save.ammo[power] = Math.max(0, (save.ammo[power] || 0) - 1);
    store();
  } else {
    oneCd = shellCooldown(1);
  }

  p.cd = shellCooldown(power === 1 ? 2 : power);
  shoot(p, p.a, 540, power, false, aimedEnemy);
  AUDIO.playSfx('sfx-shoot', 0.72);

  if (!spec.free && getStock(power) === 0) {
    selectedShell = 1;
    notify(`🛒 +${power} 炮弹空了`);
    AUDIO.playVoice('v-no-ammo', { cooldownMs: 4000 });
  }
  renderRack();
  hud();
}

function attack(e) {
  const boss = e.boss;
  const z = info.zone;
  if ((e.type === 3 || (boss && z === 0)) && e.phase % 2 === 1) {
    e.dash = 0.45;
  } else if (boss) {
    const total = z === 0 ? 6 : z === 1 ? 8 : 10;
    for (let i = 0; i < total; i++) shoot(e, e.a + i * TAU / total, 138, 10, true);
  } else {
    const pattern = e.type === 4 ? [-0.28, 0, 0.28] : [0];
    for (const a of pattern) shoot(e, e.a + a, e.type === 5 ? 255 : 145, e.type === 2 ? 12 : 7, true);
  }
  e.phase++;
  e.cd = boss ? 1.85 : save.n === 1 ? 3.5 : 2.3 + Math.random();
}

function enemyStep(e, dt) {
  e.slow = Math.max(0, e.slow - dt);
  e.flash = Math.max(0, e.flash - dt);
  e.bounceFlash = Math.max(0, e.bounceFlash - dt);
  e.kick = Math.max(0, e.kick - dt * 8);

  const speed = [48, 86, 34, 70, 48, 56, 62][e.type] * (e.slow > 0 ? 0.35 : 1);
  const gap = dist(p, e);

  if (e.dash > 0) {
    move(e, e.a, dt * 370);
    e.dash -= dt;
  } else if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) attack(e);
  } else {
    e.a = angle(e, p);
    e.cd -= dt;
    const reach = e.type === 5 ? 360 : e.type === 3 ? 110 : 185;
    e.body = e.a + (gap > reach ? 0.22 * Math.sin(t) : gap < reach * 0.65 ? Math.PI : 1.57);
    move(e, e.body, speed * dt);
    if (e.cd <= 0 && gap < 470 && !hiddenInGrass() && e.slow <= 0) {
      e.wind = e.boss ? 0.95 : 0.78;
    }
  }

  for (const other of enemies) {
    if (e !== other && dist(e, other) < 58) move(e, angle(other, e), dt * 80);
  }
  if (gap < (e.boss ? 58 : 40)) {
    hurt(8);
    move(e, angle(p, e), dt * 180);
  }
}

function bulletStep(b, dt) {
  // 玩家炮弹轻度追踪自己锁定的那辆敌车，确保小朋友凑好的数字准确命中目标！
  if (!b.hostile && b.target && b.target.hp > 0) {
    b.a = angle(b, b.target);
  }
  Object.assign(b, shift(b, b.a, b.v * dt));
  b.life -= dt;

  const wall = terrain(b, 4);
  if (wall && wall.kind !== 'pond') {
    if (--wall.hp === 0) {
      burst(wall, '#ffa949');
      if (wall.kind === 'box') drops.push({ ...point(wall.x, wall.y), kit: 30, age: 0 });
    }
    b.life = 0;
    return;
  }

  if (b.hostile) {
    if (dist(b, p) < 25) {
      if (has(5)) {
        b.life = 0;
        burst(p, '#9affff', 8);
        AUDIO.playSfx('sfx-bounce', 0.45);
        return;
      }
      hurt(b.power);
      b.life = 0;
    }
    return;
  }

  // 若锁定目标仍存活，只判定命中锁定目标，绝不被路过的其他敌车半路挡刀打错！
  let e = null;
  if (b.target && b.target.hp > 0) {
    if (dist(b, b.target) < (b.target.boss ? 48 : 30)) e = b.target;
  } else {
    e = enemies.find((o) => o.hp > 0 && dist(b, o) < (o.boss ? 45 : 27));
  }
  if (!e) return;
  damage(e, b.power);
  b.life = 0;
}

function nextGroup(dt) {
  if (enemies.length || clearTime) return;

  // 清完当前波敌人 -> 触发方位搜救任务
  if (!rescueMission && countdown < 0) {
    startDirectionalRescue();
    return;
  }

  // 等待玩家根据风车罗盘方位找到关着小动物的帐篷
  if (rescueMission) return;

  if (countdown >= 0 && (countdown -= dt) <= 0) {
    spawnWave();
  }
}

function tick(dt) {
  if (failed || completed) return;
  t += dt;
  shake = Math.max(0, shake - dt * 23);
  for (let i = 0; i < bushShake.length; i++) bushShake[i] = Math.max(0, bushShake[i] - dt);

  // 每小局独立倒计时（波间选帮手或过关过渡时自动冻结，只剩 20 秒语音提醒，归零触发本小局重试）
  if (!clearTime && countdown < 0) {
    timeLeft = Math.max(0, timeLeft - dt);
    if (timeLeft <= 20 && !lowTimeWarned) {
      lowTimeWarned = true;
      AUDIO.playVoice('v-time-low', { force: true });
      notify('⏰ 只剩 20 秒！快加油！');
    }
    if (timeLeft <= 0) {
      failed = true;
      timeOutFail();
      return;
    }
  }

  playerStep(dt);
  for (const e of enemies) enemyStep(e, dt);
  for (const b of shots) bulletStep(b, dt);
  shots = shots.filter((b) => b.life > 0);
  enemies = enemies.filter((e) => e.hp > 0);
  for (const f of fx) {
    Object.assign(f, shift(f, f.a, f.v * dt));
    f.life -= dt;
  }
  fx = fx.filter((f) => f.life > 0);
  // 营救演出动画：先在原地跳起冒爱心欢呼，再沿抛物线跃入坦克座舱！
  for (const a of rescueAnims) {
    a.age += dt;
    if (a.age >= a.dur && !a.landed) {
      a.landed = true;
      onAnimalBoarded(a.animal);
    }
  }
  rescueAnims = rescueAnims.filter((a) => !a.landed);
  missionStep(dt);
  nextGroup(dt);
  if (clearTime && (clearTime -= dt) <= 0) finish();
  hud();
}
