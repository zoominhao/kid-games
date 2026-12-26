const $ = (id) => document.getElementById(id);
const canvas = $('field');
const c = canvas.getContext('2d');
const cam = { x: 0, y: 0, s: 1, fullView: false, topPad: 96, bottomPad: 112 };
const ink = '#18354b';
const cream = '#fff9dc';
const themes = [
  ['#82cb67', '#74bd5c', '#529346', '#328b55', '#57af55'],
  ['#ffd17d', '#f2bf68', '#bc8145', '#cc6843', '#ff9650'],
  ['#e6f7ff', '#d3ebf6', '#8bbdd9', '#388398', '#7fb6ca'],
];

// 预加载真实人民币图片，用于战场掉落与营救奖励爆出动画
const rmbImages = {};
if (typeof Image !== 'undefined' && typeof RMB_BILLS !== 'undefined') {
  for (const b of RMB_BILLS) {
    const im = new Image();
    im.src = b.img;
    rmbImages[b.value] = im;
  }
}

function viewportSize() {
  const vv = window.visualViewport;
  return {
    vw: Math.round(vv?.width || innerWidth),
    vh: Math.round(vv?.height || innerHeight),
  };
}

function resize() {
  const { vw, vh } = viewportSize();
  const d = Math.min(2, devicePixelRatio || 1);
  canvas.width = vw * d;
  canvas.height = vh * d;
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;
  c.setTransform(d, 0, 0, d, 0, 0);
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);

  // iPad（横屏/竖屏）及桌面大屏：完整展示整座玩具岛（风车 + 左右木桥 + 全部8个方位营地不裁切）
  const isTabletOrDesktop = vw >= 700 || Math.min(vw, vh) >= 600;
  if (isTabletOrDesktop) {
    cam.fullView = true;
    cam.topPad = vh < 650 ? 84 : 102;
    cam.bottomPad = vw < 900 ? 132 : 112;
    const availW = Math.max(320, vw - 24);
    const availH = Math.max(240, vh - cam.topPad - cam.bottomPad);
    cam.s = Math.min(availW / (W + 44), availH / (H + 44));
  } else {
    // 小屏手机保持清晰近景跟随镜头
    cam.fullView = false;
    cam.topPad = 92;
    cam.bottomPad = 178;
    cam.s = Math.min(vw / 565, vh / 455, Math.max(vw / 1050, vh / 670));
  }
}

function rect(x, y, w, h, r, col, lineCol = '', size = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = col;
  c.fill();
  if (lineCol) {
    c.lineWidth = size;
    c.strokeStyle = lineCol;
    c.stroke();
  }
}

function circle(x, y, r, col, lineCol = '', size = 2) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = col;
  c.fill();
  if (lineCol) {
    c.lineWidth = size;
    c.strokeStyle = lineCol;
    c.stroke();
  }
}

function line(x, y, u, v, col, w) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}

