// 第三批 3 大立体活态物理玩具场景（60fps 3D 绘本景深 + 真实机械物理反馈 + 100% MiniMax 真人语音）
// 1) 🧁 3D 英语糖果扭蛋售货机（跑马灯 + 金属螺旋货道推落 3D 双色扭蛋 / 果冻弹性磁吸字母糖豆）
// 2) 🎡 3D 拼音风车工坊（转动铜齿轮传送带 + 冒烟发条小车 + 立体风车塔旋风 / 四声调立体铁轨过山车）
// 3) 🏮 3D 竹林古诗茶亭（青黛山水飘瓣 + 冒热气青瓷茶壶 + 拎起盖朱砂红木大印 / 扇面实时动态水墨风景画）

const PARK_SCENES_ACADEMY = (() => {
  let activeRaf = 0;
  let timers = [];

  function stopScene() {
    if (activeRaf) cancelAnimationFrame(activeRaf);
    activeRaf = 0;
    for (const id of timers) clearTimeout(id);
    timers = [];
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

  // 绘制团扇内部实时动态微型水墨画景！
  function drawLivingFanArt(g, key, x, y, r, now) {
    g.save();
    g.beginPath(); g.arc(x, y, r - 4, 0, Math.PI * 2); g.clip();
    // 宣纸底色与远山
    const sky = g.createLinearGradient(x, y - r, x, y + r);
    if (key === 'tower' || key === 'frontier') { sky.addColorStop(0, '#fed7aa'); sky.addColorStop(1, '#fef3c7'); }
    else if (key === 'deer' || key === 'willow' || key === 'prairie') { sky.addColorStop(0, '#dcfce7'); sky.addColorStop(1, '#f0fdf4'); }
    else { sky.addColorStop(0, '#e0f2fe'); sky.addColorStop(1, '#fffbeb'); }
    g.fillStyle = sky; g.fillRect(x - r, y - r, r * 2, r * 2);

    // 淡墨远山
    g.fillStyle = 'rgba(15, 118, 110, 0.25)';
    g.beginPath(); g.moveTo(x - r, y + 12); g.quadraticCurveTo(x - 16, y - 22, x + 6, y + 8); g.quadraticCurveTo(x + 28, y - 16, x + r, y + 14); g.lineTo(x + r, y + r); g.lineTo(x - r, y + r); g.closePath(); g.fill();

    if (key === 'goose' || key === 'lotus') {
      // 碧波荡漾 + 游动白鹅/莲叶小鱼
      g.fillStyle = '#38bdf866'; g.fillRect(x - r, y + 4, r * 2, r);
      const sw = Math.sin(now * 2.2) * 10;
      txt(g, key === 'goose' ? '🦢' : '🪷', x + sw, y + 2, 26, '#fff', '');
      if (key === 'lotus') txt(g, '🐟', x - sw * 1.2, y + 22, 16, '#fff', '');
    } else if (key === 'prairie') {
      g.fillStyle = '#4ade8088'; g.fillRect(x - r, y + 6, r * 2, r);
      txt(g, '☁️', x + Math.sin(now) * 10, y - 20, 18, '#fff', '');
      txt(g, '🐄🐑', x, y + 10, 20, '#fff', '');
    } else if (key === 'tower') {
      circ(g, x + 16, y - 14 + Math.sin(now * 1.4) * 4, 11, '#fb923c');
      txt(g, '🏯', x - 14, y + 4, 24, '#fff', '');
    } else if (key === 'frontier') {
      circ(g, x + 16, y - 20, 10, '#fef08a');
      txt(g, '🐎', x - 10 + Math.sin(now * 3) * 6, y + 10, 22, '#fff', '');
    } else {
      const bob = Math.sin(now * 2.5 + x) * 4;
      txt(g, key === 'spring' ? '🌸🐦' : key === 'deer' ? '🌲🦌' : key === 'farewell' ? '🍷🌿' : key === 'willow' ? '🌿🌬️' : '🎋🍃', x, y + bob, 22, '#fff', '');
    }
    g.restore();
  }

  // =========================================================================
  // 3) 🏮 3D 竹林古诗茶亭（青黛山水 + 冒热气青瓷茶壶 + 拎起盖朱砂大印 / 动态水墨画扇！）
  // =========================================================================
  function openPoemTeaHouse(ctx) {
    const { show, panel, btn, makePetHostBar, onBack, onWin, deductWrong, roundIdx } = ctx;
    const pool = typeof getActivePoemPool === 'function' ? getActivePoemPool(save) : POEM_CATALOG;
    const round = generatePoemTeaRound(pool, roundIdx);
    if (!round) { onBack(); return; }
    const isFan = round.mode === 'fan';
    show(isFan ? `🏮 竹林古诗茶亭 · 动态水墨画扇《${round.poem.title}》` : `🏮 竹林古诗茶亭 · 拎印盖朱砂《${round.poem.title}》`);
    panel.append(makePetHostBar(isFan
      ? '听完诗句，挑出画着相配动态风景的那把丝绸团扇吧！'
      : '按住下方 3D 红木大印拖到红框盖章（也可直点），对出下句诗！'));

    const { cv, g, w, h } = makeStageCanvas(660, 400);
    panel.append(cv);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🔊 重听全诗', () => AUDIO.speakPoem(round.poem), true);
    btn(actions, '⬅️ 回乐园', () => { stopScene(); onBack(); });
    panel.append(actions);

    let solved = false;
    let stampThud = 0;
    let dragSeal = null;
    let sparks = [];
    let feedback = '';
    const petals = Array.from({ length: 12 }, (_, i) => ({ x: i * 58, y: (i * 41) % 360, sp: 18 + (i % 4) * 8 }));

    const options = isFan
      ? round.fans.map((f, i) => ({ ...f, homeX: 135 + i * 195, homeY: 282, x: 135 + i * 195, y: 282, wobble: 0, lift: 0 }))
      : round.stamps.map((s, i) => ({ ...s, homeX: 135 + i * 195, homeY: 298, x: 135 + i * 195, y: 298, wobble: 0 }));

    const stampTarget = { x: 330, y: 150 };
    AUDIO.speakPoem(round.poem, 'v-acad-poem-intro');

    const triggerWin = (opt) => {
      solved = true;
      stampThud = 1.0;
      if (isFan) opt.lift = 1;
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2;
        sparks.push({ x: stampTarget.x, y: stampTarget.y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 140 - 40, col: ['#dc2626', '#fbbf24', '#f472b6', '#34d399'][i % 4], life: 0.95 });
      }
      AUDIO.playSfx('sfx-win', 0.9);
      AUDIO.playVoice('v-acad-poem-win', { force: true });
      feedback = `🏮 「${round.promptLine}，${round.answerLine}」诗意满分！`;
      timers.push(setTimeout(() => { stopScene(); onWin(); }, 1400));
    };

    const triggerWrong = (opt) => {
      opt.wobble = 0.55;
      const pen = deductWrong();
      AUDIO.playSfx('sfx-bounce', 0.72);
      AUDIO.speakPoem(round.poem, 'v-acad-wrong');
      feedback = pen ? `再听一遍诗句想想哦！(-${money(pen)})` : '再听一遍诗句想想看！';
    };

    cv.onpointerdown = (e) => {
      e.preventDefault();
      if (solved) return;
      const pt = toLogical(cv, w, h, e);
      if (Math.hypot(pt.x - 585, pt.y - 66) < 34) { AUDIO.speakPoem(round.poem); return; }
      for (const opt of options) {
        if (Math.abs(pt.x - opt.x) < 88 && Math.abs(pt.y - opt.y) < 58) {
          if (isFan) {
            if (opt.correct) triggerWin(opt); else triggerWrong(opt);
          } else {
            dragSeal = opt;
            cv.setPointerCapture?.(e.pointerId);
            AUDIO.playSfx('sfx-select', 0.65);
          }
          return;
        }
      }
    };
    cv.onpointermove = (e) => {
      if (!dragSeal || solved) return;
      const pt = toLogical(cv, w, h, e);
      dragSeal.x = pt.x; dragSeal.y = pt.y;
    };
    const endSeal = () => {
      if (!dragSeal) return;
      const opt = dragSeal; dragSeal = null;
      const moved = Math.hypot(opt.x - opt.homeX, opt.y - opt.homeY);
      const onScroll = Math.hypot(opt.x - stampTarget.x, opt.y - stampTarget.y) < 125 || moved < 14;
      if (onScroll) {
        if (opt.correct) {
          opt.x = opt.homeX; opt.y = opt.homeY;
          triggerWin(opt);
          return;
        }
        triggerWrong(opt);
      }
      opt.x = opt.homeX; opt.y = opt.homeY;
    };
    cv.onpointerup = endSeal;
    cv.onpointercancel = endSeal;

    startLoop((dt, now) => {
      stampThud = Math.max(0, stampThud - dt * 2.2);
      for (const o of options) o.wobble = Math.max(0, o.wobble - dt);
      for (const sp of sparks) { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 200 * dt; sp.life -= dt; }
      sparks = sparks.filter((s) => s.life > 0);
      for (const pt of petals) { pt.y += pt.sp * dt; pt.x += Math.sin(now * 2 + pt.y * 0.03) * 18 * dt; if (pt.y > h) { pt.y = -10; pt.x = Math.random() * w; } }

      g.clearRect(0, 0, w, h);
      // 青黛水墨远山背景 + 摇曳竹影
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#d1fae5'); bg.addColorStop(0.55, '#ecfdf5'); bg.addColorStop(1, '#fef3c7');
      rRect(g, 0, 0, w, h, 0, bg);
      g.fillStyle = 'rgba(15, 118, 110, 0.14)';
      g.beginPath(); g.moveTo(0, 260); g.quadraticCurveTo(160, 120, 340, 210); g.quadraticCurveTo(500, 110, w, 240); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
      for (const bx of [28, 62, 600, 632]) {
        const sw = Math.sin(now * 1.6 + bx) * 5;
        g.strokeStyle = '#15803d66'; g.lineWidth = 10;
        g.beginPath(); g.moveTo(bx, h); g.quadraticCurveTo(bx + sw, h / 2, bx + sw * 1.6, 0); g.stroke();
      }
      // 飘落桃花瓣
      for (const pt of petals) {
        g.save(); g.translate(pt.x, pt.y); g.rotate(now + pt.x);
        g.fillStyle = '#f9a8d4cc'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }

      // 冒热气的青瓷小茶壶（桌面右上点缀）
      g.save(); g.translate(585, 200);
      circ(g, 0, 8, 18, '#5eead4', '#0f766e', 2.4);
      rRect(g, -10, -14, 20, 7, 3, '#99f6e4', '#0f766e', 2);
      for (let st = 0; st < 2; st++) {
        const sy = -22 - ((now * 22 + st * 14) % 24);
        circ(g, Math.sin(now * 4 + st) * 4, sy, 4.5, 'rgba(255,255,255,0.65)');
      }
      g.restore();

      // 立体宣纸卷轴（含盖章震动！）
      const thudY = stampThud > 0 ? Math.sin(stampThud * Math.PI * 3) * 5 : 0;
      g.save(); g.translate(0, thudY);
      rRect(g, 74, 22, w - 148, 174, 16, '#fffbeb', '#7c4a26', 3.5);
      rRect(g, 56, 16, 22, 186, 9, '#92400e', '#4f2a10', 2.6);
      rRect(g, w - 78, 16, 22, 186, 9, '#92400e', '#4f2a10', 2.6);
      txt(g, `《${round.poem.title}》 · ${round.poem.author}`, 330, 50, 17, '#92400e', '');
      txt(g, round.promptLine, 330, 94, 27, '#29170a', '');
      if (!isFan) {
        const hover = dragSeal && Math.hypot(dragSeal.x - stampTarget.x, dragSeal.y - stampTarget.y) < 125;
        rRect(g, 186, 124, 288, 50, 12, solved ? '#fee2e2' : hover ? '#fef08a' : '#fffdf5', '#dc2626', solved || hover ? 3.8 : 2.5);
        txt(g, solved ? round.answerLine : '🧧 拎起下方红木印章盖在这里', 330, 150, solved ? 24 : 15, solved ? '#b91c1c' : '#dc2626', '');
        if (solved) {
          rRect(g, 434, 130, 32, 32, 6, '#dc2626', '#fef08a', 2);
          txt(g, '印', 450, 146, 16, '#fffdf5', '');
        }
      } else {
        txt(g, round.answerLine, 330, 144, 25, '#0f766e', '');
      }
      circ(g, 585, 66, 22, '#fbbf24', '#4f2a10', 2.5);
      txt(g, '🔊', 585, 67, 18, '#fff', '');
      g.restore();

      // 选项：动态水墨团扇 或 3D 拎起红木大印（带红流苏！）
      for (const opt of options) {
        const wob = opt.wobble > 0 ? Math.sin(now * 52) * 7 : 0;
        const isDrag = dragSeal === opt;
        const ox = opt.x + wob, oy = opt.y - (opt.lift ? 14 + Math.sin(now * 8) * 5 : 0);
        if (isFan) {
          rRect(g, ox - 5, oy + 28, 10, 44, 4, '#92400e', '#4f2a10', 2);
          circ(g, ox, oy - 4, 58, '#fffdf5', solved && opt.correct ? '#dc2626' : '#0f766e', 3.8);
          drawLivingFanArt(g, opt.key, ox, oy - 4, 54, now);
          rRect(g, ox - 50, oy + 32, 100, 22, 9, '#fffbebee', '#4f2a10', 2);
          txt(g, opt.label, ox, oy + 43, 12.5, '#3f220f', '');
        } else {
          // 拎起时下方影子分离更有 3D 立体感！
          rRect(g, ox - 82, oy - 24 + (isDrag ? 18 : 6), 164, 68, 16, 'rgba(79,42,16,0.25)');
          g.save();
          g.translate(ox, oy + (isDrag ? -10 : 0));
          if (isDrag) g.scale(1.07, 1.07);
          // 顶雕印钮 + 摆动红流苏
          rRect(g, -22, -48, 44, 18, 7, '#7c2d12', '#4f2a10', 2.4);
          const tas = Math.sin(now * 5 + ox) * 4;
          g.strokeStyle = '#dc2626'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(22, -38); g.quadraticCurveTo(34 + tas, -24, 30 + tas, -12); g.stroke();
          // 红木厚实印身 + 宣纸印文
          rRect(g, -84, -34, 168, 72, 16, solved && opt.correct ? '#dc2626' : '#9a3412', '#4f2a10', 3.2);
          rRect(g, -76, -26, 152, 54, 11, '#fffdf5', '#dc2626', 2);
          txt(g, opt.text, 0, 1, opt.text.length >= 7 ? 17 : 20, '#991b1b', '');
          g.restore();
        }
      }

      if (feedback) {
        rRect(g, 100, 366, 460, 26, 11, '#fef3c7', '#b45309', 2);
        txt(g, feedback, 330, 379, 13.5, '#7c2d12', '');
      }
      for (const sp of sparks) circ(g, sp.x, sp.y, 5.5, sp.col);
    });
  }

  return { openEnglishVending, openPinyinWindmill, openPoemTeaHouse, stopScene };
})();
