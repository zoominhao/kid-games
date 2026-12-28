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
let lowHpWarned = false;
let tankGoSpoken = false;
let failed = false;
let bushShake = [];
let grass = [];
let gateOpen = false;         // 本关打完后东侧石拱门打开，坦克直接开进去过关！
let stageTransition = null;   // { mode: 'enter' | 'exit', age, dur, fromX, fromY, toX, toY, onDone }
let poemStage = null;         // 📜 实景诗文封印状态：{ poem, lineIdx, charIdx, targets, done, wrongStreak, peekUntil, totalChars, hitChars, reward }
let runeOrbs = [];            // 破封仪式感：打中正确汉字后，金色符文流星沿弧线飞向东侧石拱封印门！
let sealShatter = null;       // 破封大高潮演出：{ age, dur, text }
let mortars = [];             // 💣 迫击炮车红色预警落点圈
let healBeams = [];           // 🚑 维修工程车绿色维修光束
let airdropCrate = null;      // 🪂 方位降落伞空投补给箱
let airdropTimer = 0;
let twinSeq = 1;
let rescueMission = null;     // { animal, dir, reward, isPartner, partnerId, startedAt }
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
let lastLayoutId = null;

function begin(withEnterAnim = false) {
  const randomScene = pickRandomScene(lastSceneId);
  const randomLayout = pickRandomLayout(lastLayoutId);
  lastSceneId = randomScene.id;
  lastLayoutId = randomLayout.id;
  info = stage(save.n, randomScene, randomLayout);
  t = wave = shake = clearTime = 0;
  oneCd = 0;
  timeLeft = info.timeLimit;
  lowTimeWarned = false;
  lowHpWarned = false;
  tankGoSpoken = false;
  failed = false;
  gateOpen = false;
  poemStage = null;
  runeOrbs = [];
  sealShatter = null;
  grass = info.layout.grass || [];
  bushShake = grass.map(() => 0);
  countdown = -1;
  focusTarget = null;
  aimedEnemy = null;
  rescueMission = null;
  rescueAnims = [];
  enemies = [];
  shots = [];
  blocks = buildLayoutBlocks(info.layout);
  drops = [];
  fx = [];
  mortars = [];
  healBeams = [];
  airdropCrate = null;
  airdropTimer = 0;
  buffs = {};

  ensureUnlockedStarterAmmo();
  const preferred = info.deck.find((v) => !SHELL_TYPES[v].free && getStock(v) > 0) || 1;
  selectedShell = preferred;

  const startX = withEnterAnim ? -26 : 640;
  const startY = withEnterAnim ? 420 : 545;
  p = {
    x: startX, y: startY, hp: 100, a: withEnterAnim ? 0 : -Math.PI / 2, body: withEnterAnim ? 0 : -Math.PI / 2,
    cd: 0, immune: 2.2, kick: 0, shield: 0, charge: 0, cheer: 0, wheel: 0, hurtFlash: 0, chill: 0,
  };
  tankTrail = Array.from({ length: 14 }, (_, i) => ({ x: p.x - (withEnterAnim ? i * 6 : 0), y: p.y + (withEnterAnim ? 0 : i * 6), body: p.body }));
  if (save.homes.includes(0)) p.shield = 6;
  if (save.tankTopper === 'flag') p.shield = (p.shield || 0) + 3;
  if (save.tankFront === 'energy') p.shield = (p.shield || 0) + 2;
  if (save.homes.includes(4)) p.charge = 50;

  stageTransition = withEnterAnim
    ? { mode: 'enter', age: 0, dur: 0.92, fromX: -26, fromY: 420, toX: 118, toY: 420, heading: 0, onDone: null }
    : null;

  setupMission();
  spawnWave();
  resetControls();
  renderRack();
  hud();
}

// 📜 在当前实景地图直接升起「过关诗文木靶」，自然融入当前天气/地形，打对诗句震碎东侧石拱封印门即可进入下一关！
function startGatePoemSeal(poemObj = null, isPractice = false) {
  clearTime = 0; // 关键防呆：立即归零防止 60fps 重复触发重刷！
  const poem = poemObj || pickCatalogPoem(save.poemIdx || 0);
  shots = [];
  enemies = [];
  markers = [];
  rescueMission = null;
  focusTarget = null;
  aimedEnemy = null;
  gateOpen = false;
  runeOrbs = [];
  sealShatter = null;

  const targets = buildScenePoemTargets(poem, 0, blocks);
  const totalChars = (poem.lines[0]?.length || 5) + (poem.lines[1]?.length || 5);
  poemStage = {
    poem,
    lineIdx: 0,
    charIdx: 0,
    targets,
    done: false,
    inScene: true,
    isPractice,
    wrongStreak: 0,
    peekUntil: 0,
    totalChars,
    hitChars: 0,
    startedAt: t,
    reward: 200, // 每首诗破封奖 2 元（回调为耐玩节制节奏）
  };
  for (const tg of targets) {
    tg.spawnAge = 0;
    fx.push({ x: tg.x, y: tg.y, ring: true, color: '#ffdf49', life: 0.45, maxLife: 0.45, a: 0, v: 0 });
  }
  fx.push({ x: W - 36, y: 420, ring: true, color: '#ffdf49', life: 0.75, maxLife: 0.75, a: 0, v: 0 });
  AUDIO.playSfx('sfx-select', 0.85);
  hud();
  notify(`📜 诗文封印《${poem.title}》· 点汉字靶子再开炮！`);
  AUDIO.speakPoem(poem, 'v-poem-guide');
}

