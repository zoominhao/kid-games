// 可视化小动物乐园基地（放小动物下车安家 + 真实人民币收银台盖 6 座建筑 + 坦克皮肤）

const BASE_PARK = (() => {
  const PW = 900, PH = 520;
  let rafId = 0;
  let parkCanvas = null;
  let pctx = null;
  let backFn = null;
  let sprites = [];     // 乐园草地上自由玩耍的小动物
  let dropAnims = [];   // 正在从坦克跳下车安家的小动物
  let parkFx = [];      // 礼花、爱心、光环
  let lastNow = 0;

  function pickMeadowSpot() {
    // 避开 6 个建筑中心与门口坦克，让小动物在草地小路之间欢快活动
    const zones = [
      [308, 195], [592, 195], [308, 350], [592, 350],
      [450, 200], [260, 265], [640, 265], [345, 405], [555, 405],
    ];
    const [bx, by] = zones[Math.floor(Math.random() * zones.length)];
    return {
      x: clamp(bx + (Math.random() - 0.5) * 95, 95, PW - 95),
      y: clamp(by + (Math.random() - 0.5) * 65, 85, PH - 98),
    };
  }

  function syncSprites() {
    const list = save.parkAnimals || [];
    while (sprites.length < list.length) {
      const a = list[sprites.length];
      const spot = pickMeadowSpot();
      const target = pickMeadowSpot();
      sprites.push({
        icon: a.icon,
        name: a.name,
        x: spot.x,
        y: spot.y,
        tx: target.x,
        ty: target.y,
        wait: Math.random() * 1.6,
        hop: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (sprites.length > list.length) sprites.length = list.length;
  }

  function spawnConfetti(x, y, n = 22) {
    const cols = ['#ff6b6b', '#ffce44', '#60efff', '#7dff8a', '#c56cf0'];
    for (let i = 0; i < n; i++) {
      parkFx.push({
        x, y,
        a: Math.random() * Math.PI * 2,
        v: 40 + Math.random() * 145,
        color: cols[i % cols.length],
        life: 0.5 + Math.random() * 0.45,
      });
    }
  }

  function spawnHeart(x, y, glyph = '❤️') {
    parkFx.push({ x, y: y - 16, glyph, a: -Math.PI / 2, v: 42, life: 0.9 });
  }

  function buildBuildingSvg(b) {
    return `<span class="checkout-emoji">${b.icon}</span>`;
  }

  function rRect(ctx, x, y, w, h, r, fill, stroke = '', lw = 2.5) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function circ(ctx, x, y, r, fill, stroke = '', lw = 2.5) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function txt(ctx, s, x, y, size, fill = '#fffce8', stroke = '#18354b') {
    ctx.font = `900 ${size}px system-ui, 'PingFang SC', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (stroke) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = stroke;
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = fill;
    ctx.fillText(s, x, y);
  }

  function drawBuilding(ctx, b, built, nowSec) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const canAfford = save.cash >= b.price;

    if (!built) {
      // 未建造空地：虚线地基 + 图标 + 标价牌（买得起时金色脉动）
      const pulse = canAfford ? 1 + 0.03 * Math.sin(nowSec * 5) : 1;
      ctx.scale(pulse, pulse);
      ctx.setLineDash([8, 6]);
      rRect(ctx, -64, -44, 128, 86, 18, canAfford ? '#fff8d6cc' : '#ffffff88', canAfford ? '#f59e0b' : '#5b7991', 3);
      ctx.setLineDash([]);
      txt(ctx, b.icon, 0, -14, 30, '#fff', '');
      rRect(ctx, -46, 10, 92, 24, 12, canAfford ? '#ffce44' : '#cbd5e1', '#18354b', 2);
      txt(ctx, `🏗️ ${money(b.price)}`, 0, 23, 13, '#18354b', '');
      ctx.restore();
      return;
    }

    // 已建成建筑的绘本插画！
    circ(ctx, 0, 22, 46, '#244e4728');
    if (b.id === 0) {
      // 坦克车库
      rRect(ctx, -44, -18, 88, 52, 10, '#fff3c4', '#18354b', 3);
      ctx.beginPath();
      ctx.moveTo(-54, -16); ctx.lineTo(0, -52); ctx.lineTo(54, -16); ctx.closePath();
      ctx.fillStyle = '#e76f51'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      rRect(ctx, -22, 2, 44, 32, 8, '#3b78b8', '#18354b', 2.5);
      txt(ctx, '🛡️', 0, -28, 18, '#fff', '');
    } else if (b.id === 1) {
      // 动物游乐场：会旋转的彩虹摩天轮！
      ctx.strokeStyle = '#18354b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-26, 36); ctx.lineTo(0, -10); ctx.lineTo(26, 36); ctx.stroke();
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(nowSec * 0.65);
      circ(ctx, 0, 0, 38, '#0000', '#ffce44', 5);
      circ(ctx, 0, 0, 38, '#0000', '#18354b', 2);
      const cabColors = ['#ff6b6b', '#ff9f43', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const cx = Math.cos(a) * 38, cy = Math.sin(a) * 38;
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx, cy); ctx.stroke();
        circ(ctx, cx, cy, 9, cabColors[i], '#18354b', 2);
      }
      circ(ctx, 0, 0, 8, '#ff6b6b', '#18354b', 2.5);
      ctx.restore();
    } else if (b.id === 2) {
      // 蓝色玩具修理厂
      rRect(ctx, -44, -22, 88, 56, 12, '#38bdf8', '#18354b', 3);
      rRect(ctx, -48, -32, 96, 16, 6, '#0284c7', '#18354b', 2.5);
      rRect(ctx, -18, 4, 36, 30, 8, '#fef3c7', '#18354b', 2.5);
      ctx.save(); ctx.translate(0, -10); ctx.rotate(nowSec * 1.1);
      txt(ctx, '⚙️', 0, 0, 22, '#fff', '');
      ctx.restore();
    } else if (b.id === 3) {
      // 金币银行
      rRect(ctx, -46, -16, 92, 50, 8, '#fde68a', '#18354b', 3);
      ctx.beginPath();
      ctx.moveTo(-54, -14); ctx.lineTo(0, -48); ctx.lineTo(54, -14); ctx.closePath();
      ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      for (const px of [-28, 0, 28]) rRect(ctx, px - 5, -10, 10, 38, 3, '#fffbeb', '#18354b', 2);
      circ(ctx, 0, -28, 12, '#ffce44', '#18354b', 2.5);
      txt(ctx, '¥', 0, -27, 15, '#9a241b', '');
    } else if (b.id === 4) {
      // 冰冻水晶塔
      rRect(ctx, -28, -28, 56, 62, 12, '#bae6fd', '#18354b', 3);
      ctx.beginPath();
      ctx.moveTo(-22, -26); ctx.lineTo(0, -60); ctx.lineTo(22, -26); ctx.closePath();
      ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      const ox = Math.cos(nowSec * 2) * 34, oy = Math.sin(nowSec * 2) * 10 - 28;
      txt(ctx, '❄️', ox, oy, 18, '#fff', '');
    } else if (b.id === 5) {
      // 彩虹涂装工坊
      rRect(ctx, -46, -20, 92, 54, 14, '#fffce8', '#18354b', 3);
      const stripes = ['#ff6b6b', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      stripes.forEach((col, i) => rRect(ctx, -44 + i * 17.5, -34, 18, 18, 5, col, '#18354b', 2));
      txt(ctx, '🎨', 0, 8, 28, '#fff', '');
    }

    rRect(ctx, -44, 34, 88, 21, 10, '#18354be8', '#fffce8', 1.8);
    txt(ctx, b.name, 0, 45, 11.5, '#ffdf49', '');
    ctx.restore();
  }

  function drawParkedTank(ctx, nowSec) {
    const skin = TANK_SKINS[save.skin || 0] || TANK_SKINS[0];
    const tx = 450, ty = 446;
    const onboard = save.rescued || [];

    // 停在大门口的坦克（朝上面向乐园大门）
    ctx.save();
    ctx.translate(tx, ty);
    if (onboard.length > 0) {
      const pulse = 36 + 5 * Math.sin(nowSec * 6);
      circ(ctx, 0, 0, pulse, '#ffdf4930', '#ffce44', 3);
    }
    rRect(ctx, -26, -22, 52, 44, 10, '#223440', '#18354b', 3);
    rRect(ctx, -20, -18, 40, 36, 8, skin.body, '#18354b', 2.5);
    rRect(ctx, -15, -14, 30, 28, 6, skin.top);
    rRect(ctx, -5, -36, 10, 24, 3, '#b4cbd6', '#18354b', 2);
    circ(ctx, 0, 0, 13, skin.body, '#18354b', 2.5);
    txt(ctx, '★', 0, 0, 15, skin.star, '#18354b');
    ctx.restore();

    // 车上待下车的小动物围在坦克边探头
    onboard.slice(0, 6).forEach((a, i) => {
      const ox = tx - 46 + (i % 3) * 46;
      const oy = ty + (i < 3 ? 26 : 44) - Math.abs(Math.sin(nowSec * 6 + i)) * 5;
      circ(ctx, ox, oy, 13, '#fff3c4', '#18354b', 2);
      txt(ctx, a.icon, ox, oy, 19, '#fff', '');
    });
    if (onboard.length > 0) {
      rRect(ctx, tx - 68, ty - 66, 136, 26, 13, '#ffce44', '#18354b', 2.5);
      txt(ctx, `👇 放 ${onboard.length} 只下车`, tx, ty - 52, 13, '#18354b', '');
    }
  }

  function renderPark(now) {
    if (!panel.open || !parkCanvas || !pctx) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
    lastNow = now;
    const nowSec = now / 1000;
    const ctx = pctx;

    // 1. 海洋与乐园小岛草坪
    ctx.fillStyle = '#39aecb';
    ctx.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 28; i++) {
      rRect(ctx, ((i * 193) % (PW - 40)) + Math.sin(nowSec + i) * 7, (i * 89) % (PH - 20), 28, 4, 2, '#ffffff44');
    }
    rRect(ctx, 26, 26, PW - 52, PH - 46, 54, '#c49052', '#a3eddf', 8);
    rRect(ctx, 26, 18, PW - 52, PH - 46, 54, '#88d26c', '#ffe4a5', 8);

    // 木板小路连接 6 块空地与底部入口
    ctx.strokeStyle = '#f3d28e';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(450, 445); ctx.lineTo(450, 118);
    ctx.moveTo(165, 135); ctx.lineTo(735, 135);
    ctx.moveTo(165, 315); ctx.lineTo(735, 315);
    ctx.stroke();

    // 小树与装饰花朵
    for (const [tx, ty] of [[68, 70], [832, 70], [68, 420], [832, 420], [310, 56], [590, 56]]) {
      circ(ctx, tx, ty + 6, 16, '#22453730');
      rRect(ctx, tx - 4, ty - 6, 8, 18, 3, '#945333');
      circ(ctx, tx, ty - 10, 18, '#328b55');
      circ(ctx, tx - 3, ty - 14, 13, '#57af55');
    }

    // 2. 6 块建筑地基 / 已建成建筑
    for (const b of BASE_BUILDINGS) {
      drawBuilding(ctx, b, save.homes.includes(b.id), nowSec);
    }

    // 3. 更新并绘制乐园草地上自由散步玩耍的小动物
    for (const s of sprites) {
      s.hop = Math.max(0, s.hop - dt);
      if (s.wait > 0) {
        s.wait -= dt;
      } else {
        const dx = s.tx - s.x, dy = s.ty - s.y;
        const d = Math.hypot(dx, dy);
        if (d < 8) {
          s.wait = 1.1 + Math.random() * 2.2;
          // 建成游乐场后，小动物更爱往摩天轮附近凑热闹！
          if (save.homes.includes(1) && Math.random() < 0.45) {
            s.tx = 450 + (Math.random() - 0.5) * 190;
            s.ty = 175 + (Math.random() - 0.5) * 80;
          } else {
            const nxt = pickMeadowSpot();
            s.tx = nxt.x; s.ty = nxt.y;
          }
        } else {
          s.x += (dx / d) * 44 * dt;
          s.y += (dy / d) * 44 * dt;
        }
      }
      const walkBob = s.wait > 0 ? Math.sin(nowSec * 3 + s.phase) * 1.5 : Math.abs(Math.sin(nowSec * 9 + s.phase)) * 5;
      const joyHop = s.hop > 0 ? Math.sin((s.hop / 0.65) * Math.PI) * 24 : 0;
      circ(ctx, s.x, s.y + 12, 11, '#244e472c');
      txt(ctx, s.icon, s.x, s.y - walkBob - joyHop, s.hop > 0 ? 31 : 25, '#fff', '');
    }

    // 4. 正在从坦克跳进乐园草地的下车动画
    for (const a of dropAnims) {
      a.age += dt;
      if (a.age < 0) continue;
      const k = clamp(a.age / a.dur, 0, 1);
      const ease = 1 - Math.pow(1 - k, 2);
      const x = a.sx + (a.tx - a.sx) * ease;
      const y = a.sy + (a.ty - a.sy) * ease - Math.sin(k * Math.PI) * 95;
      circ(ctx, x, y, 18, '#ffdf4944', '#ffce44', 2.5);
      txt(ctx, a.animal.icon, x, y, 28, '#fff', '');
      if (k >= 1 && !a.done) {
        a.done = true;
        save.parkAnimals.push({ icon: a.animal.icon, name: a.animal.name });
        store();
        const nxt = pickMeadowSpot();
        sprites.push({
          icon: a.animal.icon,
          name: a.animal.name,
          x: a.tx,
          y: a.ty,
          tx: nxt.x,
          ty: nxt.y,
          wait: 0.6,
          hop: 0.6,
          phase: Math.random() * 6,
        });
        spawnConfetti(a.tx, a.ty, 10);
        spawnHeart(a.tx, a.ty, '❤️');
        updateBaseHeader();
      }
    }
    dropAnims = dropAnims.filter((a) => !a.done);

    // 5. 大门口停着的坦克
    drawParkedTank(ctx, nowSec);

    // 6. 礼花 & 爱心粒子
    for (const f of parkFx) {
      f.x += Math.cos(f.a) * f.v * dt;
      f.y += Math.sin(f.a) * f.v * dt;
      f.life -= dt;
      if (f.life <= 0) continue;
      ctx.globalAlpha = clamp(f.life * 2.5, 0, 1);
      if (f.glyph) txt(ctx, f.glyph, f.x, f.y, 18, '#fff', '');
      else circ(ctx, f.x, f.y, Math.max(0.5, 6 * f.life), f.color);
    }
    ctx.globalAlpha = 1;
    parkFx = parkFx.filter((f) => f.life > 0);

    rafId = requestAnimationFrame(renderPark);
  }

  function dropOffAnimals() {
    const onboard = save.rescued || [];
    if (!onboard.length) return;
    const batch = onboard.splice(0, onboard.length);
    store();
    batch.forEach((animal, idx) => {
      const dest = pickMeadowSpot();
      dropAnims.push({
        animal,
        sx: 450,
        sy: 446,
        tx: dest.x,
        ty: dest.y,
        age: -idx * 0.14,
        dur: 0.72,
        done: false,
      });
    });
    spawnConfetti(450, 430, 26);
    AUDIO.playSfx('sfx-coin', 0.85);
    AUDIO.playVoice(rand(['v-rescue-1', 'v-rescue-2']), { force: true });
    updateBaseHeader();
    hud();
  }

  function updateBaseHeader() {
    const dropBtn = $('base-drop-btn');
    if (dropBtn) {
      const n = (save.rescued || []).length;
      dropBtn.textContent = n > 0 ? `🎉 放 ${n} 只小动物下车` : '✅ 已全部安家';
      dropBtn.disabled = n === 0;
    }
    const stat = $('base-stat');
    if (stat) {
      stat.textContent = `🐾 乐园 ${save.parkAnimals.length}只 · 🚌 车上 ${save.rescued.length}只 · 💰 ${money(save.cash)}`;
    }
  }

  function handleParkClick(e) {
    if (!parkCanvas) return;
    const rect = parkCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * PW;
    const y = ((e.clientY - rect.top) / rect.height) * PH;

    // 1. 点门口坦克 -> 放小动物下车！
    if (Math.hypot(x - 450, y - 446) < 76 && (save.rescued || []).length > 0) {
      dropOffAnimals();
      return;
    }

    // 2. 点 6 块建筑地基 -> 未建则进真实人民币收银台盖楼！
    for (const b of BASE_BUILDINGS) {
      if (Math.abs(x - b.x) < 66 && Math.abs(y - b.y) < 52) {
        if (!save.homes.includes(b.id)) {
          if (save.cash < b.price) {
            AUDIO.playSfx('sfx-bounce', 0.55);
            spawnHeart(b.x, b.y, `需${money(b.price)}`);
            return;
          }
          stopLoop();
          checkout(
            b.name,
            buildBuildingSvg(b),
            b.price,
            () => {
              if (!save.homes.includes(b.id)) save.homes.push(b.id);
              store();
            },
            () => open(backFn, b.id),
          );
          return;
        }
        // 已建成的建筑点一下放礼花互动
        AUDIO.playSfx('sfx-select', 0.65);
        spawnConfetti(b.x, b.y - 10, 14);
        spawnHeart(b.x, b.y - 20, b.perk);
        return;
      }
    }

    // 3. 点草地上的小动物 -> 跳起来冒爱心！
    const hitAnimal = sprites.find((s) => Math.hypot(x - s.x, y - s.y) < 32);
    if (hitAnimal) {
      hitAnimal.hop = 0.65;
      AUDIO.playSfx('sfx-select', 0.6);
      spawnHeart(hitAnimal.x, hitAnimal.y - 10, '❤️');
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    // 防止中途关窗导致正在跳下车的小动物丢失
    if (dropAnims.length) {
      for (const a of dropAnims) {
        if (!a.done) {
          a.done = true;
          save.parkAnimals.push({ icon: a.animal.icon, name: a.animal.name });
        }
      }
      dropAnims = [];
      store();
    }
  }

  function open(back, justBuiltId = null) {
    unlock();
    stopLoop();
    backFn = back || resume;
    syncSprites();

    show('🏠 小动物乐园');

    const stat = document.createElement('div');
    stat.id = 'base-stat';
    stat.className = 'base-stat';
    panel.append(stat);

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'park-wrap';
    parkCanvas = document.createElement('canvas');
    parkCanvas.width = PW * 2;
    parkCanvas.height = PH * 2;
    parkCanvas.className = 'park-canvas';
    pctx = parkCanvas.getContext('2d');
    pctx.setTransform(2, 0, 0, 2, 0, 0);
    parkCanvas.onclick = handleParkClick;
    canvasWrap.append(parkCanvas);
    panel.append(canvasWrap);

    // 建成「🎨 涂装工坊」后显示 4 套炫酷坦克皮肤一键切换条
    if (save.homes.includes(5)) {
      const skinBar = document.createElement('div');
      skinBar.className = 'skin-bar';
      for (const sk of TANK_SKINS) {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'skin-btn' + ((save.skin || 0) === sk.id ? ' active' : '');
        sb.style.background = sk.body;
        sb.textContent = `🎨 ${sk.name}`;
        sb.onclick = () => {
          save.skin = sk.id;
          store();
          AUDIO.playSfx('sfx-select', 0.7);
          spawnConfetti(450, 446, 16);
          open(backFn);
        };
        skinBar.append(sb);
      }
      panel.append(skinBar);
    }

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const dropBtn = btn(actions, '', dropOffAnimals, true);
    dropBtn.id = 'base-drop-btn';
    btn(actions, '🛒 炮弹仓库', () => { stopLoop(); shop(); });
    btn(actions, '⬅️ 返回', () => { stopLoop(); backFn(); });
    panel.append(actions);

    updateBaseHeader();

    if (justBuiltId !== null) {
      const built = BASE_BUILDINGS.find((x) => x.id === justBuiltId);
      if (built) {
        spawnConfetti(built.x, built.y, 34);
        spawnHeart(built.x, built.y - 24, '🎉');
      }
    }

    lastNow = 0;
    rafId = requestAnimationFrame(renderPark);
  }

  return { open, stopLoop, dropOffAnimals };
})();
