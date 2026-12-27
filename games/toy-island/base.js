// 活态可拖动探索「小动物乐园大岛」(2200×1260 四区联景海岛)
// - 彻底去掉底栏杂乱按钮：所有玩法直接融入大岛建筑与场景设施（单指拖动探索 + 小地图快跳）
// - 满级 👑 升星汇聚 + 12只同屏防拥挤 + 9 座消费升级建筑 + 6 大玩法「真钱纸币 + 免费大炮弹」双奖励

const BASE_PARK = (() => {
  const PW = 2200, PH = 1260;     // 超大探索海岛世界尺寸
  const VW = 1100, VH = 660;      // 视口画布逻辑尺寸（2x Retina 渲染）
  const TANK_X = 1100, TANK_Y = 1045;

  // 岛上自带互动设施与 3 大花钱小铺（全部直接融进街区场景，零底栏按钮！）
  const PROPS = {
    codex:   { x: 915,  y: 1025, r: 58, label: '📖 图鉴' },
    picnic:  { x: 845,  y: 805,  r: 68, label: '🧺 分零食' },
    fountain:{ x: 1100, y: 760,  r: 68, label: '🫧 吹泡泡' },
    train:   { x: 1790, y: 970,  r: 72, label: '🚂 分类秀' },
    altar:   { x: 1100, y: 580,  r: 62, label: '✨ 3合1进化' },
    claw:    { x: 910,  y: 485,  r: 68, label: '🕹️ 抓娃娃' },
    hat:     { x: 1295, y: 985,  r: 64, label: '🎀 帽子店' },
    decor:   { x: 695,  y: 1005, r: 64, label: '🌸 装饰铺' },
  };

  let rafId = 0;
  let parkCanvas = null;
  let pctx = null;
  let backFn = null;
  let sprites = [];
  let dropAnims = [];
  let bubbles = [];
  let bubbleRound = null;
  let bubbleRoundIdx = 0;
  let sortRoundIdx = 0;
  let clockRoundIdx = 0;
  let patternRoundIdx = 0;
  let musicRoundIdx = 0;
  let clawRoundIdx = 0;
  let parkCoins = [];
  let evolveAnim = null;
  let parkFx = [];
  let ledSprite = null;        // 🐾 当前被小朋友牵着逛乐园的小动物
  let activeCompanion = null;  // 🐾 当前陪伴一起玩建筑小游戏的小动物主角
  let lastNow = 0;
  let coinDropTimer = 4.5;

  // 平滑拖动探索镜头状态
  let camX = 550, camY = 500;
  let velX = 0, velY = 0;
  let dragging = false;
  let dragStartX = 0, dragStartY = 0;
  let dragOriginCamX = 0, dragOriginCamY = 0;
  let dragMoved = false;

  const clouds = [
    { x: 240, y: 120, s: 1.25, spd: 16 },
    { x: 980, y: 160, s: 1.05, spd: 12 },
    { x: 1680, y: 240, s: 1.2, spd: 14 },
    { x: 1320, y: 980, s: 1.0, spd: 11 },
  ];
  const butterflies = [
    { x: 640, y: 540, col: '#ffce44', ph: 0 },
    { x: 1280, y: 520, col: '#ff85c0', ph: 2.1 },
    { x: 760, y: 920, col: '#60efff', ph: 4.3 },
    { x: 1620, y: 820, col: '#a3e635', ph: 1.2 },
    { x: 1120, y: 360, col: '#c56cf0', ph: 3.0 },
  ];
  const moodGlyphs = ['🎵', '❤️', '⭐', '🍦', '✨'];

  function clampCam() {
    camX = clamp(camX, 0, PW - VW);
    camY = clamp(camY, 0, PH - VH);
  }

  function pickMeadowSpot() {
    const zones = [
      [720, 720], [980, 680], [1220, 680], [960, 890], [1240, 890],
      [620, 560], [880, 440], [1320, 460], [1620, 540], [1640, 820],
      [540, 740], [1100, 430], [1380, 640], [1360, 960],
    ];
    const [bx, by] = zones[Math.floor(Math.random() * zones.length)];
    return {
      x: clamp(bx + (Math.random() - 0.5) * 110, 260, PW - 260),
      y: clamp(by + (Math.random() - 0.5) * 80, 210, PH - 200),
    };
  }

  // 答题选错统一温和微惩罚：扣 1 角（不欠债），防止小朋友闭眼乱点瞎蒙！
  function deductWrongPenalty() {
    const pen = applyWrongPenalty(save.cash, 10);
    save.cash = pen.cash;
    store();
    updateBaseHeader();
    hud();
    return pen.deducted;
  }

  // 获取当前陪伴主角（优先当前牵着的小动物，其次乐园首位小动物，兜底小兔）
  function getCompanion() {
    if (activeCompanion) return activeCompanion;
    if (sprites.length) return sprites[0];
    if (save.parkAnimals?.length) return normalizeParkAnimal(save.parkAnimals[0]);
    return { icon: '🐰', name: '小兔', lv: 1, exp: 0, stars: 1 };
  }

  function makePetHostBar(speech, cheer = false) {
    const pet = getCompanion();
    const div = document.createElement('div');
    div.className = 'pet-host-bar' + (cheer ? ' cheer' : '');
    div.innerHTML = `<span class="pet-host-avatar">${pet.icon}</span><span><b>${pet.name}</b>：${speech}</span>`;
    return div;
  }

  // 小动物完成游泳 / 坐摩天轮 / 晒太阳 / 陪玩建筑游戏 -> 涨经验成长，若满足心愿额外奖 5 角 + 真人夸奖！
  function rewardPetActivity(spriteOrPet, actionId, showFx = true) {
    if (!spriteOrPet) return { fulfilled: false, leveledUp: false, bonusCash: 0 };
    const idx = typeof spriteOrPet.parkIdx === 'number'
      ? spriteOrPet.parkIdx
      : (save.parkAnimals || []).findIndex((a) => a.icon === spriteOrPet.icon && a.lv === spriteOrPet.lv);
    const res = completeAnimalWish(spriteOrPet, spriteOrPet.wish?.id, actionId);
    if (idx >= 0 && save.parkAnimals[idx]) {
      save.parkAnimals[idx] = res.animal;
      save.parkAnimals = consolidateParkAnimals(save.parkAnimals);
    }
    spriteOrPet.lv = res.animal.lv;
    spriteOrPet.exp = res.animal.exp;
    if (res.fulfilled) {
      spriteOrPet.wish = null;
      spriteOrPet.wishCd = 9 + Math.random() * 6;
      save.cash += res.bonusCash;
      if (showFx && spriteOrPet.x) {
        spawnConfetti(spriteOrPet.x, spriteOrPet.y, 26);
        spawnGlyph(spriteOrPet.x, spriteOrPet.y - 18, `✨ 心愿达成 +${money(res.bonusCash)}`);
      }
      AUDIO.playSfx('sfx-win', 0.85);
      AUDIO.playVoice('v-pet-wish', { force: true });
    } else if (showFx && spriteOrPet.x) {
      spawnConfetti(spriteOrPet.x, spriteOrPet.y, 12);
      spawnGlyph(spriteOrPet.x, spriteOrPet.y - 14, res.leveledUp ? '⭐ 升级啦!' : '❤️ 开心长大');
    }
    store();
    updateBaseHeader();
    hud();
    return res;
  }

  // 发放基地玩法双奖励（真实人民币 + 免费赠送强力付费炮弹 + 陪伴小动物成长/达成心愿！）
  function grantParkReward(gameKey) {
    const spec = PARK_GAME_REWARDS[gameKey] || { cash: 200, shells: [5], shellQty: 2 };
    const shellPower = spec.shells[Math.floor(Math.random() * spec.shells.length)];
    const shellQty = spec.shellQty || 2;
    save.cash += spec.cash;
    if (!save.ammo || typeof save.ammo !== 'object') save.ammo = { ...INITIAL_AMMO };
    save.ammo[shellPower] = (save.ammo[shellPower] || 0) + shellQty;
    const petRes = rewardPetActivity(activeCompanion || sprites[0], gameKey, false);
    store();
    if (typeof renderRack === 'function') renderRack();
    hud();
    return { cash: spec.cash + (petRes.bonusCash || 0), shellPower, shellQty, wishFulfilled: petRes.fulfilled, leveledUp: petRes.leveledUp };
  }

  function makeRewardBanner(rw, prefix = '🎉 奖励到手') {
    const wrap = document.createElement('div');
    wrap.className = 'park-reward-banner';
    const billsHtml = splitToBills(rw.cash)
      .slice(0, 6)
      .map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`)
      .join('');
    const sh = SHELL_TYPES[rw.shellPower] || SHELL_TYPES[5];
    wrap.innerHTML = `
      <b>${prefix}：+${money(rw.cash)}</b>
      ${billsHtml}
      <span class="reward-shell-pill">
        <span class="reward-shell-orb" style="background:${sh.color}">+${rw.shellPower}</span>
        送 ×${rw.shellQty}发
      </span>
    `;
    return wrap;
  }

  function normalizeAllParkAnimals() {
    if (!Array.isArray(save.parkAnimals)) save.parkAnimals = [];
    if (!save.codexCounts || typeof save.codexCounts !== 'object') save.codexCounts = {};
    save.parkAnimals = consolidateParkAnimals(save.parkAnimals);
  }

  function recordRescuedCodex(icon) {
    if (!save.codexCounts || typeof save.codexCounts !== 'object') save.codexCounts = {};
    save.codexCounts[icon] = (save.codexCounts[icon] || 0) + 1;
  }

  function syncSprites() {
    normalizeAllParkAnimals();
    const shown = visibleParkAnimals(save.parkAnimals, PARK_MAX_VISIBLE);
    const next = [];
    for (let i = 0; i < shown.length; i++) {
      const a = shown[i];
      const existing = sprites[i];
      if (existing && existing.icon === a.icon && existing.lv === a.lv) {
        existing.exp = a.exp;
        existing.stars = a.stars;
        existing.hat = a.hat || '';
        existing.parkIdx = a._idx;
        next.push(existing);
      } else {
        const spot = pickMeadowSpot();
        const target = pickMeadowSpot();
        next.push({
          icon: a.icon, name: a.name, lv: a.lv, exp: a.exp, stars: a.stars, hat: a.hat || '',
          parkIdx: a._idx,
          x: existing ? existing.x : spot.x,
          y: existing ? existing.y : spot.y,
          tx: target.x, ty: target.y,
          wait: Math.random() * 1.4,
          hop: existing ? 0.5 : 0,
          moodCd: 2 + Math.random() * 4,
          wish: i < 2 ? pickAnimalWish(save.homes) : null,
          wishCd: 5 + Math.random() * 7,
          activity: null,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    sprites = next;
    if (ledSprite && !sprites.includes(ledSprite)) ledSprite = null;
  }

  function spawnConfetti(x, y, n = 22) {
    const cols = ['#ff6b6b', '#ffce44', '#60efff', '#7dff8a', '#c56cf0'];
    for (let i = 0; i < n; i++) {
      parkFx.push({
        x, y, a: Math.random() * Math.PI * 2, v: 45 + Math.random() * 165,
        color: cols[i % cols.length], life: 0.5 + Math.random() * 0.45,
      });
    }
  }

  function spawnGlyph(x, y, glyph = '❤️') {
    parkFx.push({ x, y: y - 16, glyph, a: -Math.PI / 2, v: 40, life: 1.05 });
  }

  function spawnRing(x, y, color = '#ffdf49') {
    parkFx.push({ x, y, ring: true, color, life: 0.55, maxLife: 0.55, a: 0, v: 0 });
  }

  function rRect(ctx, x, y, w, h, r, fill, stroke = '', lw = 2.5) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function circ(ctx, x, y, r, fill, stroke = '', lw = 2) {
    if (r <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function txt(ctx, s, x, y, size, col = '#fff', stroke = '#4f2a10') {
    ctx.font = `900 ${size}px system-ui, 'PingFang SC', sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = 4; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = col; ctx.fillText(s, x, y);
  }

  // 四区联景超大海岛有机轮廓 (2200×1260)
  function traceIslandPath(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(220, 260 + dy);
    ctx.bezierCurveTo(420, 90 + dy, 780, 120 + dy, 1080, 88 + dy);
    ctx.bezierCurveTo(1420, 52 + dy, 1820, 96 + dy, 1995, 250 + dy);
    ctx.bezierCurveTo(2125, 365 + dy, 2060, 550 + dy, 2015, 670 + dy);
    ctx.bezierCurveTo(2095, 830 + dy, 2105, 1015 + dy, 1890, 1115 + dy);
    ctx.bezierCurveTo(1610, 1225 + dy, 1340, 1145 + dy, 1100, 1175 + dy);
    ctx.bezierCurveTo(820, 1210 + dy, 430, 1185 + dy, 265, 1055 + dy);
    ctx.bezierCurveTo(105, 920 + dy, 165, 720 + dy, 145, 575 + dy);
    ctx.bezierCurveTo(125, 435 + dy, 130, 345 + dy, 220, 260 + dy);
    ctx.closePath();
  }

  // 绘制岛上 4 处自带免费互动设施（图鉴木牌 / 野餐餐篮亭 / 喷泉泡泡机 / 码头魔法分类火车站）+ 进化祭坛
  function drawBuiltInProps(ctx, nowSec) {
    // 1. 🪧 入口《📖 图鉴》木牌
    ctx.save();
    ctx.translate(PROPS.codex.x, PROPS.codex.y);
    circ(ctx, 0, 22, 28, '#244e4728');
    rRect(ctx, -6, 0, 12, 26, 3, '#7c4a26', '#4f2a10', 2);
    rRect(ctx, -40, -34, 80, 42, 10, '#fdf6e3', '#4f2a10', 3);
    rRect(ctx, -34, -28, 68, 30, 7, '#ffefc2', '#d6a449', 1.8);
    txt(ctx, '📖 图鉴', 0, -13, 15, '#3f220f', '');
    ctx.restore();

    // 2. 🧺 野餐分零食亭（红白格子野餐垫 + 木遮阳棚 + 水果篮）
    ctx.save();
    ctx.translate(PROPS.picnic.x, PROPS.picnic.y);
    rRect(ctx, -56, -24, 112, 62, 14, '#fee2e2', '#dc2626', 2.5);
    for (let gx = -44; gx <= 36; gx += 24) rRect(ctx, gx, -22, 12, 58, 0, '#fca5a555');
    rRect(ctx, -34, -36, 68, 28, 9, '#c87d3b', '#4f2a10', 2.5);
    txt(ctx, '🍎🍓🥕', 0, -22, 15, '#fff', '');
    rRect(ctx, -44, 24, 88, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🧺 分零食', 0, 35.5, 12, '#3f220f', '');
    ctx.restore();

    // 3. ⛲ 中央音乐喷泉泡泡机（喷水花 + 不断冒出闪亮彩色泡泡！）
    ctx.save();
    ctx.translate(PROPS.fountain.x, PROPS.fountain.y);
    circ(ctx, 0, 0, 62, '#f6e4b8', '#cfa463', 3.5);
    circ(ctx, 0, 0, 38, '#e2e8f0', '#64748b', 3);
    circ(ctx, 0, 0, 30, '#38bdf8', '#bae6fd', 2.2);
    circ(ctx, 0, 0, 10 + ((nowSec * 14) % 16), '#0000', 'rgba(255,255,255,0.7)', 2);
    for (let i = 0; i < 3; i++) {
      const bp = (nowSec * 0.7 + i * 0.33) % 1;
      circ(ctx, -20 + i * 20 + Math.sin(bp * 6) * 8, -14 - bp * 38, 6 + bp * 4, 'rgba(255,255,255,0.65)', '#60efff', 1.8);
    }
    rRect(ctx, -44, 38, 88, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🫧 吹泡泡', 0, 49.5, 12, '#3f220f', '');
    ctx.restore();

    // 4. 🚂 东南码头「魔法分类小火车站」
    ctx.save();
    ctx.translate(PROPS.train.x, PROPS.train.y);
    rRect(ctx, -64, 10, 128, 12, 4, '#6b3b16', '#4f2a10', 2);
    for (let rx = -54; rx <= 54; rx += 18) rRect(ctx, rx - 3, 8, 6, 16, 1, '#b8783f');
    const chug = Math.sin(nowSec * 8) * 1.8;
    rRect(ctx, -56, -26 + chug, 52, 34, 8, '#ef4444', '#4f2a10', 2.5);
    rRect(ctx, 4, -22 + chug, 52, 30, 8, '#22c55e', '#4f2a10', 2.5);
    rRect(ctx, -48, -42 + chug, 14, 18, 4, '#475569', '#4f2a10', 2);
    circ(ctx, -40, 12, 9, '#3f220f', '#ffdf49', 2.5);
    circ(ctx, -16, 12, 9, '#3f220f', '#ffdf49', 2.5);
    circ(ctx, 20, 12, 9, '#3f220f', '#ffdf49', 2.5);
    circ(ctx, 44, 12, 9, '#3f220f', '#ffdf49', 2.5);
    txt(ctx, '🍎', -30, -10 + chug, 18, '#fff', '');
    txt(ctx, '🥦', 30, -8 + chug, 18, '#fff', '');
    rRect(ctx, -48, 28, 96, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🚂 分类秀', 0, 39.5, 12, '#3f220f', '');
    ctx.restore();

    // 5. ✨ 彩虹进化祭坛（仅当有 3 只同种可合体进化时在中央发光浮现！）
    const evGrp = findEvolvableGroup(save.parkAnimals);
    if (evGrp && !evolveAnim) {
      ctx.save();
      ctx.translate(PROPS.altar.x, PROPS.altar.y);
      const pulse = 44 + Math.sin(nowSec * 6) * 6;
      circ(ctx, 0, 0, pulse, 'rgba(255, 223, 73, 0.34)', '#ffdf49', 4);
      circ(ctx, 0, 0, 30, 'rgba(255, 255, 255, 0.65)', '#f59e0b', 2.5);
      txt(ctx, evGrp.icon, 0, -4, 28, '#fff', '');
      const nextBadge = evGrp.lv === 1 ? '⭐' : '👑';
      rRect(ctx, -64, 30, 128, 24, 12, '#ff6b81', '#4f2a10', 2.2);
      txt(ctx, `✨ 3合1→${nextBadge}`, 0, 42.5, 12.5, '#fffdf5', '');
      ctx.restore();
    }

    // 6. 🕹️ 彩虹抓娃娃机（粉金玻璃橱窗 + 左右摇摆机械爪，投 2 元抓珍稀动物！）
    ctx.save();
    ctx.translate(PROPS.claw.x, PROPS.claw.y);
    circ(ctx, 0, 32, 38, '#244e4728');
    rRect(ctx, -38, -46, 76, 82, 12, '#f472b6', '#4f2a10', 3);
    rRect(ctx, -31, -34, 62, 42, 8, '#e0f2fe', '#4f2a10', 2);
    const clawX = Math.sin(nowSec * 2.2) * 18;
    ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(clawX, -34); ctx.lineTo(clawX, -18); ctx.stroke();
    txt(ctx, '🪝', clawX, -14, 15, '#fff', '');
    txt(ctx, '🦄🐧', 0, -2, 16, '#fff', '');
    rRect(ctx, -46, 28, 92, 23, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🕹️ 抓娃娃2元', 0, 40, 11.5, '#3f220f', '');
    ctx.restore();

    // 7. 🎀 小动物装扮帽店（奶油条纹顶棚 + 大蝴蝶结橱窗！）
    ctx.save();
    ctx.translate(PROPS.hat.x, PROPS.hat.y);
    circ(ctx, 0, 26, 36, '#244e4728');
    rRect(ctx, -38, -22, 76, 52, 10, '#fff7ed', '#4f2a10', 3);
    rRect(ctx, -44, -34, 88, 18, 7, '#fb7185', '#4f2a10', 2.5);
    txt(ctx, '🎀🎩', 0, 4, 21, '#fff', '');
    rRect(ctx, -44, 26, 88, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🎀 帽子店', 0, 37.5, 12, '#3f220f', '');
    ctx.restore();

    // 8. 🌸 大岛场景装饰铺（花艺玻璃棚 + 彩色热气球招牌！）
    ctx.save();
    ctx.translate(PROPS.decor.x, PROPS.decor.y);
    circ(ctx, 0, 26, 36, '#244e4728');
    rRect(ctx, -38, -22, 76, 52, 10, '#f0fdf4', '#4f2a10', 3);
    rRect(ctx, -44, -34, 88, 18, 7, '#a855f7', '#4f2a10', 2.5);
    txt(ctx, '🌸🌈', 0, 4, 21, '#fff', '');
    rRect(ctx, -44, 26, 88, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '🌸 装饰铺', 0, 37.5, 12, '#3f220f', '');
    ctx.restore();
  }

  // 🌸 绘制所有已购买的永久大岛动态场景装饰（6 套鲜活景观！）
  function drawParkDecors(ctx, nowSec) {
    const owned = Array.isArray(save.decors) ? save.decors : [];
    if (!owned.length) return;
    if (owned.includes('sunflowers')) {
      const d = PARK_DECORS[0];
      rRect(ctx, d.x - 62, d.y - 26, 124, 52, 14, '#a1620755', '#92400e', 2.5);
      for (let i = -2; i <= 2; i++) {
        const sw = Math.sin(nowSec * 3 + i) * 3;
        txt(ctx, '🌻', d.x + i * 24 + sw, d.y - 4 + (i % 2) * 10, 24, '#fff', '');
      }
    }
    if (owned.includes('sakura')) {
      const d = PARK_DECORS[1];
      for (const [sx, sy] of [[d.x - 45, d.y], [d.x + 45, d.y]]) {
        rRect(ctx, sx - 6, sy - 6, 12, 28, 3, '#7c4a26');
        circ(ctx, sx, sy - 16, 26, '#f9a8d4', '#db2777', 2);
        circ(ctx, sx - 12, sy - 24, 16, '#fbcfe8');
      }
      for (let i = 0; i < 6; i++) {
        const pp = (nowSec * 0.45 + i * 0.17) % 1;
        circ(ctx, d.x - 50 + i * 20 + Math.sin(pp * 6) * 14, d.y - 30 + pp * 68, 3.5, '#f472b6cc');
      }
    }
    if (owned.includes('camp')) {
      const d = PARK_DECORS[2];
      ctx.beginPath(); ctx.moveTo(d.x - 44, d.y + 22); ctx.lineTo(d.x, d.y - 34); ctx.lineTo(d.x + 44, d.y + 22); ctx.closePath();
      ctx.fillStyle = '#fb923c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d.x - 14, d.y + 22); ctx.lineTo(d.x, d.y - 8); ctx.lineTo(d.x + 14, d.y + 22); ctx.closePath();
      ctx.fillStyle = '#4f2a10'; ctx.fill();
      txt(ctx, '🔥', d.x + 56, d.y + 14 + Math.sin(nowSec * 9) * 2, 22, '#fff', '');
      for (let i = 0; i < 4; i++) circ(ctx, d.x - 24 + i * 16, d.y - 14, 3.5, ['#ffdf49', '#60efff', '#ff6b81', '#7dff8a'][(i + Math.floor(nowSec * 3)) % 4]);
    }
    if (owned.includes('rainbow')) {
      const d = PARK_DECORS[3];
      const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
      cols.forEach((col, i) => {
        ctx.beginPath(); ctx.arc(d.x, d.y + 24, 92 - i * 6, Math.PI, 0);
        ctx.strokeStyle = col + 'cc'; ctx.lineWidth = 6; ctx.stroke();
      });
      circ(ctx, d.x - 92, d.y + 22, 16, '#fffdf5');
      circ(ctx, d.x + 92, d.y + 22, 16, '#fffdf5');
    }
    if (owned.includes('carousel')) {
      const d = PARK_DECORS[4];
      circ(ctx, d.x, d.y + 18, 42, '#fef08a88', '#d97706', 3);
      ctx.beginPath(); ctx.moveTo(d.x - 46, d.y - 14); ctx.lineTo(d.x, d.y - 52); ctx.lineTo(d.x + 46, d.y - 14); ctx.closePath();
      ctx.fillStyle = '#ec4899'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = nowSec * 1.8 + (i * Math.PI * 2) / 3;
        txt(ctx, '🎠', d.x + Math.cos(a) * 26, d.y + 4 + Math.sin(a) * 8, 20, '#fff', '');
      }
    }
    if (owned.includes('balloon')) {
      const d = PARK_DECORS[5];
      const bx = d.x + Math.sin(nowSec * 0.7) * 34;
      const by = d.y - 24 + Math.cos(nowSec * 1.1) * 16;
      circ(ctx, bx, d.y + 34, 24, '#244e4722');
      rRect(ctx, bx - 10, by + 34, 20, 14, 4, '#9a5828', '#4f2a10', 2);
      ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx - 7, by + 34); ctx.lineTo(bx - 12, by + 16); ctx.moveTo(bx + 7, by + 34); ctx.lineTo(bx + 12, by + 16); ctx.stroke();
      circ(ctx, bx, by, 28, '#f43f5e', '#4f2a10', 2.8);
      circ(ctx, bx, by, 16, '#fbbf24');
      circ(ctx, bx, by, 7, '#38bdf8');
    }
  }

  function drawBuilding(ctx, b, built, nowSec) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (!built) {
      const canAfford = save.cash >= b.price;
      ctx.setLineDash([8, 6]);
      rRect(ctx, -74, -50, 148, 100, 18, canAfford ? '#fff8d6e6' : '#ffffff98', canAfford ? '#f59e0b' : '#5b7991', 3);
      ctx.setLineDash([]);
      const bob = canAfford ? Math.sin(nowSec * 4) * 3 : 0;
      txt(ctx, b.icon, 0, -22 + bob, 30, '#fff', '');
      rRect(ctx, -56, 2, 112, 24, 11, canAfford ? '#ffce44' : '#cbd5e1', '#4f2a10', 2);
      txt(ctx, `🏗️ ${money(b.price)}`, 0, 14.5, 13, '#3f220f', '');
      txt(ctx, b.desc || b.name, 0, 38, 11.5, '#4f2a10', '');
      ctx.restore();
      return;
    }

    circ(ctx, 0, 24, 50, '#244e4728');
    if (b.id === 0) {
      rRect(ctx, 22, -48, 12, 22, 3, '#945333', '#4f2a10', 2);
      for (let i = 0; i < 3; i++) {
        const p = (nowSec * 0.65 + i * 0.33) % 1;
        circ(ctx, 28 + Math.sin(p * 5) * 6, -52 - p * 26, 4 + p * 6, `rgba(255,255,255,${(1 - p) * 0.7})`);
      }
      rRect(ctx, -46, -18, 92, 54, 10, '#fff3c4', '#4f2a10', 3);
      ctx.beginPath(); ctx.moveTo(-56, -16); ctx.lineTo(0, -54); ctx.lineTo(56, -16); ctx.closePath();
      ctx.fillStyle = '#e76f51'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      rRect(ctx, -22, 2, 44, 34, 8, '#3b78b8', '#4f2a10', 2.5);
      txt(ctx, '🛒', 0, -28, 18, '#fff', '');
    } else if (b.id === 1) {
      const balY = -28 + Math.sin(nowSec * 3.2) * 5;
      ctx.strokeStyle = '#4f2a1088'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-52, 16); ctx.lineTo(-54, balY + 8); ctx.moveTo(52, 16); ctx.lineTo(56, balY + 12); ctx.stroke();
      circ(ctx, -54, balY, 10, '#ff6b6b', '#4f2a10', 2);
      circ(ctx, 56, balY + 4, 10, '#60efff', '#4f2a10', 2);
      ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(-28, 38); ctx.lineTo(0, -10); ctx.lineTo(28, 38); ctx.stroke();
      const wheelRot = nowSec * 0.68;
      circ(ctx, 0, -10, 42, '#0000', '#ffce44', 5.5);
      circ(ctx, 0, -10, 42, '#0000', '#4f2a10', 2);
      const cabColors = ['#ff6b6b', '#ff9f43', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      const wheelRiders = sprites.filter((sp) => sp.activity?.kind === 'wheel');
      for (let i = 0; i < 6; i++) {
        const a = wheelRot + (i * Math.PI * 2) / 6;
        const cx = Math.cos(a) * 42, cy = -10 + Math.sin(a) * 42;
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(cx, cy); ctx.stroke();
        circ(ctx, cx, cy, 12, cabColors[i], '#4f2a10', 2);
        const activeRider = wheelRiders.find((sp) => sp.activity.cabIdx === i);
        if (activeRider) {
          txt(ctx, activeRider.icon, cx, cy - 2, 18, '#fff', '');
          if (activeRider.hat) txt(ctx, activeRider.hat, cx, cy - 13, 12, '#fff', '');
        }
      }
      circ(ctx, 0, -10, 9, '#ff6b6b', '#4f2a10', 2.5);
    } else if (b.id === 2) {
      rRect(ctx, -46, -22, 92, 58, 12, '#38bdf8', '#4f2a10', 3);
      rRect(ctx, -50, -32, 100, 16, 6, '#0284c7', '#4f2a10', 2.5);
      rRect(ctx, -18, 6, 36, 30, 8, '#fef3c7', '#4f2a10', 2.5);
      ctx.save(); ctx.translate(-12, -9); ctx.rotate(nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 22, '#fff', ''); ctx.restore();
      ctx.save(); ctx.translate(14, -12); ctx.rotate(-nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 18, '#fff', ''); ctx.restore();
    } else if (b.id === 3) {
      rRect(ctx, -48, -16, 96, 52, 8, '#fde68a', '#4f2a10', 3);
      ctx.beginPath(); ctx.moveTo(-56, -14); ctx.lineTo(0, -50); ctx.lineTo(56, -14); ctx.closePath();
      ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      for (const px of [-30, 0, 30]) rRect(ctx, px - 5, -10, 10, 40, 3, '#fffbeb', '#4f2a10', 2);
      const coinScaleX = Math.max(0.25, Math.abs(Math.cos(nowSec * 2.2)));
      ctx.save(); ctx.translate(0, -29); ctx.scale(coinScaleX, 1);
      circ(ctx, 0, 0, 14, '#ffce44', '#4f2a10', 2.5);
      txt(ctx, '¥', 0, 1, 16, '#9a241b', '');
      ctx.restore();
      const bankInt = save.bank?.interest || 0;
      if (bankInt > 0) {
        const ib = Math.sin(nowSec * 5) * 3;
        rRect(ctx, -54, -76 + ib, 108, 22, 11, '#22c55e', '#4f2a10', 2);
        txt(ctx, `💰 利息+${money(bankInt)}`, 0, -64.5 + ib, 11.5, '#fffdf5', '');
      }
    } else if (b.id === 4) {
      // 🌱 魔法温室（阳光玻璃木框花房 + 摇曳向日葵幼苗 + 闪烁阳光微粒！）
      rRect(ctx, -46, -12, 92, 48, 8, '#dcfce7', '#4f2a10', 3);
      ctx.beginPath(); ctx.moveTo(-50, -10); ctx.lineTo(-26, -44); ctx.lineTo(26, -44); ctx.lineTo(50, -10); ctx.closePath();
      ctx.fillStyle = '#bae6fdcc'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      ctx.strokeStyle = '#7c4a26'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, 36); ctx.moveTo(-46, 12); ctx.lineTo(46, 12); ctx.stroke();
      const sway = Math.sin(nowSec * 3) * 3;
      txt(ctx, '🌻', -18 + sway, 10, 22, '#fff', '');
      txt(ctx, '🍓', 18 - sway, 12, 20, '#fff', '');
      txt(ctx, '☀️', 30, -34 + Math.sin(nowSec * 4) * 3, 16, '#f59e0b', '');
    } else if (b.id === 5) {
      rRect(ctx, -46, -20, 92, 56, 14, '#fffce8', '#4f2a10', 3);
      const stripes = ['#ff6b6b', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      const shiftIdx = Math.floor(nowSec * 3.5);
      stripes.forEach((_, i) => {
        rRect(ctx, -44 + i * 17.5, -34, 18, 18, 5, stripes[(i + shiftIdx) % 5], '#4f2a10', 2);
      });
      txt(ctx, '🎨', 0, 10, 30, '#fff', '');
    } else if (b.id === 6) {
      rRect(ctx, -32, -34, 64, 70, 9, '#f3d59b', '#4f2a10', 3);
      ctx.beginPath(); ctx.moveTo(-40, -32); ctx.lineTo(0, -68); ctx.lineTo(40, -32); ctx.closePath();
      ctx.fillStyle = '#c2410c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      circ(ctx, 0, -6, 22, '#fffdf6', '#4f2a10', 2.8);
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(nowSec * 0.4) * 11, -6 + Math.sin(nowSec * 0.4) * 11); ctx.stroke();
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(nowSec * 2.2) * 16, -6 + Math.sin(nowSec * 2.2) * 16); ctx.stroke();
      circ(ctx, 0, -6, 2.8, '#4f2a10');
    } else if (b.id === 7) {
      rRect(ctx, -40, -8, 80, 46, 10, '#e2e8f0', '#4f2a10', 3);
      ctx.beginPath(); ctx.arc(0, -8, 38, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = '#312e81'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      const sway = Math.sin(nowSec * 1.4) * 0.16;
      ctx.save(); ctx.translate(10, -24); ctx.rotate(-0.55 + sway);
      rRect(ctx, 0, -6, 38, 12, 4, '#f59e0b', '#4f2a10', 2.2);
      ctx.restore();
      if (Math.sin(nowSec * 4) > 0) txt(ctx, '✦', -18, -22, 14, '#fde047', '');
    } else if (b.id === 8) {
      rRect(ctx, -48, -16, 96, 54, 12, '#fff7ed', '#4f2a10', 3);
      const rCols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
      rCols.forEach((col, i) => {
        ctx.beginPath(); ctx.arc(0, -14, 44 - i * 4.5, Math.PI, 0);
        ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.stroke();
      });
      rRect(ctx, -16, 6, 32, 32, 8, '#7c3aed', '#4f2a10', 2.5);
      const np = (nowSec * 0.9) % 1;
      txt(ctx, '🎵', -24 + Math.sin(np * 6) * 6, -34 - np * 24, 17, '#f59e0b', '');
      txt(ctx, '🎶', 24 - Math.sin(np * 6) * 6, -28 - ((np + 0.5) % 1) * 24, 17, '#ec4899', '');
    }

    const badgeBg = b.game ? '#ffdf49' : '#4f2a10ee';
    const badgeCol = b.game ? '#3f220f' : '#ffdf49';
    rRect(ctx, -50, 36, 100, 23, 10, badgeBg, '#4f2a10', 2);
    txt(ctx, b.game ? b.perk : b.name, 0, 48, 12, badgeCol, '');
    ctx.restore();
  }

  function drawParkedTank(ctx, nowSec) {
    const skin = TANK_SKINS[save.skin || 0] || TANK_SKINS[0];
    const tx = TANK_X, ty = TANK_Y;
    const onboard = save.rescued || [];
    const chug = Math.sin(nowSec * 14) * 1.1;

    ctx.save();
    ctx.translate(tx, ty + chug);
    if (onboard.length > 0) {
      const pulse = 42 + 6 * Math.sin(nowSec * 6);
      circ(ctx, 0, 0, pulse, '#ffdf4938', '#ffce44', 3.5);
    }
    const ep = (nowSec * 1.4) % 1;
    circ(ctx, -12, 26 + ep * 16, 3 + ep * 4, `rgba(255,255,255,${(1 - ep) * 0.65})`);
    rRect(ctx, -28, -22, 56, 46, 10, '#223440', '#18354b', 3);
    rRect(ctx, -22, -18, 44, 38, 8, skin.body, '#18354b', 2.5);
    rRect(ctx, -16, -14, 32, 30, 6, skin.top);
    rRect(ctx, -5, -38, 10, 26, 3, '#b4cbd6', '#18354b', 2);
    circ(ctx, 0, 0, 14, skin.body, '#18354b', 2.5);
    txt(ctx, '★', 0, 0, 16, skin.star, '#18354b');
    ctx.restore();

    onboard.slice(0, 6).forEach((a, i) => {
      const ox = tx - 48 + (i % 3) * 48;
      const oy = ty + (i < 3 ? 28 : 48) - Math.abs(Math.sin(nowSec * 6 + i)) * 5;
      circ(ctx, ox, oy, 14, '#fff3c4', '#4f2a10', 2);
      txt(ctx, a.icon, ox, oy, 20, '#fff', '');
    });
    if (onboard.length > 0) {
      rRect(ctx, tx - 78, ty - 70, 156, 28, 13, '#ffdf49', '#4f2a10', 2.5);
      txt(ctx, `👇 点我放 ${onboard.length} 只下车`, tx, ty - 55, 13.5, '#3f220f', '');
    }
  }

  // 右上角悬浮小地图（显示全岛建筑分布与当前视野框，点小地图可瞬间滑到对应区域！）
  function drawMinimap(ctx) {
    const mw = 154, mh = 88;
    const mx = VW - mw - 14, my = 12;
    ctx.save();
    rRect(ctx, mx, my, mw, mh, 12, 'rgba(30, 114, 145, 0.85)', '#4f2a10', 2.5);
    // 简缩海岛轮廓
    ctx.fillStyle = '#88d26c';
    ctx.beginPath();
    ctx.ellipse(mx + mw / 2, my + mh / 2, mw * 0.42, mh * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // 建筑点位（已建金色、未建灰白）
    for (const b of BASE_BUILDINGS) {
      const bx = mx + (b.x / PW) * mw;
      const by = my + (b.y / PH) * mh;
      circ(ctx, bx, by, 3.3, save.homes.includes(b.id) ? '#ffdf49' : '#ffffffaa', '#4f2a10', 1);
    }
    // 当前视野白框
    const vx = mx + (camX / PW) * mw;
    const vy = my + (camY / PH) * mh;
    const vw = (VW / PW) * mw;
    const vh = (VH / PH) * mh;
    ctx.strokeStyle = '#fffdf5';
    ctx.lineWidth = 2;
    ctx.strokeRect(vx, vy, vw, vh);
    ctx.restore();
  }

  function renderPark(now) {
    if (!panel.open || !parkCanvas || !pctx) { rafId = 0; return; }
    rafId = requestAnimationFrame(renderPark);
    const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
    lastNow = now;
    const nowSec = now / 1000;
    const ctx = pctx;

    // 拖动惯性滑行
    if (!dragging && (Math.abs(velX) > 0.2 || Math.abs(velY) > 0.2)) {
      camX += velX;
      camY += velY;
      velX *= 0.88;
      velY *= 0.88;
      clampCam();
    }

    ctx.save();
    ctx.fillStyle = '#39aecb';
    ctx.fillRect(0, 0, VW, VH);
    ctx.translate(-camX, -camY);

    // 1. 碧海波光 + 四区联景超大绿岛
    for (let i = 0; i < 65; i++) {
      rRect(ctx, ((i * 263) % (PW - 60)) + Math.sin(nowSec * 1.5 + i) * 12, (i * 131) % (PH - 30), 34, 5, 2.5, '#ffffff45');
    }
    txt(ctx, '⛵', ((nowSec * 42) % (PW + 100)) - 50, 42 + Math.sin(nowSec * 3) * 3, 24, '#fff', '');

    traceIslandPath(ctx, 18);
    ctx.fillStyle = '#c49052'; ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = '#a3eddfaa'; ctx.stroke();

    traceIslandPath(ctx, 0);
    ctx.fillStyle = '#88d26c'; ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#ffe4a5'; ctx.stroke();

    // 西南暖金沙滩浅湾
    ctx.save();
    ctx.beginPath(); ctx.ellipse(470, 1075, 230, 56, 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#fde6a8cc'; ctx.fill();
    ctx.restore();

    // 蜿蜒四区曲线石子大道网
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const drawPaths = (col, lw) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath();
      // 南门坦克 -> 中央喷泉 -> 进化坛 -> 北方摩天轮
      ctx.moveTo(TANK_X, TANK_Y);
      ctx.bezierCurveTo(1060, 910, 1140, 845, 1100, 760);
      ctx.bezierCurveTo(1055, 635, 1145, 445, 1100, 265);
      // 喷泉 -> 西南野餐亭 -> 车库 -> 金币银行 -> 魔法钟楼 -> 摩天轮
      ctx.moveTo(1100, 760);
      ctx.quadraticCurveTo(960, 795, 845, 805);
      ctx.quadraticCurveTo(705, 845, 590, 860);
      ctx.quadraticCurveTo(445, 765, 365, 635);
      ctx.quadraticCurveTo(495, 515, 690, 415);
      ctx.quadraticCurveTo(890, 315, 1100, 265);
      ctx.moveTo(845, 805);
      ctx.quadraticCurveTo(745, 610, 690, 415);
      // 喷泉 -> 涂装工坊 -> 天鹅湖拱桥 -> 天文台 & 修理厂
      ctx.moveTo(1100, 760);
      ctx.quadraticCurveTo(1235, 775, 1365, 785);
      ctx.quadraticCurveTo(1445, 650, 1480, 560);
      ctx.quadraticCurveTo(1495, 445, 1475, 335);
      ctx.quadraticCurveTo(1635, 315, 1790, 310);
      // 涂装工坊 -> 音乐厅 -> 码头分类火车站 -> 冰冻塔 -> 修理厂
      ctx.moveTo(1365, 785);
      ctx.quadraticCurveTo(1435, 895, 1515, 970);
      ctx.quadraticCurveTo(1655, 985, 1790, 970);
      ctx.quadraticCurveTo(1850, 820, 1850, 665);
      ctx.quadraticCurveTo(1835, 480, 1790, 310);
      ctx.moveTo(1480, 560);
      ctx.quadraticCurveTo(1670, 610, 1850, 665);
      ctx.stroke();
    };
    drawPaths('#cfa463', 36);
    drawPaths('#f5dba0', 28);
    ctx.restore();

    // 东北「天鹅湖」+ 跨湖木桥 + 白天鹅 (1480, 560)
    ctx.save();
    ctx.beginPath(); ctx.ellipse(1480, 560, 145, 82, -0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#48b8d6'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#b3f3ebcc'; ctx.stroke();
    ctx.restore();
    for (const [lx, ly] of [[1395, 535], [1565, 588], [1435, 608]]) {
      circ(ctx, lx, ly, 12, '#2f9e44', '#166534', 1.8);
      circ(ctx, lx + 3, ly - 3, 3.5, '#f472b6');
    }
    txt(ctx, '🦢', 1410 + Math.sin(nowSec * 1.3) * 24, 568 + Math.cos(nowSec * 1.1) * 7, 26, '#fff', '');
    ctx.save();
    ctx.translate(1480, 560); ctx.rotate(-0.42);
    rRect(ctx, -64, -22, 128, 44, 8, '#c87d3b', '#4f2a10', 2.8);
    for (let bi = -50; bi <= 50; bi += 18) rRect(ctx, bi - 6, -18, 12, 36, 2, '#eba760', '#7c4a26', 1.4);
    ctx.restore();

    // 东南海港木栈道码头 + 红帆小船 (1975, 1020)
    ctx.save();
    ctx.translate(1975, 1020); ctx.rotate(0.42);
    rRect(ctx, -26, -18, 105, 36, 6, '#b8783f', '#4f2a10', 2.8);
    for (let di = -14; di <= 62; di += 18) rRect(ctx, di, -15, 12, 30, 2, '#dfa167', '#7c4a26', 1.4);
    ctx.restore();
    txt(ctx, '⛵', 2055, 1070 + Math.sin(nowSec * 3.2) * 5, 30, '#fff', '');

    // 野花与环岛绿树点缀
    for (const [fx, fy, col] of [
      [340, 440, '#ff85c0'], [560, 280, '#ffce44'], [880, 620, '#fffce8'], [560, 960, '#a78bfa'],
      [1260, 260, '#ff85c0'], [1280, 990, '#ffce44'], [1960, 480, '#ff85c0'], [1650, 1080, '#fffce8'],
      [960, 320, '#ffce44'], [1670, 420, '#a78bfa'],
    ]) {
      circ(ctx, fx, fy, 6.5, col); circ(ctx, fx, fy, 2.8, '#f59e0b');
    }
    for (const [tx, ty] of [
      [250, 310], [1950, 300], [270, 880], [1920, 860],
      [760, 170], [1420, 165], [760, 1085], [1420, 1085],
      [460, 470], [1680, 470], [1160, 460], [1660, 770],
    ]) {
      const sway = Math.sin(nowSec * 2.2 + tx * 0.03) * 3.5;
      circ(ctx, tx, ty + 8, 22, '#22453730');
      rRect(ctx, tx - 5, ty - 8, 10, 22, 3, '#945333');
      circ(ctx, tx + sway, ty - 14, 24, '#328b55');
      circ(ctx, tx - 4 + sway * 1.2, ty - 19, 17, '#57af55');
    }

    // 2. 永久动态场景装饰 + 自带互动设施与消费小铺 + 9 座可建造建筑
    drawParkDecors(ctx, nowSec);
    drawBuiltInProps(ctx, nowSec);
    for (const b of BASE_BUILDINGS) {
      drawBuilding(ctx, b, save.homes.includes(b.id), nowSec);
    }

    // 3. 👑 皇冠大明星吐真钱
    const crowns = sprites.filter((s) => s.lv >= 3);
    if (crowns.length && parkCoins.length < 4) {
      coinDropTimer -= dt;
      if (coinDropTimer <= 0) {
        coinDropTimer = 6.5;
        const giver = crowns[Math.floor(Math.random() * crowns.length)];
        const val = crownCoinValue(giver.stars);
        parkCoins.push({ x: clamp(giver.x + (Math.random() - 0.5) * 44, 240, PW - 240), y: clamp(giver.y + 20, 200, PH - 200), value: val, age: 0 });
        spawnGlyph(giver.x, giver.y - 12, '💰');
      }
    }
    for (const pc of parkCoins) {
      pc.age += dt;
      const bob = Math.sin(nowSec * 5 + pc.x) * 3;
      const bill = RMB_BILLS.find((b) => b.value === pc.value) || RMB_BILLS[1];
      const im = rmbImages[bill.value];
      circ(ctx, pc.x, pc.y + bob, 24, '#ffdf4938', '#ffce44', 2.2);
      if (im && im.complete && im.naturalWidth > 0) {
        if (bill.kind === 'coin') {
          ctx.save(); ctx.beginPath(); ctx.arc(pc.x, pc.y + bob, 17, 0, Math.PI * 2); ctx.clip();
          ctx.drawImage(im, pc.x - 17, pc.y + bob - 17, 34, 34); ctx.restore();
        } else {
          ctx.save(); ctx.beginPath(); ctx.roundRect(pc.x - 25, pc.y + bob - 13, 50, 26, 4); ctx.clip();
          ctx.drawImage(im, pc.x - 25, pc.y + bob - 13, 50, 26); ctx.restore();
        }
      } else {
        circ(ctx, pc.x, pc.y + bob, 16, '#ffce44', '#4f2a10', 2);
        txt(ctx, bill.label, pc.x, pc.y + bob, 11, '#3f220f', '');
      }
    }

    // 4. 草地小动物漫步嬉戏 + 游泳(救生圈) + 坐摩天轮 + 沙滩晒太阳 + 心愿气泡
    for (const s of sprites) {
      s.hop = Math.max(0, s.hop - dt);
      s.moodCd -= dt;
      if (!s.wish && !s.activity) {
        s.wishCd = (s.wishCd ?? 6) - dt;
        if (s.wishCd <= 0) {
          const activeWishes = sprites.filter((x) => x.wish).length;
          if (activeWishes < 3) s.wish = pickAnimalWish(save.homes);
          s.wishCd = 8 + Math.random() * 6;
        }
      }

      // 正在进行专属乐园活动（游泳 / 坐摩天轮 / 沙滩晒太阳 / 跑向目的地）
      if (s.activity) {
        const act = s.activity;
        if (act.kind === 'walkTo') {
          const dx = act.tx - s.x, dy = act.ty - s.y, d = Math.hypot(dx, dy);
          if (d < 16) {
            if (act.targetKind === 'swim') {
              s.activity = { kind: 'swim', timer: 7.5, angle: Math.random() * Math.PI * 2 };
              spawnConfetti(s.x, s.y, 12);
              spawnGlyph(s.x, s.y - 16, '💦 扑通!');
              AUDIO.playSfx('sfx-select', 0.8);
              AUDIO.playVoice('v-pet-swim', { cooldownMs: 4000 });
            } else if (act.targetKind === 'wheel') {
              const usedCabs = new Set(sprites.filter((x) => x.activity?.kind === 'wheel').map((x) => x.activity.cabIdx));
              let cabIdx = 0;
              while (usedCabs.has(cabIdx) && cabIdx < 5) cabIdx++;
              s.activity = { kind: 'wheel', cabIdx, timer: 8.0 };
              spawnConfetti(1100, 265, 14);
              spawnGlyph(1100, 230, '🎡 兜风咯!');
              AUDIO.playSfx('sfx-select', 0.8);
              AUDIO.playVoice('v-pet-wheel', { cooldownMs: 4000 });
            } else if (act.targetKind === 'beach') {
              s.activity = { kind: 'beach', timer: 7.0 };
              spawnConfetti(s.x, s.y, 10);
              spawnGlyph(s.x, s.y - 16, '🕶️ 好舒服!');
              AUDIO.playSfx('sfx-select', 0.75);
            }
          } else {
            s.x += (dx / d) * 210 * dt;
            s.y += (dy / d) * 210 * dt;
          }
        } else {
          act.timer -= dt;
          if (act.kind === 'swim') {
            act.angle += dt * 0.85;
            s.x = 1480 + Math.cos(act.angle) * 86;
            s.y = 560 + Math.sin(act.angle) * 42;
            if (Math.random() < 0.04) spawnGlyph(s.x, s.y - 10, '💦');
          } else if (act.kind === 'wheel') {
            s.x = 1100; s.y = 265;
            if (Math.random() < 0.03) spawnGlyph(1100 + (Math.random() - 0.5) * 60, 230, '🎵');
          } else if (act.kind === 'beach') {
            if (Math.random() < 0.025) spawnGlyph(s.x, s.y - 14, '☀️');
          }
          if (act.timer <= 0) {
            const doneKind = act.kind;
            s.activity = null;
            const outSpot = pickMeadowSpot();
            if (doneKind === 'swim' || doneKind === 'wheel') {
              s.x = doneKind === 'wheel' ? 1100 : 1345;
              s.y = doneKind === 'wheel' ? 330 : 620;
            }
            s.tx = outSpot.x; s.ty = outSpot.y; s.hop = 0.65;
            rewardPetActivity(s, doneKind, true);
          }
        }
      } else {
        if (s.moodCd <= 0) {
          s.moodCd = 4 + Math.random() * 5;
          if (!s.wish) spawnGlyph(s.x, s.y - 10, moodGlyphs[Math.floor(Math.random() * moodGlyphs.length)]);
        }
        if (s.wait > 0) {
          s.wait -= dt;
        } else {
          const dx = s.tx - s.x, dy = s.ty - s.y;
          const d = Math.hypot(dx, dy);
          if (d < 10) {
            s.wait = 0.9 + Math.random() * 2;
            const nxt = pickMeadowSpot();
            s.tx = nxt.x; s.ty = nxt.y;
          } else {
            const speed = s.hop > 0 ? 110 : 62;
            s.x += (dx / d) * speed * dt;
            s.y += (dy / d) * speed * dt;
          }
        }
      }

      // 坐进摩天轮吊舱时，已在摩天轮建筑内绘制，不在草地上重复画！
      if (s.activity?.kind === 'wheel') continue;

      const size = s.lv >= 3 ? 38 : s.lv === 2 ? 33 : 28;
      const isSwim = s.activity?.kind === 'swim';
      const isBeach = s.activity?.kind === 'beach';
      const walkBob = isSwim
        ? Math.sin(nowSec * 5 + s.phase) * 3.5
        : (isBeach || s.wait > 0)
          ? Math.sin(nowSec * 3.5 + s.phase) * 2
          : Math.abs(Math.sin(nowSec * 10 + s.phase)) * 6;
      const joyHop = s.hop > 0 ? Math.sin((s.hop / 0.65) * Math.PI) * 26 : 0;
      const yDraw = s.y - walkBob - joyHop;

      // 沙滩躺巾（晒太阳专属）
      if (isBeach) {
        rRect(ctx, s.x - 28, s.y - 6, 56, 30, 8, '#ff85c0', '#4f2a10', 2);
        rRect(ctx, s.x - 24, s.y + 4, 48, 8, 2, '#fffdf5');
      } else if (isSwim) {
        // 天鹅湖水波 + 粉黄条纹救生圈！
        const rip = 22 + ((nowSec * 18 + s.phase * 10) % 14);
        circ(ctx, s.x, s.y + 8, rip, '#0000', 'rgba(255,255,255,0.65)', 2);
        circ(ctx, s.x, yDraw + 9, 22, '#ff6b81', '#4f2a10', 2.4);
        circ(ctx, s.x, yDraw + 9, 13, '#48b8d6', '#ffce44', 3);
      } else {
        circ(ctx, s.x, s.y + 14, s.lv >= 3 ? 18 : 13, '#244e472c');
      }

      // 牵手高亮光圈
      if (ledSprite === s) {
        const lp = 32 + Math.sin(nowSec * 8) * 4;
        circ(ctx, s.x, yDraw, lp, 'rgba(255, 223, 73, 0.28)', '#ffdf49', 4);
      } else if (s.lv >= 3) {
        circ(ctx, s.x, yDraw, 25, '#ffdf4938', '#ffce44', 2.2);
      } else if (s.lv === 2) {
        circ(ctx, s.x, yDraw, 20, '#60efff28', '#ffce44aa', 2);
      }

      txt(ctx, s.icon, s.x, yDraw, s.hop > 0 ? size + 5 : size, '#fff', '');
      if (isBeach) txt(ctx, '🕶️', s.x, yDraw - 2, 18, '#fff', '');
      else if (s.hat) {
        const hatY = (s.hat === '🕶️' || s.hat === '🧣' || s.hat === '🦸') ? yDraw + 4 : yDraw - 16;
        txt(ctx, s.hat, s.x, hatY, 17, '#fff', '');
      }

      if (s.lv >= 3) {
        txt(ctx, '👑', s.x, yDraw - 25, 18, '#ffdf49', '');
        if ((s.stars || 1) >= 2) {
          rRect(ctx, s.x + 10, yDraw - 26, 32, 17, 8, '#7c2d12', '#ffdf49', 1.6);
          txt(ctx, `★${s.stars}`, s.x + 26, yDraw - 17, 11, '#ffdf49', '');
        }
      } else if (s.lv === 2) {
        txt(ctx, '⭐', s.x + 15, yDraw - 15, 14, '#ffdf49', '');
      }

      // 可爱云朵「💭 心愿气泡」（引导小朋友点它并带它完成心愿！）
      if (s.wish && !s.activity) {
        const wb = Math.sin(nowSec * 4 + s.phase) * 3;
        rRect(ctx, s.x + 14, yDraw - 48 + wb, 46, 26, 13, '#fffdf6', '#4f2a10', 2);
        txt(ctx, `💭${s.wish.icon}`, s.x + 37, yDraw - 34.5 + wb, 14, '#3f220f', '');
      }
    }

    // 5. 🫧 吹泡泡形状/数字挑战（漂浮在当前视口范围内，方便小朋友随时戳！）
    for (const bb of bubbles) {
      bb.age += dt;
      bb.wob = Math.max(0, (bb.wob || 0) - dt);
      bb.x += bb.vx * dt + Math.sin(nowSec * 2 + bb.ph) * 14 * dt;
      bb.y += bb.vy * dt;
      const minX = camX + 80, maxX = camX + VW - 80;
      const minY = camY + 90, maxY = camY + VH - 90;
      if (bb.x < minX || bb.x > maxX) bb.vx = -bb.vx;
      if (bb.y < minY || bb.y > maxY) bb.vy = -bb.vy;
      bb.x = clamp(bb.x, minX, maxX);
      bb.y = clamp(bb.y, minY, maxY);
      if (bb.popped) continue;

      const shakeX = bb.wob > 0 ? Math.sin(nowSec * 45) * 6 : 0;
      const bx = bb.x + shakeX, by = bb.y;
      circ(ctx, bx, by, bb.r, 'rgba(255, 253, 244, 0.82)', bb.col, 3.2);
      circ(ctx, bx - bb.r * 0.34, by - bb.r * 0.34, bb.r * 0.25, 'rgba(255,255,255,0.92)');
      if (bb.token === 'tri') {
        ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(bx, by - 14); ctx.lineTo(bx + 15, by + 11); ctx.lineTo(bx - 15, by + 11); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (bb.token === 'cir') {
        circ(ctx, bx, by, 13, '#38bdf8', '#4f2a10', 2.2);
      } else if (bb.token === 'sq') {
        rRect(ctx, bx - 12, by - 12, 24, 24, 4, '#22c55e', '#4f2a10', 2.2);
      } else if (bb.token === 'star') {
        txt(ctx, '⭐', bx, by + 1, 24, '#f59e0b', '');
      } else if (bb.token !== undefined) {
        txt(ctx, String(bb.token), bx, by + 1, 24, '#3f220f', '');
      }
    }
    bubbles = bubbles.filter((b) => !b.popped);

    // 6. 3合1 彩虹进化旋涡
    if (evolveAnim) {
      evolveAnim.age += dt;
      const k = clamp(evolveAnim.age / evolveAnim.dur, 0, 1);
      const cx = PROPS.altar.x, cy = PROPS.altar.y;
      const radius = (1 - k) * 95;
      circ(ctx, cx, cy, 36 + k * 46, 'rgba(255, 223, 73, 0.34)', '#ffce44', 4);
      for (let i = 0; i < 3; i++) {
        const a = k * Math.PI * 6 + (i * Math.PI * 2) / 3;
        txt(ctx, evolveAnim.icon, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 32, '#fff', '');
      }
      if (k >= 1) {
        const ev = evolveAnim;
        evolveAnim = null;
        spawnConfetti(cx, cy, 44);
        spawnRing(cx, cy, '#ffce44');
        spawnGlyph(cx, cy - 20, ev.nextLv >= 3 ? '👑 进化！' : '⭐ 进化！');
        syncSprites();
        updateBaseHeader();
      }
    }

    // 7. 蝴蝶 + 下车动画 + 坦克 + 白云 + 粒子
    for (const bf of butterflies) {
      const bx = bf.x + Math.cos(nowSec * 1.3 + bf.ph) * 65;
      const by = bf.y + Math.sin(nowSec * 2.4 + bf.ph) * 28;
      const wing = 3.5 + Math.abs(Math.sin(nowSec * 14 + bf.ph)) * 4.5;
      circ(ctx, bx - wing * 0.6, by, wing * 0.6, bf.col);
      circ(ctx, bx + wing * 0.6, by, wing * 0.6, bf.col);
    }
    for (const a of dropAnims) {
      a.age += dt;
      if (a.age < 0) continue;
      const k = clamp(a.age / a.dur, 0, 1);
      const ease = 1 - Math.pow(1 - k, 2);
      const x = a.sx + (a.tx - a.sx) * ease;
      const y = a.sy + (a.ty - a.sy) * ease - Math.sin(k * Math.PI) * 105;
      circ(ctx, x, y, 20, '#ffdf4944', '#ffce44', 2.5);
      txt(ctx, a.animal.icon, x, y, 30, '#fff', '');
      if (k >= 1 && !a.done) {
        a.done = true;
        recordRescuedCodex(a.animal.icon);
        const added = addAnimalToPark(save.parkAnimals, a.animal);
        save.parkAnimals = added.list;
        store();
        syncSprites();
        spawnConfetti(a.tx, a.ty, added.mergedIntoCrown ? 24 : 12);
        spawnGlyph(a.tx, a.ty, added.mergedIntoCrown ? `👑★${added.target.stars} 升星!` : '❤️');
        updateBaseHeader();
      }
    }
    dropAnims = dropAnims.filter((a) => !a.done);

    drawParkedTank(ctx, nowSec);

    for (const cl of clouds) {
      const cx = ((cl.x + nowSec * cl.spd) % (PW + 200)) - 100;
      circ(ctx, cx + 10, cl.y + 38, 22 * cl.s, '#15304a10');
      circ(ctx, cx - 14 * cl.s, cl.y, 16 * cl.s, '#ffffffbb');
      circ(ctx, cx + 2 * cl.s, cl.y - 6 * cl.s, 20 * cl.s, '#ffffffcc');
      circ(ctx, cx + 20 * cl.s, cl.y + 1 * cl.s, 15 * cl.s, '#ffffffbb');
    }

    for (const f of parkFx) {
      f.x += Math.cos(f.a) * f.v * dt;
      f.y += Math.sin(f.a) * f.v * dt;
      f.life -= dt;
      if (f.life <= 0) continue;
      ctx.globalAlpha = clamp(f.life * 2.5, 0, 1);
      if (f.ring) {
        const pr = 1 - f.life / f.maxLife;
        circ(ctx, f.x, f.y, 12 + pr * 48, '#0000', f.color, 3 * (1 - pr));
      } else if (f.glyph) {
        txt(ctx, f.glyph, f.x, f.y, 19, '#fff', '#4f2a10');
      } else {
        circ(ctx, f.x, f.y, Math.max(0.5, 6.5 * f.life), f.color);
      }
    }
    ctx.globalAlpha = 1;
    parkFx = parkFx.filter((f) => f.life > 0);
    ctx.restore();

    // 视口固定 UI：右上角小地图 + 泡泡挑战横幅 / 牵手引导横幅
    drawMinimap(ctx);
    if (bubbleRound && bubbles.length) {
      rRect(ctx, VW / 2 - 220, 14, 440, 42, 21, '#fdf6e3f5', '#4f2a10', 3);
      txt(ctx, `🫧 ${bubbleRound.challenge.label} · 剩 ${bubbleRound.remaining} 个 · 🔊`, VW / 2, 36, 16, '#3f220f', '');
    } else if (ledSprite) {
      const wishTxt = ledSprite.wish ? `（${ledSprite.wish.icon} ${ledSprite.wish.label}）` : '· 点湖游泳 / 摩天轮 / 沙滩 / 建筑';
      rRect(ctx, VW / 2 - 275, 14, 550, 42, 21, '#fff8dbf5', '#4f2a10', 3);
      txt(ctx, `🐾 正牵着 ${ledSprite.icon}${ledSprite.name} ${wishTxt} · ✕松手`, VW / 2, 36, 14.5, '#3f220f', '');
    }
  }

  function dropOffAnimals() {
    const onboard = save.rescued || [];
    if (!onboard.length) return;
    const batch = onboard.splice(0, onboard.length);
    store();
    batch.forEach((animal, idx) => {
      const dest = pickMeadowSpot();
      dropAnims.push({ animal, sx: TANK_X, sy: TANK_Y, tx: dest.x, ty: dest.y, age: -idx * 0.14, dur: 0.72, done: false });
    });
    spawnConfetti(TANK_X, TANK_Y - 16, 26);
    AUDIO.playSfx('sfx-coin', 0.85);
    AUDIO.playVoice('v-base-dropoff', { force: true });
    updateBaseHeader();
    hud();
  }

  function blowBubbles() {
    const round = generateBubbleRound(bubbleRoundIdx++);
    bubbleRound = { challenge: round.challenge, remaining: round.targetCount };
    bubbles = [];
    const cols = ['#ef4444', '#38bdf8', '#f59e0b', '#22c55e', '#a855f7'];
    round.tokens.forEach((token, i) => {
      const colIdx = i % 5;
      const rowIdx = Math.floor(i / 5);
      bubbles.push({
        x: camX + 160 + colIdx * 195 + (Math.random() - 0.5) * 40,
        y: camY + 170 + rowIdx * 210 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 34,
        vy: (Math.random() - 0.5) * 28,
        r: 31, col: cols[i % cols.length], token,
        ph: Math.random() * 6, age: 0, wob: 0, popped: false,
      });
    });
    AUDIO.playSfx('sfx-select', 0.75);
    AUDIO.playVoice(round.challenge.voice, { force: true });
  }

  function triggerEvolve() {
    if (evolveAnim) return;
    const grp = findEvolvableGroup(save.parkAnimals);
    if (!grp) return;
    const res = evolveGroup(save.parkAnimals, grp.icon, grp.lv);
    if (!res) return;
    save.parkAnimals = res.list;
    store();
    evolveAnim = { icon: grp.icon, nextLv: res.evolved.lv, age: 0, dur: 1.05 };
    AUDIO.playSfx('sfx-win', 0.85);
    AUDIO.playVoice('v-park-evolve', { force: true });
    updateBaseHeader();
    hud();
  }

  // 🎨 涂装工坊换肤弹窗（点岛上涂装工坊打开，不再在基地外面占一排按钮！）
  function openSkinModal() {
    stopLoop();
    show('🎨 涂装工坊 · 选择坦克炫酷皮肤');
    const bar = document.createElement('div');
    bar.className = 'skin-bar';
    for (const sk of TANK_SKINS) {
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'skin-btn' + ((save.skin || 0) === sk.id ? ' active' : '');
      sb.style.background = sk.body;
      sb.textContent = `🎨 ${sk.name}`;
      sb.onclick = () => {
        save.skin = sk.id;
        store();
        AUDIO.playSfx('sfx-select', 0.75);
        AUDIO.playVoice('v-base-skin', { force: true });
        openSkinModal();
      };
      bar.append(sb);
    }
    panel.append(bar);
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
    panel.append(actions);
  }

  // 🧺 公平分零食（通关发「真人民币 + 免费大炮弹」双奖励 + 小动物成长）
  function openFeedGame() {
    stopLoop();
    normalizeAllParkAnimals();
    const round = generateFairFeedRound(save.parkAnimals);
    let wonRound = false;
    let wonReward = null;
    AUDIO.playVoice('v-feed-open', { force: true });

    const redraw = (unfairFlag = false) => {
      const used = round.bowls.reduce((s, v) => s + v, 0);
      const rem = round.total - used;
      show(`🧺 野餐分零食 · 剩 ${rem} 个`);

      const basket = document.createElement('div');
      basket.className = 'feed-basket';
      if (rem > 0) {
        for (let i = 0; i < rem; i++) {
          const sp = document.createElement('span');
          sp.className = 'snack-item'; sp.textContent = round.snack;
          basket.append(sp);
        }
      } else {
        basket.innerHTML = wonRound
          ? `<b class="feed-win-eq">🎉 ${round.diners.length} × ${round.per} = ${round.total}（每只 ${round.per} 个）</b>`
          : '<b>🧺 篮子空啦！点「开吃」看看公不公平</b>';
      }
      panel.append(basket);
      if (wonReward) panel.append(makeRewardBanner(wonReward, '🧺 分食大奖'));

      const minBowl = Math.min(...round.bowls);
      const row = document.createElement('div');
      row.className = 'feed-row';
      round.diners.forEach((diner, idx) => {
        const card = document.createElement('div');
        const isShort = unfairFlag && round.bowls[idx] === minBowl;
        card.className = 'feed-bowl-card' + (isShort ? ' short' : '') + (wonRound ? ' happy' : '');
        const animalEl = document.createElement('div');
        animalEl.className = 'feed-animal'; animalEl.textContent = diner.icon;
        const bowlBtn = document.createElement('button');
        bowlBtn.type = 'button'; bowlBtn.className = 'feed-bowl-btn';
        bowlBtn.disabled = wonRound || rem <= 0;
        bowlBtn.innerHTML = `${round.bowls[idx] > 0 ? `<span class="bowl-snacks">${round.snack.repeat(round.bowls[idx])}</span>` : '<span class="bowl-empty">点我放1个</span>'}<b class="bowl-num">${round.bowls[idx]} 个</b>`;
        bowlBtn.onclick = () => { if (rem <= 0 || wonRound) return; round.bowls[idx]++; AUDIO.playSfx('sfx-select', 0.65); redraw(false); };
        card.append(animalEl, bowlBtn);
        if (!wonRound && round.bowls[idx] > 0) {
          const minus = document.createElement('button');
          minus.type = 'button'; minus.className = 'bowl-minus'; minus.textContent = '↩️ 拿回1个';
          minus.onclick = () => { round.bowls[idx]--; AUDIO.playSfx('sfx-select', 0.45); redraw(false); };
          card.append(minus);
        }
        if (isShort) {
          const pout = document.createElement('span');
          pout.className = 'pout-tag'; pout.textContent = '😢 我最少！';
          card.append(pout);
        }
        row.append(card);
      });
      panel.append(row);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (!wonRound) {
        const eatBtn = btn(actions, '🍽️ 开吃！', () => {
          const check = checkFairShare(round.bowls, rem);
          if (!check.ok) {
            AUDIO.playSfx('sfx-bounce', 0.72);
            AUDIO.playVoice('v-feed-unfair', { force: true });
            redraw(true);
            return;
          }
          wonRound = true;
          wonReward = grantParkReward('feed');
          for (let i = 0; i < Math.min(round.diners.length, save.parkAnimals.length); i++) {
            save.parkAnimals[i] = growAnimal(save.parkAnimals[i], 1).animal;
          }
          save.parkAnimals = consolidateParkAnimals(save.parkAnimals);
          store();
          AUDIO.playSfx('sfx-win', 0.85);
          AUDIO.playVoice('v-feed-fair', { force: true });
          redraw(false);
        }, true);
        eatBtn.disabled = rem > 0;
      } else {
        btn(actions, '🧺 再分一轮', openFeedGame, true);
      }
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(false);
  }

  // 🚂 码头魔法多维分类秀（同一集合多维度变身 + 双奖励）
  function openSortGame() {
    stopLoop();
    const set = MULTI_SORT_SETS[sortRoundIdx++ % MULTI_SORT_SETS.length];
    let ruleIdx = 0;
    let remaining = [...set.items].sort(() => Math.random() - 0.5);
    let selectedId = remaining[0]?.id || null;
    let carA = [], carB = [];
    let roundDone = false, setDone = false;
    let finalReward = null;

    const curRule = () => set.rules[ruleIdx];
    AUDIO.playVoice(curRule().voice, { force: true });

    const switchDimension = (nextIdx, announceFlip = true) => {
      ruleIdx = nextIdx % set.rules.length;
      remaining = [...set.items].sort(() => Math.random() - 0.5);
      selectedId = remaining[0]?.id || null;
      carA = []; carB = [];
      roundDone = false; setDone = false; finalReward = null;
      const r = curRule();
      if (announceFlip) AUDIO.playVoiceSequence(['v-sort-magic-flip', r.voice], { force: true });
      else AUDIO.playVoice(r.voice, { force: true });
      redraw(false);
    };

    const redraw = (shakeWrong = false) => {
      const rule = curRule();
      show(`🚂 魔法分类秀 · ${set.title}`);
      panel.append(makePetHostBar(setDone ? '太厉害啦，玩具小火车准点出发咯！' : `我当小小列车长！帮我【${rule.label}】装进魔法车厢吧！`, setDone));
      const dimBar = document.createElement('div');
      dimBar.className = 'sort-dim-bar';
      set.rules.forEach((r, idx) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'sort-dim-pill' + (idx === ruleIdx ? ' active' : '');
        pill.textContent = `✨ 第${idx + 1}变 · ${r.label}`;
        pill.onclick = () => switchDimension(idx, false);
        dimBar.append(pill);
      });
      panel.append(dimBar);

      const stageWrap = document.createElement('div');
      stageWrap.className = 'sort-stage';
      if (!roundDone) {
        const toyWall = document.createElement('div');
        toyWall.className = 'toy-wall' + (shakeWrong ? ' shake' : '');
        for (const item of remaining) {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'toy-chip' + (item.id === selectedId ? ' picked' : '');
          card.innerHTML = `<span class="toy-chip-ico">${item.icon}</span><small>${item.name}</small>`;
          card.onclick = () => { selectedId = item.id; AUDIO.playSfx('sfx-select', 0.6); redraw(false); };
          toyWall.append(card);
        }
        stageWrap.append(toyWall);
      } else {
        if (finalReward) {
          stageWrap.append(makeRewardBanner(finalReward, '🚂 分类大师大奖'));
        } else {
          const winBanner = document.createElement('div');
          winBanner.className = 'sort-spotlight';
          winBanner.innerHTML = `<span class="sort-big-ico">🪄</span><b class="sort-big-name">「${rule.label}」完成 +1元！</b><small style="color:#7c4a21;">同一批玩具，马上变身换种新分法！</small>`;
          stageWrap.append(winBanner);
        }
      }

      const crates = document.createElement('div');
      crates.className = 'sort-crates';
      for (const side of ['a', 'b']) {
        const meta = rule[side];
        const list = side === 'a' ? carA : carB;
        const carBtn = document.createElement('button');
        carBtn.type = 'button';
        carBtn.className = 'sort-crate-btn train-car';
        carBtn.style.background = `linear-gradient(180deg, ${meta.bg}ee 0%, ${meta.bg} 100%)`;
        carBtn.disabled = roundDone;
        carBtn.innerHTML = `<span class="sort-crate-title">${meta.icon} ${meta.name}</span><div class="sort-crate-items">${list.length ? list.map((x) => x.icon).join(' ') : '<span style="font-size:13px;opacity:0.9;">🚂 点我装上车</span>'}</div><div class="train-wheels"><i></i><i></i><i></i></div>`;
        carBtn.onclick = () => {
          const item = remaining.find((x) => x.id === selectedId) || remaining[0];
          if (!item) return;
          if (checkMultiSort(item, rule, side)) {
            if (side === 'a') carA.push(item); else carB.push(item);
            remaining = remaining.filter((x) => x.id !== item.id);
            selectedId = remaining[0]?.id || null;
            AUDIO.playSfx('sfx-coin', 0.78);
            if (remaining.length === 0) {
              roundDone = true;
              const isLast = ruleIdx + 1 >= set.rules.length;
              AUDIO.playSfx('sfx-win', 0.9);
              if (isLast) {
                setDone = true;
                finalReward = grantParkReward('sort');
                AUDIO.playVoice('v-sort-win', { force: true });
              } else {
                save.cash += 100; store(); hud();
                AUDIO.playVoice('v-sort-magic-flip', { force: true });
              }
            }
            redraw(false);
          } else {
            const ded = deductWrongPenalty();
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2500 });
            if (ded) notify('⚠️ 放错车厢 -1角，再想想哦！');
            redraw(true);
          }
        };
        crates.append(carBtn);
      }
      stageWrap.append(crates);
      panel.append(stageWrap);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (roundDone && !setDone) btn(actions, `🪄 魔法变身：${set.rules[ruleIdx + 1].label}！`, () => switchDimension(ruleIdx + 1, false), true);
      else if (setDone) btn(actions, '🎲 换一组新玩具', openSortGame, true);
      else btn(actions, '🔊 听分类规则', () => AUDIO.playVoice(rule.voice, { force: true }));
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(false);
  }

  // 🕰️ 魔法钟楼：认时钟小火车（双奖励：+3元 + 免费强力炮弹）
  function openClockGame() {
    stopLoop();
    const round = generateClockRound(clockRoundIdx++);
    let solved = false, rw = null;
    AUDIO.playVoice('v-clock-open', { force: true });

    const drawClockFace = (cv) => {
      const g = cv.getContext('2d'); const s = 240;
      cv.width = s * 2; cv.height = s * 2; g.setTransform(2, 0, 0, 2, 0, 0);
      const cx = s / 2, cy = s / 2;
      g.beginPath(); g.arc(cx, cy, 112, 0, Math.PI * 2); g.fillStyle = '#965726'; g.fill();
      g.lineWidth = 6; g.strokeStyle = '#4f2a10'; g.stroke();
      g.beginPath(); g.arc(cx, cy, 98, 0, Math.PI * 2); g.fillStyle = '#fffdf6'; g.fill();
      g.lineWidth = 4; g.strokeStyle = '#d6a449'; g.stroke();
      g.font = '900 18px system-ui, "PingFang SC", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        g.fillStyle = i % 3 === 0 ? '#b45309' : '#3f220f';
        g.fillText(String(i), cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
        g.beginPath(); g.arc(cx + Math.cos(a) * 91, cy + Math.sin(a) * 91, i % 3 === 0 ? 3 : 1.8, 0, Math.PI * 2);
        g.fillStyle = '#8c5223'; g.fill();
      }
      const minA = (round.m / 60) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#2563eb'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(minA) * 68, cy + Math.sin(minA) * 68); g.stroke();
      const hrA = (((round.h % 12) + round.m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#dc2626'; g.lineWidth = 8.5;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hrA) * 46, cy + Math.sin(hrA) * 46); g.stroke();
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fillStyle = '#ffce44'; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = '#4f2a10'; g.stroke();
    };

    const redraw = (wrongChoice = null) => {
      show('🕰️ 魔法钟楼 · 认时钟小火车');
      panel.append(makePetHostBar(solved ? '太准啦！谢谢你送我准时坐上小火车！' : '我背好小书包啦！红短时针、蓝长分针，现在几点发车呀？', solved));
      const cv = document.createElement('canvas'); cv.className = 'clock-canvas';
      drawClockFace(cv); panel.append(cv);
      if (rw) panel.append(makeRewardBanner(rw, `🕰️ 准点 ${round.answer}`));

      const row = document.createElement('div'); row.className = 'choice-row';
      for (const opt of round.options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongChoice === opt.digital ? ' shake' : '');
        b.disabled = solved;
        b.innerHTML = `<b>${opt.digital}</b><small>${opt.cn}</small>`;
        b.onclick = () => {
          if (checkClockChoice(round, opt.digital)) {
            solved = true;
            rw = grantParkReward('clock');
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-clock-win', { force: true });
            redraw(null);
          } else {
            const ded = deductWrongPenalty();
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-clock-wrong', { cooldownMs: 2500 });
            if (ded) notify('⚠️ 选错时间 -1角，仔细看红短针和蓝长针！');
            redraw(opt.digital);
          }
        };
        row.append(b);
      }
      panel.append(row);
      const actions = document.createElement('div'); actions.className = 'dialog-actions';
      if (solved) btn(actions, '🕰️ 再认一个时间', openClockGame, true);
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(null);
  }

  // 🔭 星空天文台：图形与数字找规律密码（双奖励：+3元 + 免费 +10 炮弹）
  function openPatternGame() {
    stopLoop();
    const round = generatePatternRound(patternRoundIdx++);
    let solved = false, rw = null;
    AUDIO.playVoice('v-pattern-open', { force: true });

    const redraw = (wrongVal = null) => {
      show('🔭 星空天文台 · 找规律密码');
      panel.append(makePetHostBar(solved ? `耶！规律是「${round.hint}」，星空宝箱打开啦！` : '我举着望远镜看星星！帮我找出问号后面应该填哪一个吧！', solved));
      const track = document.createElement('div'); track.className = 'pattern-track';
      for (const tok of round.seq) {
        const tEl = document.createElement('div'); tEl.className = 'pattern-tile'; tEl.textContent = tok; track.append(tEl);
      }
      const qEl = document.createElement('div');
      qEl.className = 'pattern-tile' + (solved ? '' : ' missing');
      qEl.textContent = solved ? round.answer : '？';
      track.append(qEl); panel.append(track);
      if (rw) panel.append(makeRewardBanner(rw, '🌟 星空密码解锁'));

      const row = document.createElement('div'); row.className = 'choice-row';
      for (const ch of round.choices) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongVal === ch ? ' shake' : '');
        b.disabled = solved; b.textContent = ch;
        b.onclick = () => {
          if (checkPatternChoice(round, ch)) {
            solved = true;
            rw = grantParkReward('pattern');
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-pattern-win', { force: true });
            redraw(null);
          } else {
            const ded = deductWrongPenalty();
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2500 });
            if (ded) notify('⚠️ 选错规律 -1角，再观察排列顺序！');
            redraw(ch);
          }
        };
        row.append(b);
      }
      panel.append(row);
      const actions = document.createElement('div'); actions.className = 'dialog-actions';
      if (solved) btn(actions, '🔭 下一道星空规律', openPatternGame, true);
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(null);
  }

  // 🎼 彩虹音乐厅：6 键彩虹木琴听觉记忆秀（双奖励：+5元 + 免费 +10/+20 炮弹）
  function openMusicGame() {
    stopLoop();
    const round = generateMusicRound(musicRoundIdx++);
    let stepIdx = 0, playingDemo = false, solved = false, litKey = -1, rw = null;
    let demoTimers = [];
    const clearDemoTimers = () => { for (const id of demoTimers) clearTimeout(id); demoTimers = []; };

    const playDemo = () => {
      clearDemoTimers(); playingDemo = true; stepIdx = 0; redraw();
      round.notes.forEach((noteId, i) => {
        demoTimers.push(setTimeout(() => { litKey = noteId; AUDIO.playNote(MUSIC_NOTES[noteId].freq, 0.45); redraw(); }, 420 + i * 520));
        demoTimers.push(setTimeout(() => { litKey = -1; if (i === round.notes.length - 1) playingDemo = false; redraw(); }, 420 + i * 520 + 360));
      });
    };

    const redraw = () => {
      show(`🎼 彩虹音乐厅 · ${round.title}`);
      panel.append(makePetHostBar(
        playingDemo ? '嘘～先听我给你示范弹一遍旋律哦！' : solved ? '哇，弹得真好听！演唱会大成功！' : '轮到你弹彩虹木琴啦，我跟着你的节奏蹦跳！',
        solved || litKey >= 0,
      ));
      if (rw) panel.append(makeRewardBanner(rw, '🎼 小小音乐家大奖'));
      const prog = document.createElement('div'); prog.className = 'xylo-progress';
      round.notes.forEach((nid, i) => {
        const dot = document.createElement('span');
        dot.className = 'xylo-dot' + (i < stepIdx ? ' hit' : '');
        dot.textContent = i < stepIdx ? MUSIC_NOTES[nid].num : '♪';
        prog.append(dot);
      });
      panel.append(prog);

      const rack = document.createElement('div'); rack.className = 'xylo-rack';
      for (const nk of MUSIC_NOTES) {
        const kb = document.createElement('button');
        kb.type = 'button';
        kb.className = 'xylo-key' + (litKey === nk.id ? ' lit' : '');
        kb.style.background = `linear-gradient(180deg, ${nk.col}dd 0%, ${nk.col} 100%)`;
        kb.disabled = playingDemo || solved;
        kb.innerHTML = `<b>${nk.num}</b><span>${nk.solfege}</span>`;
        kb.onclick = () => {
          AUDIO.playNote(nk.freq, 0.42);
          if (nk.id === round.notes[stepIdx]) {
            stepIdx++;
            if (stepIdx >= round.notes.length) {
              solved = true;
              rw = grantParkReward('music');
              AUDIO.playSfx('sfx-win', 0.9);
              AUDIO.playVoice('v-music-win', { force: true });
            }
            redraw();
          } else {
            AUDIO.playSfx('sfx-bounce', 0.55); stepIdx = 0; redraw();
          }
        };
        rack.append(kb);
      }
      panel.append(rack);
      const actions = document.createElement('div'); actions.className = 'dialog-actions';
      if (solved) btn(actions, '🎼 下一首旋律', () => { clearDemoTimers(); openMusicGame(); }, true);
      else btn(actions, '🔊 再听一遍示范', playDemo, true);
      btn(actions, '⬅️ 回乐园', () => { clearDemoTimers(); open(backFn, -1); });
      panel.append(actions);
    };

    AUDIO.playVoice('v-music-open', { force: true });
    redraw();
    demoTimers.push(setTimeout(playDemo, 2600));
  }

  // 🏦 金币银行：小猪存钱罐 · 存钱生 20% 成长利息（财商与延迟满足启蒙）
  function openBankModal() {
    stopLoop();
    if (!save.bank || typeof save.bank !== 'object') save.bank = { principal: 0, interest: 0 };
    AUDIO.playVoice('v-bank-open', { force: true });

    const redraw = () => {
      const { principal, interest } = save.bank;
      const total = principal + interest;
      show('🏦 金币银行 · 小猪存钱罐', '把零花钱存进金库，每打完 1 关自动涨 20% 成长利息！');

      const vault = document.createElement('div');
      vault.className = 'bank-vault';
      vault.innerHTML = `
        <div class="bank-stat-box"><small>🐷 已存本金</small><b>${money(principal)}</b></div>
        <div class="bank-stat-box interest"><small>✨ 已赚利息</small><b>+${money(interest)}</b></div>
        <div class="bank-stat-box total"><small>💰 金库总额</small><b>${money(total)}</b></div>
      `;
      panel.append(vault);

      if (total > 0) {
        const billsStrip = document.createElement('div');
        billsStrip.className = 'wallet-strip';
        const bHtml = splitToBills(total).slice(0, 8).map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`).join('');
        const nextGain = calcBankInterest(principal);
        billsStrip.innerHTML = `<span>金库真钱：</span>${bHtml}<small class="wallet-more">（下关再涨 +${money(nextGain)}）</small>`;
        panel.append(billsStrip);
      }

      const walletLine = document.createElement('p');
      walletLine.style.fontSize = '14px';
      walletLine.innerHTML = `👜 当前随身钱包：<b>${money(save.cash)}</b>`;
      panel.append(walletLine);

      const depRow = document.createElement('div');
      depRow.className = 'bank-deposit-row';
      for (const amt of [500, 1000, 2000]) {
        const b = btn(depRow, `➕ 存入 ${money(amt)}`, () => {
          if (save.cash < amt) return;
          save.cash -= amt;
          save.bank.principal += amt;
          store();
          hud();
          AUDIO.playSfx('sfx-coin', 0.85);
          AUDIO.playVoice('v-bank-deposit', { force: true });
          redraw();
        });
        b.disabled = save.cash < amt;
      }
      panel.append(depRow);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      const wdBtn = btn(actions, `💸 连本带利取出 ${money(total)}`, () => {
        if (total <= 0) return;
        save.cash += total;
        save.bank = { principal: 0, interest: 0 };
        store();
        hud();
        AUDIO.playSfx('sfx-win', 0.9);
        AUDIO.playVoice('v-bank-withdraw', { force: true });
        redraw();
      }, total > 0);
      wdBtn.disabled = total <= 0;
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1), total === 0);
      panel.append(actions);
    };
    redraw();
  }

  // 🌱 魔法温室：科学照料植物 + 0~20 厘米手绘木尺量身高，盛开收获双奖励（+5元 + 2发大炮弹）
  function openGreenhouseModal() {
    stopLoop();
    if (!save.greenhouse || typeof save.greenhouse !== 'object') {
      save.greenhouse = { plantId: null, stage: 0, harvested: 0 };
    }
    let lastReward = null;
    let rulerQ = null;
    AUDIO.playVoice('v-greenhouse-open', { force: true });

    const drawRulerScene = (cv, plant, targetCm) => {
      const g = cv.getContext('2d');
      const w = 320, h = 230;
      cv.width = w * 2; cv.height = h * 2;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.fillStyle = '#ecfdf5'; g.fillRect(0, 0, w, h);
      const baseY = 196;
      const pxPerCm = 8.4; // 0..20cm => 168px!
      const topY = baseY - targetCm * pxPerCm;

      // 左侧手绘 0~20cm 木尺
      rRect(g, 30, baseY - 20 * pxPerCm - 8, 56, 20 * pxPerCm + 16, 8, '#f5d487', '#4f2a10', 2.5);
      g.font = '900 10.5px system-ui, sans-serif';
      g.textAlign = 'right'; g.textBaseline = 'middle';
      for (let cm = 0; cm <= 20; cm++) {
        const y = baseY - cm * pxPerCm;
        const major = cm % 5 === 0;
        const len = major ? 18 : 10;
        g.strokeStyle = '#4f2a10'; g.lineWidth = major ? 2 : 1.2;
        g.beginPath(); g.moveTo(86 - len, y); g.lineTo(86, y); g.stroke();
        if (major) {
          g.fillStyle = '#4f2a10';
          g.fillText(String(cm), 62, y);
        }
      }
      txt(g, 'cm', 58, 10, 11, '#7c4a21', '');

      // 水平红色虚线精准对齐植物顶端与木尺刻度！
      g.save();
      g.strokeStyle = '#ef4444'; g.lineWidth = 2.2; g.setLineDash([6, 5]);
      g.beginPath(); g.moveTo(88, topY); g.lineTo(222, topY); g.stroke();
      g.restore();

      // 右侧陶土花盆 + 拔节生长的植物茎叶与花苞
      g.strokeStyle = '#16a34a'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(195, baseY); g.lineTo(195, topY + 14); g.stroke();
      // 叶子
      g.fillStyle = '#22c55e';
      g.beginPath(); g.ellipse(177, (baseY + topY) / 2 + 6, 16, 8, -0.45, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(213, (baseY + topY) / 2 - 4, 16, 8, 0.45, 0, Math.PI * 2); g.fill();
      txt(g, plant.icon, 195, topY + 10, 32, '#fff', '');
      // 陶土花盆压在 0cm 基线上
      rRect(g, 160, baseY - 2, 70, 26, 6, '#c87d3b', '#4f2a10', 2.5);
      rRect(g, 154, baseY - 8, 82, 10, 4, '#dfa167', '#4f2a10', 2);
    };

    const redraw = (wrongTip = '') => {
      const gh = save.greenhouse;
      const plant = GREENHOUSE_PLANTS.find((x) => x.id === gh.plantId);
      show(`🌱 魔法温室 · 已收获 ${gh.harvested || 0} 棵`);
      panel.append(makePetHostBar(lastReward ? '鲜花盛开结果啦！我们是最佳小园丁！' : '我拿着小水壶等你呢，一起种花并用木尺量身高吧！', Boolean(lastReward)));
      if (lastReward) panel.append(makeRewardBanner(lastReward, '🌻 鲜花盛开大丰收'));

      if (!plant) {
        const ownedSeeds = Array.isArray(save.seeds) ? save.seeds : [];
        const pTip = document.createElement('p');
        pTip.textContent = '挑一棵植物种进花盆！战场打碎木箱还能捡回神秘新种子（南瓜/蘑菇/西瓜/睡莲）！';
        panel.append(pTip);
        const grid = document.createElement('div');
        grid.className = 'plant-grid';
        for (const pl of GREENHOUSE_PLANTS) {
          const unlocked = pl.starter || ownedSeeds.includes(pl.id);
          const pb = document.createElement('button');
          pb.type = 'button';
          pb.className = 'plant-pick-btn' + (unlocked ? '' : ' locked');
          pb.disabled = !unlocked;
          pb.innerHTML = `<span>${pl.icon}</span><b>${unlocked ? `种一棵 ${pl.name}` : `🔒 ${pl.name}（打木箱捡种子）`}</b>`;
          pb.onclick = () => {
            lastReward = null;
            save.greenhouse.plantId = pl.id;
            save.greenhouse.stage = 0;
            store();
            AUDIO.playSfx('sfx-select', 0.7);
            redraw('');
          };
          grid.append(pb);
        }
        panel.append(grid);
      } else if (gh.stage === 0) {
        // 第 1 步：植物自然科普照料
        const infoBox = document.createElement('div');
        infoBox.className = 'sort-spotlight';
        infoBox.innerHTML = `<span class="sort-big-ico">${plant.sprout}</span><b class="sort-big-name">${plant.name}小嫩芽 · ${plant.careQ}</b>`;
        panel.append(infoBox);
        if (wrongTip) {
          const w = document.createElement('p');
          w.style.color = '#dc2626'; w.textContent = wrongTip;
          panel.append(w);
        }
        const opts = [
          { label: plant.good, ok: true },
          { label: plant.bad, ok: false },
        ].sort(() => Math.random() - 0.5);
        const row = document.createElement('div');
        row.className = 'dialog-actions';
        for (const o of opts) {
          btn(row, o.label, () => {
            if (o.ok) {
              save.greenhouse.stage = 1;
              store();
              rulerQ = generateRulerQuestion(plant.heights[1]);
              AUDIO.playSfx('sfx-coin', 0.85);
              AUDIO.playVoice('v-greenhouse-ruler', { force: true });
              redraw('');
            } else {
              const ded = deductWrongPenalty();
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2200 });
              redraw(ded ? '不对哦（扣 1 角）！这样照顾小苗会难过的，换另一种试试！' : '哎呀这样照顾小苗会难过的，换另一种试试！');
            }
          }, true);
        }
        panel.append(row);
      } else {
        // 第 2 步：0~20cm 手绘木尺量身高，量对立刻开花收获双奖励！
        if (!rulerQ) rulerQ = generateRulerQuestion(plant.heights[1]);
        const tip = document.createElement('p');
        tip.textContent = `📏 ${plant.name}长高啦！看看红色虚线对准左边木尺的几厘米（cm）？`;
        panel.append(tip);
        const cv = document.createElement('canvas');
        cv.className = 'ruler-canvas';
        drawRulerScene(cv, plant, rulerQ.cm);
        panel.append(cv);
        if (wrongTip) {
          const w = document.createElement('p');
          w.style.color = '#dc2626'; w.textContent = wrongTip;
          panel.append(w);
        }
        const row = document.createElement('div');
        row.className = 'choice-row';
        for (const cmOpt of rulerQ.choices) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'big-choice-btn';
          b.innerHTML = `<b>${cmOpt} cm</b><small>${cmOpt} 厘米</small>`;
          b.onclick = () => {
            if (cmOpt === rulerQ.cm) {
              save.greenhouse.harvested = (save.greenhouse.harvested || 0) + 1;
              if (!save.plantCounts || typeof save.plantCounts !== 'object') save.plantCounts = {};
              save.plantCounts[plant.id] = (save.plantCounts[plant.id] || 0) + 1;
              save.greenhouse.plantId = null;
              save.greenhouse.stage = 0;
              rulerQ = null;
              lastReward = grantParkReward('greenhouse');
              AUDIO.playSfx('sfx-win', 0.92);
              AUDIO.playVoice('v-greenhouse-win', { force: true });
              redraw('');
            } else {
              const ded = deductWrongPenalty();
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2200 });
              redraw(ded ? '量错啦（扣 1 角）！顺着红色虚线再仔细数一数木尺刻度哦！' : '顺着红色虚线再仔细数一数木尺上的刻度哦！');
            }
          };
          row.append(b);
        }
        panel.append(row);
      }

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw('');
  }

  // 🕹️ 彩虹抓娃娃机（投币 2 元 · 汉字反义词 + 启蒙英文词，抓中珍稀新动物直接住进乐园！）
  function openClawMachine() {
    stopLoop();
    const round = generateClawRound(clawRoundIdx++);
    let posIdx = 2; // 0..4 机械爪停在 5 只娃娃的哪一只上方
    let dropping = false;
    let result = null; // { ok, doll }
    AUDIO.playVoice('v-claw-open', { force: true });

    const redraw = () => {
      show(`🕹️ 彩虹抓娃娃机 · ${round.kind}（投币 ${money(round.cost)}）`);
      panel.append(makePetHostBar(result
        ? (result.ok ? `哇！抓到珍稀新朋友 ${result.doll.icon}${result.doll.name} 住进乐园啦！` : `差一点点！正确答案是「${round.answer}」，下次一定抓中！`)
        : `题目：${round.prompt}（钱包 ${money(save.cash)}）`, Boolean(result?.ok)));

      const cab = document.createElement('div');
      cab.className = 'claw-cabinet';
      const leftPct = 10 + posIdx * 20;
      cab.innerHTML = `
        <div class="claw-rail">
          <div class="claw-head ${dropping ? 'dropping' : ''}" style="left:${leftPct}%">
            <div class="claw-rope"></div>
            <div class="claw-prong">🪝</div>
          </div>
        </div>
        <div class="claw-dolls">
          ${round.dolls.map((d, i) => `
            <div class="claw-doll-slot ${i === posIdx ? 'aimed' : ''}" data-slot="${i}">
              <span class="claw-doll-ico">${d.icon}</span>
              <span class="claw-doll-tag">${d.tag}</span>
            </div>
          `).join('')}
        </div>
      `;
      cab.querySelectorAll('[data-slot]').forEach((el) => {
        el.onclick = () => {
          if (dropping || result) return;
          posIdx = Number(el.dataset.slot);
          AUDIO.playSfx('sfx-select', 0.55);
          redraw();
        };
      });
      panel.append(cab);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (!result) {
        const leftBtn = btn(actions, '◀ 左移', () => {
          if (dropping) return;
          posIdx = Math.max(0, posIdx - 1);
          AUDIO.playSfx('sfx-select', 0.5);
          redraw();
        });
        leftBtn.disabled = dropping || posIdx === 0;

        const grabBtn = btn(actions, `⬇️ 投${money(round.cost)}抓！`, () => {
          if (dropping) return;
          if (save.cash < round.cost) {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-base-need-money', { force: true });
            notify(`💰 还差 ${money(round.cost - save.cash)}，先去打坦克赚钱吧！`);
            return;
          }
          save.cash -= round.cost;
          store();
          hud();
          dropping = true;
          AUDIO.playSfx('sfx-select', 0.8);
          redraw();
          setTimeout(() => {
            const picked = round.dolls[posIdx];
            dropping = false;
            if (picked.correct) {
              recordRescuedCodex(picked.icon);
              save.parkAnimals = addAnimalToPark(save.parkAnimals, { icon: picked.icon, name: picked.name, lv: 1, exp: 0 }).list;
              save.ammo[5] = (save.ammo[5] || 0) + 1;
              store();
              if (typeof renderRack === 'function') renderRack();
              hud();
              result = { ok: true, doll: picked };
              AUDIO.playSfx('sfx-win', 0.92);
              AUDIO.playVoice('v-claw-win', { force: true });
            } else {
              result = { ok: false, doll: picked };
              AUDIO.playSfx('sfx-bounce', 0.75);
              AUDIO.playVoice('v-claw-miss', { force: true });
            }
            redraw();
          }, 360);
        }, true);
        grabBtn.disabled = dropping || save.cash < round.cost;

        const rightBtn = btn(actions, '右移 ▶', () => {
          if (dropping) return;
          posIdx = Math.min(round.dolls.length - 1, posIdx + 1);
          AUDIO.playSfx('sfx-select', 0.5);
          redraw();
        });
        rightBtn.disabled = dropping || posIdx === round.dolls.length - 1;
      } else {
        btn(actions, '🕹️ 再抓一次', openClawMachine, true);
      }
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw();
  }

  // 🎀 小动物装扮帽店（3~8 元真实人民币结账找零，买后永久戴在宠物头上！）
  function openHatShop() {
    stopLoop();
    normalizeAllParkAnimals();
    if (!Array.isArray(save.ownedHats)) save.ownedHats = [];
    let petIdx = 0;

    const redraw = () => {
      show('🎀 小动物装扮帽店', '挑一只小动物，用真实人民币给它买顶永久帅气帽子吧！');
      panel.append(makeWalletStrip());
      const pets = save.parkAnimals;
      if (!pets.length) {
        const empty = document.createElement('p');
        empty.textContent = '乐园里还没有小动物哦，先去打完一波救出小动物放进乐园吧！';
        panel.append(empty);
      } else {
        petIdx = clamp(petIdx, 0, pets.length - 1);
        const curPet = pets[petIdx];
        const petRow = document.createElement('div');
        petRow.className = 'hat-pet-row';
        pets.slice(0, 8).forEach((pt, idx) => {
          const pb = document.createElement('button');
          pb.type = 'button';
          pb.className = 'hat-pet-pill' + (idx === petIdx ? ' active' : '');
          pb.textContent = `${pt.icon}${pt.hat || ''} ${pt.name}`;
          pb.onclick = () => { petIdx = idx; AUDIO.playSfx('sfx-select', 0.55); redraw(); };
          petRow.append(pb);
        });
        panel.append(petRow);

        const grid = document.createElement('div');
        grid.className = 'decor-grid';
        for (const h of PET_HATS) {
          const owned = save.ownedHats.includes(h.id);
          const wearing = curPet.hat === h.icon;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'decor-card' + (owned ? ' owned' : '');
          card.innerHTML = `
            <span class="decor-ico">${h.icon}</span>
            <b>${h.name}</b>
            <span class="decor-price">${wearing ? '✅ 正戴着' : owned ? '点击戴上' : money(h.price)}</span>
          `;
          card.onclick = () => {
            if (owned) {
              curPet.hat = wearing ? '' : h.icon;
              store();
              AUDIO.playSfx('sfx-select', 0.7);
              AUDIO.playVoice('v-hat-buy', { cooldownMs: 3000 });
              redraw();
              return;
            }
            if (save.cash < h.price) {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-base-need-money', { force: true });
              return;
            }
            checkout(
              `${curPet.name}的${h.name}`, `<span class="checkout-emoji">${h.icon}</span>`, h.price,
              () => {
                if (!save.ownedHats.includes(h.id)) save.ownedHats.push(h.id);
                if (save.parkAnimals[petIdx]) save.parkAnimals[petIdx].hat = h.icon;
                store();
                AUDIO.playVoice('v-hat-buy', { force: true });
              },
              openHatShop,
            );
          };
          grid.append(card);
        }
        panel.append(grid);
      }
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
      panel.append(actions);
    };
    redraw();
  }

  // 🌸 大岛场景装饰铺（3~10 元真实人民币结账，买完永久在大岛上绽放动画风景！）
  function openDecorShop() {
    stopLoop();
    if (!Array.isArray(save.decors)) save.decors = [];
    const redraw = () => {
      show(`🌸 乐园场景装饰铺（已布置 ${save.decors.length}/${PARK_DECORS.length} 处）`, '用真人民币买下梦幻风景，永久装扮你的 2200×1260 超大乐园！');
      panel.append(makeWalletStrip());
      const grid = document.createElement('div');
      grid.className = 'decor-grid';
      for (const d of PARK_DECORS) {
        const owned = save.decors.includes(d.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'decor-card' + (owned ? ' owned' : '');
        card.innerHTML = `
          <span class="decor-ico">${d.icon}</span>
          <b>${d.name}</b>
          <small style="font-size:11.5px;color:#7c4a21;">${d.desc}</small>
          <span class="decor-price">${owned ? '✅ 已装扮 · 去看看' : money(d.price)}</span>
        `;
        card.onclick = () => {
          if (owned) {
            open(backFn, -1);
            panTo(d.x, d.y);
            spawnConfetti(d.x, d.y, 24);
            return;
          }
          if (save.cash < d.price) {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-base-need-money', { force: true });
            return;
          }
          checkout(
            d.name, `<span class="checkout-emoji">${d.icon}</span>`, d.price,
            () => {
              if (!save.decors.includes(d.id)) save.decors.push(d.id);
              store();
              AUDIO.playVoice('v-decor-buy', { force: true });
            },
            () => {
              open(backFn, -1);
              panTo(d.x, d.y);
              spawnConfetti(d.x, d.y, 34);
              spawnGlyph(d.x, d.y - 20, `✨ ${d.name}落成!`);
            },
          );
        };
        grid.append(card);
      }
      panel.append(grid);
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
      panel.append(actions);
    };
    redraw();
  }

  // 📖 乐园大百科图鉴（3 大分页：🐾 16种动物清晰3阶成长路线 | 🌱 8种植物图鉴 | 💎 8种科普宝石馆）
  function openCodex(initialTab = 'animals') {
    stopLoop();
    normalizeAllParkAnimals();
    let tab = initialTab;

    const redraw = () => {
      const animalList = buildAnimalCodex(save.parkAnimals, save.codexCounts);
      const aUnlocked = animalList.filter((x) => x.totalRescued > 0).length;
      const ownedSeeds = Array.isArray(save.seeds) ? save.seeds : [];
      const plantCounts = (save.plantCounts && typeof save.plantCounts === 'object') ? save.plantCounts : {};
      const pUnlocked = GREENHOUSE_PLANTS.filter((pl) => pl.starter || ownedSeeds.includes(pl.id) || (plantCounts[pl.id] || 0) > 0).length;
      const gemCounts = (save.gems && typeof save.gems === 'object') ? save.gems : {};
      const gUnlocked = GEM_CATALOG.filter((g) => (gemCounts[g.id] || 0) > 0).length;

      show('📖 乐园大百科图鉴');

      const tabBar = document.createElement('div');
      tabBar.className = 'sort-dim-bar';
      for (const [id, labelTxt] of [
        ['animals', `🐾 动物 ${aUnlocked}/${animalList.length}`],
        ['plants',  `🌱 植物 ${pUnlocked}/${GREENHOUSE_PLANTS.length}`],
        ['gems',    `💎 宝石馆 ${gUnlocked}/${GEM_CATALOG.length}`],
      ]) {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'sort-dim-pill' + (tab === id ? ' active' : '');
        tb.textContent = labelTxt;
        tb.onclick = () => { tab = id; AUDIO.playSfx('sfx-select', 0.55); redraw(); };
        tabBar.append(tb);
      }
      panel.append(tabBar);

      if (tab === 'animals') {
        const tip = document.createElement('p');
        tip.className = 'codex-tip';
        tip.textContent = '成长路线：🐾 宝宝(喂食/游玩满3次或3合1) → ⭐ 星星队长(满5次或3合1) → 👑 皇冠大明星(自动升星吐真钱)！';
        panel.append(tip);

        const grid = document.createElement('div'); grid.className = 'codex-grid';
        for (const item of animalList) {
          const card = document.createElement('div');
          card.className = 'codex-card' + (item.totalRescued === 0 ? ' locked' : item.maxLv >= 3 ? ' crown' : '');
          const s1 = item.maxLv >= 1 ? 'done' : '';
          const s2 = item.maxLv >= 2 ? 'done' : '';
          const s3 = item.maxLv >= 3 ? 'done' : '';
          const expTxt = item.maxLv >= 3
            ? `👑 ★${item.maxStars} · 吐${money(item.coinVal)}`
            : item.maxLv > 0
              ? `成长 ${item.exp}/${item.expNeed}`
              : (item.isRare ? '🕹️ 抓娃娃解锁' : '⛺ 营救解锁');
          card.innerHTML = `
            <div class="codex-ico">${item.icon}</div>
            <b class="codex-name">${item.name}</b>
            <div class="evo-route" aria-label="成长路线">
              <span class="${s1}">🐾</span><i>→</i><span class="${s2}">⭐</span><i>→</i><span class="${s3}">👑</span>
            </div>
            <small class="codex-coin">${expTxt}</small>
            <small class="codex-count">累计 ${item.totalRescued} 只</small>
          `;
          grid.append(card);
        }
        panel.append(grid);
      } else if (tab === 'plants') {
        const tip = document.createElement('p');
        tip.className = 'codex-tip';
        tip.textContent = '打碎战场木箱可捡回神秘植物种子，去 🌱 魔法温室照料并用木尺量身高即可收获！';
        panel.append(tip);

        const grid = document.createElement('div'); grid.className = 'codex-grid';
        for (const pl of GREENHOUSE_PLANTS) {
          const unlocked = pl.starter || ownedSeeds.includes(pl.id) || (plantCounts[pl.id] || 0) > 0;
          const cnt = plantCounts[pl.id] || 0;
          const card = document.createElement('div');
          card.className = 'codex-card' + (!unlocked ? ' locked' : cnt > 0 ? ' crown' : '');
          card.innerHTML = `
            <div class="codex-ico">${pl.icon}</div>
            <b class="codex-name">${pl.name}</b>
            <span class="codex-badge">${cnt > 0 ? `已收获 ${cnt} 棵` : unlocked ? '🌱 已获种子' : '🔒 打木箱捡种子'}</span>
            <small class="codex-fact">${unlocked ? pl.fact : '解锁后查看植物科普'}</small>
          `;
          grid.append(card);
        }
        panel.append(grid);
      } else {
        const tip = document.createElement('p');
        tip.className = 'codex-tip';
        tip.textContent = '战场击破敌方坦克与 Boss 会掉落闪亮宝石！收集齐 8 种自然科普宝石，了解它们的硬度与秘密！';
        panel.append(tip);

        const grid = document.createElement('div'); grid.className = 'codex-grid';
        for (const gm of GEM_CATALOG) {
          const cnt = gemCounts[gm.id] || 0;
          const card = document.createElement('div');
          card.className = 'codex-card' + (cnt === 0 ? ' locked' : ' crown');
          card.innerHTML = `
            <div class="codex-ico">${gm.icon}</div>
            <b class="codex-name">${gm.name}</b>
            <span class="codex-badge">${cnt > 0 ? `藏品 ×${cnt} · 硬度${gm.hardness}` : '❓ 战斗掉落'}</span>
            <small class="codex-fact">${cnt > 0 ? gm.fact : '击破敌车收集后解锁科普'}</small>
          `;
          grid.append(card);
        }
        panel.append(grid);
      }

      const actions = document.createElement('div'); actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
      panel.append(actions);
    };
    AUDIO.playSfx('sfx-select', 0.65);
    redraw();
  }

  function updateBaseHeader() {
    const stat = $('base-stat');
    if (stat) {
      const totalPark = save.parkAnimals.length;
      const resting = Math.max(0, totalPark - PARK_MAX_VISIBLE);
      const restText = resting > 0 ? `(小屋${resting})` : '';
      stat.textContent = `🐾 ${totalPark}只${restText} · 🚌 车上${save.rescued.length} · 💰 ${money(save.cash)}`;
    }
  }

  function handleParkTap(vx, vy) {
    // 0. 点右上角小地图 -> 瞬间把镜头平滑滑向所点岛屿位置！
    const mw = 154, mh = 88, mx = VW - mw - 14, my = 12;
    if (vx >= mx && vx <= mx + mw && vy >= my && vy <= my + mh) {
      camX = ((vx - mx) / mw) * PW - VW / 2;
      camY = ((vy - my) / mh) * PH - VH / 2;
      velX = velY = 0;
      clampCam();
      AUDIO.playSfx('sfx-select', 0.4);
      return;
    }

    // 0.5 点顶部泡泡挑战横幅 -> 重听题目；点牵手横幅 -> 松手！
    if (bubbleRound && Math.abs(vx - VW / 2) < 225 && vy < 64) {
      AUDIO.playVoice(bubbleRound.challenge.voice, { force: true });
      return;
    }
    if (ledSprite && Math.abs(vx - VW / 2) < 280 && vy < 64) {
      ledSprite = null;
      AUDIO.playSfx('sfx-select', 0.45);
      return;
    }

    const x = vx + camX;
    const y = vy + camY;

    // 1. 点到皇冠大明星吐出的真钱
    const coinIdx = parkCoins.findIndex((pc) => Math.hypot(x - pc.x, y - pc.y) < 34);
    if (coinIdx >= 0) {
      const pc = parkCoins.splice(coinIdx, 1)[0];
      save.cash += pc.value; store();
      AUDIO.playSfx('sfx-coin', 0.85);
      spawnConfetti(pc.x, pc.y, 12);
      spawnGlyph(pc.x, pc.y, `+${money(pc.value)}`);
      updateBaseHeader(); hud();
      return;
    }

    // 2. 点到彩色泡泡 -> 校验形状/数字规律，全戳对送「真钱 + 免费大炮弹」双奖励！
    const bub = bubbles.find((b) => Math.hypot(x - b.x, y - b.y) < b.r + 14);
    if (bub) {
      if (!bubbleRound || matchesBubbleChallenge(bubbleRound.challenge, bub.token)) {
        bub.popped = true;
        save.cash += 10; store();
        AUDIO.playSfx('sfx-coin', 0.75);
        spawnConfetti(bub.x, bub.y, 12);
        spawnGlyph(bub.x, bub.y, '+1角');
        if (bubbleRound) {
          bubbleRound.remaining = Math.max(0, bubbleRound.remaining - 1);
          if (bubbleRound.remaining === 0) {
            bubbleRound = null; bubbles = [];
            const rw = grantParkReward('bubble');
            spawnConfetti(camX + VW / 2, camY + VH / 2 - 40, 42);
            spawnGlyph(camX + VW / 2, camY + VH / 2 - 50, `🎉 +${money(rw.cash)} · 送+${rw.shellPower}弹×${rw.shellQty}`);
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-bub-win', { force: true });
          }
        }
        updateBaseHeader(); hud();
      } else {
        bub.wob = 0.45;
        const ded = deductWrongPenalty();
        AUDIO.playSfx('sfx-bounce', 0.65);
        spawnGlyph(bub.x, bub.y - 10, ded ? '不对 -1角' : '不对哦');
      }
      return;
    }

    // 3. 点门口坦克 -> 放小动物下车！
    if (Math.hypot(x - TANK_X, y - TANK_Y) < 82 && (save.rescued || []).length > 0) {
      dropOffAnimals();
      return;
    }

    // 4. 点广场中央「✨ 彩虹进化祭坛」
    if (findEvolvableGroup(save.parkAnimals) && Math.hypot(x - PROPS.altar.x, y - PROPS.altar.y) < PROPS.altar.r) {
      triggerEvolve();
      return;
    }

    // 4.5 如果正牵着小动物：点天鹅湖 -> 下水游泳！点西南沙滩 -> 戴墨镜晒太阳！点已建摩天轮 -> 坐吊舱兜风！
    if (ledSprite) {
      const inLake = Math.pow((x - 1480) / 160, 2) + Math.pow((y - 560) / 100, 2) <= 1;
      if (inLake) {
        ledSprite.activity = { kind: 'walkTo', targetKind: 'swim', tx: 1455, ty: 560 };
        spawnRing(1480, 560, '#60efff');
        AUDIO.playSfx('sfx-select', 0.7);
        ledSprite = null;
        return;
      }
      const inBeach = Math.pow((x - 470) / 235, 2) + Math.pow((y - 1075) / 76, 2) <= 1;
      if (inBeach) {
        ledSprite.activity = { kind: 'walkTo', targetKind: 'beach', tx: clamp(x, 340, 600), ty: clamp(y, 1045, 1105) };
        spawnRing(x, y, '#ffdf49');
        AUDIO.playSfx('sfx-select', 0.7);
        ledSprite = null;
        return;
      }
      const wheelB = BASE_BUILDINGS.find((b) => b.id === 1);
      if (wheelB && save.homes.includes(1) && Math.abs(x - wheelB.x) < 76 && Math.abs(y - wheelB.y) < 64) {
        ledSprite.activity = { kind: 'walkTo', targetKind: 'wheel', tx: wheelB.x, ty: wheelB.y + 18 };
        spawnRing(wheelB.x, wheelB.y, '#ffce44');
        AUDIO.playSfx('sfx-select', 0.75);
        ledSprite = null;
        return;
      }
    }

    // 5. 点 4 处免费互动设施 + 3 大花钱小铺（抓娃娃机 / 动物帽店 / 场景装饰铺）
    const takeCompanion = () => { if (ledSprite) { activeCompanion = ledSprite; ledSprite = null; } };
    if (Math.hypot(x - PROPS.codex.x, y - PROPS.codex.y) < PROPS.codex.r) { openCodex(); return; }
    if (Math.hypot(x - PROPS.picnic.x, y - PROPS.picnic.y) < PROPS.picnic.r) { takeCompanion(); openFeedGame(); return; }
    if (Math.hypot(x - PROPS.fountain.x, y - PROPS.fountain.y) < PROPS.fountain.r) { takeCompanion(); blowBubbles(); return; }
    if (Math.hypot(x - PROPS.train.x, y - PROPS.train.y) < PROPS.train.r) { takeCompanion(); openSortGame(); return; }
    if (Math.hypot(x - PROPS.claw.x, y - PROPS.claw.y) < PROPS.claw.r) { takeCompanion(); openClawMachine(); return; }
    if (Math.hypot(x - PROPS.hat.x, y - PROPS.hat.y) < PROPS.hat.r) { openHatShop(); return; }
    if (Math.hypot(x - PROPS.decor.x, y - PROPS.decor.y) < PROPS.decor.r) { openDecorShop(); return; }

    // 6. 点 9 座建筑（未建进真钱收银台；已建直接触发对应玩法/商店/换肤，若有牵着的小动物自动同行当主角！）
    for (const b of BASE_BUILDINGS) {
      if (Math.abs(x - b.x) < 72 && Math.abs(y - b.y) < 58) {
        if (!save.homes.includes(b.id)) {
          if (save.cash < b.price) {
            AUDIO.playSfx('sfx-bounce', 0.65);
            AUDIO.playVoice('v-base-need-money', { force: true });
            spawnGlyph(b.x, b.y, `需${money(b.price)}`);
            return;
          }
          stopLoop();
          checkout(
            b.name, `<span class="checkout-emoji">${b.icon}</span>`, b.price,
            () => { if (!save.homes.includes(b.id)) save.homes.push(b.id); store(); },
            () => open(backFn, b.id),
          );
          return;
        }
        takeCompanion();
        if (b.game === 'shop') { stopLoop(); shop(null, () => open(backFn, -1)); return; }
        if (b.game === 'bank') { openBankModal(); return; }
        if (b.game === 'greenhouse') { openGreenhouseModal(); return; }
        if (b.game === 'skin') { openSkinModal(); return; }
        if (b.game === 'clock') { openClockGame(); return; }
        if (b.game === 'pattern') { openPatternGame(); return; }
        if (b.game === 'music') { openMusicGame(); return; }
        // 若点已建成的摩天轮但没牵小动物，随机邀请 1 只空闲小动物坐上去兜风！
        if (b.id === 1) {
          const idlePet = sprites.find((sp) => !sp.activity);
          if (idlePet) {
            idlePet.activity = { kind: 'walkTo', targetKind: 'wheel', tx: b.x, ty: b.y + 18 };
            spawnRing(b.x, b.y, '#ffce44');
            AUDIO.playSfx('sfx-select', 0.75);
            return;
          }
        }
        AUDIO.playSfx('sfx-select', 0.7);
        spawnConfetti(b.x, b.y - 10, 14);
        spawnGlyph(b.x, b.y - 20, b.perk);
        return;
      }
    }

    // 7. 点到小动物 -> 牵起它的手（亮金色光圈 + 真人语音提示带它游泳/坐摩天轮/逛建筑）！
    const hitAnimal = sprites.find((s) => s.activity?.kind !== 'wheel' && Math.hypot(x - s.x, y - s.y) < 42);
    if (hitAnimal) {
      if (ledSprite === hitAnimal) {
        ledSprite = null;
        hitAnimal.hop = 0.65;
        spawnGlyph(hitAnimal.x, hitAnimal.y - 18, '❤️');
        AUDIO.playSfx('sfx-select', 0.55);
      } else {
        ledSprite = hitAnimal;
        hitAnimal.activity = null;
        hitAnimal.hop = 0.65;
        AUDIO.playSfx('sfx-select', 0.7);
        AUDIO.playVoice('v-pet-lead', { cooldownMs: 5000 });
        spawnGlyph(hitAnimal.x, hitAnimal.y - 20, hitAnimal.wish ? `${hitAnimal.wish.icon} 带我去!` : '🐾 牵手!');
        spawnConfetti(hitAnimal.x, hitAnimal.y, 10);
      }
      return;
    }

    // 8. 点空白草地 -> 如果正牵着小动物，带它走过去；否则呼唤附近小动物欢快跑过来！
    spawnRing(x, y, '#fffce8');
    AUDIO.playSfx('sfx-select', 0.4);
    if (ledSprite) {
      ledSprite.tx = clamp(x, 240, PW - 240);
      ledSprite.ty = clamp(y, 200, PH - 200);
      ledSprite.wait = 0; ledSprite.hop = 0.5;
      return;
    }
    sprites.filter((s) => !s.activity).slice(0, 6).forEach((s, idx) => {
      const ang = (idx * Math.PI * 2) / 6;
      s.tx = clamp(x + Math.cos(ang) * 44, 240, PW - 240);
      s.ty = clamp(y + Math.sin(ang) * 34, 200, PH - 200);
      s.wait = 0; s.hop = 0.42;
    });
  }

  function bindParkPan(cv) {
    const toView = (e) => {
      const rect = cv.getBoundingClientRect();
      return { vx: ((e.clientX - rect.left) / rect.width) * VW, vy: ((e.clientY - rect.top) / rect.height) * VH };
    };
    cv.onpointerdown = (e) => {
      e.preventDefault();
      cv.setPointerCapture?.(e.pointerId);
      const { vx, vy } = toView(e);
      dragging = true;
      dragMoved = false;
      dragStartX = vx; dragStartY = vy;
      dragOriginCamX = camX; dragOriginCamY = camY;
      velX = velY = 0;
    };
    cv.onpointermove = (e) => {
      if (!dragging) return;
      const { vx, vy } = toView(e);
      const dx = vx - dragStartX;
      const dy = vy - dragStartY;
      if (Math.hypot(dx, dy) > 8) dragMoved = true;
      if (dragMoved) {
        const nextX = clamp(dragOriginCamX - dx, 0, PW - VW);
        const nextY = clamp(dragOriginCamY - dy, 0, PH - VH);
        velX = (nextX - camX) * 0.7;
        velY = (nextY - camY) * 0.7;
        camX = nextX;
        camY = nextY;
      }
    };
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (!dragMoved) {
        const { vx, vy } = toView(e);
        handleParkTap(vx, vy);
      }
    };
    cv.onpointerup = endDrag;
    cv.onpointercancel = () => { dragging = false; };
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (dropAnims.length) {
      for (const a of dropAnims) {
        if (!a.done) {
          a.done = true;
          recordRescuedCodex(a.animal.icon);
          save.parkAnimals = addAnimalToPark(save.parkAnimals, a.animal).list;
        }
      }
      dropAnims = [];
      store();
    }
    evolveAnim = null;
  }

  function open(back, justBuiltId = null) {
    unlock();
    stopLoop();
    backFn = back || resume;
    syncSprites();

    resetControls();
    panel.replaceChildren();
    panel.classList.add('park-dialog');
    if (!panel.open) panel.showModal();
    bubbleRound = null;
    bubbles = [];

    // 若刚建成某座建筑，镜头平滑聚焦到该建筑；否则默认停在热闹的西南主广场（坦克/野餐亭/喷泉/图鉴全在眼前）
    if (justBuiltId !== null && justBuiltId >= 0) {
      const built = BASE_BUILDINGS.find((x) => x.id === justBuiltId);
      if (built) {
        camX = built.x - VW / 2;
        camY = built.y - VH / 2;
        clampCam();
      }
    } else if (justBuiltId === null) {
      camX = 550; camY = 500;
      clampCam();
    }

    // 极简顶部单行标题 + 状态 + 右上角唯一关闭钮（彻底砍掉底栏 7 个杂乱按钮！）
    const head = document.createElement('div');
    head.className = 'park-head';
    const left = document.createElement('div');
    left.className = 'park-head-left';
    const h = document.createElement('h2');
    h.textContent = '🏠 小动物乐园';
    const stat = document.createElement('span');
    stat.id = 'base-stat';
    stat.className = 'base-stat';
    stat.style.margin = '0';
    stat.style.cursor = 'pointer';
    stat.title = '点我进炮弹仓库';
    stat.onclick = () => { stopLoop(); shop(null, () => open(backFn, -1)); };
    left.append(h, stat);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'park-close-btn';
    closeBtn.textContent = '✕ 回战场';
    closeBtn.onclick = () => { stopLoop(); backFn(); };
    head.append(left, closeBtn);
    panel.append(head);

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'park-wrap';
    parkCanvas = document.createElement('canvas');
    parkCanvas.width = VW * 2;
    parkCanvas.height = VH * 2;
    parkCanvas.className = 'park-canvas';
    pctx = parkCanvas.getContext('2d');
    pctx.setTransform(2, 0, 0, 2, 0, 0);
    bindParkPan(parkCanvas);
    canvasWrap.append(parkCanvas);

    const dragTip = document.createElement('div');
    dragTip.className = 'park-drag-tip';
    dragTip.textContent = '🐾 点小动物牵手去游泳/坐摩天轮/逛建筑 · 拖动看全岛';
    canvasWrap.append(dragTip);
    panel.append(canvasWrap);

    updateBaseHeader();

    if (justBuiltId !== null && justBuiltId >= 0) {
      const built = BASE_BUILDINGS.find((x) => x.id === justBuiltId);
      if (built) {
        spawnConfetti(built.x, built.y, 38);
        spawnGlyph(built.x, built.y - 24, '🎉');
      }
      AUDIO.playVoice('v-base-built', { force: true });
    } else if (justBuiltId === null) {
      AUDIO.playVoice((save.rescued || []).length > 0 ? 'v-base-open-drop' : 'v-base-open', { force: true });
    }

    lastNow = 0;
    rafId = requestAnimationFrame(renderPark);
  }

  // 测试/辅助：允许外部或小地图平滑移动乐园镜头，或直接引导首位小动物去体验活动
  function panTo(wx, wy) {
    camX = wx - VW / 2;
    camY = wy - VH / 2;
    velX = velY = 0;
    clampCam();
  }

  function demoActivities() {
    if (sprites[0]) {
      sprites[0].activity = { kind: 'swim', timer: 10, angle: 0.5 };
      sprites[0].x = 1480 + Math.cos(0.5) * 86;
      sprites[0].y = 560 + Math.sin(0.5) * 42;
    }
    if (sprites[1]) {
      sprites[1].activity = { kind: 'wheel', cabIdx: 0, timer: 10 };
    }
    if (sprites[2]) {
      ledSprite = sprites[2];
      sprites[2].wish = ANIMAL_WISHES[0];
      sprites[2].x = 1230; sprites[2].y = 660;
    }
  }

  return {
    open, stopLoop, panTo, demoActivities,
    dropOffAnimals, openFeedGame, openSortGame, openBankModal, openGreenhouseModal, openClockGame, openPatternGame, openMusicGame, openClawMachine, openHatShop, openDecorShop, openCodex, openSkinModal, triggerEvolve, blowBubbles,
  };
})();