function startPoemStage(poemObj = null) {
  startGatePoemSeal(poemObj, true);
}

function openExitGate() {
  if (gateOpen) return;
  gateOpen = true;
  burst(point(W - 36, 420), '#ffdf49', 26);
  fx.push({ x: W - 36, y: 420, ring: true, color: '#ffdf49', life: 0.7, maxLife: 0.7, a: 0, v: 0 });
  AUDIO.playSfx('sfx-win', 0.8);
  AUDIO.playVoice('v-gate-open', { force: true });
  notify('🏰 右侧石拱门开了！开坦克冲进去过关！');
  hud();
}

function pickPoemTargetAtPoint(pos) {
  if (!poemStage || poemStage.done) return null;
  let best = null, bestD = Infinity;
  for (const tgt of poemStage.targets) {
    if (tgt.hit) continue;
    const d = dist(tgt, pos);
    if (d < 62 && d < bestD) { bestD = d; best = tgt; }
  }
  return best;
}

function robot(x, y, type, boss = false, extra = {}) {
  const target = extra.max || pickEnemyTarget(save.n, wave, boss, 0);
  const e = {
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
    stun: 0,
    flash: 0,
    bounceFlash: 0,
    wind: 0,
    dash: 0,
    phase: 0,
    plates: boss ? 2 : 0,
    plateIdx: 0,
    parityShield: type === 7 ? (extra.parityShield || rand(['even', 'odd'])) : null,
    twinId: extra.twinId || 0,
    twinRule: extra.twinRule || '',
    healCd: 4.5,
  };
  enemies.push(e);
  return e;
}

function spawnDirectionalAirdrop() {
  if (airdropCrate || poemStage || gateOpen) return;
  const dirs = rescueDirectionSet(save.n, info.landmark?.id || 'windmill');
  const far = dirs.filter((d) => dist(d, p) > 170);
  const chosen = rand(far.length ? far : dirs);
  const rw = airdropShellReward(save.n);
  airdropCrate = { x: chosen.x, y: chosen.y, dir: chosen, reward: rw, fall: 1.0, age: 0 };
  notify(`🪂 空投补给！${chosen.label}（免费 +${rw.power} 炮弹 ×${rw.qty}）`);
  AUDIO.playVoiceSequence(['v-airdrop-in', chosen.voice], { force: true });
}

