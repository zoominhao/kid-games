// 🐾 绘本风「全身走动小动物」矢量渲染引擎（16 种真实全身动物：迈腿行走 + 摇尾巴 + 眨眼 + 自动转向）
// 无大圆圈光环，清爽呈现 5 档专属等级图案 + 数字（🌱1 / ⭐2 / 💎3 / 👑4 / 🌈5）

const PARK_ANIMALS_ART = (() => {
  const INK = '#4f2a10';

  // 16 种动物的全身配色、耳朵、尾巴与特色部位配置
  const SPECIES = {
    '🐰': { body: '#fff7f5', belly: '#fde2e4', ear: 'long',   earIn: '#f9a8d4', tail: 'puff',   nose: '#f472b6', cheek: '#fbcfe8' },
    '🐶': { body: '#e6b17a', belly: '#fef3c7', ear: 'flop',   earCol: '#9a5828', tail: 'wag',   nose: '#3f220f', cheek: '#fca5a5' },
    '🐱': { body: '#fbbf77', belly: '#fff7ed', ear: 'tri',    earIn: '#f9a8d4', tail: 'curl',   nose: '#f472b6', stripes: '#d97706' },
    '🐼': { body: '#ffffff', belly: '#f1f5f9', ear: 'round',  earCol: '#1e293b', legCol: '#1e293b', tail: 'puff', panda: true, nose: '#1e293b' },
    '🦊': { body: '#f97316', belly: '#fff7ed', ear: 'tri',    earIn: '#1e293b', tail: 'bushy',  nose: '#1e293b', cheek: '#fed7aa' },
    '🐻': { body: '#a6652c', belly: '#e9c496', ear: 'round',  earIn: '#e9c496', tail: 'puff',   nose: '#3f220f', cheek: '#fca5a5' },
    '🐨': { body: '#94a3b8', belly: '#f1f5f9', ear: 'koala',  earIn: '#f8fafc', tail: 'none',   nose: '#334155', bigNose: true },
    '🐸': { body: '#4ade80', belly: '#dcfce7', ear: 'frog',   tail: 'none',     nose: '#15803d', cheek: '#fca5a5', frog: true },
    '🐷': { body: '#fbcfe8', belly: '#fdf2f8', ear: 'pig',    earIn: '#f472b6', tail: 'pig',    nose: '#f472b6', pig: true },
    '🐵': { body: '#b45309', belly: '#fde68a', ear: 'monkey', earIn: '#fde68a', tail: 'curl',   nose: '#4f2a10', faceMask: '#fde68a' },
    '🐯': { body: '#fb923c', belly: '#fef3c7', ear: 'round',  earIn: '#fef3c7', tail: 'wag',    nose: '#3f220f', stripes: '#1e293b' },
    '🦄': { body: '#fff7fb', belly: '#fce7f3', ear: 'tri',    earIn: '#f472b6', tail: 'rainbow', nose: '#f472b6', unicorn: true },
    '🐧': { body: '#1e293b', belly: '#ffffff', ear: 'none',   tail: 'stub',     nose: '#f59e0b', penguin: true },
    '🦁': { body: '#f59e0b', belly: '#fef3c7', ear: 'round',  earIn: '#d97706', tail: 'lion',   nose: '#7c2d12', lion: true },
    '🦒': { body: '#fcd34d', belly: '#fef9c3', ear: 'giraffe', tail: 'wag',     nose: '#7c2d12', giraffe: true },
    '🦆': { body: '#fde047', belly: '#fef9c3', ear: 'none',   tail: 'stub',     nose: '#f97316', duck: true },
  };

  // 5 档专属等级图案 + 数字（无圆圈，干净绘本风）
  const TIER_META = [
    null,
    { sym: '🌱', num: '1', col: '#16a34a', bg: '#f0fdf4', edge: '#16a34a' },
    { sym: '⭐', num: '2', col: '#b45309', bg: '#fefce8', edge: '#f59e0b' },
    { sym: '💎', num: '3', col: '#0369a1', bg: '#f0f9ff', edge: '#0ea5e9' },
    { sym: '👑', num: '4', col: '#9a3412', bg: '#fffbeb', edge: '#eab308' },
    { sym: '🌈', num: '5', col: '#6d28d9', bg: '#faf5ff', edge: '#a855f7' },
  ];

  // 5 档精致比例（严格落在 28 → 38 对应的优雅视觉体量：0.86 → 1.18 倍）
  const TIER_SCALE = [0.86, 0.86, 0.94, 1.02, 1.10, 1.18];

  function ell(ctx, x, y, rx, ry, fill, stroke = INK, lw = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function drawFullBodyAnimal(ctx, s, nowSec, opts = {}) {
    const lv = Math.max(1, Math.min(5, Math.floor(s.lv || 1)));
    const sp = SPECIES[s.icon] || SPECIES['🐰'];
    const isSwim = s.activity?.kind === 'swim';
    const isBeach = s.activity?.kind === 'beach';
    const walking = !isSwim && !isBeach && (s.wait || 0) <= 0;
    const pop = (s.evolvePop || 0) > 0 ? (1 + Math.sin(s.evolvePop * Math.PI) * 0.22) : 1;
    const sc = TIER_SCALE[lv] * pop;
    const dir = s.dir === -1 ? -1 : 1;

    const stride = walking ? Math.sin(nowSec * 12 + s.phase) : 0;
    const walkBob = isSwim
      ? Math.sin(nowSec * 5 + s.phase) * 3
      : walking
        ? Math.abs(stride) * 3.5
        : Math.sin(nowSec * 3.2 + s.phase) * 1.2;
    const joyHop = (s.hop || 0) > 0 ? Math.sin(Math.min(1, s.hop / 0.65) * Math.PI) * 24 : 0;
    const baseY = s.y - walkBob - joyHop;

    // 1. 地面投影 / 沙滩躺巾 / 游泳救生圈
    if (isBeach) {
      rRect(ctx, s.x - 28, s.y - 4, 56, 26, 8, '#ff85c0', INK, 2);
      rRect(ctx, s.x - 24, s.y + 4, 48, 7, 2, '#fffdf5');
    } else if (isSwim) {
      const rip = 22 + ((nowSec * 18 + s.phase * 10) % 14);
      circ(ctx, s.x, s.y + 8, rip, '#0000', 'rgba(255,255,255,0.65)', 2);
    } else {
      ctx.fillStyle = 'rgba(28, 62, 48, 0.22)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 16 * sc, 18 * sc, 6.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 仅在「正牵着手」时给脚下画一圈柔和引导虚线（平时完全不画大圆圈！）
    if (opts.isLed) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 16 * sc, 24 * sc, 10 * sc, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffdf49';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 2. 全身动物主体（自动朝向行走方向 dir）
    ctx.save();
    ctx.translate(s.x, baseY);
    ctx.scale(dir * sc, sc);

    const legCol = sp.legCol || sp.body;
    const tailWag = Math.sin(nowSec * (walking ? 11 : 5) + s.phase);

    // 2a. 尾巴（在身体后方摇摆！）
    if (sp.tail === 'puff') {
      circ(ctx, -16, 4 + tailWag * 1.5, 5.5, '#ffffff', INK, 1.8);
    } else if (sp.tail === 'bushy') {
      ctx.save(); ctx.translate(-15, 4); ctx.rotate(-0.45 + tailWag * 0.22);
      ell(ctx, -8, -3, 11, 5.5, '#f97316', INK, 1.8);
      ell(ctx, -15, -4, 4.5, 3.8, '#fff7ed', '', 0);
      ctx.restore();
    } else if (sp.tail === 'wag' || sp.tail === 'lion') {
      ctx.save(); ctx.translate(-15, 3); ctx.rotate(-0.5 + tailWag * 0.35);
      ctx.strokeStyle = sp.earCol || sp.body; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, -7); ctx.stroke();
      if (sp.tail === 'lion') circ(ctx, -11, -8, 4.5, '#9a3412', INK, 1.5);
      ctx.restore();
    } else if (sp.tail === 'curl') {
      ctx.strokeStyle = sp.body; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, 5); ctx.bezierCurveTo(-24, 2, -24, -10 + tailWag * 3, -17, -10 + tailWag * 2); ctx.stroke();
    } else if (sp.tail === 'pig') {
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(-18, 4 + tailWag * 2, 4, 0, Math.PI * 1.6); ctx.stroke();
    } else if (sp.tail === 'rainbow') {
      const rCols = ['#ef4444', '#fbbf24', '#38bdf8', '#a855f7'];
      rCols.forEach((rc, i) => {
        ctx.strokeStyle = rc; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, 1 + i * 2); ctx.quadraticCurveTo(-24, 3 + tailWag * 3 + i * 2, -26, 9 + i); ctx.stroke();
      });
    }

    // 2b. 4/5 阶精致贴身小翅膀 & 3~5 阶小披风（长在动物背上，绝非外框圆圈！）
    if (lv >= 3 && !isSwim) {
      const flap = Math.sin(nowSec * 8 + s.phase) * 2;
      ctx.fillStyle = lv === 5 ? '#9333ea' : lv === 4 ? '#0284c7' : '#dc2626';
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -4); ctx.lineTo(-19, 8 + flap); ctx.quadraticCurveTo(-10, 14, 2, 7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (lv >= 4 && !isSwim) {
      const wf = Math.sin(nowSec * 11 + s.phase) * 0.32;
      const wFill = lv === 5 ? `hsl(${(nowSec * 130) % 360}, 95%, 74%)` : '#e0f2fe';
      const wEdge = lv === 5 ? '#f59e0b' : '#38bdf8';
      ctx.save(); ctx.translate(-4, -3); ctx.rotate(-0.45 + wf);
      ell(ctx, -7, -6, 10, 5, wFill, wEdge, 1.6);
      ctx.restore();
    }

    // 2c. 后腿（随走路交替摆动！）
    if (!isSwim) {
      const l1 = stride * 5, l2 = -stride * 5;
      if (sp.penguin || sp.duck) {
        ell(ctx, -5 + l1 * 0.6, 14, 5, 3, '#f97316', INK, 1.6);
        ell(ctx, 5 + l2 * 0.6, 14, 5, 3, '#f97316', INK, 1.6);
      } else {
        rRect(ctx, -12 + l2, 7, 6.5, 11, 3, legCol, INK, 1.8);
        rRect(ctx, 4 + l1, 7, 6.5, 11, 3, legCol, INK, 1.8);
      }
    }

    // 2d. 圆润小动物躯干 + 柔软肚皮
    if (sp.penguin) {
      ell(ctx, 0, 1, 13, 15, sp.body, INK, 2.2);
      ell(ctx, 2, 3, 8.5, 11, sp.belly, '', 0);
      // 企鹅摇摆小鳍
      ctx.save(); ctx.translate(-8, 0); ctx.rotate(0.3 + stride * 0.25);
      ell(ctx, -3, 3, 4, 8, '#1e293b', INK, 1.6);
      ctx.restore();
    } else if (sp.giraffe) {
      ell(ctx, -2, 4, 15, 10, sp.body, INK, 2.1);
      // 长颈鹿特色长脖子 + 棕色斑点
      rRect(ctx, 4, -18, 8, 20, 4, sp.body, INK, 2);
      circ(ctx, -5, 2, 2.8, '#b45309'); circ(ctx, 2, 5, 2.4, '#b45309'); circ(ctx, 8, -8, 2.2, '#b45309');
    } else {
      ell(ctx, -1, 4, 16, 11, sp.body, INK, 2.1);
      ell(ctx, 1, 6.5, 10.5, 6.5, sp.belly, '', 0);
      if (sp.stripes) {
        ctx.strokeStyle = sp.stripes; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-4, 0); ctx.moveTo(0, -6); ctx.lineTo(1, -1); ctx.stroke();
      }
    }

    // 2e. 前腿（交替迈步！）
    if (!isSwim && !sp.penguin && !sp.duck) {
      const l1 = stride * 5, l2 = -stride * 5;
      rRect(ctx, -7 + l1, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
      rRect(ctx, 8 + l2, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
    }

    // Lv.2 冰蓝星空小领巾（围在脖子上）
    if (lv === 2 && !isSwim) {
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(2, -1); ctx.lineTo(12, 3); ctx.lineTo(6, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // 2f. 可爱头部 + 品种特征耳朵/鬃毛/独角/眨眼表情
    const hx = sp.penguin ? 1 : sp.giraffe ? 9 : 11;
    const hy = sp.penguin ? -10 : sp.giraffe ? -20 : -7;
    const hr = sp.penguin ? 10.5 : sp.giraffe ? 9.5 : 11.5;

    if (sp.lion) {
      // 小狮子一圈蓬松金棕鬃毛
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        circ(ctx, hx + Math.cos(a) * 11, hy + Math.sin(a) * 11, 5.2, '#b45309', INK, 1.4);
      }
    }

    // 耳朵
    if (sp.ear === 'long') {
      ell(ctx, hx - 4, hy - 15, 3.8, 9.5, sp.body, INK, 1.8);
      ell(ctx, hx - 4, hy - 15, 1.8, 6.2, sp.earIn, '', 0);
      ell(ctx, hx + 3, hy - 14, 3.8, 9, sp.body, INK, 1.8);
      ell(ctx, hx + 3, hy - 14, 1.8, 5.8, sp.earIn, '', 0);
    } else if (sp.ear === 'tri') {
      for (const ox of [-6, 4]) {
        ctx.fillStyle = sp.body; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hx + ox - 4, hy - 6); ctx.lineTo(hx + ox, hy - 16); ctx.lineTo(hx + ox + 5, hy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (sp.ear === 'flop') {
      ell(ctx, hx - 8, hy - 1, 4.5, 8.5, sp.earCol, INK, 1.8);
    } else if (sp.ear === 'round' || sp.ear === 'koala' || sp.ear === 'monkey') {
      const er = sp.ear === 'koala' ? 6.2 : 4.5;
      circ(ctx, hx - 8, hy - 8, er, sp.earCol || sp.body, INK, 1.8);
      circ(ctx, hx + 6, hy - 8, er, sp.earCol || sp.body, INK, 1.8);
      if (sp.earIn) { circ(ctx, hx - 8, hy - 8, er * 0.55, sp.earIn); circ(ctx, hx + 6, hy - 8, er * 0.55, sp.earIn); }
    } else if (sp.ear === 'pig') {
      ell(ctx, hx - 7, hy - 9, 4.5, 3.5, sp.body, INK, 1.7);
      ell(ctx, hx + 5, hy - 9, 4.5, 3.5, sp.body, INK, 1.7);
    } else if (sp.ear === 'giraffe') {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hx - 3, hy - 8); ctx.lineTo(hx - 4, hy - 15); ctx.moveTo(hx + 3, hy - 8); ctx.lineTo(hx + 4, hy - 15); ctx.stroke();
      circ(ctx, hx - 4, hy - 16, 2.2, '#7c2d12'); circ(ctx, hx + 4, hy - 16, 2.2, '#7c2d12');
    }

    // 头球
    circ(ctx, hx, hy, hr, sp.body, INK, 2.1);
    if (sp.faceMask) ell(ctx, hx + 2, hy + 1, 8, 7.5, sp.faceMask, '', 0);
    if (sp.unicorn) {
      // 独角兽闪耀彩虹角！
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#db2777'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx + 2, hy - 9); ctx.lineTo(hx + 11, hy - 21); ctx.lineTo(hx + 8, hy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (sp.frog) {
      circ(ctx, hx - 4, hy - 9, 4.6, '#4ade80', INK, 1.8);
      circ(ctx, hx + 5, hy - 9, 4.6, '#4ade80', INK, 1.8);
      circ(ctx, hx - 4, hy - 9, 2.4, '#fff'); circ(ctx, hx + 5, hy - 9, 2.4, '#fff');
      circ(ctx, hx - 3.5, hy - 9, 1.3, '#0f172a'); circ(ctx, hx + 5.5, hy - 9, 1.3, '#0f172a');
    } else {
      // 熊猫黑眼圈 + 会眨眼的灵动豆豆眼
      const blink = Math.sin(nowSec * 1.9 + s.phase * 3) > 0.96;
      if (sp.panda) {
        ell(ctx, hx - 1, hy - 1, 3.6, 4.4, '#1e293b', '', 0);
        ell(ctx, hx + 6.5, hy - 1, 3.2, 4.2, '#1e293b', '', 0);
      }
      if (blink) {
        ctx.strokeStyle = sp.panda ? '#fff' : '#1e293b'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hx - 2, hy - 1); ctx.lineTo(hx + 1, hy - 1); ctx.moveTo(hx + 5, hy - 1); ctx.lineTo(hx + 8, hy - 1); ctx.stroke();
      } else {
        circ(ctx, hx - 0.5, hy - 1.2, 2.1, sp.panda ? '#fff' : '#1e293b');
        circ(ctx, hx + 6.2, hy - 1.2, 2.1, sp.panda ? '#fff' : '#1e293b');
        circ(ctx, hx + 0.1, hy - 2, 0.8, '#fff');
        circ(ctx, hx + 6.8, hy - 2, 0.8, '#fff');
      }
    }

    // 嘴巴/鼻子/腮红
    if (sp.pig) {
      ell(ctx, hx + 5, hy + 3, 5.2, 3.8, '#f472b6', INK, 1.5);
      circ(ctx, hx + 3.5, hy + 3, 1.1, '#7c2d12'); circ(ctx, hx + 6.5, hy + 3, 1.1, '#7c2d12');
    } else if (sp.penguin || sp.duck) {
      ctx.fillStyle = '#f97316'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx + 6, hy + 1); ctx.lineTo(hx + 14, hy + 3.5); ctx.lineTo(hx + 6, hy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sp.bigNose) {
      ell(ctx, hx + 4, hy + 2, 3.2, 4.4, sp.nose, '', 0);
    } else {
      circ(ctx, hx + 4.5, hy + 2.2, 2.1, sp.nose);
    }
    if (sp.cheek) circ(ctx, hx - 4, hy + 3, 2.4, sp.cheek);

    // 宠物穿戴的帽子 / 沙滩墨镜
    if (isBeach) {
      txt(ctx, '🕶️', hx + 3, hy - 1, 13, '#fff', '');
    } else if (s.hat) {
      const hY = (s.hat === '🕶️' || s.hat === '🧣' || s.hat === '🦸') ? hy + 2 : hy - 14;
      txt(ctx, s.hat, hx, hY, 14, '#fff', '');
    }

    // 游泳时的救生圈套在腰间
    if (isSwim) {
      ell(ctx, 0, 7, 19, 8, '#ff6b81', INK, 2);
      ell(ctx, 0, 7, 11, 4, '#48b8d6', '#ffce44', 2);
    }
    ctx.restore();

    // 3. 头顶清爽「5 档专属图案 + 数字」（绝对不画大圆圈！）
    const tm = TIER_META[lv];
    const badgeY = baseY - (sp.giraffe ? 42 : 30) * sc;
    rRect(ctx, s.x - 19, badgeY - 9, 38, 18, 9, tm.bg, tm.edge, 1.8);
    txt(ctx, `${tm.sym}${tm.num}`, s.x, badgeY + 0.5, 11.5, tm.col, '');
  }

  return { drawFullBodyAnimal, SPECIES, TIER_META };
})();
