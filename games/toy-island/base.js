// 活态可拖动探索「四岛连海 · 海陆空三栖小动物乐园群岛」(3200×2260 跨海汽车桥 + 游船轮渡 + 直升机空岛)
// - 主岛（动物乐园与9座建筑）← 🚗跨海汽车大桥 → 东岛（🧁英语糖果屋 + 🎡拼音风车工坊）
// - 主岛东南码头 ← ⛵可升级游船轮渡 → 东南竹林仙岛（🏮竹林古诗茶亭）
// - 主岛南岸 H 停机坪 ← 🚁可升级直升飞机 → 正南第四座独立空岛（100% 留白自由建造岛！）

const BASE_PARK = (() => {
  const PW = 3200, PH = 2260;     // 四岛连海超大群岛世界尺寸
  const VW = 1100, VH = 660;      // 视口画布逻辑尺寸（2x Retina 渲染）
  const TANK_X = 1100, TANK_Y = 1045;
  const BRIDGE_X1 = 1945, BRIDGE_X2 = 2325, BRIDGE_Y = 524; // 上层公路桥面中心（跑汽车）
  const RAIL_BRIDGE_Y = 602;                                // 下层铁路桥面中心（跑观光小火车）
  const CAR_STOP_A = { x: 1930, y: BRIDGE_Y };
  const CAR_STOP_B = { x: 2345, y: BRIDGE_Y };
  const FERRY_DOCK_A = { x: 1905, y: 1060 };
  const FERRY_DOCK_B = { x: 2335, y: 1185 };
  const HELI_PAD_A = { x: 1100, y: 1110 };
  const HELI_PAD_B = { x: 1100, y: 1565 };

  // 岛上自带互动设施、3 大花钱小铺与 3 座跨海游学实体馆（零底栏按钮！）
  const PROPS = {
    codex:   { x: 915,  y: 1025, r: 58, label: '📖 图鉴' },
    picnic:  { x: 845,  y: 805,  r: 68, label: '🧺 野餐 5角' },
    fountain:{ x: 1100, y: 760,  r: 68, label: '🫧 免费泡泡' },
    train:   { x: 1790, y: 970,  r: 72, label: '🚂 分类 1元' },
    altar:   { x: 1100, y: 580,  r: 62, label: '✨ 3合1进化' },
    claw:    { x: 910,  y: 485,  r: 68, label: '🕹️ 抓娃娃 2元' },
    hat:     { x: 1295, y: 985,  r: 64, label: '🎀 帽子店' },
    decor:   { x: 695,  y: 1005, r: 64, label: '🌸 装饰铺' },
    english: { x: 2515, y: 455,  r: 76, label: '🧁 英语屋 5角', academy: true },
    pylab:   { x: 2805, y: 635,  r: 78, label: '🎡 拼音坊 1元', academy: true },
    poemtea:  { x: 2715, y: 1215, r: 78, label: '🏮 古诗亭 5角', academy: true },
    engspeak: { x: 555,  y: 1745, r: 80, label: '🎙️ 口语剧场', academy: true },
    party:   { x: 1295, y: 390,  r: 68, label: '🎪 派对帐篷' },
    mirror:  { x: 985,  y: 905,  r: 56, label: '🪞 变身魔镜' },
    station: { x: 1210, y: 885,  r: 66, label: '🚂 观光总站' },
    photo:   { x: 540,  y: 1035, r: 62, label: '📸 照相馆' },
  };

  // 🚂 环岛跨海观光闭合铁轨路径（主岛 ↔ 下层铁路跨海大桥 ↔ 东糖果风车岛闭环巡游，与上层公路完全分层！）
  const TOUR_RAIL_PTS = [
    [1210, 885], [1660, 895], [1835, 760], [1935, RAIL_BRIDGE_Y], [2335, RAIL_BRIDGE_Y],
    [2445, 365], [2755, 360], [2915, 535], [2845, 755], [2465, 760],
    [2335, RAIL_BRIDGE_Y], [1935, RAIL_BRIDGE_Y], [1780, 445], [1270, 480], [1005, 650], [1045, 885],
  ];
  const TOUR_RAIL_SEG = (() => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < TOUR_RAIL_PTS.length; i++) {
      const a = TOUR_RAIL_PTS[i];
      const b = TOUR_RAIL_PTS[(i + 1) % TOUR_RAIL_PTS.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], len, start: total, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
      total += len;
    }
    return { segs, total };
  })();
  let tourTrainDist = 0;
  let tourLocoPos = { x: 1320, y: 910 };

  function sampleTourRail(d) {
    const tot = TOUR_RAIL_SEG.total;
    const pos = ((d % tot) + tot) % tot;
    for (const s of TOUR_RAIL_SEG.segs) {
      if (pos <= s.start + s.len) {
        const k = (pos - s.start) / Math.max(1, s.len);
        return { x: s.ax + (s.bx - s.ax) * k, y: s.ay + (s.by - s.ay) * k, ang: s.ang };
      }
    }
    const f = TOUR_RAIL_SEG.segs[0];
    return { x: f.ax, y: f.ay, ang: f.ang };
  }

  // ⛵ 海路：跨海轮渡小船（主岛 ⇄ 东南古诗岛）
  const ferry = { side: 'main', boarding: false, waitT: 0, sailing: false, from: 'main', to: 'poem', t: 0, dur: 2.1, x: FERRY_DOCK_A.x, y: FERRY_DOCK_A.y, dir: 1 };
  // 🚗 陆路：跨海大桥汽车（主岛 ⇄ 东侧糖果英语/拼音岛）
  const crossCar = { side: 'main', boarding: false, waitT: 0, driving: false, from: 'main', to: 'east', t: 0, dur: 2.15, x: CAR_STOP_A.x, y: CAR_STOP_A.y, dir: 1 };
  // 🚁 空路：跨海直升飞机（主岛南岸 H 停机坪 ⇄ 第四座独立纯空梦想岛）
  const heli = { side: 'main', boarding: false, waitT: 0, flying: false, from: 'main', to: 'sky', t: 0, dur: 2.25, x: HELI_PAD_A.x, y: HELI_PAD_A.y, alt: 0, dir: 1 };
  // ⛵ 桥底海峡穿梭观光小游船（在双层公铁大桥两座红塔海面桥墩正中央往返穿行！）
  const canalBoat = { x: 2135, y: 420, dir: 1 };
  let camGlide = null;

  let rafId = 0;
  let parkCanvas = null;
  let pctx = null;
  let backFn = null;
  let sprites = [];
  let dropAnims = [];
  let bubbles = [];
  let partyProps = []; // 🎉 全岛惊喜派对实景演出道具（热气球/巨型彩虹泡/空投礼盒/海上许愿花灯）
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
  let decorFx = {};            // 🎡 12 处海岛场景设施的互动动画状态（按 uid 独立支持同款重复摆放！）
  let placingDecor = null;     // 📍 刚买好待自选位置摆放的装饰 { id, icon, name, price }
  let removeDecorMode = false; // 🖐️ 整理装饰模式（图标摇晃提示可拖 + 拖拽弹出底部大回收桶，绝不误删！）
  let selectedDecorUid = null; // 整理模式下短点选中的单个装饰（仅它头顶弹出 🗑️ 回收钮）
  let dragDecor = null;        // ✋ 正在拖拽的已摆装饰 { item, origX, origY, ox, oy, valid, moved, overTrash }
  let holdTimer = 0;           // 平时长按 0.35s 拎起已摆装饰计时器
  let decorUidSeq = 1;
  let wishTreeCd = 0;          // 许愿树掉落幸运星冷却，防原地无限刷钱
  let ledSprites = [];         // 🐾 当前被小朋友连点牵着逛乐园的小动物小队（支持一次牵多只！）

  function ensurePlacedDecors() {
    if (!Array.isArray(save.placedDecors)) {
      save.placedDecors = normalizePlacedDecors(null, save.decors);
    }
    return save.placedDecors;
  }
  let activeCompanion = null;  // 🐾 当前陪伴一起玩建筑小游戏的小动物主角
  let lastNow = 0;
  let coinDropTimer = 10.0;

  // 平滑拖动探索镜头状态 + 📸 实景自由取景器（特写/标准/三岛全景航拍 3 档变焦）
  let camX = 550, camY = 500;
  let velX = 0, velY = 0;
  let dragging = false;
  let dragStartX = 0, dragStartY = 0;
  let dragOriginCamX = 0, dragOriginCamY = 0;
  let dragMoved = false;
  let photoMode = false;
  let photoZoom = 1.0;        // 1.38 特写 | 1.0 标准 | 0.34 三岛全景航拍
  let photoCleanShot = false; // 快门瞬间纯风景渲染标记（隐藏取景框与小地图！）
  let photoBarEl = null;
  let dragTipEl = null;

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

  function activeZoom() {
    return photoMode ? photoZoom : 1.0;
  }

  function clampCam() {
    const z = activeZoom();
    camX = clamp(camX, 0, Math.max(0, PW - VW / z));
    camY = clamp(camY, 0, Math.max(0, PH - VH / z));
  }

  // 四岛陆地物理边界（严禁小动物踏进海峡或睡在海里！过海全靠汽车/游船/直升机！）
  function islandOfPoint(x, y) {
    const inLake = Math.pow((x - 1480) / 150, 2) + Math.pow((y - 560) / 86, 2) <= 1;
    if (x >= 230 && x <= 1945 && y >= 185 && y <= 1095 && !inLake) return 'main';
    if (Math.pow((x - 2650) / 345, 2) + Math.pow((y - 560) / 265, 2) <= 1) return 'east';
    if (Math.pow((x - 2640) / 320, 2) + Math.pow((y - 1210) / 185, 2) <= 1) return 'poem';
    if (Math.pow((x - 1100) / 730, 2) + Math.pow((y - 1810) / 250, 2) <= 1) return 'sky';
    return null;
  }

  function isWalkableLand(x, y) {
    return Boolean(islandOfPoint(x, y));
  }

  function pickMeadowSpot(island = 'main') {
    const pool = island === 'east'
      ? [[2480, 580], [2640, 480], [2740, 520], [2600, 680], [2820, 470]]
      : island === 'poem'
        ? [[2470, 1180], [2580, 1280], [2740, 1120], [2830, 1260], [2540, 1110]]
        : island === 'sky'
          ? [[720, 1760], [920, 1840], [1100, 1820], [1290, 1840], [1480, 1760], [860, 1700], [1340, 1700]]
          : [
              [720, 720], [980, 680], [1220, 680], [960, 890], [1240, 890],
              [620, 560], [880, 440], [1320, 460], [1620, 540], [1640, 820],
              [540, 740], [1100, 430], [1380, 640], [1360, 960],
            ];
    const [bx, by] = pool[Math.floor(Math.random() * pool.length)];
    for (let tries = 0; tries < 8; tries++) {
      const cx = bx + (Math.random() - 0.5) * 90;
      const cy = by + (Math.random() - 0.5) * 70;
      if (islandOfPoint(cx, cy) === island) return { x: cx, y: cy };
    }
    return { x: bx, y: by };
  }

  // 答题选错统一温和微惩罚：扣 2 角（不欠债），防止小朋友闭眼乱点瞎蒙！
  function deductWrongPenalty() {
    const pen = applyWrongPenalty(save.cash, 20);
    save.cash = pen.cash;
    store();
    updateBaseHeader();
    hud();
    return pen.deducted;
  }

  // 🎟️ 乐园小游戏入场门票/零食采购扣费（余额不足提醒去免费吹泡泡或打坦克赚钱，永不卡死）
  function chargeEntry(gameKey, label) {
    const fee = (typeof PARK_ENTRY_FEES !== 'undefined' && PARK_ENTRY_FEES[gameKey]) || 0;
    if (fee <= 0) return true;
    if (save.cash < fee) {
      AUDIO.playSfx('sfx-bounce', 0.72);
      AUDIO.playVoice('v-base-need-money', { force: true });
      notify(`💰 ${label}需要 ${money(fee)}（还差 ${money(fee - save.cash)}），去喷泉免费吹泡泡或打坦克赚钱吧！`);
      return false;
    }
    save.cash -= fee;
    store();
    updateBaseHeader();
    hud();
    AUDIO.playCoinSlot();
    notify(`🎟️ ${label} -${money(fee)}`);
    return true;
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
    const safePrefix = typeof prefix === 'string' && prefix ? prefix : '🎉 奖励到手';
    const wrap = document.createElement('div');
    wrap.className = 'park-reward-banner';
    const billsHtml = splitToBills(rw.cash)
      .slice(0, 6)
      .map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`)
      .join('');
    const sh = SHELL_TYPES[rw.shellPower] || SHELL_TYPES[5];
    wrap.innerHTML = `
      <b>${safePrefix}：+${money(rw.cash)}</b>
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

  function syncSprites(evolvedAnchor = null) {
    normalizeAllParkAnimals();
    const shown = visibleParkAnimals(save.parkAnimals, PARK_MAX_VISIBLE);
    const next = [];
    let anchored = false;
    for (let i = 0; i < shown.length; i++) {
      const a = shown[i];
      const existing = sprites[i];
      const isNewEvolved = evolvedAnchor && !anchored && a.icon === evolvedAnchor.icon && a.lv === evolvedAnchor.lv;
      if (existing && existing.icon === a.icon && existing.lv === a.lv && !isNewEvolved) {
        existing.exp = a.exp;
        existing.stars = a.stars;
        existing.hat = a.hat || '';
        existing.parkIdx = a._idx;
        next.push(existing);
      } else {
        const spot = isNewEvolved ? { x: evolvedAnchor.x, y: evolvedAnchor.y } : pickMeadowSpot();
        const target = isNewEvolved ? { x: evolvedAnchor.x, y: evolvedAnchor.y } : pickMeadowSpot();
        if (isNewEvolved) anchored = true;
        next.push({
          icon: a.icon, name: a.name, lv: a.lv, exp: a.exp, stars: a.stars, hat: a.hat || '',
          parkIdx: a._idx,
          x: isNewEvolved ? spot.x : (existing ? existing.x : spot.x),
          y: isNewEvolved ? spot.y : (existing ? existing.y : spot.y),
          tx: target.x, ty: target.y,
          wait: isNewEvolved ? 3.2 : Math.random() * 1.4,
          hop: isNewEvolved ? 1.0 : (existing ? 0.5 : 0),
          evolvePop: isNewEvolved ? 1.0 : 0,
          pose: isNewEvolved ? 'cheer' : null,
          poseTimer: isNewEvolved ? 3.0 : 0,
          greetCd: 3 + Math.random() * 5,
          snack: null,
          dir: 1,
          moodCd: 2 + Math.random() * 4,
          wish: i < 2 ? pickAnimalWish(save.homes) : null,
          wishCd: 5 + Math.random() * 7,
          activity: null,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    sprites = next;
    ledSprites = ledSprites.filter((s) => sprites.includes(s));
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

  // 三岛连海有机轮廓（1. 中央动物乐园主岛  2. 东侧糖果拼音岛  3. 东南竹林古诗仙岛）
  function traceIslandPath(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(220, 260 + dy);
    ctx.bezierCurveTo(420, 90 + dy, 780, 120 + dy, 1080, 88 + dy);
    ctx.bezierCurveTo(1420, 52 + dy, 1820, 96 + dy, 1995, 250 + dy);
    ctx.bezierCurveTo(2110, 365 + dy, 2050, 550 + dy, 2005, 670 + dy);
    ctx.bezierCurveTo(2080, 830 + dy, 2085, 1015 + dy, 1890, 1115 + dy);
    ctx.bezierCurveTo(1610, 1225 + dy, 1340, 1145 + dy, 1100, 1175 + dy);
    ctx.bezierCurveTo(820, 1210 + dy, 430, 1185 + dy, 265, 1055 + dy);
    ctx.bezierCurveTo(105, 920 + dy, 165, 720 + dy, 145, 575 + dy);
    ctx.bezierCurveTo(125, 435 + dy, 130, 345 + dy, 220, 260 + dy);
    ctx.closePath();
  }

  function traceEastIsland(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(2340, 340 + dy);
    ctx.bezierCurveTo(2510, 195 + dy, 2860, 205 + dy, 2995, 365 + dy);
    ctx.bezierCurveTo(3115, 505 + dy, 3075, 745 + dy, 2905, 845 + dy);
    ctx.bezierCurveTo(2715, 945 + dy, 2410, 910 + dy, 2310, 755 + dy);
    ctx.bezierCurveTo(2225, 625 + dy, 2235, 435 + dy, 2340, 340 + dy);
    ctx.closePath();
  }

  function tracePoemIsland(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(2340, 1055 + dy);
    ctx.bezierCurveTo(2520, 945 + dy, 2865, 960 + dy, 2995, 1095 + dy);
    ctx.bezierCurveTo(3085, 1195 + dy, 3035, 1380 + dy, 2855, 1435 + dy);
    ctx.bezierCurveTo(2660, 1495 + dy, 2385, 1465 + dy, 2295, 1335 + dy);
    ctx.bezierCurveTo(2225, 1235 + dy, 2245, 1115 + dy, 2340, 1055 + dy);
    ctx.closePath();
  }

  // 🏝️ 第四座独立纯空梦想岛（主岛正南隔海相望，100% 留白超大草坪，只靠直升飞机往返！）
  function traceSkyEmptyIsland(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(395, 1615 + dy);
    ctx.bezierCurveTo(640, 1475 + dy, 1560, 1475 + dy, 1805, 1615 + dy);
    ctx.bezierCurveTo(1975, 1715 + dy, 1965, 1955 + dy, 1785, 2055 + dy);
    ctx.bezierCurveTo(1525, 2180 + dy, 675, 2180 + dy, 415, 2055 + dy);
    ctx.bezierCurveTo(235, 1955 + dy, 225, 1715 + dy, 395, 1615 + dy);
    ctx.closePath();
  }

  // ⛵ 双层公铁大桥桥底穿梭小游船（在红塔桥墩正中海峡水道往返巡航，真正从桥底穿过去！）
  function drawUnderBridgeBoat(ctx, nowSec) {
    const span = 580; // y: 270 ↔ 850
    const cyc = (nowSec * 0.14) % 2;
    const goingSouth = cyc < 1;
    const k = goingSouth ? cyc : 2 - cyc;
    canalBoat.dir = goingSouth ? 1 : -1;
    canalBoat.x = 2135 + Math.sin(nowSec * 1.4) * 10;
    canalBoat.y = 270 + k * span;
    const bx = canalBoat.x, by = canalBoat.y, d = canalBoat.dir;

    ctx.save();
    // 白色 V 形破浪尾迹
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 5, by - d * 20); ctx.lineTo(bx - 19, by - d * 56);
    ctx.moveTo(bx + 5, by - d * 20); ctx.lineTo(bx + 19, by - d * 56);
    ctx.stroke();

    ctx.translate(bx, by);
    ctx.rotate(Math.sin(nowSec * 3.8) * 0.06);
    // 蓝白观光小游船船身 + 甲板 + 彩旗红白帆
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, d * 24);
    ctx.quadraticCurveTo(15, d * 8, 12, -d * 18);
    ctx.lineTo(-12, -d * 18);
    ctx.quadraticCurveTo(-15, d * 8, 0, d * 24);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    rRect(ctx, -8, -10, 16, 18, 4, '#38bdf8', '#0c4a6e', 1.6);
    // 顶部俏皮小彩帆
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(15, -2); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.moveTo(-2, -12); ctx.lineTo(-12, -2); ctx.lineTo(-2, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // 🌉 双层公铁两用彩虹跨海大桥：下层铁路桥（供观光小火车专属穿行）
  function drawBridgeLowerRailDeck(ctx, nowSec) {
    ctx.save();
    // 桥下海浪白沫与海面投影
    for (let bx = BRIDGE_X1 + 40; bx < BRIDGE_X2 - 20; bx += 75) {
      const wv = Math.sin(nowSec * 3.2 + bx) * 5;
      rRect(ctx, bx - 16 + wv, RAIL_BRIDGE_Y + 26, 32, 6, 3, 'rgba(255,255,255,0.6)');
    }
    rRect(ctx, BRIDGE_X1, RAIL_BRIDGE_Y - 12, BRIDGE_X2 - BRIDGE_X1, 44, 9, 'rgba(15, 58, 78, 0.28)');
    // 下层木钢铁路桥板（专跑观光火车）
    rRect(ctx, BRIDGE_X1, RAIL_BRIDGE_Y - 19, BRIDGE_X2 - BRIDGE_X1, 38, 7, '#a1622e', '#4f2a10', 2.8);
    for (let px = BRIDGE_X1 + 14; px < BRIDGE_X2 - 10; px += 22) {
      ctx.strokeStyle = '#6b3b16'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, RAIL_BRIDGE_Y - 17); ctx.lineTo(px, RAIL_BRIDGE_Y + 17); ctx.stroke();
    }
    // 桥心铭牌放在下层桥下方，双层全貌一览无余
    const midX = (BRIDGE_X1 + BRIDGE_X2) / 2;
    rRect(ctx, midX - 78, RAIL_BRIDGE_Y + 23, 156, 24, 11, '#fffbeb', '#4f2a10', 2.2);
    txt(ctx, '🌉 双层公铁彩虹大桥', midX, RAIL_BRIDGE_Y + 35.5, 11.2, '#7c2d12', '');
    ctx.restore();
  }

  // 🌉 双层公铁两用彩虹跨海大桥：斜撑钢桁架 + 上层公路桥面（专跑跨海汽车！）
  function drawCrossSeaBridge(ctx, nowSec) {
    ctx.save();
    // 中间红褐钢桁架斜撑（把上层公路与下层铁桥立体架开！）
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
    for (let tx = BRIDGE_X1 + 18; tx < BRIDGE_X2 - 22; tx += 36) {
      ctx.beginPath();
      ctx.moveTo(tx, BRIDGE_Y + 18); ctx.lineTo(tx + 18, RAIL_BRIDGE_Y - 18);
      ctx.lineTo(tx + 36, BRIDGE_Y + 18);
      ctx.stroke();
    }
    // 上层柏油公路桥面 + 中央白色虚线车道 + 金色防撞护栏
    rRect(ctx, BRIDGE_X1, BRIDGE_Y - 21, BRIDGE_X2 - BRIDGE_X1, 42, 8, '#475569', '#1e293b', 3);
    rRect(ctx, BRIDGE_X1 + 4, BRIDGE_Y - 20, BRIDGE_X2 - BRIDGE_X1 - 8, 5, 2, '#f59e0b');
    rRect(ctx, BRIDGE_X1 + 4, BRIDGE_Y + 15, BRIDGE_X2 - BRIDGE_X1 - 8, 5, 2, '#f59e0b');
    ctx.save();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.6; ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.moveTo(BRIDGE_X1 + 18, BRIDGE_Y); ctx.lineTo(BRIDGE_X2 - 18, BRIDGE_Y); ctx.stroke();
    ctx.restore();
    // 左右双红木悬索桥塔（一柱贯通上层公路 + 中层钢桁架 + 下层铁桥，直扎碧海混凝土桥墩！）
    const towers = [BRIDGE_X1 + 65, BRIDGE_X2 - 65];
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(BRIDGE_X1, BRIDGE_Y - 20);
    ctx.quadraticCurveTo(towers[0] - 25, BRIDGE_Y - 64, towers[0], BRIDGE_Y - 72);
    ctx.quadraticCurveTo((towers[0] + towers[1]) / 2, BRIDGE_Y - 26, towers[1], BRIDGE_Y - 72);
    ctx.quadraticCurveTo(towers[1] + 25, BRIDGE_Y - 64, BRIDGE_X2, BRIDGE_Y - 20);
    ctx.stroke();
    for (let fi = 0; fi < 7; fi++) {
      const fx = towers[0] + 18 + fi * ((towers[1] - towers[0] - 36) / 6);
      const fy = BRIDGE_Y - 52 + Math.sin(fi * 0.55) * 10;
      const fl = Math.sin(nowSec * 5 + fi) * 3;
      ctx.fillStyle = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'][fi % 5];
      ctx.beginPath(); ctx.moveTo(fx - 7, fy); ctx.lineTo(fx + 7, fy); ctx.lineTo(fx + fl, fy + 14); ctx.closePath(); ctx.fill();
    }
    const pierBottom = RAIL_BRIDGE_Y + 34;
    const towerTop = BRIDGE_Y - 78;
    for (const tx of towers) {
      // 海面白色浪花圈 + 灰色混凝土桥墩基座
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath(); ctx.ellipse(tx, pierBottom + 4, 22, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      rRect(ctx, tx - 14, RAIL_BRIDGE_Y + 14, 28, 22, 5, '#64748b', '#1e293b', 2.4);
      // 贯通上下两层的宏伟红色主桥塔（上段到上层公路 + 中下段立柱穿下层）
      rRect(ctx, tx - 10, towerTop, 20, pierBottom - towerTop - 16, 5, '#dc2626', '#4f2a10', 2.8);
      // 上层公路与下层铁桥处的红金横向加强梁，强化“双层一体结构”立体感！
      rRect(ctx, tx - 12, BRIDGE_Y + 15, 24, 7, 2.5, '#b91c1c', '#4f2a10', 1.8);
      rRect(ctx, tx - 12, RAIL_BRIDGE_Y - 21, 24, 7, 2.5, '#b91c1c', '#4f2a10', 1.8);
      // 下层铁桥火车穿行的小拱门阴影
      rRect(ctx, tx - 6, RAIL_BRIDGE_Y - 12, 12, 24, 5, 'rgba(30, 41, 59, 0.42)', '#7f1d1d', 1.4);
      // 塔顶鎏金圆球
      circ(ctx, tx, towerTop - 2, 7.5, '#fde047', '#4f2a10', 2);
    }
    ctx.restore();
  }

  // ⛵ 可驾乘跨海木帆轮渡（主岛东南码头 ↔ 东南竹林古诗仙岛码头，点船即鸣笛起航渡海！）
  function drawCrossSeaFerry(ctx, nowSec) {
    ctx.save();
    // 虚线海运航道
    ctx.setLineDash([10, 9]);
    ctx.strokeStyle = 'rgba(255, 253, 240, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FERRY_DOCK_A.x, FERRY_DOCK_A.y);
    ctx.quadraticCurveTo(2120, 1165, FERRY_DOCK_B.x, FERRY_DOCK_B.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 两岸木质栈桥码头
    for (const [dk, lbl] of [[FERRY_DOCK_A, '⚓ 去古诗岛'], [FERRY_DOCK_B, '⚓ 回主岛']]) {
      rRect(ctx, dk.x - 36, dk.y - 16, 72, 32, 6, '#b5743a', '#4f2a10', 2.6);
      for (let rx = -24; rx <= 24; rx += 12) {
        ctx.strokeStyle = '#6b3b16'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(dk.x + rx, dk.y - 14); ctx.lineTo(dk.x + rx, dk.y + 14); ctx.stroke();
      }
      rRect(ctx, dk.x - 44, dk.y + 20, 88, 20, 9, '#fffbebee', '#4f2a10', 1.8);
      txt(ctx, lbl, dk.x, dk.y + 30.5, 11, '#7c2d12', '');
    }

    const fTier = Math.max(0, Math.min(2, Number(save.ferryTier) || 0));
    const tierMeta = FERRY_TIERS[fTier] || FERRY_TIERS[0];
    // 航行时的白色 V 形破浪尾迹（2 阶彩虹豪华游艇喷出双层彩虹尾浪！）
    const rock = Math.sin(nowSec * (ferry.sailing ? 9 : 3.2)) * (ferry.sailing ? 0.08 : 0.04);
    if (ferry.sailing) {
      ctx.strokeStyle = fTier === 2 ? 'rgba(253,224,71,0.85)' : 'rgba(255,255,255,0.78)'; ctx.lineWidth = fTier === 2 ? 5.5 : 4;
      ctx.beginPath();
      ctx.moveTo(ferry.x - ferry.dir * 26, ferry.y + 6);
      ctx.lineTo(ferry.x - ferry.dir * 96, ferry.y - 24);
      ctx.moveTo(ferry.x - ferry.dir * 26, ferry.y + 10);
      ctx.lineTo(ferry.x - ferry.dir * 96, ferry.y + 38);
      ctx.stroke();
      txt(ctx, '🕊️', ferry.x - ferry.dir * 38, ferry.y - 54 + Math.sin(nowSec * 10) * 6, 18, '#fff', '');
      txt(ctx, '🕊️', ferry.x + ferry.dir * 24, ferry.y - 68 + Math.cos(nowSec * 9) * 6, 15, '#fff', '');
    }

    // 实体游船（0阶木帆船 / 1阶黄金大帆船 / 2阶彩虹豪华游艇）
    ctx.save();
    ctx.translate(ferry.x, ferry.y + Math.sin(nowSec * 3.5) * 3);
    ctx.rotate(rock);
    ctx.scale(ferry.dir, 1);
    circ(ctx, 0, 18, fTier === 2 ? 36 : 28, 'rgba(255,255,255,0.22)');
    if (fTier === 2) {
      // 🛥️ 彩虹豪华游艇（流线白金船身 + 彩虹条纹 + 双层观景舱）
      ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(52, -4); ctx.lineTo(36, 22); ctx.lineTo(-38, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, -40, 4, 78, 5, 2.5, '#f472b6');
      rRect(ctx, -36, 10, 70, 5, 2.5, '#38bdf8');
      rRect(ctx, -28, -22, 46, 22, 9, '#fef08a', '#4f2a10', 2.6);
      rRect(ctx, -20, -16, 30, 10, 4, '#38bdf8', '#0369a1', 1.6);
      txt(ctx, '🌈', -4, -30, 18, '#fff', '');
    } else if (fTier === 1) {
      // 🚢 黄金大帆船（亮金船身 + 红金双大帆）
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(46, 0); ctx.lineTo(32, 22); ctx.lineTo(-34, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, -36, 4, 70, 6, 3, '#fde047');
      rRect(ctx, -3, -54, 6, 56, 2, '#7c2d12', '#4f2a10', 1.8);
      ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(2, -52); ctx.quadraticCurveTo(42, -28, 2, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(-2, -46); ctx.quadraticCurveTo(-28, -28, -2, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#c87d3b'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(38, 0); ctx.lineTo(26, 20); ctx.lineTo(-28, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, -30, 3, 56, 6, 3, '#ef4444');
      rRect(ctx, -3, -48, 6, 50, 2, '#6b3b16', '#4f2a10', 1.8);
      ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(2, -46); ctx.quadraticCurveTo(36, -26, 2, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.moveTo(-2, -42); ctx.quadraticCurveTo(-24, -26, -2, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    const labelTxt = ferry.sailing ? `${tierMeta.icon} 乘风破浪中…` : (ferry.side === 'main' ? `${tierMeta.icon} 点我开船去古诗岛!` : `${tierMeta.icon} 点我开船回主岛!`);
    rRect(ctx, ferry.x - 70, ferry.y - 78, 140, 24, 11, '#fef08a', '#4f2a10', 2.2);
    txt(ctx, labelTxt, ferry.x, ferry.y - 65.5, 11.5, '#7c2d12', '');
    ctx.restore();
  }

  // 🐾 真实招手集结登乘：牵手小队优先按牵手顺序登乘（超员留岸提示升级）；未牵手时保持自动招呼同岛附近小动物跑来登乘！
  function summonRidersToBoard(kind, fromIsland, stopPos, cap) {
    const ledOnIsland = ledSprites.filter((s) => !s.activity && islandOfPoint(s.x, s.y) === fromIsland);
    let candidates = [];
    let overflow = [];
    if (ledOnIsland.length > 0) {
      candidates = ledOnIsland.slice(0, cap);
      overflow = ledOnIsland.slice(cap);
    } else if (ledSprites.length === 0) {
      candidates = sprites
        .filter((s) => !s.activity && islandOfPoint(s.x, s.y) === fromIsland && Math.hypot(s.x - stopPos.x, s.y - stopPos.y) <= 520)
        .sort((a, b) => Math.hypot(a.x - stopPos.x, a.y - stopPos.y) - Math.hypot(b.x - stopPos.x, b.y - stopPos.y))
        .slice(0, cap);
    }
    candidates.forEach((s, seatIdx) => {
      ledSprites = ledSprites.filter((x) => x !== s);
      s.activity = { kind: 'walkTo', targetKind: `board_${kind}`, tx: stopPos.x, ty: stopPos.y, seatIdx };
      s.pose = 'walk';
      s.wait = 0;
      s.hop = 0.45;
      spawnGlyph(s.x, s.y - 18, '🏃 来了!');
    });
    if (overflow.length > 0) {
      overflow.forEach((s) => {
        s.pose = 'wave'; s.poseTimer = 2.4; s.wait = 2.4; s.hop = 0.4;
        spawnGlyph(s.x, s.y - 22, '🪑 满座啦!');
      });
    }
    return { called: candidates, overflow };
  }

  function startFerrySailNow() {
    ferry.boarding = false;
    ferry.sailing = true;
    ferry.t = 0;
    const onboard = sprites.filter((s) => s.activity?.kind === 'ferry');
    AUDIO.playTrainWhistle();
    const crewMsg = onboard.length ? `载着 ${onboard.map((c) => c.icon).join('')} ` : '';
    notify(ferry.to === 'poem' ? `⛵ 鸣笛起航！${crewMsg}驶向【竹林古诗仙岛】…` : `⛵ 鸣笛返航！${crewMsg}驶回【动物乐园主岛】…`);
  }

  function launchFerryVoyage() {
    if (ferry.sailing || ferry.boarding) return;
    const fTier = Math.max(0, Math.min(2, Number(save.ferryTier) || 0));
    const tierMeta = FERRY_TIERS[fTier] || FERRY_TIERS[0];
    ferry.from = ferry.side;
    ferry.to = ferry.side === 'main' ? 'poem' : 'main';
    ferry.dir = ferry.to === 'poem' ? 1 : -1;
    ferry.dur = tierMeta.dur;

    const dockPos = ferry.from === 'main' ? FERRY_DOCK_A : FERRY_DOCK_B;
    const { called, overflow } = summonRidersToBoard('ferry', ferry.from, dockPos, tierMeta.cap);
    if (called.length > 0) {
      ferry.boarding = true;
      ferry.waitT = 0;
      AUDIO.playSfx('sfx-select', 0.8);
      if (overflow.length > 0) {
        notify(`🪑 满座啦！本次先带 ${called.length} 只上船，还有 ${overflow.length} 只在岸边等你（升级游船可载更多哦！）`);
      } else {
        notify(`📣 吹哨啦！等 ${called.map((c) => c.icon).join('')} 跑过来上船后开航…`);
      }
    } else {
      startFerrySailNow();
    }
  }

  // 🚗 绘制跨海汽车（3 档：复古甲壳虫 / 黄金敞篷跑车 / 彩虹双层梦想巴士）
  function drawCrossSeaCar(ctx, nowSec) {
    const cTier = Math.max(0, Math.min(2, Number(save.carTier) || 0));
    const tierMeta = CAR_TIERS[cTier] || CAR_TIERS[0];
    ctx.save();
    const bounce = crossCar.driving ? Math.sin(nowSec * 24) * 2 : Math.sin(nowSec * 3.2) * 0.8;
    if (crossCar.driving) {
      // 疾驰尾流
      const trailCol = cTier === 2 ? 'rgba(244, 114, 182, 0.7)' : cTier === 1 ? 'rgba(253, 224, 71, 0.75)' : 'rgba(255, 255, 255, 0.65)';
      ctx.strokeStyle = trailCol; ctx.lineWidth = cTier === 2 ? 7 : 4.5;
      ctx.beginPath();
      ctx.moveTo(crossCar.x - crossCar.dir * 28, crossCar.y + 4);
      ctx.lineTo(crossCar.x - crossCar.dir * 72, crossCar.y + 4);
      ctx.stroke();
    }
    ctx.translate(crossCar.x, crossCar.y + bounce);
    ctx.scale(crossCar.dir, 1);
    circ(ctx, 0, 14, cTier === 2 ? 36 : 28, 'rgba(15, 23, 42, 0.22)');
    if (cTier === 2) {
      // 🚌 彩虹双层梦想巴士
      rRect(ctx, -38, -28, 76, 38, 9, '#ec4899', '#831843', 2.8);
      rRect(ctx, -35, -11, 70, 6, 2, '#fde047');
      for (let wx = -28; wx <= 16; wx += 20) {
        rRect(ctx, wx, -24, 15, 10, 3, '#bae6fd', '#0c4a6e', 1.6);
        rRect(ctx, wx, -3, 15, 9, 3, '#e0f2fe', '#0c4a6e', 1.5);
      }
      circ(ctx, -22, 11, 8.5, '#1e293b', '#fde047', 2.4);
      circ(ctx, 22, 11, 8.5, '#1e293b', '#fde047', 2.4);
    } else if (cTier === 1) {
      // 🏎️ 黄金敞篷跑车
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-36, 8); ctx.lineTo(-30, -9); ctx.lineTo(2, -14); ctx.lineTo(24, -6); ctx.lineTo(38, 0); ctx.lineTo(35, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, -24, -2, 48, 5, 2, '#fef08a');
      ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-12, -9); ctx.lineTo(2, -13); ctx.lineTo(14, -7); ctx.lineTo(-10, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
      circ(ctx, -20, 10, 8, '#1e293b', '#fde047', 2.3);
      circ(ctx, 21, 10, 8, '#1e293b', '#fde047', 2.3);
    } else {
      // 🚗 复古小红甲壳虫车
      rRect(ctx, -28, -5, 56, 16, 7, '#ef4444', '#7f1d1d', 2.6);
      ctx.fillStyle = '#f87171'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(-2, -5, 17, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath(); ctx.arc(-1, -6, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
      circ(ctx, -16, 11, 7.5, '#1e293b', '#fffdf6', 2);
      circ(ctx, 16, 11, 7.5, '#1e293b', '#fffdf6', 2);
    }
    ctx.restore();
    if (!crossCar.driving) {
      const carLbl = crossCar.boarding ? '📣 等小动物上车…' : (cTier === 2 ? '🚌 开巴士过桥' : cTier === 1 ? '🏎️ 开跑车过桥' : '🚗 开车过桥');
      rRect(ctx, crossCar.x - 56, crossCar.y - 48, 112, 22, 10, '#fffbebee', '#4f2a10', 2);
      txt(ctx, carLbl, crossCar.x, crossCar.y - 36.5, 10.8, '#7c2d12', '');
    }
  }

  function startCarDriveNow() {
    const cTier = Math.max(0, Math.min(2, Number(save.carTier) || 0));
    const tierMeta = CAR_TIERS[cTier] || CAR_TIERS[0];
    crossCar.boarding = false;
    crossCar.driving = true;
    crossCar.t = 0;
    const onboard = sprites.filter((s) => s.activity?.kind === 'car');
    AUDIO.playSfx('sfx-coin', 0.8);
    const crewMsg = onboard.length ? `载着 ${onboard.map((c) => c.icon).join('')} ` : '';
    notify(crossCar.to === 'east' ? `🚗 嘀嘀！${tierMeta.name} ${crewMsg}疾驰过桥前往【糖果英语 & 拼音岛】…` : `🚗 嘀嘀！${tierMeta.name} ${crewMsg}开回【动物乐园主岛】…`);
  }

  function launchCarTrip() {
    if (crossCar.driving || crossCar.boarding) return;
    const cTier = Math.max(0, Math.min(2, Number(save.carTier) || 0));
    const tierMeta = CAR_TIERS[cTier] || CAR_TIERS[0];
    crossCar.from = crossCar.side;
    crossCar.to = crossCar.side === 'main' ? 'east' : 'main';
    crossCar.dir = crossCar.to === 'east' ? 1 : -1;
    crossCar.dur = tierMeta.dur;

    const stopPos = crossCar.from === 'main' ? CAR_STOP_A : CAR_STOP_B;
    const { called, overflow } = summonRidersToBoard('car', crossCar.from, stopPos, tierMeta.cap);
    if (called.length > 0) {
      crossCar.boarding = true;
      crossCar.waitT = 0;
      AUDIO.playSfx('sfx-select', 0.8);
      if (overflow.length > 0) {
        notify(`🪑 满座啦！本次先带 ${called.length} 只上车，还有 ${overflow.length} 只在岸边等你（升级跨海汽车可载更多哦！）`);
      } else {
        notify(`📣 招手啦！等 ${called.map((c) => c.icon).join('')} 跑过来上车后出发…`);
      }
    } else {
      startCarDriveNow();
    }
  }

  // 🚁 绘制双 H 停机坪 + 跨海直升飞机（3 档：红白直升机 / 黄金皇家直升机 / 银河星际飞碟舰）
  function drawHeliPads(ctx, nowSec) {
    ctx.save();
    // 空中虚线航线
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(HELI_PAD_A.x, HELI_PAD_A.y);
    ctx.lineTo(HELI_PAD_B.x, HELI_PAD_B.y);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const [pad, lbl] of [[HELI_PAD_A, '🚁 飞去第四空岛'], [HELI_PAD_B, '🚁 飞回主岛']]) {
      circ(ctx, pad.x, pad.y, 44, '#475569', '#1e293b', 3);
      circ(ctx, pad.x, pad.y, 35, '#64748b', '#fde047', 2.8);
      txt(ctx, 'H', pad.x, pad.y + 1, 28, '#fef08a', '#1e293b');
      rRect(ctx, pad.x - 58, pad.y + 42, 116, 22, 10, '#fffbebee', '#4f2a10', 2);
      txt(ctx, lbl, pad.x, pad.y + 53.5, 11, '#7c2d12', '');
    }
    ctx.restore();
  }

  function drawCrossSeaHeli(ctx, nowSec) {
    const hTier = Math.max(0, Math.min(2, Number(save.heliTier) || 0));
    const tierMeta = HELI_TIERS[hTier] || HELI_TIERS[0];
    const alt = heli.alt || 0;
    const sc = 1 + alt * 0.28;
    const hy = heli.y - alt * 54 + Math.sin(nowSec * (heli.flying ? 12 : 3.5)) * (heli.flying ? 3 : 1.5);
    ctx.save();
    // 地面/海面投影（起飞后投影缩小偏移，瞬间有凌空立体感！）
    circ(ctx, heli.x + alt * 26, heli.y + 20, Math.max(14, 34 - alt * 12), `rgba(15, 23, 42, ${0.28 - alt * 0.12})`);
    ctx.translate(heli.x, hy);
    ctx.scale(sc, sc);

    if (hTier === 2) {
      // 🛸 银河星际飞碟舰（七彩极光光柱 + 紫金飞碟盘 + 跑马彩灯）
      if (heli.flying) {
        const hue = (nowSec * 120) % 360;
        ctx.fillStyle = `hsla(${hue}, 95%, 68%, 0.35)`;
        ctx.beginPath(); ctx.moveTo(-22, 10); ctx.lineTo(22, 10); ctx.lineTo(34, 48); ctx.lineTo(-34, 48); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -4, 18, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a855f7'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 3, 40, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        const cols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#fb923c'];
        circ(ctx, i * 14, 4, 3.6, cols[(i + 2 + Math.floor(nowSec * 8)) % 5], '#fff', 1);
      }
    } else {
      const bodyCol = hTier === 1 ? '#f59e0b' : '#ef4444';
      const trimCol = hTier === 1 ? '#fef08a' : '#fffdf6';
      const edgeCol = hTier === 1 ? '#78350f' : '#7f1d1d';
      // 尾梁 + 尾桨
      ctx.strokeStyle = bodyCol; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-42, -9); ctx.stroke();
      circ(ctx, -43, -9, 6, trimCol, edgeCol, 1.8);
      // 起落滑撬
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-22, 20); ctx.lineTo(24, 20);
      ctx.moveTo(-10, 12); ctx.lineTo(-12, 20); ctx.moveTo(12, 12); ctx.lineTo(14, 20); ctx.stroke();
      // 主机身 + 玻璃驾驶舱
      rRect(ctx, -20, -14, 46, 26, 12, bodyCol, edgeCol, 2.6);
      rRect(ctx, 2, -11, 20, 15, 7, '#bae6fd', '#0c4a6e', 2);
      rRect(ctx, -15, 1, 24, 5, 2, trimCol);
      // 高速旋转顶部主旋翼
      const rotorW = heli.flying ? 32 + Math.sin(nowSec * 48) * 16 : 36;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -23); ctx.stroke();
      ctx.strokeStyle = hTier === 1 ? '#fde047' : '#334155'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-rotorW, -23); ctx.lineTo(rotorW, -23); ctx.stroke();
      if (heli.flying) {
        ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -23, 44, 7, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
    if (!heli.flying) {
      const hLbl = heli.boarding ? '📣 等小动物登机…' : `🚁 乘${tierMeta.name.slice(0, 5)}`;
      rRect(ctx, heli.x - 60, hy - 52, 120, 22, 10, '#fffbebee', '#4f2a10', 2);
      txt(ctx, hLbl, heli.x, hy - 40.5, 10.8, '#7c2d12', '');
    }
  }

  function startHeliFlyNow() {
    const hTier = Math.max(0, Math.min(2, Number(save.heliTier) || 0));
    const tierMeta = HELI_TIERS[hTier] || HELI_TIERS[0];
    heli.boarding = false;
    heli.flying = true;
    heli.t = 0;
    heli.alt = 0;
    const onboard = sprites.filter((s) => s.activity?.kind === 'heli');
    AUDIO.playSfx('sfx-win', 0.85);
    const crewMsg = onboard.length ? `载着 ${onboard.map((c) => c.icon).join('')} ` : '';
    notify(heli.to === 'sky' ? `🚁 旋翼轰鸣起飞！${tierMeta.name} ${crewMsg}飞往【第四座独立自由空岛】…` : `🚁 返航起飞！${tierMeta.name} ${crewMsg}飞回【动物乐园主岛】…`);
  }

  function launchHeliTrip() {
    if (heli.flying || heli.boarding) return;
    const hTier = Math.max(0, Math.min(2, Number(save.heliTier) || 0));
    const tierMeta = HELI_TIERS[hTier] || HELI_TIERS[0];
    heli.from = heli.side;
    heli.to = heli.side === 'main' ? 'sky' : 'main';
    heli.dir = heli.to === 'sky' ? 1 : -1;
    heli.dur = tierMeta.dur;

    const padPos = heli.from === 'main' ? HELI_PAD_A : HELI_PAD_B;
    const { called, overflow } = summonRidersToBoard('heli', heli.from, padPos, tierMeta.cap);
    if (called.length > 0) {
      heli.boarding = true;
      heli.waitT = 0;
      AUDIO.playSfx('sfx-select', 0.8);
      if (overflow.length > 0) {
        notify(`🪑 满座啦！本次先带 ${called.length} 只登机，还有 ${overflow.length} 只在岸边等你（升级直升机可载更多哦！）`);
      } else {
        notify(`📣 停机坪集合！等 ${called.map((c) => c.icon).join('')} 跑过来登机后起飞…`);
      }
    } else {
      startHeliFlyNow();
    }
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
      const nextLv = evGrp.lv + 1;
      const nextBadge = ['', '', '⭐2阶', '👑3阶', '🪽4阶', '🌈5阶'][nextLv] || `${nextLv}阶`;
      rRect(ctx, -68, 30, 136, 24, 12, '#ff6b81', '#4f2a10', 2.2);
      txt(ctx, `✨ 3合1→${nextBadge}`, 0, 42.5, 12, '#fffdf5', '');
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

    // 9. 🧁 西北海岸「英语糖果屋」（草莓粉糖果售货机亭 + 彩虹 ABC 霓虹牌！）
    ctx.save();
    ctx.translate(PROPS.english.x, PROPS.english.y);
    circ(ctx, 0, 34, 46, '#244e4728');
    rRect(ctx, -46, -42, 92, 78, 16, '#fb7185', '#4f2a10', 3.2);
    rRect(ctx, -52, -52, 104, 22, 9, '#fef08a', '#4f2a10', 2.8);
    txt(ctx, 'ABC', 0, -40, 13, '#be123c', '');
    rRect(ctx, -36, -24, 72, 42, 10, '#e0f2fe', '#4f2a10', 2.2);
    txt(ctx, '🍎🐱☀️', 0, -3, 18, '#fff', '');
    rRect(ctx, -52, 28, 104, 24, 11, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, '🧁 英语屋 5角', 0, 40.5, 11.5, '#3f220f', '');
    ctx.restore();

    // 10. 🎡 东坡「拼音风车工坊」（木屋 + 旋转彩虹四叶大风车！）
    ctx.save();
    ctx.translate(PROPS.pylab.x, PROPS.pylab.y);
    circ(ctx, 0, 36, 48, '#244e4728');
    rRect(ctx, -44, -22, 88, 60, 12, '#fffbeb', '#4f2a10', 3.2);
    ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-54, -20); ctx.lineTo(0, -56); ctx.lineTo(54, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 旋转彩虹风车叶
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(nowSec * 1.8);
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      rRect(ctx, -5, -34, 10, 30, 4, ['#38bdf8', '#4ade80', '#facc15', '#f472b6'][k], '#4f2a10', 1.8);
    }
    circ(ctx, 0, 0, 7, '#fffdf5', '#4f2a10', 2);
    ctx.restore();
    txt(ctx, 'zh·ang', 0, 10, 15, '#0369a1', '');
    rRect(ctx, -52, 30, 104, 24, 11, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, '🎡 拼音坊 1元', 0, 42.5, 11.5, '#3f220f', '');
    ctx.restore();

    // 11. 🏮 东南竹林「古诗茶亭」（青瓦飞檐亭 + 摇曳翠竹 + 红灯笼！）
    ctx.save();
    ctx.translate(PROPS.poemtea.x, PROPS.poemtea.y);
    circ(ctx, 0, 36, 48, '#244e4728');
    // 两侧翠竹
    for (const bx of [-52, 52]) {
      ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx, 32); ctx.lineTo(bx + Math.sin(nowSec * 2 + bx) * 4, -44); ctx.stroke();
    }
    for (const px of [-32, 32]) rRect(ctx, px - 5, -18, 10, 52, 3, '#9a3412', '#4f2a10', 2);
    rRect(ctx, -40, 18, 80, 18, 6, '#fef3c7', '#4f2a10', 2.4);
    ctx.fillStyle = '#0f766e'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-58, -14); ctx.lineTo(0, -56); ctx.lineTo(58, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 挂红灯笼
    const sway = Math.sin(nowSec * 3) * 3;
    circ(ctx, sway, -2, 11, '#ef4444', '#fde047', 2);
    txt(ctx, '诗', sway, -1, 11, '#fef08a', '');
    rRect(ctx, -52, 30, 104, 24, 11, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, '🏮 古诗亭 5角', 0, 42.5, 11.5, '#3f220f', '');
    ctx.restore();

    // 11.5 🎙️ 第四空岛西北角「英语口语绘本剧场」（5 大实景原图开口说英语赢 5元！）
    ctx.save();
    ctx.translate(PROPS.engspeak.x, PROPS.engspeak.y);
    circ(ctx, 0, 26, 56, 'rgba(36, 78, 71, 0.22)');
    rRect(ctx, -56, -26, 112, 54, 12, '#fffdf6', '#4f2a10', 3);
    rRect(ctx, -62, -46, 124, 24, 10, '#dc2626', '#7f1d1d', 2.8);
    for (let sx = -46; sx <= 46; sx += 23) circ(ctx, sx, -34, 4.2, '#fde047', '#78350f', 1.2);
    rRect(ctx, -40, -16, 80, 34, 8, '#1e1b4b', '#f59e0b', 2.2);
    txt(ctx, 'ABC 🎙️', 0, 2, 16, '#fef08a', '');
    rRect(ctx, -56, 26, 112, 23, 10, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, '🎙️ 口语剧场', 0, 38, 12, '#3f220f', '');
    ctx.restore();

    // 12. 🎪 派对大帐篷（红白条纹马戏棚 + 漂浮气球，点我进派对/盲盒/游艇/10种天气！）
    ctx.save();
    ctx.translate(PROPS.party.x, PROPS.party.y);
    circ(ctx, 0, 32, 44, '#244e4728');
    rRect(ctx, -40, -14, 80, 46, 8, '#fffdf5', '#4f2a10', 2.8);
    for (const sx of [-28, -4, 20]) rRect(ctx, sx, -12, 12, 42, 0, '#ef4444');
    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-48, -12); ctx.lineTo(0, -54); ctx.lineTo(48, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    circ(ctx, -38, -36 + Math.sin(nowSec * 3) * 4, 9, '#fde047', '#4f2a10', 1.8);
    circ(ctx, 40, -32 + Math.cos(nowSec * 3.2) * 4, 9, '#38bdf8', '#4f2a10', 1.8);
    rRect(ctx, -52, 26, 104, 23, 10, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, '🎪 派对惊喜屋', 0, 38, 11.5, '#3f220f', '');
    ctx.restore();

    // 13. 🪞 魔法变身镜（金框童话大魔镜，点一下切换全岛动物：🐾全身 ↔ 😊表情大头！）
    ctx.save();
    ctx.translate(PROPS.mirror.x, PROPS.mirror.y);
    circ(ctx, 0, 24, 30, '#244e4728');
    rRect(ctx, -20, 12, 40, 14, 5, '#92400e', '#4f2a10', 2.2);
    rRect(ctx, -22, -36, 44, 52, 22, '#f59e0b', '#4f2a10', 2.8);
    rRect(ctx, -16, -30, 32, 40, 16, '#e0f2fe', '#fef08a', 2);
    txt(ctx, save.animalStyle === 'head' ? '😊' : '🐾', 0, -10, 20, '#fff', '');
    rRect(ctx, -44, 24, 88, 22, 10, save.animalStyle === 'head' ? '#c084fc' : '#38bdf8', '#4f2a10', 2);
    txt(ctx, save.animalStyle === 'head' ? '🪞 表情头' : '🪞 全身中', 0, 35.5, 11.5, '#fff', '');
    ctx.restore();

    // 14. 🚂 观光总站（木屋钟楼车站，15 元通车 + 无限加挂跨海观光车厢！）
    ctx.save();
    ctx.translate(PROPS.station.x, PROPS.station.y);
    circ(ctx, 0, 30, 42, '#244e4728');
    rRect(ctx, -44, -22, 88, 52, 10, '#fef3c7', '#4f2a10', 3);
    rRect(ctx, -50, -34, 100, 18, 7, '#dc2626', '#4f2a10', 2.6);
    circ(ctx, 0, -40, 13, '#fffdf5', '#4f2a10', 2.4);
    txt(ctx, '🚂', 0, 4, 24, '#fff', '');
    const tCars = save.tourTrain?.unlocked ? Math.max(1, save.tourTrain.cars || 1) : 0;
    rRect(ctx, -52, 26, 104, 23, 10, '#ffdf49', '#4f2a10', 2.2);
    txt(ctx, tCars > 0 ? `🚂 观光站·${tCars}节` : '🚂 观光总站', 0, 38, 11.5, '#3f220f', '');
    ctx.restore();

    // 15. 📸 梦幻照相馆（屋顶架复古黄金大相机，点我生成精美《玩具岛园长明信片》PNG！）
    ctx.save();
    ctx.translate(PROPS.photo.x, PROPS.photo.y);
    circ(ctx, 0, 28, 38, '#244e4728');
    rRect(ctx, -38, -18, 76, 48, 10, '#fffbeb', '#4f2a10', 3);
    rRect(ctx, -28, -42, 56, 28, 8, '#f59e0b', '#4f2a10', 2.6);
    circ(ctx, 0, -28, 10, '#1e293b', '#bae6fd', 2.4);
    if (Math.sin(nowSec * 3.5) > 0.92) circ(ctx, 18, -36, 9, 'rgba(255,255,255,0.9)');
    txt(ctx, '🖼️', 0, 6, 22, '#fff', '');
    rRect(ctx, -46, 26, 92, 22, 10, '#ffdf49', '#4f2a10', 2);
    txt(ctx, '📸 照相馆', 0, 37.5, 11.5, '#3f220f', '');
    ctx.restore();
  }

  // 🚂 绘制跨海环岛观光铁轨与 60fps 多车厢载动物观光小火车！
  function drawTourTrain(ctx, dt, nowSec) {
    const tr = save.tourTrain;
    if (!tr || !tr.unlocked) return;
    // 1) 先铺闭合木质枕木与双轨钢轨
    ctx.save();
    for (let d = 0; d < TOUR_RAIL_SEG.total; d += 22) {
      const pt = sampleTourRail(d);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.ang);
      rRect(ctx, -3, -12, 6, 24, 2, '#7c4a26', '#4f2a10', 1);
      ctx.restore();
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    for (const off of [-7, 7]) {
      ctx.beginPath();
      for (let d = 0; d <= TOUR_RAIL_SEG.total; d += 26) {
        const pt = sampleTourRail(d);
        const rx = pt.x - Math.sin(pt.ang) * off;
        const ry = pt.y + Math.cos(pt.ang) * off;
        if (d === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
      }
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();

    // 2) 更新行驶距离并绘制车头 + N 节敞篷载动物观光车厢！
    tourTrainDist = (tourTrainDist + dt * 118) % TOUR_RAIL_SEG.total;
    const locoMeta = TOUR_TRAIN_CONFIG.locos.find((l) => l.id === tr.loco) || TOUR_TRAIN_CONFIG.locos[0];
    const cars = Math.max(1, Math.floor(Number(tr.cars) || 1));
    const carCols = ['#38bdf8', '#4ade80', '#f472b6', '#fbbf24', '#a855f7', '#fb923c'];
    const pets = (save.parkAnimals || []).slice(0, cars * 2);

    // 从车尾画到车头（自然叠层）
    for (let ci = cars; ci >= 0; ci--) {
      const pt = sampleTourRail(tourTrainDist - ci * 54);
      if (ci === 0) tourLocoPos = pt;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.ang);
      if (ci === 0) {
        // 车头 + 冒白/彩虹蒸汽烟
        rRect(ctx, -26, -15, 52, 30, 8, locoMeta.body, '#4f2a10', 2.8);
        rRect(ctx, -20, -11, 20, 22, 5, locoMeta.trim, '#4f2a10', 1.6);
        circ(ctx, 14, 0, 7, '#1e293b', '#fde047', 2);
        const puff = (nowSec * 3) % 1;
        circ(ctx, 14 - puff * 26, -puff * 18, 6 + puff * 6, locoMeta.id === 'candy' ? 'rgba(244,114,182,0.55)' : 'rgba(255,255,255,0.65)');
      } else {
        // 敞篷彩色观光车厢（最多坐 2 只乐园小动物挥手兜风！）
        const cc = carCols[(ci - 1) % carCols.length];
        rRect(ctx, -22, -14, 44, 28, 7, cc, '#4f2a10', 2.5);
        rRect(ctx, -17, -10, 34, 20, 4, '#fffdf5cc');
        const pA = pets[(ci - 1) * 2];
        const pB = pets[(ci - 1) * 2 + 1];
        if (pA) txt(ctx, pA.icon, -8, 1 + Math.sin(nowSec * 8 + ci) * 1.5, 16, '#fff', '');
        if (pB) txt(ctx, pB.icon, 9, 1 + Math.cos(nowSec * 8 + ci) * 1.5, 16, '#fff', '');
      }
      ctx.restore();
    }
  }

  // 🌸 绘制所有已摆放的大岛可互动场景设施（支持同款任意重复摆放、自选坐标 + 拆除模式红标半价退钱！）
  function drawSingleDecor(ctx, d, fxKey, nowSec) {
    const id = d.id;
    const boost = decorFx[fxKey] || 0;
    if (id === 'sunflowers') {
      rRect(ctx, d.x - 62, d.y - 26, 124, 52, 14, '#a1620755', '#92400e', 2.5);
      for (let i = -2; i <= 2; i++) {
        const sw = Math.sin(nowSec * (boost > 0 ? 11 : 3) + i) * (boost > 0 ? 7 : 3);
        txt(ctx, '🌻', d.x + i * 24 + sw, d.y - 4 + (i % 2) * 10, 24, '#fff', '');
      }
      if (boost > 0) txt(ctx, '🦋', d.x + Math.sin(nowSec * 8) * 44, d.y - 28, 20, '#fff', '');
    } else if (id === 'sakura') {
      for (const [sx, sy] of [[d.x - 45, d.y], [d.x + 45, d.y]]) {
        rRect(ctx, sx - 6, sy - 6, 12, 28, 3, '#7c4a26');
        circ(ctx, sx, sy - 16, 26, '#f9a8d4', '#db2777', 2);
        circ(ctx, sx - 12, sy - 24, 16, '#fbcfe8');
      }
      const cnt = boost > 0 ? 14 : 6;
      for (let i = 0; i < cnt; i++) {
        const pp = (nowSec * (boost > 0 ? 0.95 : 0.45) + i * 0.13) % 1;
        circ(ctx, d.x - 58 + (i % 7) * 20 + Math.sin(pp * 7) * 18, d.y - 32 + pp * 78, 3.8, '#f472b6dd');
      }
    } else if (id === 'camp') {
      const lit = boost > 0;
      ctx.beginPath(); ctx.moveTo(d.x - 44, d.y + 22); ctx.lineTo(d.x, d.y - 34); ctx.lineTo(d.x + 44, d.y + 22); ctx.closePath();
      ctx.fillStyle = '#fb923c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d.x - 14, d.y + 22); ctx.lineTo(d.x, d.y - 8); ctx.lineTo(d.x + 14, d.y + 22); ctx.closePath();
      ctx.fillStyle = '#4f2a10'; ctx.fill();
      if (lit) circ(ctx, d.x + 56, d.y + 12, 24 + Math.sin(nowSec * 12) * 4, 'rgba(251, 146, 60, 0.35)');
      txt(ctx, '🔥', d.x + 56, d.y + 14 + Math.sin(nowSec * 10) * 2, lit ? 30 : 21, '#fff', '');
      if (lit) txt(ctx, '🍡', d.x + 74, d.y - 4 + Math.sin(nowSec * 7) * 3, 18, '#fff', '');
      for (let i = 0; i < 4; i++) circ(ctx, d.x - 24 + i * 16, d.y - 14, 3.5, ['#ffdf49', '#60efff', '#ff6b81', '#7dff8a'][(i + Math.floor(nowSec * 3)) % 4]);
    } else if (id === 'rainbow') {
      const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
      cols.forEach((col, i) => {
        ctx.beginPath(); ctx.arc(d.x, d.y + 24, 92 - i * 6, Math.PI, 0);
        ctx.strokeStyle = col + 'cc'; ctx.lineWidth = 6; ctx.stroke();
      });
      circ(ctx, d.x - 92, d.y + 22, 16, '#fffdf5');
      circ(ctx, d.x + 92, d.y + 22, 16, '#fffdf5');
      if (boost > 0) {
        for (let k = 0; k < 6; k++) txt(ctx, '✨', d.x - 65 + k * 26, d.y - 10 + ((nowSec * 70 + k * 19) % 46), 15, '#fde047', '');
      }
    } else if (id === 'carousel') {
      const spd = boost > 0 ? 5.2 : 1.8;
      circ(ctx, d.x, d.y + 18, 42, '#fef08a88', '#d97706', 3);
      ctx.beginPath(); ctx.moveTo(d.x - 46, d.y - 14); ctx.lineTo(d.x, d.y - 52); ctx.lineTo(d.x + 46, d.y - 14); ctx.closePath();
      ctx.fillStyle = '#ec4899'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = nowSec * spd + (i * Math.PI * 2) / 3;
        txt(ctx, '🎠', d.x + Math.cos(a) * 26, d.y + 4 + Math.sin(a) * 8, 20, '#fff', '');
      }
    } else if (id === 'balloon') {
      const lift = boost > 0 ? Math.sin((boost / 3.5) * Math.PI) * 68 : 0;
      const bx = d.x + Math.sin(nowSec * 0.7) * 34;
      const by = d.y - 24 - lift + Math.cos(nowSec * 1.1) * 14;
      circ(ctx, bx, d.y + 34, 24, '#244e4722');
      rRect(ctx, bx - 12, by + 34, 24, 16, 4, '#9a5828', '#4f2a10', 2);
      if (lift > 4) txt(ctx, getCompanion().icon, bx, by + 30, 17, '#fff', '');
      ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx - 7, by + 34); ctx.lineTo(bx - 12, by + 16); ctx.moveTo(bx + 7, by + 34); ctx.lineTo(bx + 12, by + 16); ctx.stroke();
      circ(ctx, bx, by, 28, '#f43f5e', '#4f2a10', 2.8);
      circ(ctx, bx, by, 16, '#fbbf24');
      circ(ctx, bx, by, 7, '#38bdf8');
    } else if (id === 'slide') {
      rRect(ctx, d.x - 42, d.y - 28, 12, 54, 4, '#b45309', '#4f2a10', 2);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(d.x - 32, d.y - 24); ctx.quadraticCurveTo(d.x, d.y + 18, d.x + 42, d.y + 22); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(d.x - 32, d.y - 24); ctx.quadraticCurveTo(d.x, d.y + 18, d.x + 42, d.y + 22); ctx.stroke();
      if (boost > 0) {
        const k = 1 - boost / 1.4;
        txt(ctx, getCompanion().icon, d.x - 32 + k * 74, d.y - 24 + k * k * 46 - 10, 24, '#fff', '');
      }
      txt(ctx, '🎢 滑梯', d.x, d.y + 38, 11.5, '#fff', '#4f2a10');
    } else if (id === 'trampoline') {
      const dip = boost > 0 ? Math.sin(nowSec * 18) * 4 : 0;
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(d.x, d.y + 8 + dip * 0.4, 44, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.ellipse(d.x, d.y + 6 + dip, 32, 12, 0, 0, Math.PI * 2); ctx.fill();
      if (boost > 0) txt(ctx, getCompanion().icon, d.x, d.y - 12 - Math.abs(Math.sin(nowSec * 9)) * 46, 26, '#fff', '');
      txt(ctx, '🎪 蹦蹦床', d.x, d.y + 36, 11.5, '#fff', '#4f2a10');
    } else if (id === 'duckboat') {
      const ang = nowSec * (boost > 0 ? 1.8 : 0.45);
      const bx = d.x + Math.cos(ang) * 46;
      const by = d.y + Math.sin(ang) * 20;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, by + 10, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
      rRect(ctx, bx - 22, by - 4, 44, 18, 9, '#fde047', '#4f2a10', 2.4);
      txt(ctx, '🦆', bx - 10, by - 10, 22, '#fff', '');
      if (boost > 0) txt(ctx, getCompanion().icon, bx + 8, by - 10, 18, '#fff', '');
    } else if (id === 'icecream') {
      const hop = boost > 0 ? Math.abs(Math.sin(nowSec * 12)) * 5 : 0;
      rRect(ctx, d.x - 32, d.y - 14 - hop, 64, 34, 8, '#fdf2f8', '#4f2a10', 2.6);
      rRect(ctx, d.x - 36, d.y - 26 - hop, 72, 14, 6, '#ec4899', '#4f2a10', 2.4);
      circ(ctx, d.x - 18, d.y + 22, 9, '#334155', '#4f2a10', 2);
      circ(ctx, d.x + 18, d.y + 22, 9, '#334155', '#4f2a10', 2);
      txt(ctx, '🍦', d.x, d.y - 2 - hop, 24, '#fff', '');
      txt(ctx, '🍦 冰淇淋车', d.x, d.y + 40, 11.5, '#fff', '#4f2a10');
    } else if (id === 'fireworks') {
      rRect(ctx, d.x - 24, d.y - 6, 48, 28, 8, '#dc2626', '#4f2a10', 2.6);
      rRect(ctx, d.x - 16, d.y - 22, 10, 20, 3, '#fde047', '#4f2a10', 2);
      rRect(ctx, d.x + 6, d.y - 22, 10, 20, 3, '#38bdf8', '#4f2a10', 2);
      txt(ctx, '🎆 放烟花', d.x, d.y + 34, 11.5, '#fff', '#4f2a10');
    } else if (id === 'wishtree') {
      const sh = boost > 0 ? Math.sin(nowSec * 24) * 5 : 0;
      rRect(ctx, d.x - 10, d.y - 6, 20, 38, 6, '#7c4a26', '#4f2a10', 2.4);
      circ(ctx, d.x + sh, d.y - 28, 36, '#fde047', '#b45309', 2.8);
      circ(ctx, d.x - 20 + sh, d.y - 16, 22, '#fef08a', '#b45309', 2);
      circ(ctx, d.x + 20 + sh, d.y - 16, 22, '#fef08a', '#b45309', 2);
      txt(ctx, '✨', d.x + sh, d.y - 30, 24, '#fff', '');
      txt(ctx, '✨ 许愿树', d.x, d.y + 42, 11.5, '#fff', '#4f2a10');
    } else if (id === 'stage') {
      // 🎸 彩虹舞台音箱
      const bnc = boost > 0 ? Math.sin(nowSec * 18) * 3 : 0;
      rRect(ctx, d.x - 42, d.y - 26 - bnc, 84, 52, 12, '#7c3aed', '#4f2a10', 3);
      circ(ctx, d.x - 20, d.y - bnc, 13, '#1e293b', '#fde047', 2.4);
      circ(ctx, d.x + 20, d.y - bnc, 13, '#1e293b', '#38bdf8', 2.4);
      txt(ctx, '🎸', d.x, d.y - 32 - bnc, 22, '#fff', '');
      txt(ctx, '🎸 彩虹舞台', d.x, d.y + 40, 11.5, '#fff', '#4f2a10');
    } else if (id === 'mushroom') {
      // 🍄 发光蘑菇屋
      rRect(ctx, d.x - 22, d.y - 6, 44, 34, 8, '#fffbeb', '#4f2a10', 2.6);
      rRect(ctx, d.x - 9, d.y + 6, 18, 22, 6, '#92400e', '#4f2a10', 2);
      ctx.fillStyle = boost > 0 ? '#f43f5e' : '#ef4444'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(d.x, d.y - 4, 36, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const [mx, my] of [[-16, -20], [0, -28], [16, -18]]) circ(ctx, d.x + mx, d.y + my, 6, '#fef08a');
      txt(ctx, '🍄 蘑菇屋', d.x, d.y + 42, 11.5, '#fff', '#4f2a10');
    } else if (id === 'teahouse') {
      // 🍵 樱花茶屋
      rRect(ctx, d.x - 32, d.y - 12, 64, 40, 8, '#fff1f2', '#4f2a10', 2.6);
      ctx.fillStyle = '#db2777'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(d.x - 46, d.y - 10); ctx.lineTo(d.x, d.y - 42); ctx.lineTo(d.x + 46, d.y - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      txt(ctx, '🍵', d.x, d.y + 8, 22, '#fff', '');
      txt(ctx, '🍵 樱花茶屋', d.x, d.y + 42, 11.5, '#fff', '#4f2a10');
    } else if (id === 'goldfount') {
      // ⛲ 黄金许愿泉
      circ(ctx, d.x, d.y + 6, 40, '#fde047', '#b45309', 3.2);
      circ(ctx, d.x, d.y + 6, 30, '#38bdf8', '#fef08a', 2.4);
      const spH = 18 + Math.sin(nowSec * 9) * 5 + (boost > 0 ? 12 : 0);
      rRect(ctx, d.x - 6, d.y - spH, 12, spH + 10, 6, '#fef08a', '#f59e0b', 2);
      txt(ctx, '✨', d.x, d.y - spH - 8, 20, '#fde047', '');
      txt(ctx, '⛲ 黄金喷泉', d.x, d.y + 52, 11.5, '#fff', '#4f2a10');
    } else if (id === 'mechadino') {
      // 🦖 机械恐龙雕像
      rRect(ctx, d.x - 36, d.y + 20, 72, 16, 6, '#64748b', '#4f2a10', 2.6);
      txt(ctx, '🦖', d.x, d.y - 6 + (boost > 0 ? Math.sin(nowSec * 18) * 6 : 0), 46, '#fff', '');
      if (boost > 0) txt(ctx, '🔥', d.x + 28, d.y - 22, 22, '#fff', '');
      txt(ctx, '🦖 机械恐龙', d.x, d.y + 48, 11.5, '#fff', '#4f2a10');
    } else if (id === 'castle') {
      // 🏰 水晶梦幻城堡
      rRect(ctx, d.x - 42, d.y - 24, 84, 58, 10, '#f0f9ff', '#0284c7', 3);
      for (const tx of [-38, 0, 38]) {
        rRect(ctx, d.x + tx - 12, d.y - 48, 24, 42, 4, '#e0f2fe', '#0284c7', 2.4);
        ctx.fillStyle = tx === 0 ? '#ec4899' : '#38bdf8'; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(d.x + tx - 15, d.y - 46); ctx.lineTo(d.x + tx, d.y - 72); ctx.lineTo(d.x + tx + 15, d.y - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      rRect(ctx, d.x - 12, d.y + 8, 24, 26, 10, '#7c3aed', '#fde047', 2.2);
      txt(ctx, '🏰 水晶城堡', d.x, d.y + 48, 12, '#fff', '#4f2a10');
    } else if (id === 'coaster') {
      // 🎢 过山车乐园塔
      ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(d.x, d.y - 12, 32, 0, Math.PI * 2); ctx.stroke();
      const ang = nowSec * (boost > 0 ? 7 : 2.5);
      circ(ctx, d.x + Math.cos(ang) * 32, d.y - 12 + Math.sin(ang) * 32, 8, '#fde047', '#4f2a10', 2);
      rRect(ctx, d.x - 42, d.y + 18, 84, 14, 5, '#6b3b16', '#4f2a10', 2.4);
      txt(ctx, '🎢 过山车塔', d.x, d.y + 44, 11.5, '#fff', '#4f2a10');
    } else if (id === 'rocket') {
      // 🚀 太空火箭发射塔
      const lift = boost > 0 ? Math.sin(Math.min(1, (2.6 - boost) / 1.3) * Math.PI) * 75 : 0;
      rRect(ctx, d.x - 36, d.y + 18, 72, 16, 6, '#475569', '#1e293b', 2.6);
      rRect(ctx, d.x - 26, d.y - 42, 10, 62, 3, '#ef4444', '#4f2a10', 2);
      if (lift > 6) txt(ctx, '🔥', d.x + 6, d.y + 10 - lift * 0.6, 26, '#fff', '');
      txt(ctx, '🚀', d.x + 6, d.y - 14 - lift, 44, '#fff', '');
      txt(ctx, '🚀 火箭塔', d.x, d.y + 46, 11.5, '#fff', '#4f2a10');
    } else if (id === 'treehouse') {
      // 🌳 精灵树屋（翠绿大树冠 + 木质红顶小树屋 + 晃悠小秋千 + 发光萤火虫！）
      const sway = Math.sin(nowSec * (boost > 0 ? 9 : 2.6)) * (boost > 0 ? 5 : 2);
      rRect(ctx, d.x - 13, d.y - 4, 26, 36, 6, '#92400e', '#451a03', 2.6);
      circ(ctx, d.x - 24, d.y - 24, 23, '#22c55e', '#14532d', 2.4);
      circ(ctx, d.x + 24, d.y - 24, 23, '#22c55e', '#14532d', 2.4);
      circ(ctx, d.x, d.y - 36, 27, '#4ade80', '#14532d', 2.5);
      // 树冠里的小木屋与红尖顶
      rRect(ctx, d.x - 18, d.y - 36, 36, 24, 5, '#f59e0b', '#78350f', 2.4);
      ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(d.x - 23, d.y - 35); ctx.lineTo(d.x, d.y - 54); ctx.lineTo(d.x + 23, d.y - 35); ctx.closePath(); ctx.fill(); ctx.stroke();
      circ(ctx, d.x, d.y - 24, 6.5, '#fef08a', '#78350f', 1.8);
      // 右侧小秋千
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(d.x + 28, d.y - 8); ctx.lineTo(d.x + 28 + sway, d.y + 16); ctx.stroke();
      rRect(ctx, d.x + 20 + sway, d.y + 14, 16, 5, 2, '#fbbf24', '#78350f', 1.6);
      // 闪烁萤火虫
      for (let f = 0; f < 3; f++) {
        const fx = d.x + Math.cos(nowSec * 2 + f * 2.1) * 34;
        const fy = d.y - 28 + Math.sin(nowSec * 2.7 + f * 1.7) * 18;
        circ(ctx, fx, fy, 3.2, '#fef08a', '#ca8a04', 1);
      }
      txt(ctx, '🌳 精灵树屋', d.x, d.y + 46, 11.5, '#fff', '#14532d');
    } else if (isMonumentDecor(id)) {
      drawMonumentDecor(ctx, id, d, nowSec, boost);
    }

    if (removeDecorMode && selectedDecorUid === fxKey && !dragDecor) {
      const refund = decorRefundAmount(id);
      const pulse = Math.sin(nowSec * 8) * 2;
      rRect(ctx, d.x - 52, d.y - 58 + pulse, 104, 26, 13, '#dc2626', '#fffdf6', 2.4);
      txt(ctx, `🗑️ 回收 +${money(refund)}`, d.x, d.y - 45 + pulse, 11.5, '#fff', '');
    }
  }

  function drawMonumentCrown(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-5, -1);
    ctx.lineTo(0, -11);
    ctx.lineTo(5, -1);
    ctx.lineTo(14, -7);
    ctx.lineTo(12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    circ(ctx, 0, -2, 2.6, '#ef4444', '#7f1d1d', 1);
    circ(ctx, -8, 0, 2, '#38bdf8', '#0c4a6e', 1);
    circ(ctx, 8, 0, 2, '#38bdf8', '#0c4a6e', 1);
    ctx.restore();
  }

  // ✨ 纪念碑底座豪华刻名铭牌（直接把霸气雕像大名镌刻在正面，彻底去掉丑丑的 #1/#2）
  function drawMonumentPlaque(ctx, x, y, title, bg, border, textCol = '#fef08a') {
    rRect(ctx, x - 34, y + 6, 68, 17, 6, bg, border, 2);
    // 左右鎏金小铆钉装饰
    circ(ctx, x - 29, y + 14.5, 1.8, border, '', 0);
    circ(ctx, x + 29, y + 14.5, 1.8, border, '', 0);
    txt(ctx, title, x, y + 15, 11.2, textCol, '');
  }

  // ✨ 纪念碑常驻 SSR 级光环波纹 + 持续升腾能量微粒 + 钻石四角星芒特效
  function drawMonumentAuraFx(ctx, x, y, nowSec, boost, colMain, colSub, phase = 0) {
    ctx.save();
    // 1) 底座持续向外扩散的柔光脉冲波纹
    for (let w = 0; w < 2; w++) {
      const prog = ((nowSec * 0.55 + w * 0.5 + phase) % 1);
      const rx = 38 + prog * (boost > 0 ? 36 : 24);
      const ry = 13 + prog * (boost > 0 ? 12 : 8);
      ctx.globalAlpha = (1 - prog) * (boost > 0 ? 0.72 : 0.45);
      ctx.strokeStyle = w === 0 ? colMain : colSub;
      ctx.lineWidth = 2.4 - prog * 1.2;
      ctx.beginPath();
      ctx.ellipse(x, y + 22, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 2) 7 颗持续升腾闪烁的专属能量微粒
    for (let i = 0; i < 7; i++) {
      const p = ((nowSec * (0.42 + (i % 3) * 0.08) + i * 0.143 + phase) % 1);
      const px = x + Math.sin(nowSec * 1.9 + i * 2.1) * (24 + (i % 3) * 10);
      const py = y + 12 - p * 84;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? colMain : colSub;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 + Math.sin(p * Math.PI) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 3) 4 颗此起彼伏闪烁的四角钻石星芒（✦）
    const stars = [[-36, -34], [38, -28], [-28, -56], [30, -54]];
    stars.forEach(([ox, oy], idx) => {
      const tw = Math.pow(Math.max(0, Math.sin(nowSec * 3.4 + idx * 1.55 + phase * 6)), 3);
      if (tw < 0.08) return;
      const r = (4.5 + tw * 5.5) * (boost > 0 ? 1.25 : 1);
      ctx.globalAlpha = 0.25 + tw * 0.75;
      ctx.fillStyle = idx % 2 === 0 ? '#fffdf6' : colMain;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy - r);
      ctx.quadraticCurveTo(x + ox, y + oy, x + ox + r, y + oy);
      ctx.quadraticCurveTo(x + ox, y + oy, x + ox, y + oy + r);
      ctx.quadraticCurveTo(x + ox, y + oy, x + ox - r, y + oy);
      ctx.quadraticCurveTo(x + ox, y + oy, x + ox, y + oy - r);
      ctx.fill();
    });
    ctx.restore();
  }

  // 🏛️ 6 档钞票传奇纪念碑高精细立体雕塑绘制（50 / 100 / 200 / 300 / 500 / 1000 元）
  function drawMonumentDecor(ctx, id, d, nowSec, boost) {
    const x = d.x;
    const y = d.y;
    const hop = boost > 0 ? Math.sin(Math.min(1, boost / 2.2) * Math.PI * 3) * 8 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 4.5);

    if (id === 'monument_dragon') {
      // 🐉 50元 · 翡翠飞龙浮空碑
      const grad = ctx.createRadialGradient(x, y - 20, 6, x, y - 20, 56);
      grad.addColorStop(0, `rgba(52, 211, 153, ${0.42 + pulse * 0.2})`);
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y - 20, 56, 0, Math.PI * 2); ctx.fill();
      // 翡翠双层玉石祭坛 + 正面刻名铭牌
      rRect(ctx, x - 44, y + 15, 88, 18, 7, '#065f46', '#022c22', 2.6);
      rRect(ctx, x - 36, y + 2, 72, 16, 6, '#10b981', '#064e3b', 2.2);
      drawMonumentPlaque(ctx, x, y, '翡翠飞龙', '#047857', '#fde047', '#ecfdf5');
      // 悬浮灵气玉环 + 4 颗翡翠灵珠
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x, y - 16 - hop * 0.5, 34, 10, Math.sin(nowSec * 1.4) * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = nowSec * 2.4 + (i * Math.PI) / 2;
        circ(ctx, x + Math.cos(a) * 34, y - 16 - hop * 0.5 + Math.sin(a) * 10, 4.2, '#6ee7b7', '#065f46', 1.4);
      }
      ctx.restore();
      // S 型悬浮翡翠机械飞龙 + 展翅金翠龙翼
      const fy = y - 24 - Math.sin(nowSec * 3.2) * 5 - hop;
      const flap = Math.sin(nowSec * 5.2) * 5;
      ctx.fillStyle = '#34d399'; ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, fy - 4);
      ctx.quadraticCurveTo(x + 8, fy - 34 + flap, x + 28, fy - 24 + flap);
      ctx.quadraticCurveTo(x + 14, fy - 8, x - 2, fy + 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let s = 6; s >= 0; s--) {
        const t = s / 6;
        const sx = x - 24 + t * 44;
        const sy = fy + Math.sin(nowSec * 5 + s * 0.9) * 7 + (s === 0 ? -4 : 0);
        const rad = 6 + (1 - t) * 5;
        circ(ctx, sx, sy, rad, s % 2 === 0 ? '#10b981' : '#34d399', '#064e3b', 1.9);
        if (s % 2 === 0) circ(ctx, sx, sy - rad * 0.65, 2.5, '#fde047', '#92400e', 1);
      }
      circ(ctx, x - 25, fy - 4, 11, '#059669', '#022c22', 2.3);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(x - 29, fy - 13); ctx.lineTo(x - 35, fy - 24);
      ctx.moveTo(x - 20, fy - 13); ctx.lineTo(x - 17, fy - 24); ctx.stroke();
      circ(ctx, x - 28, fy - 5, 2.8, '#fef08a', '#78350f', 1);
      circ(ctx, x - 41, fy - 6 + Math.sin(nowSec * 6) * 2.5, 6, '#fde047', '#b45309', 1.7);
      drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#34d399', '#fde047', 0.1);
      return;
    }

    if (id === 'monument') {
      // 👑 100元 · 黄金坦克纪念碑
      ctx.save();
      ctx.translate(x, y - 20);
      ctx.rotate(nowSec * 0.65);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = `rgba(253, 224, 71, ${0.22 + pulse * 0.14})`;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(-7, -50 - (boost > 0 ? 12 : 0)); ctx.lineTo(7, -50 - (boost > 0 ? 12 : 0));
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      circ(ctx, x, y - 16, 46 + (boost > 0 ? 10 : 0), `rgba(253, 224, 71, ${0.22 + pulse * 0.14})`, '#fde047', 2.4);
      rRect(ctx, x - 44, y + 15, 88, 18, 6, '#e2e8f0', '#475569', 2.6);
      rRect(ctx, x - 36, y + 1, 72, 16, 5, '#f8fafc', '#64748b', 2.2);
      drawMonumentPlaque(ctx, x, y, '黄金坦克', '#b45309', '#fde047', '#fef08a');
      const ty = y - hop;
      rRect(ctx, x - 27, ty - 7, 54, 11, 5, '#92400e', '#451a03', 2.2);
      for (let w = -18; w <= 18; w += 12) circ(ctx, x + w, ty - 1.5, 3.6, '#fde047', '#78350f', 1.2);
      rRect(ctx, x - 24, ty - 21, 48, 17, 7, '#f59e0b', '#78350f', 2.5);
      rRect(ctx, x - 18, ty - 18, 36, 4, 2, '#fef08a', '', 0);
      circ(ctx, x, ty - 25, 13.5, '#fde047', '#78350f', 2.4);
      rRect(ctx, x + 7, ty - 29, 25, 7.5, 3, '#fbbf24', '#78350f', 2.1);
      rRect(ctx, x + 28, ty - 30.5, 6, 10.5, 2, '#f59e0b', '#78350f', 1.8);
      drawMonumentCrown(ctx, x, ty - 44 - Math.sin(nowSec * 3.5) * 2.5, 1.05);
      drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#fde047', '#fb923c', 0.25);
      return;
    }

    if (id === 'monument_lion') {
      // 🔥 200元 · 烈焰双翼狮碑
      const wingSpan = 1 + Math.sin(nowSec * 4) * 0.08 + (boost > 0 ? 0.18 : 0);
      const ly = y - 22 - hop;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(x + dir * 16, ly + 4);
        ctx.scale(dir * wingSpan, wingSpan);
        for (let f = 0; f < 3; f++) {
          ctx.fillStyle = f === 0 ? '#f97316' : f === 1 ? '#fbbf24' : '#fef08a';
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, f * 5 - 4);
          ctx.quadraticCurveTo(22, -26 + f * 9, 36 - f * 4, -12 + f * 10);
          ctx.quadraticCurveTo(18, 2 + f * 7, 0, 8 + f * 4);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      rRect(ctx, x - 46, y + 15, 92, 18, 7, '#7f1d1d', '#450a0a', 2.6);
      rRect(ctx, x - 36, y + 1, 72, 16, 6, '#dc2626', '#7f1d1d', 2.2);
      drawMonumentPlaque(ctx, x, y, '烈焰狮王', '#9a3412', '#fde047', '#fef08a');
      for (const dir of [-1, 1]) {
        const tx = x + dir * 36;
        rRect(ctx, tx - 5, y - 8, 10, 24, 3, '#b45309', '#451a03', 2);
        const fh = 12 + Math.sin(nowSec * 12 + dir) * 4 + (boost > 0 ? 10 : 0);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.ellipse(tx, y - 14 - fh * 0.3, 8, fh * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(tx, y - 12 - fh * 0.15, 4.5, fh * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save();
      ctx.translate(x, ly);
      ctx.fillStyle = '#ea580c'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const r = i % 2 === 0 ? 25 : 18;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      circ(ctx, 0, 0, 15.5, '#fbbf24', '#78350f', 2.2);
      circ(ctx, -6, -3, 2.7, '#ef4444', '#450a0a', 1);
      circ(ctx, 6, -3, 2.7, '#ef4444', '#450a0a', 1);
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(4, 3); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
      drawMonumentCrown(ctx, x, ly - 26, 1.05);
      drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#fb923c', '#fde047', 0.4);
      return;
    }

    if (id === 'monument_mouse') {
      // 🐭 300元 · 黄金鼠王纪念碑
      const my = y - 16 - hop;
      const gHalo = ctx.createRadialGradient(x, my - 8, 8, x, my - 8, 58);
      gHalo.addColorStop(0, `rgba(254, 240, 138, ${0.55 + pulse * 0.22})`);
      gHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = gHalo;
      ctx.beginPath(); ctx.arc(x, my - 8, 58, 0, Math.PI * 2); ctx.fill();
      rRect(ctx, x - 46, y + 15, 92, 18, 7, '#991b1b', '#450a0a', 2.6);
      rRect(ctx, x - 36, y + 1, 72, 16, 6, '#f59e0b', '#78350f', 2.4);
      drawMonumentPlaque(ctx, x, y, '黄金鼠王', '#b91c1c', '#fde047', '#fef08a');
      for (const [cx, cy] of [[-36, 3], [-29, 0], [-39, 9], [36, 3], [29, 0], [39, 9]]) {
        circ(ctx, x + cx, y + cy, 4.6, '#fde047', '#b45309', 1.4);
      }
      ctx.save();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 14, my + 8);
      ctx.bezierCurveTo(x + 34, my + 6, x + 38, my - 10 + Math.sin(nowSec * 5) * 4, x + 28, my - 16 + Math.sin(nowSec * 5) * 4);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      circ(ctx, x, my + 4, 17, '#f59e0b', '#78350f', 2.4);
      circ(ctx, x, my + 6, 11, '#fde047', '', 0);
      circ(ctx, x - 16, my - 25, 11, '#fbbf24', '#78350f', 2.3);
      circ(ctx, x - 16, my - 25, 6.2, '#fda4af', '#be123c', 1.2);
      circ(ctx, x + 16, my - 25, 11, '#fbbf24', '#78350f', 2.3);
      circ(ctx, x + 16, my - 25, 6.2, '#fda4af', '#be123c', 1.2);
      circ(ctx, x, my - 14, 15, '#fde047', '#78350f', 2.4);
      circ(ctx, x - 5.5, my - 16, 2.7, '#1e293b', '', 0);
      circ(ctx, x + 5.5, my - 16, 2.7, '#1e293b', '', 0);
      circ(ctx, x - 6.3, my - 17, 1, '#ffffff', '', 0);
      circ(ctx, x + 4.7, my - 17, 1, '#ffffff', '', 0);
      circ(ctx, x, my - 10.5, 3, '#f43f5e', '#881337', 1);
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.5;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + dir * 7, my - 11); ctx.lineTo(x + dir * 18, my - 13);
        ctx.moveTo(x + dir * 7, my - 9);  ctx.lineTo(x + dir * 18, my - 8);
        ctx.stroke();
      }
      ctx.save();
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x - 13, my + 12); ctx.lineTo(x + 14, my + 12);
      ctx.lineTo(x + 9, my - 2); ctx.lineTo(x - 11, my + 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      circ(ctx, x - 3, my + 6, 2.4, '#b45309', '', 0);
      circ(ctx, x + 5, my + 8, 1.9, '#b45309', '', 0);
      circ(ctx, x + 3, my + 2, 1.6, '#b45309', '', 0);
      ctx.restore();
      circ(ctx, x - 12, my + 5, 4.2, '#fde047', '#78350f', 1.6);
      circ(ctx, x + 12, my + 5, 4.2, '#fde047', '#78350f', 1.6);
      drawMonumentCrown(ctx, x, my - 33 - Math.sin(nowSec * 3.8) * 2, 1.05);
      for (let i = 0; i < 3; i++) {
        const a = nowSec * 2.1 + (i * Math.PI * 2) / 3;
        const ix = x + Math.cos(a) * 40;
        const iy = my - 10 + Math.sin(a) * 14;
        ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(ix, iy, 6.5, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        circ(ctx, ix, iy - 2.4, 2.6, '#fef08a', '#b45309', 1);
      }
      drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#fde047', '#f43f5e', 0.55);
      return;
    }

    if (id === 'monument_mecha') {
      // ⚡ 500元 · 紫晶雷霆机甲碑
      const my = y - 22 - Math.sin(nowSec * 3.5) * 4 - hop;
      const gHalo = ctx.createRadialGradient(x, my, 8, x, my, 60);
      gHalo.addColorStop(0, `rgba(192, 132, 252, ${0.5 + pulse * 0.2})`);
      gHalo.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = gHalo;
      ctx.beginPath(); ctx.arc(x, my, 60, 0, Math.PI * 2); ctx.fill();
      rRect(ctx, x - 48, y + 15, 96, 18, 7, '#1e1b4b', '#0f172a', 2.8);
      rRect(ctx, x - 36, y + 1, 72, 16, 6, '#581c87', '#312e81', 2.4);
      ctx.save();
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, my + 4, 42, 13, nowSec * 1.1, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, my + 4, 38, 12, -nowSec * 1.4, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(x - 10, my + 16); ctx.lineTo(x + 10, my + 16); ctx.lineTo(x, my + 27 + pulse * 4); ctx.closePath(); ctx.fill();
      drawMonumentPlaque(ctx, x, y, '雷霆机甲', '#6b21a8', '#fde047', '#f3e8ff');
      rRect(ctx, x - 26, my - 10, 12, 16, 4, '#6b21a8', '#1e1b4b', 2);
      rRect(ctx, x + 14, my - 10, 12, 16, 4, '#6b21a8', '#1e1b4b', 2);
      rRect(ctx, x - 25, my - 18, 6, 10, 2, '#f43f5e', '#4c0519', 1.6);
      rRect(ctx, x + 19, my - 18, 6, 10, 2, '#38bdf8', '#082f49', 1.6);
      rRect(ctx, x - 16, my - 12, 32, 28, 7, '#7e22ce', '#1e1b4b', 2.4);
      ctx.fillStyle = '#e879f9'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x, my - 6); ctx.lineTo(x + 7, my + 2); ctx.lineTo(x, my + 10); ctx.lineTo(x - 7, my + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, x - 11, my - 29, 22, 17, 6, '#9333ea', '#1e1b4b', 2.2);
      rRect(ctx, x - 8, my - 22, 16, 5, 2, '#38bdf8', '#0c4a6e', 1.2);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 14, my - 37); ctx.lineTo(x, my - 28); ctx.lineTo(x + 14, my - 37); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
      for (const dir of [-1, 1]) {
        const j = Math.sin(nowSec * 28 + dir * 3) * 5;
        ctx.beginPath();
        ctx.moveTo(x + dir * 30, my - 20);
        ctx.lineTo(x + dir * 38 + j, my - 4);
        ctx.lineTo(x + dir * 28 - j, my + 8);
        ctx.lineTo(x + dir * 36, my + 18);
        ctx.stroke();
      }
      drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#c084fc', '#38bdf8', 0.7);
      return;
    }

    // 🌌 1000元 · 银河宇宙神殿碑
    const gy = y - 26 - hop;
    const hue = (nowSec * 45) % 360;
    const beamG = ctx.createLinearGradient(x, y + 12, x, gy - 72);
    beamG.addColorStop(0, `hsla(${hue}, 95%, 65%, 0.55)`);
    beamG.addColorStop(0.5, `hsla(${(hue + 80) % 360}, 95%, 68%, 0.35)`);
    beamG.addColorStop(1, `hsla(${(hue + 160) % 360}, 95%, 72%, 0)`);
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 10); ctx.lineTo(x - 42, gy - 72);
    ctx.lineTo(x + 42, gy - 72); ctx.lineTo(x + 24, y + 10);
    ctx.closePath(); ctx.fill();
    rRect(ctx, x - 50, y + 15, 100, 19, 8, '#1e293b', '#0f172a', 2.8);
    rRect(ctx, x - 40, y + 1, 80, 16, 7, '#f8fafc', '#d97706', 2.5);
    drawMonumentPlaque(ctx, x, y, '银河神殿', '#0f172a', '#fde047', '#fef08a');
    ctx.save();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(x, gy, 48, 15, -0.26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `hsla(${(hue + 120) % 360}, 95%, 72%, 0.9)`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(x, gy, 40, 13, 0.32, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(x, gy - Math.sin(nowSec * 3) * 4);
    ctx.fillStyle = `hsl(${hue}, 92%, 72%)`;
    ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -21); ctx.lineTo(17, 0); ctx.lineTo(0, 21); ctx.lineTo(-17, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(8, 0); ctx.lineTo(0, 6); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    drawMonumentCrown(ctx, x, gy - 32 - Math.sin(nowSec * 3) * 4, 1.15);
    const planets = [
      { r: 48, ry: 15, spd: 1.6, off: 0,   col: '#38bdf8', sz: 5.5, ring: false },
      { r: 48, ry: 15, spd: 1.6, off: 2.1, col: '#fb923c', sz: 6.5, ring: true },
      { r: 40, ry: 13, spd: -2.2, off: 4.2, col: '#f472b6', sz: 4.8, ring: false },
    ];
    for (const pl of planets) {
      const a = nowSec * pl.spd + pl.off;
      const px = x + Math.cos(a) * pl.r;
      const py = gy + Math.sin(a) * pl.ry;
      if (pl.ring) {
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(px, py, 11, 3.6, -0.3, 0, Math.PI * 2); ctx.stroke();
      }
      circ(ctx, px, py, pl.sz, pl.col, '#fffdf6', 1.4);
    }
    drawMonumentAuraFx(ctx, x, y, nowSec, boost, '#38bdf8', '#fde047', 0.85);
  }

  function recycleDecorByUid(uid) {
    const list = ensurePlacedDecors();
    const idx = list.findIndex((it) => it.uid === uid);
    if (idx < 0) return false;
    const removed = list.splice(idx, 1)[0];
    const refund = decorRefundAmount(removed.id);
    save.placedDecors = list;
    save.cash += refund;
    if (selectedDecorUid === uid) selectedDecorUid = null;
    store();
    AUDIO.playCoinSlot();
    spawnConfetti(removed.x, removed.y, 22);
    spawnGlyph(removed.x, removed.y - 16, `♻️ 回收 +${money(refund)}`);
    notify(`🗑️ 已回收装饰，半价退回 ${money(refund)}！`);
    if (list.length === 0) removeDecorMode = false;
    updateBaseHeader();
    hud();
    return true;
  }

  function drawParkDecors(ctx, nowSec) {
    const list = ensurePlacedDecors();
    list.forEach((item, idx) => {
      if (dragDecor && dragDecor.item === item) return;
      if (removeDecorMode) {
        // 像 iPad 桌面整理一样微微左右摇晃 + 淡黄虚线框，一眼看懂能抓住拖动！
        const wig = Math.sin(nowSec * 13 + idx * 1.7) * 0.055;
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(wig);
        ctx.translate(-item.x, -item.y);
        ctx.save();
        ctx.setLineDash([6, 5]);
        circ(ctx, item.x, item.y + 4, 46, 'rgba(254, 240, 138, 0.14)', selectedDecorUid === item.uid ? '#f59e0b' : 'rgba(255,253,245,0.85)', 2.4);
        ctx.restore();
        drawSingleDecor(ctx, item, item.uid, nowSec);
        ctx.restore();
      } else {
        drawSingleDecor(ctx, item, item.uid, nowSec);
      }
    });
    if (dragDecor) {
      const it = dragDecor.item;
      const ok = dragDecor.valid;
      if (!dragDecor.overTrash) {
        circ(ctx, it.x, it.y + 8, 52, ok ? 'rgba(34, 197, 94, 0.24)' : 'rgba(239, 68, 68, 0.26)', ok ? '#16a34a' : '#dc2626', 3.5);
      }
      ctx.save();
      ctx.translate(0, -12);
      if (dragDecor.overTrash) { ctx.globalAlpha = 0.82; }
      drawSingleDecor(ctx, it, it.uid, nowSec);
      ctx.restore();
      if (!dragDecor.overTrash) {
        txt(ctx, ok ? '✅ 松手放这里' : (it.id === 'duckboat' ? '🦆 请拖进天鹅湖' : '🚫 避开建筑与湖面'), it.x, it.y + 62, 13, '#fff', ok ? '#166534' : '#991b1b');
      }
    }
  }

  // 🗑️ 拖拽装饰时自动在底部正中弹出的「开盖大回收桶」（拖进去松手即半价退钱！）
  function drawTrashBin(ctx, nowSec) {
    if (!dragDecor) return;
    const refund = decorRefundAmount(dragDecor.item.id);
    const hot = Boolean(dragDecor.overTrash);
    const cx = VW / 2, cy = VH - 66;
    const sc = hot ? 1.12 : 1.0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    // 底座醒目圆角胶囊
    rRect(ctx, -138, -44, 276, 86, 26, hot ? '#dc2626f2' : '#7c2d12eb', hot ? '#fef08a' : '#ffdf49', hot ? 4 : 3);
    // 左侧可爱实体带盖垃圾回收桶（拖近时盖子自动弹开！）
    ctx.save();
    ctx.translate(-88, 4);
    rRect(ctx, -18, -12, 36, 32, 6, hot ? '#fef08a' : '#f8fafc', '#4f2a10', 2.4);
    for (const gx of [-8, 0, 8]) {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, -5); ctx.lineTo(gx, 13); ctx.stroke();
    }
    // 桶盖（hot 时向上弹开！）
    ctx.save();
    ctx.translate(-18, -14);
    ctx.rotate(hot ? -0.58 : Math.sin(nowSec * 6) * 0.04);
    rRect(ctx, -3, -6, 42, 8, 4, hot ? '#fde047' : '#e2e8f0', '#4f2a10', 2.2);
    rRect(ctx, 12, -12, 12, 6, 3, '#f59e0b', '#4f2a10', 1.8);
    ctx.restore();
    ctx.restore();

    txt(ctx, hot ? '✨ 松手回收退钱！' : '拖到这里回收', 26, -10, 16, '#fffdf6', '');
    txt(ctx, `💰 半价退 +${money(refund)}`, 26, 16, 14.5, '#fef08a', '');
    ctx.restore();
  }

  // 🎡 点击任意已装扮的海岛场景设施 -> 立刻触发专属互动游玩效果 + 真人欢呼语音！
  const DECOR_VOICE = {
    fireworks: 'v-dec-fireworks', trampoline: 'v-dec-trampoline', slide: 'v-dec-slide',
    icecream: 'v-dec-icecream', duckboat: 'v-dec-duckboat', wishtree: 'v-dec-wishtree',
    camp: 'v-dec-camp', balloon: 'v-dec-balloon', carousel: 'v-dec-carousel',
    rainbow: 'v-dec-nature', sakura: 'v-dec-nature', sunflowers: 'v-dec-nature',
  };
  function interactParkDecor(d) {
    const fxKey = d.uid || d.id;
    decorFx[fxKey] = d.id === 'balloon' || d.id === 'duckboat' ? 3.5 : d.id === 'slide' ? 1.4 : 2.6;
    spawnRing(d.x, d.y, '#ffdf49');
    AUDIO.playVoice(DECOR_VOICE[d.id] || 'v-dec-nature', { cooldownMs: 2500 });
    if (d.id === 'fireworks') {
      AUDIO.playSfx('sfx-boom', 0.65);
      for (const [ox, oy, col] of [[-46, -95, '#ff6b6b'], [0, -125, '#fde047'], [48, -90, '#38bdf8']]) {
        spawnConfetti(d.x + ox, d.y + oy, 22);
        spawnRing(d.x + ox, d.y + oy, col);
      }
      for (const sp of sprites) {
        if (!sp.activity && Math.hypot(sp.x - d.x, sp.y - d.y) < 260) { sp.pose = 'cheer'; sp.poseTimer = 2.4; sp.wait = 2.4; }
      }
      spawnGlyph(d.x, d.y - 45, '🎆 烟花绽放!');
    } else if (d.id === 'carousel') {
      [0, 2, 4].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n].freq, 0.25), i * 110));
      spawnConfetti(d.x, d.y - 12, 16);
      spawnGlyph(d.x, d.y - 34, '🎠 音乐加速!');
    } else if (d.id === 'trampoline') {
      AUDIO.playSfx('sfx-bounce', 0.72);
      for (const s of sprites) {
        if (Math.hypot(s.x - d.x, s.y - d.y) < 160) { s.hop = 1.6; s.pose = 'cheer'; s.poseTimer = 2.0; s.wait = 2.0; }
      }
      spawnGlyph(d.x, d.y - 36, '🎪 跳好高!');
    } else if (d.id === 'slide') {
      AUDIO.playSfx('sfx-select', 0.8);
      spawnConfetti(d.x + 36, d.y + 18, 14);
      spawnGlyph(d.x, d.y - 26, '🎢 咻—滑下来啦!');
    } else if (d.id === 'icecream') {
      [4, 2, 0].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n].freq, 0.22), i * 95));
      for (const sp of sprites) {
        if (!sp.activity && Math.hypot(sp.x - d.x, sp.y - d.y) < 260) { sp.pose = 'eat'; sp.snack = '🍦'; sp.poseTimer = 2.8; sp.wait = 2.8; }
      }
      if (sprites[0]) rewardPetActivity(sprites[0], 'decor', true);
      spawnGlyph(d.x, d.y - 32, '🍦 请大家吃甜筒!');
    } else if (isMonumentDecor(d.id)) {
      const shows = {
        monument_dragon: { notes: [0, 2, 4, 7, 11], ring: '#34d399', confetti: 36, tag: '🐉 翡翠神龙腾空赐福!' },
        monument:        { notes: [0, 2, 4, 7, 9],  ring: '#fde047', confetti: 42, tag: '👑 黄金坦克传奇致敬!' },
        monument_lion:   { notes: [0, 4, 7, 9, 12], ring: '#f97316', confetti: 46, tag: '🔥 烈焰双翼圣火冲天!' },
        monument_mouse:  { notes: [2, 4, 7, 9, 11], ring: '#facc15', confetti: 52, tag: '🐭 黄金鼠王撒金奶酪元宝!' },
        monument_mecha:  { notes: [0, 3, 7, 10, 12], ring: '#c084fc', confetti: 56, tag: '⚡ 紫晶雷霆全岛充能!' },
        monument_galaxy: { notes: [0, 4, 7, 11, 14], ring: '#38bdf8', confetti: 68, tag: '🌌 千元银河神殿极光大秀!' },
      };
      const cfg = shows[d.id] || shows.monument;
      cfg.notes.forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n % MUSIC_NOTES.length].freq, 0.25), i * 80));
      spawnConfetti(d.x, d.y - 26, cfg.confetti);
      spawnRing(d.x, d.y - 12, cfg.ring);
      if (d.id === 'monument_galaxy' || d.id === 'monument_mecha' || d.id === 'monument_mouse') {
        setTimeout(() => spawnRing(d.x, d.y - 18, '#fde047'), 160);
      }
      // 周围小动物一起转向欢呼致敬（千元银河碑更是全岛欢呼！）
      const radius = d.id === 'monument_galaxy' ? 9999 : 340;
      for (const sp of sprites) {
        if (!sp.activity && Math.hypot(sp.x - d.x, sp.y - d.y) < radius) {
          sp.pose = 'cheer'; sp.poseTimer = 3.2; sp.wait = 3.2;
        }
      }
      spawnGlyph(d.x, d.y - 58, cfg.tag);
    } else if (d.id === 'rocket') {
      AUDIO.playSfx('sfx-boom', 0.8);
      spawnConfetti(d.x, d.y - 60, 32);
      spawnGlyph(d.x, d.y - 72, '🚀 3-2-1 点火升空!');
    } else if (d.id === 'castle' || d.id === 'goldfount') {
      [0, 2, 4, 7].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n].freq, 0.25), i * 95));
      spawnConfetti(d.x, d.y - 24, 28);
      spawnGlyph(d.x, d.y - 44, d.id === 'castle' ? '🏰 梦幻王室礼乐!' : '⛲ 黄金泉水闪耀!');
    } else if (d.id === 'mechadino' || d.id === 'coaster' || d.id === 'stage' || d.id === 'mushroom' || d.id === 'teahouse' || d.id === 'treehouse') {
      AUDIO.playSfx('sfx-win', 0.8);
      spawnConfetti(d.x, d.y - 18, 22);
      const tags = { mechadino: '🦖 机械恐龙吼叫!', coaster: '🎢 极速回环冲刺!', stage: '🎸 摇滚派对开唱!', mushroom: '🍄 精灵蘑菇发光!', teahouse: '🍵 樱花茶香四溢!', treehouse: '🌳 精灵树屋萤火虫飞舞!' };
      spawnGlyph(d.x, d.y - 36, tags[d.id] || '✨ 太棒啦!');
    } else if (d.id === 'wishtree') {
      AUDIO.playSfx('sfx-win', 0.78);
      spawnConfetti(d.x, d.y - 24, 22);
      if (wishTreeCd <= 0) {
        wishTreeCd = 20;
        parkCoins.push({ x: d.x + (Math.random() - 0.5) * 40, y: d.y + 24, value: 10, age: 0 });
        spawnGlyph(d.x, d.y - 36, '✨ 掉下幸运1角!');
      } else {
        spawnGlyph(d.x, d.y - 36, '✨ 金叶沙沙响!');
      }
    } else if (d.id === 'camp') {
      AUDIO.playSfx('sfx-select', 0.78);
      spawnConfetti(d.x + 56, d.y + 8, 12);
      spawnGlyph(d.x + 36, d.y - 24, '🔥 烤棉花糖真香!');
    } else if (d.id === 'balloon') {
      AUDIO.playSfx('sfx-win', 0.7);
      spawnGlyph(d.x, d.y - 54, '🎈 热气球升空啦!');
    } else if (d.id === 'duckboat') {
      AUDIO.playSpray(false);
      spawnGlyph(d.x, d.y - 22, '🛶 鸭子船开动咯!');
    } else if (d.id === 'rainbow') {
      [0, 1, 2, 3, 4].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n].freq, 0.18), i * 75));
      spawnConfetti(d.x, d.y - 20, 22);
      spawnGlyph(d.x, d.y - 42, '🌈 彩虹幸运雨!');
    } else if (d.id === 'sakura') {
      AUDIO.playSfx('sfx-select', 0.7);
      spawnConfetti(d.x, d.y - 10, 18);
      spawnGlyph(d.x, d.y - 32, '🌸 浪漫花瓣雨!');
    } else {
      AUDIO.playSfx('sfx-select', 0.7);
      spawnConfetti(d.x, d.y - 10, 14);
      spawnGlyph(d.x, d.y - 28, '🌻 蝴蝶采花蜜!');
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

  // 右上角悬浮三岛群岛小地图（显示主岛/东糖果拼音岛/东南古诗岛、跨海大桥、轮渡航线与实时小船！）
  // 🪄 10 种全岛实时动态天气渲染（屏幕空间渲染，三座海岛全程笼罩！）
  function drawParkWeather(ctx, nowSec) {
    const wid = save.parkWeather || 'sunny';
    if (wid === 'sunny') return;
    ctx.save();
    if (wid === 'sakura') {
      for (let i = 0; i < 36; i++) {
        const x = ((i * 173 + Math.sin(nowSec * 1.6 + i) * 44) % (VW + 80) + VW + 80) % (VW + 80) - 40;
        const y = (i * 97 + nowSec * (40 + (i % 3) * 14)) % (VH + 40) - 20;
        ctx.save(); ctx.translate(x, y); ctx.rotate(nowSec * 1.8 + i);
        ctx.fillStyle = i % 2 ? 'rgba(249, 168, 212, 0.88)' : 'rgba(251, 207, 232, 0.9)';
        ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (wid === 'snow') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.14)'; ctx.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 55; i++) {
        const x = ((i * 149 + Math.sin(nowSec * 1.3 + i) * 32) % VW + VW) % VW;
        const y = (i * 89 + nowSec * (38 + (i % 3) * 18)) % VH;
        circ(ctx, x, y, 2.5 + (i % 3) * 1.2, 'rgba(255,255,255,0.88)');
      }
    } else if (wid === 'rain') {
      ctx.fillStyle = 'rgba(14, 116, 144, 0.12)'; ctx.fillRect(0, 0, VW, VH);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)'; ctx.lineWidth = 2;
      for (let i = 0; i < 64; i++) {
        const x = ((i * 173 + nowSec * 180) % (VW + 80)) - 40;
        const y = (i * 97 + nowSec * 520) % (VH + 60) - 30;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 18); ctx.stroke();
      }
    } else if (wid === 'rainbow') {
      const cols = ['#ef444444', '#f9731644', '#facc1544', '#4ade8044', '#38bdf844', '#a855f744'];
      cols.forEach((col, ci) => {
        ctx.strokeStyle = col; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(VW / 2, VH * 0.92, 520 - ci * 10, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      });
      for (let i = 0; i < 24; i++) {
        const x = ((i * 197 + Math.sin(nowSec * 1.5 + i) * 35) % VW + VW) % VW;
        const y = VH - ((i * 83 + nowSec * (32 + (i % 3) * 10)) % (VH + 60));
        circ(ctx, x, y, 7 + (i % 4) * 3, 'rgba(255,255,255,0.28)', `hsl(${(i * 42) % 360}, 92%, 65%)`, 2);
      }
    } else if (wid === 'firefly') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)'; ctx.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 36; i++) {
        const x = ((i * 191 + Math.sin(nowSec * 0.9 + i) * 54) % VW + VW) % VW;
        const y = ((i * 131 + Math.cos(nowSec * 1.1 + i) * 40) % VH + VH) % VH;
        const gA = 0.35 + 0.65 * Math.abs(Math.sin(nowSec * 3.2 + i));
        circ(ctx, x, y, 7, `rgba(253, 224, 71, ${gA * 0.3})`);
        circ(ctx, x, y, 3, `rgba(254, 240, 138, ${gA})`);
      }
    } else if (wid === 'maple') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.08)'; ctx.fillRect(0, 0, VW, VH);
      for (let i = 0; i < 28; i++) {
        const x = ((i * 179 + Math.sin(nowSec * 1.7 + i) * 52) % (VW + 80) + VW + 80) % (VW + 80) - 40;
        const y = (i * 101 + nowSec * (44 + (i % 3) * 16)) % (VH + 40) - 20;
        txt(ctx, '🍁', x, y, 16 + (i % 3) * 3, '#fff', '');
      }
    } else if (wid === 'meteor') {
      ctx.fillStyle = 'rgba(12, 20, 56, 0.4)'; ctx.fillRect(0, 0, VW, VH);
      for (let s = 0; s < 35; s++) circ(ctx, (s * 211) % VW, (s * 97) % (VH * 0.6), 1.8, `rgba(255,255,255,${0.4 + 0.5 * Math.abs(Math.sin(nowSec * 3 + s))})`);
      for (let m = 0; m < 4; m++) {
        const prog = ((nowSec * 0.65 + m * 0.27) % 1);
        const mx = VW * (0.25 + m * 0.24) - prog * 360;
        const my = 30 + prog * 240;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 65, my - 42); ctx.stroke();
        circ(ctx, mx, my, 4.5, '#fffdf5');
      }
    } else if (wid === 'butterfly') {
      for (let i = 0; i < 16; i++) {
        const x = ((i * 193 + Math.sin(nowSec * 1.4 + i) * 75) % VW + VW) % VW;
        const y = ((i * 127 + Math.cos(nowSec * 1.9 + i * 2) * 50) % VH + VH) % VH;
        txt(ctx, '🦋', x, y, 18 + (i % 2) * 4, '#fff', '');
      }
    } else if (wid === 'confetti') {
      const cols = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#f472b6', '#a855f7'];
      for (let i = 0; i < 44; i++) {
        const x = ((i * 157 + Math.sin(nowSec * 2.2 + i) * 38) % VW + VW) % VW;
        const y = (i * 89 + nowSec * (54 + (i % 3) * 18)) % (VH + 30) - 15;
        ctx.save(); ctx.translate(x, y); ctx.rotate(nowSec * 4 + i);
        rRect(ctx, -5, -3, 10, 6, 2, cols[i % cols.length]);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawMinimap(ctx) {
    const mw = 178, mh = 114;
    const mx = VW - mw - 14, my = 12;
    ctx.save();
    rRect(ctx, mx, my, mw, mh, 12, 'rgba(30, 114, 145, 0.88)', '#4f2a10', 2.5);
    // 四座岛屿简缩轮廓（主岛 + 东糖果拼音岛 + 东南古诗岛 + 正南独立空岛）
    ctx.fillStyle = '#88d26c';
    ctx.beginPath(); ctx.ellipse(mx + (1080 / PW) * mw, my + (640 / PH) * mh, (940 / PW) * mw, (530 / PH) * mh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath(); ctx.ellipse(mx + (2650 / PW) * mw, my + (560 / PH) * mh, (380 / PW) * mw, (300 / PH) * mh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.beginPath(); ctx.ellipse(mx + (2640 / PW) * mw, my + (1210 / PH) * mh, (360 / PW) * mw, (220 / PH) * mh, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bef264';
    ctx.beginPath(); ctx.ellipse(mx + (1100 / PW) * mw, my + (1810 / PH) * mh, (760 / PW) * mw, (285 / PH) * mh, 0, 0, Math.PI * 2); ctx.fill();
    // 🚗 跨海大桥金线 + ⛵ 轮渡虚线 + 🚁 直升机航线
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mx + (BRIDGE_X1 / PW) * mw, my + (BRIDGE_Y / PH) * mh); ctx.lineTo(mx + (BRIDGE_X2 / PW) * mw, my + (BRIDGE_Y / PH) * mh); ctx.stroke();
    ctx.setLineDash([3, 3]); ctx.strokeStyle = '#fffdf5'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx + (FERRY_DOCK_A.x / PW) * mw, my + (FERRY_DOCK_A.y / PH) * mh); ctx.lineTo(mx + (FERRY_DOCK_B.x / PW) * mw, my + (FERRY_DOCK_B.y / PH) * mh); ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.beginPath(); ctx.moveTo(mx + (HELI_PAD_A.x / PW) * mw, my + (HELI_PAD_A.y / PH) * mh); ctx.lineTo(mx + (HELI_PAD_B.x / PW) * mw, my + (HELI_PAD_B.y / PH) * mh); ctx.stroke();
    ctx.setLineDash([]);
    // 建筑点位 + 3 座游学馆 + 海陆空三栖实时载具点（蓝船/橙车/红机）
    for (const b of BASE_BUILDINGS) {
      circ(ctx, mx + (b.x / PW) * mw, my + (b.y / PH) * mh, 2.8, save.homes.includes(b.id) ? '#ffdf49' : '#ffffffaa', '#4f2a10', 0.9);
    }
    for (const key of ['english', 'pylab', 'poemtea', 'engspeak']) {
      const pr = PROPS[key];
      circ(ctx, mx + (pr.x / PW) * mw, my + (pr.y / PH) * mh, 3.5, '#f472b6', '#fffdf6', 1.2);
    }
    circ(ctx, mx + (ferry.x / PW) * mw, my + (ferry.y / PH) * mh, 3.2, '#38bdf8', '#fff', 1.2);
    circ(ctx, mx + (crossCar.x / PW) * mw, my + (crossCar.y / PH) * mh, 3.2, '#fb923c', '#fff', 1.2);
    circ(ctx, mx + (heli.x / PW) * mw, my + (heli.y / PH) * mh, 3.4, '#ef4444', '#fef08a', 1.3);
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
    drawParkFrame(pctx, dt, now / 1000);
  }

  function drawParkFrame(ctx, dt, nowSec) {

    // 📣 等待小动物跑过来登乘（全部上车/船/飞机或 3.2s 兜底后自动正式出发，绝不瞬移！）
    for (const [veh, kind, starter] of [
      [ferry, 'ferry', startFerrySailNow],
      [crossCar, 'car', startCarDriveNow],
      [heli, 'heli', startHeliFlyNow],
    ]) {
      if (veh.boarding) {
        veh.waitT += dt;
        const stillWalking = sprites.filter((s) => s.activity?.kind === 'walkTo' && s.activity.targetKind === `board_${kind}`);
        if (stillWalking.length === 0 || veh.waitT >= 3.2) {
          // 超过 3.2s 仍未跑到的留在原地继续玩耍，绝不莫名瞬移！
          stillWalking.forEach((s) => { s.activity = null; s.pose = null; });
          starter();
        }
      }
    }

    // ⛵ 更新跨海轮渡航行与镜头自动跟拍 + 🚗 汽车过桥 + 🚁 直升机飞第四空岛
    if (ferry.sailing) {
      ferry.t += dt;
      const k = clamp(ferry.t / ferry.dur, 0, 1);
      const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const a = ferry.from === 'main' ? FERRY_DOCK_A : FERRY_DOCK_B;
      const b = ferry.to === 'poem' ? FERRY_DOCK_B : FERRY_DOCK_A;
      ferry.x = a.x + (b.x - a.x) * ease;
      ferry.y = a.y + (b.y - a.y) * ease + Math.sin(k * Math.PI) * 38;
      camX = clamp(ferry.x - VW / 2 + ferry.dir * 110, 0, PW - VW);
      camY = clamp(ferry.y - VH / 2, 0, PH - VH);
      if (k >= 1) {
        ferry.sailing = false;
        ferry.side = ferry.to;
        // 🐾 船靠岸啦！船上小动物欢快跳上对岸绿草地自由探索！
        const riders = sprites.filter((s) => s.activity?.kind === 'ferry');
        riders.forEach((s) => {
          s.activity = null;
          const landPt = pickMeadowSpot(ferry.side);
          const shoreX = ferry.side === 'poem' ? 2435 : 1815;
          const shoreY = ferry.side === 'poem' ? 1190 : 1030;
          s.x = shoreX + (Math.random() - 0.5) * 44;
          s.y = shoreY + (Math.random() - 0.5) * 40;
          s.tx = landPt.x; s.ty = landPt.y;
          s.hop = 0.65; s.wait = 0;
          s.pose = 'cheer'; s.poseTimer = 1.1;
          spawnConfetti(s.x, s.y, 12);
          spawnGlyph(s.x, s.y - 18, '⛵ 上岸啦!');
        });
        spawnConfetti(ferry.x, ferry.y - 20, 26);
        AUDIO.playSfx('sfx-coin', 0.8);
        if (ferry.side === 'poem') notify('🏮 靠岸啦！欢迎登上【竹林古诗仙岛】，点茶亭对诗吧！');
      }
    } else if (crossCar.driving) {
      crossCar.t += dt;
      const k = clamp(crossCar.t / crossCar.dur, 0, 1);
      const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const a = crossCar.from === 'main' ? CAR_STOP_A : CAR_STOP_B;
      const b = crossCar.to === 'east' ? CAR_STOP_B : CAR_STOP_A;
      crossCar.x = a.x + (b.x - a.x) * ease;
      crossCar.y = BRIDGE_Y;
      camX = clamp(crossCar.x - VW / 2 + crossCar.dir * 120, 0, PW - VW);
      camY = clamp(crossCar.y - VH / 2, 0, PH - VH);
      if (k >= 1) {
        crossCar.driving = false;
        crossCar.side = crossCar.to;
        const riders = sprites.filter((s) => s.activity?.kind === 'car');
        riders.forEach((s) => {
          s.activity = null;
          const landPt = pickMeadowSpot(crossCar.side);
          const shoreX = crossCar.side === 'east' ? 2420 : 1850;
          s.x = shoreX + (Math.random() - 0.5) * 44;
          s.y = BRIDGE_Y + (Math.random() - 0.5) * 56;
          s.tx = landPt.x; s.ty = landPt.y;
          s.hop = 0.6; s.wait = 0; s.pose = 'cheer'; s.poseTimer = 1.0;
          spawnConfetti(s.x, s.y, 10);
          spawnGlyph(s.x, s.y - 18, '🚗 下车啦!');
        });
        spawnConfetti(crossCar.x, crossCar.y - 16, 22);
        AUDIO.playSfx('sfx-coin', 0.8);
        notify(crossCar.side === 'east' ? '🚗 抵达【糖果英语 & 拼音风车岛】！' : '🚗 回到【动物乐园主岛】！');
      }
    } else if (heli.flying) {
      heli.t += dt;
      const k = clamp(heli.t / heli.dur, 0, 1);
      const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const a = heli.from === 'main' ? HELI_PAD_A : HELI_PAD_B;
      const b = heli.to === 'sky' ? HELI_PAD_B : HELI_PAD_A;
      heli.x = a.x + (b.x - a.x) * ease;
      heli.y = a.y + (b.y - a.y) * ease;
      heli.alt = Math.sin(k * Math.PI);
      camX = clamp(heli.x - VW / 2, 0, PW - VW);
      camY = clamp(heli.y - VH / 2 + heli.dir * 90, 0, PH - VH);
      if (k >= 1) {
        heli.flying = false;
        heli.alt = 0;
        heli.side = heli.to;
        const riders = sprites.filter((s) => s.activity?.kind === 'heli');
        riders.forEach((s) => {
          s.activity = null;
          const landPt = pickMeadowSpot(heli.side);
          const pad = heli.side === 'sky' ? HELI_PAD_B : HELI_PAD_A;
          s.x = pad.x + (Math.random() - 0.5) * 86;
          s.y = pad.y + (heli.side === 'sky' ? 68 : -64) + (Math.random() - 0.5) * 32;
          s.tx = landPt.x; s.ty = landPt.y;
          s.hop = 0.65; s.wait = 0; s.pose = 'cheer'; s.poseTimer = 1.2;
          spawnConfetti(s.x, s.y, 12);
          spawnGlyph(s.x, s.y - 20, '🚁 降落啦!');
        });
        spawnConfetti(heli.x, heli.y - 18, 28);
        AUDIO.playSfx('sfx-win', 0.85);
        notify(heli.side === 'sky' ? '🏝️ 安全降落【第四座独立自由空岛】！整座大草坪随你自由摆放传奇纪念碑与奇观！' : '🚁 飞回【动物乐园主岛】停机坪！');
      }
    } else if (camGlide) {
      camGlide.age += dt;
      const k = clamp(camGlide.age / camGlide.dur, 0, 1);
      const ease = 1 - Math.pow(1 - k, 3);
      camX = clamp(camGlide.sx + (camGlide.tx - camGlide.sx) * ease, 0, PW - VW);
      camY = clamp(camGlide.sy + (camGlide.ty - camGlide.sy) * ease, 0, PH - VH);
      if (k >= 1) camGlide = null;
    } else if (!dragging && (Math.abs(velX) > 0.2 || Math.abs(velY) > 0.2)) {
      camX += velX;
      camY += velY;
      velX *= 0.88;
      velY *= 0.88;
      clampCam();
    }

    ctx.save();
    ctx.fillStyle = '#39aecb';
    ctx.fillRect(0, 0, VW, VH);
    const z = activeZoom();
    if (z < 0.5) {
      // 🚁 三岛全景航拍视角：高空居中一览整片 3200×1560 群岛、大桥、游艇、观光火车与所有奇观！
      const ox = (VW - PW * z) / 2;
      const oy = (VH - PH * z) / 2;
      ctx.translate(ox, oy);
      ctx.scale(z, z);
    } else {
      ctx.scale(z, z);
      ctx.translate(-camX, -camY);
    }

    // 1. 碧海波光 + 三座独立海岛（主岛 + 东糖果拼音岛 + 东南竹林古诗仙岛）
    for (let i = 0; i < 85; i++) {
      rRect(ctx, ((i * 263) % (PW - 60)) + Math.sin(nowSec * 1.5 + i) * 12, (i * 131) % (PH - 30), 34, 5, 2.5, '#ffffff45');
    }
    txt(ctx, '⛵', ((nowSec * 42) % (PW + 100)) - 50, 42 + Math.sin(nowSec * 3) * 3, 24, '#fff', '');

    for (const [tracer, grassCol] of [
      [traceIslandPath, '#88d26c'],
      [traceEastIsland, '#a7e88a'],
      [tracePoemIsland, '#7bd48f'],
      [traceSkyEmptyIsland, '#96de75'],
    ]) {
      tracer(ctx, 18);
      ctx.fillStyle = '#c49052'; ctx.fill();
      ctx.lineWidth = 12; ctx.strokeStyle = '#a3eddfaa'; ctx.stroke();
      tracer(ctx, 0);
      ctx.fillStyle = grassCol; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#ffe4a5'; ctx.stroke();
    }

    // 东南古诗岛桃花与翠竹装饰群 + 东岛糖果花丛
    for (const [px, py] of [[2440, 1085], [2910, 1110], [2860, 1345], [2505, 1335]]) {
      circ(ctx, px, py, 16, '#fbcfe8cc', '#f472b6', 1.8);
      txt(ctx, '🌸', px, py, 18, '#fff', '');
    }
    for (const [ex, ey] of [[2395, 360], [2930, 455], [2675, 795]]) {
      circ(ctx, ex, ey, 14, '#fef08acc', '#f59e0b', 1.6);
      txt(ctx, '🍭', ex, ey, 16, '#fff', '');
    }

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
      // 主岛东岸通向跨海大桥与东南轮渡码头 + 东岛内部道路 + 古诗岛竹林石径
      ctx.moveTo(1850, 665);
      ctx.quadraticCurveTo(1910, 600, BRIDGE_X1, BRIDGE_Y);
      ctx.moveTo(1790, 970);
      ctx.quadraticCurveTo(1865, 1020, FERRY_DOCK_A.x, FERRY_DOCK_A.y);
      ctx.moveTo(BRIDGE_X2, BRIDGE_Y);
      ctx.quadraticCurveTo(2420, 505, PROPS.english.x, PROPS.english.y);
      ctx.quadraticCurveTo(2680, 515, PROPS.pylab.x, PROPS.pylab.y);
      ctx.moveTo(BRIDGE_X2, BRIDGE_Y);
      ctx.quadraticCurveTo(2560, 625, PROPS.pylab.x, PROPS.pylab.y);
      ctx.moveTo(FERRY_DOCK_B.x, FERRY_DOCK_B.y);
      ctx.quadraticCurveTo(2530, 1210, PROPS.poemtea.x, PROPS.poemtea.y);
      ctx.stroke();
    };
    drawPaths('#cfa463', 36);
    drawPaths('#f5dba0', 28);
    ctx.restore();

    // 渲染分层：桥底穿梭小游船 → 下层铁路桥 → 观光小火车(走下层) → 上层公路桥 + 贯通红塔 → 跨海汽车(走上层)！
    drawUnderBridgeBoat(ctx, nowSec);
    drawBridgeLowerRailDeck(ctx, nowSec);
    drawCrossSeaFerry(ctx, nowSec);
    drawHeliPads(ctx, nowSec);
    drawTourTrain(ctx, dt, nowSec);
    drawCrossSeaBridge(ctx, nowSec);
    drawCrossSeaCar(ctx, nowSec);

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

    // 野花与环岛绿树点缀（已移除旧版重叠装饰栈道，东南港专供可驾乘帆船轮渡！）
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
    wishTreeCd = Math.max(0, wishTreeCd - dt);
    for (const k of Object.keys(decorFx)) {
      decorFx[k] = Math.max(0, decorFx[k] - dt);
      if (decorFx[k] <= 0) delete decorFx[k];
    }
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
        coinDropTimer = 14.0;
        const giver = crowns[Math.floor(Math.random() * crowns.length)];
        const val = animalCoinValue(giver);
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
          if (Math.abs(dx) > 1) s.dir = dx >= 0 ? 1 : -1;
          const isBoard = act.targetKind && act.targetKind.startsWith('board_');
          if (d < (isBoard ? 26 : 16)) {
            if (isBoard) {
              const vehKind = act.targetKind.slice(6);
              s.activity = { kind: vehKind, seatIdx: act.seatIdx || 0 };
              s.pose = 'wave'; s.hop = 0.55; s.wait = 0;
              spawnConfetti(s.x, s.y, 10);
              const tag = vehKind === 'ferry' ? '⛵ 上船咯!' : vehKind === 'car' ? '🚗 上车咯!' : '🚁 登机咯!';
              spawnGlyph(s.x, s.y - 18, tag);
              AUDIO.playSfx('sfx-select', 0.72);
            } else if (act.targetKind === 'swim') {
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
              AUDIO.playVoice('v-pet-beach', { cooldownMs: 4000 });
            }
          } else {
            s.x += (dx / d) * 210 * dt;
            s.y += (dy / d) * 210 * dt;
          }
        } else {
          act.timer -= dt;
          if (act.kind === 'ferry') {
            // ⛵ 坐在木帆船甲板上随船乘风破浪、挥手看海！
            const seatOff = ((act.seatIdx || 0) - 1) * 18;
            s.x = ferry.x + seatOff;
            s.y = ferry.y - 10 + Math.sin(nowSec * 3.5) * 3;
            s.dir = ferry.dir;
            s.pose = 'wave';
            act.timer = 99;
          } else if (act.kind === 'car') {
            // 🚗 坐在跨海汽车/巴士上兜风挥手！
            const seatOff = ((act.seatIdx || 0) - 1) * 14;
            s.x = crossCar.x + seatOff;
            s.y = crossCar.y - 16;
            s.dir = crossCar.dir;
            s.pose = 'wave';
            act.timer = 99;
          } else if (act.kind === 'heli') {
            // 🚁 乘直升机/星际飞碟凌空飞向第四空岛！
            const seatOff = ((act.seatIdx || 0) - 1) * 14;
            s.x = heli.x + seatOff;
            s.y = heli.y - (heli.alt || 0) * 54 - 6;
            s.dir = 1;
            s.pose = 'wave';
            act.timer = 99;
          } else if (act.kind === 'swim') {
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
        s.greetCd = Math.max(0, (s.greetCd || 0) - dt);
        if (s.poseTimer > 0) {
          s.poseTimer -= dt;
          if (s.poseTimer <= 0) { s.pose = null; s.snack = null; }
        }
        if (s.moodCd <= 0) {
          s.moodCd = 4 + Math.random() * 5;
          if (!s.wish && !s.pose) spawnGlyph(s.x, s.y - 10, moodGlyphs[Math.floor(Math.random() * moodGlyphs.length)]);
        }
        if (s.wait > 0) {
          s.wait -= dt;
        } else {
          // 🐾 草地偶遇：两只自由闲逛的小动物擦肩时停下面对面挥手打招呼！
          if (!s.pose && s.greetCd <= 0) {
            const peer = sprites.find((o) => o !== s && !o.activity && !o.pose && (o.greetCd || 0) <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 68);
            if (peer) {
              s.dir = peer.x >= s.x ? 1 : -1;
              peer.dir = -s.dir;
              s.pose = peer.pose = 'wave';
              s.poseTimer = peer.poseTimer = 1.7;
              s.wait = peer.wait = 1.7;
              s.greetCd = peer.greetCd = 14;
              spawnGlyph((s.x + peer.x) / 2, Math.min(s.y, peer.y) - 24, '❤️');
            }
          }
          if (s.wait > 0) {
            // 刚停下来打招呼，本帧不再往前走
          } else {
            const dx = s.tx - s.x, dy = s.ty - s.y;
            const d = Math.hypot(dx, dy);
            const curIsl = islandOfPoint(s.x, s.y);
            // 安全兜底：若不在陆地或桥面上，瞬间送回最近安全草地，绝不滞留海面！
            if (!isWalkableLand(s.x, s.y)) {
              const safe = pickMeadowSpot(s.y > 1380 && s.x <= 2200 ? 'sky' : (s.x > 2200 ? (s.y > 950 ? 'poem' : 'east') : 'main'));
              s.x = safe.x; s.y = safe.y; s.tx = safe.x; s.ty = safe.y;
            } else if (d < 10) {
              s.wait = 1.4 + Math.random() * 2.2;
              const rAct = Math.random();
              if (rAct < 0.25) { s.pose = 'sleep'; s.poseTimer = s.wait; }
              else if (rAct < 0.5) { s.pose = 'eat'; s.poseTimer = s.wait; }
              const nxt = pickMeadowSpot(curIsl || 'main');
              s.tx = nxt.x; s.ty = nxt.y;
            } else {
              const speed = s.hop > 0 ? 110 : 62;
              if (Math.abs(dx) > 1) s.dir = dx < 0 ? -1 : 1;
              const nx = s.x + (dx / d) * speed * dt;
              const ny = s.y + (dy / d) * speed * dt;
              if (isWalkableLand(nx, ny)) {
                s.x = nx; s.y = ny;
              } else {
                // 走到海岸边自动折返本岛草地，绝不下海走路或睡海里！
                const nxt = pickMeadowSpot(curIsl || 'main');
                s.tx = nxt.x; s.ty = nxt.y;
                s.wait = 0.4;
              }
            }
          }
        }
      }

      // 坐进摩天轮吊舱时，已在摩天轮建筑内绘制，不在草地上重复画！
      if (s.activity?.kind === 'wheel') continue;

      s.evolvePop = Math.max(0, (s.evolvePop || 0) - dt * 1.6);
      const yDraw = s.y - ((s.hop || 0) > 0 ? Math.sin(Math.min(1, s.hop / 0.65) * Math.PI) * 24 : 0);
      PARK_ANIMALS_ART.drawFullBodyAnimal(ctx, s, nowSec, { isLed: ledSprites.includes(s) });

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

    // 5.5 🎉 全岛惊喜派对实景演出道具（热气球大巡游 / 可戳破彩虹巨泡 / 空投降落伞礼盒 / 海上许愿花灯）
    for (const pp of partyProps) {
      pp.age += dt;
      if (pp.kind === 'balloon') {
        pp.y -= pp.vy * dt;
        const bx = pp.x + Math.sin(nowSec * 2 + pp.ph) * 18;
        ctx.save();
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx - 7, pp.y + 12); ctx.lineTo(bx - 5, pp.y + 24);
        ctx.moveTo(bx + 7, pp.y + 12); ctx.lineTo(bx + 5, pp.y + 24); ctx.stroke();
        rRect(ctx, bx - 9, pp.y + 22, 18, 12, 4, '#b45309', '#451a03', 2);
        circ(ctx, bx, pp.y - 4, 21, pp.col, '#4f2a10', 2.4);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.ellipse(bx, pp.y - 4, 8, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (pp.kind === 'partyBubble') {
        pp.x += pp.vx * dt + Math.sin(nowSec * 2.2 + pp.ph) * 16 * dt;
        pp.y += pp.vy * dt;
        const minX = camX + 60, maxX = camX + VW - 60, minY = camY + 80, maxY = camY + VH - 80;
        if (pp.x < minX || pp.x > maxX) pp.vx = -pp.vx;
        if (pp.y < minY || pp.y > maxY) pp.vy = -pp.vy;
        circ(ctx, pp.x, pp.y, pp.r, pp.col + '55', pp.col, 3);
        circ(ctx, pp.x - pp.r * 0.34, pp.y - pp.r * 0.34, pp.r * 0.24, 'rgba(255,255,255,0.9)');
      } else if (pp.kind === 'gift') {
        if (!pp.landed) {
          pp.y += pp.vy * dt;
          const gx = pp.x + Math.sin(nowSec * 3.5 + pp.ph) * 14;
          ctx.fillStyle = pp.col; ctx.strokeStyle = '#4f2a10'; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(gx, pp.y - 26, 20, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(gx - 18, pp.y - 26); ctx.lineTo(gx - 8, pp.y - 8);
          ctx.moveTo(gx + 18, pp.y - 26); ctx.lineTo(gx + 8, pp.y - 8); ctx.stroke();
          rRect(ctx, gx - 12, pp.y - 8, 24, 20, 4, '#ef4444', '#7f1d1d', 2.2);
          rRect(ctx, gx - 3, pp.y - 8, 6, 20, 0, '#fde047');
          rRect(ctx, gx - 12, pp.y - 1, 24, 5, 0, '#fde047');
          if (pp.y >= pp.targetY) {
            pp.landed = true;
            pp.age = pp.life;
            spawnConfetti(gx, pp.targetY, 26);
            spawnRing(gx, pp.targetY, '#fde047');
            spawnGlyph(gx, pp.targetY - 22, '🎁 惊喜空投礼!');
            AUDIO.playSfx('sfx-coin', 0.75);
          }
        }
      } else if (pp.kind === 'lantern') {
        pp.y += 7 * dt;
        const remain = pp.life - pp.age;
        const alpha = remain < 2.5 ? clamp(remain / 2.5, 0, 1) : 1;
        const lx = pp.x + Math.sin(nowSec * 1.4 + pp.ph) * 14;
        const ly = pp.y + Math.cos(nowSec * 1.8 + pp.ph) * 5;
        ctx.save();
        ctx.globalAlpha = alpha;
        circ(ctx, lx, ly, 22, 'rgba(254, 240, 138, 0.32)', '', 0);
        ctx.fillStyle = '#f472b6'; ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(lx - 13, ly + 4); ctx.quadraticCurveTo(lx, ly - 10, lx + 13, ly + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        circ(ctx, lx, ly - 2, 5.5, '#fef08a', '#d97706', 1.4);
        ctx.restore();
      }
    }
    partyProps = partyProps.filter((pp) => !pp.popped && pp.age < pp.life);

    // 5.8 🚁 在最顶层绘制凌空跨海直升飞机/星际飞碟（飞越海峡时稳稳悬浮在所有岛屿与装饰之上！）
    drawCrossSeaHeli(ctx, nowSec);

    // 6. 3合1 彩虹进化旋涡（旋涡合体后直接在祭坛正中央弹出变大的大动物，绝不瞬移消失！）
    if (evolveAnim) {
      evolveAnim.age += dt;
      const k = clamp(evolveAnim.age / evolveAnim.dur, 0, 1);
      const cx = PROPS.altar.x, cy = PROPS.altar.y;
      if (k < 0.72) {
        const p1 = k / 0.72;
        const radius = (1 - p1) * 98;
        circ(ctx, cx, cy, 38 + p1 * 52, 'rgba(255, 223, 73, 0.36)', '#ffce44', 4);
        for (let i = 0; i < 3; i++) {
          const a = p1 * Math.PI * 5 + (i * Math.PI * 2) / 3;
          txt(ctx, evolveAnim.icon, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 32, '#fff', '');
        }
      } else {
        const p2 = (k - 0.72) / 0.28;
        const targetSz = evolveAnim.nextLv >= 3 ? 50 : 40;
        circ(ctx, cx, cy, 40 + p2 * 24, 'rgba(255, 250, 205, 0.6)', '#fde047', 4);
        txt(ctx, evolveAnim.icon, cx, cy, Math.round(targetSz * (0.45 + p2 * 0.65)), '#fff', '');
        txt(ctx, evolveAnim.nextLv >= 3 ? '👑' : '⭐', cx, cy - 30 * p2, 22, '#fde047', '#4f2a10');
      }
      if (k >= 1) {
        const ev = evolveAnim;
        evolveAnim = null;
        spawnConfetti(cx, cy, 48);
        spawnRing(cx, cy, '#ffce44');
        spawnGlyph(cx, cy - 36, `✨ 进化成 ${ev.nextLv} 阶啦！`);
        syncSprites({ icon: ev.icon, lv: ev.nextLv, x: cx, y: cy });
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

    // 视口固定 UI：10 种全岛天气效果 +（非纯净快门时）小地图 / 相机取景框 / 顶部提示横幅
    drawParkWeather(ctx, nowSec);
    if (photoCleanShot) return;
    if (photoMode) {
      // 📸 实时相机取景器：柔和三分构图虚线 + 四角发光黄金取景括号！
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 253, 245, 0.32)'; ctx.lineWidth = 1.4; ctx.setLineDash([8, 8]);
      for (const gx of [VW / 3, (VW * 2) / 3]) { ctx.beginPath(); ctx.moveTo(gx, 24); ctx.lineTo(gx, VH - 24); ctx.stroke(); }
      for (const gy of [VH / 3, (VH * 2) / 3]) { ctx.beginPath(); ctx.moveTo(24, gy); ctx.lineTo(VW - 24, gy); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const m = 26, len = 34;
      for (const [cx, cy, sx, sy] of [[m, m, 1, 1], [VW - m, m, -1, 1], [m, VH - m, 1, -1], [VW - m, VH - m, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx, cy + sy * len); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * len, cy); ctx.stroke();
      }
      const modeLbl = photoZoom < 0.5 ? '🚁 四岛全景航拍' : photoZoom > 1.15 ? '🔍 特写镜头 · 拖动微调构图' : '📷 标准取景 · 拖动选你最爱的风景';
      rRect(ctx, VW / 2 - 190, 16, 380, 36, 18, 'rgba(30, 41, 59, 0.82)', '#fde047', 2.4);
      txt(ctx, modeLbl, VW / 2, 34.5, 13.5, '#fef08a', '');
      ctx.restore();
      return;
    }
    drawMinimap(ctx);
    if (placingDecor) {
      rRect(ctx, VW / 2 - 285, 14, 570, 44, 22, '#fef08af5', '#4f2a10', 3.2);
      const hint = placingDecor.id === 'duckboat' ? '点天鹅湖水面摆放' : '拖动找空地，点一下放';
      txt(ctx, `📍 ${hint}【${placingDecor.icon}${placingDecor.name}】 · ✨点此自动落位`, VW / 2, 36, 14.5, '#7c2d12', '');
    } else if (removeDecorMode) {
      rRect(ctx, VW / 2 - 275, 14, 550, 44, 22, '#fef3c7f5', '#d97706', 3.2);
      txt(ctx, '🖐️ 按住摇晃的装饰随便拖 · 拖到底部大回收桶半价退钱 · ✅退出', VW / 2, 36, 13.5, '#7c2d12', '');
    } else if (bubbleRound && bubbles.length) {
      rRect(ctx, VW / 2 - 220, 14, 440, 42, 21, '#fdf6e3f5', '#4f2a10', 3);
      txt(ctx, `🫧 ${bubbleRound.challenge.label} · 剩 ${bubbleRound.remaining} 个 · 🔊`, VW / 2, 36, 16, '#3f220f', '');
    } else if (ledSprites.length > 0) {
      const first = ledSprites[0];
      const bannerTxt = ledSprites.length === 1
        ? `🐾 正牵着 ${first.icon}${first.name} ${first.wish ? `（${first.wish.icon} ${first.wish.label}）` : '· 再点别的小动物可多牵几只'} · ✕松手`
        : `🐾 正牵着 ${ledSprites.slice(0, 6).map((x) => x.icon).join('')}${ledSprites.length > 6 ? '…' : ''} (${ledSprites.length}只) · 点空地/船车飞机一起去 · ✕全部松手`;
      rRect(ctx, VW / 2 - 295, 14, 590, 42, 21, '#fff8dbf5', '#4f2a10', 3);
      txt(ctx, bannerTxt, VW / 2, 36, 13.8, '#3f220f', '');
    }
    drawTrashBin(ctx, nowSec);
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
    const round = generateBubbleRound(shufflePick('bubble', BUBBLE_CHALLENGES.length));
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

  // 🕹️ 9 大真实物理玩具场景统一桥接 + 洗牌袋真随机抽题（第一批：scenes-arcade.js；第二批：scenes-studio.js）
  const shufflePick = createShufflePicker();
  const sceneApi = {
    stopPark: () => stopLoop(),
    backToPark: () => open(backFn, -1),
    pickIdx: (k, len) => shufflePick(k, len),
    makePetHostBar,
    makeRewardBanner,
    grantParkReward,
    deductWrongPenalty,
    chargeEntry,
    getCompanion,
    normalizeAllParkAnimals,
    recordRescuedCodex,
  };

  const openSkinModal = () => TANK_GARAGE.open(sceneApi);
  const openFeedGame = () => PARK_SCENES_ARCADE.openFeedGame(sceneApi);
  const openSortGame = () => PARK_SCENES_ARCADE.openSortGame(sceneApi);
  const openClockGame = () => PARK_SCENES_STUDIO.openClockGame(sceneApi);
  const openPatternGame = () => PARK_SCENES_STUDIO.openPatternGame(sceneApi);
  const openMusicGame = () => PARK_SCENES_STUDIO.openMusicGame(sceneApi);

  function openAcademyGame(gameKey, label, opener) {
    if (!chargeEntry(gameKey, label)) return;
    stopLoop();
    const idx = shufflePick(`acad-${gameKey}`, gameKey === 'english' ? ENGLISH_WORDS.length : gameKey === 'pylab' ? PINYIN_ADV_MODES.length * 4 : 30);
    opener({
      show,
      panel,
      btn,
      makePetHostBar,
      deductWrong: deductWrongPenalty,
      roundIdx: idx,
      onBack: () => open(backFn, -1),
      onWin: () => {
        const rw = grantParkReward(gameKey);
        show(`🎉 ${label}过关！`);
        panel.append(makeRewardBanner(rw, rw.wishFulfilled ? '💖 心愿达成大奖' : '🎉 游学过关奖励'));
        const actions = document.createElement('div');
        actions.className = 'dialog-actions';
        btn(actions, '🎲 再来一局', () => openAcademyGame(gameKey, label, opener), true);
        btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
        panel.append(actions);
      },
    });
  }
  const openEnglishGame = () => openAcademyGame('english', '🧁 英语糖果屋', PARK_SCENES_ACADEMY.openEnglishVending);
  const openPinyinLabGame = () => openAcademyGame('pylab', '🎡 拼音风车工坊', PARK_SCENES_ACADEMY.openPinyinWindmill);
  const openPoemTeaGame = () => openAcademyGame('poemtea', '🏮 竹林古诗茶亭', PARK_SCENES_ACADEMY.openPoemTeaHouse);
  const openBankModal = () => PARK_SCENES_ARCADE.openBankModal(sceneApi);
  const openGreenhouseModal = () => PARK_SCENES_STUDIO.openGreenhouseModal(sceneApi);
  const openClawMachine = () => PARK_SCENES_ARCADE.openClawMachine(sceneApi);
  const openHatShop = () => PARK_SCENES_STUDIO.openHatShop(sceneApi);

  // 🚂 环岛观光总站商店（15 元通车 + 每 15 元无限加挂车厢 + 3 款车头涂装！）
  function openTourTrainModal() {
    stopLoop();
    if (!save.tourTrain || typeof save.tourTrain !== 'object') {
      save.tourTrain = { unlocked: false, cars: 1, loco: 'classic', ownedLocos: ['classic'] };
    }
    if (!Array.isArray(save.tourTrain.ownedLocos)) save.tourTrain.ownedLocos = ['classic'];
    const tr = save.tourTrain;
    show('🚂 环岛观光总站', tr.unlocked ? `已通车 · 当前 ${tr.cars} 节观光车厢（可载 ${tr.cars * 2} 只小动物跨海巡游！）` : '花 15 元铺设跨海观光铁轨，开着蒸汽小火车载小动物环游双岛！');
    panel.append(makeWalletStrip());
    const grid = document.createElement('div');
    grid.className = 'decor-grid';

    if (!tr.unlocked) {
      const unlockCard = document.createElement('button');
      unlockCard.type = 'button';
      unlockCard.className = 'decor-card';
      unlockCard.innerHTML = `${gameIconHtml('train-unlock', '🚂', 48)}<b>开通环岛观光火车</b><small>铺设跨海环岛铁轨 + 1 节观光车厢</small><span class="decor-price">${money(TOUR_TRAIN_CONFIG.unlockPrice)}</span>`;
      unlockCard.onclick = () => {
        if (save.cash < TOUR_TRAIN_CONFIG.unlockPrice) {
          AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
          notify(`💰 开通观光小火车还需要 ${money(TOUR_TRAIN_CONFIG.unlockPrice - save.cash)}！`);
          return;
        }
        checkout(
          '开通环岛观光火车', gameIconHtml('train-unlock', '🚂', 42), TOUR_TRAIN_CONFIG.unlockPrice,
          () => { tr.unlocked = true; tr.cars = 1; store(); },
          () => { open(backFn, -1); panTo(1580, 760); AUDIO.playTrainWhistle(); notify('🚂 呜呜—环岛观光小火车通车啦！快看它载着小动物跨海巡游！'); },
        );
      };
      grid.append(unlockCard);
    } else {
      const addCar = document.createElement('button');
      addCar.type = 'button';
      addCar.className = 'decor-card';
      addCar.innerHTML = `${gameIconHtml('train-car', '🚃', 48)}<b>加挂第 ${tr.cars + 1} 节观光车厢</b><small>无限加长！每节多载 2 只小动物挥手兜风</small><span class="decor-price">${money(TOUR_TRAIN_CONFIG.carPrice)}</span>`;
      addCar.onclick = () => {
        if (save.cash < TOUR_TRAIN_CONFIG.carPrice) {
          AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
          notify(`💰 加挂新车厢还需要 ${money(TOUR_TRAIN_CONFIG.carPrice - save.cash)}！`);
          return;
        }
        checkout(
          `加挂第 ${tr.cars + 1} 节车厢`, gameIconHtml('train-car', '🚃', 42), TOUR_TRAIN_CONFIG.carPrice,
          () => { tr.cars = (tr.cars || 1) + 1; store(); },
          () => { open(backFn, -1); panTo(tourLocoPos.x, tourLocoPos.y); AUDIO.playTrainWhistle(); notify(`🚃 新车厢挂好啦！观光长龙已达 ${tr.cars} 节！`); },
        );
      };
      grid.append(addCar);

      for (const lc of TOUR_TRAIN_CONFIG.locos) {
        const owned = tr.ownedLocos.includes(lc.id);
        const equipped = tr.loco === lc.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'decor-card' + (equipped ? ' owned' : '');
        card.innerHTML = `${gameIconHtml(`loco-${lc.id}`, lc.icon, 48)}<b>${lc.name}</b><small>${equipped ? '✨ 当前车头' : owned ? '点击切换使用' : '炫酷跨海专属车头'}</small><span class="decor-price">${equipped ? '使用中' : owned ? '切换' : money(lc.price)}</span>`;
        card.onclick = () => {
          if (owned) { tr.loco = lc.id; store(); AUDIO.playTrainWhistle(); openTourTrainModal(); return; }
          if (save.cash < lc.price) {
            AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
            notify(`💰 买 ${lc.name} 还需要 ${money(lc.price - save.cash)}！`);
            return;
          }
          checkout(
            lc.name, gameIconHtml(`loco-${lc.id}`, lc.icon, 42), lc.price,
            () => { tr.ownedLocos.push(lc.id); tr.loco = lc.id; store(); },
            () => openTourTrainModal(),
          );
        };
        grid.append(card);
      }
    }

    panel.append(grid);
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
    panel.append(actions);
  }

  // 📸 实景自由取景器入口 + 纯净快门抓拍 + 明信片冲印台（支持特写 / 标准 / 三岛全景航拍 + 🔄重拍！）
  function setPhotoZoom(z) {
    const prevZ = activeZoom();
    const cx = prevZ < 0.5 ? PW / 2 : (camX + (VW / prevZ) / 2);
    const cy = prevZ < 0.5 ? PH / 2 : (camY + (VH / prevZ) / 2);
    photoZoom = z;
    if (z >= 0.5) {
      camX = cx - (VW / z) / 2;
      camY = cy - (VH / z) / 2;
      clampCam();
    }
    velX = velY = 0;
    syncPhotoBarUi();
  }

  function syncPhotoBarUi() {
    if (!photoBarEl) return;
    photoBarEl.style.display = photoMode ? 'flex' : 'none';
    if (dragTipEl) dragTipEl.style.display = photoMode ? 'none' : '';
    photoBarEl.querySelectorAll('[data-zoom]').forEach((b) => {
      const bz = Number(b.dataset.zoom);
      b.style.background = Math.abs(photoZoom - bz) < 0.05 ? '#f59e0b' : '#1e293be6';
      b.style.color = Math.abs(photoZoom - bz) < 0.05 ? '#3f220f' : '#fffdf6';
    });
  }

  function enterPhotoMode(initialZoom = 1.0) {
    placingDecor = null;
    removeDecorMode = false;
    photoMode = true;
    setPhotoZoom(initialZoom);
    AUDIO.playSfx('sfx-select', 0.7);
    notify('📸 拖动画面选景或切换【特写 / 标准 / 三岛全景】，点大快门咔嚓出片！');
  }

  function exitPhotoMode() {
    photoMode = false;
    photoZoom = 1.0;
    clampCam();
    syncPhotoBarUi();
  }

  function captureCleanPhoto() {
    let snapDataUrl = '';
    if (parkCanvas && pctx) {
      photoCleanShot = true;
      drawParkFrame(pctx, 0, performance.now() / 1000);
      try { snapDataUrl = parkCanvas.toDataURL('image/png'); } catch {}
      photoCleanShot = false;
    }
    AUDIO.playSfx('sfx-coin', 0.9);
    openPostcardModal(snapDataUrl);
  }

  function openPostcardModal(providedSnap = '') {
    let snapDataUrl = providedSnap;
    if (!snapDataUrl && parkCanvas && pctx) {
      photoCleanShot = true;
      drawParkFrame(pctx, 0, performance.now() / 1000);
      try { snapDataUrl = parkCanvas.toDataURL('image/png'); } catch {}
      photoCleanShot = false;
    }
    const lastZoom = photoZoom;
    stopLoop();
    let frameId = 'sunny';
    const snapImg = new Image();
    if (snapDataUrl) snapImg.src = snapDataUrl;

    const redraw = () => {
      const fr = POSTCARD_FRAMES.find((f) => f.id === frameId) || POSTCARD_FRAMES[0];
      show('📸 玩具岛明信片', '挑一个喜欢的绘本边框，一键保存高清纪念照到相册！');

      const tabBar = document.createElement('div');
      tabBar.className = 'sort-dim-bar';
      for (const f of POSTCARD_FRAMES) {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'sort-dim-pill' + (frameId === f.id ? ' active' : '');
        tb.textContent = `${f.icon} ${f.name}`;
        tb.onclick = () => { frameId = f.id; AUDIO.playSfx('sfx-select', 0.55); redraw(); };
        tabBar.append(tb);
      }
      panel.append(tabBar);

      const cv = document.createElement('canvas');
      cv.width = 1080;
      cv.height = 720;
      cv.className = 'scene-canvas';
      cv.style.aspectRatio = '3 / 2';
      const g = cv.getContext('2d');

      const paintCard = () => {
        // 明信片纸底与外框
        rRect(g, 0, 0, 1080, 720, 32, fr.bg, fr.border, 12);
        rRect(g, 20, 20, 1040, 680, 22, fr.bg, fr.accent, 4);
        // 顶部标题与烫金邮票
        txt(g, '🏝️ 玩具岛园长纪念明信片', 360, 64, 34, fr.ink, '');
        rRect(g, 924, 34, 112, 82, 10, '#fffdf5', fr.border, 3.5);
        txt(g, '📮 玩具岛', 980, 64, 18, '#b91c1c', '');
        const dtStr = new Date().toISOString().slice(0, 10);
        txt(g, dtStr, 980, 94, 14, '#7c4a26', '');

        // 中央高清三岛实时照片窗口
        g.save();
        g.beginPath(); g.roundRect(44, 104, 992, 510, 18); g.clip();
        if (snapImg.complete && snapImg.naturalWidth > 0) {
          g.drawImage(snapImg, 44, 104, 992, 510);
        } else {
          rRect(g, 44, 104, 992, 510, 0, '#88d26c');
        }
        g.restore();
        g.strokeStyle = fr.border; g.lineWidth = 6;
        g.beginPath(); g.roundRect(44, 104, 992, 510, 18); g.stroke();

        // 底部园长荣誉数据章
        const animalsN = (save.parkAnimals || []).length;
        const decorsN = ensurePlacedDecors().length;
        const monsN = ensurePlacedDecors().filter((d) => isMonumentDecor(d.id)).length;
        const wMeta = PARK_WEATHERS.find((w) => w.id === (save.parkWeather || 'sunny')) || PARK_WEATHERS[0];
        const summary = `🐾 ${animalsN} 只小动物  ·  🌸 ${decorsN} 处设施  ·  🗿 ${monsN} 座传奇碑  ·  ${wMeta.icon} ${wMeta.name}`;
        rRect(g, 80, 632, 920, 52, 24, fr.accent + '33', fr.border, 3);
        txt(g, summary, 540, 659, 24, fr.ink, '');
      };
      if (snapImg.complete) paintCard();
      else snapImg.onload = paintCard;
      panel.append(cv);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '💾 保存明信片 PNG', () => {
        try {
          const a = document.createElement('a');
          a.href = cv.toDataURL('image/png');
          a.download = `toy-island-postcard-${new Date().toISOString().slice(0, 10)}.png`;
          a.click();
          AUDIO.playSfx('sfx-win', 0.9);
          notify('📸 明信片已保存！快去相册或下载文件夹看看吧！');
        } catch {
          notify('📸 请长按上方明信片图片即可直接存进相册哦！');
        }
      }, true);
      btn(actions, '🔄 重拍选景', () => { open(backFn, -1); enterPhotoMode(lastZoom); });
      btn(actions, '⬅️ 回乐园', () => { photoMode = false; photoZoom = 1.0; open(backFn, -1); });
      panel.append(actions);
    };
    redraw();
  }

  // 🪄 全岛天气魔法棒（10 种梦幻天气任选，每次 4 元无限切换！）
  function openWeatherWandModal() {
    stopLoop();
    const curW = save.parkWeather || 'sunny';
    show('🪄 全岛天气魔法棒', '每次 4 元，随时把三座海岛变成你最喜欢的梦幻天气！');
    panel.append(makeWalletStrip());
    const grid = document.createElement('div');
    grid.className = 'decor-grid';
    for (const wItem of PARK_WEATHERS) {
      const active = curW === wItem.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'decor-card' + (active ? ' owned' : '');
      card.innerHTML = `${gameIconHtml(`weather-${wItem.id}`, wItem.icon, 46)}<b>${wItem.name}</b><small>${wItem.desc}</small><span class="decor-price">${active ? '✨ 当前天气' : money(WEATHER_WAND_PRICE)}</span>`;
      card.onclick = () => {
        if (active) { open(backFn, -1); return; }
        if (save.cash < WEATHER_WAND_PRICE) {
          AUDIO.playSfx('sfx-bounce', 0.7);
          AUDIO.playVoice('v-base-need-money', { force: true });
          notify(`💰 施放天气魔法还需要 ${money(WEATHER_WAND_PRICE - save.cash)}！`);
          return;
        }
        checkout(
          `召唤·${wItem.name}`, gameIconHtml(`weather-${wItem.id}`, wItem.icon, 42), WEATHER_WAND_PRICE,
          () => { save.parkWeather = wItem.id; store(); },
          () => { open(backFn, -1); spawnConfetti(camX + VW / 2, camY + VH / 2, 32); notify(`🪄 魔法生效！三座海岛已变成【${wItem.icon} ${wItem.name}】！`); },
        );
      };
      grid.append(card);
    }
    panel.append(grid);
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 返回派对屋', () => openPartyModal(), true);
    panel.append(actions);
  }

  // 🎉 乐园派对、砸黄金盲盒蛋与跨海游艇升级（可重复消费 + 真实人民币收银台，让零花钱花出大乐趣！）
  function openPartyModal() {
    stopLoop();
    const redraw = () => {
      show('🎉 派对惊喜屋', '办派对、砸盲盒、升游艇！');
      panel.append(makeWalletStrip());
      const grid = document.createElement('div');
      grid.className = 'decor-grid';

      for (const item of PARTY_SHOP_ITEMS) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'decor-card';
        card.innerHTML = `${gameIconHtml(item.id, item.icon, 48)}<b>${item.name}</b><small>${item.desc}</small><span class="decor-price">${money(item.price)}</span>`;
        card.onclick = () => {
          if (save.cash < item.price) {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-base-need-money', { force: true });
            notify(`💰 还需要 ${money(item.price - save.cash)}，去打坦克或游学赚零花钱吧！`);
            return;
          }
          checkout(
            item.name, gameIconHtml(item.id, item.icon, 42), item.price,
            () => {
              if (item.id === 'goldegg') {
                const pet = rollGoldenEggPet();
                save.parkAnimals = addAnimalToPark(save.parkAnimals || [], pet).list;
                recordRescuedCodex(pet.icon);
                store();
                notify(`🥚 砸出珍稀 ${pet.icon} ${pet.name}（${pet.lv}阶）已安家乐园！`);
              } else if (item.id === 'cake' || item.id === 'rockfest' || item.id === 'airdrop') {
                save.parkAnimals = (save.parkAnimals || []).map((a) => growAnimal(a, 1).animal);
                store();
                const tips = {
                  cake: '🎂 豪华蛋糕派对开席啦！全岛小动物开心吃蛋糕涨经验！',
                  rockfest: '🎸 动物摇滚音乐节开唱啦！全岛小动物齐舞涨经验！',
                  airdrop: '🎁 天空空投大礼包降落啦！全员惊喜涨经验！',
                };
                notify(tips[item.id]);
              } else if (item.id === 'parade') {
                save.parkAnimals = (save.parkAnimals || []).map((a) => growAnimal(a, 2).animal);
                store();
                notify('👑 全岛皇室大巡游盛大开启！全员欢呼直升 2 点经验！');
              } else if (item.id === 'bubblefest') {
                notify('🫧 彩虹泡泡狂欢节开始啦！快戳破满屏巨型七彩泡泡！');
              } else if (item.id === 'balloons') {
                notify('🎈 热气球大巡游升空啦！快看五彩热气球飞过群岛！');
              } else if (item.id === 'lanterns') {
                notify('🏮 海上许愿花灯会点亮啦！三岛湖海飘满金色莲花灯！');
              } else {
                notify('🎆 全岛超级烟花秀开始啦！快看满屏绽放的彩虹烟花！');
              }
            },
            () => {
              open(backFn, -1);
              const palette = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#4ade80', '#fb923c'];
              if (item.id === 'cake') {
                sprites.forEach((sp) => { sp.pose = 'eat'; sp.snack = '🎂'; sp.poseTimer = 5.0; sp.wait = 5.0; spawnConfetti(sp.x, sp.y, 10); });
                AUDIO.playSfx('sfx-win', 0.9);
              } else if (item.id === 'superfire') {
                for (let fi = 0; fi < 10; fi++) {
                  setTimeout(() => {
                    const fxX = camX + 140 + Math.random() * (VW - 280);
                    const fxY = camY + 120 + Math.random() * (VH - 240);
                    spawnConfetti(fxX, fxY, 26);
                    spawnRing(fxX, fxY, palette[fi % palette.length]);
                    AUDIO.playSfx('sfx-boom', 0.55);
                  }, fi * 240);
                }
                sprites.forEach((sp) => { sp.pose = 'cheer'; sp.poseTimer = 4.5; sp.wait = 4.5; });
              } else if (item.id === 'goldegg') {
                spawnConfetti(camX + VW / 2, camY + VH / 2, 42);
                AUDIO.playSfx('sfx-win', 0.95);
              } else if (item.id === 'bubblefest') {
                partyProps = partyProps.filter((pp) => pp.kind !== 'partyBubble');
                for (let i = 0; i < 16; i++) {
                  partyProps.push({
                    kind: 'partyBubble',
                    x: camX + 90 + Math.random() * (VW - 180),
                    y: camY + 100 + Math.random() * (VH - 200),
                    vx: (Math.random() - 0.5) * 48,
                    vy: (Math.random() - 0.5) * 42,
                    r: 22 + Math.random() * 14,
                    col: palette[i % palette.length],
                    ph: Math.random() * 6,
                    age: 0, life: 12,
                  });
                }
                AUDIO.playSfx('sfx-win', 0.85);
                sprites.forEach((sp) => { sp.pose = 'cheer'; sp.poseTimer = 4.0; sp.wait = 4.0; });
              } else if (item.id === 'balloons') {
                partyProps = partyProps.filter((pp) => pp.kind !== 'balloon');
                for (let i = 0; i < 8; i++) {
                  partyProps.push({
                    kind: 'balloon',
                    x: camX + 90 + (i / 7) * (VW - 180),
                    y: camY + VH - 20 + (i % 3) * 35,
                    vy: 52 + (i % 3) * 14,
                    col: palette[i % palette.length],
                    ph: i * 0.9,
                    age: 0, life: 10,
                  });
                }
                spawnConfetti(camX + VW / 2, camY + VH / 2, 36);
                AUDIO.playSfx('sfx-win', 0.88);
              } else if (item.id === 'rockfest') {
                [0, 2, 4, 7, 4, 7, 9, 11].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n % MUSIC_NOTES.length].freq, 0.22), i * 115));
                sprites.forEach((sp) => { sp.pose = 'cheer'; sp.poseTimer = 5.5; sp.wait = 5.5; spawnConfetti(sp.x, sp.y - 12, 12); spawnGlyph(sp.x, sp.y - 34, '🎵'); });
              } else if (item.id === 'airdrop') {
                partyProps = partyProps.filter((pp) => pp.kind !== 'gift');
                for (let i = 0; i < 6; i++) {
                  const tx = camX + 130 + (i / 5) * (VW - 260);
                  const ty = camY + 260 + (i % 2) * 130;
                  partyProps.push({
                    kind: 'gift', x: tx, y: camY - 30 - i * 48, targetY: ty, vy: 115,
                    col: palette[i % palette.length], ph: i * 1.1, age: 0, life: 9,
                  });
                }
                AUDIO.playSfx('sfx-select', 0.85);
              } else if (item.id === 'lanterns') {
                partyProps = partyProps.filter((pp) => pp.kind !== 'lantern');
                panTo(1560, 620);
                for (let i = 0; i < 16; i++) {
                  const onLake = i < 8;
                  partyProps.push({
                    kind: 'lantern',
                    x: onLake ? 1380 + Math.random() * 210 : 1960 + Math.random() * 280,
                    y: onLake ? 495 + Math.random() * 125 : 420 + Math.random() * 520,
                    ph: i * 0.7, age: 0, life: 10,
                  });
                }
                [0, 2, 4, 7, 9].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n % MUSIC_NOTES.length].freq, 0.28), i * 140));
              } else if (item.id === 'parade') {
                [0, 4, 7, 9, 11, 12].forEach((n, i) => setTimeout(() => AUDIO.playNote(MUSIC_NOTES[n % MUSIC_NOTES.length].freq, 0.26), i * 100));
                for (let ri = 0; ri < 6; ri++) {
                  setTimeout(() => {
                    const rx = camX + 180 + Math.random() * (VW - 360);
                    const ry = camY + 160 + Math.random() * (VH - 300);
                    spawnRing(rx, ry, palette[ri % palette.length]);
                    spawnConfetti(rx, ry, 28);
                  }, ri * 220);
                }
                sprites.forEach((sp) => { sp.pose = 'cheer'; sp.poseTimer = 6.0; sp.wait = 6.0; spawnGlyph(sp.x, sp.y - 36, '👑 万岁!'); });
              }
            },
          );
        };
        grid.append(card);
      }

      panel.append(grid);

      // 🪄 10 种全岛天气魔法棒全宽横幅入口（让上面 9 款派对 3×3 齐平，下面 6 款三栖载具 3×2 齐平！）
      const curWObj = PARK_WEATHERS.find((x) => x.id === (save.parkWeather || 'sunny')) || PARK_WEATHERS[0];
      const wCard = document.createElement('button');
      wCard.type = 'button';
      wCard.className = 'decor-card wand-banner-card';
      wCard.innerHTML = `${gameIconHtml('wand', '🪄', 46)}<div class="wand-banner-txt"><b>全岛天气魔法棒（10 种梦幻天气任选）</b><small>当前天气：${curWObj.name} · 点我挥棒切换晴天/樱花/飘雪/流星雨…</small></div><span class="decor-price">${money(WEATHER_WAND_PRICE)}/次</span>`;
      wCard.onclick = () => openWeatherWandModal();
      panel.append(wCard);

      // 🚀 海陆空三栖载具升级行（2 款游船 + 2 款跨海汽车 + 2 款直升飞机 = 6 张卡 3×2 齐平！）
      const vTitle = document.createElement('div');
      vTitle.className = 'monument-hall-title';
      vTitle.textContent = '🚀 海陆空载具升级行（⛵ 游船 · 🚗 跨海汽车 · 🚁 直升飞机）';
      panel.append(vTitle);
      const vGrid = document.createElement('div');
      vGrid.className = 'decor-grid';

      const appendVehicleUpgrades = (tiers, saveKey, iconPrefix, panPt, readyMsg, doneMsg) => {
        const curTier = Math.max(0, Math.min(2, Number(save[saveKey]) || 0));
        for (const tItem of tiers.slice(1)) {
          const owned = curTier >= tItem.tier;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'decor-card' + (owned ? ' owned' : '');
          card.innerHTML = `${gameIconHtml(`${iconPrefix}-${tItem.tier}`, tItem.icon, 48)}<b>${tItem.name}</b><small>${tItem.desc}</small><span class="decor-price">${owned ? '✅ 已拥有' : money(tItem.price)}</span>`;
          card.onclick = () => {
            if (owned) { notify(readyMsg(tItem)); return; }
            if (save.cash < tItem.price) {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-base-need-money', { force: true });
              notify(`💰 升级 ${tItem.name} 还需要 ${money(tItem.price - save.cash)}！`);
              return;
            }
            checkout(
              `升级 ${tItem.name}`, gameIconHtml(`${iconPrefix}-${tItem.tier}`, tItem.icon, 42), tItem.price,
              () => { save[saveKey] = tItem.tier; store(); },
              () => { open(backFn, -1); panTo(panPt[0], panPt[1]); spawnConfetti(panPt[0], panPt[1], 38); notify(doneMsg(tItem)); },
            );
          };
          vGrid.append(card);
        }
      };

      appendVehicleUpgrades(
        FERRY_TIERS, 'ferryTier', 'ferry', [2120, 1130],
        (t) => `✅ 你已经拥有【${t.name}】啦，去东南码头开船吧！`,
        (t) => `${t.icon} 成功升级为【${t.name}】，一次能载 ${t.cap} 只小动物渡海！`,
      );
      appendVehicleUpgrades(
        CAR_TIERS, 'carTier', 'car', [2135, 560],
        (t) => `✅ 你已经拥有【${t.name}】啦，去彩虹跨海大桥开车兜风吧！`,
        (t) => `${t.icon} 成功升级为【${t.name}】，一次能载 ${t.cap} 只小动物飞驰过桥！`,
      );
      appendVehicleUpgrades(
        HELI_TIERS, 'heliTier', 'heli', [1100, 1340],
        (t) => `✅ 你已经拥有【${t.name}】啦，去南岸 H 停机坪飞往第四空岛吧！`,
        (t) => `${t.icon} 成功升级为【${t.name}】，一次能载 ${t.cap} 只小动物直飞第四空岛！`,
      );
      panel.append(vGrid);
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
      panel.append(actions);
    };
    redraw();
  }

  // 🌸 大岛自由沙盒装扮铺（可无限重复购买、买完回岛自选位置摆放，随时可进拆除模式半价回收！）
  function openDecorShop() {
    stopLoop();
    ensurePlacedDecors();
    AUDIO.playVoice('v-decor-open', { force: true });
    const redraw = () => {
      const placed = ensurePlacedDecors();
      show('🌸 岛屿装扮铺', '可重复购买、自动安全摆好，拆掉半价退钱！');
      panel.append(makeWalletStrip());

      const makeMonumentBillVisual = (d) => {
        const billObj = RMB_BILLS.find((b) => b.value === d.billVal);
        if (!billObj) return '';
        const cnt = d.billCount || 1;
        if (cnt >= 10) {
          // 1000元：整整 10 张红钞立体厚叠 + 鎏金银行腰封扎成的「千元厚钞捆」
          const layers = Array.from({ length: 7 }, (_, i) => {
            const lift = (6 - i) * 2.2;
            const shift = (6 - i) * 1.1;
            return `<img class="bill-stack-layer" src="${billObj.img}" alt="" style="transform:translate(${shift}px, ${-lift}px)">`;
          }).join('');
          return `<div class="mon-bill-stage bundle" aria-label="${money(d.price)}"><div class="bill-bundle">${layers}<span class="bill-band"></span><span class="bill-spark s1">✦</span><span class="bill-spark s2">✦</span></div></div>`;
        }
        // 1 张单展 / 2 张双开扇 / 3 张三叶扇 / 5 张华丽孔雀大扇
        const anglesMap = {
          1: [0],
          2: [-9, 9],
          3: [-16, 0, 16],
          5: [-26, -13, 0, 13, 26],
        };
        const angles = anglesMap[cnt] || Array.from({ length: cnt }, (_, i) => (i - (cnt - 1) / 2) * 12);
        const mid = (angles.length - 1) / 2;
        const spread = cnt === 2 ? 12 : cnt === 3 ? 11 : cnt === 5 ? 9.5 : 0;
        const imgs = angles.map((deg, idx) => {
          const dx = (idx - mid) * spread;
          const dy = Math.abs(idx - mid) * (cnt === 5 ? 2.6 : 2.2);
          return `<img class="bill-fan-card" src="${billObj.img}" alt="" style="transform:translate(${dx}px, ${dy}px) rotate(${deg}deg);z-index:${idx + 1}">`;
        }).join('');
        return `<div class="mon-bill-stage fan-${cnt}" aria-label="${money(d.price)}">${imgs}</div>`;
      };

      const makeDecorCard = (d, isMon) => {
        const cnt = placed.filter((it) => it.id === d.id).length;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'decor-card' + (isMon ? ' monument-card' : '') + (cnt > 0 ? ' owned' : '');
        const billBadge = isMon ? makeMonumentBillVisual(d) : '';
        card.innerHTML = `
          ${billBadge}
          ${gameIconHtml(d.id, d.icon, isMon ? 54 : 46, isMon ? 'mon-badge' : '')}
          <b>${d.name}${cnt > 0 ? ` ×${cnt}` : ''}</b>
          <small style="font-size:11.5px;color:${isMon ? '#fef3c7' : '#7c4a21'};">${d.desc}</small>
          <span class="decor-price">${cnt > 0 ? `➕ 再建1座 · ${money(d.price)}` : money(d.price)}</span>
        `;
        card.onclick = () => {
          if (save.cash < d.price) {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-base-need-money', { force: true });
            return;
          }
          let placedItem = null;
          checkout(
            d.name, gameIconHtml(d.id, d.icon, 42), d.price,
            () => {
              // 付款成功瞬间自动选安全空地落位并立即写进存档，绝不会因为忘记点地图而丢失！
              const list = ensurePlacedDecors();
              const spot = findSafeDecorSpot(d.id, list, BASE_BUILDINGS, Object.values(PROPS));
              placedItem = { uid: `dec_${Date.now()}_${decorUidSeq++}`, id: d.id, x: spot.x, y: spot.y };
              list.push(placedItem);
              save.placedDecors = list;
              store();
              AUDIO.playVoice('v-decor-buy', { force: true });
            },
            () => {
              if (!placedItem) { openDecorShop(); return; }
              placingDecor = null;
              removeDecorMode = false;
              open(backFn, -1);
              panTo(placedItem.x, placedItem.y);
              spawnConfetti(placedItem.x, placedItem.y, 34);
              interactParkDecor(placedItem);
              spawnGlyph(placedItem.x, placedItem.y - 24, '✨ 已落成!');
              notify(`✨【${d.name}】已自动摆好！长按或点「🖐️ 整理装饰」可随时挪位置！`);
            },
          );
        };
        return card;
      };

      const monTitle = document.createElement('div');
      monTitle.className = 'monument-hall-title';
      monTitle.textContent = '🏛️ 钞票传奇纪念碑殿堂（50元 · 100元 · 200元 · 300元 · 500元 · 1000元）';
      panel.append(monTitle);
      const monGrid = document.createElement('div');
      monGrid.className = 'decor-grid';
      for (const d of getMonumentDecors()) monGrid.append(makeDecorCard(d, true));
      panel.append(monGrid);

      const parkTitle = document.createElement('div');
      parkTitle.className = 'decor-sec-title';
      parkTitle.textContent = '🌸 乐园游玩设施与梦想奇观';
      panel.append(parkTitle);
      const grid = document.createElement('div');
      grid.className = 'decor-grid';
      for (const d of PARK_DECORS.filter((x) => !x.isMonument)) grid.append(makeDecorCard(d, false));
      panel.append(grid);
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (placed.length > 0) {
        btn(actions, `🖐️ 整理装饰（拖动换位 / 拖进回收桶退半价）`, () => {
          placingDecor = null;
          removeDecorMode = true;
          selectedDecorUid = null;
          open(backFn, -1);
          notify('🖐️ 按住摇晃的装饰直接拖！拖进底部大回收桶半价退钱！');
        });
      }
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
    AUDIO.playVoice('v-codex-open', { force: true });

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
        tip.textContent = '成长路线：3只同级在祭坛手动合体升级（不自动合并）：🌱1 → ⭐2 → 💎3(吐1角) → 👑4(吐5角) → 🌈5(吐1元)！';
        panel.append(tip);

        const grid = document.createElement('div'); grid.className = 'codex-grid';
        const tierSyms = ['🌱', '⭐', '💎', '👑', '🌈'];
        for (const item of animalList) {
          const card = document.createElement('div');
          card.className = 'codex-card' + (item.totalRescued === 0 ? ' locked' : item.maxLv >= 4 ? ' crown' : '');
          const routeHtml = tierSyms
            .map((sym, idx) => `<span class="${item.maxLv >= idx + 1 ? 'done' : ''}">${sym}</span>`)
            .join('<i>→</i>');
          const expTxt = item.maxLv >= 5
            ? `🌈 5阶满级 · 吐${money(item.coinVal)}`
            : item.maxLv >= 3
              ? `${tierSyms[item.maxLv - 1]} ${item.maxLv}阶 · 吐${money(item.coinVal)}`
              : item.maxLv > 0
                ? `${tierSyms[item.maxLv - 1]} ${item.maxLv}阶 · 成长 ${item.exp}/${item.expNeed}`
                : (item.isRare ? '🕹️ 抓娃娃解锁' : '⛺ 营救解锁');

          // 用新版全身绘本小动物引擎直接画图鉴立绘，和草地长一模一样！
          const portrait = document.createElement('canvas');
          portrait.className = 'codex-portrait';
          portrait.width = 156;
          portrait.height = 128;
          const pg = portrait.getContext('2d');
          pg.setTransform(2, 0, 0, 2, 0, 0);
          PARK_ANIMALS_ART.drawFullBodyAnimal(pg, {
            icon: item.icon,
            lv: Math.max(1, item.maxLv || 1),
            x: 36,
            y: item.icon === '🦒' ? 48 : 42,
            dir: 1,
            wait: 1,
            phase: 0,
            pose: item.maxLv >= 4 ? 'wave' : 'idle',
          }, 0.4, { hideBadge: item.totalRescued === 0 });

          card.append(portrait);
          card.insertAdjacentHTML('beforeend', `
            <b class="codex-name">${item.name}</b>
            <div class="evo-route evo-route-5" aria-label="5阶成长路线">${routeHtml}</div>
            <small class="codex-coin">${expTxt}</small>
            <small class="codex-count">累计 ${item.totalRescued} 只</small>
          `);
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
          const uTxt = pl.unit === 'm' ? `${pl.heights[1]} 米` : `${pl.heights[1]} 厘米`;
          card.innerHTML = `
            <div class="codex-ico">${pl.icon}</div>
            <b class="codex-name">${pl.name}</b>
            <span class="codex-badge">${cnt > 0 ? `已收获 ${cnt} 棵 · 📏${uTxt}` : unlocked ? `🌱 📏${uTxt}` : '🔒 打木箱捡种子'}</span>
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
    if (photoMode) return; // 实景拍照取景期间只拖屏选景，绝不误触建筑或小动物！
    // 0. 点右上角小地图 -> 瞬间把镜头平滑滑向所点岛屿位置！
    const mw = 178, mh = 90, mx = VW - mw - 14, my = 12;
    if (vx >= mx && vx <= mx + mw && vy >= my && vy <= my + mh) {
      camX = ((vx - mx) / mw) * PW - VW / 2;
      camY = ((vy - my) / mh) * PH - VH / 2;
      velX = velY = 0;
      clampCam();
      AUDIO.playSfx('sfx-select', 0.4);
      return;
    }

    // 0.3 📍 自选位置摆放模式：点顶部横幅自动落位，点岛上空地直接精准摆下！
    if (placingDecor) {
      const placeAt = (px, py) => {
        const list = ensurePlacedDecors();
        const item = { uid: `dec_${Date.now()}_${decorUidSeq++}`, id: placingDecor.id, x: Math.round(px), y: Math.round(py) };
        list.push(item);
        save.placedDecors = list;
        store();
        placingDecor = null;
        spawnConfetti(item.x, item.y, 34);
        interactParkDecor(item);
        spawnGlyph(item.x, item.y - 24, `✨ 落成!`);
        updateBaseHeader();
      };
      if (Math.abs(vx - VW / 2) < 290 && vy < 64) {
        const def = PARK_DECORS.find((d) => d.id === placingDecor.id);
        placeAt((def?.x || 900) + (Math.random() - 0.5) * 80, (def?.y || 700) + (Math.random() - 0.5) * 60);
        return;
      }
      const wx = vx + camX, wy = vy + camY;
      if (!isValidDecorSpot(placingDecor.id, wx, wy, BASE_BUILDINGS, Object.values(PROPS))) {
        AUDIO.playSfx('sfx-bounce', 0.65);
        spawnGlyph(wx, wy - 12, placingDecor.id === 'duckboat' ? '🦆 请放天鹅湖水面!' : '⚠️ 这里有建筑/湖水!');
        return;
      }
      placeAt(wx, wy);
      return;
    }

    // 0.4 🖐️ 整理装饰模式：短点装饰只选中（绝不误删！），仅点明确「🗑️ 回收」红钮或拖进底部回收桶才半价退钱！
    if (removeDecorMode) {
      if (Math.abs(vx - VW / 2) < 280 && vy < 64) {
        removeDecorMode = false;
        selectedDecorUid = null;
        AUDIO.playSfx('sfx-select', 0.5);
        return;
      }
      const wx = vx + camX, wy = vy + camY;
      const list = ensurePlacedDecors();
      // 1) 若当前已选中某装饰，且点中了它头顶的「🗑️ 回收 +X元」明确按钮 -> 半价回收！
      if (selectedDecorUid) {
        const sel = list.find((it) => it.uid === selectedDecorUid);
        if (sel && Math.abs(wx - sel.x) <= 56 && wy >= sel.y - 72 && wy <= sel.y - 24) {
          recycleDecorByUid(sel.uid);
          return;
        }
      }
      // 2) 短点某装饰 -> 切换选中它（浮出头顶回收钮，绝不直接误删！）
      const hit = list.find((it) => Math.hypot(wx - it.x, wy - it.y) < 58);
      if (hit) {
        selectedDecorUid = selectedDecorUid === hit.uid ? null : hit.uid;
        AUDIO.playSfx('sfx-select', 0.55);
      } else {
        selectedDecorUid = null;
      }
      return;
    }

    // 0.5 点顶部泡泡挑战横幅 -> 重听题目；点牵手横幅 -> 松手！
    if (bubbleRound && Math.abs(vx - VW / 2) < 225 && vy < 64) {
      AUDIO.playVoice(bubbleRound.challenge.voice, { force: true });
      return;
    }
    if (ledSprites.length > 0 && Math.abs(vx - VW / 2) < 300 && vy < 64) {
      ledSprites = [];
      AUDIO.playSfx('sfx-select', 0.45);
      return;
    }

    const x = vx + camX;
    const y = vy + camY;

    // 0.8 点到彩虹泡泡或海上许愿花灯 -> 啵！爆彩花 / 许愿成功提前消散！
    const pbIdx = partyProps.findIndex((pp) => (pp.kind === 'partyBubble' || pp.kind === 'lantern') && !pp.popped && Math.hypot(x - pp.x, y - pp.y) < (pp.r || 24) + 12);
    if (pbIdx >= 0) {
      const pp = partyProps[pbIdx];
      pp.popped = true;
      AUDIO.playSfx('sfx-coin', 0.72);
      spawnConfetti(pp.x, pp.y, 18);
      spawnRing(pp.x, pp.y, pp.col || '#fde047');
      spawnGlyph(pp.x, pp.y - 12, pp.kind === 'lantern' ? '🏮 许愿成功!' : '🫧 啵!');
      return;
    }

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
        spawnGlyph(bub.x, bub.y - 10, ded ? `不对 -${money(ded)}` : '不对哦');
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

    // 4.5 如果正牵着小动物小队：点天鹅湖 -> 整队下水游泳！点沙滩 -> 整队晒太阳！点摩天轮 -> 整队坐吊舱兜风！
    if (ledSprites.length > 0) {
      const inLake = Math.pow((x - 1480) / 160, 2) + Math.pow((y - 560) / 100, 2) <= 1;
      if (inLake) {
        ledSprites.forEach((sp, idx) => {
          sp.activity = { kind: 'walkTo', targetKind: 'swim', tx: 1445 + (idx % 3) * 16, ty: 550 + Math.floor(idx / 3) * 16 };
        });
        spawnRing(1480, 560, '#60efff');
        AUDIO.playSfx('sfx-select', 0.7);
        ledSprites = [];
        return;
      }
      const inBeach = Math.pow((x - 470) / 235, 2) + Math.pow((y - 1075) / 76, 2) <= 1;
      if (inBeach) {
        ledSprites.forEach((sp, idx) => {
          const bx = clamp(x + (idx - (ledSprites.length - 1) / 2) * 32, 330, 610);
          const by = clamp(y + (idx % 2) * 14, 1045, 1105);
          sp.activity = { kind: 'walkTo', targetKind: 'beach', tx: bx, ty: by };
        });
        spawnRing(x, y, '#ffdf49');
        AUDIO.playSfx('sfx-select', 0.7);
        ledSprites = [];
        return;
      }
      const wheelB = BASE_BUILDINGS.find((b) => b.id === 1);
      if (wheelB && save.homes.includes(1) && Math.abs(x - wheelB.x) < 76 && Math.abs(y - wheelB.y) < 64) {
        ledSprites.slice(0, 6).forEach((sp) => {
          sp.activity = { kind: 'walkTo', targetKind: 'wheel', tx: wheelB.x, ty: wheelB.y + 18 };
        });
        spawnRing(wheelB.x, wheelB.y, '#ffce44');
        AUDIO.playSfx('sfx-select', 0.75);
        ledSprites = [];
        return;
      }
    }

    // 5. 点 4 处免费互动设施 + 3 大花钱小铺（抓娃娃机 / 动物帽店 / 场景装饰铺）
    const takeCompanion = () => { if (ledSprites.length > 0) { activeCompanion = ledSprites[0]; ledSprites = []; } };
    if (Math.hypot(x - PROPS.codex.x, y - PROPS.codex.y) < PROPS.codex.r) { openCodex(); return; }
    if (Math.hypot(x - PROPS.picnic.x, y - PROPS.picnic.y) < PROPS.picnic.r) { takeCompanion(); openFeedGame(); return; }
    if (Math.hypot(x - PROPS.fountain.x, y - PROPS.fountain.y) < PROPS.fountain.r) { takeCompanion(); blowBubbles(); return; }
    if (Math.hypot(x - PROPS.train.x, y - PROPS.train.y) < PROPS.train.r) { takeCompanion(); openSortGame(); return; }
    if (Math.hypot(x - PROPS.claw.x, y - PROPS.claw.y) < PROPS.claw.r) { takeCompanion(); openClawMachine(); return; }
    if (Math.hypot(x - PROPS.hat.x, y - PROPS.hat.y) < PROPS.hat.r) { openHatShop(); return; }
    if (Math.hypot(x - PROPS.decor.x, y - PROPS.decor.y) < PROPS.decor.r) { openDecorShop(); return; }
    if (Math.hypot(x - PROPS.english.x, y - PROPS.english.y) < PROPS.english.r) { takeCompanion(); openEnglishGame(); return; }
    if (Math.hypot(x - PROPS.pylab.x, y - PROPS.pylab.y) < PROPS.pylab.r) { takeCompanion(); openPinyinLabGame(); return; }
    if (Math.hypot(x - PROPS.poemtea.x, y - PROPS.poemtea.y) < PROPS.poemtea.r) { takeCompanion(); openPoemTeaGame(); return; }
    if (Math.hypot(x - PROPS.engspeak.x, y - PROPS.engspeak.y) < PROPS.engspeak.r) {
      takeCompanion();
      stopLoop();
      PARK_SCENES_ACADEMY.openEnglishSpeakTheater({
        onReward: (cash, title) => { notify(`🎙️ 《${title}》口语通关 +${money(cash)}！`); },
        onBack: () => open(backFn, -1),
      });
      return;
    }
    if (Math.hypot(x - PROPS.party.x, y - PROPS.party.y) < PROPS.party.r) { openPartyModal(); return; }
    if (Math.hypot(x - PROPS.mirror.x, y - PROPS.mirror.y) < PROPS.mirror.r) {
      save.animalStyle = save.animalStyle === 'head' ? 'body' : 'head';
      store();
      const nowHead = save.animalStyle === 'head';
      spawnConfetti(PROPS.mirror.x, PROPS.mirror.y - 10, 22);
      spawnGlyph(PROPS.mirror.x, PROPS.mirror.y - 26, nowHead ? '😊 变身表情头!' : '🐾 变身全身!');
      AUDIO.playSfx('sfx-win', 0.8);
      notify(nowHead ? '🪞 魔镜变身！全岛小动物已切换为【😊 表情大头】！' : '🪞 魔镜变身！全岛小动物已切换为【🐾 全身绘本】！');
      return;
    }
    if (Math.hypot(x - PROPS.station.x, y - PROPS.station.y) < PROPS.station.r) { openTourTrainModal(); return; }
    if (Math.hypot(x - PROPS.photo.x, y - PROPS.photo.y) < PROPS.photo.r) { enterPhotoMode(1.0); return; }
    if (save.tourTrain?.unlocked && Math.hypot(x - tourLocoPos.x, y - tourLocoPos.y) < 56) {
      AUDIO.playTrainWhistle();
      spawnConfetti(tourLocoPos.x, tourLocoPos.y - 14, 18);
      spawnGlyph(tourLocoPos.x, tourLocoPos.y - 24, '🚂 呜呜—出发!');
      return;
    }

    // 5.5 ⛵ 点跨海轮渡小船或对岸码头 -> 吹笛起航渡海去竹林古诗岛 / 返回主岛！
    if (Math.hypot(x - ferry.x, y - ferry.y) < 76
      || Math.hypot(x - FERRY_DOCK_A.x, y - FERRY_DOCK_A.y) < 56
      || Math.hypot(x - FERRY_DOCK_B.x, y - FERRY_DOCK_B.y) < 56) {
      launchFerryVoyage();
      return;
    }

    // 5.55 ⛵ 点双层桥下穿行的观光小游船 -> 鸣笛溅水花！
    if (Math.hypot(x - canalBoat.x, y - canalBoat.y) < 42) {
      AUDIO.playTrainWhistle();
      spawnConfetti(canalBoat.x, canalBoat.y, 18);
      spawnGlyph(canalBoat.x, canalBoat.y - 24, '⛵ 穿过双层大桥底!');
      return;
    }

    // 5.6 🚗 点跨海汽车或彩虹跨海大桥 -> 嘀嘀发车开过跨海大桥去东侧糖果英语/拼音岛或返回主岛！
    if (Math.hypot(x - crossCar.x, y - crossCar.y) < 76
      || (x >= BRIDGE_X1 - 24 && x <= BRIDGE_X2 + 24 && Math.abs(y - BRIDGE_Y) < 62)) {
      launchCarTrip();
      return;
    }

    // 5.7 🚁 点跨海直升飞机或任意 H 停机坪 -> 旋翼起飞跨越海峡前往第四独立空岛或返回主岛！
    if (Math.hypot(x - heli.x, y - heli.y) < 82
      || Math.hypot(x - HELI_PAD_A.x, y - HELI_PAD_A.y) < 64
      || Math.hypot(x - HELI_PAD_B.x, y - HELI_PAD_B.y) < 64) {
      launchHeliTrip();
      return;
    }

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

    // 6.5 点已装扮的所有自由摆放互动设施（同款多实例各自独立触发烟花/蹦床/滑梯/冰淇淋车/鸭子船等！）
    const placedList = ensurePlacedDecors();
    for (const d of placedList) {
      if (Math.hypot(x - d.x, y - d.y) < 62) {
        interactParkDecor(d);
        return;
      }
    }

    // 7. 点到小动物 -> 牵起它的手（按体型扩大点选半径，大体型更好点！）
    const hitAnimal = sprites.find((s) => {
      const hr = s.lv >= 3 ? 52 : s.lv === 2 ? 44 : 38;
      return s.activity?.kind !== 'wheel' && Math.hypot(x - s.x, y - s.y) < hr;
    });
    if (hitAnimal) {
      if (ledSprites.includes(hitAnimal)) {
        ledSprites = ledSprites.filter((s) => s !== hitAnimal);
        hitAnimal.hop = 0.65;
        spawnGlyph(hitAnimal.x, hitAnimal.y - 18, '👋 松手!');
        AUDIO.playSfx('sfx-select', 0.55);
      } else {
        ledSprites.push(hitAnimal);
        hitAnimal.activity = null;
        hitAnimal.hop = 0.45;
        hitAnimal.pose = 'wave';
        hitAnimal.poseTimer = 1.4;
        hitAnimal.wait = 1.4;
        AUDIO.playSfx('sfx-select', 0.7);
        AUDIO.playVoice('v-pet-lead', { cooldownMs: 5000 });
        spawnGlyph(hitAnimal.x, hitAnimal.y - 20, ledSprites.length > 1 ? `🐾 小队 #${ledSprites.length}!` : (hitAnimal.wish ? `${hitAnimal.wish.icon} 带我去!` : '🐾 牵手!'));
        spawnConfetti(hitAnimal.x, hitAnimal.y, 10);
      }
      return;
    }

    // 8. 点空白草地 -> 严禁呼唤小动物下海！仅同岛小动物欢快跑过来
    const tapIsland = islandOfPoint(x, y);
    if (!tapIsland) {
      spawnRing(x, y, '#bae6fd');
      spawnGlyph(x, y - 10, '🌊');
      AUDIO.playSfx('sfx-select', 0.35);
      return;
    }
    spawnRing(x, y, '#fffce8');
    AUDIO.playSfx('sfx-select', 0.4);
    if (ledSprites.length > 0) {
      const sameIsland = ledSprites.filter((s) => (islandOfPoint(s.x, s.y) || 'main') === tapIsland);
      if (sameIsland.length > 0) {
        sameIsland.forEach((s, idx) => {
          const ang = (idx * Math.PI * 2) / Math.max(1, sameIsland.length);
          const rad = sameIsland.length === 1 ? 0 : 34;
          const gx = x + Math.cos(ang) * rad;
          const gy = y + Math.sin(ang) * rad * 0.75;
          const pt = islandOfPoint(gx, gy) === tapIsland ? { x: gx, y: gy } : { x, y };
          s.tx = pt.x; s.ty = pt.y;
          s.wait = 0; s.hop = 0.5;
        });
      } else {
        const petIsland = islandOfPoint(ledSprites[0].x, ledSprites[0].y) || 'main';
        if (tapIsland === 'poem' || petIsland === 'poem') {
          notify('⛵ 点东南码头的小帆船，带小动物坐船渡海去古诗岛哦！');
        } else if (tapIsland === 'sky' || petIsland === 'sky') {
          notify('🚁 点南岸 H 停机坪的直升飞机，带小动物飞往第四空岛哦！');
        } else {
          notify('🚗 点彩虹大桥上的跨海汽车，带小动物坐车过桥去东岛哦！');
        }
      }
      return;
    }
    sprites.filter((s) => !s.activity && islandOfPoint(s.x, s.y) === tapIsland).slice(0, 6).forEach((s, idx) => {
      const ang = (idx * Math.PI * 2) / 6;
      const gx = x + Math.cos(ang) * 44;
      const gy = y + Math.sin(ang) * 34;
      const pt = islandOfPoint(gx, gy) === tapIsland ? { x: gx, y: gy } : { x, y };
      s.tx = pt.x; s.ty = pt.y;
      s.wait = 0; s.hop = 0.42;
    });
  }

  function bindParkPan(cv) {
    const toView = (e) => {
      const rect = cv.getBoundingClientRect();
      return { vx: ((e.clientX - rect.left) / rect.width) * VW, vy: ((e.clientY - rect.top) / rect.height) * VH };
    };
    const clearHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; } };
    const startDragDecor = (item, wx, wy) => {
      dragDecor = {
        item,
        origX: item.x,
        origY: item.y,
        ox: item.x - wx,
        oy: item.y - wy,
        valid: true,
        moved: false,
        overTrash: false,
      };
      dragging = false;
      AUDIO.playSfx('sfx-select', 0.72);
    };

    cv.onpointerdown = (e) => {
      e.preventDefault();
      cv.setPointerCapture?.(e.pointerId);
      clearHold();
      const { vx, vy } = toView(e);
      const wx = vx + camX, wy = vy + camY;

      // 🖐️ 整理装饰模式下：避开选中项头顶的「🗑️ 回收」红钮，按住任意装饰本体直接拖走！
      if (removeDecorMode) {
        const list = ensurePlacedDecors();
        const sel = selectedDecorUid ? list.find((it) => it.uid === selectedDecorUid) : null;
        const hitTrashPill = sel && Math.abs(wx - sel.x) <= 56 && wy >= sel.y - 72 && wy <= sel.y - 24;
        if (!hitTrashPill) {
          const hit = list.find((it) => Math.hypot(wx - it.x, wy - it.y) < 58);
          if (hit) {
            startDragDecor(hit, wx, wy);
            return;
          }
        }
      } else if (!placingDecor) {
        // 平时逛乐园：长按 0.35 秒任意已摆花圃/设施，直接拎起拖去换位或拖进底部回收桶！
        const hit = ensurePlacedDecors().find((it) => Math.hypot(wx - it.x, wy - it.y) < 58);
        if (hit) {
          holdTimer = setTimeout(() => {
            holdTimer = 0;
            if (dragging && !dragMoved) {
              startDragDecor(hit, wx, wy);
              spawnRing(hit.x, hit.y, '#22c55e');
            }
          }, 350);
        }
      }

      dragging = true;
      dragMoved = false;
      dragStartX = vx; dragStartY = vy;
      dragOriginCamX = camX; dragOriginCamY = camY;
      velX = velY = 0;
    };
    cv.onpointermove = (e) => {
      const { vx, vy } = toView(e);
      if (dragDecor) {
        const nx = clamp(vx + camX + dragDecor.ox, 230, PW - 230);
        const ny = clamp(vy + camY + dragDecor.oy, 170, PH - 160);
        if (Math.hypot(nx - dragDecor.origX, ny - dragDecor.origY) > 6) dragDecor.moved = true;
        dragDecor.item.x = Math.round(nx);
        dragDecor.item.y = Math.round(ny);
        dragDecor.overTrash = Math.abs(vx - VW / 2) < 145 && vy > VH - 122;
        dragDecor.valid = isValidDecorSpot(dragDecor.item.id, dragDecor.item.x, dragDecor.item.y, BASE_BUILDINGS, Object.values(PROPS));
        return;
      }
      if (!dragging) return;
      const dx = vx - dragStartX;
      const dy = vy - dragStartY;
      if (Math.hypot(dx, dy) > 8) {
        dragMoved = true;
        clearHold();
      }
      if (dragMoved) {
        const z = activeZoom();
        if (z < 0.5) return; // 三岛全景航拍已收全貌，无需拖动
        const nextX = clamp(dragOriginCamX - dx / z, 0, Math.max(0, PW - VW / z));
        const nextY = clamp(dragOriginCamY - dy / z, 0, Math.max(0, PH - VH / z));
        velX = (nextX - camX) * 0.7;
        velY = (nextY - camY) * 0.7;
        camX = nextX;
        camY = nextY;
      }
    };
    const endDrag = (e) => {
      clearHold();
      if (dragDecor) {
        const dd = dragDecor;
        dragDecor = null;
        if (dd.overTrash) {
          recycleDecorByUid(dd.item.uid);
          return;
        }
        if (!dd.moved && removeDecorMode) {
          // 整理模式下短点装饰：只选中弹出头顶回收钮，绝不直接误删！
          selectedDecorUid = selectedDecorUid === dd.item.uid ? null : dd.item.uid;
          AUDIO.playSfx('sfx-select', 0.55);
          return;
        }
        if (dd.valid) {
          selectedDecorUid = null;
          store();
          spawnConfetti(dd.item.x, dd.item.y, 18);
          spawnGlyph(dd.item.x, dd.item.y - 20, '✨ 摆好啦!');
          AUDIO.playSfx('sfx-coin', 0.75);
        } else {
          dd.item.x = dd.origX;
          dd.item.y = dd.origY;
          AUDIO.playSfx('sfx-bounce', 0.65);
          spawnGlyph(dd.origX, dd.origY - 18, '↩️ 已回到原位');
        }
        return;
      }
      if (!dragging) return;
      dragging = false;
      if (!dragMoved) {
        const { vx, vy } = toView(e);
        handleParkTap(vx, vy);
      }
    };
    cv.onpointerup = endDrag;
    cv.onpointercancel = () => {
      clearHold();
      if (dragDecor) { dragDecor.item.x = dragDecor.origX; dragDecor.item.y = dragDecor.origY; dragDecor = null; }
      dragging = false;
    };
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (typeof PARK_SCENES_ARCADE !== 'undefined') PARK_SCENES_ARCADE.stopScene();
    if (typeof PARK_SCENES_STUDIO !== 'undefined') PARK_SCENES_STUDIO.stopScene();
    if (typeof TANK_GARAGE !== 'undefined') TANK_GARAGE.stopGarage();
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

    const rightBtns = document.createElement('div');
    rightBtns.style.cssText = 'display:flex;align-items:center;gap:8px;';
    // 顶栏保持极致清爽：所有功能（派对大帐篷/变身魔镜/观光总站/照相馆）全部建筑化放进海岛！
    if (ensurePlacedDecors().length > 0 && !placingDecor) {
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'park-close-btn';
      rmBtn.style.background = removeDecorMode ? '#16a34a' : '#d97706';
      rmBtn.textContent = removeDecorMode ? '✅ 整理好了' : '🖐️ 整理装饰';
      rmBtn.onclick = () => {
        removeDecorMode = !removeDecorMode;
        selectedDecorUid = null;
        rmBtn.style.background = removeDecorMode ? '#16a34a' : '#d97706';
        rmBtn.textContent = removeDecorMode ? '✅ 整理好了' : '🖐️ 整理装饰';
        AUDIO.playSfx('sfx-select', 0.6);
      };
      rightBtns.append(rmBtn);
    }
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'park-close-btn';
    closeBtn.textContent = '✕ 回战场';
    closeBtn.onclick = () => { placingDecor = null; removeDecorMode = false; photoMode = false; photoZoom = 1.0; partyProps = []; stopLoop(); AUDIO.setBgmMode('battle'); backFn(); };
    rightBtns.append(closeBtn);
    head.append(left, rightBtns);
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
    dragTipEl = dragTip;
    canvasWrap.append(dragTip);

    // 📸 实景自由取景底部控制条（仅进入照相馆取景模式时浮现，抓拍时自动隐藏零入镜！）
    const pBar = document.createElement('div');
    pBar.style.cssText = 'position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:rgba(15,23,42,0.88);border:2.5px solid #fde047;z-index:20;box-shadow:0 8px 20px rgba(0,0,0,0.4);';
    const mkCamBtn = (txtLbl, zVal, fn, primary = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = txtLbl;
      if (zVal !== null) b.dataset.zoom = String(zVal);
      b.style.cssText = primary
        ? 'padding:8px 16px;border-radius:999px;border:2.5px solid #fffdf6;background:linear-gradient(180deg,#fde047,#f59e0b);color:#3f220f;font-weight:900;font-size:14px;cursor:pointer;white-space:nowrap;'
        : 'padding:6px 12px;border-radius:999px;border:2px solid #94a3b8;background:#1e293be6;color:#fffdf6;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap;';
      b.onclick = fn;
      return b;
    };
    pBar.append(
      mkCamBtn('🔍 特写', 1.38, () => { AUDIO.playSfx('sfx-select', 0.6); setPhotoZoom(1.38); }),
      mkCamBtn('📷 标准', 1.0,  () => { AUDIO.playSfx('sfx-select', 0.6); setPhotoZoom(1.0); }),
      mkCamBtn('🚁 四岛全景', 0.28, () => { AUDIO.playSfx('sfx-select', 0.6); setPhotoZoom(0.28); }),
      mkCamBtn('📸 咔嚓拍照', null, () => captureCleanPhoto(), true),
      mkCamBtn('✕ 退出', null, () => { AUDIO.playSfx('sfx-select', 0.5); exitPhotoMode(); }),
    );
    photoBarEl = pBar;
    canvasWrap.append(pBar);
    syncPhotoBarUi();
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
    AUDIO.setBgmMode('park');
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
      ledSprites = [sprites[2]];
      sprites[2].wish = ANIMAL_WISHES[0];
      sprites[2].x = 1230; sprites[2].y = 660;
    }
  }

  function demoLineup() {
    // 演示：上排 5 只小兔从 1~5 阶依次排开，下排展示 6 种真实全身走动小动物！
    const topXs = [790, 905, 1020, 1135, 1255];
    const botXs = [760, 865, 970, 1075, 1180, 1285];
    const bunnies = sprites.filter((s) => s.icon === '🐰').sort((a, b) => a.lv - b.lv);
    const others = sprites.filter((s) => s.icon !== '🐰');
    bunnies.slice(0, 5).forEach((s, i) => {
      s.x = topXs[i]; s.tx = topXs[i] + 180; s.y = s.ty = 570; s.wait = 0; s.dir = 1; s.activity = null; s.wish = null;
    });
    others.slice(0, 6).forEach((s, i) => {
      s.x = botXs[i]; s.tx = botXs[i] + (i % 2 ? 180 : -180); s.y = s.ty = 695; s.wait = 0; s.dir = i % 2 ? 1 : -1; s.activity = null; s.wish = null;
    });
  }

  function demoSixActions() {
    // 6 动作同屏展示：走路、挥手打招呼、划水游泳、趴下打盹、捧点心吃、举爪欢呼跳
    const specs = [
      { x: 755,  y: 615, pose: 'walk',  tag: '🚶 走路',   dir: 1 },
      { x: 880,  y: 615, pose: 'wave',  tag: '👋 打招呼', dir: 1 },
      { x: 1005, y: 615, pose: 'eat',   tag: '😋 吃点心', dir: 1, snack: '🍦' },
      { x: 1130, y: 615, pose: 'sleep', tag: '😴 打盹',   dir: 1 },
      { x: 1255, y: 615, pose: 'cheer', tag: '🎉 欢呼跳', dir: 1 },
      { x: 1410, y: 565, pose: 'swim',  tag: '🏊 划水游', dir: -1 },
    ];
    sprites.slice(0, 6).forEach((s, i) => {
      const sp = specs[i];
      s.x = sp.x; s.y = sp.y;
      s.tx = sp.pose === 'walk' ? sp.x + 220 : sp.x;
      s.ty = sp.y;
      s.wait = sp.pose === 'walk' ? 0 : 9;
      s.pose = sp.pose;
      s.poseTimer = 9;
      s.snack = sp.snack || null;
      s.dir = sp.dir;
      s.demoTag = sp.tag;
      s.activity = null;
      s.wish = null;
    });
  }

  function demoHeadExpressions() {
    save.animalStyle = 'head';
    const moods = [
      { x: 750,  y: 620, mood: 'happy',  tag: '😊 眨眼微笑', hat: '👑' },
      { x: 875,  y: 620, mood: 'laugh',  tag: '😆 月牙大笑', hat: '🌈' },
      { x: 1000, y: 620, mood: 'sleep',  tag: '😴 呼噜泡泡', hat: '🧙' },
      { x: 1125, y: 620, mood: 'yummy',  tag: '😋 吐舌馋嘴', hat: '🎀', snack: '🎂' },
      { x: 1250, y: 620, mood: 'starry', tag: '😍 金星闪眼', hat: '🪽' },
      { x: 1375, y: 620, mood: 'wow',    tag: '😮 惊喜圆眼', hat: '🦋' },
    ];
    sprites.slice(0, 6).forEach((s, i) => {
      const m = moods[i];
      s.x = m.x; s.y = m.y; s.tx = m.x; s.ty = m.y;
      s.wait = 9; s.demoMood = m.mood; s.demoTag = m.tag; s.hat = m.hat;
      s.snack = m.snack || null; s.activity = null; s.wish = null;
    });
  }

  return {
    open, stopLoop, panTo, launchFerryVoyage, demoActivities, demoLineup, demoSixActions, demoHeadExpressions,
    dropOffAnimals, openFeedGame, openSortGame, openBankModal, openGreenhouseModal, openClockGame, openPatternGame, openMusicGame, openEnglishGame, openPinyinLabGame, openPoemTeaGame, openClawMachine, openHatShop, openDecorShop, openPartyModal, openWeatherWandModal, openTourTrainModal, openPostcardModal, enterPhotoMode, setPhotoZoom, captureCleanPhoto, openCodex, openSkinModal, triggerEvolve, blowBubbles,
  };
})();
