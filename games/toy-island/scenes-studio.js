// 第二批 5 大真实物理玩具场景（60fps Canvas 动画 + 直接触控交互）
// 5) 阳光玻璃温室(浇水拔节+实体木尺卡尺)  6) 布谷鸟钟楼车站  7) 黄铜望远镜星空目镜
// 8) 聚光灯彩虹木琴舞台(实体木槌敲击)      9) 镜前试帽台 & 车库喷漆转盘

const PARK_SCENES_STUDIO = (() => {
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

  function toLocal(cv, w, h, e) {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * w,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * h,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 5. 🌱 真·阳光玻璃温室（提水壶洒水滴 + 嫩芽拔节生长 + 0~20cm 可拖实体木尺卡尺）
  // ═══════════════════════════════════════════════════════════════════════
  function openGreenhouseModal(api) {
    api.stopPark();
    stopScene();
    if (!save.greenhouse || typeof save.greenhouse !== 'object') {
      save.greenhouse = { plantId: null, stage: 0, harvested: 0 };
    }
    let lastReward = null;
    let rulerQ = null;
    let wrongTip = '';
    let waterAnim = 0;
    let growCm = 4;
    let caliperCm = 10; // 可上下拖动对准花顶的实体卡尺红线！
    let draggingCaliper = false;
    const drops = [];
    const W = 540, H = 264;
    const BASE_Y = 224, PX_CM = 9.2;

    const initPlant = GREENHOUSE_PLANTS.find((x) => x.id === save.greenhouse.plantId);
    if (initPlant && save.greenhouse.stage === 0 && initPlant.voice) {
      AUDIO.playVoiceSequence(['v-greenhouse-open', initPlant.voice], { force: true });
    } else if (initPlant && save.greenhouse.stage === 1) {
      AUDIO.playVoice('v-greenhouse-ruler', { force: true });
    } else {
      AUDIO.playVoice('v-greenhouse-open', { force: true });
    }

    const renderModal = () => {
      stopScene();
      const gh = save.greenhouse;
      const plant = GREENHOUSE_PLANTS.find((x) => x.id === gh.plantId);
      const pUnit = plant?.unit || 'cm';
      const pUnitLabel = pUnit === 'm' ? '米' : '厘米';
      if (plant && gh.stage === 1 && !rulerQ) {
        rulerQ = generateRulerQuestion(plant.heights[1], pUnit);
        growCm = rulerQ.cm;
        caliperCm = rulerQ.cm;
      }

      show(`🌱 阳光玻璃温室 · 已收获 ${gh.harvested || 0} 棵 · 👜 ${money(save.cash)}`);
      panel.append(api.makePetHostBar(lastReward ? '鲜花盛开结果啦！卖花赚到零花钱啦！' : '买花种、买清水花肥用心照料，盛开就能卖花赚零花钱！', Boolean(lastReward)));
      if (lastReward) panel.append(api.makeRewardBanner(lastReward, '🌻 鲜花盛开大丰收'));

      const { cv, g } = makeStageCanvas(W, H);
      panel.append(cv);

      if (wrongTip) {
        const wEl = document.createElement('p');
        wEl.style.color = '#dc2626';
        wEl.style.margin = '4px 0';
        wEl.textContent = wrongTip;
        panel.append(wEl);
      }

      // 下方情境交互控件
      if (!plant) {
        const ownedSeeds = Array.isArray(save.seeds) ? save.seeds : [];
        const grid = document.createElement('div');
        grid.className = 'plant-grid';
        for (const pl of GREENHOUSE_PLANTS) {
          const unlocked = pl.starter || ownedSeeds.includes(pl.id);
          const seedCost = pl.starter ? GREENHOUSE_COSTS.starterSeed : GREENHOUSE_COSTS.rareSeed;
          const pb = document.createElement('button');
          pb.type = 'button';
          pb.className = 'plant-pick-btn' + (unlocked ? '' : ' locked');
          pb.disabled = !unlocked;
          const uTag = pl.unit === 'm' ? '📏米' : '📏厘米';
          pb.innerHTML = `<span>${pl.icon}</span><b>${unlocked ? `种 ${pl.name} · ${uTag} · ${money(seedCost)}` : `🔒 ${pl.name}（打木箱）`}</b>`;
          pb.onclick = () => {
            if (save.cash < seedCost) {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-base-need-money', { force: true });
              wrongTip = `💰 买 ${pl.name} 种子需要 ${money(seedCost)}，先去喷泉免费吹泡泡或打坦克赚零花钱吧！`;
              renderModal();
              return;
            }
            save.cash -= seedCost;
            lastReward = null; wrongTip = '';
            save.greenhouse.plantId = pl.id;
            save.greenhouse.stage = 0;
            growCm = 4;
            store(); hud();
            AUDIO.playCoinSlot();
            notify(`🌱 买下 ${pl.name} 种子 -${money(seedCost)}`);
            if (pl.voice) AUDIO.playVoice(pl.voice, { force: true });
            renderModal();
          };
          grid.append(pb);
        }
        panel.append(grid);
      } else if (gh.stage === 0) {
        const careFee = GREENHOUSE_COSTS.careSupply;
        const qLine = document.createElement('p');
        qLine.style.margin = '4px 0 6px';
        qLine.innerHTML = `<b>${plant.name}小嫩芽：${plant.careQ}</b> <small style="color:#7c4a21;">（每次浇水/施肥材料费 ${money(careFee)}）</small>`;
        panel.append(qLine);
        const opts = [{ label: plant.good, ok: true }, { label: plant.bad, ok: false }].sort(() => Math.random() - 0.5);
        const row = document.createElement('div');
        row.className = 'dialog-actions';
        for (const o of opts) {
          btn(row, `${o.label} · ${money(careFee)}`, () => {
            if (save.cash < careFee) {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-base-need-money', { force: true });
              wrongTip = `💰 买浇水/施肥材料需要 ${money(careFee)}，钱包余额不够啦，先去吹泡泡或打坦克赚点零花钱！`;
              renderModal();
              return;
            }
            save.cash -= careFee;
            store(); hud();
            if (o.ok) {
              wrongTip = '';
              waterAnim = 1.0;
              AUDIO.playSpray(false);
              notify(`💧 买材料照料小苗 -${money(careFee)}`);
              AUDIO.playVoiceSequence(['v-plant-grow', 'v-greenhouse-ruler'], { force: true });
              for (let k = 0; k < 18; k++) {
                drops.push({ x: 345 + (Math.random() - 0.5) * 28, y: 112, vx: -35 - Math.random() * 25, vy: 55 + Math.random() * 65, life: 0.7 });
              }
              timers.push(setTimeout(() => {
                save.greenhouse.stage = 1;
                store();
                rulerQ = generateRulerQuestion(plant.heights[1], plant.unit || 'cm');
                growCm = 2;
                caliperCm = rulerQ.cm;
                AUDIO.playSfx('sfx-coin', 0.85);
                renderModal();
              }, 520));
            } else {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-greenhouse-wrong', { cooldownMs: 2200 });
              wrongTip = `不对哦！白花了 ${money(careFee)} 材料费，小苗会难过的，换另一种试试！`;
              renderModal();
            }
          }, true);
        }
        panel.append(row);
      } else {
        const row = document.createElement('div');
        row.className = 'choice-row';
        for (const cmOpt of rulerQ.choices) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'big-choice-btn';
          b.innerHTML = `<b>${cmOpt} ${pUnit}</b><small>${cmOpt} ${pUnitLabel}</small>`;
          b.onclick = () => {
            if (cmOpt === rulerQ.cm) {
              save.greenhouse.harvested = (save.greenhouse.harvested || 0) + 1;
              if (!save.plantCounts || typeof save.plantCounts !== 'object') save.plantCounts = {};
              save.plantCounts[plant.id] = (save.plantCounts[plant.id] || 0) + 1;
              save.greenhouse.plantId = null;
              save.greenhouse.stage = 0;
              rulerQ = null; wrongTip = '';
              lastReward = api.grantParkReward('greenhouse');
              AUDIO.playSfx('sfx-win', 0.92);
              AUDIO.playVoice('v-greenhouse-win', { force: true });
              renderModal();
            } else {
              const ded = api.deductWrongPenalty();
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-ruler-wrong', { cooldownMs: 2200 });
              wrongTip = ded ? `量错啦（扣 ${money(ded)}）！顺着红色水平虚线看左侧木尺刻度哦！` : '顺着红色水平虚线再数数左侧木尺刻度！';
              renderModal();
            }
          };
          row.append(b);
        }
        panel.append(row);
      }

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (plant && gh.stage === 0 && plant.voice) {
        btn(actions, '🔊 听照料题', () => AUDIO.playVoice(plant.voice, { force: true }));
      } else if (plant && gh.stage === 1) {
        btn(actions, '🔊 听量尺提示', () => AUDIO.playVoice('v-greenhouse-ruler', { force: true }));
      }
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
      panel.append(actions);

      // 允许在量身高阶段上下拖动木尺滑块直观比对刻度
      cv.onpointerdown = (e) => {
        if (!plant || gh.stage !== 1) return;
        const p = toLocal(cv, W, H, e);
        if (p.x >= 46 && p.x <= 320) {
          draggingCaliper = true;
          caliperCm = clamp(Math.round((BASE_Y - p.y) / PX_CM), 0, 20);
        }
      };
      cv.onpointermove = (e) => {
        if (!draggingCaliper) return;
        const p = toLocal(cv, W, H, e);
        caliperCm = clamp(Math.round((BASE_Y - p.y) / PX_CM), 0, 20);
      };
      cv.onpointerup = () => { draggingCaliper = false; };
      cv.onpointercancel = () => { draggingCaliper = false; };

      startLoop((dt, now) => {
        waterAnim = Math.max(0, waterAnim - dt * 1.4);
        if (plant && gh.stage === 1 && rulerQ) {
          growCm += (rulerQ.cm - growCm) * Math.min(1, dt * 6);
        }

        g.clearRect(0, 0, W, H);
        // 阳光玻璃花房穹顶
        const bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#dcfce7'); bg.addColorStop(1, '#fef9c3');
        rRect(g, 0, 0, W, H, 16, bg, '#4f2a10', 3);
        // 玻璃棚拱肋 + 阳光斜射光束
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4;
        for (let x = 70; x < W; x += 95) {
          g.beginPath(); g.moveTo(x, 6); g.lineTo(x - 36, H - 40); g.stroke();
        }
        // 木质花架工作台
        rRect(g, 14, BASE_Y - 2, W - 28, 38, 8, '#b8783f', '#4f2a10', 2.8);

        // 左侧实体 0~20 刻度手绘标尺（花草为黄铜厘米木尺 cm；大树自动升级为鎏金米尺测高仪 m！）
        const isTree = pUnit === 'm';
        const rTop = BASE_Y - 20 * PX_CM - 10;
        rRect(g, 48, rTop, 64, 20 * PX_CM + 18, 8, isTree ? '#fef08a' : '#f5d487', isTree ? '#92400e' : '#4f2a10', 2.6);
        g.font = '900 11px system-ui, sans-serif';
        g.textAlign = 'right'; g.textBaseline = 'middle';
        for (let cm = 0; cm <= 20; cm++) {
          const y = BASE_Y - cm * PX_CM;
          const major = cm % 5 === 0;
          g.strokeStyle = '#4f2a10'; g.lineWidth = major ? 2 : 1.1;
          g.beginPath(); g.moveTo(112 - (major ? 20 : 11), y); g.lineTo(112, y); g.stroke();
          if (major) { g.fillStyle = '#4f2a10'; g.fillText(String(cm), 86, y); }
        }
        txt(g, isTree ? 'm (米)' : 'cm', 80, rTop - 8, 11, isTree ? '#b45309' : '#7c4a21', '');

        // 中央陶土花盆 / 大树树坑
        const potX = 278;
        if (plant) {
          const topY = BASE_Y - growCm * PX_CM;
          if (isTree && gh.stage === 1) {
            // 参天大树棕色粗壮树干 + 郁郁葱葱多层树冠
            g.strokeStyle = '#78350f'; g.lineWidth = 15; g.lineCap = 'round';
            g.beginPath(); g.moveTo(potX, BASE_Y); g.lineTo(potX, topY + 26); g.stroke();
            g.strokeStyle = '#92400e'; g.lineWidth = 5;
            g.beginPath(); g.moveTo(potX, topY + 46); g.lineTo(potX - 24, topY + 32);
            g.moveTo(potX, topY + 42); g.lineTo(potX + 24, topY + 28); g.stroke();
            const crownCol = plant.id === 'ginkgo' ? '#facc15' : plant.id === 'cherrytree' ? '#f9a8d4' : plant.id === 'redwood' ? '#16a34a' : '#22c55e';
            const crownEdge = plant.id === 'ginkgo' ? '#b45309' : plant.id === 'cherrytree' ? '#db2777' : '#14532d';
            circ(g, potX - 24, topY + 24, 20, crownCol, crownEdge, 2.2);
            circ(g, potX + 24, topY + 24, 20, crownCol, crownEdge, 2.2);
            circ(g, potX, topY + 14, 24, crownCol, crownEdge, 2.4);
            txt(g, plant.icon, potX, topY + 14, 30, '#fff', '');
            txt(g, '💡 1 米 = 100 厘米', 428, 30, 11.5, '#7c2d12', '');
          } else {
            // 拔节生长的花草嫩芽与枝叶
            g.strokeStyle = '#16a34a'; g.lineWidth = 9; g.lineCap = 'round';
            g.beginPath(); g.moveTo(potX, BASE_Y); g.lineTo(potX, topY + 12); g.stroke();
            g.fillStyle = '#22c55e';
            g.beginPath(); g.ellipse(potX - 18, (BASE_Y + topY) / 2 + 8, 18, 8, -0.45, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(potX + 18, (BASE_Y + topY) / 2 - 2, 18, 8, 0.45, 0, Math.PI * 2); g.fill();
            const sway = Math.sin(now * 3) * 2;
            txt(g, gh.stage === 0 ? plant.sprout : plant.icon, potX + sway, topY + 8, gh.stage === 0 ? 32 : 38, '#fff', '');
          }

          if (gh.stage === 1 && rulerQ) {
            // 精准红色对准虚线 + 左侧木尺可上下拖动的黄铜游标卡尺指针！
            const aimY = BASE_Y - rulerQ.cm * PX_CM;
            g.save();
            g.strokeStyle = '#ef4444'; g.lineWidth = 2.4; g.setLineDash([7, 5]);
            g.beginPath(); g.moveTo(112, aimY); g.lineTo(potX + 34, aimY); g.stroke();
            g.restore();
            const calY = BASE_Y - caliperCm * PX_CM;
            g.fillStyle = '#ef4444'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(112, calY); g.lineTo(126, calY - 7); g.lineTo(126, calY + 7); g.closePath(); g.fill(); g.stroke();
          }
        } else {
          txt(g, '👇 挑一颗种子放进花盆', potX, 138, 15, '#166534', '');
        }
        rRect(g, potX - 40, BASE_Y - 2, 80, 28, 6, '#c87d3b', '#4f2a10', 2.6);
        rRect(g, potX - 46, BASE_Y - 10, 92, 12, 5, '#dfa167', '#4f2a10', 2.2);

        // 右侧：悬空蓝水壶（照料正确时倾斜浇水！）
        g.save();
        g.translate(415, 118 + Math.sin(now * 2.5) * 3);
        g.rotate(waterAnim > 0 ? -0.58 : -0.1);
        rRect(g, -26, -18, 50, 36, 10, '#38bdf8', '#4f2a10', 2.6);
        g.strokeStyle = '#0284c7'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(-24, -4); g.lineTo(-48, -16); g.stroke();
        circ(g, -50, -18, 7, '#bae6fd', '#4f2a10', 2);
        g.restore();
        txt(g, api.getCompanion().icon, 458, 186, 38, '#fff', '');

        // 水滴粒子
        for (const d of drops) {
          d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 260 * dt; d.life -= dt;
          if (d.life > 0) circ(g, d.x, d.y, 4, '#38bdf8');
        }
      });
    };
    renderModal();
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 6. 🕰️ 真·布谷鸟钟楼车站（摇晃钟摆 + 齿轮 + 答对布谷鸟开门弹跳报时 & 火车出洞！）
  // ═══════════════════════════════════════════════════════════════════════
  function openClockGame(api) {
    if (!api.chargeEntry('clock', '🕰️ 布谷鸟钟楼车票')) return;
    api.stopPark();
    stopScene();
    const round = generateClockRound(api.pickIdx('clock', CLOCK_PRESETS.length));
    let solved = false, rw = null;
    const st = { cuckooPop: 0, trainX: 112, shake: 0 };
    const W = 540, H = 296;

    AUDIO.playVoice('v-clock-open', { force: true });
    show('🕰️ 布谷鸟钟楼车站 · 准点发车');
    const hostEl = api.makePetHostBar('红短时针、蓝长分针！认对发车时间，布谷鸟报时送火车出洞！', false);
    panel.append(hostEl);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const rewardSlot = document.createElement('div');
    panel.append(rewardSlot);

    const row = document.createElement('div');
    row.className = 'choice-row';
    panel.append(row);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    function refreshUI(wrongChoice = null) {
      row.replaceChildren();
      for (const opt of round.options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongChoice === opt.digital ? ' shake' : '');
        b.disabled = solved;
        b.innerHTML = `<b>${opt.digital}</b><small>${opt.cn}</small>`;
        b.onclick = () => {
          if (checkClockChoice(round, opt.digital)) {
            solved = true;
            rw = api.grantParkReward('clock');
            rewardSlot.replaceChildren(api.makeRewardBanner(rw, `🕰️ 准点 ${round.answer} 发车`));
            AUDIO.playCuckoo();
            timers.push(setTimeout(() => AUDIO.playTrainWhistle(), 320));
            AUDIO.playVoice('v-clock-win', { force: true });
            refreshUI(null);
          } else {
            st.shake = 1;
            const ded = api.deductWrongPenalty();
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-clock-wrong', { cooldownMs: 2500 });
            if (ded) notify(`⚠️ 选错时间 -${money(ded)}，仔细看红短针和蓝长针！`);
            refreshUI(opt.digital);
          }
        };
        row.append(b);
      }
      actions.replaceChildren();
      if (solved) btn(actions, `🕰️ 下一班列车 (${money(PARK_ENTRY_FEES.clock)})`, () => openClockGame(api), true);
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    }
    refreshUI();

    startLoop((dt, now) => {
      st.shake = Math.max(0, st.shake - dt * 5);
      if (solved) {
        st.cuckooPop = Math.min(1, st.cuckooPop + dt * 4);
        st.trainX = Math.min(W + 90, st.trainX + 185 * dt);
      }
      g.clearRect(0, 0, W, H);
      // 瑞士木屋钟楼车站全景
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#bae6fd'); bg.addColorStop(0.75, '#dcfce7'); bg.addColorStop(1, '#86efac');
      rRect(g, 0, 0, W, H, 16, bg, '#4f2a10', 3);

      // 左侧：摇摆钟摆 + 布谷鸟木塔 + 实体表盘
      const towerX = 270;
      // 钟摆
      const pendA = Math.sin(now * 3.4) * 0.34;
      g.save();
      g.translate(towerX, 206);
      g.rotate(pendA);
      g.strokeStyle = '#92400e'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 52); g.stroke();
      circ(g, 0, 52, 13, '#ffd700', '#4f2a10', 2.4);
      g.restore();

      // 木屋主体与人字屋顶
      rRect(g, towerX - 96, 56, 192, 168, 14, '#a6652c', '#4f2a10', 3.2);
      g.fillStyle = '#c83e37'; g.strokeStyle = '#4f2a10'; g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(towerX - 114, 62); g.lineTo(towerX, 8); g.lineTo(towerX + 114, 62);
      g.closePath(); g.fill(); g.stroke();

      // 顶部布谷鸟小木门（答对弹出小鸟喊布谷！）
      rRect(g, towerX - 24, 24, 48, 30, 6, solved ? '#1e293b' : '#7c4a21', '#4f2a10', 2.2);
      if (st.cuckooPop > 0.05) {
        txt(g, '🐦', towerX, 39 - st.cuckooPop * 6, 24, '#fff', '');
        if (st.cuckooPop > 0.8) {
          rRect(g, towerX + 30, 16, 76, 24, 10, '#fffdf6', '#4f2a10', 2);
          txt(g, '布～谷!', towerX + 68, 28, 12, '#b45309', '');
        }
      }

      // 两侧旋转黄铜齿轮装饰
      for (const [gx, gy, dir] of [[towerX - 120, 152, 1], [towerX + 120, 152, -1]]) {
        g.save();
        g.translate(gx, gy);
        g.rotate(now * 1.1 * dir);
        circ(g, 0, 0, 20, '#d6a449', '#4f2a10', 2.4);
        circ(g, 0, 0, 8, '#fef3c7', '#4f2a10', 1.8);
        g.restore();
      }

      // 大圆钟面
      const cx = towerX + Math.sin(st.shake * Math.PI * 6) * 5, cy = 140;
      circ(g, cx, cy, 74, '#fffdf6', '#4f2a10', 4);
      circ(g, cx, cy, 67, '#fffdf6', '#d6a449', 2.2);
      g.font = '900 13.5px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        g.fillStyle = i % 3 === 0 ? '#b45309' : '#3f220f';
        g.fillText(String(i), cx + Math.cos(a) * 51, cy + Math.sin(a) * 51);
        circ(g, cx + Math.cos(a) * 62, cy + Math.sin(a) * 62, i % 3 === 0 ? 2.4 : 1.5, '#8c5223');
      }
      const minA = (round.m / 60) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#2563eb'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(minA) * 46, cy + Math.sin(minA) * 46); g.stroke();
      const hrA = (((round.h % 12) + round.m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#dc2626'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hrA) * 32, cy + Math.sin(hrA) * 32); g.stroke();
      circ(g, cx, cy, 6.5, '#ffce44', '#4f2a10', 2);

      // 底部站台铁轨 + 等候发车的迷你小火车
      rRect(g, 10, 272, W - 20, 8, 3, '#64748b', '#334155', 1.6);
      rRect(g, 18, 226, 62, 50, 28, '#334155', '#4f2a10', 2.6); // 隧道洞口
      // 小火车
      rRect(g, st.trainX - 38, 240, 74, 30, 8, '#ef4444', '#4f2a10', 2.4);
      txt(g, api.getCompanion().icon, st.trainX - 10, 254, 18, '#fff', '');
      circ(g, st.trainX - 20, 272, 7, '#1e293b', '#fbbf24', 1.5);
      circ(g, st.trainX + 18, 272, 7, '#1e293b', '#fbbf24', 1.5);
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 7. 🔭 真·黄铜望远镜星空目镜（夜空星河 + 星座连线 + 答对宝石星化作流星飞入点亮！）
  // ═══════════════════════════════════════════════════════════════════════
  function openPatternGame(api) {
    if (!api.chargeEntry('pattern', '🔭 星空天文台门票')) return;
    api.stopPark();
    stopScene();
    const round = generatePatternRound(api.pickIdx('pattern', PATTERN_BANK.length));
    let solved = false, rw = null;
    const st = { meteor: null, stars: Array.from({ length: 34 }, () => ({ x: Math.random() * 540, y: Math.random() * 250, r: 1 + Math.random() * 2, ph: Math.random() * 6 })) };
    const W = 540, H = 258;

    AUDIO.playVoice('v-pattern-open', { force: true });
    show('🔭 星空天文台 · 望远镜目镜');
    const hostEl = api.makePetHostBar('透过黄铜望远镜看星河！找出规律，让流星飞进问号星座！', false);
    panel.append(hostEl);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const rewardSlot = document.createElement('div');
    panel.append(rewardSlot);

    const row = document.createElement('div');
    row.className = 'choice-row';
    panel.append(row);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    function refreshUI(wrongVal = null) {
      row.replaceChildren();
      for (const ch of round.choices) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongVal === ch ? ' shake' : '');
        b.disabled = solved;
        b.textContent = ch;
        b.onclick = () => {
          if (checkPatternChoice(round, ch)) {
            solved = true;
            st.meteor = { sx: 270, sy: 245, tx: 446, ty: 128, p: 0, token: ch };
            rw = api.grantParkReward('pattern');
            rewardSlot.replaceChildren(api.makeRewardBanner(rw, `🌟 星座连线：${round.hint}`));
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-pattern-win', { force: true });
            refreshUI(null);
          } else {
            const ded = api.deductWrongPenalty();
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-pattern-wrong', { cooldownMs: 2500 });
            if (ded) notify(`⚠️ 选错规律 -${money(ded)}，再看看星空排列！`);
            refreshUI(ch);
          }
        };
        row.append(b);
      }
      actions.replaceChildren();
      if (solved) btn(actions, `🔭 观测下一片星空 (${money(PARK_ENTRY_FEES.pattern)})`, () => openPatternGame(api), true);
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    }
    refreshUI();

    startLoop((dt, now) => {
      g.clearRect(0, 0, W, H);
      // 望远镜外框（深蓝星空目镜 + 复古黄铜镜筒边）
      rRect(g, 0, 0, W, H, 22, '#0f172a', '#d6a449', 6);
      const neb = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 260);
      neb.addColorStop(0, '#1e3a8a'); neb.addColorStop(1, '#090d1f');
      rRect(g, 8, 8, W - 16, H - 16, 16, neb, '#fbbf24', 2);

      // 闪烁背景群星
      for (const s of st.stars) {
        g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now * 2.2 + s.ph));
        circ(g, s.x, s.y, s.r, '#fef08a');
      }
      g.globalAlpha = 1;

      // 望远镜十字准星刻度
      g.strokeStyle = 'rgba(251,191,36,0.22)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(20, H / 2); g.lineTo(W - 20, H / 2); g.stroke();
      g.beginPath(); g.arc(W / 2, H / 2, 110, 0, Math.PI * 2); g.stroke();

      // 星座规律节点连线
      const total = round.seq.length + 1;
      const pts = [];
      for (let i = 0; i < total; i++) {
        pts.push({ x: 64 + (i * (W - 128)) / (total - 1), y: 128 + (i % 2 === 0 ? -18 : 18) });
      }
      g.strokeStyle = solved ? '#fde047' : 'rgba(147,197,253,0.55)';
      g.lineWidth = solved ? 3.5 : 2.2;
      g.beginPath();
      pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.stroke();

      pts.forEach((p, i) => {
        const isLast = i === total - 1;
        const pulse = isLast && !solved ? Math.sin(now * 6) * 3 : 0;
        circ(g, p.x, p.y, 26 + pulse, isLast && !solved ? 'rgba(251,191,36,0.22)' : '#1e293b', isLast ? '#fde047' : '#60a5fa', 2.8);
        const label = String(isLast ? (solved && (!st.meteor || st.meteor.p >= 1) ? round.answer : '？') : round.seq[i]);
        const fz = label.length >= 3 ? 12.5 : label.length === 2 ? 17 : 22;
        txt(g, label, p.x, p.y + 1, fz, isLast ? '#fde047' : '#fff', '');
      });

      // 流星飞入问号槽位动画！
      if (st.meteor && st.meteor.p < 1) {
        st.meteor.p = Math.min(1, st.meteor.p + dt * 2.8);
        const t = st.meteor.p;
        const lastP = pts[pts.length - 1];
        const mx = st.meteor.sx + (lastP.x - st.meteor.sx) * t;
        const my = st.meteor.sy + (lastP.y - st.meteor.sy) * t;
        g.strokeStyle = '#fde047'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(mx, my); g.lineTo(mx - (lastP.x - st.meteor.sx) * 0.14, my - (lastP.y - st.meteor.sy) * 0.14); g.stroke();
        circ(g, mx, my, 18, '#fef08a', '#f59e0b', 2.5);
        txt(g, String(st.meteor.token), mx, my + 1, 18, '#7c2d12', '');
      }
      txt(g, '🔭 望远镜观测中 · 找出星座规律', W / 2, 232, 12.5, '#cbd5e1', '');
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 8. 🎼 真·聚光灯彩虹木琴舞台（3D 梯形木琴 + 实体木槌挥动敲击 + 宠物伴舞！）
  // ═══════════════════════════════════════════════════════════════════════
  function openMusicGame(api) {
    if (!api.chargeEntry('music', '🎼 彩虹音乐厅门票')) return;
    api.stopPark();
    stopScene();
    const round = generateMusicRound(api.pickIdx('music', MUSIC_MELODIES.length));
    let stepIdx = 0, playingDemo = false, solved = false, rw = null;
    const W = 540, H = 296;
    const keyBounce = MUSIC_NOTES.map(() => 0);
    const notesFx = [];
    const mallet = { x: 270, y: 120, strike: 0 };

    const keyRect = (i) => {
      const kw = 66, gap = 12;
      const sx = (W - (6 * kw + 5 * gap)) / 2 + i * (kw + gap);
      const kh = 148 - i * 10; // 真实木琴左长右短的梯形音条！
      return { x: sx, y: 122 + i * 5, w: kw, h: kh };
    };

    function hitKey(noteId) {
      const r = keyRect(noteId);
      keyBounce[noteId] = 1;
      mallet.x = r.x + r.w / 2;
      mallet.y = r.y + r.h / 2;
      mallet.strike = 1;
      AUDIO.playNote(MUSIC_NOTES[noteId].freq, 0.44);
      notesFx.push({ x: mallet.x, y: r.y, vy: -55, glyph: noteId % 2 ? '♪' : '♫', col: MUSIC_NOTES[noteId].col, life: 1 });
    }

    AUDIO.playVoice('v-music-open', { force: true });
    show(`🎼 彩虹音乐厅 · 《${round.title}》`);
    const hostEl = api.makePetHostBar('先听示范旋律，再直接点舞台上的彩虹木琴音条敲出一样的音符！', false);
    panel.append(hostEl);

    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const rewardSlot = document.createElement('div');
    panel.append(rewardSlot);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    panel.append(actions);

    function playDemo() {
      for (const id of timers) clearTimeout(id);
      timers = [];
      playingDemo = true; stepIdx = 0;
      round.notes.forEach((nid, i) => {
        timers.push(setTimeout(() => hitKey(nid), 380 + i * 500));
        if (i === round.notes.length - 1) timers.push(setTimeout(() => { playingDemo = false; }, 380 + i * 500 + 360));
      });
    }

    function refreshActions() {
      actions.replaceChildren();
      if (solved) btn(actions, `🎼 下一首演唱会 (${money(PARK_ENTRY_FEES.music)})`, () => openMusicGame(api), true);
      else btn(actions, '🔊 再听一遍示范', playDemo, true);
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); });
    }
    refreshActions();

    cv.onpointerdown = (e) => {
      if (playingDemo || solved) return;
      const p = toLocal(cv, W, H, e);
      for (let i = 0; i < MUSIC_NOTES.length; i++) {
        const r = keyRect(i);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          hitKey(i);
          if (i === round.notes[stepIdx]) {
            stepIdx++;
            if (stepIdx >= round.notes.length) {
              solved = true;
              rw = api.grantParkReward('music');
              rewardSlot.replaceChildren(api.makeRewardBanner(rw, '🎼 小小音乐家大奖'));
              AUDIO.playSfx('sfx-win', 0.9);
              AUDIO.playVoice('v-music-win', { force: true });
              refreshActions();
            }
          } else {
            AUDIO.playSfx('sfx-bounce', 0.55);
            AUDIO.playVoice('v-music-wrong', { cooldownMs: 3200 });
            stepIdx = 0;
          }
          return;
        }
      }
    };

    timers.push(setTimeout(playDemo, 2200));

    startLoop((dt, now) => {
      mallet.strike = Math.max(0, mallet.strike - dt * 5);
      g.clearRect(0, 0, W, H);
      // 舞台背景 + 红丝绒幕布 + 顶部聚光灯
      rRect(g, 0, 0, W, H, 16, '#1e1b4b', '#4f2a10', 3);
      for (const sx of [130, 270, 410]) {
        const sw = Math.sin(now * 1.8 + sx) * 28;
        g.fillStyle = 'rgba(254, 240, 138, 0.13)';
        g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx - 68 + sw, H); g.lineTo(sx + 68 + sw, H); g.closePath(); g.fill();
      }
      // 两侧红幕布
      rRect(g, 0, 0, 32, H, 10, '#991b1b', '#4f2a10', 2);
      rRect(g, W - 32, 0, 32, H, 10, '#991b1b', '#4f2a10', 2);

      // 舞台伴舞小动物 + 动态居中旋律进度指示灯（适配 4~6 音符全部 16 首儿歌！）
      const danceY = solved || mallet.strike > 0.2 ? Math.abs(Math.sin(now * 10)) * 10 : Math.sin(now * 3) * 3;
      txt(g, api.getCompanion().icon, 86, 62 - danceY, 40, '#fff', '');
      const dotGap = Math.min(44, 300 / Math.max(1, round.notes.length));
      const dotStart = 310 - ((round.notes.length - 1) * dotGap) / 2;
      round.notes.forEach((nid, i) => {
        const dx = dotStart + i * dotGap;
        circ(g, dx, 58, 15, i < stepIdx ? MUSIC_NOTES[nid].col : 'rgba(255,255,255,0.16)', '#fde047', 2);
        txt(g, i < stepIdx ? MUSIC_NOTES[nid].num : '♪', dx, 59, 13.5, '#fff', '');
      });

      // 木琴底座胡桃木支架横梁
      rRect(g, 42, 168, W - 84, 14, 6, '#8b5122', '#4f2a10', 2.4);
      rRect(g, 42, 224, W - 84, 14, 6, '#8b5122', '#4f2a10', 2.4);

      // 6 根彩虹梯形实木音条
      MUSIC_NOTES.forEach((nk, i) => {
        keyBounce[i] = Math.max(0, keyBounce[i] - dt * 5);
        const r = keyRect(i);
        const press = Math.sin(keyBounce[i] * Math.PI) * 6;
        rRect(g, r.x, r.y + press, r.w, r.h, 12, nk.col, '#4f2a10', 3);
        circ(g, r.x + r.w / 2, r.y + 16 + press, 4, '#fef08a', '#4f2a10', 1.4);
        circ(g, r.x + r.w / 2, r.y + r.h - 16 + press, 4, '#fef08a', '#4f2a10', 1.4);
        txt(g, nk.num, r.x + r.w / 2, r.y + r.h / 2 - 8 + press, 22, '#fff', '#4f2a10');
        txt(g, nk.solfege, r.x + r.w / 2, r.y + r.h / 2 + 16 + press, 12, '#fff', '#4f2a10');
      });

      // 实体木槌敲击动画！
      if (mallet.strike > 0.02) {
        g.save();
        g.translate(mallet.x + 28, mallet.y + 28);
        g.rotate(-0.55 + mallet.strike * 0.48);
        g.strokeStyle = '#d6a449'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -34); g.stroke();
        circ(g, -36, -36, 11, '#ef4444', '#4f2a10', 2.2);
        g.restore();
      }

      // 飘起彩色音符
      for (const n of notesFx) {
        n.y += n.vy * dt; n.life -= dt;
        if (n.life > 0) { g.globalAlpha = n.life; txt(g, n.glyph, n.x, n.y, 22, n.col, '#fff'); g.globalAlpha = 1; }
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 9A. 🎀 真·穿衣镜旋转试帽台（站在欧式黄铜穿衣镜前实时试戴帽子 + 走收银机付款！）
  // ═══════════════════════════════════════════════════════════════════════
  function openHatShop(api) {
    api.stopPark();
    stopScene();
    api.normalizeAllParkAnimals();
    if (!Array.isArray(save.ownedHats)) save.ownedHats = [];
    let petIdx = 0;
    let previewHat = null;
    let sparkle = 0;
    const W = 540, H = 224;
    AUDIO.playVoice('v-hat-open', { force: true });

    const renderModal = () => {
      stopScene();
      show('🎀 小动物试帽间 · 镜前试戴', '挑一只小动物站到穿衣镜前，试戴满意再用真人民币买回家！');
      const pets = save.parkAnimals;
      if (!pets.length) {
        const p = document.createElement('p');
        p.textContent = '乐园里还没有小动物哦，先去打完一波救出小动物吧！';
        panel.append(p);
      } else {
        petIdx = clamp(petIdx, 0, pets.length - 1);
        const curPet = pets[petIdx];
        const { cv, g } = makeStageCanvas(W, H);
        panel.append(cv);

        const petRow = document.createElement('div');
        petRow.className = 'hat-pet-row';
        pets.slice(0, 8).forEach((pt, idx) => {
          const pb = document.createElement('button');
          pb.type = 'button';
          pb.className = 'hat-pet-pill' + (idx === petIdx ? ' active' : '');
          pb.textContent = `${pt.icon}${pt.hat || ''} ${pt.name}`;
          pb.onclick = () => { petIdx = idx; previewHat = null; sparkle = 1; AUDIO.playSfx('sfx-select', 0.55); renderModal(); };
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
          card.innerHTML = `<span class="decor-ico">${h.icon}</span><b>${h.name}</b><span class="decor-price">${wearing ? '✅ 正戴着' : owned ? '点击戴上' : money(h.price)}</span>`;
          card.onmouseenter = () => { previewHat = h.icon; };
          card.onmouseleave = () => { previewHat = null; };
          card.onclick = () => {
            if (owned) {
              curPet.hat = wearing ? '' : h.icon;
              sparkle = 1;
              store();
              AUDIO.playSfx('sfx-select', 0.7);
              AUDIO.playVoice('v-hat-buy', { cooldownMs: 3000 });
              renderModal();
              return;
            }
            if (save.cash < h.price) {
              AUDIO.playSfx('sfx-bounce', 0.7);
              AUDIO.playVoice('v-base-need-money', { force: true });
              return;
            }
            stopScene();
            checkout(
              `${curPet.name}的${h.name}`, `<span class="checkout-emoji">${h.icon}</span>`, h.price,
              () => {
                if (!save.ownedHats.includes(h.id)) save.ownedHats.push(h.id);
                if (save.parkAnimals[petIdx]) save.parkAnimals[petIdx].hat = h.icon;
                store();
                AUDIO.playVoice('v-hat-buy', { force: true });
              },
              () => openHatShop(api),
            );
          };
          grid.append(card);
        }
        panel.append(grid);

        startLoop((dt, now) => {
          sparkle = Math.max(0, sparkle - dt * 2.5);
          g.clearRect(0, 0, W, H);
          // 暖粉精品试帽间背景 + 红毯旋转底座
          rRect(g, 0, 0, W, H, 16, '#fdf2f8', '#4f2a10', 3);
          rRect(g, 14, 168, W - 28, 44, 10, '#d97706', '#4f2a10', 2.5);
          // 欧式黄铜大穿衣镜
          g.fillStyle = '#d6a449'; g.strokeStyle = '#4f2a10'; g.lineWidth = 3.5;
          g.beginPath(); g.ellipse(W / 2, 106, 104, 88, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#e0f2fe';
          g.beginPath(); g.ellipse(W / 2, 106, 90, 75, 0, 0, Math.PI * 2); g.fill();
          // 镜面高光
          g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 8;
          g.beginPath(); g.moveTo(W / 2 - 58, 54); g.lineTo(W / 2 - 18, 94); g.stroke();

          // 丝绒旋转试帽台
          g.fillStyle = '#ef4444'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.6;
          g.beginPath(); g.ellipse(W / 2, 174, 72, 16, 0, 0, Math.PI * 2); g.fill(); g.stroke();

          // 镜前小动物 + 实时试戴帽子！
          const bob = Math.sin(now * 4) * 4;
          const shownHat = previewHat || curPet.hat || '';
          txt(g, curPet.icon, W / 2, 128 + bob, 62, '#fff', '');
          if (shownHat) txt(g, shownHat, W / 2, 74 + bob, 36, '#fff', '');
          if (sparkle > 0.05) {
            for (let k = 0; k < 6; k++) {
              const a = now * 3 + k * 1.05;
              txt(g, '✨', W / 2 + Math.cos(a) * 64, 106 + Math.sin(a) * 48, 16, '#fbbf24', '');
            }
          }
          // 两侧帽架装饰
          txt(g, '🎩', 78, 114, 34, '#fff', '');
          txt(g, '👑', W - 78, 114, 34, '#fff', '');
          txt(g, `👜 钱包 ${money(save.cash)}`, 86, 30, 13, '#7c2d12', '');
        });
      }

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); }, true);
      panel.append(actions);
    };
    renderModal();
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 9B. 🛠️ 真·坦克改装车库（3分页：8套喷漆 + 6款战场实体顶饰加成 + 4款履带炮火特效！）
  // ═══════════════════════════════════════════════════════════════════════
  function openSkinModal(api, initialTab = 'paint') {
    api.stopPark();
    stopScene();
    if (!Array.isArray(save.ownedSkins)) save.ownedSkins = [0];
    if (!save.ownedSkins.includes(0)) save.ownedSkins.push(0);
    if (!Array.isArray(save.ownedToppers)) save.ownedToppers = ['none'];
    if (!save.ownedToppers.includes('none')) save.ownedToppers.push('none');
    if (!Array.isArray(save.ownedTrails)) save.ownedTrails = ['none'];
    if (!save.ownedTrails.includes('none')) save.ownedTrails.push('none');
    let tab = initialTab;
    const W = 540, H = 224;
    const mist = [];
    AUDIO.playVoice('v-skin-open', { force: true });

    show(`🛠️ 坦克改装车库 · 👜 钱包 ${money(save.cash)}`, '喷漆、炮塔顶饰（带实战小加成）和酷炫尾焰都会实时带进战场！');
    const { cv, g } = makeStageCanvas(W, H);
    panel.append(cv);

    const tabBar = document.createElement('div');
    tabBar.className = 'sort-dim-bar';
    panel.append(tabBar);

    const bar = document.createElement('div');
    bar.className = 'skin-bar';
    panel.append(bar);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 回乐园', () => { stopScene(); api.backToPark(); }, true);
    panel.append(actions);

    function triggerSpray(col) {
      for (let i = 0; i < 24; i++) {
        mist.push({
          x: 270 + (Math.random() - 0.5) * 124,
          y: 118 + (Math.random() - 0.5) * 56,
          r: 10 + Math.random() * 14,
          col,
          life: 0.72 + Math.random() * 0.24,
        });
      }
      AUDIO.playSpray(true);
      AUDIO.playVoice('v-base-skin', { force: true });
    }

    function refreshTabsAndGrid() {
      tabBar.replaceChildren();
      for (const [k, lbl] of [['paint', '🥫 喷漆涂装'], ['topper', '🎩 战场顶饰'], ['trail', '✨ 履带尾焰']]) {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'sort-dim-pill' + (tab === k ? ' active' : '');
        tb.textContent = lbl;
        tb.onclick = () => { tab = k; AUDIO.playSfx('sfx-select', 0.55); refreshTabsAndGrid(); };
        tabBar.append(tb);
      }

      bar.replaceChildren();
      if (tab === 'paint') {
        for (const sk of TANK_SKINS) {
          const owned = sk.price === 0 || save.ownedSkins.includes(sk.id);
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'skin-btn' + ((save.skin || 0) === sk.id ? ' active' : '');
          sb.style.background = sk.body;
          sb.textContent = owned ? `🥫 ${sk.name}` : `🥫 ${sk.name} · ${money(sk.price)}`;
          sb.onclick = () => {
            if (owned) { save.skin = sk.id; store(); triggerSpray(sk.body); refreshTabsAndGrid(); return; }
            if (save.cash < sk.price) {
              AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
              notify(`💰 买 ${sk.name} 喷漆需要 ${money(sk.price)}！`); return;
            }
            stopScene();
            checkout(`${sk.name}坦克喷漆罐`, '<span class="checkout-emoji">🥫</span>', sk.price, () => {
              if (!save.ownedSkins.includes(sk.id)) save.ownedSkins.push(sk.id);
              save.skin = sk.id; store(); AUDIO.playVoice('v-base-skin', { force: true });
            }, () => openSkinModal(api, 'paint'));
          };
          bar.append(sb);
        }
      } else if (tab === 'topper') {
        for (const tp of TANK_TOPPERS) {
          const owned = tp.price === 0 || save.ownedToppers.includes(tp.id);
          const cur = (save.tankTopper || 'none') === tp.id;
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'skin-btn' + (cur ? ' active' : '');
          sb.style.background = cur ? '#b45309' : '#6b3e1b';
          sb.innerHTML = `${tp.icon} ${tp.name}${owned ? '' : ` · ${money(tp.price)}`}<small style="display:block;font-size:10.5px;opacity:0.92;">${tp.perk}</small>`;
          sb.onclick = () => {
            if (owned) { save.tankTopper = tp.id; store(); triggerSpray('#fde047'); AUDIO.playVoice('v-tank-mod', { cooldownMs: 2500 }); refreshTabsAndGrid(); return; }
            if (save.cash < tp.price) {
              AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
              notify(`💰 买 ${tp.name} 需要 ${money(tp.price)}！`); return;
            }
            stopScene();
            checkout(`坦克顶饰·${tp.name}`, `<span class="checkout-emoji">${tp.icon}</span>`, tp.price, () => {
              if (!save.ownedToppers.includes(tp.id)) save.ownedToppers.push(tp.id);
              save.tankTopper = tp.id; store(); AUDIO.playVoice('v-tank-mod', { force: true });
            }, () => openSkinModal(api, 'topper'));
          };
          bar.append(sb);
        }
      } else {
        for (const tr of TANK_TRAILS) {
          const owned = tr.price === 0 || save.ownedTrails.includes(tr.id);
          const cur = (save.tankTrail || 'none') === tr.id;
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'skin-btn' + (cur ? ' active' : '');
          sb.style.background = cur ? '#0f766e' : '#334155';
          sb.innerHTML = `${tr.icon} ${tr.name}${owned ? '' : ` · ${money(tr.price)}`}<small style="display:block;font-size:10.5px;opacity:0.92;">${tr.perk}</small>`;
          sb.onclick = () => {
            if (owned) { save.tankTrail = tr.id; store(); triggerSpray('#38bdf8'); AUDIO.playVoice('v-tank-mod', { cooldownMs: 2500 }); refreshTabsAndGrid(); return; }
            if (save.cash < tr.price) {
              AUDIO.playSfx('sfx-bounce', 0.7); AUDIO.playVoice('v-base-need-money', { force: true });
              notify(`💰 买 ${tr.name} 需要 ${money(tr.price)}！`); return;
            }
            stopScene();
            checkout(`坦克特效·${tr.name}`, `<span class="checkout-emoji">${tr.icon}</span>`, tr.price, () => {
              if (!save.ownedTrails.includes(tr.id)) save.ownedTrails.push(tr.id);
              save.tankTrail = tr.id; store(); AUDIO.playVoice('v-tank-mod', { force: true });
            }, () => openSkinModal(api, 'trail'));
          };
          bar.append(sb);
        }
      }
    }
    refreshTabsAndGrid();

    startLoop((dt, now) => {
      const sk = TANK_SKINS[save.skin || 0] || TANK_SKINS[0];
      const topId = save.tankTopper || 'none';
      const trailId = save.tankTrail || 'none';
      g.clearRect(0, 0, W, H);
      rRect(g, 0, 0, W, H, 16, '#334155', '#4f2a10', 3);
      g.fillStyle = 'rgba(254, 240, 138, 0.16)';
      g.beginPath(); g.moveTo(W / 2 - 42, 0); g.lineTo(W / 2 + 42, 0); g.lineTo(W / 2 + 150, H); g.lineTo(W / 2 - 150, H); g.closePath(); g.fill();
      rRect(g, 16, 170, W - 32, 40, 8, '#475569', '#1e293b', 2);

      // 旋转钢铁转盘
      g.fillStyle = '#94a3b8'; g.strokeStyle = '#1e293b'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(W / 2, 164, 140, 25, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#cbd5e1';
      g.beginPath(); g.ellipse(W / 2, 158, 120, 19, 0, 0, Math.PI * 2); g.fill();

      // 尾焰/履带特效实时预览！
      if (trailId !== 'none') {
        for (let k = 0; k < 5; k++) {
          const ph = (now * 2.4 + k * 0.2) % 1;
          const tx = W / 2 - 74 - ph * 72;
          const ty = 144 + Math.sin(now * 6 + k) * 6;
          if (trailId === 'rainbow') circ(g, tx, ty, 8 * (1 - ph), `hsl(${(k * 65 + now * 160) % 360},90%,60%)`);
          else if (trailId === 'star') txt(g, '⭐', tx, ty - 16, 16 * (1 - ph * 0.4), '#fde047', '');
          else if (trailId === 'snow') txt(g, '❄️', tx, ty - 10, 15 * (1 - ph * 0.3), '#bae6fd', '');
          else if (trailId === 'fire') circ(g, tx, ty - 4, 11 * (1 - ph), k % 2 ? '#f97316' : '#fde047');
        }
      }

      // 转盘上的实体玩具坦克（实时显示涂装 + 实体顶饰！）
      g.save();
      g.translate(W / 2, 124);
      g.rotate(Math.sin(now * 1.6) * 0.06);
      rRect(g, -66, 14, 132, 24, 10, '#1e293b', '#0f172a', 2.5);
      for (let wx = -48; wx <= 48; wx += 24) circ(g, wx, 26, 7, '#64748b', '#0f172a', 1.6);
      rRect(g, -56, -12, 112, 32, 10, sk.body, '#4f2a10', 3);
      rRect(g, -30, -34, 60, 26, 12, sk.top || sk.body, '#4f2a10', 2.8);
      rRect(g, 24, -27, 54, 11, 5, '#475569', '#0f172a', 2.4);
      circ(g, 0, -21, 7, sk.star || '#fef08a', '#4f2a10', 1.8);

      // 实时渲染当前装备的实体顶饰！
      if (topId === 'crown') txt(g, '👑', 0, -48, 30, '#ffd700', '#4f2a10');
      else if (topId === 'bow') txt(g, '🎀', 0, -46, 28, '#f472b6', '#4f2a10');
      else if (topId === 'propeller') {
        const bw = 28 * Math.abs(Math.cos(now * 12)) + 6;
        g.strokeStyle = '#4f2a10'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -48); g.stroke();
        rRect(g, -bw, -52, bw * 2, 7, 3, '#fde047', '#4f2a10', 2);
        circ(g, 0, -48.5, 4.5, '#ef4444', '#4f2a10', 1.5);
      } else if (topId === 'bumper') {
        rRect(g, 54, -10, 12, 30, 4, '#fbbf24', '#4f2a10', 2.5);
        txt(g, '⭐', 60, 5, 11, '#fffbeb', '');
      } else if (topId === 'flag') {
        const wv = Math.sin(now * 8) * 4;
        g.strokeStyle = '#fef08a'; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(-48, -12); g.lineTo(-48, -56); g.stroke();
        g.fillStyle = '#ef4444'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(-48, -56); g.lineTo(-82, -48 + wv); g.lineTo(-48, -36); g.closePath(); g.fill(); g.stroke();
      } else if (topId === 'unicorn') {
        g.fillStyle = '#f472b6'; g.strokeStyle = '#4f2a10'; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(54, -8); g.lineTo(86, -16); g.lineTo(54, 6); g.closePath(); g.fill(); g.stroke();
        txt(g, '✨', 84, -18, 16, '#fde047', '');
      }
      g.restore();

      for (const m of mist) {
        m.life -= dt * 1.4; m.r += 16 * dt;
        if (m.life > 0) { g.globalAlpha = m.life * 0.65; circ(g, m.x, m.y, m.r, m.col); g.globalAlpha = 1; }
      }
      while (mist.length && mist[0].life <= 0) mist.shift();

      const tpName = (TANK_TOPPERS.find((x) => x.id === topId) || TANK_TOPPERS[0]).name;
      const trName = (TANK_TRAILS.find((x) => x.id === trailId) || TANK_TRAILS[0]).name;
      txt(g, `✨ ${sk.name} · ${tpName} · ${trName}`, W / 2, 24, 13.5, '#fef08a', '#0f172a');
    });
  }

  return {
    stopScene, openGreenhouseModal, openClockGame, openPatternGame, openMusicGame, openHatShop, openSkinModal,
  };
})();
