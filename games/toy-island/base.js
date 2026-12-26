// 活态动态「小动物乐园基地」
// - 飘浮白云与云影、游动小帆船与飞翔海鸥、摇曳树冠与蝴蝶
// - 6 座全动态建筑（走真实人民币收银台盖楼）+ 4 套坦克皮肤
// - 放小动物下车安家动画 + 点草地呼唤小动物跑来互动 + 全程真人语音引导

const BASE_PARK = (() => {
  const PW = 900, PH = 520;
  let rafId = 0;
  let parkCanvas = null;
  let pctx = null;
  let backFn = null;
  let sprites = [];
  let dropAnims = [];
  let parkFx = [];
  let lastNow = 0;

  // 环境动态元素（白云、蝴蝶、海鸥、小帆船）
  const clouds = [
    { x: 140, y: 62, s: 1.0, spd: 14 },
    { x: 520, y: 118, s: 0.85, spd: 10 },
    { x: 780, y: 210, s: 0.9, spd: 12 },
  ];
  const butterflies = [
    { x: 310, y: 210, col: '#ffce44', ph: 0 },
    { x: 590, y: 230, col: '#ff85c0', ph: 2.1 },
    { x: 330, y: 370, col: '#60efff', ph: 4.3 },
  ];
  const moodGlyphs = ['🎵', '❤️', '⭐', '🍦', '✨'];

  function pickMeadowSpot() {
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
        wait: Math.random() * 1.4,
        hop: 0,
        moodCd: 2 + Math.random() * 4,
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

  function spawnGlyph(x, y, glyph = '❤️') {
    parkFx.push({ x, y: y - 16, glyph, a: -Math.PI / 2, v: 36, life: 0.95 });
  }

  function spawnRing(x, y, color = '#ffdf49') {
    parkFx.push({ x, y, ring: true, color, life: 0.55, maxLife: 0.55, a: 0, v: 0 });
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
    if (r <= 0) return;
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
      const pulse = canAfford ? 1 + 0.035 * Math.sin(nowSec * 5.2) : 1;
      ctx.scale(pulse, pulse);
      ctx.setLineDash([8, 6]);
      rRect(ctx, -64, -44, 128, 86, 18, canAfford ? '#fff8d6d8' : '#ffffff88', canAfford ? '#f59e0b' : '#5b7991', 3);
      ctx.setLineDash([]);
      const bob = canAfford ? Math.sin(nowSec * 4) * 3 : 0;
      txt(ctx, b.icon, 0, -14 + bob, 30, '#fff', '');
      rRect(ctx, -46, 10, 92, 24, 12, canAfford ? '#ffce44' : '#cbd5e1', '#18354b', 2);
      txt(ctx, `🏗️ ${money(b.price)}`, 0, 23, 13, '#18354b', '');
      ctx.restore();
      return;
    }

    circ(ctx, 0, 22, 46, '#244e4728');
    if (b.id === 0) {
      // 坦克车库：烟囱突突冒白烟 + 脉动护盾徽章
      rRect(ctx, 22, -48, 12, 22, 3, '#945333', '#18354b', 2);
      for (let i = 0; i < 3; i++) {
        const p = (nowSec * 0.65 + i * 0.33) % 1;
        circ(ctx, 28 + Math.sin(p * 5) * 6, -52 - p * 26, 4 + p * 6, `rgba(255,255,255,${(1 - p) * 0.7})`);
      }
      rRect(ctx, -44, -18, 88, 52, 10, '#fff3c4', '#18354b', 3);
      ctx.beginPath();
      ctx.moveTo(-54, -16); ctx.lineTo(0, -52); ctx.lineTo(54, -16); ctx.closePath();
      ctx.fillStyle = '#e76f51'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      rRect(ctx, -22, 2, 44, 32, 8, '#3b78b8', '#18354b', 2.5);
      const sc = 1 + 0.08 * Math.sin(nowSec * 4);
      ctx.save(); ctx.translate(0, -28); ctx.scale(sc, sc); txt(ctx, '🛡️', 0, 0, 18, '#fff', ''); ctx.restore();
    } else if (b.id === 1) {
      // 动物游乐场：旋转彩虹摩天轮 + 飘动彩色气球！
      const balY = -28 + Math.sin(nowSec * 3.2) * 5;
      ctx.strokeStyle = '#18354b88'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-48, 16); ctx.lineTo(-50, balY + 8); ctx.moveTo(48, 16); ctx.lineTo(52, balY + 12); ctx.stroke();
      circ(ctx, -50, balY, 9, '#ff6b6b', '#18354b', 2);
      circ(ctx, 52, balY + 4, 9, '#60efff', '#18354b', 2);

      ctx.strokeStyle = '#18354b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-26, 36); ctx.lineTo(0, -10); ctx.lineTo(26, 36); ctx.stroke();
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(nowSec * 0.72);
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
      // 蓝色修理厂：双齿轮反向咬合旋转 + 玩具火花！
      rRect(ctx, -44, -22, 88, 56, 12, '#38bdf8', '#18354b', 3);
      rRect(ctx, -48, -32, 96, 16, 6, '#0284c7', '#18354b', 2.5);
      rRect(ctx, -18, 6, 36, 28, 8, '#fef3c7', '#18354b', 2.5);
      ctx.save(); ctx.translate(-12, -9); ctx.rotate(nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 21, '#fff', ''); ctx.restore();
      ctx.save(); ctx.translate(14, -12); ctx.rotate(-nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 17, '#fff', ''); ctx.restore();
      if (Math.sin(nowSec * 7) > 0.72) txt(ctx, '✨', 2, -28, 15, '#ffdf49', '');
    } else if (b.id === 3) {
      // 金币银行：自转大金币 + 闪耀星芒
      rRect(ctx, -46, -16, 92, 50, 8, '#fde68a', '#18354b', 3);
      ctx.beginPath();
      ctx.moveTo(-54, -14); ctx.lineTo(0, -48); ctx.lineTo(54, -14); ctx.closePath();
      ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      for (const px of [-28, 0, 28]) rRect(ctx, px - 5, -10, 10, 38, 3, '#fffbeb', '#18354b', 2);
      const coinScaleX = Math.max(0.25, Math.abs(Math.cos(nowSec * 2.2)));
      ctx.save(); ctx.translate(0, -28); ctx.scale(coinScaleX, 1);
      circ(ctx, 0, 0, 13, '#ffce44', '#18354b', 2.5);
      txt(ctx, '¥', 0, 1, 15, '#9a241b', '');
      ctx.restore();
      if (Math.sin(nowSec * 5) > 0.4) txt(ctx, '✦', -38, -32, 13, '#fffbeb', '');
      if (Math.cos(nowSec * 5) > 0.4) txt(ctx, '✦', 38, -26, 13, '#fffbeb', '');
    } else if (b.id === 4) {
      // 冰冻水晶塔：上下悬浮水晶尖顶 + 旋转雪花 + 飘雪
      rRect(ctx, -28, -22, 56, 56, 12, '#bae6fd', '#18354b', 3);
      const lev = Math.sin(nowSec * 3.4) * 5;
      ctx.beginPath();
      ctx.moveTo(-22, -24 + lev); ctx.lineTo(0, -60 + lev); ctx.lineTo(22, -24 + lev); ctx.closePath();
      ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const a = nowSec * 2.1 + i * Math.PI;
        txt(ctx, '❄️', Math.cos(a) * 34, Math.sin(a) * 11 - 28, 17, '#fff', '');
      }
      for (let i = 0; i < 3; i++) {
        const sp = (nowSec * 0.55 + i * 0.33) % 1;
        circ(ctx, -24 + i * 24 + Math.sin(sp * 6) * 5, -44 + sp * 74, 2.5, `rgba(255,255,255,${1 - sp})`);
      }
    } else if (b.id === 5) {
      // 涂装工坊：彩虹跑马灯 + 上升彩色油漆泡泡
      rRect(ctx, -46, -20, 92, 54, 14, '#fffce8', '#18354b', 3);
      const stripes = ['#ff6b6b', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      const shiftIdx = Math.floor(nowSec * 3.5);
      stripes.forEach((_, i) => {
        const col = stripes[(i + shiftIdx) % stripes.length];
        rRect(ctx, -44 + i * 17.5, -34, 18, 18, 5, col, '#18354b', 2);
      });
      const bp = (nowSec * 0.8) % 1;
      circ(ctx, -24 + Math.sin(bp * 6) * 6, -36 - bp * 20, 5, stripes[shiftIdx % 5] + 'aa');
      circ(ctx, 24 - Math.sin(bp * 6) * 6, -34 - ((bp + 0.5) % 1) * 20, 4, stripes[(shiftIdx + 2) % 5] + 'aa');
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
    const chug = Math.sin(nowSec * 14) * 1.1;

    ctx.save();
    ctx.translate(tx, ty + chug);
    if (onboard.length > 0) {
      const pulse = 36 + 5 * Math.sin(nowSec * 6);
      circ(ctx, 0, 0, pulse, '#ffdf4930', '#ffce44', 3);
    }
    // 尾气可爱小泡泡
    const ep = (nowSec * 1.4) % 1;
    circ(ctx, -12, 26 + ep * 16, 3 + ep * 4, `rgba(255,255,255,${(1 - ep) * 0.65})`);
    rRect(ctx, -26, -22, 52, 44, 10, '#223440', '#18354b', 3);
    rRect(ctx, -20, -18, 40, 36, 8, skin.body, '#18354b', 2.5);
    rRect(ctx, -15, -14, 30, 28, 6, skin.top);
    rRect(ctx, -5, -36, 10, 24, 3, '#b4cbd6', '#18354b', 2);
    circ(ctx, 0, 0, 13, skin.body, '#18354b', 2.5);
    txt(ctx, '★', 0, 0, 15, skin.star, '#18354b');
    ctx.restore();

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
    rafId = requestAnimationFrame(renderPark);
    const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
    lastNow = now;
    const nowSec = now / 1000;
    const ctx = pctx;

    // 1. 动态大海波纹 + 游动小帆船
    ctx.fillStyle = '#39aecb';
    ctx.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 30; i++) {
      rRect(ctx, ((i * 193) % (PW - 40)) + Math.sin(nowSec * 1.5 + i) * 9, (i * 89) % (PH - 20), 28, 4, 2, '#ffffff48');
    }
    // 海边小帆船绕上岸游动
    const boatX = ((nowSec * 36) % (PW + 80)) - 40;
    const boatY = 12 + Math.sin(nowSec * 3) * 2;
    txt(ctx, '⛵', boatX, boatY, 18, '#fff', '');

    // 2. 阳光绿岛 + 木板小路 + 装饰野花
    rRect(ctx, 26, 28, PW - 52, PH - 48, 54, '#c49052', '#a3eddf', 8);
    rRect(ctx, 26, 20, PW - 52, PH - 48, 54, '#88d26c', '#ffe4a5', 8);

    ctx.strokeStyle = '#f3d28e';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(450, 445); ctx.lineTo(450, 118);
    ctx.moveTo(165, 135); ctx.lineTo(735, 135);
    ctx.moveTo(165, 315); ctx.lineTo(735, 315);
    ctx.stroke();

    for (const [fx, fy, col] of [[250, 195, '#ff85c0'], [650, 195, '#ffce44'], [255, 390, '#fffce8'], [645, 390, '#a78bfa'], [360, 260, '#ffce44'], [540, 260, '#ff85c0']]) {
      circ(ctx, fx, fy, 4.5, col);
      circ(ctx, fx, fy, 2, '#f59e0b');
    }

    // 微风轻摆的树冠
    for (const [tx, ty] of [[68, 74], [832, 74], [68, 420], [832, 420], [310, 58], [590, 58]]) {
      const sway = Math.sin(nowSec * 2.2 + tx * 0.03) * 3;
      circ(ctx, tx, ty + 6, 16, '#22453730');
      rRect(ctx, tx - 4, ty - 6, 8, 18, 3, '#945333');
      circ(ctx, tx + sway, ty - 10, 18, '#328b55');
      circ(ctx, tx - 3 + sway * 1.2, ty - 14, 13, '#57af55');
    }

    // 3. 6 座动态建筑
    for (const b of BASE_BUILDINGS) {
      drawBuilding(ctx, b, save.homes.includes(b.id), nowSec);
    }

    // 4. 草地上的小动物（追逐蹦跳 + 随机冒音乐/爱心气泡）
    for (const s of sprites) {
      s.hop = Math.max(0, s.hop - dt);
      s.moodCd -= dt;
      if (s.moodCd <= 0) {
        s.moodCd = 3.5 + Math.random() * 5;
        spawnGlyph(s.x, s.y - 8, moodGlyphs[Math.floor(Math.random() * moodGlyphs.length)]);
      }
      if (s.wait > 0) {
        s.wait -= dt;
      } else {
        const dx = s.tx - s.x, dy = s.ty - s.y;
        const d = Math.hypot(dx, dy);
        if (d < 8) {
          s.wait = 0.8 + Math.random() * 1.9;
          if (save.homes.includes(1) && Math.random() < 0.45) {
            s.tx = 450 + (Math.random() - 0.5) * 190;
            s.ty = 175 + (Math.random() - 0.5) * 80;
          } else {
            const nxt = pickMeadowSpot();
            s.tx = nxt.x; s.ty = nxt.y;
          }
        } else {
          const speed = s.hop > 0 ? 86 : 52;
          s.x += (dx / d) * speed * dt;
          s.y += (dy / d) * speed * dt;
        }
      }
      const walkBob = s.wait > 0 ? Math.sin(nowSec * 3.5 + s.phase) * 2 : Math.abs(Math.sin(nowSec * 10 + s.phase)) * 6;
      const joyHop = s.hop > 0 ? Math.sin((s.hop / 0.65) * Math.PI) * 24 : 0;
      circ(ctx, s.x, s.y + 12, 11, '#244e472c');
      txt(ctx, s.icon, s.x, s.y - walkBob - joyHop, s.hop > 0 ? 31 : 25, '#fff', '');
    }

    // 5. 飞舞的蝴蝶
    for (const bf of butterflies) {
      const bx = bf.x + Math.cos(nowSec * 1.3 + bf.ph) * 58;
      const by = bf.y + Math.sin(nowSec * 2.4 + bf.ph) * 26;
      const wing = 3 + Math.abs(Math.sin(nowSec * 14 + bf.ph)) * 4;
      circ(ctx, bx - wing * 0.6, by, wing * 0.6, bf.col);
      circ(ctx, bx + wing * 0.6, by, wing * 0.6, bf.col);
    }

    // 6. 下车跳跃动画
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
          moodCd: 2 + Math.random() * 3,
          phase: Math.random() * 6,
        });
        spawnConfetti(a.tx, a.ty, 10);
        spawnGlyph(a.tx, a.ty, '❤️');
        updateBaseHeader();
      }
    }
    dropAnims = dropAnims.filter((a) => !a.done);

    // 7. 门口停着的坦克
    drawParkedTank(ctx, nowSec);

    // 8. 飘浮白云（带柔和地面投影）+ 飞翔海鸥
    for (const cl of clouds) {
      const cx = ((cl.x + nowSec * cl.spd) % (PW + 180)) - 90;
      circ(ctx, cx + 10, cl.y + 38, 22 * cl.s, '#15304a10');
      circ(ctx, cx - 14 * cl.s, cl.y, 16 * cl.s, '#ffffffbb');
      circ(ctx, cx + 2 * cl.s, cl.y - 6 * cl.s, 20 * cl.s, '#ffffffcc');
      circ(ctx, cx + 20 * cl.s, cl.y + 1 * cl.s, 15 * cl.s, '#ffffffbb');
    }
    const gullX = PW - (((nowSec * 52) % (PW + 120)) - 60);
    const gullY = 44 + Math.sin(nowSec * 4) * 6;
    ctx.strokeStyle = '#ffffffdd'; ctx.lineWidth = 2.5;
    const flap = Math.sin(nowSec * 12) * 5;
    ctx.beginPath();
    ctx.moveTo(gullX - 10, gullY + flap); ctx.quadraticCurveTo(gullX - 4, gullY - 5, gullX, gullY);
    ctx.quadraticCurveTo(gullX + 4, gullY - 5, gullX + 10, gullY + flap);
    ctx.stroke();

    // 9. 礼花 & 光环 & 气泡粒子
    for (const f of parkFx) {
      f.x += Math.cos(f.a) * f.v * dt;
      f.y += Math.sin(f.a) * f.v * dt;
      f.life -= dt;
      if (f.life <= 0) continue;
      ctx.globalAlpha = clamp(f.life * 2.5, 0, 1);
      if (f.ring) {
        const pr = 1 - f.life / f.maxLife;
        circ(ctx, f.x, f.y, 10 + pr * 44, '#0000', f.color, 3 * (1 - pr));
      } else if (f.glyph) {
        txt(ctx, f.glyph, f.x, f.y, 18, '#fff', '');
      } else {
        circ(ctx, f.x, f.y, Math.max(0.5, 6 * f.life), f.color);
      }
    }
    ctx.globalAlpha = 1;
    parkFx = parkFx.filter((f) => f.life > 0);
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
    AUDIO.playVoice('v-base-dropoff', { force: true });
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

    // 2. 点 6 块建筑地基 -> 未建进真钱收银台，钱不够真人提醒！
    for (const b of BASE_BUILDINGS) {
      if (Math.abs(x - b.x) < 66 && Math.abs(y - b.y) < 52) {
        if (!save.homes.includes(b.id)) {
          if (save.cash < b.price) {
            AUDIO.playSfx('sfx-bounce', 0.65);
            AUDIO.playVoice('v-base-need-money', { force: true });
            spawnGlyph(b.x, b.y, `需${money(b.price)}`);
            return;
          }
          stopLoop();
          checkout(
            b.name,
            `<span class="checkout-emoji">${b.icon}</span>`,
            b.price,
            () => {
              if (!save.homes.includes(b.id)) save.homes.push(b.id);
              store();
            },
            () => open(backFn, b.id),
          );
          return;
        }
        AUDIO.playSfx('sfx-select', 0.7);
        spawnConfetti(b.x, b.y - 10, 14);
        spawnGlyph(b.x, b.y - 20, b.perk);
        return;
      }
    }

    // 3. 点到小动物 -> 跳起来冒爱心！
    const hitAnimal = sprites.find((s) => Math.hypot(x - s.x, y - s.y) < 34);
    if (hitAnimal) {
      hitAnimal.hop = 0.65;
      AUDIO.playSfx('sfx-select', 0.65);
      spawnGlyph(hitAnimal.x, hitAnimal.y - 10, '❤️');
      return;
    }

    // 4. 点空白草地 -> 亮起波纹并呼唤附近小动物欢快跑过来玩！
    if (x > 60 && x < PW - 60 && y > 60 && y < PH - 75) {
      spawnRing(x, y, '#ffdf49');
      AUDIO.playSfx('sfx-select', 0.45);
      sprites.forEach((s, idx) => {
        if (idx < 5 || Math.hypot(s.x - x, s.y - y) < 260) {
          s.tx = clamp(x + (Math.random() - 0.5) * 60, 90, PW - 90);
          s.ty = clamp(y + (Math.random() - 0.5) * 45, 85, PH - 95);
          s.wait = 0;
          s.hop = 0.45;
        }
      });
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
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
          AUDIO.playSfx('sfx-select', 0.75);
          AUDIO.playVoice('v-base-skin', { force: true });
          spawnConfetti(450, 446, 18);
          open(backFn, -1); // -1 表示刚换皮肤，不重复播入园欢迎语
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

    if (justBuiltId !== null && justBuiltId >= 0) {
      const built = BASE_BUILDINGS.find((x) => x.id === justBuiltId);
      if (built) {
        spawnConfetti(built.x, built.y, 34);
        spawnGlyph(built.x, built.y - 24, '🎉');
      }
      AUDIO.playVoice('v-base-built', { force: true });
    } else if (justBuiltId === null) {
      AUDIO.playVoice((save.rescued || []).length > 0 ? 'v-base-open-drop' : 'v-base-open', { force: true });
    }

    lastNow = 0;
    rafId = requestAnimationFrame(renderPark);
  }

  return { open, stopLoop, dropOffAnimals };
})();
