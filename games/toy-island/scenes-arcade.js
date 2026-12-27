// 第一批 4 大真实物理玩具场景（60fps Canvas 动画 + 直接触控交互）
// 1) 真·彩虹抓娃娃街机  2) 真·小猪存钱罐与金库转盘  3) 真·格子布野餐分零食  4) 真·木轨货运小火车分类站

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

const PARK_SCENES_ARCADE = (() => {
  let activeRaf = 0;

  function stopScene() {
    if (activeRaf) cancelAnimationFrame(activeRaf);
    activeRaf = 0;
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

  function toLocal(cv, w, h, e) {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * w,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * h,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 1. 🕹️ 真·彩虹抓娃娃街机（闪烁灯牌 + 反光玻璃橱窗 + 摇杆/拖动 + 三爪物理抓取 + 左侧取物滑道）
  // ═══════════════════════════════════════════════════════════════════════
  function openClawMachine(api) {
    api.stopPark();
    stopScene();
    const roundIdx = api.pickIdx('claw', CLAW_QUESTIONS.length);
    const round = generateClawRound(roundIdx);
    const W = 560, H = 376;
    const WIN_L = 42, WIN_R = 518, WIN_T = 68, WIN_B = 264;
    const CHUTE_X = 96;
    const DOLL_Y = 232;
    const slotXs = round.dolls.map((_, i) => 176 + i * 78);

    const st = {
      clawX: slotXs[2],
      clawY: 108,
      vx: 0,
      sway: 0,
      prongOpen: 0.35, // 0=夹紧, 1=张大
      phase: 'idle',   // idle | coin | drop | clamp | lift | slip | carry | release | dispense | done
      t: 0,
      holdDir: 0,
      joyTilt: 0,
      btnPress: 0,
      targetIdx: 2,
      grabbed: null,
      coinAnim: null,
      particles: [],
      result: null,
      dolls: round.dolls.map((d, i) => ({
        ...d, x: slotXs[i], y: DOLL_Y, baseX: slotXs[i], baseY: DOLL_Y,
        rot: (i % 2 ? 1 : -1) * 0.08, alive: true, dispensed: false,
      })),
    };

    if (roundIdx === 0) AUDIO.playVoiceSequence(['v-claw-open', round.voice], { force: true });
    else AUDIO.playVoice(round.voice, { force: true });
    show(`🕹️ 彩虹抓娃娃机 · ${round.kind}`);
    const hostEl = api.makePetHostBar(`题目：${round.prompt}（投币 ${money(round.cost)} · 钱包 ${money(save.cash)}）`, false);
    panel.append(hostEl);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🔊 听题目', () => AUDIO.playVoice(round.voice, { force: true }));
    const replayBtn = btn(actions, '🕹️ 再玩一局', () => openClawMachine(api), true);
    replayBtn.style.display = 'none';
    const backBtn = btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    panel.append(actions);

    function burst(x, y, n = 26) {
      const cols = ['#ffce44', '#ff6b6b', '#4ade80', '#38bdf8', '#f472b6'];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 50 + Math.random() * 140;
        st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.9 + Math.random() * 0.5, col: cols[i % cols.length] });
      }
    }

    function updateHost(msg, cheer = false) {
      const fresh = api.makePetHostBar(msg, cheer);
      hostEl.innerHTML = fresh.innerHTML;
      hostEl.className = fresh.className;
    }

    function startGrab() {
      if (st.phase !== 'idle') return;
      if (save.cash < round.cost) {
        AUDIO.playSfx('sfx-bounce', 0.7);
        AUDIO.playVoice('v-base-need-money', { force: true });
        notify(`💰 还差 ${money(round.cost - save.cash)}，先去打坦克赚钱吧！`);
        return;
      }
      save.cash -= round.cost;
      store();
      hud();
      st.btnPress = 1;
      st.phase = 'coin';
      st.t = 0;
      st.coinAnim = { x: 468, y: 348, tx: 468, ty: 300, p: 0 };
      // 吸附到最近的娃娃中心（手感友好，不让小孩差几像素抓空！）
      let best = 0, bestDist = 9999;
      st.dolls.forEach((d, i) => {
        const dist = Math.abs(st.clawX - d.baseX);
        if (dist < bestDist) { bestDist = dist; best = i; }
      });
      st.targetIdx = best;
      AUDIO.playCoinSlot();
      AUDIO.playVoice('v-claw-go', { force: true });
      updateHost(`投币 ${money(round.cost)} 成功！机械爪开始下降抓「${st.dolls[best].tag}」…`, false);
    }

    // 摇杆热区 (中心 x=195, y=318) | 红色抓按钮 (x=320, y=313) | 直接点击/拖动玻璃窗（全锁指适配 iPad！）
    let draggingWindow = false;
    let activePid = null;
    cv.onpointerdown = (e) => {
      const p = toLocal(cv, W, H, e);
      if (st.phase !== 'idle') return;
      if (Math.hypot(p.x - 320, p.y - 313) <= 38) { startGrab(); return; }
      if (p.y >= 274 && p.x >= 145 && p.x <= 255) {
        activePid = e.pointerId;
        try { cv.setPointerCapture(e.pointerId); } catch {}
        st.holdDir = p.x < 195 ? -1 : 1;
        AUDIO.playClawMotor(0.12, 220);
        return;
      }
      if (p.y >= WIN_T && p.y <= WIN_B && p.x >= 135 && p.x <= WIN_R) {
        activePid = e.pointerId;
        try { cv.setPointerCapture(e.pointerId); } catch {}
        draggingWindow = true;
        st.clawX = clamp(p.x, slotXs[0], slotXs[slotXs.length - 1]);
        AUDIO.playClawMotor(0.1, 240);
      }
    };
    cv.onpointermove = (e) => {
      if (activePid !== null && e.pointerId !== activePid) return;
      if (st.phase !== 'idle') return;
      const p = toLocal(cv, W, H, e);
      if (draggingWindow) {
        const nx = clamp(p.x, slotXs[0], slotXs[slotXs.length - 1]);
        st.vx = (nx - st.clawX) * 10;
        st.clawX = nx;
      } else if (st.holdDir !== 0) {
        st.holdDir = p.x < 195 ? -1 : 1;
      }
    };
    const stopHold = (e) => {
      if (activePid !== null && e && e.pointerId !== undefined && e.pointerId !== activePid) return;
      if (activePid !== null) {
        try { cv.releasePointerCapture(activePid); } catch {}
        activePid = null;
      }
      st.holdDir = 0;
      draggingWindow = false;
    };
    cv.onpointerup = stopHold;
    cv.onpointercancel = stopHold;
    cv.onlostpointercapture = stopHold;

    startLoop((dt, now) => {
      st.btnPress = Math.max(0, st.btnPress - dt * 4);
      // 状态机物理步进
      if (st.phase === 'idle') {
        if (st.holdDir !== 0) {
          st.vx = st.holdDir * 210;
          st.clawX = clamp(st.clawX + st.vx * dt, slotXs[0], slotXs[slotXs.length - 1]);
        } else {
          st.vx *= Math.pow(0.05, dt);
        }
        st.joyTilt += ((st.holdDir * 0.42) - st.joyTilt) * Math.min(1, dt * 14);
        st.sway += ((-st.vx * 0.0014) - st.sway) * Math.min(1, dt * 8);
      } else if (st.phase === 'coin') {
        st.t += dt;
        if (st.coinAnim) st.coinAnim.p = Math.min(1, st.t / 0.32);
        const tx = st.dolls[st.targetIdx].baseX;
        st.clawX += (tx - st.clawX) * Math.min(1, dt * 12);
        if (st.t >= 0.34) {
          st.coinAnim = null;
          st.phase = 'drop'; st.t = 0;
          AUDIO.playClawMotor(0.45, 190);
        }
      } else if (st.phase === 'drop') {
        st.t += dt;
        st.prongOpen = Math.min(1, st.prongOpen + dt * 3.5);
        st.clawY = Math.min(DOLL_Y - 26, st.clawY + 230 * dt);
        if (st.clawY >= DOLL_Y - 26) {
          st.phase = 'clamp'; st.t = 0;
          AUDIO.playSfx('sfx-select', 0.8);
        }
      } else if (st.phase === 'clamp') {
        st.t += dt;
        st.prongOpen = Math.max(0.12, st.prongOpen - dt * 3.8);
        if (st.t >= 0.28) {
          st.grabbed = st.dolls[st.targetIdx];
          st.phase = 'lift'; st.t = 0;
          AUDIO.playClawMotor(0.55, 250);
        }
      } else if (st.phase === 'lift') {
        st.t += dt;
        st.clawY = Math.max(108, st.clawY - 175 * dt);
        if (st.grabbed) {
          st.grabbed.x = st.clawX;
          st.grabbed.y = st.clawY + 28;
          // 抓错娃娃提一半就开始剧烈摇晃准备滑落！
          if (!st.grabbed.correct && st.clawY <= 152) {
            st.phase = 'slip'; st.t = 0;
            AUDIO.playSfx('sfx-bounce', 0.78);
            AUDIO.playVoice('v-claw-miss', { force: true });
          }
        }
        if (st.clawY <= 108 && st.phase === 'lift') {
          st.phase = 'carry'; st.t = 0;
          AUDIO.playClawMotor(0.55, 220);
        }
      } else if (st.phase === 'slip') {
        st.t += dt;
        st.prongOpen = Math.min(0.85, st.prongOpen + dt * 3);
        if (st.grabbed) {
          st.grabbed.y = Math.min(DOLL_Y, st.grabbed.y + 320 * dt);
          st.grabbed.rot = Math.sin(now * 26) * 0.45;
        }
        st.clawY = Math.max(108, st.clawY - 140 * dt);
        if (st.t >= 0.55) {
          if (st.grabbed) { st.grabbed.y = DOLL_Y; st.grabbed.rot = 0.08; }
          st.result = { ok: false, doll: st.grabbed };
          st.grabbed = null;
          st.phase = 'done';
          updateHost(`哎呀滑落啦！正确答案是「${round.answer}」，再试一次一定抓中！`, false);
          replayBtn.style.display = '';
        }
      } else if (st.phase === 'carry') {
        st.t += dt;
        const speed = 230;
        st.clawX = Math.max(CHUTE_X, st.clawX - speed * dt);
        st.sway = 0.14;
        if (st.grabbed) { st.grabbed.x = st.clawX; st.grabbed.y = st.clawY + 28; }
        if (st.clawX <= CHUTE_X + 1) {
          st.phase = 'release'; st.t = 0;
          AUDIO.playSfx('sfx-select', 0.7);
        }
      } else if (st.phase === 'release') {
        st.t += dt;
        st.prongOpen = Math.min(1, st.prongOpen + dt * 4);
        st.sway *= 0.85;
        if (st.grabbed) {
          st.grabbed.y += 380 * dt;
          st.grabbed.rot += 5 * dt;
          if (st.grabbed.y >= WIN_B + 22) {
            st.grabbed.alive = false;
            st.grabbed.dispensed = true;
            st.phase = 'dispense'; st.t = 0;
            const d = st.grabbed;
            api.recordRescuedCodex(d.icon);
            save.parkAnimals = addAnimalToPark(save.parkAnimals, { icon: d.icon, name: d.name, lv: 1, exp: 0 }).list;
            save.ammo[5] = (save.ammo[5] || 0) + 1;
            store();
            if (typeof renderRack === 'function') renderRack();
            hud();
            burst(CHUTE_X, 326, 36);
            AUDIO.playSfx('sfx-win', 0.95);
            AUDIO.playVoice('v-claw-win', { force: true });
            st.result = { ok: true, doll: d };
            updateHost(`🎉 抓中 ${d.icon}${d.name} 掉进取物口啦！已入住乐园 + 送1发 +5 炮弹！`, true);
            replayBtn.style.display = '';
          }
        }
      } else if (st.phase === 'dispense') {
        st.t += dt;
        if (st.t > 0.7) st.phase = 'done';
      }

      // 绘制街机整机机身
      g.clearRect(0, 0, W, H);
      // 机身外壳（复古草莓红+胡桃木描边）
      rRect(g, 18, 6, W - 36, H - 12, 24, '#e04f4f', '#4f2a10', 4);
      // 顶部灯牌
      rRect(g, 34, 14, W - 68, 46, 14, '#fef3c7', '#4f2a10', 3);
      for (let i = 0; i < 11; i++) {
        const bx = 54 + i * 45;
        const lit = (Math.floor(now * 4) + i) % 2 === 0;
        circ(g, bx, 21, 4.5, lit ? '#ffdf4d' : '#fca5a5', '#4f2a10', 1.2);
      }
      txt(g, `🎯 ${round.prompt}`, W / 2, 42, 16.5, '#7c2d12', '');

      // 透明玻璃橱窗背景
      const bg = g.createLinearGradient(0, WIN_T, 0, WIN_B);
      bg.addColorStop(0, '#dbeafe');
      bg.addColorStop(1, '#fce7f3');
      rRect(g, WIN_L, WIN_T, WIN_R - WIN_L, WIN_B - WIN_T, 12, bg, '#4f2a10', 3.5);

      // 橱窗里远景彩色小星星贴纸
      for (let i = 0; i < 7; i++) {
        txt(g, i % 2 ? '✦' : '★', 80 + i * 68, 105 + (i % 3) * 26, 12, 'rgba(255,255,255,0.75)', '');
      }

      // 顶部金属滑轨
      rRect(g, WIN_L + 8, WIN_T + 10, WIN_R - WIN_L - 16, 10, 5, '#cbd5e1', '#475569', 2);

      // 左侧透明亚克力隔板 & 取物滑道
      rRect(g, WIN_L + 10, 174, 96, WIN_B - 174, 6, '#334155', '#4f2a10', 2.5);
      rRect(g, WIN_L + 18, 182, 80, WIN_B - 188, 4, '#0f172a', '#64748b', 1.5);
      txt(g, '取物口', CHUTE_X, 224, 13, '#fbbf24', '');

      // 娃娃池柔软地垫
      rRect(g, 144, 240, WIN_R - 150, 22, 8, '#fbcfe8', '#db2777', 2);

      // 5 只待抓毛绒娃娃 + 肚皮词语牌
      for (let i = 0; i < st.dolls.length; i++) {
        const d = st.dolls[i];
        if (!d.alive) continue;
        const aimed = st.phase === 'idle' && Math.abs(st.clawX - d.baseX) < 36;
        g.save();
        g.translate(d.x, d.y);
        g.rotate(d.rot);
        if (aimed) circ(g, 0, -4, 31, 'rgba(254, 240, 138, 0.55)', '#f59e0b', 2.2);
        txt(g, d.icon, 0, -6, 36, '#fff', '');
        rRect(g, -28, 10, 56, 20, 9, aimed ? '#fef08a' : '#fffdf6', '#4f2a10', 2);
        txt(g, d.tag, 0, 20, 12.5, '#3f220f', '');
        g.restore();
      }

      // 滑动天车 + 钢索 + 三爪机械臂
      rRect(g, st.clawX - 18, WIN_T + 5, 36, 18, 6, '#f59e0b', '#4f2a10', 2.2);
      g.strokeStyle = '#334155';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(st.clawX, WIN_T + 23);
      g.lineTo(st.clawX, st.clawY);
      g.stroke();

      g.save();
      g.translate(st.clawX, st.clawY);
      g.rotate(st.sway);
      circ(g, 0, 0, 9, '#fbbf24', '#4f2a10', 2.2);
      const ang = 0.25 + st.prongOpen * 0.55;
      g.strokeStyle = '#64748b';
      g.lineWidth = 4.5;
      g.lineCap = 'round';
      // 左爪、右爪、中爪
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, 4);
        g.lineTo(side * Math.sin(ang) * 24, 18);
        g.lineTo(side * Math.sin(ang) * 14, 34);
        g.stroke();
      }
      g.strokeStyle = '#94a3b8';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 26); g.stroke();
      g.restore();

      // 玻璃反光斜线（让橱窗立刻有真实亚克力质感！）
      g.save();
      g.strokeStyle = 'rgba(255,255,255,0.42)';
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(WIN_L + 36, WIN_T + 14); g.lineTo(WIN_L + 10, WIN_T + 66); g.stroke();
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(WIN_R - 18, WIN_T + 20); g.lineTo(WIN_R - 54, WIN_T + 86); g.stroke();
      g.restore();

      // 底部实体街机操控台面板
      rRect(g, 30, 272, W - 60, 88, 16, '#fcd34d', '#4f2a10', 3.5);

      // 左下：取物口出货仓（抓中时新伙伴从这里弹出来！）
      rRect(g, 46, 286, 98, 62, 10, '#1e293b', '#4f2a10', 2.8);
      if (st.result?.ok) {
        const pop = Math.sin(now * 8) * 3;
        txt(g, st.result.doll.icon, 95, 316 + pop, 34, '#fff', '');
        txt(g, '已掉出!', 95, 341, 10.5, '#4ade80', '');
      } else {
        txt(g, '🎁 取物窗', 95, 318, 12.5, '#94a3b8', '');
      }

      // 中左：实体红球摇杆（带左右箭头提示）
      circ(g, 195, 318, 20, '#334155', '#4f2a10', 2.4);
      g.save();
      g.translate(195, 318);
      g.rotate(st.joyTilt);
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 5.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -20); g.stroke();
      circ(g, 0, -24, 11.5, '#ef4444', '#4f2a10', 2.3);
      circ(g, -3.5, -27.5, 3, '#ffffffaa');
      g.restore();
      txt(g, '◀', 160, 318, 14, '#7c2d12', '');
      txt(g, '▶', 230, 318, 14, '#7c2d12', '');
      txt(g, '按住左右移', 195, 348, 10.5, '#7c2d12', '');

      // 中右：超大发光红色「抓！」街机按键
      const pressY = st.btnPress * 4.5;
      circ(g, 320, 313, 29, '#7c2d12', '#4f2a10', 3);
      circ(g, 320, 307 + pressY, 26, save.cash >= round.cost ? '#ef4444' : '#9ca3af', '#4f2a10', 2.8);
      circ(g, 312, 298 + pressY, 6, 'rgba(255,255,255,0.45)');
      txt(g, '抓!', 320, 308 + pressY, 18, '#fff', '#7c2d12');
      txt(g, `投${money(round.cost)}`, 320, 349, 10.5, '#7c2d12', '');

      // 右下：黄铜投币口 + 实时余额
      rRect(g, 412, 286, 106, 62, 10, '#b45309', '#4f2a10', 2.5);
      rRect(g, 456, 296, 16, 30, 4, '#1c1917', '#fef08a', 1.8);
      txt(g, `🪙 钱包 ${money(save.cash)}`, 465, 338, 11, '#fef08a', '');
      if (st.coinAnim) {
        const cy = st.coinAnim.y + (st.coinAnim.ty - st.coinAnim.y) * st.coinAnim.p;
        circ(g, st.coinAnim.x, cy, 11, '#ffd700', '#7c2d12', 2);
        txt(g, '¥', st.coinAnim.x, cy + 1, 11, '#7c2d12', '');
      }

      // 彩带粒子
      for (const p of st.particles) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
        if (p.life > 0) circ(g, p.x, p.y, 4.5 * Math.min(1, p.life), p.col);
      }
      st.particles = st.particles.filter((p) => p.life > 0);
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2. 🏦 真·小猪存钱罐与黄铜转盘金库（真钱飞入猪背投币口 + 透明肚皮堆金币 + 转盘开门取钱）
  // ═══════════════════════════════════════════════════════════════════════
  function openBankModal(api) {
    api.stopPark();
    stopScene();
    if (!save.bank || typeof save.bank !== 'object') save.bank = { principal: 0, interest: 0 };
    AUDIO.playVoice('v-bank-open', { force: true });

    const W = 560, H = 290;
    const st = {
      pigHop: 0,
      wheelAng: 0,
      vaultOpen: 0,
      flying: [], // { x,y,tx,ty,p,label,col }
      burstCoins: [],
    };

    show('🏦 金币银行 · 小猪存钱罐金库', '点真钱投进小猪背里，每通关 1 关自动涨 20% 成长利息！');
    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const billsStrip = document.createElement('div');
    billsStrip.className = 'wallet-strip';
    panel.append(billsStrip);

    const depRow = document.createElement('div');
    depRow.className = 'bank-deposit-row';
    panel.append(depRow);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    function refreshControls() {
      const { principal, interest } = save.bank;
      const total = principal + interest;
      const nextGain = calcBankInterest(principal);
      billsStrip.innerHTML = total > 0
        ? `<span>👜 随身 <b>${money(save.cash)}</b> · 金库存款：</span>${splitToBills(total).slice(0, 6).map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`).join('')}<small class="wallet-more">下关 +${money(nextGain)}</small>`
        : `<span>👜 随身钱包 <b>${money(save.cash)}</b> · 投钱进小猪，下关自动赚 20% 利息！</span>`;

      depRow.replaceChildren();
      for (const amt of [500, 1000, 2000]) {
        const b = btn(depRow, `🪙 投 ${money(amt)} 进小猪`, () => {
          if (save.cash < amt) return;
          save.cash -= amt;
          save.bank.principal += amt;
          store(); hud();
          st.flying.push({ sx: 110, sy: 255, tx: 195, ty: 118, p: 0, label: money(amt) });
          st.pigHop = 1;
          AUDIO.playCoinSlot();
          AUDIO.playVoice('v-bank-deposit', { force: true });
          refreshControls();
        });
        b.disabled = save.cash < amt;
      }

      actions.replaceChildren();
      const wd = btn(actions, `🔓 转开金库取出 ${money(total)}`, () => {
        if (total <= 0) return;
        save.cash += total;
        save.bank = { principal: 0, interest: 0 };
        store(); hud();
        st.vaultOpen = 1.4;
        for (let i = 0; i < 24; i++) {
          const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
          const v = 90 + Math.random() * 140;
          st.burstCoins.push({ x: 430, y: 155, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1.0 });
        }
        AUDIO.playClawMotor(0.35, 170);
        AUDIO.playSfx('sfx-win', 0.9);
        AUDIO.playVoice('v-bank-withdraw', { force: true });
        refreshControls();
      }, total > 0);
      wd.disabled = total <= 0;
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); }, total === 0);
    }
    refreshControls();

    startLoop((dt, now) => {
      st.pigHop = Math.max(0, st.pigHop - dt * 3.2);
      if (st.vaultOpen > 0) {
        st.vaultOpen = Math.max(0, st.vaultOpen - dt);
        st.wheelAng += dt * 7;
      }
      const { principal, interest } = save.bank;
      const total = principal + interest;

      g.clearRect(0, 0, W, H);
      // 银行木艺大厅背景 + 柜台台面
      const wall = g.createLinearGradient(0, 0, 0, H);
      wall.addColorStop(0, '#fef9e7'); wall.addColorStop(1, '#f3e1b8');
      rRect(g, 0, 0, W, H, 16, wall, '#4f2a10', 3);
      rRect(g, 16, 212, W - 32, 64, 12, '#b8783f', '#4f2a10', 3);
      rRect(g, 24, 218, W - 48, 12, 6, '#dfa167', '', 0);

      // 左侧：透明肚皮粉红小猪存钱罐
      const hopY = -Math.sin(st.pigHop * Math.PI) * 18;
      g.save();
      g.translate(195, 168 + hopY);
      // 影子
      g.fillStyle = 'rgba(79,42,16,0.16)';
      g.beginPath(); g.ellipse(0, 48 - hopY * 0.5, 72, 11, 0, 0, Math.PI * 2); g.fill();
      // 小短腿 + 卷尾巴
      rRect(g, -46, 24, 20, 26, 8, '#f472b6', '#4f2a10', 2.6);
      rRect(g, 26, 24, 20, 26, 8, '#f472b6', '#4f2a10', 2.6);
      g.strokeStyle = '#db2777'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(76, -4 + Math.sin(now * 6) * 3, 12, 0.2, Math.PI * 1.5); g.stroke();
      // 猪身
      g.fillStyle = '#f9a8d4'; g.strokeStyle = '#4f2a10'; g.lineWidth = 3.2;
      g.beginPath(); g.ellipse(0, 0, 74, 52, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      // 透明玻璃肚皮窗口（里面的真金币随存款高度堆叠！）
      g.save();
      g.beginPath(); g.ellipse(2, 6, 46, 32, 0, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.68)'; g.fill(); g.strokeStyle = '#be185d'; g.lineWidth = 2; g.stroke();
      g.clip();
      const coinCount = Math.min(28, Math.ceil(total / 250));
      for (let i = 0; i < coinCount; i++) {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cx = -32 + col * 11 + (row % 2) * 4;
        const cy = 28 - row * 9;
        circ(g, cx, cy, 6.5, '#ffd700', '#b45309', 1.4);
      }
      g.restore();
      // 背部黄铜投币口
      rRect(g, -18, -54, 36, 9, 4, '#3f220f', '#fbbf24', 2);
      // 猪耳、猪鼻、笑眼
      circ(g, -46, -40, 14, '#f472b6', '#4f2a10', 2.5);
      g.fillStyle = '#f472b6'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.6;
      g.beginPath(); g.ellipse(-74, -4, 16, 13, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      circ(g, -78, -5, 2.5, '#4f2a10'); circ(g, -70, -5, 2.5, '#4f2a10');
      circ(g, -48, -14, 4, '#4f2a10');
      g.restore();

      // 小猪头顶发光本金/利息牌
      rRect(g, 92, 18, 212, 46, 12, '#fffdf6', '#4f2a10', 2.5);
      txt(g, `本金 ${money(principal)}  |  利息 +${money(interest)}`, 198, 41, 13, '#7c2d12', '');

      // 右侧：黄铜大转盘银行金库门
      rRect(g, 354, 44, 166, 174, 18, '#64748b', '#4f2a10', 3.5);
      rRect(g, 368, 58, 138, 146, 14, st.vaultOpen > 0 ? '#1e293b' : '#94a3b8', '#334155', 2.5);
      if (st.vaultOpen > 0) {
        txt(g, '💰💰💰', 437, 134, 28, '#ffd700', '');
      } else {
        g.save();
        g.translate(437, 132);
        g.rotate(st.wheelAng);
        circ(g, 0, 0, 42, '#d6a449', '#4f2a10', 3);
        circ(g, 0, 0, 26, '#94a3b8', '#4f2a10', 2.2);
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          g.strokeStyle = '#fef08a'; g.lineWidth = 4;
          g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); g.stroke();
        }
        circ(g, 0, 0, 10, '#fef08a', '#4f2a10', 2);
        g.restore();
      }
      rRect(g, 364, 186, 146, 26, 8, '#0d211b', '#d6a449', 2);
      txt(g, `金库 ${money(total)}`, 437, 199, 13.5, '#4ade80', '');

      // 飞入猪背的真钱动画
      for (const fl of st.flying) {
        fl.p += dt * 2.4;
        const t = Math.min(1, fl.p);
        const x = fl.sx + (fl.tx - fl.sx) * t;
        const y = fl.sy + (fl.ty - fl.sy) * t - Math.sin(t * Math.PI) * 75;
        rRect(g, x - 26, y - 12, 52, 24, 6, '#bbf7d0', '#166534', 2);
        txt(g, fl.label, x, y, 11.5, '#14532d', '');
      }
      st.flying = st.flying.filter((f) => f.p < 1);

      // 金库喷出的金币
      for (const c of st.burstCoins) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 320 * dt; c.life -= dt;
        if (c.life > 0) circ(g, c.x, c.y, 7, '#ffd700', '#7c2d12', 1.6);
      }
      st.burstCoins = st.burstCoins.filter((c) => c.life > 0);
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 3. 🧺 真·草地红白格子布野餐分零食（点小碗零食抛物线飞入 + 开心干饭/委屈敲碗动画）
  // ═══════════════════════════════════════════════════════════════════════
  function openFeedGame(api) {
    if (!api.chargeEntry('feed', '🧺 买一篮野餐零食')) return;
    api.stopPark();
    stopScene();
    api.normalizeAllParkAnimals();
    const round = generateFairFeedRound(save.parkAnimals);
    let wonRound = false;
    let wonReward = null;
    let unfairFlag = false;
    const W = 560, H = 330;
    const flyingSnacks = []; // { sx,sy,tx,ty,p,onHit }
    const hearts = [];
    const bowlBounce = round.diners.map(() => 0);

    AUDIO.playVoice('v-feed-open', { force: true });
    show('🧺 草地野餐 · 公平分零食');
    const hostEl = api.makePetHostBar('点草地上小动物面前的碗，把野餐篮里的零食公平分给大家吧！', false);
    panel.append(hostEl);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const rewardSlot = document.createElement('div');
    panel.append(rewardSlot);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    const count = round.diners.length;
    const bowlPos = round.diners.map((_, i) => ({
      x: (W / (count + 1)) * (i + 1),
      y: 256,
    }));

    function remainingCount() {
      return round.total - round.bowls.reduce((s, v) => s + v, 0);
    }

    function refreshButtons() {
      const rem = remainingCount();
      actions.replaceChildren();
      if (!wonRound) {
        const eatBtn = btn(actions, '🍽️ 敲铃开吃！', () => {
          const check = checkFairShare(round.bowls, rem);
          if (!check.ok) {
            unfairFlag = true;
            AUDIO.playSfx('sfx-bounce', 0.72);
            AUDIO.playVoice('v-feed-unfair', { force: true });
            return;
          }
          wonRound = true;
          unfairFlag = false;
          wonReward = api.grantParkReward('feed');
          for (let i = 0; i < Math.min(round.diners.length, save.parkAnimals.length); i++) {
            save.parkAnimals[i] = growAnimal(save.parkAnimals[i], 1).animal;
          }
          save.parkAnimals = consolidateParkAnimals(save.parkAnimals);
          store();
          bowlPos.forEach((bp) => {
            for (let k = 0; k < 5; k++) hearts.push({ x: bp.x + (Math.random() - 0.5) * 44, y: bp.y - 54, vy: -45 - Math.random() * 35, life: 1.2 });
          });
          rewardSlot.replaceChildren(api.makeRewardBanner(wonReward, `🧺 ${count} × ${round.per} = ${round.total} 公平大餐`));
          AUDIO.playSfx('sfx-win', 0.85);
          AUDIO.playVoice('v-feed-fair', { force: true });
          refreshButtons();
        }, true);
        eatBtn.disabled = rem > 0;
      } else {
        btn(actions, `🧺 再买一篮零食 (${money(PARK_ENTRY_FEES.feed)})`, () => openFeedGame(api), true);
      }
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    }
    refreshButtons();

    cv.onpointerdown = (e) => {
      if (wonRound) return;
      const p = toLocal(cv, W, H, e);
      bowlPos.forEach((bp, idx) => {
        // 右上角「↩」拿回1个热区
        if (round.bowls[idx] > 0 && Math.hypot(p.x - (bp.x + 42), p.y - (bp.y - 16)) <= 18) {
          round.bowls[idx]--;
          unfairFlag = false;
          flyingSnacks.push({ sx: bp.x, sy: bp.y, tx: W / 2, ty: 84, p: 0 });
          AUDIO.playSfx('sfx-select', 0.45);
          refreshButtons();
          return;
        }
        // 点小动物或碗，从野餐篮抛物线飞进1个零食
        if (remainingCount() > 0 && Math.abs(p.x - bp.x) <= 58 && p.y >= 150 && p.y <= 315) {
          round.bowls[idx]++;
          unfairFlag = false;
          bowlBounce[idx] = 1;
          flyingSnacks.push({ sx: W / 2 + (Math.random() - 0.5) * 40, sy: 84, tx: bp.x, ty: bp.y - 4, p: 0 });
          AUDIO.playSfx('sfx-select', 0.68);
          if (remainingCount() === 0) AUDIO.playVoice('v-feed-ready', { cooldownMs: 4000 });
          refreshButtons();
        }
      });
    };

    startLoop((dt, now) => {
      const rem = remainingCount();
      const minBowl = Math.min(...round.bowls);
      g.clearRect(0, 0, W, H);

      // 阳光绿草地
      rRect(g, 0, 0, W, H, 16, '#86efac', '#4f2a10', 3);
      for (let i = 0; i < 8; i++) txt(g, i % 2 ? '🌼' : '🌸', 36 + i * 70, i % 2 ? 28 : 306, 15, '#fff', '');

      // 红白格子野餐布
      rRect(g, 34, 34, W - 68, H - 62, 16, '#fffdf6', '#dc2626', 3.5);
      g.save();
      g.beginPath(); g.roundRect(36, 36, W - 72, H - 66, 14); g.clip();
      g.fillStyle = 'rgba(239,68,68,0.14)';
      for (let x = 36; x < W - 36; x += 36) g.fillRect(x, 36, 18, H - 66);
      for (let y = 36; y < H - 30; y += 36) g.fillRect(36, y, W - 72, 18);
      g.restore();

      // 顶部中央：藤编野餐篮 + 剩余零食堆
      rRect(g, W / 2 - 110, 44, 220, 74, 26, '#d97706', '#4f2a10', 3);
      rRect(g, W / 2 - 96, 52, 192, 54, 18, '#fef3c7', '#92400e', 2);
      if (rem > 0) {
        const cols = Math.min(rem, 7);
        for (let i = 0; i < rem; i++) {
          const sx = W / 2 - ((cols - 1) * 24) / 2 + (i % 7) * 24;
          const sy = 72 + Math.floor(i / 7) * 20;
          txt(g, round.snack, sx, sy, 20, '#fff', '');
        }
        txt(g, `剩 ${rem} 个`, W / 2, 128, 13, '#7c2d12', '');
      } else {
        txt(g, wonRound ? `🎉 ${count} × ${round.per} = ${round.total}` : '🧺 篮子分完啦！点下方开吃！', W / 2, 80, 14.5, '#15803d', '');
      }

      // 围坐的小动物 + 陶瓷小碗
      round.diners.forEach((diner, idx) => {
        const bp = bowlPos[idx];
        bowlBounce[idx] = Math.max(0, bowlBounce[idx] - dt * 4);
        const isShort = unfairFlag && round.bowls[idx] === minBowl;
        const hop = wonRound ? Math.abs(Math.sin(now * 8 + idx)) * 12 : isShort ? Math.sin(now * 24) * 4 : Math.sin(now * 3 + idx) * 2;
        const sq = 1 + Math.sin(bowlBounce[idx] * Math.PI) * 0.14;

        // 小动物角色
        txt(g, diner.icon, bp.x, bp.y - 62 - hop, 44, '#fff', '');
        if (isShort) {
          rRect(g, bp.x - 42, bp.y - 114, 84, 24, 10, '#fee2e2', '#dc2626', 2);
          txt(g, '😢 我最少!', bp.x, bp.y - 102, 12, '#b91c1c', '');
        } else if (wonRound) {
          txt(g, '😋', bp.x + 28, bp.y - 84 - hop, 18, '#fff', '');
        }

        // 陶瓷小碗（可点击放大提示）
        g.save();
        g.translate(bp.x, bp.y);
        g.scale(sq, 2 - sq);
        g.fillStyle = isShort ? '#fecaca' : wonRound ? '#bbf7d0' : '#fffdf6';
        g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
        g.beginPath(); g.arc(0, -4, 42, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#fde68a';
        g.beginPath(); g.ellipse(0, -4, 42, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        // 碗里的零食
        const cnt = round.bowls[idx];
        for (let k = 0; k < cnt; k++) {
          const sx = -((Math.min(cnt, 4) - 1) * 15) / 2 + (k % 4) * 15;
          const sy = -10 - Math.floor(k / 4) * 13;
          txt(g, round.snack, sx, sy, 18, '#fff', '');
        }
        txt(g, cnt ? `${cnt} 个` : '点我放', 0, 20, 12.5, '#4f2a10', '');
        g.restore();

        // 拿回1个小圆钮
        if (!wonRound && round.bowls[idx] > 0) {
          circ(g, bp.x + 42, bp.y - 16, 13, '#fef3c7', '#4f2a10', 2);
          txt(g, '↩', bp.x + 42, bp.y - 16, 13, '#7c2d12', '');
        }
      });

      // 抛物线飞行的零食
      for (const fl of flyingSnacks) {
        fl.p += dt * 3.4;
        const t = Math.min(1, fl.p);
        const x = fl.sx + (fl.tx - fl.sx) * t;
        const y = fl.sy + (fl.ty - fl.sy) * t - Math.sin(t * Math.PI) * 65;
        txt(g, round.snack, x, y, 22, '#fff', '');
      }
      while (flyingSnacks.length && flyingSnacks[0].p >= 1) flyingSnacks.shift();

      // 开心冒爱心
      for (const h of hearts) {
        h.y += h.vy * dt; h.life -= dt;
        if (h.life > 0) { g.globalAlpha = Math.min(1, h.life); txt(g, '❤️', h.x, h.y, 17, '#fff', ''); g.globalAlpha = 1; }
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 4. 🚂 真·木轨货运小火车分类站（站台点选玩具 → 抛物线装进彩绘车厢 → 鸣笛冒烟整列发车！）
  // ═══════════════════════════════════════════════════════════════════════
  function openSortGame(api) {
    if (!api.chargeEntry('sort', '🚂 货运火车站门票')) return;
    api.stopPark();
    stopScene();
    const sortIdx = api.pickIdx('sort', MULTI_SORT_SETS.length);
    const set = MULTI_SORT_SETS[sortIdx];
    let ruleIdx = 0;
    let remaining = [...set.items].sort(() => Math.random() - 0.5);
    let selectedId = remaining[0]?.id || null;
    let carA = [], carB = [];
    let roundDone = false, setDone = false, finalReward = null;
    const W = 560, H = 356;

    const st = {
      trainOffsetX: 0, // 发车时向右平滑驶离，入站时从左滑入
      departing: false,
      springA: 0, springB: 0,
      shake: 0,
      flying: [], // { sx,sy,tx,ty,p,icon }
      smoke: [],
    };

    const curRule = () => set.rules[ruleIdx];
    AUDIO.playVoice(curRule().voice, { force: true });

    show(`🚂 货运火车站 · ${set.title}`);
    const hostEl = api.makePetHostBar(`列车长就位！点站台玩具，再点下方车厢【${curRule().label}】装上车！`, false);
    panel.append(hostEl);

    const dimBar = document.createElement('div');
    dimBar.className = 'sort-dim-bar';
    panel.append(dimBar);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const rewardSlot = document.createElement('div');
    panel.append(rewardSlot);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    function switchDimension(nextIdx, announceFlip = true) {
      ruleIdx = nextIdx % set.rules.length;
      remaining = [...set.items].sort(() => Math.random() - 0.5);
      selectedId = remaining[0]?.id || null;
      carA = []; carB = [];
      roundDone = false; setDone = false; finalReward = null;
      st.departing = false;
      st.trainOffsetX = -460; // 新空车从左侧进站！
      rewardSlot.replaceChildren();
      const r = curRule();
      if (announceFlip) AUDIO.playVoiceSequence(['v-sort-magic-flip', r.voice], { force: true });
      else AUDIO.playVoice(r.voice, { force: true });
      refreshChrome();
    }

    function refreshChrome() {
      const rule = curRule();
      hostEl.querySelector('span:last-child').innerHTML = `<b>${api.getCompanion().name}</b>：${setDone ? '太棒啦！所有维度的货运专列全部准点发车！' : `帮我把站台玩具按【${rule.label}】装进两节魔法车厢！`}`;
      dimBar.replaceChildren();
      set.rules.forEach((r, idx) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'sort-dim-pill' + (idx === ruleIdx ? ' active' : '');
        pill.textContent = `✨ 第${idx + 1}变 · ${r.label}`;
        pill.onclick = () => switchDimension(idx, false);
        dimBar.append(pill);
      });
      actions.replaceChildren();
      if (roundDone && !setDone) btn(actions, `🪄 魔法变身：${set.rules[ruleIdx + 1].label}！`, () => switchDimension(ruleIdx + 1, false), true);
      else if (setDone) btn(actions, `🎲 换一组新玩具 (${money(PARK_ENTRY_FEES.sort)})`, () => openSortGame(api), true);
      else btn(actions, '🔊 听分类规则', () => AUDIO.playVoice(rule.voice, { force: true }));
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    }
    refreshChrome();

    function itemPos(idx, total) {
      const step = Math.min(82, (W - 76) / Math.max(1, total));
      const startX = W / 2 - ((total - 1) * step) / 2;
      return { x: startX + idx * step, y: 78 };
    }

    cv.onpointerdown = (e) => {
      if (roundDone || st.departing) return;
      const p = toLocal(cv, W, H, e);
      // 1) 点站台上的玩具选中
      for (let i = 0; i < remaining.length; i++) {
        const ip = itemPos(i, remaining.length);
        if (Math.hypot(p.x - ip.x, p.y - ip.y) <= 34) {
          selectedId = remaining[i].id;
          AUDIO.playSfx('sfx-select', 0.6);
          return;
        }
      }
      // 2) 点左车厢 A (x: 34..216, y: 175..295) 或右车厢 B (x: 230..412, y: 175..295)
      let side = null;
      if (p.y >= 165 && p.y <= 305) {
        if (p.x >= 30 && p.x <= 220) side = 'a';
        else if (p.x >= 224 && p.x <= 416) side = 'b';
      }
      if (!side) return;
      const idx = remaining.findIndex((x) => x.id === selectedId);
      const item = idx >= 0 ? remaining[idx] : remaining[0];
      if (!item) return;
      const rule = curRule();
      const from = itemPos(Math.max(0, idx), remaining.length);
      if (checkMultiSort(item, rule, side)) {
        const tx = side === 'a' ? 124 : 320;
        st.flying.push({ sx: from.x, sy: from.y, tx, ty: 224, p: 0, icon: item.icon });
        if (side === 'a') { carA.push(item); st.springA = 1; }
        else { carB.push(item); st.springB = 1; }
        remaining = remaining.filter((x) => x.id !== item.id);
        selectedId = remaining[0]?.id || null;
        AUDIO.playSfx('sfx-coin', 0.78);
        if (remaining.length === 0) {
          roundDone = true;
          st.departing = true;
          AUDIO.playTrainWhistle();
          const isLast = ruleIdx + 1 >= set.rules.length;
          if (isLast) {
            setDone = true;
            finalReward = api.grantParkReward('sort');
            rewardSlot.replaceChildren(api.makeRewardBanner(finalReward, '🚂 分类大师大奖'));
            AUDIO.playVoice('v-sort-win', { force: true });
          } else {
            save.cash += 100; store(); hud();
            AUDIO.playVoice('v-sort-magic-flip', { force: true });
          }
          refreshChrome();
        }
      } else {
        st.shake = 1;
        const ded = api.deductWrongPenalty();
        AUDIO.playSfx('sfx-bounce', 0.72);
        AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2500 });
        if (ded) notify(`⚠️ 放错车厢 -${money(ded)}，再观察规律！`);
      }
    };

    startLoop((dt, now) => {
      st.springA = Math.max(0, st.springA - dt * 4.5);
      st.springB = Math.max(0, st.springB - dt * 4.5);
      st.shake = Math.max(0, st.shake - dt * 5);
      if (st.departing) {
        st.trainOffsetX += 210 * dt;
      } else if (st.trainOffsetX < 0) {
        st.trainOffsetX = Math.min(0, st.trainOffsetX + 460 * dt);
      }

      if (Math.random() < (st.departing ? 0.55 : 0.14)) {
        st.smoke.push({ x: 492 + st.trainOffsetX, y: 170, vy: -35 - Math.random() * 25, r: 7 + Math.random() * 7, life: 1 });
      }

      const rule = curRule();
      g.clearRect(0, 0, W, H);
      // 晴空站台背景
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#bae6fd'); sky.addColorStop(0.55, '#fef9c3'); sky.addColorStop(1, '#d6b68a');
      rRect(g, 0, 0, W, H, 16, sky, '#4f2a10', 3);

      // 木质装货站台
      rRect(g, 18, 22, W - 36, 114, 14, '#fef3c7', '#4f2a10', 2.8);
      txt(g, remaining.length ? '📦 点一件玩具，再点下面对应的火车车厢' : (setDone ? '🎉 专列满分发车！' : '🚂 呜呜～本轮满载发车，准备魔法变身！'), W / 2, 39, 12.5, '#7c2d12', '');

      // 站台待装玩具
      const shx = Math.sin(st.shake * Math.PI * 6) * 7;
      remaining.forEach((item, i) => {
        const ip = itemPos(i, remaining.length);
        const picked = item.id === selectedId;
        const bob = picked ? Math.sin(now * 8) * 4 : 0;
        rRect(g, ip.x - 32 + shx, ip.y - 26 + bob, 64, 58, 12, picked ? '#fef08a' : '#fffdf6', picked ? '#d97706' : '#4f2a10', picked ? 3 : 2);
        txt(g, item.icon, ip.x + shx, ip.y - 4 + bob, 28, '#fff', '');
        txt(g, item.name, ip.x + shx, ip.y + 21 + bob, 10.5, '#4f2a10', '');
      });

      // 枕木与铁轨
      for (let x = 22; x < W - 20; x += 26) rRect(g, x, 294, 14, 18, 3, '#7c4a21', '#4f2a10', 1.5);
      rRect(g, 12, 290, W - 24, 6, 3, '#94a3b8', '#334155', 1.5);
      rRect(g, 12, 308, W - 24, 6, 3, '#94a3b8', '#334155', 1.5);

      // 整列货运小火车（车厢 A + 车厢 B + 蒸汽机车头）
      g.save();
      g.translate(st.trainOffsetX, 0);

      const drawCar = (x, meta, list, spring) => {
        const drop = Math.sin(spring * Math.PI) * 8;
        // 挂钩
        rRect(g, x + 174, 260, 22, 8, 3, '#334155', '#0f172a', 1.5);
        // 车厢箱体
        rRect(g, x, 184 + drop, 178, 92, 14, meta.bg, '#4f2a10', 3);
        rRect(g, x + 10, 192 + drop, 158, 28, 8, 'rgba(255,255,255,0.9)', '#4f2a10', 1.8);
        txt(g, `${meta.icon} ${meta.name}`, x + 89, 206 + drop, 13.5, '#3f220f', '');
        // 车厢内已装载玩具
        if (list.length) {
          list.forEach((it, k) => txt(g, it.icon, x + 30 + (k % 5) * 30, 248 + drop - Math.floor(k / 5) * 20, 23, '#fff', ''));
        } else {
          txt(g, '👇 点我装上车', x + 89, 248 + drop, 13, '#fff', '#4f2a10');
        }
        // 旋转车轮
        for (const wx of [x + 38, x + 140]) {
          circ(g, wx, 286, 15, '#334155', '#0f172a', 2.5);
          circ(g, wx, 286, 6, '#fbbf24', '#4f2a10', 1.5);
        }
      };

      drawCar(34, rule.a, carA, st.springA);
      drawCar(228, rule.b, carB, st.springB);

      // 蒸汽小车头（右侧）
      rRect(g, 424, 196, 102, 78, 12, '#ef4444', '#4f2a10', 3);
      rRect(g, 424, 166, 52, 46, 8, '#dc2626', '#4f2a10', 3);
      rRect(g, 434, 174, 32, 24, 5, '#e0f2fe', '#4f2a10', 2);
      txt(g, api.getCompanion().icon, 450, 187, 17, '#fff', '');
      rRect(g, 484, 168, 18, 30, 4, '#334155', '#0f172a', 2); // 烟囱
      circ(g, 526, 232, 10, '#fbbf24', '#4f2a10', 2);        // 车头灯
      for (const wx of [448, 502]) {
        circ(g, wx, 286, 16, '#1e293b', '#0f172a', 2.5);
        circ(g, wx, 286, 6, '#fef08a', '#4f2a10', 1.5);
      }
      g.restore();

      // 烟囱白烟
      for (const sm of st.smoke) {
        sm.y += sm.vy * dt; sm.x -= 18 * dt; sm.r += 10 * dt; sm.life -= dt * 0.9;
        if (sm.life > 0) {
          g.globalAlpha = sm.life * 0.7;
          circ(g, sm.x, sm.y, sm.r, '#ffffff');
          g.globalAlpha = 1;
        }
      }
      st.smoke = st.smoke.filter((s) => s.life > 0);

      // 抛物线装车玩具
      for (const fl of st.flying) {
        fl.p += dt * 3.8;
        const t = Math.min(1, fl.p);
        const x = fl.sx + (fl.tx - fl.sx) * t;
        const y = fl.sy + (fl.ty - fl.sy) * t - Math.sin(t * Math.PI) * 58;
        txt(g, fl.icon, x, y, 26, '#fff', '');
      }
      st.flying = st.flying.filter((f) => f.p < 1);
    });
  }

  return { stopScene, openClawMachine, openBankModal, openFeedGame, openSortGame };
})();