function spawnWave() {
  wave++;
  countdown = -1;
  rescueMission = null;
  markers = [];
  mortars = [];
  healBeams = [];
  const isBossWave = wave === 3 && info.boss;
  timeLeft = waveTimeLimit(save.n, wave, isBossWave);
  lowTimeWarned = false;
  // 第 3 关起，每关第 2 波战斗中途触发 1 次「🪂 方位空投免费大炮弹补给箱」！
  airdropTimer = (!isBossWave && save.n >= 3 && wave === 2 && !airdropCrate) ? 8.5 : 0;

  if (isBossWave) {
    robot(640, 178, 6, true);
    notify(`${chiefs[info.zone]} 来了！分段凑满数字击破它！`);
    AUDIO.playVoice('v-boss', { force: true });
    return;
  }

  const spots = (info.layout && info.layout.spawns && info.layout.spawns.length)
    ? info.layout.spawns
    : [
      [520, 300], [760, 300], [410, 190], [870, 190],
      [410, 620], [870, 620], [640, 180], [640, 660],
    ];
  const pickSafeSpot = (idx) => {
    const [sx, sy] = spots[(idx + 2 * (wave - 1)) % spots.length];
    const spawn = point(sx, sy);
    let tries = 0;
    while (terrain(spawn, 22) && tries++ < 6) spawn.y = spawn.y > 400 ? spawn.y - 46 : spawn.y + 46;
    if (dist(spawn, p) < 150) spawn.y = p.y > 400 ? 155 : 675;
    return spawn;
  };

  const total = wave === 1 && save.n === 1 ? 2 : Math.min(4, 2 + (wave >= 2 ? 1 : 0) + (save.n >= 5 ? 1 : 0));
  const pool = unlockedEnemyTypes(save.n);
  let spawned = 0;
  let announcedVoice = null;

  // ⚖️ 第 7 关起第 1 波：必刷一对「激光双子战车」（比较大小先打对目标，激光崩断晕眩另一辆！）
  if (save.n >= 7 && wave === 1 && total >= 2) {
    const tid = twinSeq++;
    const rule = rand(['big', 'small']);
    const v1 = pickEnemyTarget(save.n, wave, false, 0);
    const v2 = v1 + (Math.random() < 0.5 ? 6 : 8);
    const s1 = pickSafeSpot(0), s2 = pickSafeSpot(1);
    robot(s1.x, s1.y, 8, false, { max: v1, twinId: tid, twinRule: rule });
    robot(s2.x, s2.y, 8, false, { max: v2, twinId: tid, twinRule: rule });
    spawned += 2;
    announcedVoice = rule === 'big' ? 'v-twin-big' : 'v-twin-small';
    notify(rule === 'big' ? '⚖️ 激光双子战车！先击破数字更大的那一辆！' : '⚖️ 激光双子战车！先击破数字更小的那一辆！');
  }

  // 🚁 第 6 关起第 2 波：必刷 1 架「奇偶护盾无人机」（能飞越河道砖墙，需匹配单/双数炮弹破盾！）
  if (save.n >= 6 && wave === 2 && spawned < total) {
    const sp = pickSafeSpot(spawned++);
    const sh = rand(['even', 'odd']);
    robot(sp.x, sp.y, 7, false, { parityShield: sh });
    announcedVoice = sh === 'even' ? 'v-drone-even' : 'v-drone-odd';
    notify(sh === 'even' ? '🚁 双数护盾无人机！用 2 / 10 / 20 双数炮弹破盾！' : '🚁 单数护盾无人机！用 1 / 3 / 5 单数炮弹破盾！');
  }

  // 🚑 / ❄️ / 💣 第 8/9/10 关起逐步登场维修工程车、冰霜喷射车、滚筒迫击炮车！
  if (save.n >= 8 && wave === 2 && spawned < total) {
    const sp = pickSafeSpot(spawned++);
    const specType = save.n >= 10 && Math.random() < 0.45 ? 11 : save.n >= 9 && Math.random() < 0.5 ? 10 : 9;
    robot(sp.x, sp.y, specType);
    if (!announcedVoice) {
      announcedVoice = specType === 11 ? 'v-mortar-in' : specType === 10 ? 'v-frost-in' : 'v-medic-in';
    }
  }

  while (spawned < total) {
    const sp = pickSafeSpot(spawned++);
    const normalPool = pool.filter((x) => x !== 8);
    const chosen = rand(normalPool);
    robot(sp.x, sp.y, chosen);
    if (!announcedVoice && chosen >= 7) {
      announcedVoice = chosen === 7 ? 'v-drone-even' : chosen === 9 ? 'v-medic-in' : chosen === 10 ? 'v-frost-in' : 'v-mortar-in';
    }
  }
  if (announcedVoice) AUDIO.playVoice(announcedVoice, { force: true });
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

function startDirectionalRescue(timeBonus = null) {
  const dirs = rescueDirectionSet(save.n, info.landmark?.id || 'windmill');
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
  const bonusTxt = timeBonus && timeBonus.cash > 0 ? `${timeBonus.label} +${money(timeBonus.cash)} · ` : '';
  notify(`${bonusTxt}📣 ${animal.icon} ${chosen.label}（奖 ${money(reward)}）`);
  if (timeBonus && timeBonus.cash >= 150) {
    AUDIO.playVoiceSequence(['v-time-bonus', chosen.voice], { force: true });
  } else {
    AUDIO.playVoice(chosen.voice, { force: true });
  }
}

function terrain(o, r) {
  return blocks.find((b) => b.hp > 0 && Math.abs(o.x - b.x) < b.r + r && Math.abs(o.y - b.y) < b.r + r);
}

function move(o, a, d) {
  const next = shift(o, a, d);
  const r = o.boss ? 31 : 18;
  // 当东侧石拱门开启时，允许玩家坦克顺畅驶入右侧石拱通道！
  const inEastArch = gateOpen && o === p && Math.abs(next.y - 420) < 64;
  const x = clamp(next.x, 44, inEastArch ? W - 12 : W - 44);
  const y = clamp(next.y, 66, H - 48);
  // 🚁 无人机 (type 7) 凌空飞越河道与砖墙！
  if (o.type === 7) { o.x = x; o.y = y; return; }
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

function inFlightPaidCount(power) {
  return shots.filter((b) => !b.hostile && b.power === power).length;
}

function consumePaidShell(power) {
  const spec = SHELL_TYPES[power];
  if (!spec || spec.free) return;
  save.ammo[power] = Math.max(0, (save.ammo[power] || 0) - 1);
  store();
  if (getStock(power) === 0 && selectedShell === power) {
    selectedShell = 1;
    notify(`🛒 +${power} 炮弹空了`);
    AUDIO.playVoice('v-no-ammo', { cooldownMs: 4000 });
  }
  renderRack();
  hud();
}

function hurt(d) {
  if (p.immune > 0 || p.shield > 0 || clearTime || poemStage || gateOpen) return;
  const frontArmor = save.tankFront || (save.tankTopper === 'bumper' ? 'bumper' : 'none');
  const dmg = Math.max(4, d - 2 * has(2) - (frontArmor === 'bumper' || frontArmor === 'shark' ? 2 : 0));
  p.hp = Math.max(0, p.hp - dmg);
  p.immune = 0.95;
  p.hurtFlash = 0.28;
  shake = 9;
  burst(p, '#ff6b6b', 10);
  label(p, `-${dmg}`, '#ff7875');
  AUDIO.playPlayerHit();
  if (p.hp > 0 && p.hp <= 30 && !lowHpWarned) {
    lowHpWarned = true;
    AUDIO.playVoice('v-hp-low', { force: true });
    notify('⚠️ 生命值告急，小心躲避敌方炮弹！');
  }
  if (p.hp <= 0) {
    p.hp = 0;
    failed = true;
    AUDIO.setEngineMoving(false);
    burst(p, '#ff6b6b', 26);
    AUDIO.playSfx('sfx-boom', 0.85);
    hud();
    failModal('hp');
  }
}

function damage(e, power) {
  if (e.hp <= 0) return;
  if (!Array.isArray(e.hits)) e.hits = [];

  // 🚁 奇偶护盾无人机：必须先用匹配单/双数炮弹破盾（打错弹开，不扣付费炮弹！）
  if (e.parityShield) {
    if (!matchesParityShield(e.parityShield, power)) {
      e.bounceFlash = 0.55;
      burst(e, e.parityShield === 'even' ? '#38bdf8' : '#f59e0b', 8);
      AUDIO.playSfx('sfx-bounce', 0.72);
      AUDIO.playVoice(e.parityShield === 'even' ? 'v-drone-even' : 'v-drone-odd', { cooldownMs: 3600 });
      label(e, e.parityShield === 'even' ? '🛡️ 需双数炮弹!' : '🛡️ 需单数炮弹!', '#fef08a');
      return;
    }
    e.parityShield = null;
    fx.push({ x: e.x, y: e.y, ring: true, color: '#60efff', life: 0.45, maxLife: 0.45, a: 0, v: 0 });
    AUDIO.playVoice('v-drone-break', { force: true });
    label(e, '💥 奇偶护盾破啦!', '#60efff');
  }

  const res = applyShellHit(e.progress, e.max, power);

  if (res.outcome === 'partial') {
    consumePaidShell(power);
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
    // 空中误撞其他残血敌车：不清空原进度，也不扣付费炮弹，只弹开提醒
    e.bounceFlash = 0.55;
    burst(e, '#ff9f43', 8);
    AUDIO.playSfx('sfx-bounce', 0.65);
    label(e, `太大啦！留着 ${e.progress}/${e.max}`, '#ffd166');
    return;
  }

  // outcome === 'exact': 正好凑满生命值！此时才扣除 1 发付费炮弹
  consumePaidShell(power);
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
  const coinBonus = enemyKillReward(save.n, e.boss) * (1 + has(6)) + (save.tankTopper === 'crown' || save.tankTopper === 'cat' ? 10 : 0);
  drops.push({ ...point(e.x, e.y), cash: coinBonus, age: 0 });
  if (typeof spawnBillBurst === 'function') spawnBillBurst(e, coinBonus);

  // ⚖️ 激光双子战车：若按「先打大 / 先打小」顺序击破，激光立刻崩断、另一辆晕眩 4.2 秒 + 奖励 5 角！
  if (e.twinId) {
    const partner = enemies.find((o) => o !== e && o.hp > 0 && o.twinId === e.twinId);
    if (partner) {
      partner.twinId = 0;
      if (checkTwinTargetOrder(e.twinRule, e.max, partner.max)) {
        partner.stun = 4.2;
        partner.wind = 0;
        burst(partner, '#fde047', 16);
        fx.push({ x: partner.x, y: partner.y, ring: true, color: '#fde047', life: 0.5, maxLife: 0.5, a: 0, v: 0 });
        label(partner, '⚡ 晕住啦!', '#fde047');
        drops.push({ x: e.x - 20, y: e.y + 14, cash: 50, age: 0 });
        AUDIO.playVoice('v-twin-win', { force: true });
      }
    }
  }
  // 💎 击破敌车（35%）或 Boss（100%）随机掉落一颗科普宝石收藏！
  if (typeof GEM_CATALOG !== 'undefined' && (e.boss || Math.random() < 0.35)) {
    const gem = rand(GEM_CATALOG);
    drops.push({ x: e.x + 22, y: e.y - 12, gem, age: 0 });
  }
  if (has(7)) repair(6);
}

function shoot(o, a, v, power, hostile = false, target = null, frost = false) {
  shots.push({
    ...shift(o, a, 22),
    a,
    v,
    power,
    hostile,
    frost,
    target: hostile ? null : target,
    life: hostile ? 3.8 : 2.6,
    color: frost ? '#38bdf8' : hostile ? '#ff443b' : (SHELL_TYPES[power]?.color || '#ffdc27'),
  });
  o.kick = 1;
}

function playerStep(dt) {
  const { x, y } = steer();
  let moved = 0;
  if (x || y) {
    p.body = Math.atan2(y, x);
    const spd = (212 + 26 * has(0) + (save.pal === 0 ? 22 : 0))
      * (save.tankTopper === 'propeller' ? 1.12 : save.tankTopper === 'star' ? 1.08 : 1)
      * ((p.chill || 0) > 0 ? 0.62 : 1);
    const ox = p.x, oy = p.y;
    move(p, p.body, dt * spd * Math.min(1, Math.hypot(x, y)));
    moved = Math.hypot(p.x - ox, p.y - oy);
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
      fx.push({ ...shift(p, p.body, -19), a: p.body, v: 0, life: 0.55, track: true, trail: save.tankTrail || 'none', hue: Math.floor(t * 240) % 360 });
    }
  }
  if (moved > 0.6 && !tankGoSpoken && !stageTransition) {
    tankGoSpoken = true;
    AUDIO.playVoice('v-tank-go', { cooldownMs: 4000 });
  }
  AUDIO.setEngineMoving(moved > 0.4);
  oneCd = Math.max(0, oneCd - dt);
  for (const k of ['immune', 'kick', 'cd', 'shield', 'cheer', 'hurtFlash', 'chill']) {
    p[k] = Math.max(0, (p[k] || 0) - dt * (k === 'kick' ? 7 : 1));
  }
  aim();
}

// 稳态锁定：一旦锁定了某辆敌车或汉字靶子，就一直锁死直到打爆或手动换目标！
function aim() {
  const pool = poemStage
    ? (poemStage.done ? [] : poemStage.targets.filter((tg) => !tg.hit))
    : enemies.filter((e) => e.hp > 0);
  const targets = pool.sort((a, b) => dist(p, a) - dist(p, b));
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
  if (stageTransition || p.cd > 0) return;
  aim();

  // 📜 古诗靶场：无限免费练习炮弹，不扣弹药、无 CD、点中锁定汉字靶子就能发射！
  if (poemStage) {
    if (poemStage.done) return;
    p.cd = 0.28;
    shoot(p, p.a, 620, 1, false, aimedEnemy);
    AUDIO.playSfx('sfx-shoot', 0.72);
    return;
  }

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
    // 付费炮弹：开炮瞬间不扣库存，真正打中敌车才扣！同时防在飞数量超过剩余库存
    if (getStock(power) <= inFlightPaidCount(power)) return;
  } else {
    oneCd = shellCooldown(1);
  }

  p.cd = shellCooldown(power === 1 ? 2 : power);
  shoot(p, p.a, 540, power, false, aimedEnemy);
  if (save.tankTopper === 'bow') burst(shift(p, p.a, 24), '#f472b6', 6);
  if (save.tankTrail === 'star') burst(shift(p, p.a, 26), '#fde047', 8);
  AUDIO.playSfx('sfx-shoot', 0.72);
  renderRack();
  hud();
}