function text(s, x, y, size = 17, col = cream, border = ink) {
  c.font = `900 ${size}px system-ui, 'PingFang SC', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (border) {
    c.strokeStyle = border;
    c.lineWidth = 4;
    c.strokeText(s, x, y);
  }
  c.fillStyle = col;
  c.fillText(s, x, y);
}

function local(o, a, fn) {
  c.save();
  c.translate(o.x, o.y);
  c.rotate(a);
  fn();
  c.restore();
}

function tree(x, y, pal) {
  circle(x + 5, y + 7, 22, '#22453732');
  rect(x - 5, y - 14, 10, 25, 4, '#945333');
  circle(x, y - 14, 24, pal[3]);
  circle(x, y - 21, 22, pal[4]);
  circle(x - 6, y - 27, 13, info.zone === 2 ? 'white' : '#ffffff39');
  circle(x + 11, y - 25, 4, '#fff5a8');
}

function drawWindmillCompass() {
  const compass = usesCompass(save.n);
  const labels = compass ? ['北', '南', '西', '东'] : ['上', '下', '左', '右'];
  local(point(640, 390), 0, () => {
    // 地面罗盘石砖环（让孩子围绕风车一眼看懂方位）
    circle(0, 10, 82, '#fff9dc28', '#fff9dc99', 3);
    circle(0, 10, 56, '#fff9dc18', '#fff9dc66', 2);
    line(0, -68, 0, 88, '#fff9dc55', 2.5);
    line(-78, 10, 78, 10, '#fff9dc55', 2.5);

    const pts = [[0, -78], [0, 98], [-88, 10], [88, 10]];
    pts.forEach(([lx, ly], idx) => {
      circle(lx, ly, 17, idx === 0 ? '#ef5350' : '#18354bdd', '#fffce8', 2.5);
      text(labels[idx], lx, ly + 1, 16, '#fffce8', '');
    });

    // 中央风车塔身与旋转叶片
    rect(-16, -24, 32, 50, 6, cream, '#985330', 2.5);
    rect(-6, 4, 12, 22, 4, '#965139');
    local(point(0, -22), performance.now() * 0.0006, () => {
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        rect(1, -5, 34, 10, 3, '#fff6c6', '#bf5439');
        rect(24, -4, 10, 8, 2, '#ef6549');
      }
    });
    circle(0, -22, 7, '#ffc836', ink);
  });
}

// 离屏地形缓存：把 700+ 静态草叶/小花/树木/河道/桥面一次性画好，每帧只 blit 1 次，大幅提升 iPad 帧率！
const terrainCaches = {};
const CACHE_PAD = 80;
const CACHE_SCALE = 1.5;

function getTerrainCache(zone) {
  if (terrainCaches[zone]) return terrainCaches[zone];
  const off = document.createElement('canvas');
  off.width = Math.round((W + CACHE_PAD * 2) * CACHE_SCALE);
  off.height = Math.round((H + CACHE_PAD * 2) * CACHE_SCALE);
  const g = off.getContext('2d');
  g.setTransform(CACHE_SCALE, 0, 0, CACHE_SCALE, CACHE_PAD * CACHE_SCALE, CACHE_PAD * CACHE_SCALE);
  const pal = themes[zone];

  const gRect = (x, y, w, h, r, col, lc = '', sz = 2) => {
    g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = col; g.fill();
    if (lc) { g.lineWidth = sz; g.strokeStyle = lc; g.stroke(); }
  };
  const gCirc = (x, y, r, col, lc = '', sz = 2) => {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill();
    if (lc) { g.lineWidth = sz; g.strokeStyle = lc; g.stroke(); }
  };
  const gLine = (x, y, u, v, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
  };
  const gTree = (x, y) => {
    gCirc(x + 5, y + 7, 22, '#22453732');
    gRect(x - 5, y - 14, 10, 25, 4, '#945333');
    gCirc(x, y - 14, 24, pal[3]);
    gCirc(x, y - 21, 22, pal[4]);
    gCirc(x - 6, y - 27, 13, zone === 2 ? 'white' : '#ffffff39');
    gCirc(x + 11, y - 25, 4, '#fff5a8');
  };

  gRect(0, 14, W, H, 86, '#b6864c', '#a3eddf', 12);
  gRect(0, 0, W, H, 86, pal[0], '#ffe4a5', 12);
  for (let x = 78; x < W - 50; x += 86) {
    for (let y = 82; y < H - 50; y += 86) {
      if ((x + y) % 172 === 160) gRect(x - 40, y - 40, 86, 86, 0, '#ffffff0b');
      const a = x + Math.sin(y * x) * 30;
      const b = y + Math.cos(x + y) * 28;
      gLine(a, b, a - 3, b - 6, pal[2] + '70', 3);
      gLine(a + 4, b, a + 7, b - 4, pal[2] + '70', 3);
      if (Math.sin(x * y) > 0.75) {
        gCirc(a + 14, b, 4, cream);
        gCirc(a + 14, b, 2, '#ffb331');
      }
    }
  }
  for (const x of [210, 1070]) {
    gRect(x - 34, 235, 68, 378, 32, pal[2]);
    gRect(x - 31, 243, 62, 362, 29, '#43bbd5', '#b3f3eb', 4);
    for (let i = -2; i <= 2; i++) gRect(x - 50 + i * 21, 400, 20, 53, 4, '#eaa059', '#915533');
  }
  for (let i = 0; i < 17; i++) {
    gTree(55 + i * 72, 47 + 12 * Math.sin(i));
    gTree(55 + i * 72, 827 + 9 * Math.cos(i));
  }
  for (let y = 126; y < 780; y += 76) {
    gTree(26, y);
    gTree(W - 27, y);
  }
  for (const [x, y] of grass) {
    for (let j = 0; j < 6; j++) {
      const dx = x + j * 13;
      const dy = y + Math.sin(j) * 5;
      gCirc(dx, dy + 3, 14, pal[3]);
      gCirc(dx, dy - 3, 13, pal[4]);
      gCirc(dx - 3, dy - 8, 5, '#ffffff44');
    }
  }
  terrainCaches[zone] = off;
  return off;
}

function landscape() {
  rect(-2500, -1600, 6400, 4200, 0, '#39aecb');
  for (let i = 0; i < 42; i++) {
    rect((i * 317) % 1680 - 200 + Math.sin(t + i) * 8, (i * 151) % 1080 - 100, 30, 5, 3, '#ffffff44');
  }

  // 1 次 drawImage 绘制全部静态岛屿、草地、树木、河道与木桥
  const cached = getTerrainCache(info.zone);
  c.drawImage(cached, -CACHE_PAD, -CACHE_PAD, W + CACHE_PAD * 2, H + CACHE_PAD * 2);

  for (const x of [210, 1070]) {
    for (let y = 265; y < 590; y += 52) rect(x - 15 + 8 * Math.cos(y + t), y, 22, 4, 2, '#a0edf1');
    const activeBridge = rescueMission && ((x === 210 && rescueMission.dir.ref === 'lbridge') || (x === 1070 && rescueMission.dir.ref === 'rbridge'));
    if (usesBridgeLandmark(save.n) || activeBridge) {
      rect(x - 36, 458, 72, 24, 9, activeBridge ? '#ffce44' : '#18354bdd', '#fffce8', 2);
      text(x === 210 ? '左木桥' : '右木桥', x, 471, 13, activeBridge ? '#18354b' : '#fffce8', '');
    }
  }

  drawWindmillCompass();

  for (const b of blocks) {
    if (b.hp > 0 && b.kind !== 'pond') {
      local(b, 0, () => {
        const box = b.kind === 'box';
        rect(-22, -17, 44, 44, 6, '#844338');
        rect(-22, -24, 44, 42, 6, box ? '#e7a44d' : '#d86a4c', '#924835');
        rect(-19, -21, 38, 6, 3, '#ffffff50');
        if (box) {
          line(-15, -16, 15, 11, '#975733', 6);
          line(15, -16, -15, 11, '#975733', 6);
          text('+', 0, -3, 26);
        } else {
          line(-21, -2, 21, -2, '#944334', 3);
          line(3, -2, 3, 17, '#944334', 3);
          if (b.hp < 3) text('ϟ', 0, 0);
        }
      });
    }
  }
}

function drawRmbSprite(x, y, bill, scale = 1) {
  const im = rmbImages[bill.value];
  const readyImg = im && im.complete && im.naturalWidth > 0;
  if (bill.kind === 'coin') {
    const r = 17 * scale;
    if (readyImg) {
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.clip();
      c.drawImage(im, x - r, y - r, r * 2, r * 2);
      c.restore();
      circle(x, y, r, '#0000', '#fff8dc', 2);
    } else {
      circle(x, y, r, bill.bg, '#fff8dc', 3);
      text(bill.label, x, y, 12 * scale, '#2b2109', '');
    }
  } else {
    const bw = 54 * scale;
    const bh = 26 * scale;
    if (readyImg) {
      c.save();
      c.beginPath();
      c.roundRect(x - bw / 2, y - bh / 2, bw, bh, 4);
      c.clip();
      c.drawImage(im, x - bw / 2, y - bh / 2, bw, bh);
      c.restore();
      rect(x - bw / 2, y - bh / 2, bw, bh, 4, '#0000', '#fffce8', 2);
    } else {
      rect(x - bw / 2, y - bh / 2, bw, bh, 5, bill.bg, '#fff8dc', 2.5);
      text(bill.label, x, y, 12 * scale, '#ffffff', '#09263b');
    }
  }
}

function drawRmbDrop(d) {
  if (d.kit) {
    circle(d.x, d.y, 14, '#27b884', cream, 3);
    text('+', d.x, d.y, 18, cream, '#146952');
    return;
  }
  const bill = splitToBills(d.cash)[0] || RMB_BILLS[1];
  drawRmbSprite(d.x, d.y, bill, 1);
}

function drawMysteryTent(m) {
  const bob = m.checked ? 0 : 3.5 * Math.sin(t * 3.8 + m.x);
  const y = m.y + bob;
  circle(m.x, m.y + 16, 30, '#244e4736');

  if (m.checked && !m.correct) {
    // 已经查过的空帐篷
    rect(m.x - 28, y - 16, 56, 32, 10, '#64748b88', '#e2e8f0', 2);
    text('空', m.x, y, 16, '#fffce8', ink);
    return;
  }

  // 超过 15 秒未找到或找错 3 次后，给正确方位亮一圈金色雷达波纹防卡关
  const showRadarHelp = m.correct && rescueMission && ((t - rescueMission.startedAt > 15) || rescueMission.misses >= 3);
  if (showRadarHelp) {
    const pulse = 36 + 10 * Math.sin(t * 6);
    circle(m.x, y, pulse, '#ffdf4935', '#ffdf49', 4);
  }

  // 帐篷三角形屋顶 + 门帘
  c.save();
  c.beginPath();
  c.moveTo(m.x, y - 36);
  c.lineTo(m.x + 36, y + 18);
  c.lineTo(m.x - 36, y + 18);
  c.closePath();
  c.fillStyle = '#e76f51';
  c.fill();
  c.lineWidth = 3.5;
  c.strokeStyle = cream;
  c.stroke();

  c.beginPath();
  c.moveTo(m.x, y - 36);
  c.lineTo(m.x + 15, y + 18);
  c.lineTo(m.x - 15, y + 18);
  c.closePath();
  c.fillStyle = '#f4a261';
  c.fill();
  c.restore();

  circle(m.x, y - 2, 14, '#15304a', cream, 2.5);
  text('?', m.x, y - 1, 18, '#ffdf49', '');
  text('神秘营地', m.x, y + 32, 14, '#fffce8', ink);
}

function tank(o) {
  const me = o === p;
  const boss = o.boss;
  const isAimed = !me && o === aimedEnemy;
  const skin = (typeof TANK_SKINS !== 'undefined' && TANK_SKINS[save.skin || 0]) || { body: '#209deb', top: '#69d5ff' };
  const paint = me
    ? [skin.body, skin.top]
    : [
        ['#e84538', '#ff8c59'],
        ['#f17327', '#ffbb44'],
        ['#82458d', '#c990d9'],
        ['#ab2d45', '#ff6981'],
        ['#855531', '#f39157'],
        ['#354682', '#7980dd'],
        ['#98263e', '#ff6341'],
      ][o.type];

  local(o, 0, () => {
    c.scale(boss ? 1.72 : me ? 1.15 : 1, boss ? 1.72 : me ? 1.15 : 1);
    if (me) {
      circle(0, 1, 32, '#fff7bb45', '#fff8b5', 2);
      if (o.shield > 0 || o.immune > 0) circle(0, 0, 37, '#aaffff44', '#9affff', 3);
    }
    if (isAimed) {
      c.save();
      c.setLineDash([7, 5]);
      circle(0, 0, 36, '#ffdf4918', '#ffdf49', 3);
      c.restore();
    }
    if (o.bounceFlash > 0) {
      circle(0, 0, 34 + o.bounceFlash * 16, '#ff525233', '#ff5252', 4);
    }
    if (o.wind > 0) {
      line(0, 0, Math.cos(o.a) * 380, Math.sin(o.a) * 380, '#ff413866', 3.5);
      circle(0, 0, 32 + o.wind * 10, '#ff493020', '#ff4027', 2.5);
    }
    rect(-22, -13, 49, 40, 12, '#11293746');
    local(point(0, 0), o.body, () => {
      for (const y of [-17, 17]) {
        rect(-23, y - 6, 46, 12, 5, '#223440', ink);
        for (let x = -18; x < 22; x += 8) rect(x, y - 4, 5, 8, 2, '#536478');
        if (boss && info.zone === 0) circle(25, y * 1.55, 10, '#ff6952', ink);
      }
      rect(-21, -16, 42, 32, 7, paint[0], ink, 3);
      rect(-17, -13, 31, 26, 5, paint[1]);
      for (const y of [-10, 10]) circle(16, y, 3, '#fff598');
    });
    local(point(0, 0), o.a, () => {
      const end = 32 - Math.max(0, o.kick) * 6;
      rect(0, -5, end, 10, 3, '#b4cbd6', ink, 2);
      rect(end - 6, -7, 9, 14, 2, me ? (SHELL_TYPES[selectedShell]?.color || paint[0]) : paint[0], ink);
      if (o.kick > 0.63) circle(end + 7, 0, 7, '#fff291');
    });
    circle(0, 0, 15, o.flash > 0 ? 'white' : paint[0], ink, 2.5);
    circle(-2, -3, 11, paint[1]);
    if (me) {
      text(String(selectedShell), 0, 0, 17, '#15304a', '#fffce8');
    } else {
      rect(-11, -5, 22, 10, 4, ink);
      for (const x of [-5, 5]) circle(x, 0, 2.7, o.slow > 0 ? '#76fbff' : '#ffed73');
    }
    if (boss) text('◆'.repeat(o.plates + 1), 0, -21, 15, '#ffdf33');
  });

  if (!me) {
    const y = o.y - (boss ? 74 : 46);
    const bw = boss ? 104 : 84;
    const bh = 26;
    const borderCol = o.bounceFlash > 0 ? '#ff5252' : isAimed ? '#ffdf49' : '#fffce8';
    rect(o.x - bw / 2, y - bh / 2, bw, bh, 11, '#10283d', borderCol, isAimed ? 3.5 : 2.5);
    const ratio = clamp(o.progress / o.max, 0, 1);
    if (ratio > 0) {
      rect(o.x - bw / 2 + 3, y - bh / 2 + 3, (bw - 6) * ratio, bh - 6, 8, o.slow > 0 ? '#4fd1ff' : '#35c47c');
    }
    const badgeText = o.progress > 0 ? `${o.progress} / ${o.max}` : `目标 ${o.max}`;
    text(badgeText, o.x, y + 1, boss ? 18 : 16, '#fffce8', ink);
  }
}

function supplies() {
  for (const d of drops) drawRmbDrop(d);
  for (const m of markers) {
    if (m.done) continue;
    if (m.tent) drawMysteryTent(m);
  }
}

// 屏幕左上角迷你罗盘（方便孩子随时对照风车方位）
function drawMiniCompass() {
  if (!rescueMission) return;
  const cx = 44;
  const cy = innerHeight < 520 ? 116 : 138;
  const compass = usesCompass(save.n);
  const labels = compass ? ['北', '南', '西', '东'] : ['上', '下', '左', '右'];
  c.save();
  circle(cx, cy, 30, '#15304ad8', '#ffce44', 2.5);
  line(cx, cy - 15, cx, cy + 15, '#ffffff55', 1.5);
  line(cx - 15, cy, cx + 15, cy, '#ffffff55', 1.5);
  text(labels[0], cx, cy - 19, 12, '#ff8080', '');
  text(labels[1], cx, cy + 19, 12, '#fffce8', '');
  text(labels[2], cx - 19, cy, 12, '#fffce8', '');
  text(labels[3], cx + 19, cy, 12, '#fffce8', '');
  text('风', cx, cy, 10, '#ffce44', '');
  c.restore();
}

// 救出 4 只以上小动物时，坦克车尾自动挂上敞篷玩具小拖车拉着小伙伴一起走！
function drawTankTrailer() {
  const rescued = save.rescued || [];
  if (rescued.length <= 3) return;
  const passengers = rescued.slice(3);
  const anchor = tankTrail[Math.min(tankTrail.length - 1, 9)] || shift(p, p.body, -58);
  const hitch = shift(p, p.body, -26);
  const trailerAngle = Math.atan2(hitch.y - anchor.y, hitch.x - anchor.x);

  // 拖车牵引杆
  line(hitch.x, hitch.y, anchor.x, anchor.y, '#223440', 6);
  line(hitch.x, hitch.y, anchor.x, anchor.y, '#ffce44', 2.5);

  const cheerBounce = p.cheer > 0 ? Math.abs(Math.sin(t * 20)) * 6 : Math.sin(t * 6) * 1.5;
  local(anchor, trailerAngle, () => {
    // 阴影与车轮
    rect(-30, -18, 56, 40, 10, '#11293738');
    for (const wy of [-21, 21]) {
      rect(-22, wy - 4, 16, 8, 3, '#223440', ink);
      rect(6, wy - 4, 16, 8, 3, '#223440', ink);
    }
    // 敞篷玩具拖车斗
    rect(-30, -19, 54, 38, 10, '#ff9f43', ink, 3);
    rect(-25, -14, 44, 28, 7, '#fff3c4', '#b45309', 2);
  });

  // 拖车乘客（最多画 6 位在车斗里，更多时车尾挂金色 +N 牌）
  const shown = passengers.slice(0, 6);
  const slots = [
    [-14, -7], [0, -7], [14, -7],
    [-14, 8],  [0, 8],  [14, 8],
  ];
  const cos = Math.cos(trailerAngle), sin = Math.sin(trailerAngle);
  shown.forEach((a, idx) => {
    const [lx, ly] = slots[idx];
    const wx = anchor.x + lx * cos - ly * sin;
    const wy = anchor.y + lx * sin + ly * cos - cheerBounce - (idx % 2) * 1.5;
    text(a.icon, wx, wy, 17, cream, '');
  });
  if (passengers.length > 6) {
    const tail = shift(anchor, trailerAngle, -34);
    rect(tail.x - 16, tail.y - 10, 32, 20, 8, '#ffce44', ink, 2);
    text(`+${passengers.length - 6}`, tail.x, tail.y + 1, 12, ink, '');
  }
}

// 前 3 只救出的小动物直接坐在坦克敞篷座舱/护栏旁跟着一起战斗！
function drawTankPassengers() {
  const rescued = (save.rescued || []).slice(0, 3);
  if (!rescued.length) return;
  const cheerBounce = p.cheer > 0 ? Math.abs(Math.sin(t * 22)) * 8 : Math.sin(t * 5.5) * 1.8;
  const seats = [
    [-22, -14],
    [-22, 14],
    [-28, 0],
  ];
  const cos = Math.cos(p.body), sin = Math.sin(p.body);
  rescued.forEach((a, idx) => {
    const [lx, ly] = seats[idx];
    const wx = p.x + lx * cos - ly * sin;
    const wy = p.y + lx * sin + ly * cos - cheerBounce;
    circle(wx, wy + 2, 11, '#fff3c4dd', ink, 2);
    text(a.icon, wx, wy, 18, cream, '');
  });
}

// 营救演出动画：破帐篷跳起冒爱心欢呼 -> 抛物线跃入坦克座舱！
function drawRescueAnims() {
  for (const a of rescueAnims) {
    const jumpEnd = 0.6;
    if (a.age < jumpEnd) {
      const k = a.age / jumpEnd;
      const hop = Math.sin(k * Math.PI * 2) * 14;
      const scale = 1 + 0.45 * Math.sin(k * Math.PI);
      const y = a.sy - 12 - Math.abs(hop);
      circle(a.sx, y, 24 * scale, '#ffdf4944', '#ffdf49', 3);
      text(a.animal.icon, a.sx, y, Math.round(32 * scale), cream, '');
      text('❤️', a.sx - 24, y - 24 - k * 14, 16, cream, '');
      text('✨', a.sx + 24, y - 20 - k * 16, 16, cream, '');
    } else {
      const k = clamp((a.age - jumpEnd) / (a.dur - jumpEnd), 0, 1);
      const ease = 1 - Math.pow(1 - k, 2);
      const x = a.sx + (p.x - a.sx) * ease;
      const arc = Math.sin(k * Math.PI) * 110;
      const y = a.sy + (p.y - a.sy) * ease - arc;
      circle(x, y, 20, '#fff3c488', '#ffce44', 2.5);
      text(a.animal.icon, x, y, Math.round(32 - 8 * k), cream, '');
      text('✨', x - 14, y + 12, 14, cream, '');
    }
  }
}

function draw() {
  const { vw, vh } = viewportSize();
  const w = vw / cam.s;
  const h = vh / cam.s;
  if (cam.fullView) {
    // 整座岛居中落在顶部状态栏和底部操控区之间的安全区，左右木桥与 8 个方位帐篷全可见
    cam.x = (W - w) / 2;
    const safeCenterY = (cam.topPad + (vh - cam.bottomPad)) / 2;
    cam.y = H / 2 - safeCenterY / cam.s;
  } else {
    cam.x = clamp(p.x, w * 0.34, W - w * 0.34) - w / 2;
    cam.y = clamp(p.y, h * 0.33, H - h * 0.33) - h * (vh < 490 ? 0.61 : 0.54);
  }

  c.save();
  c.scale(cam.s, cam.s);
  c.translate(-cam.x + shake * (Math.random() - 0.5), -cam.y + shake * (Math.random() - 0.5));
  c.lineJoin = 'round';
  c.lineCap = 'round';

  landscape();
  supplies();
  for (const e of enemies) tank(e);
  drawTankTrailer();
  tank(p);
  drawTankPassengers();
  drawRescueAnims();

  for (const b of shots) {
    const tail = shift(b, b.a, -20);
    line(tail.x, tail.y, b.x, b.y, b.hostile ? '#f54037aa' : b.color + 'bb', b.hostile ? 7 : 10);
    if (b.hostile) {
      circle(b.x, b.y, 8, '#ff443b', cream, 2);
    } else {
      circle(b.x, b.y, 13, b.color, cream, 2.5);
      text(String(b.power), b.x, b.y + 1, 13, '#15304a', '');
    }
  }

  for (const f of fx) {
    c.globalAlpha = Math.min(1, f.life * 3.5);
    if (f.ring) {
      const pRatio = 1 - f.life / f.maxLife;
      circle(f.x, f.y, 26 + pRatio * 56, '#0000', f.color, 5 * (1 - pRatio));
    } else if (f.bill) {
      drawRmbSprite(f.x, f.y, f.bill, 1.15);
    } else if (f.text) {
      text(f.text, f.x, f.y, 19, f.color);
    } else if (f.track) {
      local(f, f.a, () => {
        for (const y of [-17, 17]) rect(0, y, 5, 10, 1, '#17453340');
      });
    } else {
      circle(f.x, f.y, 9 * f.life, f.color);
    }
  }
  c.globalAlpha = 1;

  // 敌人屏外指示箭头（营救阶段不提前剧透正确方位，仅 15 秒或找错 3 次后才亮箭头）
  const radarTargets = rescueMission && ((t - rescueMission.startedAt > 15) || rescueMission.misses >= 3)
    ? markers.filter((m) => !m.done && m.correct)
    : [];
  for (const o of [...enemies, ...radarTargets]) {
    const x = clamp(o.x, cam.x + 32, cam.x + w - 32);
    const y = clamp(o.y, cam.y + 88, cam.y + h - 46);
    if (x !== o.x || y !== o.y) {
      local(point(x, y), angle(p, o), () => text('➤', 0, 0, 26, o.tent ? '#ffdf49' : '#ff6b55'));
    }
  }

  c.restore();
  drawMiniCompass();
}
