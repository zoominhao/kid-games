// 🛠️ 全画布 60fps 实体坦克改装工坊（非按钮堆砌！）
// - 直接点坦克车身 6 大部位热点（涂装/车顶/炮管/车头/贴花/尾焰）
// - 从底部木质工具架直接把零件「拖到坦克身上」或轻点飞装，未买也可免费试戴预览
// - 点右侧木靶现场试射新炮管与尾焰，满意点黄铜标牌走 LED 收银机买下！

const TANK_GARAGE = (() => {
  let rafId = 0;

  function stopGarage() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function ensureGarageSave() {
    if (!Array.isArray(save.ownedSkins)) save.ownedSkins = [0];
    if (!save.ownedSkins.includes(0)) save.ownedSkins.push(0);
    if (!Array.isArray(save.ownedToppers)) save.ownedToppers = ['none'];
    if (!save.ownedToppers.includes('none')) save.ownedToppers.push('none');
    if (!Array.isArray(save.ownedBarrels)) save.ownedBarrels = ['classic'];
    if (!save.ownedBarrels.includes('classic')) save.ownedBarrels.push('classic');
    if (!Array.isArray(save.ownedFronts)) save.ownedFronts = ['none'];
    if (!save.ownedFronts.includes('none')) save.ownedFronts.push('none');
    if (!Array.isArray(save.ownedDecals)) save.ownedDecals = ['none'];
    if (!save.ownedDecals.includes('none')) save.ownedDecals.push('none');
    if (!Array.isArray(save.ownedTrails)) save.ownedTrails = ['none'];
    if (!save.ownedTrails.includes('none')) save.ownedTrails.push('none');
    if (!Array.isArray(save.ownedShells)) save.ownedShells = ['classic'];
    if (!save.ownedShells.includes('classic')) save.ownedShells.push('classic');

    // 平滑迁移老存档：旧版 bumper / unicorn 顶饰自动移入车头装甲槽！
    for (const legacyFront of ['bumper', 'unicorn']) {
      if (save.ownedToppers.includes(legacyFront) && !save.ownedFronts.includes(legacyFront)) {
        save.ownedFronts.push(legacyFront);
      }
      if (save.tankTopper === legacyFront) {
        save.tankFront = legacyFront;
        save.tankTopper = 'none';
      }
    }
    if (!save.tankTopper) save.tankTopper = 'none';
    if (!save.tankBarrel) save.tankBarrel = 'classic';
    if (!save.tankFront) save.tankFront = 'none';
    if (!save.tankDecal) save.tankDecal = 'none';
    if (!save.tankTrail) save.tankTrail = 'none';
    if (!save.tankShell) save.tankShell = 'classic';
  }

  const SLOTS = [
    { key: 'paint',  label: '涂装', icon: '🥫', pin: [118, 128], anchor: [204, 158], saveKey: 'skin',       ownedKey: 'ownedSkins',   list: () => TANK_SKINS },
    { key: 'topper', label: '车顶', icon: '🎩', pin: [232, 64],  anchor: [248, 114], saveKey: 'tankTopper', ownedKey: 'ownedToppers', list: () => TANK_TOPPERS },
    { key: 'barrel', label: '炮管', icon: '🔫', pin: [358, 86],  anchor: [324, 134], saveKey: 'tankBarrel', ownedKey: 'ownedBarrels', list: () => TANK_BARRELS },
    { key: 'front',  label: '车头', icon: '🛡️', pin: [386, 178], anchor: [324, 166], saveKey: 'tankFront',  ownedKey: 'ownedFronts',  list: () => TANK_FRONTS },
    { key: 'decal',  label: '贴花', icon: '🏷️', pin: [148, 212], anchor: [232, 168], saveKey: 'tankDecal',  ownedKey: 'ownedDecals',  list: () => TANK_DECALS },
    { key: 'trail',  label: '尾焰', icon: '✨', pin: [76, 180],  anchor: [158, 184], saveKey: 'tankTrail',  ownedKey: 'ownedTrails',  list: () => TANK_TRAILS },
    { key: 'shell',  label: '炮弹', icon: '💥', pin: [410, 124], anchor: [344, 140], saveKey: 'tankShell',  ownedKey: 'ownedShells',  list: () => TANK_SHELLS },
  ];

  function open(api, initialSlot = 'topper') {
    api.stopPark();
    stopGarage();
    ensureGarageSave();
    AUDIO.playVoice('v-skin-open', { force: true });

    const W = 560, H = 414;
    const TANK_X = 252, TANK_Y = 166;
    const TARGET_X = 496, TARGET_Y = 136;
    const SHELF_Y = 290, PAGE_SIZE = 5;

    const st = {
      slotKey: initialSlot || 'topper',
      page: 0,
      preview: {
        paint: save.skin || 0,
        topper: save.tankTopper || 'none',
        barrel: save.tankBarrel || 'classic',
        front: save.tankFront || 'none',
        decal: save.tankDecal || 'none',
        trail: save.tankTrail || 'none',
        shell: save.tankShell || 'classic',
      },
      drag: null,      // { item, x, y, moved, pid }
      mist: [],        // 喷漆/安装火花
      shells: [],      // 试射炮弹
      kick: 0,
      targetWob: 0,
      flyAnim: null,   // 点选飞入坦克动画
    };

    show('🛠️ 坦克实体改装工坊', '直接点坦克部位、把木架零件拖到车上试装，点右边木靶现场试射！');
    const cv = document.createElement('canvas');
    cv.width = W * 2;
    cv.height = H * 2;
    cv.className = 'scene-canvas';
    cv.style.aspectRatio = `${W} / ${H}`;
    const g = cv.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    panel.append(cv);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 回乐园', () => { stopGarage(); api.backToPark(); }, true);
    panel.append(actions);

    const curSlot = () => SLOTS.find((s) => s.key === st.slotKey) || SLOTS[0];
    const isOwned = (slot, item) => item.price === 0 || (save[slot.ownedKey] || []).includes(item.id);
    const activeItem = () => {
      const slot = curSlot();
      const val = st.preview[slot.key];
      return slot.list().find((x) => x.id === val) || slot.list()[0];
    };

    function spawnSparks(x, y, col, n = 20) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 35 + Math.random() * 110;
        st.mist.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 5 + Math.random() * 9, col, life: 0.65 + Math.random() * 0.25 });
      }
    }

    function applyItem(slot, item) {
      st.preview[slot.key] = item.id;
      const col = slot.key === 'paint' ? item.body : '#fde047';
      spawnSparks(TANK_X, TANK_Y - 10, col, 22);
      if (isOwned(slot, item)) {
        save[slot.saveKey] = item.id;
        store();
        AUDIO.playSpray(slot.key === 'paint');
        AUDIO.playVoice(slot.key === 'paint' ? 'v-base-skin' : 'v-tank-mod', { cooldownMs: 2600 });
      } else {
        AUDIO.playSfx('sfx-select', 0.72);
      }
      if (slot.key === 'shell' || slot.key === 'barrel') fireTestShot();
    }

    function buyPreviewed() {
      const slot = curSlot();
      const item = activeItem();
      if (!item || isOwned(slot, item)) return;
      if (save.cash < item.price) {
        AUDIO.playSfx('sfx-bounce', 0.72);
        AUDIO.playVoice('v-base-need-money', { force: true });
        notify(`💰 买 ${item.name} 需要 ${money(item.price)}，先去打坦克赚零花钱吧！`);
        return;
      }
      stopGarage();
      checkout(
        `坦克${slot.label}·${item.name}`,
        `<span class="checkout-emoji">${item.icon || '🥫'}</span>`,
        item.price,
        () => {
          if (!save[slot.ownedKey].includes(item.id)) save[slot.ownedKey].push(item.id);
          save[slot.saveKey] = item.id;
          store();
          AUDIO.playVoice('v-tank-mod', { force: true });
        },
        () => open(api, slot.key),
      );
    }

    function fireTestShot() {
      st.kick = 1;
      const barMeta = TANK_BARRELS.find((b) => b.id === st.preview.barrel) || TANK_BARRELS[0];
      const shMeta = TANK_SHELLS.find((s) => s.id === st.preview.shell) || TANK_SHELLS[0];
      st.shells.push({
        x: TANK_X + 74, y: TANK_Y - 26, vx: 400,
        col: shMeta.id !== 'classic' ? shMeta.col : (barMeta.tip || '#fde047'),
        trail: shMeta.trail || '#f59e0b',
        shellId: shMeta.id,
        barrel: barMeta.id,
        age: 0,
      });
      spawnSparks(TANK_X + 76, TANK_Y - 26, shMeta.col || barMeta.tip || '#fde047', 12);
      AUDIO.playSfx('sfx-shoot', 0.75);
    }

    function toLocal(e) {
      const r = cv.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / Math.max(1, r.width)) * W,
        y: ((e.clientY - r.top) / Math.max(1, r.height)) * H,
      };
    }

    function shelfCards() {
      const items = curSlot().list();
      const maxPage = Math.max(0, Math.ceil(items.length / PAGE_SIZE) - 1);
      st.page = clamp(st.page, 0, maxPage);
      const slice = items.slice(st.page * PAGE_SIZE, st.page * PAGE_SIZE + PAGE_SIZE);
      const cw = 84, gap = 10;
      const totalW = slice.length * cw + Math.max(0, slice.length - 1) * gap;
      const sx = W / 2 - totalW / 2;
      return {
        maxPage,
        cards: slice.map((item, idx) => ({ item, x: sx + idx * (cw + gap), y: SHELF_Y + 18, w: cw, h: 86 })),
      };
    }

    cv.onpointerdown = (e) => {
      const p = toLocal(e);
      // 1) 右侧木靶试射
      if (Math.hypot(p.x - TARGET_X, p.y - TARGET_Y) <= 40) { fireTestShot(); return; }
      // 2) 黄铜购买标牌（预览未拥有配件时出现）
      const act = activeItem();
      const slot = curSlot();
      if (act && !isOwned(slot, act) && p.x >= 165 && p.x <= 395 && p.y >= 242 && p.y <= 278) {
        buyPreviewed();
        return;
      }
      // 3) 6 个发光部位热点（或直接点车身部位）
      for (const s of SLOTS) {
        if (Math.hypot(p.x - s.pin[0], p.y - s.pin[1]) <= 30) {
          st.slotKey = s.key;
          st.page = 0;
          AUDIO.playSfx('sfx-select', 0.6);
          return;
        }
      }
      // 4) 工具架翻页箭头
      const { maxPage, cards } = shelfCards();
      if (maxPage > 0 && p.y >= SHELF_Y + 25 && p.y <= SHELF_Y + 100) {
        if (p.x <= 46) { st.page = Math.max(0, st.page - 1); AUDIO.playSfx('sfx-select', 0.5); return; }
        if (p.x >= W - 46) { st.page = Math.min(maxPage, st.page + 1); AUDIO.playSfx('sfx-select', 0.5); return; }
      }
      // 5) 工具架零件卡：按住可直接拖到坦克上！轻点则飞上车试装！
      for (const c of cards) {
        if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
          st.drag = { item: c.item, startX: p.x, startY: p.y, x: p.x, y: p.y, moved: false, pid: e.pointerId };
          try { cv.setPointerCapture(e.pointerId); } catch {}
          return;
        }
      }
    };

    cv.onpointermove = (e) => {
      if (!st.drag || e.pointerId !== st.drag.pid) return;
      const p = toLocal(e);
      if (Math.hypot(p.x - st.drag.startX, p.y - st.drag.startY) > 10) st.drag.moved = true;
      st.drag.x = p.x;
      st.drag.y = p.y;
    };

    const endDrag = (e) => {
      if (!st.drag) return;
      const d = st.drag;
      st.drag = null;
      try { cv.releasePointerCapture(d.pid); } catch {}
      const slot = curSlot();
      if (!d.moved || d.y < SHELF_Y) {
        // 拖到坦克区松手，或轻点卡片 -> 飞装到坦克上！
        if (!d.moved) st.flyAnim = { sx: d.startX, sy: d.startY, tx: TANK_X, ty: TANK_Y - 14, p: 0, item: d.item, slot };
        applyItem(slot, d.item);
      }
    };
    cv.onpointerup = endDrag;
    cv.onpointercancel = endDrag;

    let prev = 0;
    const render = (nowMs) => {
      if (!document.getElementById('panel')?.open) { stopGarage(); return; }
      const dt = Math.min(0.05, prev ? (nowMs - prev) / 1000 : 0.016);
      prev = nowMs;
      const now = nowMs / 1000;

      st.kick = Math.max(0, st.kick - dt * 6);
      st.targetWob = Math.max(0, st.targetWob - dt * 4);

      const sk = TANK_SKINS[st.preview.paint] || TANK_SKINS[0];
      const barMeta = TANK_BARRELS.find((b) => b.id === st.preview.barrel) || TANK_BARRELS[0];
      const topId = st.preview.topper;
      const frontId = st.preview.front;
      const decalId = st.preview.decal;
      const trailId = st.preview.trail;

      g.clearRect(0, 0, W, H);
      // 工坊背景 + 暖黄舞台聚光灯
      rRect(g, 0, 0, W, H, 18, '#283548', '#4f2a10', 3.5);
      g.fillStyle = 'rgba(254, 240, 138, 0.14)';
      g.beginPath(); g.moveTo(TANK_X - 45, 0); g.lineTo(TANK_X + 45, 0); g.lineTo(TANK_X + 165, 286); g.lineTo(TANK_X - 165, 286); g.closePath(); g.fill();
      // 左上角钱包余钱牌
      rRect(g, 14, 12, 136, 28, 12, '#0d211b', '#d6a449', 2);
      txt(g, `👜 钱包 ${money(save.cash)}`, 82, 26, 12, '#86efac', '');

      // 旋转钢铁转盘
      g.fillStyle = '#94a3b8'; g.strokeStyle = '#1e293b'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(TANK_X, 206, 136, 24, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#cbd5e1';
      g.beginPath(); g.ellipse(TANK_X, 200, 118, 18, 0, 0, Math.PI * 2); g.fill();

      // 拖拽靠近坦克时的金色磁吸光圈！
      if (st.drag && st.drag.moved && st.drag.y < SHELF_Y) {
        circ(g, TANK_X, TANK_Y - 6, 86 + Math.sin(now * 10) * 4, 'rgba(253, 224, 71, 0.14)', '#fde047', 3);
      }

      // ⑥ 实时履带尾焰预览
      if (trailId !== 'none') {
        for (let k = 0; k < 5; k++) {
          const ph = (now * 2.4 + k * 0.2) % 1;
          const tx = TANK_X - 74 - ph * 68;
          const ty = 186 + Math.sin(now * 6 + k) * 6;
          if (trailId === 'rainbow') circ(g, tx, ty, 8 * (1 - ph), `hsl(${(k * 65 + now * 160) % 360},90%,60%)`);
          else if (trailId === 'star') txt(g, '⭐', tx, ty - 14, 15 * (1 - ph * 0.4), '#fde047', '');
          else if (trailId === 'snow') txt(g, '❄️', tx, ty - 10, 14 * (1 - ph * 0.3), '#bae6fd', '');
          else if (trailId === 'fire') circ(g, tx, ty - 4, 11 * (1 - ph), k % 2 ? '#f97316' : '#fde047');
          else if (trailId === 'sakura') txt(g, '🌸', tx, ty - 12, 14 * (1 - ph * 0.3), '#f9a8d4', '');
          else if (trailId === 'electric') txt(g, '⚡', tx, ty - 12, 15 * (1 - ph * 0.3), '#38bdf8', '');
        }
      }

      // 转盘上的大号实体玩具坦克（6 大部位全展示！）
      g.save();
      g.translate(TANK_X - st.kick * 6, TANK_Y);
      g.rotate(Math.sin(now * 1.6) * 0.04);
      // 履带
      rRect(g, -68, 12, 136, 26, 11, '#1e293b', '#0f172a', 2.6);
      for (let wx = -48; wx <= 48; wx += 24) circ(g, wx, 25, 7.5, '#64748b', '#0f172a', 1.6);
      // ① 车身涂装
      rRect(g, -58, -14, 116, 34, 11, sk.body, '#4f2a10', 3);
      rRect(g, -50, -9, 100, 16, 7, sk.top || sk.body, '', 0);
      // ⑤ 车身贴花
      const decalMap = { star: '⭐', bolt: '⚡', heart: '❤️', flame: '🔥', paw: '🐾' };
      if (decalMap[decalId]) txt(g, decalMap[decalId], -10, 3, 22, '#fff', '');
      // ④ 车头装甲
      if (frontId === 'bumper') {
        rRect(g, 56, -12, 12, 32, 4, '#fbbf24', '#4f2a10', 2.5);
        txt(g, '⭐', 62, 4, 11, '#fffbeb', '');
      } else if (frontId === 'unicorn') {
        g.fillStyle = '#f472b6'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(56, -9); g.lineTo(90, -17); g.lineTo(56, 7); g.closePath(); g.fill(); g.stroke();
        txt(g, '✨', 88, -18, 15, '#fde047', '');
      } else if (frontId === 'shark') {
        g.fillStyle = '#ffffff'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2;
        for (let ty = -8; ty <= 10; ty += 9) {
          g.beginPath(); g.moveTo(56, ty - 4); g.lineTo(72, ty); g.lineTo(56, ty + 4); g.closePath(); g.fill(); g.stroke();
        }
      } else if (frontId === 'dozer') {
        rRect(g, 56, -16, 18, 40, 6, '#f59e0b', '#4f2a10', 2.8);
        g.strokeStyle = '#4f2a10'; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(61, -12); g.lineTo(61, 20); g.stroke();
      } else if (frontId === 'energy') {
        g.strokeStyle = '#38bdf8'; g.lineWidth = 4.5;
        g.beginPath(); g.arc(54, 4, 24, -Math.PI * 0.42, Math.PI * 0.42); g.stroke();
      }
      // ③ 炫酷炮管
      const kick = st.kick * 8;
      if (barMeta.id === 'dragon') {
        rRect(g, 22 - kick, -34, 54, 9, 4, barMeta.col, '#0f172a', 2.2);
        rRect(g, 22 - kick, -22, 54, 9, 4, barMeta.col, '#0f172a', 2.2);
        rRect(g, 68 - kick, -36, 10, 25, 3, barMeta.tip, '#4f2a10', 2);
      } else if (barMeta.id === 'trumpet') {
        rRect(g, 22 - kick, -28, 44, 11, 4, barMeta.col, '#4f2a10', 2.4);
        g.fillStyle = barMeta.tip; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(64 - kick, -29); g.lineTo(80 - kick, -38); g.lineTo(80 - kick, -8); g.lineTo(64 - kick, -16); g.closePath(); g.fill(); g.stroke();
      } else {
        rRect(g, 22 - kick, -29, 54, 12, 5, barMeta.col, '#0f172a', 2.4);
        rRect(g, 66 - kick, -32, 13, 18, 4, barMeta.tip, '#4f2a10', 2.2);
      }
      // 炮塔
      rRect(g, -30, -36, 60, 28, 12, sk.top || sk.body, '#4f2a10', 2.8);
      circ(g, 0, -22, 7.5, sk.star || '#fef08a', '#4f2a10', 1.8);
      // ② 炮塔顶饰
      if (topId === 'crown') txt(g, '👑', 0, -50, 30, '#ffd700', '#4f2a10');
      else if (topId === 'bow') txt(g, '🎀', 0, -48, 28, '#f472b6', '#4f2a10');
      else if (topId === 'cat') txt(g, '🐱', 0, -48, 28, '#fff', '#4f2a10');
      else if (topId === 'grad') txt(g, '🎓', 0, -50, 28, '#fff', '#4f2a10');
      else if (topId === 'star') txt(g, '⭐', 0, -50, 28, '#fde047', '#4f2a10');
      else if (topId === 'radar') {
        g.strokeStyle = '#cbd5e1'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, -36); g.lineTo(0, -52); g.stroke();
        g.save(); g.translate(0, -54); g.rotate(Math.sin(now * 5) * 0.6);
        g.strokeStyle = '#38bdf8'; g.lineWidth = 3.5;
        g.beginPath(); g.arc(0, 0, 12, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke();
        circ(g, 0, -4, 3.5, '#ef4444');
        g.restore();
      } else if (topId === 'propeller') {
        const bw = 28 * Math.abs(Math.cos(now * 12)) + 6;
        g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, -36); g.lineTo(0, -50); g.stroke();
        rRect(g, -bw, -54, bw * 2, 7, 3, '#fde047', '#4f2a10', 2);
        circ(g, 0, -50.5, 4.5, '#ef4444', '#4f2a10', 1.5);
      } else if (topId === 'flag') {
        const wv = Math.sin(now * 8) * 4;
        g.strokeStyle = '#fef08a'; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(-48, -14); g.lineTo(-48, -58); g.stroke();
        g.fillStyle = '#ef4444'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(-48, -58); g.lineTo(-82, -50 + wv); g.lineTo(-48, -38); g.closePath(); g.fill(); g.stroke();
      }
      g.restore();

      // 右侧实体「🎯 试射木靶」（点一下坦克当场开炮试射！）
      g.save();
      g.translate(TARGET_X, TARGET_Y);
      g.rotate(Math.sin(st.targetWob * 24) * 0.22 * st.targetWob);
      rRect(g, -5, 22, 10, 48, 3, '#9a5828', '#4f2a10', 2);
      circ(g, 0, 0, 32, '#ef4444', '#4f2a10', 3);
      circ(g, 0, 0, 21, '#fffdf6', '#ef4444', 2);
      circ(g, 0, 0, 10, '#ef4444');
      txt(g, '点我试射', 0, 46, 11, '#fef08a', '#0f172a');
      g.restore();

      // 试射炮弹动画（实时展示 8 款炮弹装饰专属外形与尾迹！）
      for (const sh of st.shells) {
        sh.x += sh.vx * dt;
        sh.age = (sh.age || 0) + dt;
        const sid = sh.shellId || 'classic';
        // 尾焰拖尾
        if (sid === 'rainbow') {
          ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#c084fc'].forEach((rc, ri) => {
            rRect(g, sh.x - 42, sh.y - 8 + ri * 3.5, 36, 3.2, 2, rc);
          });
        } else {
          rRect(g, sh.x - 36, sh.y - 5, 34, 10, 5, sh.trail + 'bb');
        }
        if (sid === 'star') {
          circ(g, sh.x, sh.y, 12, '#fef08a', '#b45309', 2);
          txt(g, '⭐', sh.x, sh.y + 1, 16, '#fff', '');
        } else if (sid === 'candy') {
          circ(g, sh.x, sh.y, 12, '#f472b6', '#4f2a10', 2.2);
          circ(g, sh.x, sh.y, 6, '#38bdf8', '#fef08a', 2);
        } else if (sid === 'heart') {
          circ(g, sh.x, sh.y, 11, '#fda4af', '#be123c', 2);
          txt(g, '💖', sh.x, sh.y + 1, 15, '#fff', '');
        } else if (sid === 'flame') {
          circ(g, sh.x - 6, sh.y, 11, '#ef4444cc');
          circ(g, sh.x, sh.y, 11, '#fb923c', '#7c2d12', 2);
          circ(g, sh.x + 2, sh.y, 5, '#fef08a');
        } else if (sid === 'frost') {
          circ(g, sh.x, sh.y, 12, '#bae6fd', '#0284c7', 2.2);
          txt(g, '❄️', sh.x, sh.y + 1, 15, '#fff', '');
        } else if (sid === 'dragon') {
          circ(g, sh.x, sh.y, 13, '#10b981', '#fde047', 2.6);
          txt(g, '🐉', sh.x, sh.y + 1, 15, '#fff', '');
        } else {
          circ(g, sh.x, sh.y, 10, sh.col, '#4f2a10', 2);
        }
        if (sh.x >= TARGET_X - 24) {
          sh.done = true;
          st.targetWob = 1;
          spawnSparks(TARGET_X - 8, TARGET_Y, sh.col, 18);
          AUDIO.playSfx('sfx-hit', 0.8);
        }
      }
      st.shells = st.shells.filter((s) => !s.done);

      // 6 个发光部位热点针（直接点坦克不同部位切换改装，非一排按钮！）
      for (const s of SLOTS) {
        const active = s.key === st.slotKey;
        g.save();
        g.strokeStyle = active ? '#fde047' : 'rgba(255,255,255,0.35)';
        g.lineWidth = active ? 2.4 : 1.4;
        g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(s.pin[0], s.pin[1]); g.lineTo(s.anchor[0], s.anchor[1]); g.stroke();
        g.restore();
        rRect(g, s.pin[0] - 32, s.pin[1] - 14, 64, 28, 14, active ? '#fbbf24' : 'rgba(30,41,59,0.9)', active ? '#fffdf6' : '#94a3b8', active ? 2.8 : 1.8);
        txt(g, `${s.icon}${s.label}`, s.pin[0], s.pin[1] + 0.5, 11.5, active ? '#4f2a10' : '#f8fafc', '');
      }

      // 中间黄铜信息条 / 一键买下预览配件牌
      const act = activeItem();
      const slot = curSlot();
      if (act && !isOwned(slot, act)) {
        rRect(g, 160, 242, 240, 36, 18, '#f59e0b', '#4f2a10', 3);
        txt(g, `🛒 买下【${act.name}】· ${money(act.price)}`, 280, 260, 13.5, '#fff', '#7c2d12');
      } else if (act) {
        rRect(g, 120, 245, 320, 30, 15, 'rgba(15,23,42,0.75)', '#d6a449', 1.8);
        txt(g, `✅ ${act.name} · ${act.perk || '已装备上车'}`, 280, 260, 12, '#fef08a', '');
      }

      // 底部实体木质工具架（可拖零件上车！）
      rRect(g, 12, SHELF_Y, W - 24, 114, 16, '#8b5122', '#4f2a10', 3.5);
      rRect(g, 20, SHELF_Y + 6, W - 40, 10, 5, '#c98649', '', 0);
      const { maxPage, cards } = shelfCards();
      if (maxPage > 0) {
        circ(g, 32, SHELF_Y + 62, 16, st.page > 0 ? '#fde047' : '#64748b', '#4f2a10', 2);
        txt(g, '◀', 32, SHELF_Y + 62, 13, '#4f2a10', '');
        circ(g, W - 32, SHELF_Y + 62, 16, st.page < maxPage ? '#fde047' : '#64748b', '#4f2a10', 2);
        txt(g, '▶', W - 32, SHELF_Y + 62, 13, '#4f2a10', '');
      }
      for (const c of cards) {
        const owned = isOwned(slot, c.item);
        const picked = st.preview[slot.key] === c.item.id;
        rRect(g, c.x, c.y, c.w, c.h, 12, picked ? '#fef08a' : '#fffdf6', picked ? '#d97706' : '#4f2a10', picked ? 3 : 2.2);
        if (slot.key === 'paint') {
          rRect(g, c.x + 26, c.y + 12, 32, 34, 7, c.item.body, '#4f2a10', 2.2);
          rRect(g, c.x + 33, c.y + 6, 18, 8, 3, '#e2e8f0', '#4f2a10', 1.6);
        } else {
          txt(g, c.item.icon, c.x + c.w / 2, c.y + 28, 28, '#fff', '');
        }
        txt(g, c.item.name, c.x + c.w / 2, c.y + 56, 11, '#3f220f', '');
        txt(g, owned ? (picked ? '✅ 已装' : '已有') : money(c.item.price), c.x + c.w / 2, c.y + 74, 11, owned ? '#15803d' : '#b45309', '');
      }

      // 飞入动画 & 正在拖拽的实体零件
      if (st.flyAnim) {
        st.flyAnim.p = Math.min(1, st.flyAnim.p + dt * 4.5);
        const k = st.flyAnim.p;
        const fx = st.flyAnim.sx + (st.flyAnim.tx - st.flyAnim.sx) * k;
        const fy = st.flyAnim.sy + (st.flyAnim.ty - st.flyAnim.sy) * k - Math.sin(k * Math.PI) * 50;
        txt(g, st.flyAnim.item.icon || '🥫', fx, fy, 30, '#fff', '');
        if (k >= 1) st.flyAnim = null;
      }
      if (st.drag && st.drag.moved) {
        circ(g, st.drag.x, st.drag.y, 26, 'rgba(254, 240, 138, 0.72)', '#d97706', 2.5);
        txt(g, st.drag.item.icon || '🥫', st.drag.x, st.drag.y + 1, 28, '#fff', '');
      }

      // 喷漆雾气与火花粒子
      for (const m of st.mist) {
        m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt * 1.4;
        if (m.life > 0) { g.globalAlpha = m.life * 0.75; circ(g, m.x, m.y, m.r, m.col); g.globalAlpha = 1; }
      }
      st.mist = st.mist.filter((m) => m.life > 0);

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
  }

  return { open, stopGarage, ensureGarageSave };
})();
