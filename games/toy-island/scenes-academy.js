// 第三批 3 大立体活态物理玩具场景（60fps 3D 绘本景深 + 真实机械物理反馈 + 100% MiniMax 真人语音）
// 1) 🧁 3D 英语糖果扭蛋售货机（跑马灯 + 金属螺旋货道推落 3D 双色扭蛋 / 果冻弹性磁吸字母糖豆）
// 2) 🎡 3D 拼音风车工坊（转动铜齿轮传送带 + 冒烟发条小车 + 立体风车塔旋风 / 四声调立体铁轨过山车）
// 3) 🏮 3D 竹林古诗茶亭（青黛山水飘瓣 + 冒热气青瓷茶壶 + 拎起盖朱砂红木大印 / 扇面实时动态水墨风景画）

const PARK_SCENES_ACADEMY = (() => {
  let activeRaf = 0;
  let timers = [];
  let teaMicCleanup = null;

  function stopScene() {
    if (activeRaf) cancelAnimationFrame(activeRaf);
    activeRaf = 0;
    for (const id of timers) clearTimeout(id);
    timers = [];
    if (teaMicCleanup) {
      try { teaMicCleanup(); } catch {}
      teaMicCleanup = null;
    }
  }

  function startLoop(fn) {
    stopScene();
    let prev = 0;
    const step = (now) => {
      if (!document.getElementById('panel')?.open) { stopScene(); return; }
      const dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0.016);
      prev = now;
      fn(dt, now / 1000);
      activeRaf = requestAnimationFrame(step);
    };
    activeRaf = requestAnimationFrame(step);
  }

  function makeStageCanvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w * 2;
    cv.height = h * 2;
    cv.className = 'scene-canvas';
    cv.style.aspectRatio = `${w} / ${h}`;
    const g = cv.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    return { cv, g, w, h };
  }

  function toLogical(cv, w, h, e) {
    const rc = cv.getBoundingClientRect();
    return { x: ((e.clientX - rc.left) / rc.width) * w, y: ((e.clientY - rc.top) / rc.height) * h };
  }

  // 绘制 3D 双色高光透明扭蛋球
  function drawGachaCapsule(g, x, y, r, topCol, icon, labelTxt, squash = 1) {
    g.save();
    g.translate(x, y);
    g.scale(2 - squash, squash);
    // 地面阴影
    g.fillStyle = 'rgba(30, 41, 59, 0.22)';
    g.beginPath(); g.ellipse(0, r * 0.92, r * 0.78, r * 0.22, 0, 0, Math.PI * 2); g.fill();
    // 上半彩色不透明蛋壳
    g.fillStyle = topCol; g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, r, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    // 下半透明玻璃蛋壳
    g.fillStyle = 'rgba(255, 253, 245, 0.92)';
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
    // 中腰金属缝线
    rRect(g, -r - 1, -3.5, r * 2 + 2, 7, 3, '#fde047', '#4f2a10', 1.8);
    // 内部可爱商品图标
    txt(g, icon, 0, 3, Math.round(r * 0.92), '#fff', '');
    // 左上弧形玻璃高光
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, r * 0.72, Math.PI * 1.12, Math.PI * 1.48); g.stroke();
    if (labelTxt) {
      rRect(g, -34, r * 0.62, 68, 21, 9, '#fffbeb', '#4f2a10', 2);
      txt(g, labelTxt, 0, r * 0.62 + 10.5, 12.5, '#4f2a10', '');
    }
    g.restore();
  }

  // =========================================================================
  // 1) 🧁 3D 英语糖果扭蛋售货机（跑马灯 + 金属弹簧推落扭蛋 / 果冻弹性磁吸糖豆）
  // =========================================================================
  function openEnglishVending(ctx) {
    const { show, panel, btn, makePetHostBar, onBack, onWin, deductWrong, roundIdx } = ctx;
    const round = generateEnglishRound(roundIdx);
    const isSpell = round.mode === 'spell';
    show(isSpell ? '🧁 英语糖果售货机 · 拼字母糖豆' : '🧁 英语糖果售货机 · 听音买糖果');
    panel.append(makePetHostBar(isSpell
      ? `把弹跳的字母糖豆拖进发光黄格，拼出【${round.target.zh}】的英文吧！`
      : '点右上角喇叭听英文，按选中的扭蛋，看金属弹簧把它推落出货口！'));

    const { cv, g, w, h } = makeStageCanvas(660, 400);
    panel.append(cv);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🔊 重听英文', () => AUDIO.playVoice(round.target.voice, { force: true }), true);
    btn(actions, '⬅️ 回乐园', () => { stopScene(); onBack(); });
    panel.append(actions);

    let solved = false;
    let dropAnim = null;
    let sparks = [];
    let shakeX = 0;
    let feedback = '';
    let dragTile = null;
    let speakerPulse = 0;

    const capColors = ['#fb7185', '#38bdf8', '#4ade80', '#c084fc'];
    const shelfSlots = round.shelf.map((item, i) => ({
      item,
      col: capColors[i % 4],
      x: 138 + i * 128,
      y: 162,
      coilSpin: 0,
      wobble: 0,
    }));

    const tileSlots = round.letterTiles.map((ch, i) => ({
      ch,
      col: ['#fb7185', '#38bdf8', '#a855f7'][i % 3],
      homeX: 215 + i * 115,
      homeY: 318,
      x: 215 + i * 115,
      y: 318,
      vx: 0,
      wobble: 0,
    }));
    const blankBox = { x: 330, y: 196 };

    AUDIO.playVoiceSequence([isSpell ? 'v-acad-en-spell' : 'v-acad-en-intro', round.target.voice], { force: true });

    const burstCandies = (sx, sy) => {
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2;
        sparks.push({
          x: sx, y: sy,
          vx: Math.cos(a) * (80 + Math.random() * 170),
          vy: Math.sin(a) * (80 + Math.random() * 160) - 70,
          col: ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#fb923c'][i % 5],
          r: 4 + Math.random() * 4,
          life: 1.0,
        });
      }
    };

    const celebrate = (sx, sy) => {
      solved = true;
      burstCandies(sx, sy);
      AUDIO.playSfx('sfx-win', 0.9);
      AUDIO.playVoiceSequence([round.target.voice, 'v-acad-en-win'], { force: true });
      feedback = `✨ ${round.target.word} · ${round.target.zh}！糖果到手啦！`;
      timers.push(setTimeout(() => { stopScene(); onWin(); }, 1450));
    };

    const handleWrong = (obj) => {
      if (obj) obj.wobble = 0.55;
      shakeX = 0.42;
      const pen = deductWrong();
      AUDIO.playSfx('sfx-bounce', 0.72);
      AUDIO.playVoiceSequence(['v-acad-wrong', round.target.voice], { force: true });
      feedback = pen ? `再听听看哦！(-${money(pen)})` : '再仔细听一遍英文读音吧！';
    };

    cv.onpointerdown = (e) => {
      e.preventDefault();
      if (solved) return;
      const pt = toLogical(cv, w, h, e);
      if (Math.hypot(pt.x - 565, pt.y - 62) < 34) {
        speakerPulse = 0.6;
        AUDIO.playVoice(round.target.voice, { force: true });
        return;
      }
      if (!isSpell) {
        for (const sl of shelfSlots) {
          if (Math.hypot(pt.x - sl.x, pt.y - sl.y) < 48) {
            if (sl.item.word === round.target.word) {
              sl.coilSpin = 1.2;
              dropAnim = { item: sl.item, col: sl.col, x: sl.x, y: sl.y, vx: (330 - sl.x) * 0.9, vy: -90, squash: 1, bounced: 0 };
              AUDIO.playSfx('sfx-select', 0.8);
              celebrate(sl.x, sl.y);
            } else {
              handleWrong(sl);
            }
            return;
          }
        }
      } else {
        for (const tl of tileSlots) {
          if (Math.hypot(pt.x - tl.x, pt.y - tl.y) < 38) {
            dragTile = tl;
            cv.setPointerCapture?.(e.pointerId);
            AUDIO.playSfx('sfx-select', 0.6);
            return;
          }
        }
      }
    };
    cv.onpointermove = (e) => {
      if (!dragTile || solved) return;
      const pt = toLogical(cv, w, h, e);
      dragTile.vx = pt.x - dragTile.x;
      dragTile.x = pt.x;
      dragTile.y = pt.y;
    };
    const finishDrag = () => {
      if (!dragTile) return;
      const tl = dragTile;
      dragTile = null;
      tl.vx = 0;
      const movedDist = Math.hypot(tl.x - tl.homeX, tl.y - tl.homeY);
      const nearSlot = Math.hypot(tl.x - blankBox.x, tl.y - blankBox.y) < 105 || movedDist < 12;
      if (nearSlot) {
        if (tl.ch === round.answerLetter) {
          tl.x = blankBox.x; tl.y = blankBox.y;
          celebrate(blankBox.x, blankBox.y);
          return;
        }
        handleWrong(tl);
      }
      tl.x = tl.homeX; tl.y = tl.homeY;
    };
    cv.onpointerup = finishDrag;
    cv.onpointercancel = finishDrag;

    startLoop((dt, now) => {
      shakeX = Math.max(0, shakeX - dt);
      speakerPulse = Math.max(0, speakerPulse - dt);
      for (const sl of shelfSlots) {
        sl.wobble = Math.max(0, sl.wobble - dt);
        sl.coilSpin = Math.max(0, sl.coilSpin - dt);
      }
      for (const tl of tileSlots) tl.wobble = Math.max(0, tl.wobble - dt);
      if (dropAnim) {
        dropAnim.vy += 860 * dt;
        dropAnim.x += dropAnim.vx * dt;
        dropAnim.y += dropAnim.vy * dt;
        dropAnim.squash += (1 - dropAnim.squash) * Math.min(1, dt * 12);
        if (dropAnim.y > 328) {
          dropAnim.y = 328;
          dropAnim.vx *= 0.4;
          if (dropAnim.bounced < 2) {
            dropAnim.vy = dropAnim.bounced === 0 ? -210 : -95;
            dropAnim.squash = 0.72;
            dropAnim.bounced++;
            AUDIO.playSfx('sfx-coin', 0.7);
          } else {
            dropAnim.vy = 0;
          }
        }
      }
      for (const sp of sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 320 * dt; sp.life -= dt; }
      sparks = sparks.filter((s) => s.life > 0);

      const sx = shakeX > 0 ? Math.sin(now * 58) * 6 : 0;
      g.clearRect(0, 0, w, h);
      // 温暖马卡龙糖果店背景
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#ffe4e6'); bg.addColorStop(1, '#fff7ed');
      rRect(g, 0, 0, w, h, 0, bg);
      g.save();
      g.translate(sx, 0);

      // 3D 立体机箱侧面厚度阴影 + 草莓红主体机身
      rRect(g, 48, 22, w - 82, h - 30, 30, '#9f1239', '#4f2a10', 4);
      rRect(g, 38, 14, w - 84, h - 28, 28, '#f43f5e', '#4f2a10', 4);
      // 顶部霓虹跑马灯招牌（12颗交替闪烁金白小灯泡！）
      rRect(g, 54, 26, w - 116, 62, 18, '#fef08a', '#4f2a10', 3.2);
      for (let bi = 0; bi < 14; bi++) {
        const bx = 68 + bi * 38;
        const lit = (Math.floor(now * 5) + bi) % 2 === 0;
        circ(g, bx, 31, 4.2, lit ? '#fff' : '#f59e0b', '#4f2a10', 1);
        circ(g, bx, 83, 4.2, !lit ? '#fff' : '#f59e0b', '#4f2a10', 1);
      }
      txt(g, isSpell ? '🍬 拼词糖果机 · SPELL' : '🧁 3D 扭蛋糖果机 · ENGLISH', 292, 57, 21, '#7c2d12', '');
      // 跳动声音喇叭按钮
      const spSc = 1 + (speakerPulse > 0 ? Math.sin(now * 30) * 0.16 : Math.sin(now * 4) * 0.04);
      g.save(); g.translate(565, 57); g.scale(spSc, spSc);
      circ(g, 0, 0, 24, '#38bdf8', '#4f2a10', 3);
      txt(g, '🔊', 0, 1, 20, '#fff', '');
      g.restore();

      // 深邃玻璃展示柜 + 顶部聚光灯束
      const winG = g.createLinearGradient(0, 100, 0, 278);
      winG.addColorStop(0, '#bae6fd'); winG.addColorStop(1, '#f0f9ff');
      rRect(g, 60, 100, w - 128, 178, 18, winG, '#4f2a10', 3.5);
      // 玻璃斜反射高光
      g.fillStyle = 'rgba(255,255,255,0.42)';
      g.beginPath(); g.moveTo(86, 104); g.lineTo(148, 104); g.lineTo(112, 274); g.lineTo(66, 274); g.closePath(); g.fill();

      if (!isSpell) {
        // 3D 金属货架 + 4 条螺旋推货弹簧！
        rRect(g, 70, 212, w - 148, 18, 6, '#f59e0b', '#4f2a10', 2.8);
        rRect(g, 70, 224, w - 148, 8, 4, '#b45309');
        for (const sl of shelfSlots) {
          // 弹簧金属圈（被选中时高速旋转推出！）
          g.save();
          g.strokeStyle = '#64748b'; g.lineWidth = 3.5;
          for (let ci = 0; ci < 3; ci++) {
            const cy = 198 - ci * 12 + (sl.coilSpin > 0 ? Math.sin(now * 40 + ci) * 6 : 0);
            g.beginPath(); g.ellipse(sl.x, cy, 24, 6, 0, 0, Math.PI * 2); g.stroke();
          }
          g.restore();
          if (dropAnim && dropAnim.item === sl.item) continue;
          const wob = sl.wobble > 0 ? Math.sin(now * 52) * 7 : 0;
          const bob = Math.sin(now * 2.8 + sl.x) * 2.5;
          drawGachaCapsule(g, sl.x + wob, sl.y + bob, 40, sl.col, sl.item.icon, sl.item.zh);
        }
        // 底部深色机械取货口 + 防护翻板
        rRect(g, 170, 290, 320, 76, 18, '#1e293b', '#4f2a10', 3.5);
        rRect(g, 184, 296, 292, 16, 6, '#334155');
        if (!dropAnim) txt(g, '⬇ 点选扭蛋，弹簧立刻推落 ⬇', 330, 336, 14, '#cbd5e1', '');
        if (dropAnim) drawGachaCapsule(g, dropAnim.x, dropAnim.y, 32, dropAnim.col, dropAnim.item.icon, '', dropAnim.squash);
      } else {
        // 拼词模式：3D 实物底座 + 发光字母木块 + Q弹果冻字母糖豆！
        circ(g, 145, 190, 52, '#fffdf5', '#f59e0b', 4);
        txt(g, round.target.icon, 145, 182, 46, '#fff', '');
        rRect(g, 108, 214, 74, 22, 9, '#fef08a', '#4f2a10', 2);
        txt(g, round.target.zh, 145, 225, 13.5, '#7c2d12', '');

        const letters = [...round.target.word];
        const cellW = Math.min(46, Math.floor(335 / letters.length));
        const startX = 232 + (335 - letters.length * (cellW + 6)) / 2;
        letters.forEach((ch, idx) => {
          const lx = startX + idx * (cellW + 6), ly = 162;
          if (idx === round.blankIdx) {
            blankBox.x = lx + cellW / 2; blankBox.y = ly + 28;
            const pulse = solved ? 0 : Math.sin(now * 8) * 2.5;
            rRect(g, lx - pulse, ly - pulse, cellW + pulse * 2, 56 + pulse * 2, 14, solved ? '#86efac' : '#fef08a', solved ? '#16a34a' : '#d97706', 3.5);
            txt(g, solved ? ch : '?', lx + cellW / 2, ly + 29, 28, solved ? '#14532d' : '#b45309', '');
          } else {
            rRect(g, lx, ly + 5, cellW, 54, 13, '#b45309');
            rRect(g, lx, ly, cellW, 54, 13, '#fffdf5', '#4f2a10', 2.6);
            txt(g, ch, lx + cellW / 2, ly + 28, 25, '#3f220f', '');
          }
        });
        txt(g, '拖或点下方果冻糖豆，磁吸拼进黄格子！', 392, 252, 13.5, '#0369a1', '');

        // 糖豆木托盘 + 3D 果冻弹性字母糖豆
        rRect(g, 118, 288, 424, 72, 22, '#fff1f2', '#4f2a10', 3.2);
        for (const tl of tileSlots) {
          if (solved && tl.ch === round.answerLetter) continue;
          const wob = tl.wobble > 0 ? Math.sin(now * 52) * 7 : 0;
          const isDrag = dragTile === tl;
          g.save();
          g.translate(tl.x + wob, tl.y + (isDrag ? -6 : Math.sin(now * 4 + tl.homeX) * 2));
          g.rotate(isDrag ? clamp(tl.vx * 0.025, -0.35, 0.35) : 0);
          if (isDrag) g.scale(1.16, 1.16);
          circ(g, 0, 5, 30, 'rgba(79,42,16,0.28)');
          circ(g, 0, 0, 30, tl.col, '#4f2a10', 3.2);
          // 糖霜高光
          g.fillStyle = 'rgba(255,255,255,0.5)';
          g.beginPath(); g.ellipse(-10, -11, 9, 5, -0.5, 0, Math.PI * 2); g.fill();
          txt(g, tl.ch, 0, 2, 27, '#fff', '#4f2a10');
          g.restore();
        }
      }

      if (feedback) {
        rRect(g, 130, 366, 400, 26, 11, '#fef08a', '#4f2a10', 2);
        txt(g, feedback, 330, 379, 13.5, '#7c2d12', '');
      }
      for (const sp of sparks) circ(g, sp.x, sp.y, sp.r, sp.col);
      g.restore();
    });
  }

  // =========================================================================
  // 2) 🎡 露天草坡全景 · 拼音风车工坊（去白框！实体分叉木轨 + 沿轨飞驰小矿车 + 弹簧弹回 + 安全帽工长 + 48 拼音真人范读！）
  // =========================================================================
  function openPinyinWindmill(ctx) {
    const { show, panel, btn, makePetHostBar, onBack, onWin, deductWrong, roundIdx } = ctx;
    const round = generatePinyinAdvRound(roundIdx);
    const isTones = round.id === 'tones';
    const petIcon = (typeof save !== 'undefined' && save.parkAnimals?.[0]?.icon) || '🐰';
    show(`🎡 拼音风车工坊 · ${round.title}`);
    panel.append(makePetHostBar(round.hint));

    const { cv, g, w, h } = makeStageCanvas(660, 405);
    panel.append(cv);

    const speakCur = () => {
      const c = round.items[itemIdx];
      if (c?.voice) AUDIO.playVoice(c.voice, { force: true });
    };

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🔊 听读音', speakCur, true);
    btn(actions, '⬅️ 回乐园', () => { stopScene(); onBack(); });
    panel.append(actions);

    let itemIdx = 0;
    let dragging = false;
    const HOME = { x: 330, y: 112 };
    let cartPos = { x: HOME.x, y: HOME.y };
    let cartVx = 0;
    let switchDir = 0;      // -1 左轨 / 0 中立 / 1 右轨
    let rideAnim = null;    // { bi, ok, k, dir: 1 | -1, text, col } — 小矿车沿实体木轨飞驰进风车或被弹簧弹回！
    let springPop = round.buckets.map(() => 0);
    let spinBoost = round.buckets.map(() => 0);
    let petCheer = 0;
    let petOops = 0;
    let sparks = [];
    let feedback = round.hint;
    let done = false;

    // 2 座草坡风车塔坐标 OR 4 条四声调高架木轨坐标（零白色方框，直接坐落草坡！）
    const bCount = round.buckets.length;
    const targets = isTones
      ? round.buckets.map((b, i) => ({ ...b, x: 96 + i * 156, y: 288, w: 138, h: 120 }))
      : [
          { ...round.buckets[0], x: 146, y: 278, w: 196, h: 145 },
          { ...round.buckets[1], x: 514, y: 278, w: 196, h: 145 },
        ];

    // 初次进入播报欢迎语后紧跟读出第 1 块拼音木牌标准读音！
    const firstVoice = round.items[0]?.voice;
    if (firstVoice) AUDIO.playVoiceSequence(['v-acad-py-intro', firstVoice], { force: true });
    else AUDIO.playVoice('v-acad-py-intro', { force: true });

    // 计算二次贝塞尔分叉木轨上的点（从中央发车台 -> 左/右风车拱门）
    const forkPt = (bi, k) => {
      const dst = targets[bi];
      const p0x = HOME.x, p0y = HOME.y + 30;
      const p2x = dst.x, p2y = dst.y + 22;
      const cpx = HOME.x + (dst.x - HOME.x) * 0.25;
      const cpy = p0y + 92;
      const u = 1 - k;
      return {
        x: u * u * p0x + 2 * u * k * cpx + k * k * p2x,
        y: u * u * p0y + 2 * u * k * cpy + k * k * p2y,
      };
    };

    // 计算四声调过山车高架木轨曲线点
    const toneTrackPt = (bz, k) => {
      const lx = bz.x - 56, rx = bz.x + 56, cy = bz.y - 8;
      const x = lx + (rx - lx) * k;
      let y = cy;
      if (bz.id === 't1') y = cy - 10;
      else if (bz.id === 't2') y = cy + 22 - k * 46;
      else if (bz.id === 't3') y = k < 0.5 ? (cy - 10 + (k * 2) * 38) : (cy + 28 - ((k - 0.5) * 2) * 42);
      else y = cy - 22 + k * 46;
      return { x, y };
    };

    const launchCartTo = (bi) => {
      const cur = round.items[itemIdx];
      if (!cur || done || rideAnim) return;
      const bz = targets[bi];
      const ok = cur.bucket === bz.id;
      switchDir = bCount === 2 ? (bi === 0 ? -1 : 1) : 0;
      AUDIO.playSfx('sfx-select', 0.8);
      if (ok && isTones) AUDIO.playTrainWhistle();
      rideAnim = { bi, ok, k: 0, phase: 'go', text: cur.text, col: bz.color, voice: cur.voice };
    };

    cv.onpointerdown = (e) => {
      e.preventDefault();
      if (done || rideAnim) return;
      const pt = toLogical(cv, w, h, e);
      // 点发车台右侧小铜铃重听拼音读音
      if (Math.hypot(pt.x - 454, pt.y - 96) < 30) { speakCur(); return; }
      // 点红木道岔扳手快速切向并可拖拽小矿车
      if (Math.hypot(pt.x - cartPos.x, pt.y - cartPos.y) < 68) {
        dragging = true;
        cv.setPointerCapture?.(e.pointerId);
        AUDIO.playSfx('sfx-select', 0.6);
        return;
      }
      // 直接点任意风车塔或声调过山车高架轨 -> 咔哒扳道岔、小矿车沿轨飞驰过去！
      targets.forEach((bz, bi) => {
        if (Math.abs(pt.x - bz.x) < bz.w / 2 + 12 && Math.abs(pt.y - bz.y) < bz.h / 2 + 24) {
          launchCartTo(bi);
        }
      });
    };
    cv.onpointermove = (e) => {
      if (!dragging || done || rideAnim) return;
      const pt = toLogical(cv, w, h, e);
      cartVx = pt.x - cartPos.x;
      cartPos.x = clamp(pt.x, 56, w - 56);
      cartPos.y = clamp(pt.y, 56, h - 44);
      if (bCount === 2) switchDir = cartPos.x < w / 2 - 20 ? -1 : cartPos.x > w / 2 + 20 ? 1 : 0;
    };
    const endCartDrag = () => {
      if (!dragging) return;
      dragging = false; cartVx = 0;
      for (let bi = 0; bi < targets.length; bi++) {
        const bz = targets[bi];
        if (Math.abs(cartPos.x - bz.x) < bz.w / 2 + 18 && Math.abs(cartPos.y - bz.y) < bz.h / 2 + 28) {
          cartPos = { x: HOME.x, y: HOME.y };
          launchCartTo(bi);
          return;
        }
      }
      cartPos = { x: HOME.x, y: HOME.y };
    };
    cv.onpointerup = endCartDrag;
    cv.onpointercancel = endCartDrag;

    // 绘制一辆冒白烟、转铜轮、载着四线三格拼音木牌的可爱发条小矿车
    const drawPinyinMinecart = (x, y, textStr, now, tilt = 0, sc = 1) => {
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.scale(sc, sc);
      // 车底投影
      g.fillStyle = 'rgba(40, 20, 8, 0.24)';
      g.beginPath(); g.ellipse(0, 32, 54, 9, 0, 0, Math.PI * 2); g.fill();
      // 小烟囱与上升白烟圈
      rRect(g, -54, -22, 12, 24, 3, '#334155', '#4f2a10', 2);
      for (let sm = 0; sm < 2; sm++) {
        const sy = -28 - ((now * 26 + sm * 14) % 24);
        circ(g, -48 - sm * 5 + Math.sin(now * 6 + sm) * 3, sy, 5 + sm * 2, 'rgba(255,255,255,0.72)');
      }
      // 红色木质矿车斗
      rRect(g, -58, 4, 116, 22, 7, '#ef4444', '#4f2a10', 2.8);
      rRect(g, -52, 8, 104, 8, 3, '#fca5a5');
      // 转动黄铜辐条车轮
      for (const wx of [-36, 36]) {
        g.save(); g.translate(wx, 26); g.rotate(now * 6);
        circ(g, 0, 0, 10, '#3f220f', '#facc15', 2.6);
        g.strokeStyle = '#fde047'; g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -7); g.lineTo(0, 7); g.stroke();
        g.restore();
      }
      // 竖立在矿车里的清晰四线三格奶油拼音牌
      rRect(g, -52, -46, 104, 54, 12, '#fffdf5', '#6b3b16', 3);
      for (let gi = 0; gi < 4; gi++) {
        const ly = -35 + gi * 10.5;
        g.strokeStyle = (gi === 1 || gi === 2) ? 'rgba(239,68,68,0.34)' : 'rgba(56,189,248,0.38)';
        g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(-42, ly); g.lineTo(42, ly); g.stroke();
      }
      g.font = '900 30px "Nunito", "Arial Rounded MT Bold", Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#29170a';
      g.fillText(textStr, 0, -18);
      g.restore();
    };

    startLoop((dt, now) => {
      petCheer = Math.max(0, petCheer - dt);
      petOops = Math.max(0, petOops - dt);
      for (let i = 0; i < spinBoost.length; i++) spinBoost[i] = Math.max(0, spinBoost[i] - dt);
      for (let i = 0; i < springPop.length; i++) springPop[i] = Math.max(0, springPop[i] - dt);
      for (const sp of sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 220 * dt; sp.life -= dt; }
      sparks = sparks.filter((s) => s.life > 0);

      // 更新小矿车沿轨飞驰 / 弹簧弹回动画
      if (rideAnim) {
        const ra = rideAnim;
        const bz = targets[ra.bi];
        if (ra.phase === 'go') {
          ra.k += dt * (isTones ? 1.45 : 2.15);
          if (ra.k >= 1) {
            if (ra.ok) {
              spinBoost[ra.bi] = 2.2;
              petCheer = 1.2;
              for (let i = 0; i < 28; i++) {
                const a = Math.random() * Math.PI * 2;
                sparks.push({ x: bz.x, y: bz.y - 24, vx: Math.cos(a) * (90 + Math.random() * 140), vy: Math.sin(a) * 140 - 70, col: ['#fde047', bz.color, '#f472b6', '#fff'][i % 4], life: 0.9 });
              }
              AUDIO.playSfx('sfx-coin', 0.88);
              rideAnim = null;
              itemIdx++;
              cartPos = { x: HOME.x, y: HOME.y };
              if (itemIdx >= round.items.length) {
                done = true;
                feedback = '🎉 太棒啦！全部拼音小矿车都进对风车啦！';
                AUDIO.playSfx('sfx-win', 0.95);
                AUDIO.playVoice('v-acad-py-win', { force: true });
                timers.push(setTimeout(() => { stopScene(); onWin(); }, 1250));
              } else {
                const nxt = round.items[itemIdx];
                feedback = `✨ 进对风车啦！下一辆「${nxt.text}」！`;
                if (nxt?.voice) timers.push(setTimeout(() => AUDIO.playVoice(nxt.voice, { force: true }), 320));
              }
            } else {
              // 选错：门口弹出红白弹簧缓冲垫 Duang! 弹回发车台！
              ra.phase = 'bounce';
              ra.k = 1;
              springPop[ra.bi] = 0.7;
              petOops = 1.0;
              const pen = deductWrong();
              AUDIO.playSfx('sfx-bounce', 0.8);
              if (ra.voice) AUDIO.playVoiceSequence(['v-acad-wrong', ra.voice], { force: true });
              else AUDIO.playVoice('v-acad-wrong', { force: true });
              feedback = `Duang！弹簧弹回啦，再听听「${ra.text}」！${pen ? `(-${money(pen)})` : ''}`;
            }
          }
        } else {
          ra.k -= dt * 2.4;
          if (ra.k <= 0) {
            rideAnim = null;
            cartPos = { x: HOME.x, y: HOME.y };
          }
        }
      }

      // === 1. 露天晴空 + 飘动白云 + 层次绿草山坡全景 ===
      g.clearRect(0, 0, w, h);
      const sky = g.createLinearGradient(0, 0, 0, 210);
      sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#e0f2fe');
      rRect(g, 0, 0, w, h, 0, sky);
      // 飘动白云
      for (let ci = 0; ci < 3; ci++) {
        const cx = ((ci * 240 + now * (12 + ci * 4)) % (w + 140)) - 70;
        const cy = 38 + ci * 22;
        circ(g, cx, cy, 18, 'rgba(255,255,255,0.88)');
        circ(g, cx + 18, cy - 5, 22, 'rgba(255,255,255,0.9)');
        circ(g, cx + 38, cy, 16, 'rgba(255,255,255,0.86)');
      }
      // 远山与近景绿草坡
      g.fillStyle = '#86efac';
      g.beginPath(); g.moveTo(0, 225); g.quadraticCurveTo(180, 145, 360, 200); g.quadraticCurveTo(540, 140, w, 210); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
      g.fillStyle = '#4ade80';
      g.beginPath(); g.moveTo(0, 265); g.quadraticCurveTo(330, 210, w, 255); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
      // 草坡小花
      for (const [fx, fy, fc] of [[46, 330, '#fef08a'], [330, 326, '#f472b6'], [612, 332, '#fff'], [260, 344, '#fef08a'], [405, 346, '#38bdf8']]) {
        circ(g, fx, fy, 4.5, fc); circ(g, fx, fy, 1.8, '#f59e0b');
      }

      // === 2. 中央木质高台发车站 + 戴安全帽的小动物工长 + 铜铃听音钮 ===
      rRect(g, 202, 134, 256, 18, 6, '#92400e', '#4f2a10', 2.6);
      for (const lx of [224, 436]) rRect(g, lx - 6, 148, 12, 46, 3, '#7c4a26', '#4f2a10', 2);
      // 戴黄色安全帽的小动物工长站左边挥手！
      const hopY = petCheer > 0 ? Math.abs(Math.sin(now * 18)) * 14 : Math.sin(now * 3.5) * 2;
      g.save();
      g.translate(226, 108 - hopY);
      if (petOops > 0) g.rotate(Math.sin(now * 24) * 0.18);
      circ(g, 0, 12, 22, '#fffdf5', '#4f2a10', 2.4);
      txt(g, petIcon, 0, 14, 28, '#fff', '');
      // 👷 黄色安全帽
      g.fillStyle = '#facc15'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(0, -6, 15, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      rRect(g, -18, -8, 36, 5, 2.5, '#eab308', '#4f2a10', 1.8);
      if (petCheer > 0) txt(g, '❤️', 20, -16, 16, '#fff', '');
      g.restore();
      // 右侧黄铜发声铃铛（点击重听拼音读音！）
      circ(g, 454, 96, 22, '#fbbf24', '#4f2a10', 2.8);
      txt(g, '🔊', 454, 97, 19, '#fff', '');

      // === 3. 实体分叉木轨（2 风车模式）与立体露天风车塔 / 4 条四声调过山车高架轨 ===
      if (!isTones) {
        // 先画左右两条弧形分叉木轨 + 枕木
        targets.forEach((bz, bi) => {
          const activeTrack = (bi === 0 && switchDir === -1) || (bi === 1 && switchDir === 1);
          for (let s = 1; s < 14; s++) {
            const pA = forkPt(bi, s / 14);
            rRect(g, pA.x - 12, pA.y - 4, 24, 8, 2, '#92400e', '#4f2a10', 1.4);
          }
          g.strokeStyle = activeTrack ? '#fde047' : '#6b3b16'; g.lineWidth = 10; g.lineCap = 'round';
          g.beginPath();
          for (let s = 0; s <= 20; s++) {
            const pA = forkPt(bi, s / 20);
            if (s === 0) g.moveTo(pA.x, pA.y); else g.lineTo(pA.x, pA.y);
          }
          g.stroke();
          g.strokeStyle = activeTrack ? '#fffdf5' : '#cbd5e1'; g.lineWidth = 3.5; g.stroke();
        });
        // 中央道岔信号灯 + 红木扳手
        rRect(g, 318, 162, 24, 30, 6, '#334155', '#4f2a10', 2);
        circ(g, 330, 177, 6, switchDir === 0 ? '#facc15' : '#4ade80');

        // 两座直接立在绿草山坡上的 3D 立体木风车塔（零白框！）
        targets.forEach((bz, bi) => {
          const isHover = dragging && Math.abs(cartPos.x - bz.x) < bz.w / 2 + 12 && Math.abs(cartPos.y - bz.y) < bz.h / 2 + 24;
          const sc = isHover ? 1.07 : 1;
          g.save();
          g.translate(bz.x, bz.y);
          g.scale(sc, sc);
          // 地面投影
          g.fillStyle = 'rgba(20, 83, 45, 0.28)';
          g.beginPath(); g.ellipse(0, 56, 72, 16, 0, 0, Math.PI * 2); g.fill();
          // 梯形石砌奶油塔身
          g.fillStyle = isHover ? '#fef08a' : '#fffbeb'; g.strokeStyle = '#4f2a10'; g.lineWidth = 3.2;
          g.beginPath(); g.moveTo(-52, 52); g.lineTo(-34, -44); g.lineTo(34, -44); g.lineTo(52, 52); g.closePath(); g.fill(); g.stroke();
          // 底部石块腰线
          rRect(g, -54, 38, 108, 16, 6, '#cbd5e1', '#4f2a10', 2.4);
          // 拱形小火车入洞大门
          g.fillStyle = '#3f220f';
          g.beginPath(); g.arc(0, 32, 22, Math.PI, 0); g.lineTo(22, 52); g.lineTo(-22, 52); g.closePath(); g.fill();
          // 选错弹出的红白弹簧缓冲垫！
          if (springPop[bi] > 0) {
            const ext = Math.sin(springPop[bi] * Math.PI * 4) * 10 + 18;
            rRect(g, -22, 24 - ext * 0.4, 44, 14, 5, '#ef4444', '#fffdf5', 2.4);
          }
          // 尖顶彩瓦屋顶 + 旋转 4 叶巨型彩虹风车！
          g.fillStyle = bz.color; g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(-48, -40); g.lineTo(0, -84); g.lineTo(48, -40); g.closePath(); g.fill(); g.stroke();
          g.save();
          g.translate(0, -30);
          g.rotate(now * (1.3 + spinBoost[bi] * 10));
          for (let k = 0; k < 4; k++) {
            g.rotate(Math.PI / 2);
            rRect(g, -7, -60, 14, 54, 5, k % 2 ? bz.color : '#fde047', '#4f2a10', 2.2);
            rRect(g, -3, -54, 6, 40, 2, 'rgba(255,255,255,0.45)');
          }
          circ(g, 0, 0, 11, '#fffdf5', '#4f2a10', 2.8);
          g.restore();
          // 悬挂在风车底座前方的木牌路标
          rRect(g, -74, 54, 148, 30, 12, bz.color, '#4f2a10', 2.6);
          txt(g, bz.label, 0, 69.5, 16, '#fff', '');
          g.restore();
        });
      } else {
        // 4 条露天草坡「四声调立体木质过山车高架轨」（零白框！）
        targets.forEach((bz, bi) => {
          const isHover = dragging && Math.abs(cartPos.x - bz.x) < bz.w / 2 + 10 && Math.abs(cartPos.y - bz.y) < bz.h / 2 + 24;
          // 高架桥立柱支架
          for (let s = 0; s <= 4; s++) {
            const pT = toneTrackPt(bz, s / 4);
            rRect(g, pT.x - 4, pT.y + 3, 8, (bz.y + 42) - pT.y, 2, '#92400e', '#4f2a10', 1.6);
          }
          // 彩色过山车双轨
          g.strokeStyle = isHover ? '#fde047' : bz.color; g.lineWidth = 10; g.lineCap = 'round';
          g.beginPath();
          for (let s = 0; s <= 20; s++) {
            const pT = toneTrackPt(bz, s / 20);
            if (s === 0) g.moveTo(pT.x, pT.y); else g.lineTo(pT.x, pT.y);
          }
          g.stroke();
          g.strokeStyle = '#fffdf5'; g.lineWidth = 3; g.stroke();
          // 底座鲜明木牌
          rRect(g, bz.x - 56, bz.y + 40, 112, 30, 12, bz.color, '#4f2a10', 2.6);
          txt(g, bz.label, bz.x, bz.y + 55.5, 15, '#fff', '');
        });
      }

      // === 4. 绘制正在发车台待命 / 拖拽中 / 沿轨飞驰中的发条小矿车！ ===
      const cur = round.items[itemIdx];
      if (rideAnim) {
        const ra = rideAnim;
        const pos = isTones ? toneTrackPt(targets[ra.bi], clamp(ra.k, 0, 1)) : forkPt(ra.bi, clamp(ra.k, 0, 1));
        const sc = isTones ? 0.68 : (1 - ra.k * 0.25);
        drawPinyinMinecart(pos.x, pos.y - 12, ra.text, now, ra.phase === 'bounce' ? Math.sin(now * 40) * 0.16 : 0, sc);
      } else if (cur && !done) {
        const bob = dragging ? -6 : Math.sin(now * 4.5) * 2;
        drawPinyinMinecart(cartPos.x, cartPos.y + bob, cur.text, now, dragging ? clamp(cartVx * 0.02, -0.25, 0.25) : 0, dragging ? 1.06 : 1);
      }

      // 底部轻巧木牌提示
      rRect(g, 82, 372, 496, 26, 11, 'rgba(255, 251, 235, 0.94)', '#7c4a26', 2);
      txt(g, feedback, 330, 385, 13, '#7c2d12', '');
      for (const sp of sparks) circ(g, sp.x, sp.y, 5.5, sp.col);
    });
  }

  // 🏮 绘本东方意境：随当前古诗动态渲染溪畔风物 + 红柱飞檐茶亭 + 亭中执笔挥毫的唐代小诗人！
  function drawPoetPavilionScene(g, poemTitle, petIcon, now, brushAnim, cheerAnim, voiceLvl) {
    // 1. 晨雾青黛山水天空与流动碧溪（左侧意境画幅 0..272）
    const sky = g.createLinearGradient(0, 0, 0, 425);
    const isSunset = poemTitle.includes('鹳雀楼') || poemTitle.includes('出塞') || poemTitle.includes('凉州词');
    sky.addColorStop(0, isSunset ? '#fed7aa' : '#bae6fd');
    sky.addColorStop(0.52, isSunset ? '#fef3c7' : '#ecfdf5');
    sky.addColorStop(1, '#bbf7d0');
    rRect(g, 0, 0, 680, 425, 0, sky);

    // 天边红日或明月
    if (poemTitle.includes('出塞') || poemTitle.includes('凉州词')) {
      circ(g, 74, 62, 26, '#fef08a', '#fde04766', 8);
    } else {
      circ(g, 66, 62, 24, isSunset ? '#fb923c' : '#fde047', 'rgba(253, 224, 71, 0.35)', 8);
    }

    // 层叠青黛淡墨远山
    g.fillStyle = 'rgba(15, 118, 110, 0.22)';
    g.beginPath();
    g.moveTo(0, 235); g.quadraticCurveTo(95, 115, 195, 190);
    g.quadraticCurveTo(285, 125, 385, 215); g.lineTo(385, 425); g.lineTo(0, 425); g.closePath(); g.fill();
    g.fillStyle = 'rgba(20, 184, 166, 0.16)';
    g.beginPath();
    g.moveTo(0, 280); g.quadraticCurveTo(130, 185, 260, 255);
    g.lineTo(290, 425); g.lineTo(0, 425); g.closePath(); g.fill();

    // 蜿蜒流淌的溪水与绿岸
    g.fillStyle = '#38bdf866';
    g.beginPath();
    g.moveTo(0, 330); g.quadraticCurveTo(140, 312, 290, 344);
    g.lineTo(290, 425); g.lineTo(0, 425); g.closePath(); g.fill();
    for (let wi = 0; wi < 4; wi++) {
      const wx = ((wi * 74 + now * 26) % 255) + 12;
      rRect(g, wx, 346 + (wi % 2) * 18, 28, 3.5, 2, 'rgba(255,255,255,0.68)');
    }

    // 随当前古诗自动变化的溪畔/山间动态风物！
    if (poemTitle.includes('咏鹅')) {
      txt(g, '🦢', 88 + Math.sin(now * 1.8) * 16, 362, 28, '#fff', '');
      txt(g, '🦢', 162 - Math.sin(now * 1.5) * 14, 378, 22, '#fff', '');
    } else if (poemTitle.includes('江南') || poemTitle.includes('小池') || poemTitle.includes('池上')) {
      txt(g, '🪷', 72, 356, 26, '#fff', '');
      txt(g, '🪷', 175, 366, 22, '#fff', '');
      txt(g, '🐟', 124 + Math.sin(now * 2.6) * 24, 382, 18, '#fff', '');
    } else if (poemTitle.includes('敕勒歌')) {
      txt(g, '🐄', 72 + Math.sin(now * 0.9) * 8, 354, 24, '#fff', '');
      txt(g, '🐑', 142 - Math.sin(now * 1.1) * 8, 362, 22, '#fff', '');
    } else if (poemTitle.includes('鹿柴')) {
      txt(g, '🦌', 98 + Math.sin(now * 1.2) * 10, 356, 26, '#fff', '');
      txt(g, '🌲', 42, 344, 24, '#fff', '');
    } else if (poemTitle.includes('送元二') || poemTitle.includes('芙蓉楼') || poemTitle.includes('赠汪伦')) {
      txt(g, '⛵', 112 + Math.sin(now * 1.6) * 22, 362, 26, '#fff', '');
    } else {
      txt(g, '🌸', 76, 356, 20, '#fff', '');
      txt(g, '🐦', 160 + Math.sin(now * 2.5) * 14, 88 + Math.cos(now * 3) * 6, 18, '#fff', '');
    }

    // 摇曳翠竹林（亭左右护竹）
    for (const [bx, h0] of [[24, 350], [44, 330], [238, 335]]) {
      const sw = Math.sin(now * 1.8 + bx) * 5;
      g.strokeStyle = '#15803d'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(bx, h0); g.quadraticCurveTo(bx + sw, h0 - 120, bx + sw * 1.6, 52); g.stroke();
      for (let ly = 110; ly < 260; ly += 48) {
        g.fillStyle = '#22c55e';
        g.beginPath(); g.ellipse(bx + sw + 10, ly, 11, 4, -0.35, 0, Math.PI * 2); g.fill();
      }
    }

    // 2. 溪畔红柱青瓦观景茶亭（x 中心约 142）
    const px = 142, py = 238;
    // 石砌亭台底座与台阶
    rRect(g, px - 102, py + 76, 204, 22, 7, '#cbd5e1', '#4f2a10', 2.8);
    rRect(g, px - 86, py + 62, 172, 18, 6, '#e2e8f0', '#4f2a10', 2.4);
    // 左右红木立柱与栏杆
    for (const cx of [px - 74, px + 74]) rRect(g, cx - 7, py - 56, 14, 122, 4, '#b91c1c', '#4f2a10', 2.6);
    rRect(g, px - 80, py + 32, 160, 8, 3, '#9a3412', '#4f2a10', 2);
    // 青瓦翘角双层飞檐亭顶 + 金色宝顶
    g.fillStyle = '#0f766e'; g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(px - 108, py - 46); g.quadraticCurveTo(px - 56, py - 68, px, py - 108);
    g.quadraticCurveTo(px + 56, py - 68, px + 108, py - 46);
    g.quadraticCurveTo(px, py - 56, px - 108, py - 46); g.closePath();
    g.fill(); g.stroke();
    circ(g, px, py - 110, 8, '#fde047', '#4f2a10', 2.2);
    // 亭匾「诗意亭」
    rRect(g, px - 34, py - 60, 68, 22, 6, '#7c2d12', '#fde047', 2);
    txt(g, '诗意亭', px, py - 49, 12, '#fef08a', '');
    // 亭檐摇曳红灯笼（写对/背诵时金光大亮！）
    const lanternGlow = brushAnim > 0 || voiceLvl > 0.05;
    for (const lx of [px - 88, px + 88]) {
      const sway = Math.sin(now * 3.2 + lx) * 3;
      if (lanternGlow) circ(g, lx + sway, py - 24, 20, 'rgba(253, 224, 71, 0.35)');
      circ(g, lx + sway, py - 24, 11, '#ef4444', '#fde047', 2);
      txt(g, '诗', lx + sway, py - 23, 10, '#fef08a', '');
    }

    // 3. 亭中端坐挥毫的唐代小诗人！（青白汉服 + 黑纱诗冠 + 动感执笔挥毫！）
    const breath = Math.sin(now * 3) * 1.8;
    const wave = brushAnim > 0 ? Math.sin(now * 28) * 0.45 : Math.sin(now * 2.5) * 0.08 + voiceLvl * 0.5;
    g.save();
    g.translate(px - 8, py + 12 + breath);
    // 青白交领汉服衣身
    g.fillStyle = '#e0f2fe'; g.strokeStyle = '#1e3a5f'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-28, 36); g.quadraticCurveTo(-24, -4, 0, -8); g.quadraticCurveTo(24, -4, 28, 36); g.closePath(); g.fill(); g.stroke();
    // 蓝色交叉衣领与玉带
    g.strokeStyle = '#0284c7'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-10, -4); g.lineTo(6, 18); g.moveTo(10, -4); g.lineTo(-4, 14); g.stroke();
    rRect(g, -22, 18, 44, 7, 3, '#0284c7', '#1e3a5f', 1.6);
    circ(g, 0, 21.5, 4, '#fde047');
    // 圆润笑脸 + 诗冠黑发髻
    circ(g, 0, -24, 18, '#ffedd5', '#4f2a10', 2.4);
    g.fillStyle = '#1e293b';
    g.beginPath(); g.arc(0, -28, 17, Math.PI * 1.06, Math.PI * 1.94); g.fill();
    rRect(g, -9, -48, 18, 11, 4, '#1e293b', '#fde047', 1.6); // 儒雅小诗冠
    // 开心眉眼与微笑
    circ(g, -6, -24, 2.2, '#29170a'); circ(g, 6, -24, 2.2, '#29170a');
    circ(g, -10, -19, 3, '#fda4af88'); circ(g, 10, -19, 3, '#fda4af88');
    g.strokeStyle = '#7c2d12'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, -20, 4.5, 0.15, Math.PI - 0.15); g.stroke();
    // 挥毫右手 + 狼毫毛笔（写字或背诵时舞动金墨弧光！）
    g.save();
    g.translate(18, 6);
    g.rotate(-0.6 + wave);
    rRect(g, -4, -4, 24, 10, 5, '#bae6fd', '#1e3a5f', 2);
    g.strokeStyle = '#7c4a26'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(16, -2); g.lineTo(36, -18); g.stroke();
    circ(g, 38, -20, 4.5, '#1e293b');
    if (brushAnim > 0) circ(g, 40, -22, 10 + Math.sin(now * 24) * 3, 'rgba(253, 224, 71, 0.45)', '#f59e0b', 2);
    g.restore();
    g.restore();

    // 亭内胡桃木诗案 + 冒热气青瓷茶壶 + 砚台
    rRect(g, px - 56, py + 40, 112, 18, 5, '#92400e', '#4f2a10', 2.6);
    rRect(g, px - 46, py + 56, 10, 16, 2, '#7c4a26'); rRect(g, px + 36, py + 56, 10, 16, 2, '#7c4a26');
    // 青瓷茶壶与袅袅茶烟
    circ(g, px + 30, py + 34, 10, '#5eead4', '#0f766e', 2);
    for (let st = 0; st < 2; st++) {
      const sy = py + 18 - ((now * 18 + st * 11) % 20);
      circ(g, px + 30 + Math.sin(now * 4 + st) * 3, sy, 3.5, 'rgba(255,255,255,0.65)');
    }
    // 墨砚
    rRect(g, px - 36, py + 33, 20, 8, 3, '#334155', '#0f172a', 1.6);

    // 陪伴小动物坐在亭前草地一起听诗鼓掌！
    const petHop = cheerAnim > 0 ? Math.abs(Math.sin(now * 18)) * 12 : Math.sin(now * 3) * 2;
    circ(g, px + 76, py + 84 - petHop, 18, '#fffdf5ee', '#4f2a10', 2.2);
    txt(g, petIcon, px + 76, py + 85 - petHop, 23, '#fff', '');
    if (cheerAnim > 0) txt(g, '❤️', px + 92, py + 62 - petHop, 14, '#fff', '');
  }

  // =========================================================================
  // 3) 🏮 诗意观景茶亭（亭中动态唐代诗人 + 整首全诗逐句写满 & 盲背显墨字双模式！）
  // =========================================================================
  function openPoemTeaHouse(ctx) {
    const { show, panel, btn, makePetHostBar, onBack, onWin, deductWrong, roundIdx } = ctx;
    const pool = typeof getActivePoemPool === 'function' ? getActivePoemPool(save) : POEM_CATALOG;
    const poem = pool[((roundIdx % pool.length) + pool.length) % pool.length];
    const pack = buildFullPoemFillSteps(poem, Math.floor(Math.abs(roundIdx) / Math.max(1, pool.length)));
    if (!pack) { onBack(); return; }

    const petIcon = (typeof save !== 'undefined' && save.parkAnimals?.[0]?.icon) || '🐰';
    const fullChars = [...pack.lines.join('')];
    let mode = 'write'; // 'write' 写全整首诗 | 'recite' 盲背整首显墨字
    let stepIdx = 0;
    let solved = false;
    let poetBrush = 0;
    let petCheer = 0;
    let sparks = [];
    let feedback = `请逐句补全《${poem.title}》整首诗，也可随时点下方「🎤 盲背整首」！`;
    let peekUntil = 0;
    let revealedCount = 0;
    let heardText = '';
    let micState = 'idle'; // 'idle' | 'listening' | 'denied'
    let voiceLvl = 0;
    let speakAcc = 0;
    let abovePrev = false;

    // 独立本地麦克风 + Web Speech 盲背识字（离开场景自动彻底释放！）
    let micStream = null, micCtx = null, micAnalyser = null, micBuf = null, speechRec = null;
    const stopTeaMic = () => {
      if (speechRec) { try { speechRec.onend = null; speechRec.stop(); } catch {} speechRec = null; }
      if (micStream) { try { micStream.getTracks().forEach((tr) => tr.stop()); } catch {} micStream = null; }
      if (micCtx) { try { micCtx.close(); } catch {} micCtx = null; }
      micAnalyser = null; micBuf = null;
      if (micState === 'listening') micState = 'idle';
    };
    teaMicCleanup = stopTeaMic;

    const homophones = typeof SONIC_HOMOPHONES !== 'undefined' ? SONIC_HOMOPHONES : [];
    const sameSound = (a, b) => a === b || homophones.some((grp) => grp.includes(a) && grp.includes(b));

    const celebrateAll = (msg) => {
      if (solved) return;
      solved = true;
      stopTeaMic();
      poetBrush = 1.6;
      petCheer = 1.8;
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * Math.PI * 2;
        sparks.push({ x: 470, y: 170, vx: Math.cos(a) * 160, vy: Math.sin(a) * 140 - 40, col: ['#dc2626', '#fbbf24', '#f472b6', '#34d399'][i % 4], life: 1.0 });
      }
      AUDIO.playSfx('sfx-win', 0.92);
      AUDIO.playVoice('v-acad-poem-win', { force: true });
      feedback = msg;
      timers.push(setTimeout(() => { stopScene(); onWin(); }, 1450));
    };

    const advanceRecite = (n = 1) => {
      if (solved || mode !== 'recite') return;
      revealedCount = clamp(revealedCount + Math.max(1, n), 0, fullChars.length);
      poetBrush = 0.7;
      petCheer = 0.6;
      AUDIO.playSfx('sfx-coin', 0.65);
      if (revealedCount >= fullChars.length) {
        celebrateAll(`🎤 太棒啦！整首《${poem.title}》一字不差背下来啦！`);
      }
    };

    const startTeaMic = async () => {
      if (solved || micState === 'listening') return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        micState = 'denied';
        feedback = '🔇 未开放麦克风，可点「✍️ 写全整首」完成挑战！';
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = new AC();
        if (ac.state === 'suspended') await ac.resume();
        const src = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        micStream = stream; micCtx = ac; micAnalyser = an; micBuf = new Uint8Array(an.fftSize);
        micState = 'listening';
        feedback = `🎙️ 正在听你背诵《${poem.title}》… 背出诗句就会显出墨字！`;
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SR) {
          try {
            const rec = new SR();
            rec.lang = 'zh-CN'; rec.continuous = true; rec.interimResults = true;
            rec.onresult = (ev) => {
              if (solved || mode !== 'recite') return;
              let txtSpoken = '';
              for (let i = ev.resultIndex; i < ev.results.length; i++) txtSpoken += ev.results[i][0]?.transcript || '';
              const clean = txtSpoken.replace(/[^\u4e00-\u9fa5]/g, '');
              if (!clean) return;
              heardText = clean.slice(-8);
              let cursor = revealedCount;
              for (const ch of clean) {
                if (cursor >= fullChars.length) break;
                const lim = Math.min(fullChars.length, cursor + 4);
                for (let j = cursor; j < lim; j++) {
                  if (sameSound(ch, fullChars[j])) { cursor = j + 1; break; }
                }
              }
              if (cursor > revealedCount) advanceRecite(cursor - revealedCount);
            };
            rec.onerror = () => {};
            rec.onend = () => { if (!solved && mode === 'recite' && micState === 'listening') { try { rec.start(); } catch {} } };
            rec.start();
            speechRec = rec;
          } catch {}
        }
      } catch {
        micState = 'denied';
        feedback = '🔇 未授权麦克风，可点「✍️ 写全整首」继续写诗！';
      }
    };

    const partTag = pack.totalParts > 1 ? (pack.part === 0 ? '（上阕）' : '（下阕）') : '';
    show(`🏮 诗意茶亭 · 《${poem.title}》${partTag}`);
    panel.append(makePetHostBar(`亭中诗人正等你一起把《${poem.title}》整首写满，也可以直接开口盲背给诗人听！`));

    const { cv, g, w, h } = makeStageCanvas(680, 425);
    panel.append(cv);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const modeBtn = btn(actions, '🎤 切换盲背整首', () => {
      if (solved) return;
      if (mode === 'write') {
        mode = 'recite';
        revealedCount = 0;
        heardText = '';
        modeBtn.textContent = '✍️ 切回写全诗';
        feedback = `🎤 点「开始背诵」开口背《${poem.title}》，诗人会挥毫显出墨字！`;
        startTeaMic();
      } else {
        stopTeaMic();
        mode = 'write';
        modeBtn.textContent = '🎤 切换盲背整首';
        feedback = `✍️ 逐句选下方红木印章，把《${poem.title}》整首写完！`;
      }
    }, true);
    btn(actions, '👀 偷看', () => { peekUntil = performance.now() / 1000 + 2.6; });
    btn(actions, '🔊 听范读', () => AUDIO.speakPoem(poem));
    btn(actions, '⬅️ 回乐园', () => { stopScene(); onBack(); });
    panel.append(actions);

    const petals = Array.from({ length: 14 }, (_, i) => ({ x: i * 52, y: (i * 37) % 410, sp: 16 + (i % 4) * 7 }));
    const sealSlots = [0, 1, 2].map((i) => ({ x: 342 + i * 126, y: 346, wobble: 0 }));

    AUDIO.speakPoem(poem, 'v-acad-poem-intro');

    cv.onpointerdown = (e) => {
      e.preventDefault();
      if (solved) return;
      const pt = toLogical(cv, w, h, e);
      // 盲背模式点右侧底部绿钮开始/手动推进一句
      if (mode === 'recite') {
        if (pt.x >= 300 && pt.x <= 495 && pt.y >= 318 && pt.y <= 372) {
          startTeaMic();
          return;
        }
        if (pt.x > 505 && pt.x <= 655 && pt.y >= 318 && pt.y <= 372) {
          // 静音环境兜底：点一下由诗人代笔写出一句
          let rem = 5, sum = 0;
          for (const ln of pack.lines) {
            if (revealedCount < sum + ln.length) { rem = (sum + ln.length) - revealedCount; break; }
            sum += ln.length;
          }
          advanceRecite(rem);
          return;
        }
        return;
      }
      // 写全诗模式：点击 3 枚红木刻字印章之一，逐句补完整个立轴！
      const curStep = pack.steps[stepIdx];
      if (!curStep) return;
      sealSlots.forEach((sl, idx) => {
        if (Math.abs(pt.x - sl.x) < 58 && Math.abs(pt.y - sl.y) < 34) {
          const ch = curStep.choices[idx];
          if (!ch) return;
          if (ch.correct) {
            poetBrush = 0.85;
            petCheer = 0.7;
            for (let i = 0; i < 18; i++) {
              const a = Math.random() * Math.PI * 2;
              sparks.push({ x: 470, y: 120 + stepIdx * 34, vx: Math.cos(a) * 110, vy: Math.sin(a) * 90 - 20, col: ['#dc2626', '#fbbf24', '#f472b6'][i % 3], life: 0.75 });
            }
            AUDIO.playSfx('sfx-coin', 0.85);
            stepIdx++;
            if (stepIdx >= pack.steps.length) {
              celebrateAll(`🏮 《${poem.title}》整首墨宝写就，真是个小小大诗人！`);
            } else {
              feedback = `✨ 写好第 ${stepIdx}/${pack.steps.length} 句！继续补全下一句！`;
            }
          } else {
            sl.wobble = 0.55;
            const pen = deductWrong();
            AUDIO.playSfx('sfx-bounce', 0.72);
            AUDIO.speakPoem(poem, 'v-acad-wrong');
            feedback = pen ? `字不对哦，听一遍全诗再选！(-${money(pen)})` : '听一遍全诗，再挑正确的木印吧！';
          }
        }
      });
    };

    startLoop((dt, now) => {
      poetBrush = Math.max(0, poetBrush - dt);
      petCheer = Math.max(0, petCheer - dt);
      for (const sl of sealSlots) sl.wobble = Math.max(0, sl.wobble - dt);
      for (const sp of sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 170 * dt; sp.life -= dt; }
      sparks = sparks.filter((s) => s.life > 0);
      for (const pt of petals) { pt.y += pt.sp * dt; pt.x += Math.sin(now * 2 + pt.y * 0.03) * 16 * dt; if (pt.y > h) { pt.y = -10; pt.x = Math.random() * w; } }

      // 盲背模式本地麦克风实时声波检测（与 Web Speech 互补，防童音卡关！）
      if (mode === 'recite' && !solved && micState === 'listening' && micAnalyser && micBuf) {
        micAnalyser.getByteTimeDomainData(micBuf);
        let sq = 0;
        for (let i = 0; i < micBuf.length; i++) { const v = (micBuf[i] - 128) / 128; sq += v * v; }
        const lvl = Math.sqrt(sq / micBuf.length);
        voiceLvl = voiceLvl * 0.65 + lvl * 0.35;
        const speaking = lvl > 0.044;
        if (speaking) {
          speakAcc += dt + (!abovePrev && lvl > 0.062 ? 0.14 : 0);
          if (speakAcc >= 0.48) { speakAcc = 0; advanceRecite(1); }
        }
        abovePrev = speaking;
      } else {
        voiceLvl = Math.max(0, voiceLvl - dt * 2.5);
      }

      g.clearRect(0, 0, w, h);
      // 左侧：观景亭水墨山水 + 执笔唐代小诗人 + 陪伴小动物
      drawPoetPavilionScene(g, poem.title, petIcon, now, poetBrush, petCheer, voiceLvl);

      // 飘落粉色桃花瓣
      for (const pt of petals) {
        g.save(); g.translate(pt.x, pt.y); g.rotate(now + pt.x);
        g.fillStyle = '#f9a8d4cc'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }

      // 右侧：整首全诗宣纸立轴（x: 282..662, y: 18..296）
      rRect(g, 282, 22, 380, 274, 14, '#fffbeb', '#7c4a26', 3.4);
      rRect(g, 274, 14, 396, 14, 6, '#92400e', '#4f2a10', 2.4);
      rRect(g, 274, 288, 396, 14, 6, '#92400e', '#4f2a10', 2.4);
      txt(g, `《${poem.title}》${partTag} · ${poem.author}`, 472, 47, 16.5, '#92400e', '');

      const lineCount = pack.lines.length;
      const lineStep = lineCount <= 4 ? 46 : lineCount === 5 ? 39 : 30;
      const startY = 82 + (lineCount <= 4 ? 14 : 4);
      const peeking = peekUntil > now;

      if (mode === 'write') {
        pack.steps.forEach((st, li) => {
          const ly = startY + li * lineStep;
          const fontSz = lineCount >= 6 ? 19 : (st.line.length >= 7 ? 21 : 24);
          if (li < stepIdx || solved) {
            txt(g, st.line, 472, ly, fontSz, '#1e293b', '');
            circ(g, 636, ly, 8, '#dc2626');
            txt(g, '✓', 636, ly + 0.5, 10, '#fff', '');
          } else if (li === stepIdx) {
            rRect(g, 304, ly - 17, 336, 34, 9, '#fef3c7', '#f59e0b', 2.2);
            const shown = peeking
              ? `${st.prefix}[${st.blank}]${st.suffix}`
              : `${st.prefix}${'□'.repeat(st.blank.length)}${st.suffix}`;
            txt(g, shown, 472, ly + 1, fontSz, peeking ? '#0369a1' : '#b45309', '');
          } else {
            const dim = `${st.prefix}${'□'.repeat(st.blank.length)}${st.suffix}`;
            txt(g, dim, 472, ly, fontSz - 1, '#94a3b8', '');
          }
        });

        // 下方 3 枚红木刻字印章
        const curStep = pack.steps[stepIdx];
        if (curStep && !solved) {
          curStep.choices.forEach((ch, idx) => {
            const sl = sealSlots[idx];
            const wob = sl.wobble > 0 ? Math.sin(now * 52) * 7 : 0;
            rRect(g, sl.x - 56 + wob, sl.y - 26, 112, 54, 14, '#9a3412', '#4f2a10', 3);
            rRect(g, sl.x - 49 + wob, sl.y - 20, 98, 42, 9, '#fffdf5', '#dc2626', 2);
            txt(g, ch.text, sl.x + wob, sl.y + 1, 21, '#991b1b', '');
          });
        }
      } else {
        // 🎤 盲背整首显墨字模式：每个字初始藏在宣纸盲格中，开口背出逐字晕染墨香显现！
        let cursor = 0;
        pack.lines.forEach((ln, li) => {
          const ly = startY + li * lineStep;
          const cellW = ln.length >= 7 ? 38 : 44;
          const rowW = ln.length * cellW;
          const x0 = 472 - rowW / 2 + cellW / 2;
          for (const ch of ln) {
            const cx = x0 + (cursor - pack.lines.slice(0, li).reduce((a, b) => a + b.length, 0)) * cellW;
            if (cursor < revealedCount || solved) {
              rRect(g, cx - 15, ly - 15, 30, 30, 7, '#fef08a', '#b45309', 1.8);
              txt(g, ch, cx, ly + 1, 20, '#1e293b', '');
            } else if (peeking) {
              rRect(g, cx - 15, ly - 15, 30, 30, 7, '#e0f2fe', '#0284c7', 1.6);
              txt(g, ch, cx, ly + 1, 19, '#0369a1', '');
            } else {
              rRect(g, cx - 15, ly - 15, 30, 30, 7, '#f5ebd1', cursor === revealedCount ? '#f59e0b' : '#d6bc8b', cursor === revealedCount ? 2.4 : 1.4);
              txt(g, cursor === revealedCount ? '？' : '·', cx, ly + 1, 16, '#b45309', '');
            }
            cursor++;
          }
        });

        // 底部麦克风背诵声波栏 + 静音代笔按钮
        const micCol = micState === 'listening' ? '#16a34a' : '#f59e0b';
        rRect(g, 300, 320, 194, 46, 14, micCol, '#4f2a10', 2.8);
        txt(g, micState === 'listening' ? `🎙️ 背诵中 ${revealedCount}/${fullChars.length}` : '🎤 点我开口背诵', 397, 344, 15, '#fff', '');
        rRect(g, 506, 320, 148, 46, 14, '#e0f2fe', '#0369a1', 2.6);
        txt(g, '🖌️ 静音·写一句', 580, 344, 14, '#0c4a6e', '');
        if (heardText) txt(g, `听见：「${heardText}」`, 472, 310, 12, '#0369a1', '');
      }

      if (solved) {
        rRect(g, 608, 232, 42, 42, 8, '#dc2626', '#fde047', 2.6);
        txt(g, '诗仙', 629, 253, 14, '#fffdf5', '');
      }

      rRect(g, 282, 386, 380, 28, 11, 'rgba(255, 251, 235, 0.95)', '#b45309', 2);
      txt(g, feedback, 472, 400, 12.5, '#7c2d12', '');
      for (const sp of sparks) circ(g, sp.x, sp.y, 5.5, sp.col);
    });
  }

  // =========================================================================
  // 4. 🎙️ 第四空岛《英语口语绘本剧场》：5 大实景原图 × 26 句标准句型（全说完过关！）
  // =========================================================================
  function openEnglishSpeakTheater({ onReward, onBack, onAllClear }) {
    stopScene();
    let activeRec = null;
    const stopRec = () => {
      if (activeRec) {
        try { activeRec.onend = null; activeRec.stop(); } catch {}
        activeRec = null;
      }
    };

    const clearedSet = new Set(Array.isArray(save.engSpeakCleared) ? save.engSpeakCleared : []);

    const renderGallery = (bannerMsg = '') => {
      stopRec();
      show('🎙️ 英语口语绘本剧场', `选一幅画，看金色聚光灯开口把整幅画的英语句子全说完就过关赢 5元！（已完成 ${clearedSet.size}/${ENGLISH_SPEAK_SCENES.length}）`);
      panel.append(makeWalletStrip());
      if (bannerMsg) {
        const bn = document.createElement('div');
        bn.className = 'speak-banner-ok';
        bn.textContent = bannerMsg;
        panel.append(bn);
      }
      const grid = document.createElement('div');
      grid.className = 'speak-gallery';
      for (const sc of ENGLISH_SPEAK_SCENES) {
        const done = clearedSet.has(sc.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'speak-card' + (done ? ' done' : '');
        card.innerHTML = `
          <div class="speak-thumb-wrap">
            <img src="${sc.img}" alt="${sc.title}">
            ${done ? '<span class="speak-medal">🏆 已通关</span>' : `<span class="speak-count">${sc.items.length} 句</span>`}
          </div>
          <b>${sc.icon} ${sc.title}</b>
          <small>${sc.pattern}</small>
        `;
        card.onclick = () => {
          AUDIO.playSfx('sfx-select', 0.65);
          renderStage(sc);
        };
        grid.append(card);
      }
      // 补齐第 6 格：🎲 随机抽一幅画挑战，让 3×2 画廊满格齐平零缺口！
      const randCard = document.createElement('button');
      randCard.type = 'button';
      randCard.className = 'speak-card speak-rand-card';
      randCard.innerHTML = `
        <div class="speak-thumb-wrap speak-rand-box"><span>🎲</span></div>
        <b>🎲 随机抽一幅</b>
        <small>全部 5 幅通关额外奖 20元！</small>
      `;
      randCard.onclick = () => {
        const todo = ENGLISH_SPEAK_SCENES.filter((s) => !clearedSet.has(s.id));
        const pool = todo.length ? todo : ENGLISH_SPEAK_SCENES;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        AUDIO.playSfx('sfx-select', 0.65);
        renderStage(pick);
      };
      grid.append(randCard);
      panel.append(grid);
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回第四空岛', () => { stopRec(); onBack(); }, true);
      panel.append(actions);
    };

    const renderStage = (scene) => {
      let curIdx = 0;
      const doneFlags = scene.items.map(() => false);
      let listening = false;
      let heard = '';
      let showHint = false;
      let finished = false;
      let statusTip = '👇 看追光灯照亮的图案，点大按钮大声说出英语句子！';

      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

      // 一次构建整座百老汇小剧场 DOM（保证幕布丝滑拉开、暗场追光灯跨目标平滑扫移、彩花与小动物喝彩不闪烁！）
      show(`${scene.icon} ${scene.title}（0/${scene.items.length}）`, `句型：${scene.pattern}`);
      const titleEl = panel.querySelector('h2, h3');

      const theater = document.createElement('div');
      theater.className = 'speak-theater';

      // 1) 顶部闪烁百老汇灯泡排
      const marquee = document.createElement('div');
      marquee.className = 'theater-marquee';
      for (let b = 0; b < 13; b++) {
        const bulb = document.createElement('span');
        bulb.className = 'theater-bulb' + (b % 2 ? ' alt' : '');
        marquee.append(bulb);
      }
      theater.append(marquee);

      // 2) 中央绘本舞台（原图 + 真·暗场平滑追光灯 + 已过关金星层 + 粒子礼花层 + 红丝绒左右幕布）
      const frame = document.createElement('div');
      frame.className = 'theater-frame';

      const stageWrap = document.createElement('div');
      stageWrap.className = 'speak-stage-wrap';
      const img = document.createElement('img');
      img.src = scene.img;
      img.alt = scene.title;
      img.className = 'speak-stage-img';
      stageWrap.append(img);

      // 暗场挖孔追光灯（单节点平滑 transition 移动！）
      const beam = document.createElement('div');
      beam.className = 'theater-spotlight';
      beam.innerHTML = '<span class="speak-spot-tag">🎤 说我!</span>';
      stageWrap.append(beam);

      // 每个目标的可点击热点 + 完成后金星勋章
      const spotEls = scene.items.map((it, idx) => {
        const [bx, by, bw, bh] = it.box;
        const box = document.createElement('div');
        box.className = 'speak-spot';
        box.style.left = `${bx * 100}%`;
        box.style.top = `${by * 100}%`;
        box.style.width = `${bw * 100}%`;
        box.style.height = `${bh * 100}%`;
        box.onclick = () => {
          if (finished || doneFlags[idx]) return;
          stopRec(); listening = false;
          curIdx = idx; heard = ''; showHint = false;
          AUDIO.playSfx('sfx-select', 0.6);
          syncStage();
        };
        stageWrap.append(box);
        return box;
      });

      // 舞台礼花彩纸 + 喝彩飘字层
      const fxLayer = document.createElement('div');
      fxLayer.className = 'theater-fx-layer';
      stageWrap.append(fxLayer);

      // 红丝绒左右双开大幕布（配金色流苏滚边）
      const curtainL = document.createElement('div');
      curtainL.className = 'theater-curtain left';
      const curtainR = document.createElement('div');
      curtainR.className = 'theater-curtain right';
      const valance = document.createElement('div');
      valance.className = 'theater-valance';
      stageWrap.append(curtainL, curtainR, valance);

      frame.append(stageWrap);
      theater.append(frame);

      // 3) 舞台脚下小动物观众席 + 实时彩虹声波条
      const petPool = (save.parkAnimals && save.parkAnimals.length)
        ? [...new Set(save.parkAnimals.map((a) => a.icon))].slice(0, 4)
        : ['🐰', '🐶', '🐭', '🐱'];
      while (petPool.length < 4) petPool.push(['🐰', '🐶', '🐭', '🐱'][petPool.length]);

      const audienceBar = document.createElement('div');
      audienceBar.className = 'theater-audience-bar';
      const audienceEls = petPool.map((ic) => {
        const seat = document.createElement('span');
        seat.className = 'audience-pet';
        seat.innerHTML = `<span class="aud-heart">❤️</span><span class="aud-ico">${ic}</span>`;
        audienceBar.append(seat);
        return seat;
      });
      const waveEl = document.createElement('div');
      waveEl.className = 'theater-wave';
      for (let i = 0; i < 7; i++) {
        const bar = document.createElement('i');
        bar.style.animationDelay = `${i * 0.09}s`;
        waveEl.append(bar);
      }
      audienceBar.append(waveEl);
      theater.append(audienceBar);
      panel.append(theater);

      // 4) 提示词条 + 控制按钮栏
      const promptBar = document.createElement('div');
      promptBar.className = 'speak-prompt-bar';
      const zhEl = document.createElement('div');
      zhEl.className = 'speak-zh';
      const heardEl = document.createElement('div');
      heardEl.className = 'speak-heard';
      promptBar.append(zhEl, heardEl);
      panel.append(promptBar);

      const ctrl = document.createElement('div');
      ctrl.className = 'speak-controls';
      const micBtn = btn(ctrl, '🎤 点我大声说英语', () => toggleMic(), true);
      btn(ctrl, '🔊 听标准范读', () => {
        const it = scene.items[curIdx];
        if (it) AUDIO.playVoice(it.voice, { force: true });
      });
      const hintBtn = btn(ctrl, '👀 看参考句', () => {
        showHint = !showHint;
        syncStage();
      });
      btn(ctrl, '✅ 跟读通过', () => passCurrentItem('跟读打卡'));
      btn(ctrl, '⬅️ 换一幅画', () => renderGallery());
      panel.append(ctrl);

      const burstFx = (normX, normY, count = 16, praiseText = '') => {
        const cols = ['#facc15', '#f43f5e', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
        for (let i = 0; i < count; i++) {
          const p = document.createElement('span');
          p.className = 'theater-confetti';
          p.style.left = `${normX * 100}%`;
          p.style.top = `${normY * 100}%`;
          p.style.background = cols[i % cols.length];
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
          const dist = 36 + Math.random() * 78;
          p.style.setProperty('--tx', `${Math.round(Math.cos(ang) * dist)}px`);
          p.style.setProperty('--ty', `${Math.round(Math.sin(ang) * dist - 22)}px`);
          fxLayer.append(p);
          setTimeout(() => p.remove(), 950);
        }
        if (praiseText) {
          const tag = document.createElement('span');
          tag.className = 'theater-praise';
          tag.style.left = `${Math.max(18, Math.min(82, normX * 100))}%`;
          tag.style.top = `${Math.max(18, Math.min(78, normY * 100))}%`;
          tag.textContent = praiseText;
          fxLayer.append(tag);
          setTimeout(() => tag.remove(), 1100);
        }
        audienceEls.forEach((el, idx) => {
          el.classList.remove('cheer');
          void el.offsetWidth;
          el.style.animationDelay = `${idx * 0.06}s`;
          el.classList.add('cheer');
        });
      };

      const syncStage = () => {
        const item = scene.items[curIdx];
        const doneCount = doneFlags.filter(Boolean).length;
        if (titleEl) titleEl.textContent = `${scene.icon} ${scene.title}（${doneCount}/${scene.items.length}）`;
        if (item) {
          const [bx, by, bw, bh] = item.box;
          beam.style.left = `${bx * 100}%`;
          beam.style.top = `${by * 100}%`;
          beam.style.width = `${bw * 100}%`;
          beam.style.height = `${bh * 100}%`;
          beam.style.opacity = finished ? '0' : '1';
          zhEl.innerHTML = `🎯 用英语说：<b>${item.zh}</b>${showHint ? `<span class="speak-ans"> 👉 ${item.sentence}</span>` : ''}`;
        }
        spotEls.forEach((box, idx) => {
          box.className = 'speak-spot' + (doneFlags[idx] ? ' done' : '');
          box.innerHTML = doneFlags[idx] ? '<span class="speak-spot-star">⭐</span>' : '';
        });
        heardEl.textContent = heard ? `👂 听见：“${heard}”` : statusTip;
        micBtn.textContent = listening ? '🎙️ 正在听你大声说…（点此暂停）' : '🎤 点我大声说英语';
        micBtn.classList.toggle('listening', listening);
        waveEl.classList.toggle('active', listening);
        hintBtn.textContent = showHint ? '🙈 藏起提示' : '👀 看参考句';
      };

      const passCurrentItem = (spokenLabel = '') => {
        if (finished || doneFlags[curIdx]) return;
        stopRec();
        listening = false;
        const doneItem = scene.items[curIdx];
        doneFlags[curIdx] = true;
        AUDIO.playSfx('sfx-win', 0.88);
        const praises = ['⭐ Great!', '🌟 Awesome!', '🎉 Super!', '👏 Wonderful!', '💫 Nice!'];
        const [bx, by, bw, bh] = doneItem.box;
        burstFx(bx + bw / 2, by + bh / 2, 16, praises[curIdx % praises.length]);

        const doneAll = doneFlags.every(Boolean);
        if (doneAll) {
          finished = true;
          syncStage();
          const isNew = !clearedSet.has(scene.id);
          clearedSet.add(scene.id);
          save.engSpeakCleared = [...clearedSet];
          const allDoneBonus = (isNew && clearedSet.size === ENGLISH_SPEAK_SCENES.length && !save.engSpeakMasterPaid);
          if (allDoneBonus) save.engSpeakMasterPaid = true;
          const totalCash = scene.reward + (allDoneBonus ? 2000 : 0);
          save.cash += totalCash;
          store();
          hud();
          if (onReward) onReward(totalCash, scene.title);
          if (allDoneBonus && onAllClear) onAllClear();
          // 谢幕满屏礼花 + BRAVO 演出大成功横幅 + 拉上幕布！
          burstFx(0.3, 0.35, 22, '');
          burstFx(0.7, 0.35, 22, '');
          const bravo = document.createElement('div');
          bravo.className = 'theater-bravo';
          bravo.innerHTML = `<span>🏆 BRAVO! 演出大成功</span><b>+${money(totalCash)}</b>`;
          fxLayer.append(bravo);
          const msg = allDoneBonus
            ? `🏆 太牛啦！《${scene.title}》全部说完 + 5 幅画大满贯，奖励 ${money(totalCash)}！`
            : `🎉 恭喜过关！整幅《${scene.title}》${scene.items.length} 句全说完啦，奖励 ${money(scene.reward)}！`;
          setTimeout(() => stageWrap.classList.remove('curtains-open'), 900);
          setTimeout(() => renderGallery(msg), 1550);
          return;
        }
        curIdx = doneFlags.findIndex((f) => !f);
        heard = '';
        showHint = false;
        statusTip = spokenLabel ? `⭐ 说得太棒啦（${spokenLabel}）！追光灯已移到下一个目标！` : '⭐ 太棒啦！追光灯已移到下一个目标！';
        syncStage();
      };

      const toggleMic = () => {
        if (finished) return;
        if (listening) {
          stopRec();
          listening = false;
          statusTip = '已停止收音，随时再点麦克风开口说哦！';
          syncStage();
          return;
        }
        if (!SR) {
          statusTip = '🔇 当前浏览器不支持英文语音识别，可先点「🔊 听标准范读」跟读后点「✅ 跟读通过」！';
          syncStage();
          return;
        }
        try {
          AUDIO.stopVoice();
          const rec = new SR();
          rec.lang = 'en-US';
          rec.continuous = true;
          rec.interimResults = true;
          rec.maxAlternatives = 3;
          rec.onresult = (ev) => {
            const item = scene.items[curIdx];
            if (!item || doneFlags[curIdx]) return;
            let bestText = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const res = ev.results[i];
              for (let alt = 0; alt < res.length; alt++) {
                const txtHeard = (res[alt]?.transcript || '').trim();
                if (!bestText) bestText = txtHeard;
                const chk = matchEnglishSentence(txtHeard, item);
                if (chk.matched) {
                  passCurrentItem(txtHeard);
                  return;
                }
              }
            }
            if (bestText) {
              heard = bestText;
              heardEl.textContent = `👂 听见：“${heard}”`;
            }
          };
          rec.onerror = (ev) => {
            listening = false;
            statusTip = ev?.error === 'not-allowed'
              ? '🔇 未开启麦克风权限，可先点「🔊 听标准范读」跟读，再点「✅ 跟读通过」'
              : '🎙️ 没听清，大声再说一次哦（或先听范读）！';
            syncStage();
          };
          rec.onend = () => {
            if (listening) {
              listening = false;
              syncStage();
            }
          };
          rec.start();
          activeRec = rec;
          listening = true;
          heard = '';
          statusTip = '🎙️ 正在听你说英语… 请对着追光灯大声说出来！';
          syncStage();
        } catch {
          listening = false;
          statusTip = '🔇 麦克风启动失败，可点「🔊 听标准范读」跟读后点「✅ 跟读通过」！';
          syncStage();
        }
      };

      syncStage();
      // 🎭 丝滑拉开红丝绒开幕布！
      requestAnimationFrame(() => setTimeout(() => stageWrap.classList.add('curtains-open'), 70));
    };

    renderGallery();
  }

  return { openEnglishVending, openPinyinWindmill, openPoemTeaHouse, openEnglishSpeakTheater, stopScene };
})();