function attack(e) {
  const boss = e.boss;
  const z = info.zone;
  if (e.type === 9) {
    // 🚑 维修工程车不直接打玩家，改为维修受损队友
    e.cd = 4.2;
    return;
  }
  if (e.type === 10) {
    // ❄️ 冰霜喷射车发射减速雪球
    shoot(e, e.a, 175, 12, true, null, true);
  } else if (e.type === 11) {
    // 💣 滚筒迫击炮车：在玩家当前位置画出红色地面轰炸预警圈，1.55 秒后爆炸！
    mortars.push({ x: p.x, y: p.y, r: 54, age: 0, dur: 1.55 });
    e.kick = 1;
    AUDIO.playSfx('sfx-shoot', 0.5);
  } else if ((e.type === 3 || (boss && z === 0)) && e.phase % 2 === 1) {
    e.dash = 0.45;
  } else if (boss) {
    const total = z === 0 ? 6 : z === 1 ? 8 : 10;
    for (let i = 0; i < total; i++) shoot(e, e.a + i * TAU / total, 146, 20, true);
  } else {
    const pattern = e.type === 4 ? [-0.28, 0, 0.28] : [0];
    for (const a of pattern) shoot(e, e.a + a, e.type === 5 ? 255 : 152, e.type === 2 ? 22 : 15, true);
  }
  e.phase++;
  e.cd = boss ? 1.85 : e.type === 11 ? 3.4 : save.n === 1 ? 3.5 : 2.3 + Math.random();
}

