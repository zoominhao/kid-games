// 算术坦克大战 · 60fps 桌面沙盘 Canvas 引擎

const W = 800;
const H = 500;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createTankEngine(canvas, callbacks) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  const keys = { up: false, down: false, left: false, right: false };
  let upgrades = new Set();
  let wave = null;
  let selectedShape = 'circle';
  let loadedAmmo = null; // 凑十模式当前拾取的炮弹数字
  let fireCooldown = 0;
  let rafId = null;
  let lastTime = 0;
  let waveLocked = false;

  const player = { x: W / 2, y: H - 72, angle: -Math.PI / 2, r: 22, speed: 215 };
  let enemies = [];
  let bullets = [];
  let crates = [];
  let dropTarget = null;
  let decoys = [];
  let particles = [];
  let blocks = [];

  function setUpgrades(list) {
    upgrades = new Set(list || []);
    player.speed = upgrades.has('turbo') ? 285 : 215;
  }

  function setSelectedShape(shapeId) {
    selectedShape = shapeId;
  }

  function spawnParticles(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const sp = 60 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 5 + Math.random() * 6,
        color,
      });
    }
  }

  function loadWave(nextWave) {
    wave = nextWave;
    waveLocked = false;
    bullets = [];
    particles = [];
    enemies = [];
    crates = [];
    dropTarget = null;
    decoys = [];
    loadedAmmo = null;

    // 放 2 块对称趣味木砖作为掩体（留出宽敞通道）
    blocks =
      wave.modeId === 'direction'
        ? []
        : [
            { x: 220, y: 270, w: 68, h: 30 },
            { x: 512, y: 270, w: 68, h: 30 },
          ];

    player.x = W / 2;
    player.y = wave.modeId === 'direction' ? H / 2 : H - 72;
    player.angle = -Math.PI / 2;

    if (wave.modeId === 'make10') {
      enemies.push({
        x: W / 2,
        y: 112,
        vx: 72,
        vy: 0,
        r: 36,
        isBoss: true,
        label: String(wave.bossNum),
        color: '#DC2626',
        isCorrect: true,
        alive: true,
      });
      const xs = [180, 400, 620];
      wave.crates.forEach((c, i) => {
        crates.push({
          x: xs[i % xs.length],
          y: 355,
          r: 26,
          value: c.value,
          isCorrect: c.isCorrect,
        });
      });
    } else if (wave.modeId === 'direction') {
      dropTarget = {
        x: wave.drop.x * W,
        y: wave.drop.y * H,
        r: 32,
        label: wave.drop.coinLabel,
        zoneName: wave.drop.name,
      };
      decoys = (wave.decoys || []).map((d) => ({
        x: d.x * W,
        y: d.y * H,
        r: 24,
        zoneName: d.name,
      }));
    } else {
      const count = wave.targets.length;
      const margin = 120;
      const span = W - margin * 2;
      wave.targets.forEach((t, i) => {
        const cx = count === 1 ? W / 2 : margin + (span * i) / (count - 1);
        const dir = i % 2 === 0 ? 1 : -1;
        enemies.push({
          x: cx,
          y: 96 + (i % 2) * 58,
          vx: dir * (44 + (i % 3) * 10),
          vy: 0,
          r: 30,
          label: t.label,
          shapeId: t.shapeId || null,
          shapeIcon: t.shapeIcon || null,
          color: t.color || '#3B82F6',
          isCorrect: t.isCorrect,
          alive: true,
          wobble: 0,
        });
      });
    }

    callbacks.onAmmoState?.(loadedAmmo);
  }

  function fire() {
    if (!wave || waveLocked || fireCooldown > 0) return;
    if (wave.modeId === 'direction') return;

    if (wave.modeId === 'make10' && loadedAmmo === null) {
      callbacks.onToast?.('先开车撞击下方的数字弹药箱装弹哦！', 'warn');
      callbacks.onBounce?.();
      return;
    }

    fireCooldown = 0.24;
    const speed = 460;
    const offsets = upgrades.has('twin') ? [-10, 10] : [0];
    const perpX = -Math.sin(player.angle);
    const perpY = Math.cos(player.angle);

    offsets.forEach((off) => {
      bullets.push({
        x: player.x + Math.cos(player.angle) * 28 + perpX * off,
        y: player.y + Math.sin(player.angle) * 28 + perpY * off,
        vx: Math.cos(player.angle) * speed,
        vy: Math.sin(player.angle) * speed,
        r: 9,
        shapeId: wave.modeId === 'shapes' ? selectedShape : null,
        ammoValue: wave.modeId === 'make10' ? loadedAmmo : null,
      });
    });
    callbacks.onShoot?.();
  }

  // 点击或触摸画布：自动转向目标并开炮（对一年级小朋友非常友好！）
  function aimAndActAt(clientX, clientY) {
    if (!wave || waveLocked) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    player.angle = Math.atan2(y - player.y, x - player.x);

    if (wave.modeId === 'direction') {
      // 方位模式点击空投附近平滑朝那边走一步
      const dx = x - player.x;
      const dy = y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      player.x = clamp(player.x + (dx / d) * 65, 36, W - 36);
      player.y = clamp(player.y + (dy / d) * 65, 36, H - 36);
      return;
    }
    fire();
  }

  function collidesBlock(nx, ny, r) {
    return blocks.some(
      (b) => nx + r > b.x && nx - r < b.x + b.w && ny + r > b.y && ny - r < b.y + b.h
    );
  }

  function update(dt) {
    if (!wave) return;
    if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);

    // 1) 玩家坦克移动
    let mx = 0;
    let my = 0;
    if (keys.up) my -= 1;
    if (keys.down) my += 1;
    if (keys.left) mx -= 1;
    if (keys.right) mx += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      player.angle = Math.atan2(my, mx);
      const nx = clamp(player.x + mx * player.speed * dt, 34, W - 34);
      const ny = clamp(player.y + my * player.speed * dt, 34, H - 34);
      if (!collidesBlock(nx, player.y, player.r)) player.x = nx;
      if (!collidesBlock(player.x, ny, player.r)) player.y = ny;
    }

    // 2) 凑十模式拾取炮弹箱
    if (wave.modeId === 'make10' && !waveLocked) {
      for (const c of crates) {
        if (dist(player.x, player.y, c.x, c.y) < player.r + c.r) {
          if (loadedAmmo !== c.value) {
            loadedAmmo = c.value;
            spawnParticles(c.x, c.y, '#F59E0B', 10);
            callbacks.onPickup?.(c.value);
            callbacks.onAmmoState?.(loadedAmmo);
          }
        }
      }
    }

    // 3) 方位空投模式拾取硬币
    if (wave.modeId === 'direction' && dropTarget && !waveLocked) {
      if (dist(player.x, player.y, dropTarget.x, dropTarget.y) < player.r + dropTarget.r) {
        waveLocked = true;
        spawnParticles(dropTarget.x, dropTarget.y, '#F59E0B', 26);
        callbacks.onWaveClear?.(wave);
      } else {
        for (const d of decoys) {
          if (dist(player.x, player.y, d.x, d.y) < player.r + d.r && !d.warned) {
            d.warned = true;
            callbacks.onToast?.(`这里是${d.zoneName}，空投在【${dropTarget.zoneName}】哦！`, 'warn');
            callbacks.onBounce?.();
            setTimeout(() => { d.warned = false; }, 1400);
          }
        }
      }
    }

    // 4) 敌方坦克缓慢巡逻
    enemies.forEach((e) => {
      if (!e.alive) return;
      e.x += e.vx * dt;
      if (e.x < 58 || e.x > W - 58) {
        e.vx *= -1;
        e.x = clamp(e.x, 58, W - 58);
      }
      if (e.wobble > 0) e.wobble = Math.max(0, e.wobble - dt * 4);
    });

    // 5) 子弹更新与命中判定
    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 0 || b.x > W || b.y < 0 || b.y > H || collidesBlock(b.x, b.y, b.r)) {
        spawnParticles(b.x, b.y, '#94A3B8', 6);
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        if (dist(b.x, b.y, e.x, e.y) < b.r + e.r) {
          hit = true;
          handleEnemyHit(e, b);
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    // 6) 粒子更新
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function handleEnemyHit(e, b) {
    if (waveLocked) return;

    if (wave.modeId === 'make10') {
      if (b.ammoValue === wave.needAmmo) {
        e.alive = false;
        waveLocked = true;
        spawnParticles(e.x, e.y, '#EF4444', 28);
        callbacks.onWaveClear?.(wave);
      } else {
        e.wobble = 1;
        callbacks.onBounce?.();
        callbacks.onToast?.(
          `${wave.bossNum} + ${b.ammoValue} = ${wave.bossNum + b.ammoValue}，还没凑成 10 哦，再换个弹药箱试试！`,
          'warn'
        );
      }
      return;
    }

    if (wave.modeId === 'shapes') {
      if (b.shapeId === e.shapeId) {
        e.alive = false;
        spawnParticles(e.x, e.y, e.color, 22);
        callbacks.onHitCorrect?.(`击破${e.label}护盾！`);
        if (enemies.every((item) => !item.alive)) {
          waveLocked = true;
          callbacks.onWaveClear?.(wave);
        }
      } else {
        e.wobble = 1;
        callbacks.onBounce?.();
        callbacks.onToast?.(`这是【${e.label}】护盾，换同形状的炮弹才能打碎！`, 'warn');
      }
      return;
    }

    if (e.isCorrect) {
      e.alive = false;
      spawnParticles(e.x, e.y, '#22C55E', 24);
      const remainingCorrect = enemies.filter((item) => item.alive && item.isCorrect).length;
      if (remainingCorrect === 0) {
        waveLocked = true;
        callbacks.onWaveClear?.(wave);
      } else {
        callbacks.onHitCorrect?.(`打中 ${e.label}！还剩 ${remainingCorrect} 个目标！`);
      }
    } else {
      e.wobble = 1;
      spawnParticles(b.x, b.y, '#F59E0B', 8);
      callbacks.onBounce?.();
      callbacks.onToast?.(`打到 ${e.label} 弹开啦，再算一算哦！`, 'warn');
    }
  }

  function drawShapeBadge(x, y, shapeId, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = `${color}28`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (shapeId === 'circle') {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (shapeId === 'square') {
      ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    } else if (shapeId === 'rect') {
      ctx.rect(-r * 1.12, -r * 0.68, r * 2.24, r * 1.36);
    } else if (shapeId === 'triangle') {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.96, r * 0.8);
      ctx.lineTo(-r * 0.96, r * 0.8);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTank(x, y, angle, bodyColor, turretColor, hasShield) {
    ctx.save();
    ctx.translate(x, y);

    if (hasShield) {
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.rotate(angle);

    // 履带
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-22, -21, 44, 9, 4);
    ctx.roundRect(-22, 12, 44, 9, 4);
    ctx.fill();

    // 车体
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 28, 8);
    ctx.fill();
    ctx.stroke();

    // 炮管
    ctx.fillStyle = turretColor;
    if (upgrades.has('twin')) {
      ctx.fillRect(6, -8, 22, 5);
      ctx.fillRect(6, 3, 22, 5);
    } else {
      ctx.fillRect(6, -4, 24, 8);
    }

    // 炮塔
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    // 沙盘草地格
    ctx.fillStyle = '#DCEEC1';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(132, 180, 74, 0.28)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 方位模式画中心十字指南线
    if (wave?.modeId === 'direction') {
      ctx.save();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 16);
      ctx.lineTo(W / 2, H - 16);
      ctx.moveTo(16, H / 2);
      ctx.lineTo(W - 16, H / 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(3, 105, 161, 0.65)';
      ctx.font = '900 16px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('上', W / 2, 26);
      ctx.fillText('下', W / 2, H - 10);
      ctx.fillText('左', 24, H / 2 - 8);
      ctx.fillText('右', W - 24, H / 2 - 8);
    }

    // 木砖掩体
    blocks.forEach((b) => {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();
    });

    // 凑十炮弹补给箱
    crates.forEach((c) => {
      const selected = loadedAmmo === c.value;
      ctx.save();
      ctx.fillStyle = selected ? '#FEF08A' : '#FFFFFF';
      ctx.strokeStyle = selected ? '#EA580C' : '#F59E0B';
      ctx.lineWidth = selected ? 4 : 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 28, c.y - 24, 56, 48, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.font = '900 24px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(c.value), c.x, c.y + 1);
      ctx.restore();
    });

    // 方位空投目标 & 干扰标
    decoys.forEach((d) => {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = '800 18px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('📦', d.x, d.y);
      ctx.restore();
    });

    if (dropTarget) {
      const pulse = 1 + Math.sin(performance.now() / 180) * 0.08;
      ctx.save();
      ctx.translate(dropTarget.x, dropTarget.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, dropTarget.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.font = '900 18px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🪙${dropTarget.label}`, 0, 1);
      ctx.restore();
    }

    // 敌方坦克 / 护盾目标
    enemies.forEach((e) => {
      if (!e.alive) return;
      const shakeX = e.wobble > 0 ? Math.sin(e.wobble * 24) * 6 : 0;
      const ex = e.x + shakeX;
      const ey = e.y;

      if (e.shapeId) {
        drawShapeBadge(ex, ey, e.shapeId, 34, e.color);
        ctx.fillStyle = '#1E293B';
        ctx.font = '900 15px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.label, ex, ey + 44);
      } else {
        ctx.save();
        // 敌方玩具坦克履带 + 朝下小炮管
        const half = e.isBoss ? 34 : 26;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(ex - half - 5, ey - half + 2, 8, half * 2 - 4, 4);
        ctx.roundRect(ex + half - 3, ey - half + 2, 8, half * 2 - 4, 4);
        ctx.fill();
        ctx.fillRect(ex - 4, ey + half - 6, 8, 13);

        // 坦克车身
        ctx.fillStyle = e.color;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(ex - half, ey - half + 4, half * 2, half * 2 - 8, 12);
        ctx.fill();
        ctx.stroke();

        // 白色数字大铭牌
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, ey, e.isBoss ? 22 : 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E293B';
        ctx.font = `900 ${e.isBoss ? 26 : 22}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.label, ex, ey + 1);
        ctx.restore();
      }
    });

    // 玩家坦克
    drawTank(player.x, player.y, player.angle, '#38B000', '#15803D', upgrades.has('shield'));

    // 凑十模式在玩家头顶显示已装炮弹数字
    if (wave?.modeId === 'make10' && loadedAmmo !== null) {
      ctx.save();
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(player.x - 22, player.y - 46, 44, 24, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9A3412';
      ctx.font = '900 15px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`弹:${loadedAmmo}`, player.x, player.y - 34);
      ctx.restore();
    }

    // 子弹
    bullets.forEach((b) => {
      if (b.shapeId) {
        drawShapeBadge(b.x, b.y, b.shapeId, 11, '#0284C7');
      } else {
        ctx.save();
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (b.ammoValue !== null && b.ammoValue !== undefined) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 12px "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.ammoValue), b.x, b.y + 1);
        }
        ctx.restore();
      }
    });

    // 粒子
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (rafId !== null) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setDirection(dir, active) {
    if (dir in keys) keys[dir] = Boolean(active);
  }

  return {
    start,
    stop,
    loadWave,
    setDirection,
    fire,
    aimAndActAt,
    setUpgrades,
    setSelectedShape,
  };
}
