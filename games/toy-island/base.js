// 活态动态「小动物乐园基地」
// - 3合1进化成长（宝宝 -> ⭐星星队长 -> 👑皇冠大明星吐真钱）+ 16只同屏上限轮班
// - 吹泡泡追戳、摩天轮坐客、点草地呼唤、6座全动态建筑走真实人民币收银台
// - 🧺 公平分零食（平均分/乘除启蒙）+ 全程真人语音引导

const BASE_PARK = (() => {
  const PW = 1380, PH = 760;
  const TANK_X = 690, TANK_Y = 665;
  let rafId = 0;
  let parkCanvas = null;
  let pctx = null;
  let backFn = null;
  let sprites = [];
  let dropAnims = [];
  let bubbles = [];     // 漂浮彩色形状/数字规律泡泡
  let bubbleRound = null;
  let bubbleRoundIdx = 0;
  let sortRoundIdx = 0;
  let clockRoundIdx = 0;
  let patternRoundIdx = 0;
  let musicRoundIdx = 0;
  let parkCoins = [];   // 👑皇冠大明星吐出的可点击真钱
  let evolveAnim = null;// 3合1彩虹旋涡进化演出
  let parkFx = [];
  let lastNow = 0;
  let coinDropTimer = 4.5;

  const clouds = [
    { x: 180, y: 62, s: 1.1, spd: 14 },
    { x: 760, y: 102, s: 0.95, spd: 11 },
    { x: 1180, y: 195, s: 1.05, spd: 13 },
  ];
  const butterflies = [
    { x: 360, y: 295, col: '#ffce44', ph: 0 },
    { x: 830, y: 290, col: '#ff85c0', ph: 2.1 },
    { x: 470, y: 545, col: '#60efff', ph: 4.3 },
    { x: 1030, y: 530, col: '#a3e635', ph: 1.2 },
  ];
  const moodGlyphs = ['🎵', '❤️', '⭐', '🍦', '✨'];

  function pickMeadowSpot() {
    const zones = [
      [345, 250], [520, 320], [340, 480], [520, 560],
      [780, 210], [820, 355], [780, 535], [1030, 350],
      [330, 360], [685, 275], [960, 360], [560, 195],
    ];
    const [bx, by] = zones[Math.floor(Math.random() * zones.length)];
    return {
      x: clamp(bx + (Math.random() - 0.5) * 95, 145, PW - 165),
      y: clamp(by + (Math.random() - 0.5) * 68, 115, PH - 135),
    };
  }

  // 三区联景不规则大岛轮廓（西花田半岛 + 中央大湖广场 + 东星光港湾）
  function traceIslandPath(ctx, dy = 0) {
    ctx.beginPath();
    ctx.moveTo(128, 145 + dy);
    ctx.bezierCurveTo(255, 36 + dy, 465, 62 + dy, 665, 44 + dy);
    ctx.bezierCurveTo(885, 24 + dy, 1125, 48 + dy, 1255, 138 + dy);
    ctx.bezierCurveTo(1345, 202 + dy, 1295, 315 + dy, 1265, 390 + dy);
    ctx.bezierCurveTo(1315, 485 + dy, 1325, 608 + dy, 1190, 672 + dy);
    ctx.bezierCurveTo(1015, 742 + dy, 845, 694 + dy, 690, 712 + dy);
    ctx.bezierCurveTo(510, 734 + dy, 265, 718 + dy, 165, 642 + dy);
    ctx.bezierCurveTo(60, 560 + dy, 102, 435 + dy, 84, 348 + dy);
    ctx.bezierCurveTo(68, 262 + dy, 70, 200 + dy, 128, 145 + dy);
    ctx.closePath();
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

  // 同屏最多展示 PARK_MAX_VISIBLE (12) 只（高阶高星优先），超出自动在小屋轮班防拥挤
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
        next.push(existing);
      } else {
        const spot = pickMeadowSpot();
        const target = pickMeadowSpot();
        next.push({
          icon: a.icon,
          name: a.name,
          lv: a.lv,
          exp: a.exp,
          stars: a.stars,
          x: existing ? existing.x : spot.x,
          y: existing ? existing.y : spot.y,
          tx: target.x,
          ty: target.y,
          wait: Math.random() * 1.4,
          hop: existing ? 0.5 : 0,
          moodCd: 2 + Math.random() * 4,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    sprites = next;
  }

  function spawnConfetti(x, y, n = 22) {
    const cols = ['#ff6b6b', '#ffce44', '#60efff', '#7dff8a', '#c56cf0'];
    for (let i = 0; i < n; i++) {
      parkFx.push({
        x, y,
        a: Math.random() * Math.PI * 2,
        v: 40 + Math.random() * 155,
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
      // 动物游乐场：旋转彩虹摩天轮 + 飘动气球 + 小动物坐进吊舱里兜风！
      const balY = -28 + Math.sin(nowSec * 3.2) * 5;
      ctx.strokeStyle = '#18354b88'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-48, 16); ctx.lineTo(-50, balY + 8); ctx.moveTo(48, 16); ctx.lineTo(52, balY + 12); ctx.stroke();
      circ(ctx, -50, balY, 9, '#ff6b6b', '#18354b', 2);
      circ(ctx, 52, balY + 4, 9, '#60efff', '#18354b', 2);

      ctx.strokeStyle = '#18354b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-26, 36); ctx.lineTo(0, -10); ctx.lineTo(26, 36); ctx.stroke();
      const wheelRot = nowSec * 0.68;
      circ(ctx, 0, -10, 38, '#0000', '#ffce44', 5);
      circ(ctx, 0, -10, 38, '#0000', '#18354b', 2);
      const cabColors = ['#ff6b6b', '#ff9f43', '#ffce44', '#7dff8a', '#60efff', '#c56cf0'];
      const riders = (save.parkAnimals || []).slice(0, 3);
      for (let i = 0; i < 6; i++) {
        const a = wheelRot + (i * Math.PI * 2) / 6;
        const cx = Math.cos(a) * 38, cy = -10 + Math.sin(a) * 38;
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(cx, cy); ctx.stroke();
        circ(ctx, cx, cy, 10, cabColors[i], '#18354b', 2);
        // 隔一舱坐一只小动物兜风！
        if (i % 2 === 0 && riders[i / 2]) {
          txt(ctx, riders[i / 2].icon, cx, cy - 2, 13, '#fff', '');
        }
      }
      circ(ctx, 0, -10, 8, '#ff6b6b', '#18354b', 2.5);
    } else if (b.id === 2) {
      rRect(ctx, -44, -22, 88, 56, 12, '#38bdf8', '#18354b', 3);
      rRect(ctx, -48, -32, 96, 16, 6, '#0284c7', '#18354b', 2.5);
      rRect(ctx, -18, 6, 36, 28, 8, '#fef3c7', '#18354b', 2.5);
      ctx.save(); ctx.translate(-12, -9); ctx.rotate(nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 21, '#fff', ''); ctx.restore();
      ctx.save(); ctx.translate(14, -12); ctx.rotate(-nowSec * 1.4); txt(ctx, '⚙️', 0, 0, 17, '#fff', ''); ctx.restore();
      if (Math.sin(nowSec * 7) > 0.72) txt(ctx, '✨', 2, -28, 15, '#ffdf49', '');
    } else if (b.id === 3) {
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
    } else if (b.id === 6) {
      // 🕰️ 魔法钟楼（砖木钟塔 + 实时走动的圆表盘，点一下玩认时钟！）
      rRect(ctx, -30, -32, 60, 68, 9, '#f3d59b', '#4f2a10', 3);
      ctx.beginPath();
      ctx.moveTo(-38, -30); ctx.lineTo(0, -64); ctx.lineTo(38, -30); ctx.closePath();
      ctx.fillStyle = '#c2410c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4f2a10'; ctx.stroke();
      circ(ctx, 0, -6, 20, '#fffdf6', '#4f2a10', 2.8);
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(nowSec * 0.4) * 10, -6 + Math.sin(nowSec * 0.4) * 10); ctx.stroke();
      ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(Math.cos(nowSec * 2.2) * 15, -6 + Math.sin(nowSec * 2.2) * 15); ctx.stroke();
      circ(ctx, 0, -6, 2.5, '#4f2a10');
    } else if (b.id === 7) {
      // 🔭 星空天文台（深蓝星穹圆顶 + 摇摆黄铜望远镜，点一下玩找规律！）
      rRect(ctx, -38, -8, 76, 44, 10, '#e2e8f0', '#18354b', 3);
      ctx.beginPath(); ctx.arc(0, -8, 36, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = '#312e81'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#18354b'; ctx.stroke();
      const sway = Math.sin(nowSec * 1.4) * 0.16;
      ctx.save(); ctx.translate(10, -24); ctx.rotate(-0.55 + sway);
      rRect(ctx, 0, -6, 36, 12, 4, '#f59e0b', '#4f2a10', 2.2);
      ctx.restore();
      if (Math.sin(nowSec * 4) > 0) txt(ctx, '✦', -18, -22, 13, '#fde047', '');
      if (Math.cos(nowSec * 4) > 0) txt(ctx, '★', 4, -34, 11, '#fde047', '');
    } else if (b.id === 8) {
      // 🎼 彩虹音乐厅（彩色扇形剧场 + 空中飘动音符，点一下弹彩虹木琴！）
      rRect(ctx, -46, -16, 92, 52, 12, '#fff7ed', '#4f2a10', 3);
      const rCols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
      rCols.forEach((col, i) => {
        ctx.beginPath(); ctx.arc(0, -14, 42 - i * 4.5, Math.PI, 0);
        ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.stroke();
      });
      rRect(ctx, -16, 6, 32, 30, 8, '#7c3aed', '#4f2a10', 2.5);
      const np = (nowSec * 0.9) % 1;
      txt(ctx, '🎵', -22 + Math.sin(np * 6) * 6, -34 - np * 24, 16, '#f59e0b', '');
      txt(ctx, '🎶', 22 - Math.sin(np * 6) * 6, -28 - ((np + 0.5) % 1) * 24, 16, '#ec4899', '');
    }

    const badgeBg = b.game ? '#ffdf49' : '#18354be8';
    const badgeCol = b.game ? '#3f220f' : '#ffdf49';
    rRect(ctx, -48, 34, 96, 22, 10, badgeBg, '#4f2a10', 2);
    txt(ctx, b.game ? `${b.perk}` : b.name, 0, 45.5, 11.5, badgeCol, '');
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
      const pulse = 36 + 5 * Math.sin(nowSec * 6);
      circ(ctx, 0, 0, pulse, '#ffdf4930', '#ffce44', 3);
    }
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

    // 1. 碧海 + 帆船 + 不规则双湾绿岛 + 蜿蜒石子步道 + 天鹅湖拱桥 + 中央音乐喷泉 + 东南小码头
    ctx.fillStyle = '#39aecb';
    ctx.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 38; i++) {
      rRect(ctx, ((i * 211) % (PW - 40)) + Math.sin(nowSec * 1.5 + i) * 10, (i * 97) % (PH - 20), 30, 4, 2, '#ffffff48');
    }
    txt(ctx, '⛵', ((nowSec * 34) % (PW + 80)) - 40, 20 + Math.sin(nowSec * 3) * 2, 20, '#fff', '');

    // 岛屿礁石底座 + 浅绿海浪描边
    traceIslandPath(ctx, 14);
    ctx.fillStyle = '#c49052';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#a3eddfaa';
    ctx.stroke();

    // 主绿岛 + 暖金沙滩岸线
    traceIslandPath(ctx, 0);
    ctx.fillStyle = '#88d26c';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffe4a5';
    ctx.stroke();

    // 西南暖金沙滩浅湾
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(310, 650, 155, 38, 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#fde6a8cc';
    ctx.fill();
    ctx.restore();

    // 蜿蜒曲线石子小路网（三区联景：西花田广场 ↔ 中央钟楼游乐场 ↔ 天鹅湖双拱桥 ↔ 东星光半岛与码头）
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const drawWindingPaths = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      // 南门 -> 涂装广场 -> 动物游乐场（S 弯）
      ctx.moveTo(TANK_X, TANK_Y - 12);
      ctx.bezierCurveTo(645, 560, 745, 490, 690, 400);
      ctx.bezierCurveTo(635, 310, 725, 230, 685, 145);
      // 涂装广场 -> 音乐喷泉 -> 车库 & 金币银行 & 魔法钟楼
      ctx.moveTo(690, 400);
      ctx.quadraticCurveTo(525, 390, 355, 350);
      ctx.quadraticCurveTo(265, 285, 215, 195);
      ctx.moveTo(355, 350);
      ctx.quadraticCurveTo(265, 415, 210, 470);
      ctx.moveTo(355, 350);
      ctx.quadraticCurveTo(405, 290, 455, 235);
      ctx.quadraticCurveTo(570, 165, 685, 145);
      ctx.moveTo(455, 235);
      ctx.quadraticCurveTo(335, 160, 215, 195);
      // 涂装广场 -> 天鹅湖大拱桥 -> 天文台 -> 修理厂
      ctx.moveTo(690, 400);
      ctx.quadraticCurveTo(790, 360, 865, 355);
      ctx.quadraticCurveTo(895, 290, 920, 230);
      ctx.quadraticCurveTo(1030, 185, 1135, 195);
      // 天鹅湖 -> 彩虹音乐厅 & 冰冻塔 -> 东南小码头
      ctx.moveTo(865, 355);
      ctx.quadraticCurveTo(915, 455, 930, 545);
      ctx.quadraticCurveTo(1045, 515, 1150, 465);
      ctx.quadraticCurveTo(1205, 535, 1255, 595);
      ctx.moveTo(690, 400);
      ctx.quadraticCurveTo(815, 520, 930, 545);
      ctx.stroke();
    };
    drawWindingPaths('#cfa463', 30);
    drawWindingPaths('#f5dba0', 23);
    ctx.restore();

    // 西区「音乐喷泉花田广场」(355, 350)
    circ(ctx, 355, 350, 50, '#f6e4b8', '#cfa463', 3);
    circ(ctx, 355, 350, 28, '#e2e8f0', '#64748b', 2.5);
    circ(ctx, 355, 350, 21, '#38bdf8', '#bae6fd', 2);
    circ(ctx, 355, 350, 8 + ((nowSec * 12) % 11), '#0000', 'rgba(255,255,255,0.65)', 1.8);
    circ(ctx, 355, 346 - Math.abs(Math.sin(nowSec * 5)) * 5, 5, '#e0f2fe', '#fff', 1.5);

    // 东中区「天鹅湖」+ 跨湖弧形木桥 + 白天鹅 (865, 355)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(865, 355, 98, 56, -0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#48b8d6';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#b3f3ebcc';
    ctx.stroke();
    ctx.restore();
    for (const [lx, ly] of [[810, 338], [922, 374], [835, 386]]) {
      circ(ctx, lx, ly, 9, '#2f9e44', '#166534', 1.5);
      circ(ctx, lx + 2, ly - 2, 2.5, '#f472b6');
    }
    txt(ctx, '🦢', 822 + Math.sin(nowSec * 1.4) * 16, 362 + Math.cos(nowSec * 1.2) * 5, 22, '#fff', '');
    ctx.save();
    ctx.translate(865, 355);
    ctx.rotate(-0.42);
    rRect(ctx, -48, -18, 96, 36, 7, '#c87d3b', '#4f2a10', 2.5);
    for (let bi = -36; bi <= 36; bi += 14) rRect(ctx, bi - 5, -15, 10, 30, 2, '#eba760', '#7c4a26', 1.2);
    rRect(ctx, -50, -21, 100, 6, 3, '#8c5223', '#4f2a10', 1.5);
    rRect(ctx, -50, 15, 100, 6, 3, '#8c5223', '#4f2a10', 1.5);
    ctx.restore();

    // 东侧小溪 + 第二座跨溪拱桥 (1035, 325)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(1040, 325, 42, 64, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#48b8d6';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#b3f3ebbb';
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(1040, 325);
    ctx.rotate(0.25);
    rRect(ctx, -38, -15, 76, 30, 6, '#c87d3b', '#4f2a10', 2.2);
    for (let bi = -28; bi <= 28; bi += 14) rRect(ctx, bi - 4, -12, 8, 24, 2, '#eba760', '#7c4a26', 1.2);
    ctx.restore();

    // 东南海港「木栈道小码头」+ 摇晃小帆船 (1255, 595)
    ctx.save();
    ctx.translate(1255, 595);
    ctx.rotate(0.45);
    rRect(ctx, -20, -14, 84, 28, 5, '#b8783f', '#4f2a10', 2.5);
    for (let di = -10; di <= 50; di += 14) rRect(ctx, di, -12, 10, 24, 2, '#dfa167', '#7c4a26', 1.2);
    ctx.restore();
    txt(ctx, '⛵', 1318, 635 + Math.sin(nowSec * 3.2) * 4, 26, '#fff', '');

    // 花坛野花与大岛树林点缀
    for (const [fx, fy, col] of [[155, 325, '#ff85c0'], [345, 130, '#ffce44'], [545, 295, '#fffce8'], [385, 580, '#a78bfa'], [805, 135, '#ff85c0'], [810, 590, '#ffce44'], [1205, 330, '#ff85c0'], [1045, 610, '#fffce8']]) {
      circ(ctx, fx, fy, 5.5, col);
      circ(ctx, fx, fy, 2.4, '#f59e0b');
    }

    for (const [tx, ty] of [[126, 180], [1225, 175], [140, 545], [1215, 545], [465, 92], [915, 90], [520, 648], [895, 645]]) {
      const sway = Math.sin(nowSec * 2.2 + tx * 0.03) * 3;
      circ(ctx, tx, ty + 6, 18, '#22453730');
      rRect(ctx, tx - 4, ty - 6, 8, 18, 3, '#945333');
      circ(ctx, tx + sway, ty - 10, 20, '#328b55');
      circ(ctx, tx - 3 + sway * 1.2, ty - 14, 15, '#57af55');
    }

    // 2. 6 座动态建筑
    for (const b of BASE_BUILDINGS) {
      drawBuilding(ctx, b, save.homes.includes(b.id), nowSec);
    }

    // 3. 👑 皇冠大明星按人气星级定时吐出真实人民币（★1→1角, ★2→5角, ★3+→1元）
    const crowns = sprites.filter((s) => s.lv >= 3);
    if (crowns.length && parkCoins.length < 4) {
      coinDropTimer -= dt;
      if (coinDropTimer <= 0) {
        coinDropTimer = 6.5;
        const giver = crowns[Math.floor(Math.random() * crowns.length)];
        const val = crownCoinValue(giver.stars);
        parkCoins.push({ x: clamp(giver.x + (Math.random() - 0.5) * 40, 95, PW - 95), y: clamp(giver.y + 18, 95, PH - 105), value: val, age: 0 });
        spawnGlyph(giver.x, giver.y - 12, '💰');
      }
    }

    for (const pc of parkCoins) {
      pc.age += dt;
      const bob = Math.sin(nowSec * 5 + pc.x) * 3;
      const bill = RMB_BILLS.find((b) => b.value === pc.value) || RMB_BILLS[1];
      const im = rmbImages[bill.value];
      circ(ctx, pc.x, pc.y + bob, 22, '#ffdf4933', '#ffce44', 2);
      if (im && im.complete && im.naturalWidth > 0) {
        if (bill.kind === 'coin') {
          ctx.save(); ctx.beginPath(); ctx.arc(pc.x, pc.y + bob, 16, 0, Math.PI * 2); ctx.clip();
          ctx.drawImage(im, pc.x - 16, pc.y + bob - 16, 32, 32);
          ctx.restore();
        } else {
          ctx.save(); ctx.beginPath(); ctx.roundRect(pc.x - 24, pc.y + bob - 12, 48, 24, 4); ctx.clip();
          ctx.drawImage(im, pc.x - 24, pc.y + bob - 12, 48, 24);
          ctx.restore();
        }
      } else {
        circ(ctx, pc.x, pc.y + bob, 15, '#ffce44', '#18354b', 2);
        txt(ctx, bill.label, pc.x, pc.y + bob, 11, '#18354b', '');
      }
    }

    // 4. 草地小动物（Lv1宝宝 / Lv2⭐星星队长 / Lv3👑皇冠大明星，追逐泡泡与嬉戏）
    for (const s of sprites) {
      s.hop = Math.max(0, s.hop - dt);
      s.moodCd -= dt;
      if (s.moodCd <= 0) {
        s.moodCd = 3.5 + Math.random() * 5;
        spawnGlyph(s.x, s.y - 10, moodGlyphs[Math.floor(Math.random() * moodGlyphs.length)]);
      }

      // 如果草地上有非挑战普通泡泡，小动物追着戳；挑战期间改为欢呼蹦跳不抢小朋友的题！
      const nearBubble = (!bubbleRound && bubbles.length)
        ? bubbles.reduce((best, b) => (Math.hypot(b.x - s.x, b.y - s.y) < Math.hypot(best.x - s.x, best.y - s.y) ? b : best), bubbles[0])
        : null;
      if (nearBubble && Math.hypot(nearBubble.x - s.x, nearBubble.y - s.y) < 180) {
        s.tx = nearBubble.x;
        s.ty = nearBubble.y;
        s.wait = 0;
        if (Math.hypot(nearBubble.x - s.x, nearBubble.y - s.y) < 28) {
          nearBubble.popped = true;
          s.hop = 0.55;
          spawnConfetti(nearBubble.x, nearBubble.y, 7);
          spawnGlyph(nearBubble.x, nearBubble.y, '🫧');
        }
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
          const speed = s.hop > 0 ? 90 : nearBubble ? 78 : 52;
          s.x += (dx / d) * speed * dt;
          s.y += (dy / d) * speed * dt;
        }
      }

      const size = s.lv >= 3 ? 35 : s.lv === 2 ? 30 : 25;
      const walkBob = s.wait > 0 ? Math.sin(nowSec * 3.5 + s.phase) * 2 : Math.abs(Math.sin(nowSec * 10 + s.phase)) * 6;
      const joyHop = s.hop > 0 ? Math.sin((s.hop / 0.65) * Math.PI) * 24 : 0;
      const yDraw = s.y - walkBob - joyHop;

      circ(ctx, s.x, s.y + 13, s.lv >= 3 ? 16 : 11, '#244e472c');
      if (s.lv >= 3) {
        circ(ctx, s.x, yDraw, 23, '#ffdf4938', '#ffce44', 2);
      } else if (s.lv === 2) {
        circ(ctx, s.x, yDraw, 18, '#60efff28', '#ffce44aa', 1.8);
      }
      txt(ctx, s.icon, s.x, yDraw, s.hop > 0 ? size + 5 : size, '#fff', '');
      if (s.lv >= 3) {
        txt(ctx, '👑', s.x, yDraw - 23, 16, '#ffdf49', '');
        if ((s.stars || 1) >= 2) {
          rRect(ctx, s.x + 8, yDraw - 24, 30, 16, 8, '#7c2d12', '#ffdf49', 1.5);
          txt(ctx, `★${s.stars}`, s.x + 23, yDraw - 15.5, 10.5, '#ffdf49', '');
        }
      } else if (s.lv === 2) {
        txt(ctx, '⭐', s.x + 14, yDraw - 14, 13, '#ffdf49', '');
      }
    }

    // 5. 🫧 彩色形状/数字规律泡泡（园内轻柔回弹不乱飞走，戳对掉 1 角，全部戳对发 5 角大红包！）
    for (const bb of bubbles) {
      bb.age += dt;
      bb.wob = Math.max(0, (bb.wob || 0) - dt);
      bb.x += bb.vx * dt + Math.sin(nowSec * 2 + bb.ph) * 14 * dt;
      bb.y += bb.vy * dt;
      if (bb.x < 120 || bb.x > PW - 120) bb.vx = -bb.vx;
      if (bb.y < 105 || bb.y > PH - 135) bb.vy = -bb.vy;
      bb.x = clamp(bb.x, 118, PW - 118);
      bb.y = clamp(bb.y, 102, PH - 132);
      if (bb.popped) continue;

      const shakeX = bb.wob > 0 ? Math.sin(nowSec * 45) * 6 : 0;
      const bx = bb.x + shakeX, by = bb.y;
      circ(ctx, bx, by, bb.r, 'rgba(255, 253, 244, 0.78)', bb.col, 3.2);
      circ(ctx, bx - bb.r * 0.34, by - bb.r * 0.34, bb.r * 0.25, 'rgba(255,255,255,0.9)');

      // 在泡泡正中画清晰大号几何图形或数字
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

    // 泡泡规律挑战横幅（点一下重听真人语音题目）
    if (bubbleRound && bubbles.length) {
      rRect(ctx, PW / 2 - 210, 14, 420, 40, 20, '#fdf6e3f2', '#4f2a10', 3);
      txt(ctx, `🫧 ${bubbleRound.challenge.label} · 剩 ${bubbleRound.remaining} 个 · 🔊`, PW / 2, 35, 16, '#3f220f', '');
    }

    // 6. 3 合 1 彩虹进化旋涡演出！
    if (evolveAnim) {
      evolveAnim.age += dt;
      const k = clamp(evolveAnim.age / evolveAnim.dur, 0, 1);
      const cx = PW / 2, cy = PH / 2 - 15;
      const radius = (1 - k) * 95;
      circ(ctx, cx, cy, 34 + k * 42, 'rgba(255, 223, 73, 0.32)', '#ffce44', 4);
      for (let i = 0; i < 3; i++) {
        const a = k * Math.PI * 6 + (i * Math.PI * 2) / 3;
        txt(ctx, evolveAnim.icon, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 30, '#fff', '');
      }
      if (k >= 1) {
        const ev = evolveAnim;
        evolveAnim = null;
        spawnConfetti(cx, cy, 42);
        spawnRing(cx, cy, '#ffce44');
        spawnGlyph(cx, cy - 20, ev.nextLv >= 3 ? '👑 进化！' : '⭐ 进化！');
        syncSprites();
        updateBaseHeader();
      }
    }

    // 7. 蝴蝶 + 下车动画 + 门口坦克 + 白云海鸥 + 粒子
    for (const bf of butterflies) {
      const bx = bf.x + Math.cos(nowSec * 1.3 + bf.ph) * 58;
      const by = bf.y + Math.sin(nowSec * 2.4 + bf.ph) * 26;
      const wing = 3 + Math.abs(Math.sin(nowSec * 14 + bf.ph)) * 4;
      circ(ctx, bx - wing * 0.6, by, wing * 0.6, bf.col);
      circ(ctx, bx + wing * 0.6, by, wing * 0.6, bf.col);
    }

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
        recordRescuedCodex(a.animal.icon);
        const added = addAnimalToPark(save.parkAnimals, a.animal);
        save.parkAnimals = added.list;
        store();
        syncSprites();
        spawnConfetti(a.tx, a.ty, added.mergedIntoCrown ? 22 : 10);
        spawnGlyph(a.tx, a.ty, added.mergedIntoCrown ? `👑★${added.target.stars} 升星!` : '❤️');
        updateBaseHeader();
      }
    }
    dropAnims = dropAnims.filter((a) => !a.done);

    drawParkedTank(ctx, nowSec);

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
    bubbleRound = { challenge: round.challenge, remaining: round.targetCount, bonus: round.bonus };
    bubbles = [];
    const cols = ['#ef4444', '#38bdf8', '#f59e0b', '#22c55e', '#a855f7'];
    round.tokens.forEach((token, i) => {
      const colIdx = i % 5;
      const rowIdx = Math.floor(i / 5);
      bubbles.push({
        x: 210 + colIdx * 185 + (Math.random() - 0.5) * 44,
        y: 170 + rowIdx * 180 + (Math.random() - 0.5) * 38,
        vx: (Math.random() - 0.5) * 34,
        vy: (Math.random() - 0.5) * 28,
        r: 30,
        col: cols[i % cols.length],
        token,
        ph: Math.random() * 6,
        age: 0,
        wob: 0,
        popped: false,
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

  // 🧺 公平分零食（平均分 / 乘除启蒙：纯图文互动，无枯燥做题感）
  function openFeedGame() {
    stopLoop();
    normalizeAllParkAnimals();
    const round = generateFairFeedRound(save.parkAnimals);
    let wonRound = false;
    AUDIO.playVoice('v-feed-open', { force: true });

    const redraw = (unfairFlag = false) => {
      const used = round.bowls.reduce((s, v) => s + v, 0);
      const rem = round.total - used;
      show(`🧺 公平分零食 · 剩 ${rem} 个`);

      const basket = document.createElement('div');
      basket.className = 'feed-basket';
      if (rem > 0) {
        for (let i = 0; i < rem; i++) {
          const sp = document.createElement('span');
          sp.className = 'snack-item';
          sp.textContent = round.snack;
          basket.append(sp);
        }
      } else {
        basket.innerHTML = wonRound
          ? `<b class="feed-win-eq">🎉 ${round.diners.length} × ${round.per} = ${round.total}（每只 ${round.per} 个）</b>`
          : '<b>🧺 篮子空啦！点「开吃」看看公不公平</b>';
      }
      panel.append(basket);

      const minBowl = Math.min(...round.bowls);
      const row = document.createElement('div');
      row.className = 'feed-row';

      round.diners.forEach((diner, idx) => {
        const card = document.createElement('div');
        const isShort = unfairFlag && round.bowls[idx] === minBowl;
        card.className = 'feed-bowl-card' + (isShort ? ' short' : '') + (wonRound ? ' happy' : '');

        const head = document.createElement('div');
        head.className = 'feed-animal';
        const lvTag = diner.lv >= 3 ? '👑' : diner.lv === 2 ? '⭐' : '';
        head.textContent = `${diner.icon}${lvTag}`;

        const bowlBtn = document.createElement('button');
        bowlBtn.type = 'button';
        bowlBtn.className = 'feed-bowl-btn';
        bowlBtn.disabled = wonRound || rem <= 0;
        const count = round.bowls[idx];
        bowlBtn.innerHTML = count > 0
          ? `<span class="bowl-snacks">${round.snack.repeat(count)}</span><b class="bowl-num">${count}</b>`
          : `<span class="bowl-empty">🥣 +1</span><b class="bowl-num">0</b>`;
        bowlBtn.onclick = () => {
          if (rem <= 0 || wonRound) return;
          round.bowls[idx]++;
          AUDIO.playSfx('sfx-select', 0.65);
          redraw(false);
        };

        card.append(head, bowlBtn);

        if (!wonRound && count > 0) {
          const minus = document.createElement('button');
          minus.type = 'button';
          minus.className = 'bowl-minus';
          minus.textContent = '↩ 拿回1个';
          minus.onclick = () => {
            round.bowls[idx]--;
            AUDIO.playSfx('sfx-select', 0.45);
            redraw(false);
          };
          card.append(minus);
        }
        if (isShort) {
          const pout = document.createElement('span');
          pout.className = 'pout-tag';
          pout.textContent = '🥺 少啦';
          card.append(pout);
        }
        row.append(card);
      });
      panel.append(row);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (!wonRound) {
        btn(actions, '🔄 重分', () => {
          round.bowls.fill(0);
          AUDIO.playSfx('sfx-select', 0.5);
          redraw(false);
        });
        const eatBtn = btn(actions, '🍽️ 开吃！', () => {
          const check = checkFairShare(round.bowls, rem);
          if (!check.ok) {
            AUDIO.playSfx('sfx-bounce', 0.75);
            AUDIO.playVoice('v-feed-unfair', { force: true });
            redraw(true);
            return;
          }
          wonRound = true;
          save.cash += round.reward;
          // 参与分零食的乐园小动物全部成长 +1（满心自动升级！）
          let anyLeveled = false;
          for (let i = 0; i < Math.min(round.diners.length, save.parkAnimals.length); i++) {
            const g = growAnimal(save.parkAnimals[i], 1);
            save.parkAnimals[i] = g.animal;
            if (g.leveledUp) anyLeveled = true;
          }
          save.parkAnimals = consolidateParkAnimals(save.parkAnimals);
          store();
          AUDIO.playSfx('sfx-win', 0.85);
          AUDIO.playVoice('v-feed-fair', { force: true });
          notify(anyLeveled ? `🎉 公平分食！小动物升级啦 +${money(round.reward)}` : `🎉 分得真公平 +${money(round.reward)}`);
          hud();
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

  function updateBaseHeader() {
    const dropBtn = $('base-drop-btn');
    if (dropBtn) {
      const n = (save.rescued || []).length;
      dropBtn.textContent = n > 0 ? `🎉 放 ${n} 只下车` : '✅ 已安家';
      dropBtn.disabled = n === 0;
    }
    const evoBtn = $('base-evolve-btn');
    if (evoBtn) {
      const grp = findEvolvableGroup(save.parkAnimals);
      evoBtn.hidden = !grp;
      if (grp) {
        const badge = grp.lv === 1 ? '⭐' : '👑';
        evoBtn.textContent = `✨ 3合1进化 ${grp.icon}→${badge}`;
      }
    }
    const stat = $('base-stat');
    if (stat) {
      const totalPark = save.parkAnimals.length;
      const resting = Math.max(0, totalPark - PARK_MAX_VISIBLE);
      const restText = resting > 0 ? `（小屋休息 ${resting}）` : '';
      stat.textContent = `🐾 乐园 ${totalPark}只${restText} · 🚌 车上 ${save.rescued.length}只 · 💰 ${money(save.cash)}`;
    }
  }

  function handleParkClick(e) {
    if (!parkCanvas) return;
    const rect = parkCanvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * PW;
    const y = ((e.clientY - rect.top) / rect.height) * PH;

    // 1. 点到皇冠大明星吐出的真钱 -> 立刻收进钱包！
    const coinIdx = parkCoins.findIndex((pc) => Math.hypot(x - pc.x, y - pc.y) < 30);
    if (coinIdx >= 0) {
      const pc = parkCoins.splice(coinIdx, 1)[0];
      save.cash += pc.value;
      store();
      AUDIO.playSfx('sfx-coin', 0.85);
      spawnConfetti(pc.x, pc.y, 12);
      spawnGlyph(pc.x, pc.y, `+${money(pc.value)}`);
      updateBaseHeader();
      hud();
      return;
    }

    // 1.5 点到顶部泡泡挑战横幅 -> 重听语音题目！
    if (bubbleRound && Math.abs(x - PW / 2) < 215 && y < 60) {
      AUDIO.playVoice(bubbleRound.challenge.voice, { force: true });
      return;
    }

    // 2. 点到彩色泡泡 -> 校验形状/数字规律！戳对掉 1 角，全对发 5 角大红包！
    const bub = bubbles.find((b) => Math.hypot(x - b.x, y - b.y) < b.r + 14);
    if (bub) {
      if (!bubbleRound || matchesBubbleChallenge(bubbleRound.challenge, bub.token)) {
        bub.popped = true;
        save.cash += 10;
        store();
        AUDIO.playSfx('sfx-coin', 0.75);
        spawnConfetti(bub.x, bub.y, 12);
        spawnGlyph(bub.x, bub.y, '+1角');
        if (bubbleRound) {
          bubbleRound.remaining = Math.max(0, bubbleRound.remaining - 1);
          if (bubbleRound.remaining === 0) {
            const bonus = bubbleRound.bonus || 50;
            save.cash += bonus;
            store();
            bubbleRound = null;
            bubbles = [];
            spawnConfetti(PW / 2, PH / 2 - 40, 36);
            spawnGlyph(PW / 2, PH / 2 - 60, `🎉 全戳对 +${money(bonus)}`);
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-bub-win', { force: true });
          }
        }
        updateBaseHeader();
        hud();
      } else {
        bub.wob = 0.45;
        AUDIO.playSfx('sfx-bounce', 0.65);
        spawnGlyph(bub.x, bub.y - 10, '不对哦');
      }
      return;
    }

    // 3. 点门口坦克 -> 放小动物下车！
    if (Math.hypot(x - TANK_X, y - TANK_Y) < 80 && (save.rescued || []).length > 0) {
      dropOffAnimals();
      return;
    }

    // 4. 点 6 块建筑地基 -> 未建进真钱收银台，钱不够真人提醒！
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
        if (b.game === 'clock') { openClockGame(); return; }
        if (b.game === 'pattern') { openPatternGame(); return; }
        if (b.game === 'music') { openMusicGame(); return; }
        AUDIO.playSfx('sfx-select', 0.7);
        spawnConfetti(b.x, b.y - 10, 14);
        spawnGlyph(b.x, b.y - 20, b.perk);
        return;
      }
    }

    // 5. 点到小动物 -> 摸摸头翻跳冒爱心！
    const hitAnimal = sprites.find((s) => Math.hypot(x - s.x, y - s.y) < 34);
    if (hitAnimal) {
      hitAnimal.hop = 0.65;
      AUDIO.playSfx('sfx-select', 0.65);
      spawnGlyph(hitAnimal.x, hitAnimal.y - 10, hitAnimal.lv >= 3 ? '👑' : '❤️');
      return;
    }

    // 6. 点空白草地 -> 呼唤附近小动物跑过来玩！
    if (x > 60 && x < PW - 60 && y > 60 && y < PH - 75) {
      spawnRing(x, y, '#ffdf49');
      AUDIO.playSfx('sfx-select', 0.45);
      sprites.forEach((s, idx) => {
        if (idx < 6 || Math.hypot(s.x - x, s.y - y) < 260) {
          s.tx = clamp(x + (Math.random() - 0.5) * 65, 90, PW - 90);
          s.ty = clamp(y + (Math.random() - 0.5) * 48, 85, PH - 95);
          s.wait = 0;
          s.hop = 0.45;
        }
      });
    }
  }

  // 🎪 魔法多维分类秀：同一组 8 件玩具，连续换不同维度（颜色→能不能吃→形状/大小/翅膀）装进双色魔法小火车！
  function openSortGame() {
    stopLoop();
    const set = MULTI_SORT_SETS[sortRoundIdx++ % MULTI_SORT_SETS.length];
    let ruleIdx = 0;
    let remaining = [...set.items].sort(() => Math.random() - 0.5);
    let selectedId = remaining[0]?.id || null;
    let carA = [];
    let carB = [];
    let roundDone = false;
    let setDone = false;

    const curRule = () => set.rules[ruleIdx];
    AUDIO.playVoice(curRule().voice, { force: true });

    const switchDimension = (nextIdx, announceFlip = true) => {
      ruleIdx = nextIdx % set.rules.length;
      remaining = [...set.items].sort(() => Math.random() - 0.5);
      selectedId = remaining[0]?.id || null;
      carA = [];
      carB = [];
      roundDone = false;
      setDone = false;
      const r = curRule();
      if (announceFlip) {
        AUDIO.playVoiceSequence(['v-sort-magic-flip', r.voice], { force: true });
      } else {
        AUDIO.playVoice(r.voice, { force: true });
      }
      redraw(false);
    };

    const redraw = (shakeWrong = false) => {
      const rule = curRule();
      show(`🎪 魔法分类秀 · ${set.title}`);

      // 顶部魔法变身维度条（高亮展示同一堆玩具可以按哪些不同方式分！）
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

      // 活态玩具舞台：8 件玩具全部摊开在舞台上，点选任意一只（默认自动选中下一只）再点下方小火车车厢！
      if (!roundDone) {
        const toyWall = document.createElement('div');
        toyWall.className = 'toy-wall' + (shakeWrong ? ' shake' : '');
        for (const item of remaining) {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'toy-chip' + (item.id === selectedId ? ' picked' : '');
          card.innerHTML = `<span class="toy-chip-ico">${item.icon}</span><small>${item.name}</small>`;
          card.onclick = () => {
            selectedId = item.id;
            AUDIO.playSfx('sfx-select', 0.6);
            redraw(false);
          };
          toyWall.append(card);
        }
        stageWrap.append(toyWall);
      } else {
        const winBanner = document.createElement('div');
        winBanner.className = 'sort-spotlight';
        const hasNextRule = ruleIdx + 1 < set.rules.length;
        winBanner.innerHTML = hasNextRule
          ? `<span class="sort-big-ico">🪄</span><b class="sort-big-name">「${rule.label}」全装车啦 +${money(100)}！</b><small style="color:#7c4a21;">同一批玩具，马上变身换种新分法！</small>`
          : `<span class="sort-big-ico">🎉</span><b class="sort-big-name">多维分类大师！奖 ${money(set.reward)}</b>`;
        stageWrap.append(winBanner);
      }

      // 两节彩色魔法小火车车厢（左车厢 vs 右车厢）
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
        carBtn.innerHTML = `
          <span class="sort-crate-title">${meta.icon} ${meta.name}</span>
          <div class="sort-crate-items">${list.length ? list.map((x) => x.icon).join(' ') : '<span style="font-size:13px;opacity:0.9;">🚂 点我装上车</span>'}</div>
          <div class="train-wheels"><i></i><i></i><i></i></div>
        `;
        carBtn.onclick = () => {
          const item = remaining.find((x) => x.id === selectedId) || remaining[0];
          if (!item) return;
          if (checkMultiSort(item, rule, side)) {
            if (side === 'a') carA.push(item);
            else carB.push(item);
            remaining = remaining.filter((x) => x.id !== item.id);
            selectedId = remaining[0]?.id || null;
            AUDIO.playSfx('sfx-coin', 0.78);
            if (remaining.length === 0) {
              roundDone = true;
              const isLast = ruleIdx + 1 >= set.rules.length;
              const reward = isLast ? set.reward : 100;
              save.cash += reward;
              store();
              hud();
              AUDIO.playSfx('sfx-win', 0.9);
              if (isLast) {
                setDone = true;
                AUDIO.playVoice('v-sort-win', { force: true });
              } else {
                AUDIO.playVoice('v-sort-magic-flip', { force: true });
              }
            }
            redraw(false);
          } else {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2500 });
            redraw(true);
          }
        };
        crates.append(carBtn);
      }
      stageWrap.append(crates);
      panel.append(stageWrap);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (roundDone && !setDone) {
        btn(actions, `🪄 魔法变身：${set.rules[ruleIdx + 1].label}！`, () => switchDimension(ruleIdx + 1, false), true);
      } else if (setDone) {
        btn(actions, '🎲 换一组新玩具', openSortGame, true);
      } else {
        btn(actions, '🔊 听分类规则', () => AUDIO.playVoice(rule.voice, { force: true }));
      }
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };

    redraw(false);
  }

  // 🕰️ 魔法钟楼：认时钟小火车（手绘大号木艺表盘，红短时针 + 蓝长分针，认对发 2 元！）
  function openClockGame() {
    stopLoop();
    const round = generateClockRound(clockRoundIdx++);
    let solved = false;
    AUDIO.playVoice('v-clock-open', { force: true });

    const drawClockFace = (cv) => {
      const g = cv.getContext('2d');
      const s = 240;
      cv.width = s * 2; cv.height = s * 2;
      g.setTransform(2, 0, 0, 2, 0, 0);
      const cx = s / 2, cy = s / 2;
      // 胡桃木表框 + 黄铜内圈 + 奶油表盘
      g.beginPath(); g.arc(cx, cy, 112, 0, Math.PI * 2); g.fillStyle = '#965726'; g.fill();
      g.lineWidth = 6; g.strokeStyle = '#4f2a10'; g.stroke();
      g.beginPath(); g.arc(cx, cy, 98, 0, Math.PI * 2); g.fillStyle = '#fffdf6'; g.fill();
      g.lineWidth = 4; g.strokeStyle = '#d6a449'; g.stroke();
      // 12 个刻度与大号数字
      g.font = '900 18px system-ui, "PingFang SC", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        g.fillStyle = i % 3 === 0 ? '#b45309' : '#3f220f';
        g.fillText(String(i), cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
        g.beginPath();
        g.arc(cx + Math.cos(a) * 91, cy + Math.sin(a) * 91, i % 3 === 0 ? 3 : 1.8, 0, Math.PI * 2);
        g.fillStyle = '#8c5223'; g.fill();
      }
      // 蓝色长分针
      const minA = (round.m / 60) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#2563eb'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(minA) * 68, cy + Math.sin(minA) * 68); g.stroke();
      // 红色短时针（随分钟平滑微偏）
      const hrA = (((round.h % 12) + round.m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#dc2626'; g.lineWidth = 8.5;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hrA) * 46, cy + Math.sin(hrA) * 46); g.stroke();
      // 中心黄铜轴
      g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fillStyle = '#ffce44'; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = '#4f2a10'; g.stroke();
    };

    const redraw = (wrongChoice = null) => {
      show('🕰️ 魔法钟楼 · 认时钟小火车', '红色短针是【时针】，蓝色长针是【分针】！现在几点啦？');
      const cv = document.createElement('canvas');
      cv.className = 'clock-canvas';
      drawClockFace(cv);
      panel.append(cv);

      if (solved) {
        const win = document.createElement('p');
        win.innerHTML = `<b class="feed-win-eq">🚂 准点发车！现在是 ${round.answer} · 奖 ${money(round.reward)}</b>`;
        panel.append(win);
      }

      const row = document.createElement('div');
      row.className = 'choice-row';
      for (const opt of round.options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongChoice === opt.digital ? ' shake' : '');
        b.disabled = solved;
        b.innerHTML = `<b>${opt.digital}</b><small>${opt.cn}</small>`;
        b.onclick = () => {
          if (checkClockChoice(round, opt.digital)) {
            solved = true;
            save.cash += round.reward;
            store();
            hud();
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-clock-win', { force: true });
            redraw(null);
          } else {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-clock-wrong', { cooldownMs: 2500 });
            redraw(opt.digital);
          }
        };
        row.append(b);
      }
      panel.append(row);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (solved) btn(actions, '🕰️ 再认一个时间', openClockGame, true);
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(null);
  }

  // 🔭 星空天文台：图形与数字找规律密码（解开星空宝箱奖 2 元 5 角！）
  function openPatternGame() {
    stopLoop();
    const round = generatePatternRound(patternRoundIdx++);
    let solved = false;
    AUDIO.playVoice('v-pattern-open', { force: true });

    const redraw = (wrongVal = null) => {
      show('🔭 星空天文台 · 找规律密码', solved ? `✨ 规律揭秘：${round.hint}` : '看看排列规律，问号里应该填哪一个？');
      const track = document.createElement('div');
      track.className = 'pattern-track';
      for (const tok of round.seq) {
        const tEl = document.createElement('div');
        tEl.className = 'pattern-tile';
        tEl.textContent = tok;
        track.append(tEl);
      }
      const qEl = document.createElement('div');
      qEl.className = 'pattern-tile' + (solved ? '' : ' missing');
      qEl.textContent = solved ? round.answer : '？';
      track.append(qEl);
      panel.append(track);

      if (solved) {
        const win = document.createElement('p');
        win.innerHTML = `<b class="feed-win-eq">🌟 星空密码解锁成功！奖 ${money(round.reward)}</b>`;
        panel.append(win);
      }

      const row = document.createElement('div');
      row.className = 'choice-row';
      for (const ch of round.choices) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'big-choice-btn' + (wrongVal === ch ? ' shake' : '');
        b.disabled = solved;
        b.textContent = ch;
        b.onclick = () => {
          if (checkPatternChoice(round, ch)) {
            solved = true;
            save.cash += round.reward;
            store();
            hud();
            AUDIO.playSfx('sfx-win', 0.9);
            AUDIO.playVoice('v-pattern-win', { force: true });
            redraw(null);
          } else {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-sort-wrong', { cooldownMs: 2500 });
            redraw(ch);
          }
        };
        row.append(b);
      }
      panel.append(row);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (solved) btn(actions, '🔭 下一道星空规律', openPatternGame, true);
      btn(actions, '⬅️ 回乐园', () => open(backFn, -1));
      panel.append(actions);
    };
    redraw(null);
  }

  // 🎼 彩虹音乐厅：6 键彩虹木琴听觉记忆秀（Web Audio 真木琴音阶，跟着弹完奖 3 元！）
  function openMusicGame() {
    stopLoop();
    const round = generateMusicRound(musicRoundIdx++);
    let stepIdx = 0;
    let playingDemo = false;
    let solved = false;
    let litKey = -1;
    let demoTimers = [];

    const clearDemoTimers = () => {
      for (const id of demoTimers) clearTimeout(id);
      demoTimers = [];
    };

    const playDemo = () => {
      clearDemoTimers();
      playingDemo = true;
      stepIdx = 0;
      redraw();
      round.notes.forEach((noteId, i) => {
        demoTimers.push(setTimeout(() => {
          litKey = noteId;
          AUDIO.playNote(MUSIC_NOTES[noteId].freq, 0.45);
          redraw();
        }, 420 + i * 520));
        demoTimers.push(setTimeout(() => {
          litKey = -1;
          if (i === round.notes.length - 1) playingDemo = false;
          redraw();
        }, 420 + i * 520 + 360));
      });
    };

    const redraw = () => {
      show(`🎼 彩虹音乐厅 · ${round.title}`, playingDemo ? '👂 认真听小动物示范弹一遍…' : solved ? `🎉 演奏成功！奖 ${money(round.reward)}` : '🎹 轮到你啦！跟着按彩色木琴键！');

      const prog = document.createElement('div');
      prog.className = 'xylo-progress';
      round.notes.forEach((nid, i) => {
        const dot = document.createElement('span');
        dot.className = 'xylo-dot' + (i < stepIdx ? ' hit' : '');
        dot.textContent = i < stepIdx ? MUSIC_NOTES[nid].num : '♪';
        prog.append(dot);
      });
      panel.append(prog);

      const rack = document.createElement('div');
      rack.className = 'xylo-rack';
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
              save.cash += round.reward;
              store();
              hud();
              AUDIO.playSfx('sfx-win', 0.9);
              AUDIO.playVoice('v-music-win', { force: true });
            }
            redraw();
          } else {
            AUDIO.playSfx('sfx-bounce', 0.55);
            stepIdx = 0;
            redraw();
          }
        };
        rack.append(kb);
      }
      panel.append(rack);

      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      if (solved) {
        btn(actions, '🎼 下一首旋律', () => { clearDemoTimers(); openMusicGame(); }, true);
      } else {
        btn(actions, '🔊 再听一遍示范', playDemo, true);
      }
      btn(actions, '⬅️ 回乐园', () => { clearDemoTimers(); open(backFn, -1); });
      panel.append(actions);
    };

    AUDIO.playVoice('v-music-open', { force: true });
    redraw();
    demoTimers.push(setTimeout(playDemo, 2600));
  }

  // 📖 动物图鉴（8 种小动物收藏墙，显示累计救回数量、最高星级与吐钱能力）
  function openCodex() {
    stopLoop();
    normalizeAllParkAnimals();
    const list = buildAnimalCodex(save.parkAnimals, save.codexCounts);
    const unlocked = list.filter((x) => x.totalRescued > 0).length;
    show(`📖 小动物图鉴 · 已收集 ${unlocked}/8 种`);

    const tip = document.createElement('p');
    tip.className = 'codex-tip';
    tip.textContent = '3只同种可合体升级；满级👑大明星再救同种自动升星，吐出更大面额真钱！';
    panel.append(tip);

    const grid = document.createElement('div');
    grid.className = 'codex-grid';
    for (const item of list) {
      const card = document.createElement('div');
      card.className = 'codex-card' + (item.totalRescued === 0 ? ' locked' : item.maxLv >= 3 ? ' crown' : '');
      const stageBadge = item.maxLv >= 3
        ? `👑 ★${item.maxStars} 大明星`
        : item.maxLv === 2
          ? '⭐ 星星队长'
          : item.maxLv === 1
            ? '🐾 小宝宝'
            : '❓ 待营救';
      const coinNote = item.coinVal > 0 ? `💰 吐 ${money(item.coinVal)}/次` : (item.totalRescued > 0 ? '满级可吐真钱' : '救回后解锁');
      card.innerHTML = `
        <div class="codex-ico">${item.icon}</div>
        <b class="codex-name">${item.name}</b>
        <span class="codex-badge">${stageBadge}</span>
        <small class="codex-count">累计救回 ${item.totalRescued} 只</small>
        <small class="codex-coin">${coinNote}</small>
      `;
      grid.append(card);
    }
    panel.append(grid);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '⬅️ 回乐园', () => open(backFn, -1), true);
    panel.append(actions);
    AUDIO.playSfx('sfx-select', 0.65);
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

    show('🏠 小动物乐园');
    panel.classList.add('park-dialog');
    bubbleRound = null;
    bubbles = [];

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
          open(backFn, -1);
        };
        skinBar.append(sb);
      }
      panel.append(skinBar);
    }

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const dropBtn = btn(actions, '', dropOffAnimals, true);
    dropBtn.id = 'base-drop-btn';
    const evoBtn = btn(actions, '', triggerEvolve, true);
    evoBtn.id = 'base-evolve-btn';
    evoBtn.className = 'evolve-btn';
    btn(actions, '🧺 分零食', openFeedGame);
    btn(actions, '📦 分类箱', openSortGame);
    btn(actions, '🫧 吹泡泡', blowBubbles);
    btn(actions, '📖 图鉴', openCodex);
    btn(actions, '🛒 仓库', () => { stopLoop(); shop(); });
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

  return { open, stopLoop, dropOffAnimals, openFeedGame, openSortGame, openClockGame, openPatternGame, openMusicGame, openCodex, triggerEvolve, blowBubbles };
})();