function enemyStep(e, dt) {
  e.slow = Math.max(0, e.slow - dt);
  e.stun = Math.max(0, (e.stun || 0) - dt);
  e.flash = Math.max(0, e.flash - dt);
  e.bounceFlash = Math.max(0, e.bounceFlash - dt);
  e.kick = Math.max(0, e.kick - dt * 8);
  if (e.stun > 0) return;

  // 🚑 维修工程车：每 5.2 秒给血量进度最高的队友回退 1~2 点，迫使小车长手动锁定先消灭它！
  if (e.type === 9) {
    e.healCd = (e.healCd || 4.5) - dt;
    if (e.healCd <= 0) {
      e.healCd = 5.2;
      const ally = enemies.filter((o) => o !== e && o.hp > 0 && o.progress > 0).sort((a, b) => b.progress - a.progress)[0];
      if (ally) {
        const undo = Math.min(2, ally.progress);
        ally.progress -= undo;
        ally.hp = ally.max - ally.progress;
        healBeams.push({ sx: e.x, sy: e.y, tx: ally.x, ty: ally.y, life: 0.55 });
        label(ally, `🔧 修回 -${undo}`, '#4ade80');
        AUDIO.playSfx('sfx-select', 0.6);
      }
    }
  }

  const speedTable = [48, 86, 34, 70, 48, 56, 62, 74, 58, 52, 50, 38];
  const speed = (speedTable[e.type] || 52) * (e.slow > 0 ? 0.35 : 1);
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
    const reach = e.type === 5 || e.type === 11 ? 360 : e.type === 3 ? 110 : 185;
    e.body = e.a + (gap > reach ? 0.22 * Math.sin(t) : gap < reach * 0.65 ? Math.PI : 1.57);
    move(e, e.body, speed * dt);
    if (e.type !== 9 && e.cd <= 0 && gap < 470 && !hiddenInGrass() && e.slow <= 0) {
      e.wind = e.boss ? 0.95 : 0.78;
    }
  }

  for (const other of enemies) {
    if (e !== other && dist(e, other) < 58) move(e, angle(other, e), dt * 80);
  }
  if (gap < (e.boss ? 58 : 40)) {
    hurt(18);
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

  // 📜 古诗靶场炮弹可凌空飞越障碍直达汉字靶，绝不被砖墙卡住！
  const wall = poemStage ? null : terrain(b, 4);
  if (wall && wall.kind !== 'pond') {
    if (--wall.hp === 0) {
      burst(wall, '#ffa949');
      if (wall.kind === 'box') {
        drops.push({ ...point(wall.x, wall.y), kit: 30, age: 0 });
        // 🌱 打碎木箱 50% 掉落神秘温室植物种子！
        if (typeof GREENHOUSE_PLANTS !== 'undefined' && Math.random() < 0.5) {
          const seedPool = GREENHOUSE_PLANTS.filter((pl) => !pl.starter);
          const picked = rand(seedPool.length ? seedPool : GREENHOUSE_PLANTS);
          drops.push({ x: wall.x + 20, y: wall.y - 10, seed: picked, age: 0 });
        }
      }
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
      if (b.frost) {
        p.chill = 2.2;
        label(p, '❄️ 减速!', '#7dd3fc');
        AUDIO.playVoice('v-frost-hit', { cooldownMs: 4500 });
      }
      b.life = 0;
    }
    return;
  }

  // 📜 古诗靶场炮弹命中汉字木靶判定（若已锁定目标靶子，绝不被半路其他木靶挡刀！）
  if (poemStage && !poemStage.done) {
    let tgt = null;
    if (b.target && !b.target.hit) {
      if (dist(b, b.target) < 42) tgt = b.target;
    } else {
      tgt = poemStage.targets.find((o) => !o.hit && dist(b, o) < 38);
    }
    if (!tgt) return;
    b.life = 0;
    const line = poemStage.poem.lines[poemStage.lineIdx];
    const expected = line[poemStage.charIdx];
    if (checkPoemShot(tgt.char, expected) === 'correct') {
      tgt.hit = true;
      tgt.hp = 0;
      p.cheer = 0.45;
      poemStage.wrongStreak = 0;
      poemStage.hitChars = (poemStage.hitChars || 0) + 1;
      burst(tgt, '#ffdf49', 18);
      fx.push({ x: tgt.x, y: tgt.y, ring: true, color: '#ffdf49', life: 0.45, maxLife: 0.45, a: 0, v: 0 });
      // ✨ 破封仪式：一颗拖尾金色符文流星从汉字靶飞向东侧石拱封印门撞击法阵！
      runeOrbs.push({
        char: tgt.char,
        sx: tgt.x,
        sy: tgt.y,
        tx: W - 36,
        ty: 420,
        age: 0,
        dur: 0.62,
        done: false,
      });
      AUDIO.playSfx('sfx-coin', 0.85);
      label(tgt, `${tgt.char} ✓`, '#ffdf49');
      poemStage.charIdx++;
      if (poemStage.charIdx >= line.length) {
        if (poemStage.lineIdx === 0) {
          poemStage.lineIdx = 1;
          poemStage.charIdx = 0;
          poemStage.targets = buildScenePoemTargets(poemStage.poem, 1, blocks);
          for (const nt of poemStage.targets) {
            nt.spawnAge = 0;
            fx.push({ x: nt.x, y: nt.y, ring: true, color: '#ffdf49', life: 0.4, maxLife: 0.4, a: 0, v: 0 });
          }
          focusTarget = null;
          notify(`✨ 上句「${line}」点亮！继续打下句震碎封印！`);
          AUDIO.playSfx('sfx-win', 0.78);
          AUDIO.speakPoem(poemStage.poem, 'v-poem-half');
        } else {
          poemStage.done = true;
          const rw = poemStage.reward || 500;
          save.cash += rw;
          if (!poemStage.isPractice) {
            save.poemIdx = ((save.poemIdx || 0) + 1) % POEM_CATALOG.length;
          }
          store();
          shake = 12;
          sealShatter = {
            age: 0,
            dur: 2.2,
            title: `《${poemStage.poem.title}》`,
            couplet: `${poemStage.poem.lines[0]} · ${poemStage.poem.lines[1]}`,
          };
          ['#ff6b6b', '#ffce44', '#60efff', '#7dff8a', '#c56cf0'].forEach((col) => burst(point(W - 44, 420), col, 14));
          fx.push({ x: W - 36, y: 420, ring: true, color: '#ffdf49', life: 0.9, maxLife: 0.9, a: 0, v: 0 });
          spawnBillBurst(point(W - 92, 420), rw);
          AUDIO.playSfx('sfx-win', 0.95);
          AUDIO.speakPoem(poemStage.poem, 'v-poem-win');
          notify(`🎇 诗文封印震碎！奖 ${money(rw)}，快冲进东边石拱门！`);
          openExitGate();
        }
      } else if (poemStage.charIdx === 1) {
        AUDIO.playVoice('v-poem-hit', { cooldownMs: 2600 });
      }
      hud();
    } else {
      tgt.wobble = 0.55;
      poemStage.wrongStreak = (poemStage.wrongStreak || 0) + 1;
      const pen = applyWrongPenalty(save.cash, 10);
      save.cash = pen.cash;
      store();
      hud();
      burst(tgt, '#cbd5e1', 8);
      AUDIO.playSfx('sfx-bounce', 0.7);
      if (poemStage.wrongStreak >= 2) {
        AUDIO.playVoice('v-poem-hint', { force: true });
        notify(pen.deducted ? '💡 选错 -1角 · 看看发金光的木靶！' : '💡 看看发金光的木靶，那就是下一个字哦！');
      } else {
        AUDIO.speakPoem(poemStage.poem, 'v-poem-wrong');
      }
      label(tgt, pen.deducted ? '不对 -1角' : '再想想!', '#ffd166');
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

  // 清完当前波敌人 -> 先发倒计时剩余时间「⚡ 速通真钱奖」，再触发方位搜救任务！
  if (!rescueMission && countdown < 0) {
    const tb = waveTimeBonus(timeLeft);
    if (tb.cash > 0) {
      save.cash += tb.cash;
      store();
      if (typeof spawnBillBurst === 'function') spawnBillBurst(p, tb.cash);
      label(p, `${tb.label} +${money(tb.cash)}`, '#ffdf49');
      AUDIO.playSfx('sfx-coin', 0.85);
    }
    startDirectionalRescue(tb);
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

  // 🏰 自然过关转场动画（坦克从西侧石拱门开入 / 冲进东侧石拱门驶离）
  if (stageTransition) {
    stageTransition.age += dt;
    const k = clamp(stageTransition.age / stageTransition.dur, 0, 1);
    const ease = stageTransition.mode === 'enter' ? (1 - Math.pow(1 - k, 2)) : (k * k);
    p.x = stageTransition.fromX + (stageTransition.toX - stageTransition.fromX) * ease;
    p.y = stageTransition.fromY + (stageTransition.toY - stageTransition.fromY) * ease;
    p.body = stageTransition.heading ?? 0;
    p.a = p.body;
    p.wheel = (p.wheel || 0) + dt * 45;
    const head = tankTrail[0];
    if (!head || dist(head, p) >= 6) {
      tankTrail.unshift({ x: p.x, y: p.y, body: p.body });
      if (tankTrail.length > 26) tankTrail.pop();
    }
    if (k >= 1) {
      const doneCb = stageTransition.onDone;
      stageTransition = null;
      if (doneCb) doneCb();
    }
    hud();
    return;
  }

  // 每小局独立倒计时（古诗靶场 / 石拱门已开 / 营救小动物 / 选帮手期间自动冻结）
  if (!poemStage && !gateOpen && !clearTime && !rescueMission && countdown < 0) {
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

  // 🏰 当东侧石拱门打开，玩家坦克驶入右侧拱门通道 -> 丝滑开进去切关！
  if (gateOpen && Math.abs(p.y - 420) < 68 && p.x > W - 98) {
    stageTransition = {
      mode: 'exit',
      age: 0,
      dur: 0.88,
      fromX: p.x,
      fromY: p.y,
      toX: W + 45,
      toY: 420,
      heading: 0,
      onDone: () => (poemStage?.isPractice ? finishPoemStage() : finish()),
    };
    AUDIO.playSfx('sfx-select', 0.8);
    AUDIO.playVoice('v-next-gate', { force: true });
    return;
  }

  if (poemStage) {
    for (const tg of poemStage.targets) {
      tg.wobble = Math.max(0, tg.wobble - dt);
      tg.spawnAge = (tg.spawnAge || 0) + dt;
    }
  } else {
    for (const e of enemies) enemyStep(e, dt);
    // 💣 更新迫击炮红色预警落点圈：计时到即爆炸，走出圈外即可无伤躲避！
    for (const m of mortars) {
      m.age += dt;
      if (m.age >= m.dur) {
        m.done = true;
        burst(m, '#f97316', 18);
        fx.push({ x: m.x, y: m.y, ring: true, color: '#ef4444', life: 0.4, maxLife: 0.4, a: 0, v: 0 });
        AUDIO.playSfx('sfx-boom', 0.7);
        if (dist(p, m) <= m.r + 12) hurt(20);
      }
    }
    mortars = mortars.filter((m) => !m.done);
    for (const hb of healBeams) hb.life -= dt;
    healBeams = healBeams.filter((hb) => hb.life > 0);

    // 🪂 方位空投降落伞补给箱触发与拾取
    if (airdropTimer > 0 && enemies.length) {
      airdropTimer -= dt;
      if (airdropTimer <= 0) spawnDirectionalAirdrop();
    }
    if (airdropCrate) {
      airdropCrate.age += dt;
      airdropCrate.fall = Math.max(0, airdropCrate.fall - dt * 0.65);
      if (airdropCrate.fall <= 0 && dist(p, airdropCrate) < 52) {
        const rw = airdropCrate.reward;
        save.ammo[rw.power] = (save.ammo[rw.power] || 0) + rw.qty;
        repair(rw.heal);
        store();
        burst(airdropCrate, '#fde047', 24);
        label(p, `🪂 +${rw.power}炮弹 ×${rw.qty} +${rw.heal}血`, '#fde047');
        notify(`🪂 抢到空投大礼包！获得 ${rw.qty} 发免费 +${rw.power} 炮弹！`);
        AUDIO.playSfx('sfx-win', 0.9);
        AUDIO.playVoice('v-airdrop-get', { force: true });
        airdropCrate = null;
        renderRack();
        hud();
      }
    }
  }
  // 符文流星飞向东侧石拱门撞击法阵
  for (const orb of runeOrbs) {
    orb.age += dt;
    if (orb.age >= orb.dur && !orb.done) {
      orb.done = true;
      shake = Math.max(shake, 4);
      burst(point(orb.tx, orb.ty), '#ffdf49', 14);
      fx.push({ x: orb.tx, y: orb.ty, ring: true, color: '#ffdf49', life: 0.5, maxLife: 0.5, a: 0, v: 0 });
    }
  }
  runeOrbs = runeOrbs.filter((o) => !o.done);
  if (sealShatter) {
    sealShatter.age += dt;
    if (sealShatter.age >= sealShatter.dur) sealShatter = null;
  }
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
  if (!poemStage && !gateOpen) nextGroup(dt);
  if (clearTime > 0 && (clearTime -= dt) <= 0) {
    clearTime = 0;
    startGatePoemSeal();
  }
  hud();
}
