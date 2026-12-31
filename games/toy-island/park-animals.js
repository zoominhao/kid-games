// 🐾 绘本风「全身走动小动物」矢量渲染引擎（16 种全身动物 × 6 大活态动作：walk / wave / swim / sleep / eat / cheer）
// 无大圆圈光环，清爽呈现 5 档专属等级图案 + 数字（🌱1 / ⭐2 / 💎3 / 👑4 / 🌈5）

const PARK_ANIMALS_ART = (() => {
  const INK = '#4f2a10';

  const SPECIES = {
    '🐰': { body: '#fff7f5', belly: '#fde2e4', ear: 'long',    earIn: '#f9a8d4', tail: 'puff',    nose: '#f472b6', cheek: '#fbcfe8', gait: 'hop',    fav: '🥕' },
    '🐶': { body: '#e6b17a', belly: '#fef3c7', ear: 'flop',    earCol: '#9a5828', tail: 'wag',    nose: '#3f220f', cheek: '#fca5a5', gait: 'walk',   fav: '🍪' },
    '🐱': { body: '#fbbf77', belly: '#fff7ed', ear: 'tri',     earIn: '#f9a8d4', tail: 'curl',    nose: '#f472b6', stripes: '#d97706', gait: 'walk', fav: '🐟' },
    '🐼': { body: '#ffffff', belly: '#f1f5f9', ear: 'round',   earCol: '#1e293b', legCol: '#1e293b', tail: 'puff', panda: true, nose: '#1e293b', gait: 'walk', fav: '🎋' },
    '🦊': { body: '#f97316', belly: '#fff7ed', ear: 'tri',     earIn: '#1e293b', tail: 'bushy',   nose: '#1e293b', cheek: '#fed7aa', gait: 'walk', fav: '🍓' },
    '🐻': { body: '#a6652c', belly: '#e9c496', ear: 'round',   earIn: '#e9c496', tail: 'puff',    nose: '#3f220f', cheek: '#fca5a5', gait: 'walk', fav: '🍯' },
    '🐨': { body: '#94a3b8', belly: '#f1f5f9', ear: 'koala',   earIn: '#f8fafc', tail: 'none',    nose: '#334155', bigNose: true, gait: 'walk', fav: '🍃' },
    '🐸': { body: '#4ade80', belly: '#dcfce7', ear: 'frog',    tail: 'none',     nose: '#15803d', cheek: '#fca5a5', frog: true, gait: 'hop', fav: '🍉' },
    '🐷': { body: '#fbcfe8', belly: '#fdf2f8', ear: 'pig',     earIn: '#f472b6', tail: 'pig',     nose: '#f472b6', pig: true, gait: 'walk', fav: '🍎' },
    '🐵': { body: '#b45309', belly: '#fde68a', ear: 'monkey',  earIn: '#fde68a', tail: 'curl',    nose: '#4f2a10', faceMask: '#fde68a', gait: 'hop', fav: '🍌' },
    '🐯': { body: '#fb923c', belly: '#fef3c7', ear: 'round',   earIn: '#fef3c7', tail: 'wag',     nose: '#3f220f', stripes: '#1e293b', gait: 'walk', fav: '🍩' },
    '🦄': { body: '#fff7fb', belly: '#fce7f3', ear: 'tri',     earIn: '#f472b6', tail: 'rainbow', nose: '#f472b6', unicorn: true, gait: 'walk', fav: '🧁' },
    '🐧': { body: '#1e293b', belly: '#ffffff', ear: 'none',    tail: 'stub',     nose: '#f59e0b', penguin: true, gait: 'waddle', fav: '🐟' },
    '🦁': { body: '#f59e0b', belly: '#fef3c7', ear: 'round',   earIn: '#d97706', tail: 'lion',    nose: '#7c2d12', lion: true, gait: 'walk', fav: '🍗' },
    '🦒': { body: '#fcd34d', belly: '#fef9c3', ear: 'giraffe', tail: 'wag',      nose: '#7c2d12', giraffe: true, gait: 'walk', fav: '🍃' },
    '🦆': { body: '#fde047', belly: '#fef9c3', ear: 'none',    tail: 'stub',     nose: '#f97316', duck: true, gait: 'waddle', fav: '🍓' },
    '🐲': { body: '#22c55e', belly: '#fef08a', ear: 'dragon',  tail: 'dragon',   nose: '#15803d', cheek: '#fca5a5', dragon: true, gait: 'walk', fav: '🍎' },
    '🐥': { body: '#fde047', belly: '#fef9c3', ear: 'chick',   tail: 'stub',     nose: '#f97316', chick: true, gait: 'waddle', fav: '🌽' },
    '🐘': { body: '#94a3b8', belly: '#e2e8f0', ear: 'elephant', tail: 'wag',     nose: '#64748b', elephant: true, gait: 'walk', fav: '🍌' },
    '🦉': { body: '#9a5828', belly: '#fef3c7', ear: 'owl',     tail: 'stub',     nose: '#f59e0b', owl: true, gait: 'waddle', fav: '🍓' },
    '🦌': { body: '#d97706', belly: '#fef3c7', ear: 'deer',    tail: 'puff',     nose: '#3f220f', deer: true, gait: 'hop', fav: '🥕' },
    '🐭': { body: '#facc15', belly: '#fef9c3', ear: 'koala',   earIn: '#fda4af', tail: 'curl',     nose: '#f43f5e', cheek: '#fca5a5', mouse: true, gait: 'hop', fav: '🧀' },
    '🐑': { body: '#fffdf8', belly: '#f1f5f9', ear: 'flop',    earCol: '#fbcfe8', tail: 'puff',     nose: '#f472b6', cheek: '#fbcfe8', sheep: true, gait: 'walk', fav: '🍀' },
    '🐢': { body: '#4ade80', belly: '#dcfce7', ear: 'none',    tail: 'stub',     nose: '#15803d', cheek: '#fca5a5', turtle: true, gait: 'waddle', fav: '🍓' },
  };

  const TIER_META = [
    null,
    { sym: '🌱', num: '1', col: '#16a34a', bg: '#f0fdf4', edge: '#16a34a' },
    { sym: '⭐', num: '2', col: '#b45309', bg: '#fefce8', edge: '#f59e0b' },
    { sym: '💎', num: '3', col: '#0369a1', bg: '#f0f9ff', edge: '#0ea5e9' },
    { sym: '👑', num: '4', col: '#9a3412', bg: '#fffbeb', edge: '#eab308' },
    { sym: '🌈', num: '5', col: '#6d28d9', bg: '#faf5ff', edge: '#a855f7' },
  ];

  // 5 档精致比例（对应 28 → 38px 协调视觉体量）
  const TIER_SCALE = [0.86, 0.86, 0.94, 1.02, 1.10, 1.18];

  function ell(ctx, x, y, rx, ry, fill, stroke = INK, lw = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function resolvePose(s) {
    if (s.activity?.kind === 'swim' || s.pose === 'swim') return 'swim';
    if (s.activity?.kind === 'beach' || s.pose === 'sleep') return 'sleep';
    if (s.pose === 'wave') return 'wave';
    if (s.pose === 'eat') return 'eat';
    if (s.pose === 'cheer' || (s.hop || 0) > 0.32) return 'cheer';
    if ((s.wait || 0) <= 0 || s.pose === 'walk') return 'walk';
    return 'idle';
  }

  // 😊 表情大头模式（6 大动态微表情：happy眨眼 / laugh月牙大笑 / sleep吹呼噜泡 / yummy吐舌馋嘴 / starry金星眼 / wow惊喜圆眼）
  function resolveHeadMood(s, opts = {}) {
    if (opts.mood) return opts.mood;
    if (s.demoMood) return s.demoMood;
    const pose = resolvePose(s);
    if (pose === 'sleep') return 'sleep';
    if (pose === 'eat') return 'yummy';
    if (opts.isLed || s.activity?.kind === 'ferry') return 'starry';
    if (pose === 'swim' || (s.hop || 0) > 0.36) return 'wow';
    if (pose === 'wave' || pose === 'cheer') return 'laugh';
    return 'happy';
  }

  function drawHeadOnlyAnimal(ctx, s, nowSec, opts = {}) {
    const lv = Math.max(1, Math.min(5, Math.floor(s.lv || 1)));
    const sp = SPECIES[s.icon] || SPECIES['🐰'];
    const pose = resolvePose(s);
    const mood = resolveHeadMood(s, opts);
    const isSleep = mood === 'sleep';
    const isSwim = pose === 'swim';
    const isWalk = pose === 'walk';

    const pop = (s.evolvePop || 0) > 0 ? (1 + Math.sin(s.evolvePop * Math.PI) * 0.22) : 1;
    const sc = TIER_SCALE[lv] * pop;
    const bounce = isWalk ? Math.abs(Math.sin(nowSec * 9 + s.phase)) * 6 : (mood === 'laugh' ? Math.abs(Math.sin(nowSec * 10 + s.phase)) * 12 : Math.sin(nowSec * 3.5 + s.phase) * 1.8);
    const tilt = isWalk ? Math.sin(nowSec * 9 + s.phase) * 0.09 : (mood === 'yummy' ? Math.sin(nowSec * 8 + s.phase) * 0.1 : 0);
    const baseY = s.y - bounce + (isSleep ? 5 : 0);

    // 地面影子 / 游泳水波纹
    if (isSwim) {
      ell(ctx, s.x, s.y + 8, 22 * sc, 9 * sc, 'rgba(186, 230, 253, 0.5)', '#bae6fd', 1.8);
    } else {
      ell(ctx, s.x, s.y + 15 * sc, 15 * sc, 5.5 * sc, 'rgba(36, 78, 71, 0.24)', '', 0);
    }
    if (opts.isLed) {
      ctx.save(); ctx.setLineDash([5, 4]);
      ell(ctx, s.x, s.y + 10 * sc, 22 * sc, 9 * sc, 'rgba(255, 223, 73, 0.18)', '#ffdf49', 2.4);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(s.x, baseY - 2 * sc);
    ctx.scale(sc, sc);
    ctx.rotate(tilt);

    // 背后的高阶翅膀/光环装扮（🪽 天使翼 / 🦋 蝴蝶仙子翅 / 🌈 彩虹幸运环）
    if (s.hat === '🪽' || s.hat === '🦋' || s.hat === '🌈') {
      const fl = Math.sin(nowSec * 10 + s.phase) * 3;
      if (s.hat === '🌈') {
        ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, -14, 18, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, -14, 15, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, -14, 12, Math.PI, 0); ctx.stroke();
      } else {
        const wCol = s.hat === '🦋' ? '#f472b6' : '#fffdf5';
        ell(ctx, -18, -2 + fl, 8, 11, wCol, INK, 1.8);
        ell(ctx, 18, -2 + fl, 8, 11, wCol, INK, 1.8);
      }
    }

    // 狮子鬃毛
    if (sp.lion) {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        circ(ctx, Math.cos(a) * 16, Math.sin(a) * 16, 6.5, '#b45309', INK, 1.6);
      }
    }

    // 16 物种标志性耳朵 / 鹿角 / 龙角 / 鸡冠
    if (sp.ear === 'long') {
      ell(ctx, -7, -21, 5, 13, sp.body, INK, 2); ell(ctx, -7, -21, 2.4, 8.5, sp.earIn, '', 0);
      ell(ctx, 7, -21, 5, 13, sp.body, INK, 2);  ell(ctx, 7, -21, 2.4, 8.5, sp.earIn, '', 0);
    } else if (sp.ear === 'tri') {
      for (const ox of [-9, 9]) {
        ctx.fillStyle = sp.body; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ox - 6, -9); ctx.lineTo(ox * 1.15, -23); ctx.lineTo(ox + 6, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (sp.ear === 'flop') {
      ell(ctx, -16, 1, 6, 11, sp.earCol, INK, 2);
      ell(ctx, 16, 1, 6, 11, sp.earCol, INK, 2);
    } else if (sp.ear === 'round' || sp.ear === 'koala' || sp.ear === 'monkey') {
      const er = sp.ear === 'koala' ? 8.5 : 6.5;
      circ(ctx, -13, -12, er, sp.earCol || sp.body, INK, 2);
      circ(ctx, 13, -12, er, sp.earCol || sp.body, INK, 2);
      if (sp.earIn) { circ(ctx, -13, -12, er * 0.52, sp.earIn); circ(ctx, 13, -12, er * 0.52, sp.earIn); }
    } else if (sp.ear === 'pig') {
      ell(ctx, -11, -13, 6, 4.5, sp.body, INK, 1.9); ell(ctx, 11, -13, 6, 4.5, sp.body, INK, 1.9);
    } else if (sp.ear === 'giraffe') {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-8, -22); ctx.moveTo(6, -12); ctx.lineTo(8, -22); ctx.stroke();
      circ(ctx, -8, -23, 3, '#7c2d12'); circ(ctx, 8, -23, 3, '#7c2d12');
    } else if (sp.ear === 'elephant') {
      ell(ctx, -19, 0, 9.5, 13, '#cbd5e1', INK, 2); ell(ctx, -19, 0, 5.2, 8, '#f9a8d4', '', 0);
      ell(ctx, 19, 0, 9.5, 13, '#cbd5e1', INK, 2);  ell(ctx, 19, 0, 5.2, 8, '#f9a8d4', '', 0);
    } else if (sp.ear === 'dragon') {
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-7, -12); ctx.lineTo(-12, -23); ctx.moveTo(7, -12); ctx.lineTo(12, -23); ctx.stroke();
    } else if (sp.ear === 'deer') {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -12); ctx.lineTo(-11, -24); ctx.moveTo(-8, -19); ctx.lineTo(-15, -21);
      ctx.moveTo(6, -12);  ctx.lineTo(11, -24);  ctx.moveTo(8, -19);  ctx.lineTo(15, -21);
      ctx.stroke();
    } else if (sp.ear === 'owl') {
      for (const ox of [-10, 10]) {
        ctx.fillStyle = '#7c4a21'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(ox - 4, -10); ctx.lineTo(ox, -20); ctx.lineTo(ox + 4, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (sp.ear === 'chick') {
      circ(ctx, -2, -16, 4, '#ef4444', INK, 1.5); circ(ctx, 4, -17, 4.2, '#ef4444', INK, 1.5);
    }

    // 圆润 Q 弹大头主体
    const hr = 16.5;
    circ(ctx, 0, 0, hr, sp.body, INK, 2.4);
    if (sp.faceMask) ell(ctx, 0, 3, 12, 10.5, sp.faceMask, '', 0);
    if (sp.stripes) {
      ctx.strokeStyle = sp.stripes; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-5, -14); ctx.lineTo(-3, -8); ctx.moveTo(0, -15); ctx.lineTo(0, -8); ctx.moveTo(5, -14); ctx.lineTo(3, -8); ctx.stroke();
    }
    if (sp.unicorn) {
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#db2777'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-3, -13); ctx.lineTo(0, -27); ctx.lineTo(4, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (sp.panda) {
      ell(ctx, -6.5, -2, 5.2, 6, '#1e293b', '', 0);
      ell(ctx, 6.5, -2, 5.2, 6, '#1e293b', '', 0);
    }

    // 粉嫩腮红
    const cheekCol = sp.cheek || '#fda4af88';
    circ(ctx, -10.5, 4, 3.6, cheekCol);
    circ(ctx, 10.5, 4, 3.6, cheekCol);

    // === 6 种超丰富动态微表情眼睛 + 嘴巴！ ===
    const eyeInk = sp.panda ? '#fff' : '#1e293b';
    const blink = Math.sin(nowSec * 2.1 + s.phase * 3) > 0.96;
    if (mood === 'sleep') {
      // 😴 甜甜闭眼 + 伸缩透明呼噜泡泡！
      ctx.strokeStyle = eyeInk; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-6, -1.5, 3.6, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -1.5, 3.6, 0.15, Math.PI - 0.15);
      ctx.stroke();
      // 小圆嘴 + 随呼吸变大的透明鼻涕泡
      circ(ctx, 0, 6.5, 2.2, '#f472b6');
      const br = 4.2 + Math.sin(nowSec * 3.2 + s.phase) * 2.6;
      circ(ctx, 4.5, 7, br, 'rgba(186, 230, 253, 0.65)', '#38bdf8', 1.4);
      circ(ctx, 3.2, 5.5, br * 0.28, '#fff');
    } else if (mood === 'laugh') {
      // 😆 弯弯月牙大笑眼 + 开心张嘴大笑！
      ctx.strokeStyle = eyeInk; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-6, -1, 3.8, Math.PI + 0.2, -0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, -1, 3.8, Math.PI + 0.2, -0.2); ctx.stroke();
      ctx.fillStyle = '#fb7185'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 4.5, 5.2, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (mood === 'starry') {
      // 😍 旋转金色星星闪闪眼！
      for (const ex of [-6, 6]) {
        ctx.save(); ctx.translate(ex, -2); ctx.rotate(nowSec * 2.5);
        txt(ctx, '★', 0, 0.5, 11, '#facc15', '#b45309');
        ctx.restore();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 5, 4.2, 0.15, Math.PI - 0.15); ctx.stroke();
    } else if (mood === 'yummy') {
      // 😋 俏皮眨一只眼 + 晃动吐出粉红小舌头！
      circ(ctx, -6, -2, 3.0, eyeInk); circ(ctx, -7, -3.2, 1.1, '#fff');
      ctx.strokeStyle = eyeInk; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(6, -1, 3.5, Math.PI + 0.2, -0.2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 4.5, 4.5, 0.1, Math.PI - 0.1); ctx.stroke();
      const tw = Math.sin(nowSec * 12) * 1.4;
      ell(ctx, 2 + tw, 9.2, 3.2, 4.2, '#fb7185', '#be123c', 1.3);
    } else if (mood === 'wow') {
      // 😮 亮晶晶大圆惊喜眼 + 可爱 O 型嘴！
      for (const ex of [-6, 6]) {
        circ(ctx, ex, -2.5, 3.9, eyeInk);
        circ(ctx, ex - 1.2, -3.8, 1.5, '#fff');
        circ(ctx, ex + 1.2, -1.2, 0.8, '#fff');
      }
      ell(ctx, 0, 7.2, 3.2, 4.0, '#fb7185', INK, 1.6);
    } else {
      // 😊 乖巧自然眨眼 + 温柔微笑
      if (blink) {
        ctx.strokeStyle = eyeInk; ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(-8.5, -2); ctx.lineTo(-3.5, -2); ctx.moveTo(3.5, -2); ctx.lineTo(8.5, -2); ctx.stroke();
      } else {
        for (const ex of [-6, 6]) {
          circ(ctx, ex, -2, 3.1, eyeInk);
          circ(ctx, ex - 1, -3.2, 1.2, '#fff');
        }
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-2.2, 5.2, 2.5, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(2.2, 5.2, 2.5, 0.1, Math.PI - 0.1); ctx.stroke();
    }

    // 鼻子 / 鸟喙 / 猪鼻 / 象鼻
    if (sp.pig) {
      ell(ctx, 0, 3.5, 5.4, 3.8, '#f472b6', INK, 1.5);
      circ(ctx, -1.8, 3.5, 1, '#9d174d'); circ(ctx, 1.8, 3.5, 1, '#9d174d');
    } else if (sp.duck || sp.penguin || sp.chick || sp.owl) {
      ell(ctx, 0, 3.5, 5, 3, '#f59e0b', INK, 1.5);
    } else if (sp.elephant) {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(8, 12, 3, 16); ctx.stroke();
    } else if (mood !== 'wow') {
      circ(ctx, 0, 2.4, sp.bigNose ? 3.8 : 2.3, sp.nose || INK);
    }

    // 宠物帽子（含 6 款全新梦幻装扮！）
    if (s.hat && s.hat !== '🪽' && s.hat !== '🦋' && s.hat !== '🌈') {
      const hY = (s.hat === '🕶️' || s.hat === '🧣' || s.hat === '🦸') ? 2 : -18;
      txt(ctx, s.hat, 0, hY, 16, '#fff', '');
    }
    if (isSwim) {
      ell(ctx, 0, 12, 20, 7, '#ff6b81', INK, 2);
    }
    ctx.restore();

    // 浮动小表情图标（💤 / ❤️ / 🍓 / ✨）
    if (isSleep) {
      const zp = (nowSec * 0.7 + s.phase) % 1;
      ctx.globalAlpha = 1 - zp;
      txt(ctx, '💤', s.x + 16 + zp * 8, baseY - 12 - zp * 16, 12 + zp * 4, '#38bdf8', '#1e3a8a');
      ctx.globalAlpha = 1;
    } else if (mood === 'laugh') {
      txt(ctx, '❤️', s.x + 18, baseY - 14 + Math.sin(nowSec * 10) * 3, 13, '#ef4444', '');
    } else if (mood === 'yummy') {
      txt(ctx, s.snack || sp.fav || '🎂', s.x + 20, baseY + 2, 15, '#fff', '');
    }

    if (!opts.hideBadge) {
      const tm = TIER_META[lv];
      const badgeY = baseY - 32 * sc;
      rRect(ctx, s.x - 19, badgeY - 9, 38, 18, 9, tm.bg, tm.edge, 1.8);
      txt(ctx, `${tm.sym}${tm.num}`, s.x, badgeY + 0.5, 11.5, tm.col, '');
    }
    if (s.demoTag) {
      rRect(ctx, s.x - 40, s.y + 24, 80, 20, 10, '#fffdf6', INK, 1.8);
      txt(ctx, s.demoTag, s.x, s.y + 34, 11.5, '#3f220f', '');
    }
  }

  function drawFullBodyAnimal(ctx, s, nowSec, opts = {}) {
    const mode = opts.mode || (typeof save !== 'undefined' ? save.animalStyle : 'body');
    if (mode === 'head') {
      drawHeadOnlyAnimal(ctx, s, nowSec, opts);
      return;
    }
    const lv = Math.max(1, Math.min(5, Math.floor(s.lv || 1)));
    const sp = SPECIES[s.icon] || SPECIES['🐰'];
    const pose = resolvePose(s);
    const isSwim = pose === 'swim';
    const isSleep = pose === 'sleep';
    const isBeach = s.activity?.kind === 'beach';
    const isWave = pose === 'wave';
    const isEat = pose === 'eat';
    const isCheer = pose === 'cheer';
    const isWalk = pose === 'walk';

    const pop = (s.evolvePop || 0) > 0 ? (1 + Math.sin(s.evolvePop * Math.PI) * 0.22) : 1;
    const sc = TIER_SCALE[lv] * pop;
    const dir = s.dir === -1 ? -1 : 1;

    // 动作专属步态与上下弹跳
    const stride = isWalk ? Math.sin(nowSec * 12 + s.phase) : 0;
    const hopBounce = (isWalk && sp.gait === 'hop') ? Math.abs(Math.sin(nowSec * 8 + s.phase)) * 8.5 : 0;
    const waddleRot = (isWalk && sp.gait === 'waddle') ? Math.sin(nowSec * 11 + s.phase) * 0.14 : 0;
    const cheerJump = isCheer ? Math.abs(Math.sin(nowSec * 9.5 + s.phase)) * 18 : 0;
    const swimBob = isSwim ? Math.sin(nowSec * 5 + s.phase) * 3 : 0;
    const walkBob = isWalk ? (hopBounce || Math.abs(stride) * 3.2) : 0;
    const sleepSink = isSleep ? 6 : 0;
    const joyHop = (!isCheer && (s.hop || 0) > 0) ? Math.sin(Math.min(1, s.hop / 0.65) * Math.PI) * 18 : 0;
    const baseY = s.y - walkBob - cheerJump - joyHop + swimBob + sleepSink;

    // 1. 地面投影 / 沙滩躺巾 / 游泳水波纹
    if (isBeach) {
      rRect(ctx, s.x - 28, s.y - 2, 56, 26, 8, '#ff85c0', INK, 2);
      rRect(ctx, s.x - 24, s.y + 6, 48, 7, 2, '#fffdf5');
    } else if (isSwim) {
      const rip = 22 + ((nowSec * 18 + s.phase * 10) % 14);
      circ(ctx, s.x, s.y + 8, rip, '#0000', 'rgba(255,255,255,0.68)', 2);
      // 后腿踢起的白色小水花
      for (let k = 0; k < 2; k++) {
        const spA = (nowSec * 6 + k * 3 + s.phase) % 1;
        circ(ctx, s.x - dir * (18 + spA * 12), s.y + 6 - Math.sin(spA * Math.PI) * 7, 3.2 * (1 - spA * 0.5), 'rgba(255,255,255,0.85)');
      }
    } else {
      const shW = (isSleep ? 21 : 18) * sc;
      ctx.fillStyle = 'rgba(28, 62, 48, 0.22)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 16 * sc, shW, 6.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 牵手时仅在脚下画柔和虚线，平时零圆圈
    if (opts.isLed) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 16 * sc, 24 * sc, 10 * sc, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffdf49'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    // 2. 全身动物绘制（含 6 大动作骨骼姿态）
    ctx.save();
    ctx.translate(s.x, baseY);
    ctx.scale(dir * sc, sc);
    if (waddleRot) ctx.rotate(waddleRot);
    if (isSleep) {
      const breath = 1 + Math.sin(nowSec * 2.6 + s.phase) * 0.04;
      ctx.scale(breath, 2 - breath);
    }

    const legCol = sp.legCol || sp.body;
    const tailWag = isSleep ? Math.sin(nowSec * 1.5 + s.phase) * 0.3 : Math.sin(nowSec * (isWalk || isCheer || isWave ? 13 : 5) + s.phase);

    // 2a. 尾巴
    if (sp.tail === 'puff') {
      circ(ctx, -16, 4 + tailWag * 1.5, 5.5, '#ffffff', INK, 1.8);
    } else if (sp.tail === 'bushy') {
      ctx.save(); ctx.translate(-15, 4); ctx.rotate(-0.45 + tailWag * 0.25);
      ell(ctx, -8, -3, 11, 5.5, '#f97316', INK, 1.8);
      ell(ctx, -15, -4, 4.5, 3.8, '#fff7ed', '', 0);
      ctx.restore();
    } else if (sp.tail === 'wag' || sp.tail === 'lion') {
      ctx.save(); ctx.translate(-15, 3); ctx.rotate(-0.5 + tailWag * 0.38);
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
      ['#ef4444', '#fbbf24', '#38bdf8', '#a855f7'].forEach((rc, i) => {
        ctx.strokeStyle = rc; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, 1 + i * 2); ctx.quadraticCurveTo(-24, 3 + tailWag * 3 + i * 2, -26, 9 + i); ctx.stroke();
      });
    } else if (sp.tail === 'dragon') {
      ctx.save(); ctx.translate(-15, 4); ctx.rotate(-0.3 + tailWag * 0.3);
      ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, -5); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-17, -5); ctx.lineTo(-12, -2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 2b. 3~5 阶贴身披风与 4~5 阶扇动小翅膀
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

    // 2c. 远侧腿 / 趴卧蜷腿 / 举爪欢呼远侧爪
    if (isSleep) {
      ell(ctx, -10, 10, 6, 3.6, legCol, INK, 1.7);
      ell(ctx, 10, 10, 6, 3.6, legCol, INK, 1.7);
    } else if (isCheer) {
      // 欢呼时双前爪高举！
      ctx.save(); ctx.translate(9, -3); ctx.rotate(-2.4 + Math.sin(nowSec * 16) * 0.2);
      rRect(ctx, -3, 0, 6, 11, 3, legCol, INK, 1.7);
      ctx.restore();
      rRect(ctx, -11, 7, 6.5, 10, 3, legCol, INK, 1.8);
    } else if (!isSwim) {
      const l1 = stride * 5.2, l2 = -stride * 5.2;
      if (sp.penguin || sp.duck || sp.chick || sp.owl) {
        ell(ctx, -5 + l1 * 0.6, 14, 5, 3, '#f97316', INK, 1.6);
        ell(ctx, 5 + l2 * 0.6, 14, 5, 3, '#f97316', INK, 1.6);
      } else {
        rRect(ctx, -12 + l2, 7, 6.5, 11, 3, legCol, INK, 1.8);
        rRect(ctx, 4 + l1, 7, 6.5, 11, 3, legCol, INK, 1.8);
      }
    }

    // 2d. 躯干 + 柔软肚皮
    const bodyRy = isSleep ? 9 : 11;
    if (sp.penguin || sp.owl || sp.chick) {
      ell(ctx, 0, isSleep ? 4 : 1, sp.chick ? 12 : 13, isSleep ? 10 : (sp.chick ? 12 : 15), sp.body, INK, 2.2);
      ell(ctx, 2, isSleep ? 5 : 3, 8, isSleep ? 6.5 : (sp.chick ? 8 : 11), sp.belly, '', 0);
      ctx.save(); ctx.translate(-8, 0);
      ctx.rotate(isWave ? -1.8 + Math.sin(nowSec * 14) * 0.4 : isCheer ? -2.2 : 0.3 + stride * 0.25);
      ell(ctx, -3, 3, 4, 7.5, sp.owl ? '#7c4a21' : sp.chick ? '#facc15' : '#1e293b', INK, 1.6);
      ctx.restore();
    } else if (sp.giraffe) {
      ell(ctx, -2, 4, 15, bodyRy, sp.body, INK, 2.1);
      rRect(ctx, 4, isSleep ? -10 : -18, 8, isSleep ? 14 : 20, 4, sp.body, INK, 2);
      circ(ctx, -5, 2, 2.8, '#b45309'); circ(ctx, 2, 5, 2.4, '#b45309'); circ(ctx, 8, -8, 2.2, '#b45309');
    } else {
      ell(ctx, -1, 4, isSleep ? 18 : 16, bodyRy, sp.body, INK, 2.1);
      ell(ctx, 1, 6.5, 10.5, 6, sp.belly, '', 0);
      if (sp.stripes) {
        ctx.strokeStyle = sp.stripes; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-4, 0); ctx.moveTo(0, -6); ctx.lineTo(1, -1); ctx.stroke();
      }
      if (sp.deer) {
        circ(ctx, -7, 0, 2.2, '#fef9c3'); circ(ctx, -1, -2, 2.2, '#fef9c3'); circ(ctx, 4, 1, 2, '#fef9c3');
      }
      if (sp.dragon) {
        // 小龙背部金色棘刺与萌萌小翼
        for (const sx of [-9, -3, 3]) {
          ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(sx - 2.5, -5); ctx.lineTo(sx, -11); ctx.lineTo(sx + 2.5, -5); ctx.closePath(); ctx.fill();
        }
      }
      if (sp.turtle) {
        // 慢吞小龟背上的翠绿圆穹龟壳与纹路
        ell(ctx, -3, 1, 14, 10, '#15803d', INK, 2.2);
        ell(ctx, -3, 0, 8, 5.5, '#22c55e', '#14532d', 1.4);
      }
      if (sp.sheep) {
        // 绵绵小羊身上软乎乎的蓬松云朵毛球
        for (const [wx, wy] of [[-10, 0], [-2, -4], [6, 0], [-6, 6], [2, 6]]) {
          circ(ctx, wx, wy, 5.2, '#ffffff', '#cbd5e1', 1.3);
        }
      }
    }

    // 2e. 近侧腿 & 专属前爪动作（挥手 / 划水 / 捧食物 / 欢呼举爪 / 走路！）
    if (isSwim) {
      const paddle = Math.sin(nowSec * 10 + s.phase) * 0.65;
      ctx.save(); ctx.translate(9, 4); ctx.rotate(0.4 + paddle);
      rRect(ctx, -3, 0, 6, 9, 3, legCol, INK, 1.7);
      ctx.restore();
    } else if (isWave) {
      rRect(ctx, -7, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
      ctx.save(); ctx.translate(10, 0); ctx.rotate(-2.25 + Math.sin(nowSec * 15 + s.phase) * 0.45);
      rRect(ctx, -3, 0, 6.2, 12, 3, legCol, INK, 1.8);
      ctx.restore();
    } else if (isCheer) {
      rRect(ctx, -6, 8, 6.5, 10, 3, legCol, INK, 1.8);
      ctx.save(); ctx.translate(6, -1); ctx.rotate(-2.65 - Math.sin(nowSec * 16) * 0.2);
      rRect(ctx, -3, 0, 6.2, 12, 3, legCol, INK, 1.8);
      ctx.restore();
    } else if (isEat) {
      rRect(ctx, -7, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
      const chew = Math.sin(nowSec * 12 + s.phase) * 1.8;
      ctx.save(); ctx.translate(10, 2); ctx.rotate(-1.25);
      rRect(ctx, -3, 0, 6, 10, 3, legCol, INK, 1.7);
      ctx.restore();
      txt(ctx, s.snack || sp.fav || '🍓', 20, -1 + chew, 13, '#fff', '');
    } else if (!isSleep && !sp.penguin && !sp.duck && !sp.chick && !sp.owl) {
      const l1 = stride * 5.2, l2 = -stride * 5.2;
      rRect(ctx, -7 + l1, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
      rRect(ctx, 8 + l2, 8, 6.5, 10.5, 3, legCol, INK, 1.8);
    }

    // Lv.2 冰蓝星空小领巾
    if (lv === 2 && !isSwim) {
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(2, -1); ctx.lineTo(12, 3); ctx.lineTo(6, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // 2f. 头部与表情（走路眨眼 / 打招呼&欢呼弯弯笑眼 / 打盹闭眼 / 吃东西张嘴咀嚼！）
    const hx = (sp.penguin || sp.owl || sp.chick) ? 1 : sp.giraffe ? 9 : 11;
    const hy = ((sp.penguin || sp.owl || sp.chick) ? -10 : sp.giraffe ? -20 : -7) + (isSleep ? 5 : 0) + (isEat ? Math.sin(nowSec * 12) * 1.2 : 0);
    const hr = (sp.penguin || sp.owl || sp.chick) ? 10.5 : sp.giraffe ? 9.5 : 11.5;

    if (sp.lion) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        circ(ctx, hx + Math.cos(a) * 11, hy + Math.sin(a) * 11, 5.2, '#b45309', INK, 1.4);
      }
    }

    // 耳朵
    const earWig = (isEat || isWave || isCheer) ? Math.sin(nowSec * 12 + s.phase) * 0.14 : 0;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(earWig);
    ctx.translate(-hx, -hy);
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
    } else if (sp.ear === 'elephant') {
      ell(ctx, hx - 10, hy, 7.5, 10, '#cbd5e1', INK, 1.8);
      ell(ctx, hx - 10, hy, 4.2, 6, '#f9a8d4', '', 0);
    } else if (sp.ear === 'dragon') {
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx - 4, hy - 8); ctx.lineTo(hx - 8, hy - 17); ctx.moveTo(hx + 3, hy - 8); ctx.lineTo(hx + 6, hy - 17); ctx.stroke();
    } else if (sp.ear === 'deer') {
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy - 8); ctx.lineTo(hx - 7, hy - 18); ctx.moveTo(hx - 5, hy - 14); ctx.lineTo(hx - 10, hy - 16);
      ctx.moveTo(hx + 4, hy - 8); ctx.lineTo(hx + 8, hy - 18); ctx.moveTo(hx + 6, hy - 14); ctx.lineTo(hx + 11, hy - 16);
      ctx.stroke();
    } else if (sp.ear === 'owl') {
      for (const ox of [-7, 7]) {
        ctx.fillStyle = '#7c4a21'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(hx + ox - 3, hy - 7); ctx.lineTo(hx + ox, hy - 15); ctx.lineTo(hx + ox + 3, hy - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (sp.ear === 'chick') {
      circ(ctx, hx - 1, hy - 11, 3, '#ef4444', INK, 1.3);
      circ(ctx, hx + 3, hy - 12, 3.2, '#ef4444', INK, 1.3);
    }
    ctx.restore();

    // 头球
    circ(ctx, hx, hy, hr, sp.body, INK, 2.1);
    if (sp.faceMask) ell(ctx, hx + 2, hy + 1, 8, 7.5, sp.faceMask, '', 0);
    if (sp.unicorn) {
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#db2777'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx + 2, hy - 9); ctx.lineTo(hx + 11, hy - 21); ctx.lineTo(hx + 8, hy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // 眼睛表情（按动作切换！）
    const happyEyes = isWave || isCheer;
    if (sp.frog) {
      circ(ctx, hx - 4, hy - 9, 4.6, '#4ade80', INK, 1.8);
      circ(ctx, hx + 5, hy - 9, 4.6, '#4ade80', INK, 1.8);
      circ(ctx, hx - 4, hy - 9, 2.4, '#fff'); circ(ctx, hx + 5, hy - 9, 2.4, '#fff');
      if (isSleep) {
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(hx - 6, hy - 9); ctx.lineTo(hx - 2, hy - 9); ctx.moveTo(hx + 3, hy - 9); ctx.lineTo(hx + 7, hy - 9); ctx.stroke();
      } else {
        circ(ctx, hx - 3.5, hy - 9, 1.3, '#0f172a'); circ(ctx, hx + 5.5, hy - 9, 1.3, '#0f172a');
      }
    } else {
      const blink = Math.sin(nowSec * 1.9 + s.phase * 3) > 0.96;
      if (sp.panda) {
        ell(ctx, hx - 1, hy - 1, 3.6, 4.4, '#1e293b', '', 0);
        ell(ctx, hx + 6.5, hy - 1, 3.2, 4.2, '#1e293b', '', 0);
      }
      const eyeInk = sp.panda ? '#fff' : '#1e293b';
      if (isSleep) {
        ctx.strokeStyle = eyeInk; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hx - 0.5, hy - 1.5, 2.4, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx + 6.2, hy - 1.5, 2.4, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else if (happyEyes) {
        ctx.strokeStyle = eyeInk; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hx - 0.5, hy + 0.5, 2.6, Math.PI + 0.25, -0.25); ctx.stroke();
        ctx.beginPath(); ctx.arc(hx + 6.2, hy + 0.5, 2.6, Math.PI + 0.25, -0.25); ctx.stroke();
      } else if (blink) {
        ctx.strokeStyle = eyeInk; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hx - 2, hy - 1); ctx.lineTo(hx + 1, hy - 1); ctx.moveTo(hx + 5, hy - 1); ctx.lineTo(hx + 8, hy - 1); ctx.stroke();
      } else {
        circ(ctx, hx - 0.5, hy - 1.2, 2.1, eyeInk);
        circ(ctx, hx + 6.2, hy - 1.2, 2.1, eyeInk);
        circ(ctx, hx + 0.1, hy - 2, 0.8, '#fff');
        circ(ctx, hx + 6.8, hy - 2, 0.8, '#fff');
      }
    }

    // 嘴巴 / 咀嚼动画 / 鼻子 / 腮红
    if (sp.pig) {
      ell(ctx, hx + 5, hy + 3, 5.2, 3.8, '#f472b6', INK, 1.5);
      circ(ctx, hx + 3.5, hy + 3, 1.1, '#7c2d12'); circ(ctx, hx + 6.5, hy + 3, 1.1, '#7c2d12');
    } else if (sp.elephant) {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx + 8, hy + 2); ctx.quadraticCurveTo(hx + 18, hy + 6, hx + 16, hy - 2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx + 8, hy + 5); ctx.quadraticCurveTo(hx + 19, hy + 8, hx + 17, hy - 2); ctx.stroke();
    } else if (sp.penguin || sp.duck || sp.chick || sp.owl) {
      ctx.fillStyle = '#f97316'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx + 6, hy + 1); ctx.lineTo(hx + 14, hy + 3.5); ctx.lineTo(hx + 6, hy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sp.bigNose) {
      ell(ctx, hx + 4, hy + 2, 3.2, 4.4, sp.nose, '', 0);
    } else {
      circ(ctx, hx + 4.5, hy + 2.2, 2.1, sp.nose);
    }
    if (isEat) {
      const openM = 1.5 + Math.abs(Math.sin(nowSec * 12 + s.phase)) * 2.2;
      ell(ctx, hx + 5.5, hy + 6.2, 2.8, openM, '#ef4444', INK, 1.2);
    }
    if (sp.cheek) circ(ctx, hx - 4, hy + 3, 2.4, sp.cheek);

    // 穿戴帽子 / 沙滩墨镜 / 游泳救生圈
    if (isBeach) txt(ctx, '🕶️', hx + 3, hy - 1, 13, '#fff', '');
    else if (s.hat) {
      const hY = (s.hat === '🕶️' || s.hat === '🧣' || s.hat === '🦸') ? hy + 2 : hy - 14;
      txt(ctx, s.hat, hx, hY, 14, '#fff', '');
    }
    if (isSwim) {
      ell(ctx, 0, 7, 19, 8, '#ff6b81', INK, 2);
      ell(ctx, 0, 7, 11, 4, '#48b8d6', '#ffce44', 2);
    }
    ctx.restore();

    // 3. 动作小表情浮标（打盹 💤 / 打招呼 👋 / 欢呼 ✨）
    if (isSleep) {
      const zp = (nowSec * 0.7 + s.phase) % 1;
      ctx.globalAlpha = 1 - zp;
      txt(ctx, '💤', s.x + dir * 16 + zp * 8, baseY - 12 - zp * 18, 12 + zp * 4, '#38bdf8', '#1e3a8a');
      ctx.globalAlpha = 1;
    } else if (isWave) {
      txt(ctx, '👋', s.x + dir * 24, baseY - 12 + Math.sin(nowSec * 12) * 3, 14, '#fff', '');
    } else if (isCheer) {
      txt(ctx, '✨', s.x - 20, baseY - 16, 12, '#fde047', '');
      txt(ctx, '✨', s.x + 20, baseY - 18, 12, '#fde047', '');
    }

    // 4. 头顶清爽「5 档专属图案 + 数字」（无大圆圈；图鉴立绘可传 hideBadge 隐藏）
    if (!opts.hideBadge) {
      const tm = TIER_META[lv];
      const badgeY = baseY - (sp.giraffe ? 42 : 30) * sc;
      rRect(ctx, s.x - 19, badgeY - 9, 38, 18, 9, tm.bg, tm.edge, 1.8);
      txt(ctx, `${tm.sym}${tm.num}`, s.x, badgeY + 0.5, 11.5, tm.col, '');
    }

    if (s.demoTag) {
      rRect(ctx, s.x - 38, s.y + 26, 76, 20, 10, '#fffdf6', INK, 1.8);
      txt(ctx, s.demoTag, s.x, s.y + 36, 11.5, '#3f220f', '');
    }
  }

  return { drawFullBodyAnimal, drawHeadOnlyAnimal, resolvePose, resolveHeadMood, SPECIES, TIER_META };
})();
if (typeof module !== 'undefined') module.exports = PARK_ANIMALS_ART;
