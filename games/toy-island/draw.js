const $ = (id) => document.getElementById(id);
const canvas = $('field');
const c = canvas.getContext('2d');
const cam = { x: 0, y: 0, s: 1, fullView: false, topPad: 96, bottomPad: 112 };
const ink = '#18354b';
const cream = '#fff9dc';

// 预加载真实人民币图片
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

  // 横屏平板与桌面（vw >= vh && vh >= 600）全屏铺满显示整张战场；
  // 竖屏平板与手机（vw < vh 或短边 < 600）保持全屏高清大图跟随镜头，彻底告别大片留白！
  const isWideFull = vw >= vh && vh >= 600;
  if (isWideFull) {
    cam.fullView = true;
    cam.topPad = 0;
    cam.bottomPad = 0;
    cam.s = Math.min(vw / (W - 18), vh / (H - 10));
  } else {
    cam.fullView = false;
    const isPhoneLandscape = vw > vh;
    cam.topPad = isPhoneLandscape ? 54 : 96;
    cam.bottomPad = isPhoneLandscape ? 92 : 164;
    cam.s = isPhoneLandscape
      ? clamp(Math.min(vw / 720, vh / 370), 0.78, 1.05)
      : vw >= 600
        ? clamp(vw / 820, 0.88, 1.15)
        : clamp(Math.min(vw / 500, vh / 620), 0.72, 0.92);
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
  if (r <= 0) return;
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

// 离屏静态地形缓存（按「主题 × 地形布局」分别缓存，上限 8 张防 iPad 内存膨胀，稳跑 60fps）
const terrainCaches = {};
const terrainCacheOrder = [];
const CACHE_PAD = 80;
const CACHE_SCALE = 1.5;

function getTerrainCache(sc, layout) {
  const lay = layout || MAP_LAYOUTS.twinRivers;
  const key = `${sc.id}__${lay.id}`;
  if (terrainCaches[key]) return terrainCaches[key];
  if (terrainCacheOrder.length >= 8) {
    const oldest = terrainCacheOrder.shift();
    delete terrainCaches[oldest];
  }
  const off = document.createElement('canvas');
  off.width = Math.round((W + CACHE_PAD * 2) * CACHE_SCALE);
  off.height = Math.round((H + CACHE_PAD * 2) * CACHE_SCALE);
  const g = off.getContext('2d');
  g.setTransform(CACHE_SCALE, 0, 0, CACHE_SCALE, CACHE_PAD * CACHE_SCALE, CACHE_PAD * CACHE_SCALE);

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

  // 岛屿基底与棋盘纹理
  gRect(0, 14, W, H, 86, sc.earth, '#a3eddf88', 12);
  gRect(0, 0, W, H, 86, sc.ground, sc.rim, 12);
  for (let x = 78; x < W - 50; x += 86) {
    for (let y = 82; y < H - 50; y += 86) {
      if ((x + y) % 172 === 160) gRect(x - 40, y - 40, 86, 86, 0, sc.night ? '#ffffff06' : '#ffffff0c');
      const a = x + Math.sin(y * x) * 28;
      const b = y + Math.cos(x + y) * 24;
      if (sc.id === 'desert') {
        gLine(a - 8, b, a + 8, b + 2, sc.dark + '44', 3);
      } else if (sc.id === 'snow' || sc.id === 'xmas') {
        gCirc(a, b, 3.5, '#ffffffaa');
      } else {
        gLine(a, b, a - 3, b - 6, sc.dark + '75', 3);
        gLine(a + 4, b, a + 7, b - 4, sc.dark + '75', 3);
        if (Math.sin(x * y) > 0.72) {
          gCirc(a + 14, b, 4.5, sc.id === 'rain' ? '#ff6b6b' : cream);
          gCirc(a + 14, b, 2, sc.id === 'rain' ? '#fff' : '#ffb331');
        }
      }
    }
  }

  // 6 套地形专属道路 / 广场 / 圆环跑道（一眼区分不同地图！）
  const roadFill = sc.night
    ? 'rgba(148, 163, 184, 0.22)'
    : (sc.id === 'snow' || sc.id === 'xmas')
      ? 'rgba(148, 186, 214, 0.35)'
      : sc.id === 'desert'
        ? 'rgba(186, 126, 58, 0.34)'
        : 'rgba(246, 224, 168, 0.54)';
  const roadEdge = sc.night ? 'rgba(203, 213, 225, 0.28)' : 'rgba(130, 92, 46, 0.35)';

  if (lay.roadStyle === 'cross') {
    // 十字要塞：纵横石板大道 + 中央要塞石砖庭院
    gRect(110, 382, W - 220, 68, 22, roadFill, roadEdge, 3);
    gRect(602, 110, 76, H - 220, 22, roadFill, roadEdge, 3);
    gRect(488, 276, 304, 236, 26, roadFill, roadEdge, 4);
    for (let tx = 510; tx <= 750; tx += 48) {
      gLine(tx, 282, tx, 506, roadEdge, 1.5);
    }
    for (let ty = 304; ty <= 490; ty += 46) {
      gLine(494, ty, 786, ty, roadEdge, 1.5);
    }
  } else if (lay.roadStyle === 'diagonal') {
    // 错落水乡：连接左上桥与右下桥的斜向石子步道
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = roadEdge; g.lineWidth = 74;
    g.beginPath(); g.moveTo(118, 325); g.lineTo(350, 325); g.lineTo(640, 395); g.lineTo(930, 515); g.lineTo(1162, 515); g.stroke();
    g.strokeStyle = roadFill; g.lineWidth = 64;
    g.beginPath(); g.moveTo(118, 325); g.lineTo(350, 325); g.lineTo(640, 395); g.lineTo(930, 515); g.lineTo(1162, 515); g.stroke();
    g.restore();
  } else if (lay.roadStyle === 'scurve') {
    // 石林峡谷：S 形蛇行峡谷砂石道
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = roadEdge; g.lineWidth = 76;
    g.beginPath();
    g.moveTo(118, 420);
    g.bezierCurveTo(360, 420, 340, 210, 640, 390);
    g.bezierCurveTo(940, 570, 920, 420, 1162, 420);
    g.stroke();
    g.strokeStyle = roadFill; g.lineWidth = 66;
    g.stroke();
    g.restore();
  } else if (lay.roadStyle === 'twinAvenue') {
    // 四桥水镇：南北双通衢大道 + 中央水镇大广场
    gRect(112, 285, W - 224, 60, 18, roadFill, roadEdge, 3);
    gRect(112, 495, W - 224, 60, 18, roadFill, roadEdge, 3);
    gRect(508, 265, 264, 290, 24, roadFill, roadEdge, 4);
    for (let px = 532; px <= 752; px += 44) {
      for (let py = 285; py <= 535; py += 44) {
        if ((px + py) % 88 === 0) gRect(px - 14, py - 14, 28, 28, 5, 'rgba(255,255,255,0.14)');
      }
    }
  } else if (lay.roadStyle === 'ring') {
    // 环形竞技场：中央巨型石板圆环跑道 + 四向辐射通道
    gRect(118, 390, W - 236, 56, 18, roadFill, roadEdge, 2.5);
    gRect(612, 118, 56, H - 236, 18, roadFill, roadEdge, 2.5);
    g.save();
    g.strokeStyle = roadEdge; g.lineWidth = 76;
    g.beginPath(); g.arc(640, 395, 202, 0, TAU); g.stroke();
    g.strokeStyle = roadFill; g.lineWidth = 66;
    g.beginPath(); g.arc(640, 395, 202, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 3; g.setLineDash([14, 14]);
    g.beginPath(); g.arc(640, 395, 202, 0, TAU); g.stroke();
    g.setLineDash([]);
    g.restore();
  } else {
    // 双河草原：柔和的乡间土路连接左右桥与中央风车
    gRect(118, 398, W - 236, 54, 22, roadFill, roadEdge, 2.5);
    gRect(616, 150, 48, 510, 20, roadFill, roadEdge, 2);
  }

  // 场景专属静态地面小景（雨天水洼/蘑菇、沙漠仙人掌、圣诞糖果拐杖、新春福字砖）
  if (sc.id === 'rain') {
    for (const [px, py] of [[440, 320], [835, 315], [470, 520], [820, 490]]) {
      gCirc(px, py, 22, '#2f8fb345', '#a0edf155', 2);
    }
    for (const [mx, my] of [[290, 200], [985, 205], [295, 640], [980, 645]]) {
      gRect(mx - 4, my, 8, 10, 3, '#fff7e6', ink, 1.5);
      gCirc(mx, my, 11, '#ef4444', ink, 2);
      gCirc(mx - 4, my - 3, 2.5, '#fff');
      gCirc(mx + 4, my - 1, 2, '#fff');
    }
  } else if (sc.id === 'desert') {
    for (const [cx, cy] of [[295, 205], [985, 210], [295, 640], [985, 640]]) {
      gRect(cx - 6, cy - 16, 12, 30, 6, '#2f9e44', ink, 2);
      gRect(cx - 16, cy - 8, 12, 7, 3, '#2f9e44', ink, 1.5);
      gRect(cx + 4, cy - 4, 12, 7, 3, '#2f9e44', ink, 1.5);
    }
  } else if (sc.id === 'xmas') {
    for (const [gx, gy] of [[295, 205], [985, 205], [295, 640], [985, 640]]) {
      g.strokeStyle = '#ef4444'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(gx, gy + 14); g.lineTo(gx, gy - 8); g.arc(gx + 8, gy - 8, 8, Math.PI, 0, false); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([5, 5]);
      g.beginPath(); g.moveTo(gx, gy + 14); g.lineTo(gx, gy - 8); g.arc(gx + 8, gy - 8, 8, Math.PI, 0, false); g.stroke();
      g.setLineDash([]);
    }
  } else if (sc.id === 'spring') {
    for (const [fx, fy] of [[295, 205], [985, 205], [295, 640], [985, 640]]) {
      g.save(); g.translate(fx, fy); g.rotate(Math.PI / 4);
      gRect(-14, -14, 28, 28, 4, '#dc2626', '#ffce44', 2.5);
      g.restore();
      gCirc(fx, fy, 4, '#ffce44');
    }
  }

  // 动态按当前地形绘制所有河道 + 跨河宽木桥（支持错位桥、双桥）
  for (const rv of lay.rivers || []) {
    const rx = rv.x;
    const rh = rv.bottom - rv.top;
    gRect(rx - 35, rv.top, 70, rh, 32, sc.dark);
    gRect(rx - 31, rv.top + 8, 62, rh - 16, 29, sc.river, '#b3f3ebaa', 4);
    if (sc.id === 'rain') {
      for (let ly = rv.top + 48; ly < rv.bottom - 40; ly += 68) {
        if (rv.bridges.some((by) => Math.abs(ly - by) < 42)) continue;
        gCirc(rx + (ly % 2 ? 10 : -10), ly, 11, '#2f9e44', '#166534', 1.8);
        gCirc(rx + (ly % 2 ? 12 : -8), ly - 2, 3, '#f472b6');
      }
    }
    for (const by of rv.bridges || []) {
      const topY = by - 28;
      // 桥墩压在河岸两侧草地上
      gRect(rx - 62, topY - 4, 16, 64, 5, '#7c4a26', ink, 2);
      gRect(rx + 46, topY - 4, 16, 64, 5, '#7c4a26', ink, 2);
      // 桥面木板对称居中跨过整条小河（rx - 57 .. rx + 57）
      gRect(rx - 57, topY, 114, 56, 6, '#c87d3b', '#6b3a19', 2.5);
      for (let i = 0; i < 6; i++) {
        gRect(rx - 54 + i * 18.2, topY + 2, 16, 52, 3, i % 2 ? '#eda65f' : '#e0954b', '#874c24', 1.5);
      }
      // 上下木护栏
      gRect(rx - 58, topY - 4, 116, 7, 3, '#9a5828', ink, 1.8);
      gRect(rx - 58, topY + 53, 116, 7, 3, '#9a5828', ink, 1.8);
    }
  }

  // 岛内特色荷塘 / 绿洲水池（错落水乡等地图专属实体水域）
  for (const pond of lay.ponds || []) {
    const pr = pond.r || 30;
    gCirc(pond.x, pond.y, pr + 6, sc.dark);
    gCirc(pond.x, pond.y, pr, sc.river, '#b3f3ebcc', 3.5);
    gCirc(pond.x - pr * 0.3, pond.y - pr * 0.2, 10, '#2f9e44', '#166534', 1.6);
    gCirc(pond.x + pr * 0.3, pond.y + pr * 0.25, 8, '#38a169', '#166534', 1.5);
    gCirc(pond.x - pr * 0.25, pond.y - pr * 0.22, 3.5, '#f472b6');
  }

  // 岛屿四周主题树木（圣诞/雪原画松树，沙漠画棕榈，其余画圆树冠）
  const drawBorderTree = (x, y) => {
    gCirc(x + 5, y + 7, 21, '#22453730');
    gRect(x - 5, y - 13, 10, 24, 4, '#8b4e2f');
    if (sc.id === 'xmas' || sc.id === 'snow') {
      g.fillStyle = sc.tree1;
      g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 22, y - 6); g.lineTo(x - 22, y - 6); g.closePath(); g.fill();
      g.fillStyle = sc.tree2;
      g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + 17, y - 18); g.lineTo(x - 17, y - 18); g.closePath(); g.fill();
      gCirc(x, y - 46, 4, sc.id === 'xmas' ? '#ffce44' : '#ffffff');
      if (sc.id === 'xmas') {
        gCirc(x - 7, y - 22, 3, '#ef4444');
        gCirc(x + 7, y - 14, 3, '#60efff');
      }
    } else if (sc.id === 'desert') {
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI + k * (Math.PI / 4);
        g.strokeStyle = sc.tree2; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + Math.cos(a) * 20, y - 16 + Math.sin(a) * 14); g.stroke();
      }
      gCirc(x, y - 16, 6, '#92400e');
    } else {
      gCirc(x, y - 14, 23, sc.tree1);
      gCirc(x, y - 21, 21, sc.tree2);
      gCirc(x - 6, y - 27, 12, '#ffffff30');
      if (sc.id === 'night') gCirc(x + 10, y - 22, 3.5, '#fde047');
    }
  };

  for (let i = 0; i < 17; i++) {
    const tx = 55 + i * 72;
    drawBorderTree(tx, 47 + 12 * Math.sin(i));
    drawBorderTree(tx, 827 + 9 * Math.cos(i));
  }
  for (let y = 126; y < 780; y += 76) {
    // 在左右树林正中 y=420 留出 140px 宽的「西入东出」石拱过关通道，彻底避开顶部/底部 HUD！
    if (Math.abs(y - 420) < 76) continue;
    drawBorderTree(26, y);
    drawBorderTree(W - 27, y);
  }

  terrainCaches[key] = off;
  terrainCacheOrder.push(key);
  return off;
}

// 4 大高辨识度地图核心地标（大风车 / 小红房子 / 许愿喷泉 / 大灯塔）+ 地面罗盘
function drawCentralLandmark() {
  const sc = info.scene;
  const lm = info.landmark || LANDMARKS.windmill;
  const compass = usesCompass(save.n);
  const labels = compass ? ['北', '南', '西', '东'] : ['上', '下', '左', '右'];
  const activeRef = rescueMission && rescueMission.dir.ref === lm.id;

  local(point(640, 390), 0, () => {
    if (activeRef) {
      const pulse = 86 + Math.sin(t * 7) * 6;
      circle(0, 10, pulse, '#ffdf491e', '#ffdf49cc', 4);
    }
    circle(0, 10, 82, '#fff9dc26', '#fff9dc99', 3);
    circle(0, 10, 56, '#fff9dc16', '#fff9dc66', 2);
    line(0, -68, 0, 88, '#fff9dc55', 2.5);
    line(-78, 10, 78, 10, '#fff9dc55', 2.5);

    const pts = [[0, -78], [0, 98], [-88, 10], [88, 10]];
    pts.forEach(([lx, ly], idx) => {
      circle(lx, ly, 17, idx === 0 ? '#ef5350' : '#4f2a10dd', '#fffce8', 2.5);
      text(labels[idx], lx, ly + 1, 16, '#fffce8', '');
    });

    if (lm.id === 'house') {
      // 🏠 小红房子（红瓦斜顶 + 烟囱冒白烟 + 拱形木门 + 暖黄小窗）
      circle(0, 22, 30, '#15304a33');
      rect(10, -34, 9, 20, 3, '#9a5828', ink, 2);
      const puff = (t * 16) % 24;
      circle(15 + Math.sin(t * 3) * 3, -38 - puff * 0.7, 5 + puff * 0.14, `rgba(255,255,255,${0.7 - puff / 38})`);
      rect(-22, -6, 44, 34, 5, '#fff6df', '#7c4a26', 2.5);
      c.fillStyle = '#e04838'; c.strokeStyle = ink; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-30, -4); c.lineTo(0, -32); c.lineTo(30, -4); c.closePath(); c.fill(); c.stroke();
      rect(-7, 8, 14, 20, 5, '#c87d3b', ink, 2);
      circle(-13, 6, 5, sc.night ? '#fde047' : '#7dd3fc', ink, 1.8);
      circle(13, 6, 5, sc.night ? '#fde047' : '#7dd3fc', ink, 1.8);
      if (sc.id === 'xmas') text('★', 0, -36, 15, '#ffdf49', '#b45309');
      if (sc.id === 'spring') { circle(-20, 0, 5, '#ef4444', '#ffce44', 1.5); circle(20, 0, 5, '#ef4444', '#ffce44', 1.5); }
    } else if (lm.id === 'fountain') {
      // ⛲ 许愿喷泉（双层白石水池 + 动态喷涌闪亮蓝水花）
      circle(0, 12, 33, '#15304a2c');
      circle(0, 8, 30, '#e2e8f0', '#475569', 2.8);
      circle(0, 8, 24, '#38bdf8', '#bae6fd', 2);
      const rip = 10 + ((t * 14) % 13);
      circle(0, 8, rip, '#0000', 'rgba(255,255,255,0.6)', 1.8);
      circle(0, 6, 13, '#f8fafc', '#64748b', 2.2);
      circle(0, 6, 8, '#7dd3fc');
      for (let i = 0; i < 6; i++) {
        const a = t * 2.4 + (i * TAU) / 6;
        const dropR = 11 + Math.abs(Math.sin(t * 5 + i)) * 9;
        circle(Math.cos(a) * dropR, 6 + Math.sin(a) * dropR * 0.7 - 4, 3.2, '#e0f2fe');
      }
      circle(0, -3 - Math.abs(Math.sin(t * 6)) * 5, 5, '#bae6fd', '#fff', 1.5);
    } else if (lm.id === 'lighthouse') {
      // 🗼 大灯塔（红白条纹塔身 + 旋转金色探照光束！）
      circle(0, 22, 28, '#15304a33');
      c.save();
      c.translate(0, -24);
      c.rotate(t * 1.15);
      c.fillStyle = sc.night ? 'rgba(254, 240, 138, 0.36)' : 'rgba(254, 240, 138, 0.24)';
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 96, -0.34, 0.34); c.closePath(); c.fill();
      c.restore();
      c.fillStyle = '#fffdf6'; c.strokeStyle = ink; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-16, 26); c.lineTo(-10, -22); c.lineTo(10, -22); c.lineTo(16, 26); c.closePath(); c.fill(); c.stroke();
      rect(-14, 6, 28, 10, 2, '#ef4444');
      rect(-11, -12, 22, 9, 2, '#ef4444');
      rect(-12, -26, 24, 6, 2, '#475569', ink, 1.8);
      circle(0, -31, 8, '#fde047', '#b45309', 2);
      c.fillStyle = '#dc2626'; c.strokeStyle = ink; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-11, -35); c.lineTo(0, -47); c.lineTo(11, -35); c.closePath(); c.fill(); c.stroke();
    } else {
      // 经典大风车（带实体底座阴影，夜里亮暖黄窗灯，节庆加彩灯点缀）
      circle(0, 20, 28, '#15304a33');
      rect(-17, -24, 34, 52, 6, cream, '#985330', 2.5);
      rect(-7, 4, 14, 24, 4, sc.night ? '#fde047' : '#965139', ink, 1.5);
      local(point(0, -22), performance.now() * 0.0007, () => {
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          rect(1, -5, 34, 10, 3, '#fff6c6', '#bf5439');
          rect(24, -4, 10, 8, 2, '#ef6549');
        }
      });
      circle(0, -22, 7, '#ffc836', ink);
    }

    // 在地标脚下挂一块小小的木制地标名牌，帮小朋友一眼记住参照物名字！
    rect(-36, 30, 72, 20, 8, activeRef ? '#ffdf49' : '#4f2a10dd', '#fffce8', 1.8);
    text(lm.name, 0, 41, 11.5, activeRef ? '#3f220f' : '#fffce8', '');
  });
}

// 🏰 西入东出石拱通道（西侧驶入新关，东侧过关打开让坦克直接冲进下一关，与顶部/底部 HUD 零重叠！）
function drawArchGates() {
  // 西侧入口石拱门 (28, 420)
  local(point(28, 420), 0, () => {
    rect(-34, -52, 72, 104, 8, '#e8cfa0', '#8c5a2b', 2);
    rect(-26, -68, 48, 22, 6, '#94a3b8', '#4f2a10', 2.5);
    rect(-26, 46, 48, 22, 6, '#94a3b8', '#4f2a10', 2.5);
    circle(-2, -57, 7, '#cbd5e1', '#4f2a10', 2);
    circle(-2, 57, 7, '#cbd5e1', '#4f2a10', 2);
  });

  // 东侧出口石拱门 (W - 28, 420)
  local(point(W - 28, 420), 0, () => {
    rect(-40, -54, 76, 108, 8, gateOpen ? '#fff1b8' : '#d6c39c', '#8c5a2b', 2);
    // 上下厚重石柱
    rect(-24, -70, 52, 24, 6, '#94a3b8', '#4f2a10', 2.5);
    rect(-24, 46, 52, 24, 6, '#94a3b8', '#4f2a10', 2.5);
    // 右侧石拱门楣
    rect(12, -72, 18, 144, 8, '#cbd5e1', '#4f2a10', 2.5);

    if (gateOpen) {
      const glow = 0.48 + 0.35 * Math.sin(t * 7);
      rect(-24, -44, 46, 88, 6, `rgba(255, 223, 73, ${glow})`);
      circle(-12, -58, 8, '#ff9f43', '#fffdf0', 2);
      circle(-12, 58, 8, '#ff9f43', '#fffdf0', 2);
      const bob = Math.sin(t * 8) * 5;
      rect(-86 + bob, -16, 74, 32, 10, '#ffdf49', '#4f2a10', 2.5);
      text('下一关 ▶', -49 + bob, 1, 13.5, '#3f220f', '');
    } else if (typeof sonicGate !== 'undefined' && sonicGate && !sonicGate.done) {
      // 📣 关底石拱门声波终结技：震动中的彩虹金色声波屏障 + 能量裂纹进度！
      const en = clamp(sonicGate.energy || 0, 0, 100);
      const vib = (sonicGate.voiceLevel || 0) * 10 + (en > 0 ? Math.sin(t * 28) * 2.5 : 0);
      rect(-14 + vib * 0.4, -44, 32, 88, 4, '#6b3b16', '#4f2a10', 2.5);
      for (let gy = -32; gy <= 32; gy += 16) line(-14, gy, 18, gy, '#4f2a10', 3);
      c.save();
      c.translate(-20, 0);
      const ringR = 46 + Math.sin(t * 10) * 4 + (sonicGate.voiceLevel || 0) * 18;
      circle(0, 0, ringR, `rgba(253, 224, 71, ${0.18 + en * 0.003})`, '#fde047', 3.5);
      circle(0, 0, ringR * 0.72, 'rgba(56, 189, 248, 0.16)', '#38bdf8', 2.4);
      // 随声波能量增长出现金色裂纹
      if (en >= 25) { line(-18, -28, 12, 6, '#fff7cc', 2.8); line(12, 6, -8, 30, '#fde047', 2.4); }
      if (en >= 60) { line(-24, 12, 16, -20, '#fff7cc', 3.2); line(-6, -34, 10, 32, '#fb7185', 2.5); }
      c.restore();
      rect(-96, -20, 82, 40, 11, '#fff8db', '#d97706', 2.6);
      text('📣 声波破门', -55, -6, 11.5, '#b45309', '');
      text(`${Math.round(en)}%`, -55, 11, 13, '#dc2626', '');
    } else if (poemStage && poemStage.mode !== 'pillar' && !poemStage.done) {
      // 📜 双层仪式感诗文封印：外层蓝金法阵 + 内层赤金法阵，第1层震碎后仅剩内层加速旋转！
      rect(-14, -44, 32, 88, 4, '#6b3b16', '#4f2a10', 2.5);
      for (let gy = -32; gy <= 32; gy += 16) line(-14, gy, 18, gy, '#4f2a10', 3);
      const isLayer2 = poemStage.totalLayers === 2 && poemStage.layer === 2;
      const chainCol = isLayer2 ? '#fb7185cc' : '#ffce44cc';
      line(-16, -42, 18, 42, chainCol, 3.5);
      line(-16, 42, 18, -42, chainCol, 3.5);
      const pulse = 0.65 + 0.35 * Math.sin(t * (isLayer2 ? 8 : 5));
      c.save();
      c.translate(-22, 0);
      // 外层蓝金封印环（仅第 1 层未破时显示）
      if (poemStage.totalLayers === 2 && poemStage.layer === 1) {
        circle(0, 0, 56 + pulse * 4, `rgba(56, 189, 248, ${0.14 * pulse})`, '#38bdf8dd', 2.8);
      }
      circle(0, 0, 44 + pulse * 4, isLayer2 ? `rgba(251, 113, 133, ${0.22 * pulse})` : `rgba(255, 223, 73, ${0.18 * pulse})`, isLayer2 ? '#fb7185ee' : '#ffdf49cc', 2.5);
      c.rotate(t * (isLayer2 ? 1.8 : 0.9));
      c.strokeStyle = isLayer2 ? '#fda4afee' : '#ffce44dd';
      c.lineWidth = 2.2;
      c.setLineDash([10, 8]);
      c.beginPath(); c.arc(0, 0, 35, 0, TAU); c.stroke();
      c.setLineDash([]);
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU) / 6;
        circle(Math.cos(a) * 35, Math.sin(a) * 35, 4, isLayer2 ? '#ffe4e6' : '#fff7cc', isLayer2 ? '#be123c' : '#b45309', 1.4);
      }
      c.restore();
      const hitN = poemStage.hitChars || 0;
      const totN = poemStage.totalChars || 10;
      rect(-92, -20, 78, 40, 11, isLayer2 ? '#fff1f2' : '#fff8db', isLayer2 ? '#be123c' : '#b45309', 2.4);
      const layerTag = poemStage.totalLayers === 2 ? (isLayer2 ? '🔥 2/2层' : '📜 1/2层') : '📜 封印';
      text(layerTag, -53, -6, 12, isLayer2 ? '#be123c' : '#9a241b', '');
      text(`${hitN}/${totN}`, -53, 11, 11.5, isLayer2 ? '#e11d48' : '#b45309', '');
    } else {
      // 战斗未结束时，木制铁栅栏紧闭
      rect(-14, -44, 32, 88, 4, '#8c5223', '#4f2a10', 2.5);
      for (let gy = -32; gy <= 32; gy += 16) line(-14, gy, 18, gy, '#4f2a10', 3);
      line(2, -44, 2, 44, '#4f2a10', 3);
    }
  });
}

// 📜 古诗靶场 / 第 1 波古诗阵地护盾石柱渲染（置顶草丛之上 + 能量链接光束 + 连错2次金色指引光圈）
function drawPoemTargets() {
  if (!poemStage || poemStage.done) return;
  const stageLines = poemStage.lines || poemStage.poem.lines || [];
  const verse = stageLines[poemStage.lineIdx] || '';
  const expectedChar = verse[poemStage.charIdx];
  const showGuide = (poemStage.wrongStreak || 0) >= 2;
  const isPillar = poemStage.mode === 'pillar';

  // 🛡️ 第 1 波古诗护盾石柱：先画石柱射向被保护敌车的蓝金能量光束！
  if (isPillar) {
    const shielded = enemies.filter((e) => e.hp > 0 && e.poemShielded);
    for (const tg of poemStage.targets) {
      if (tg.hit) continue;
      for (const e of shielded) {
        line(tg.x, tg.y - 6, e.x, e.y, 'rgba(56, 189, 248, 0.36)', 4 + Math.sin(t * 10 + tg.x) * 1.2);
        line(tg.x, tg.y - 6, e.x, e.y, 'rgba(254, 240, 138, 0.55)', 1.6);
      }
    }
  }

  for (const tg of poemStage.targets) {
    if (tg.hit) continue;
    const isLocked = aimedEnemy === tg;
    const isGuided = showGuide && tg.char === expectedChar;
    const wob = tg.wobble > 0 ? Math.sin(t * 48) * 7 * (tg.wobble / 0.55) : 0;
    const pop = clamp((tg.spawnAge ?? 1) / 0.32, 0.25, 1);
    const sc = pop < 1 ? (0.5 + 0.5 * pop + Math.sin(pop * Math.PI) * 0.16) : 1;

    local(point(tg.x + wob, tg.y), 0, () => {
      c.scale(sc, sc);
      if (isPillar) {
        // 🏛️ 敌军古诗护盾石柱：青金符文方碑 + 悬浮晶冠
        circle(0, 26, 30, isGuided ? 'rgba(255, 223, 73, 0.45)' : 'rgba(56, 189, 248, 0.28)', isGuided ? '#ffdf49' : '#38bdf8', 2.4);
        rect(-26, 18, 52, 14, 5, '#475569', '#1e293b', 2.4);
        rect(-22, -30, 44, 52, 9, '#cbd5e1', '#1e293b', 2.8);
        rect(-17, -25, 34, 42, 6, isGuided ? '#fef08a' : isLocked ? '#e0f2fe' : '#f8fafc', isGuided ? '#d97706' : '#0284c7', 2.2);
        // 顶冠能量晶石
        const bob = Math.sin(t * 6 + tg.x) * 2.5;
        circle(0, -37 + bob, 8, '#38bdf8', '#fffce8', 2);
        text(tg.char, 0, -2, 31, '#0f172a', '');
      } else {
        // 柔和金色阵法底座 + 地面影子
        circle(0, 24, 30, isGuided ? 'rgba(255, 223, 73, 0.45)' : 'rgba(255, 232, 160, 0.28)', isGuided ? '#ffdf49' : '', 2.5);
        line(-18, 8, -26, 32, '#7c4a26', 6);
        line(18, 8, 26, 32, '#7c4a26', 6);
        line(0, 12, 0, 34, '#6b3b16', 5);
        // 靶盘外圈（胡桃木框 + 奶油靶纸）
        circle(0, 0, 35, '#b5743a', '#4f2a10', 3.2);
        circle(0, 0, 29, isGuided ? '#fff3a1' : isLocked ? '#fff9d6' : '#fdf6e3', isGuided ? '#d97706' : isLocked ? '#d9483b' : '#d6a449', 2.8);
        // 大号粗体汉字（一眼看清！）
        text(tg.char, 0, 2, 33, '#3f220f', '');
      }

      // 连错 2 次自动解围：给下一个正确汉字靶子套上金色跳动光圈 + 提示箭头！
      if (isGuided) {
        const gp = Math.sin(t * 9) * 5;
        circle(0, 0, 44 + gp * 0.5, '#0000', '#ffdf49', 4);
        rect(-30, -64 + gp, 60, 22, 10, '#ffdf49', '#4f2a10', 2);
        text('👇 点我', 0, -52 + gp, 12.5, '#3f220f', '');
      }

      // 被锁定时画四角金色准星！
      if (isLocked) {
        const pulse = Math.sin(t * 8) * 3;
        const r = 41 + pulse;
        const cl = 11;
        c.strokeStyle = '#ffdf49';
        c.lineWidth = 3.5;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          c.beginPath();
          c.moveTo(sx * r, sy * (r - cl));
          c.lineTo(sx * r, sy * r);
          c.lineTo(sx * (r - cl), sy * r);
          c.stroke();
        }
      }
    });
  }
}

// ✨ 破封仪式感：打中汉字后，金色符文流星沿发光弧线飞入东侧石拱封印门！
function drawRuneOrbs() {
  for (const orb of runeOrbs) {
    const k = clamp(orb.age / orb.dur, 0, 1);
    const ease = 1 - Math.pow(1 - k, 2);
    const x = orb.sx + (orb.tx - orb.sx) * ease;
    const y = orb.sy + (orb.ty - orb.sy) * ease - Math.sin(k * Math.PI) * 90;
    // 发光彗尾
    for (let i = 1; i <= 5; i++) {
      const tk = Math.max(0, k - i * 0.04);
      const te = 1 - Math.pow(1 - tk, 2);
      const tx = orb.sx + (orb.tx - orb.sx) * te;
      const ty = orb.sy + (orb.ty - orb.sy) * te - Math.sin(tk * Math.PI) * 90;
      circle(tx, ty, Math.max(2, 14 - i * 2.2), `rgba(255, 223, 73, ${0.65 - i * 0.1})`);
    }
    circle(x, y, 20, '#fff7cc', '#f59e0b', 3);
    text(orb.char, x, y + 1, 18, '#7c2d12', '');
  }
}

// 🎇 破封大高潮：全诗震碎封印时的金色卷轴横幅庆典！
function drawSealShatter(vw, vh) {
  if (!sealShatter) return;
  const k = clamp(sealShatter.age / sealShatter.dur, 0, 1);
  const alpha = k < 0.15 ? k / 0.15 : k > 0.78 ? (1 - k) / 0.22 : 1;
  const scale = k < 0.2 ? 0.75 + 0.25 * (k / 0.2) : 1;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.translate(vw / 2, vh * 0.36);
  c.scale(scale, scale);
  const bw = Math.min(540, vw - 40);
  rect(-bw / 2, -52, bw, 104, 24, '#fdf6e3', '#4f2a10', 4.5);
  rect(-bw / 2 + 6, -46, bw - 12, 92, 19, '#fff9e6', '#d6a449', 3);
  text(`🎇 封印已破 · ${sealShatter.title}`, 0, -18, 22, '#b45309', '');
  text(sealShatter.couplet, 0, 20, Math.min(24, Math.floor((bw - 40) / 13)), '#3f220f', '');
  c.restore();
}

// 丝滑过关云雾/绘本幕布转场
function drawStageCurtain(vw, vh) {
  if (!stageTransition) return;
  const k = clamp(stageTransition.age / stageTransition.dur, 0, 1);
  const alpha = stageTransition.mode === 'exit'
    ? clamp((k - 0.35) / 0.65, 0, 1)
    : clamp(1 - k / 0.55, 0, 1);
  if (alpha <= 0.01) return;
  c.save();
  c.fillStyle = `rgba(253, 246, 227, ${alpha * 0.92})`;
  c.fillRect(0, 0, vw, vh);
  c.restore();
}

// 场景专属实体障碍物（石头/夜灯/仙人掌岩/雪人/圣诞礼物堆，不可碾穿！）
function drawThemeObstacle(b) {
  const sc = info.scene;
  local(b, 0, () => {
    circle(2, 10, 23, '#15304a33');
    if (sc.id === 'xmas') {
      rect(-20, -18, 40, 36, 6, b.variant ? '#ef4444' : '#22c55e', ink, 2.5);
      rect(-4, -18, 8, 36, 0, '#ffce44');
      rect(-20, -4, 40, 8, 0, '#ffce44');
      circle(-6, -21, 5, '#ffce44', ink, 1.5);
      circle(6, -21, 5, '#ffce44', ink, 1.5);
    } else if (sc.id === 'spring') {
      // 🧧 新春红金鞭炮灯笼堆 / 金元宝障碍
      if (b.variant) {
        rect(-22, -4, 44, 20, 9, '#f59e0b', '#7c2d12', 2.5);
        circle(0, -6, 13, '#fde047', '#b45309', 2.5);
        text('¥', 0, -5, 13, '#9a241b', '');
      } else {
        circle(0, -2, 18, '#dc2626', '#ffce44', 2.5);
        rect(-8, -22, 16, 6, 2, '#ffce44', ink, 1.5);
        rect(-8, 14, 16, 6, 2, '#ffce44', ink, 1.5);
        text('福', 0, -1, 15, '#ffdf49', '#7f1d1d');
      }
    } else if (sc.id === 'snow') {
      circle(0, 5, 19, '#ffffff', ink, 2.5);
      circle(0, -13, 13, '#ffffff', ink, 2.5);
      rect(-11, -3, 22, 6, 3, '#ef4444', ink, 1.5);
      circle(-4, -15, 2, ink); circle(4, -15, 2, ink);
      circle(0, -11, 2.5, '#f97316');
    } else if (sc.id === 'night') {
      circle(0, -8, 42, '#fde04724');
      rect(-5, -14, 10, 32, 4, '#334155', ink, 2);
      circle(0, -18, 13, '#fef08a', '#f59e0b', 2.5);
    } else if (sc.id === 'desert') {
      circle(-4, 2, 18, '#c28546', '#7c4a26', 2.5);
      circle(10, 6, 13, '#d49a5a', '#7c4a26', 2);
      rect(-4, -22, 8, 22, 4, '#2f9e44', ink, 2);
    } else {
      circle(-4, 2, 19, '#94a3b8', '#475569', 2.5);
      circle(10, 6, 14, '#cbd5e1', '#475569', 2);
      circle(-8, -4, 6, '#ffffff55');
    }
  });
}

// 动态摇晃草丛（碾进去沙沙晃动，不再死板贴图）
function drawRustlingBushes() {
  const sc = info.scene;
  grass.forEach(([x, y], idx) => {
    const sh = bushShake[idx] || 0;
    const wob = sh > 0 ? Math.sin(t * 42) * 5 * (sh / 0.45) : Math.sin(t * 2 + idx) * 1;
    for (let j = 0; j < 6; j++) {
      const dx = x + j * 13 + wob;
      const dy = y + Math.sin(j) * 5;
      circle(dx, dy + 3, 14, sc.tree1);
      circle(dx, dy - 3, 13, sc.tree2);
      circle(dx - 3, dy - 8, 5, sc.id === 'snow' || sc.id === 'xmas' ? '#ffffffaa' : '#ffffff38');
    }
  });
}

function landscape() {
  const sc = info.scene;
  // 全屏无缝绿地/雪原/沙漠铺满底色，彻底告别大块海水留白！
  rect(-2500, -1600, 6400, 4200, 0, sc.ground);

  const lay = info.layout || MAP_LAYOUTS.twinRivers;
  const cached = getTerrainCache(sc, lay);
  c.drawImage(cached, -CACHE_PAD, -CACHE_PAD, W + CACHE_PAD * 2, H + CACHE_PAD * 2);

  // 圣诞彩灯串 / 新春大红灯笼串（动态闪烁）
  if (sc.id === 'xmas') {
    const cols = ['#ff4757', '#ffce44', '#2ed573', '#38bdf8'];
    const blink = Math.floor(t * 3);
    for (let i = 0; i < 18; i++) {
      const col = cols[(i + blink) % cols.length];
      circle(100 + i * 64, 10, 5, col, '#fff', 1.5);
      circle(100 + i * 64, H - 8, 5, cols[(i + blink + 2) % cols.length], '#fff', 1.5);
    }
  } else if (sc.id === 'spring') {
    for (let i = 0; i < 12; i++) {
      const sway = Math.sin(t * 3 + i) * 3;
      circle(110 + i * 96 + sway, 12, 8, '#ef4444', '#ffce44', 2);
      circle(110 + i * 96 - sway, H - 10, 8, '#ef4444', '#ffce44', 2);
    }
  }

  for (const rv of lay.rivers || []) {
    for (let y = rv.top + 30; y < rv.bottom - 24; y += 50) {
      if (rv.bridges.some((by) => Math.abs(y - by) < 34)) continue;
      rect(rv.x - 15 + 8 * Math.cos(y + t), y, 22, 4, 2, '#a0edf199');
    }
    const activeBridge = rescueMission && rescueMission.dir.ref === rv.ref;
    if (usesBridgeLandmark(save.n) || activeBridge) {
      const tagY = (rv.bridges[0] || 427) + 36;
      rect(rv.x - 36, tagY, 72, 24, 9, activeBridge ? '#ffce44' : '#4f2a10dd', '#fffce8', 2);
      text(rv.label, rv.x, tagY + 13, 13, activeBridge ? '#3f220f' : '#fffce8', '');
    }
  }
  for (const pond of lay.ponds || []) {
    const rPulse = 10 + Math.sin(t * 2.5 + pond.x) * 4;
    circle(pond.x, pond.y, rPulse, '#0000', '#b3f3eb88', 2);
  }

  drawArchGates();
  drawCentralLandmark();

  for (const b of blocks) {
    if (b.hp <= 0 || b.kind === 'pond' || b.kind === 'landmark') continue;
    if (b.kind === 'rock') {
      drawThemeObstacle(b);
      continue;
    }
    local(b, 0, () => {
      const box = b.kind === 'box';
      rect(-22, -17, 44, 44, 6, '#844338');
      rect(-22, -24, 44, 42, 6, box ? '#e7a44d' : (sc.id === 'snow' || sc.id === 'xmas' ? '#7dd3fc' : '#d86a4c'), '#924835');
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

function drawRmbSprite(x, y, bill, scale = 1) {
  const im = rmbImages[bill.value];
  const readyImg = im && im.complete && im.naturalWidth > 0;
  if (bill.kind === 'coin') {
    const r = 17 * scale;
    if (readyImg) {
      c.save();
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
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
      c.beginPath(); c.roundRect(x - bw / 2, y - bh / 2, bw, bh, 4); c.clip();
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
  if (d.seed) {
    circle(d.x, d.y, 17, '#dcfce7ee', '#16a34a', 2.8);
    text('🌱', d.x, d.y, 19, cream, '');
    return;
  }
  if (d.gem) {
    const glow = 18 + Math.sin(t * 7 + d.x) * 2.5;
    circle(d.x, d.y, glow, d.gem.color + '44', '#fffdf0', 2.5);
    text(d.gem.icon, d.x, d.y + 1, 20, cream, '');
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
    rect(m.x - 28, y - 16, 56, 32, 10, '#64748b88', '#e2e8f0', 2);
    text('空', m.x, y, 16, '#fffce8', ink);
    return;
  }

  const showRadarHelp = m.correct && rescueMission && ((t - rescueMission.startedAt > 15) || rescueMission.misses >= 3);
  if (showRadarHelp) {
    const pulse = 36 + 10 * Math.sin(t * 6);
    circle(m.x, y, pulse, '#ffdf4935', '#ffdf49', 4);
  }

  const roofCol = info.scene.id === 'xmas' ? '#dc2626' : '#e76f51';
  const doorCol = info.scene.id === 'xmas' ? '#22c55e' : '#f4a261';
  c.save();
  c.beginPath();
  c.moveTo(m.x, y - 36); c.lineTo(m.x + 36, y + 18); c.lineTo(m.x - 36, y + 18); c.closePath();
  c.fillStyle = roofCol; c.fill(); c.lineWidth = 3.5; c.strokeStyle = cream; c.stroke();

  c.beginPath();
  c.moveTo(m.x, y - 36); c.lineTo(m.x + 15, y + 18); c.lineTo(m.x - 15, y + 18); c.closePath();
  c.fillStyle = doorCol; c.fill();
  c.restore();

  circle(m.x, y - 2, 14, '#15304a', cream, 2.5);
  text('?', m.x, y - 1, 18, '#ffdf49', '');
  text('神秘营地', m.x, y + 32, 14, '#fffce8', ink);
}

// 6 种差异化玩具敌车造型 + 3 大 Boss 专属造型 + 玩家皮肤与夜间车灯！
function tank(o) {
  const me = o === p;
  const boss = o.boss;
  const isAimed = !me && o === aimedEnemy;
  const skin = (typeof TANK_SKINS !== 'undefined' && TANK_SKINS[save.skin || 0]) || { body: '#209deb', top: '#69d5ff' };
  const paint = me
    ? [skin.body, skin.top]
    : [
        ['#e84538', '#ff8c59'], // 0: 轮式侦察车
        ['#f17327', '#ffbb44'], // 1: 冲锋楔形车
        ['#7c3aed', '#c4b5fd'], // 2: 重装铁甲堡垒
        ['#be123c', '#fb7185'], // 3: 尖刺冲撞车
        ['#b45309', '#fbbf24'], // 4: 三管散射炮车
        ['#1d4ed8', '#93c5fd'], // 5: 长管狙击车
        ['#991b1b', '#f97316'], // 6: Boss
        ['#0284c7', '#7dd3fc'], // 7: 🚁 奇偶护盾无人机
        ['#9333ea', '#fde047'], // 8: ⚖️ 激光双子战车
        ['#f8fafc', '#4ade80'], // 9: 🚑 维修工程车
        ['#06b6d4', '#cffafe'], // 10: ❄️ 冰霜喷射车
        ['#4d7c0f', '#facc15'], // 11: 💣 滚筒迫击炮车
      ][o.type] || ['#e84538', '#ff8c59'];

  c.save();
  if (me && hiddenInGrass()) c.globalAlpha = 0.68;

  // 夜晚模式：玩家坦克前方车头探照灯光束
  if (me && info.scene.night) {
    local(o, o.a, () => {
      const grad = c.createRadialGradient(20, 0, 10, 140, 0, 190);
      grad.addColorStop(0, 'rgba(255,250,190,0.42)');
      grad.addColorStop(1, 'rgba(255,250,190,0)');
      c.fillStyle = grad;
      c.beginPath(); c.moveTo(14, 0); c.arc(14, 0, 220, -0.45, 0.45); c.closePath(); c.fill();
    });
  }

  local(o, 0, () => {
    c.scale(boss ? 1.78 : me ? 1.15 : 1.04, boss ? 1.78 : me ? 1.15 : 1.04);
    if (me) {
      circle(0, 1, 32, '#fff7bb45', '#fff8b5', 2);
      if (o.shield > 0 || o.immune > 0) circle(0, 0, 37, '#aaffff44', '#9affff', 3);
      if (o.chill > 0) circle(0, 0, 35, 'rgba(56, 189, 248, 0.25)', '#38bdf8', 3);
    }
    if (!me && o.parityShield) {
      const shCol = o.parityShield === 'even' ? '#38bdf8' : '#f59e0b';
      circle(0, 0, 35 + Math.sin(t * 6) * 2, shCol + '28', shCol, 3.5);
    }
    if (!me && o.poemShielded) {
      circle(0, 0, 36 + Math.sin(t * 7) * 2, 'rgba(56, 189, 248, 0.24)', '#38bdf8', 3.2);
      circle(0, 0, 31, 'rgba(254, 240, 138, 0.14)', '#fde047', 1.8);
    }
    if (!me && o.boss && o.bossShield) {
      const rp = 38 + Math.sin(t * 8) * 2.5;
      circle(0, 0, rp, 'rgba(253, 224, 71, 0.26)', '#fde047', 4);
      for (let k = 0; k < 6; k++) {
        const a = t * 1.8 + (k * TAU) / 6;
        circle(Math.cos(a) * rp, Math.sin(a) * rp, 3.5, '#fff7cc', '#d97706', 1.2);
      }
    }
    if (!me && o.boss && o.bossRage && !o.bossShield) {
      circle(0, 0, 35 + Math.sin(t * 14) * 3, 'rgba(239, 68, 68, 0.22)', '#ef4444', 3.2);
    }
    if (!me && o.stun > 0) {
      text('💫', Math.cos(t * 7) * 14, -26, 16, '#fde047');
    }
    if (isAimed) {
      // 显眼的金色锁定脉动光环 + 四角准星括号，让小朋友一眼确认正在瞄准哪辆车！
      const pulse = 36 + Math.sin(t * 7) * 3;
      c.save();
      c.setLineDash([8, 6]);
      circle(0, 0, pulse, '#ffdf491c', '#ffdf49', 3.5);
      c.setLineDash([]);
      const r = pulse + 5;
      const len = 10;
      c.strokeStyle = '#fff59d';
      c.lineWidth = 3.5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        c.beginPath();
        c.moveTo(sx * r, sy * (r - len));
        c.lineTo(sx * r, sy * r);
        c.lineTo(sx * (r - len), sy * r);
        c.stroke();
      }
      c.restore();
    }
    if (o.bounceFlash > 0) circle(0, 0, 34 + o.bounceFlash * 16, '#ff525233', '#ff5252', 4);
    if (o.wind > 0) {
      line(0, 0, Math.cos(o.a) * 380, Math.sin(o.a) * 380, '#ff413866', 3.5);
      circle(0, 0, 32 + o.wind * 10, '#ff493020', '#ff4027', 2.5);
    }

    rect(-22, -13, 49, 40, 12, '#11293746');

    // 车体（11种敌车 + 5种多形态拼音战车 + Boss专属配件）
    local(point(0, 0), o.body, () => {
      if (!me && !boss && o.pinyin) {
        // 🔤 5 种趣味多形态拼音战车（形态完全随机，不绑定声母/韵母/整体认读！）
        const form = o.pinyin.form || 'beetle';
        if (form === 'beetle') {
          // 🐞 发条甲虫车（亮橘圆壳 + 转动黄铜发条钥匙 + 触角）
          for (const wy of [-16, 16]) { rect(-14, wy - 4, 12, 8, 4, '#1e293b', ink, 1.8); rect(4, wy - 4, 12, 8, 4, '#1e293b', ink, 1.8); }
          circle(0, 0, 19, '#f97316', ink, 2.8);
          circle(2, 0, 13, '#fdba74');
          for (const dy of [-6, 6]) { circle(-3, dy, 3, '#4f2a10'); circle(7, dy, 2.4, '#4f2a10'); }
          line(16, -6, 24, -12, ink, 2.2); line(16, 6, 24, 12, ink, 2.2);
          circle(24, -12, 3, '#fde047', ink, 1.5); circle(24, 12, 3, '#fde047', ink, 1.5);
          // 背后转动发条
          local(point(-21, 0), t * 9, () => { rect(-3, -7, 6, 14, 3, '#facc15', ink, 1.8); });
        } else if (form === 'blimp') {
          // 🎈 螺旋桨彩条飞艇车
          c.fillStyle = '#ec4899'; c.strokeStyle = ink; c.lineWidth = 2.8;
          c.beginPath(); c.ellipse(0, 0, 24, 15, 0, 0, TAU); c.fill(); c.stroke();
          rect(-8, -14, 16, 28, 4, '#fbcfe8', ink, 1.6);
          // 尾翼 + 旋转螺旋桨
          rect(-26, -10, 8, 20, 3, '#facc15', ink, 1.8);
          local(point(-28, 0), t * 22, () => { line(0, -10, 0, 10, '#38bdf8', 3.2); });
          circle(11, 0, 5.5, '#e0f2fe', ink, 1.8);
        } else if (form === 'steam') {
          // 🚂 双烟囱蒸汽小车
          for (const wx of [-14, 0, 14]) for (const wy of [-17, 17]) circle(wx, wy, 5.5, '#f59e0b', ink, 2);
          rect(-22, -14, 44, 28, 7, '#0d9488', ink, 2.8);
          rect(-18, -11, 18, 22, 4, '#5eead4', ink, 1.6);
          circle(9, -6, 5, '#1e293b', ink, 1.8);
          circle(9, 6, 5, '#1e293b', ink, 1.8);
          // 烟囱白烟
          circle(9 + Math.sin(t * 7) * 2, -6 - ((t * 16) % 10), 4, 'rgba(255,255,255,0.65)');
        } else if (form === 'rocket') {
          // 🚀 复古火箭履带车
          for (const y of [-16, 16]) rect(-20, y - 4, 40, 8, 3, '#334155', ink, 2);
          c.fillStyle = '#6366f1'; c.strokeStyle = ink; c.lineWidth = 2.8;
          c.beginPath(); c.moveTo(26, 0); c.lineTo(6, -14); c.lineTo(-20, -13); c.lineTo(-20, 13); c.lineTo(6, 14); c.closePath(); c.fill(); c.stroke();
          circle(4, 0, 6.5, '#fef08a', ink, 1.8);
          // 尾部喷焰
          const fl = 8 + Math.sin(t * 28) * 4;
          c.fillStyle = '#fb923c';
          c.beginPath(); c.moveTo(-20, -6); c.lineTo(-20 - fl, 0); c.lineTo(-20, 6); c.closePath(); c.fill();
        } else {
          // 🎪 弹簧小丑星光装甲车
          for (const y of [-17, 17]) rect(-21, y - 5, 42, 10, 4, '#4c1d95', ink, 2);
          rect(-20, -15, 40, 30, 10, '#eab308', ink, 2.8);
          rect(-14, -10, 28, 20, 7, '#ef4444', ink, 1.8);
          circle(0, 0, 7, '#fef08a', ink, 1.8);
          text('★', 0, 1, 11, '#b91c1c', '');
        }
      } else if (!me && !boss && o.type === 7) {
        // 7: 🚁 奇偶护盾四旋翼无人机（四臂高速旋转桨叶）
        for (const [rx, ry] of [[-18, -16], [18, -16], [-18, 16], [18, 16]]) {
          line(0, 0, rx, ry, '#475569', 3.5);
          circle(rx, ry, 8, 'rgba(186, 230, 253, 0.45)', '#0284c7', 1.8);
          local(point(rx, ry), t * 24, () => line(-7, 0, 7, 0, '#0f172a', 2));
        }
        circle(0, 0, 14, paint[0], ink, 2.5);
        circle(0, 0, 7, paint[1]);
      } else if (!me && !boss && o.type === 9) {
        // 9: 🚑 白色绿十字维修工程车 + 闪烁红蓝警灯
        for (const y of [-17, 17]) rect(-22, y - 4, 44, 8, 3, '#1e293b', ink, 2);
        rect(-21, -15, 42, 30, 7, '#f8fafc', ink, 2.8);
        rect(-10, -4, 20, 8, 2, '#16a34a');
        rect(-4, -10, 8, 20, 2, '#16a34a');
        circle(12, 0, 4.5, Math.floor(t * 6) % 2 ? '#ef4444' : '#38bdf8', ink, 1.5);
      } else if (!me && !boss && o.type === 10) {
        // 10: ❄️ 冰霜喷射车
        for (const y of [-17, 17]) rect(-22, y - 5, 44, 10, 4, '#0e7490', ink, 2);
        rect(-20, -15, 40, 30, 8, paint[0], ink, 2.8);
        rect(-15, -11, 28, 22, 6, paint[1]);
      } else if (!me && !boss && o.type === 11) {
        // 11: 💣 滚筒迫击炮车
        for (const y of [-19, 19]) rect(-24, y - 5, 48, 10, 4, '#1e293b', ink, 2.4);
        rect(-22, -17, 44, 34, 6, paint[0], ink, 3);
        rect(-14, -12, 28, 24, 5, paint[1], ink, 1.6);
      } else if (!me && !boss && o.type === 0) {
        // 0: 轮式侦察车（4大橡胶轮 + 圆润车体）
        for (const wx of [-14, 14]) for (const wy of [-19, 19]) rect(wx - 7, wy - 4, 14, 8, 4, '#1e293b', ink, 2);
        rect(-19, -15, 38, 30, 12, paint[0], ink, 3);
        rect(-13, -11, 24, 22, 9, paint[1]);
      } else if (!me && !boss && o.type === 2) {
        // 2: 重装铁甲堡垒（加宽双履带 + 铆钉装甲）
        for (const y of [-20, 20]) rect(-25, y - 6, 50, 12, 4, '#1e293b', ink, 2.5);
        rect(-24, -19, 48, 38, 6, paint[0], ink, 3);
        rect(-18, -14, 36, 28, 4, paint[1], ink, 1.5);
        for (const rx of [-14, 14]) for (const ry of [-10, 10]) circle(rx, ry, 2.2, '#ede9fe');
      } else if (!me && !boss && o.type === 3) {
        // 3: 尖刺冲撞车（前铲3根银色冲撞尖刺）
        for (const y of [-17, 17]) rect(-23, y - 5, 46, 10, 4, '#1e293b', ink, 2);
        for (const sy of [-12, 0, 12]) {
          c.fillStyle = '#e2e8f0'; c.strokeStyle = ink; c.lineWidth = 2;
          c.beginPath(); c.moveTo(20, sy - 4); c.lineTo(32, sy); c.lineTo(20, sy + 4); c.closePath(); c.fill(); c.stroke();
        }
        rect(-21, -16, 42, 32, 7, paint[0], ink, 3);
        rect(-16, -12, 30, 24, 5, paint[1]);
      } else {
        // 玩家 / 1:突击车 / 4:三管车 / 5:狙击车 / Boss
        const treadShift = Math.floor((o.wheel || t * 8) % 8);
        for (const y of [-17, 17]) {
          rect(-23, y - 6, 46, 12, 5, '#223440', ink);
          for (let x = -18 + (treadShift % 4); x < 20; x += 8) rect(x, y - 4, 5, 8, 2, '#536478');
        }
        if (boss && info.zone === 0) {
          // Zone 0 Boss: 巨钳铁甲蟹双钳动画！
          const snap = Math.sin(t * 7) * 5;
          for (const side of [-1, 1]) {
            line(14, side * 14, 28, side * (22 + snap * 0.4), '#dc2626', 6);
            circle(31, side * (23 + snap * 0.4), 10, '#ef4444', ink, 2.5);
          }
        }
        if (boss && info.zone === 1) {
          // Zone 1 Boss: 装甲蜈蚣节甲侧翼
          for (let sx = -16; sx <= 12; sx += 14) rect(sx - 5, -24, 10, 48, 4, '#f59e0b', ink, 2);
        }
        rect(-21, -16, 42, 32, 7, paint[0], ink, 3);
        rect(-17, -13, 31, 26, 5, paint[1]);
        for (const y of [-10, 10]) circle(16, y, 3, '#fff598');
        if (me) {
          const decalMap = { star: '⭐', bolt: '⚡', heart: '❤️', flame: '🔥', paw: '🐾' };
          if (decalMap[save.tankDecal]) text(decalMap[save.tankDecal], -11, 0, 12, '#fff', '');
          const frontId = save.tankFront || (save.tankTopper === 'bumper' || save.tankTopper === 'unicorn' ? save.tankTopper : 'none');
          if (frontId === 'bumper') {
            rect(20, -17, 6, 34, 3, '#fbbf24', ink, 2);
            circle(23, 0, 3.5, '#fffbeb', ink, 1.4);
          } else if (frontId === 'unicorn') {
            c.fillStyle = '#f472b6'; c.strokeStyle = ink; c.lineWidth = 2;
            c.beginPath(); c.moveTo(21, -5); c.lineTo(38, 0); c.lineTo(21, 5); c.closePath(); c.fill(); c.stroke();
            circle(35, 0, 2.5, '#fef08a');
          } else if (frontId === 'shark') {
            c.fillStyle = '#ffffff'; c.strokeStyle = ink; c.lineWidth = 1.6;
            for (const sy of [-9, 0, 9]) {
              c.beginPath(); c.moveTo(20, sy - 4); c.lineTo(31, sy); c.lineTo(20, sy + 4); c.closePath(); c.fill(); c.stroke();
            }
          } else if (frontId === 'dozer') {
            rect(20, -19, 9, 38, 4, '#f59e0b', ink, 2.2);
          } else if (frontId === 'energy') {
            c.strokeStyle = '#38bdf8'; c.lineWidth = 3.5;
            c.beginPath(); c.arc(16, 0, 17, -Math.PI * 0.44, Math.PI * 0.44); c.stroke();
          }
          if (save.tankTopper === 'flag') {
            const waveY = Math.sin(t * 10) * 3;
            line(-18, -11, -30, -15, '#fef08a', 2.4);
            c.fillStyle = '#ef4444'; c.strokeStyle = ink; c.lineWidth = 1.6;
            c.beginPath(); c.moveTo(-29, -15); c.lineTo(-42, -19 + waveY); c.lineTo(-30, -8 + waveY * 0.5); c.closePath(); c.fill(); c.stroke();
          }
        }
      }
    });

    // 炮管（无人机与维修工程车不画炮管，辨识度更高；其余敌车按类型差异化）
    if (me || boss || (o.type !== 7 && o.type !== 9)) local(point(0, 0), o.a, () => {
      const kick = Math.max(0, o.kick) * 6;
      if (!me && !boss && o.type === 4) {
        for (const ang of [-0.22, 0, 0.22]) {
          local(point(0, 0), ang, () => rect(0, -3.5, 28 - kick, 7, 2.5, '#cbd5e1', ink, 1.8));
        }
      } else if (!me && !boss && o.type === 5) {
        const end = 42 - kick;
        rect(0, -3.5, end, 7, 2, '#93c5fd', ink, 2);
        rect(end - 7, -5.5, 8, 11, 2, '#1d4ed8', ink, 1.8);
      } else if (boss && info.zone === 2) {
        for (const by of [-7, 7]) {
          const end = 34 - kick;
          rect(0, by - 4, end, 8, 3, '#e2e8f0', ink, 2);
          rect(end - 6, by - 6, 8, 12, 2, '#ef4444', ink, 1.8);
        }
      } else if (me && save.tankBarrel === 'dragon') {
        const end = 33 - kick;
        for (const by of [-5, 5]) rect(0, by - 3.5, end, 7, 2.5, '#10b981', ink, 1.8);
        rect(end - 5, -9, 7, 18, 2, '#fde047', ink, 1.8);
        if (o.kick > 0.63) circle(end + 7, 0, 8, '#86efac');
      } else if (me && save.tankBarrel === 'trumpet') {
        const end = 31 - kick;
        rect(0, -4.5, end - 5, 9, 3, '#fbbf24', ink, 2);
        c.fillStyle = '#d97706'; c.strokeStyle = ink; c.lineWidth = 2;
        c.beginPath(); c.moveTo(end - 6, -5); c.lineTo(end + 4, -10); c.lineTo(end + 4, 10); c.lineTo(end - 6, 5); c.closePath(); c.fill(); c.stroke();
        if (o.kick > 0.63) circle(end + 9, 0, 8, '#fef08a');
      } else {
        const end = (o.type === 2 ? 26 : 32) - kick;
        const bw = o.type === 2 ? 14 : 10;
        const barMeta = me && typeof TANK_BARRELS !== 'undefined' ? (TANK_BARRELS.find((b) => b.id === save.tankBarrel) || TANK_BARRELS[0]) : null;
        rect(0, -bw / 2, end, bw, 3, barMeta ? barMeta.col : '#b4cbd6', ink, 2);
        rect(end - 6, -bw / 2 - 2, 9, bw + 4, 2, me ? (barMeta && barMeta.id !== 'classic' ? barMeta.tip : (SHELL_TYPES[selectedShell]?.color || paint[0])) : paint[0], ink);
        if (o.kick > 0.63) circle(end + 7, 0, 7, '#fff291');
      }
    });

    // 炮塔顶盖
    if (me && o.hurtFlash > 0) {
      circle(0, 0, 34, 'rgba(239, 68, 68, 0.45)', '#ef4444', 4);
    }
    circle(0, 0, 15, o.flash > 0 ? 'white' : (me && o.hurtFlash > 0 ? '#ff6b6b' : paint[0]), ink, 2.5);
    circle(-2, -3, 11, paint[1]);
    if (me) {
      text(String(selectedShell), 0, 0, 17, '#15304a', '#fffce8');
      const topId = save.tankTopper || 'none';
      if (topId === 'crown') text('👑', 0, -22, 16, '#ffd700', '#4f2a10');
      else if (topId === 'bow') text('🎀', 0, -21, 15, '#f472b6', '#4f2a10');
      else if (topId === 'cat') text('🐱', 0, -21, 15, '#fff', '#4f2a10');
      else if (topId === 'grad') text('🎓', 0, -22, 15, '#fff', '#4f2a10');
      else if (topId === 'star') text('⭐', 0, -22, 15, '#fde047', '#4f2a10');
      else if (topId === 'radar') {
        local(point(0, -18), t * 9, () => {
          line(-8, 0, 8, 0, '#38bdf8', 2.4);
          circle(0, 0, 3, '#ef4444', ink, 1.2);
        });
      } else if (topId === 'propeller') {
        local(point(0, -18), t * 18, () => {
          rect(-14, -2.2, 28, 4.4, 2.2, '#fde047', ink, 1.5);
          circle(0, 0, 3.2, '#ef4444', ink, 1.4);
        });
      }
    } else if (o.type === 5 && !boss) {
      circle(0, 0, 6, '#1e3a8a', '#93c5fd', 2);
      circle(0, 0, 2.5, '#ef4444');
    } else {
      rect(-11, -5, 22, 10, 4, ink);
      for (const x of [-5, 5]) circle(x, 0, 2.7, o.slow > 0 ? '#76fbff' : '#ffed73');
    }
    if (boss) {
      text(info.scene.id === 'xmas' ? '🎅' : ['🦀', '◆'.repeat(o.plates + 1), '👑'][info.zone], 0, -22, 17, '#ffdf33');
    }
  });

  c.restore();

  if (!me) {
    if (o.pinyin) return; // 四线三格拼音牌置顶在草丛之上由 drawPinyinSignboards() 统一渲染，绝不被树丛遮挡！
    const y = o.y - (boss ? 76 : 48);

    const bw = boss ? 108 : 84;
    const bh = 26;
    const borderCol = o.bounceFlash > 0 ? '#ff5252' : isAimed ? '#ffdf49' : '#fffce8';
    rect(o.x - bw / 2, y - bh / 2, bw, bh, 11, '#10283d', borderCol, isAimed ? 3.5 : 2.5);
    const ratio = clamp(o.progress / o.max, 0, 1);
    if (ratio > 0) {
      rect(o.x - bw / 2 + 3, y - bh / 2 + 3, (bw - 6) * ratio, bh - 6, 8, o.slow > 0 ? '#4fd1ff' : '#35c47c');
    }
    const badgeText = o.progress > 0 ? `${o.progress} / ${o.max}` : `目标 ${o.max}`;
    text(badgeText, o.x, y + 1, boss ? 18 : 16, '#fffce8', ink);
    // 👑 Boss 无敌罩 / 🛡️ 古诗护盾 / 🚁 奇偶护盾无人机提示牌
    if (o.boss && o.bossShield) {
      rect(o.x - 66, y - 36, 132, 21, 10, '#d97706', '#fef08a', 2.2);
      text('🛡️ 无敌罩 · 灭拼音护卫', o.x, y - 25, 11, '#fff', '');
    } else if (o.poemShielded) {
      rect(o.x - 56, y - 34, 112, 19, 9, '#0284c7', '#e0f2fe', 2);
      text('🛡️ 古诗护盾 · 碎石柱', o.x, y - 24, 10.5, '#fff', '');
    } else if (o.parityShield) {
      const shCol = o.parityShield === 'even' ? '#0284c7' : '#d97706';
      rect(o.x - 34, y - 34, 68, 19, 9, shCol, '#fffce8', 2);
      text(o.parityShield === 'even' ? '双数盾' : '单数盾', o.x, y - 24, 11.5, '#fff', '');
    } else if (o.type === 9) {
      text('🚑 维修车', o.x, y - 22, 11.5, '#86efac', ink);
    }
  }
}

// ⚖️ 激光双子连线 + 💣 迫击炮红圈预警 + 🚑 维修光束 + 🪂 方位空投降落伞补给箱
function drawSpecialBattleFx() {
  // 1) 迫击炮地面红色倒计时预警圈
  for (const m of (typeof mortars !== 'undefined' ? mortars : [])) {
    const pRatio = clamp(m.age / m.dur, 0, 1);
    c.save();
    c.setLineDash([8, 6]);
    circle(m.x, m.y, m.r, 'rgba(239, 68, 68, 0.16)', '#ef4444', 3);
    c.setLineDash([]);
    circle(m.x, m.y, Math.max(4, m.r * (1 - pRatio)), 'rgba(251, 146, 60, 0.25)', '#fbbf24', 2.2);
    text('💣', m.x, m.y, 20, '#fff', ink);
    c.restore();
  }
  // 2) 激光双子战车金色链接光束 + 「先打更大/先打更小」提示牌
  const drawnTwins = new Set();
  for (const a of enemies) {
    if (!a.twinId || drawnTwins.has(a.twinId)) continue;
    const b = enemies.find((o) => o !== a && o.hp > 0 && o.twinId === a.twinId);
    if (!b) continue;
    drawnTwins.add(a.twinId);
    line(a.x, a.y, b.x, b.y, '#fde047cc', 5 + Math.sin(t * 14) * 1.5);
    line(a.x, a.y, b.x, b.y, '#ffffffdd', 2);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    rect(mx - 44, my - 13, 88, 24, 11, '#7c2d12', '#fde047', 2.2);
    text(a.twinRule === 'big' ? '⚖️ 先打更大!' : '⚖️ 先打更小!', mx, my - 1, 12, '#fef08a', '');
  }
  // 3) 维修工程车绿色修补光束
  for (const hb of (typeof healBeams !== 'undefined' ? healBeams : [])) {
    line(hb.sx, hb.sy, hb.tx, hb.ty, '#4ade80dd', 6 * hb.life);
  }
  // 4) 🪂 降落伞方位空投补给箱
  if (typeof airdropCrate !== 'undefined' && airdropCrate) {
    const cr = airdropCrate;
    const dropY = cr.y - cr.fall * 210;
    circle(cr.x, cr.y + 8, 26 + Math.sin(t * 6) * 4, 'rgba(253, 224, 71, 0.2)', '#fde047', 2.5);
    if (cr.fall > 0.02) {
      // 红白条纹降落伞伞盖与拉绳
      line(cr.x - 14, dropY - 12, cr.x - 24, dropY - 46, '#fffce8', 2);
      line(cr.x + 14, dropY - 12, cr.x + 24, dropY - 46, '#fffce8', 2);
      c.fillStyle = '#ef4444'; c.strokeStyle = ink; c.lineWidth = 2.4;
      c.beginPath(); c.arc(cr.x, dropY - 44, 28, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fffdf6';
      c.beginPath(); c.arc(cr.x, dropY - 44, 14, Math.PI, 0); c.closePath(); c.fill();
    }
    rect(cr.x - 20, dropY - 18, 40, 34, 7, '#f59e0b', ink, 2.8);
    rect(cr.x - 15, dropY - 13, 30, 24, 4, '#fef3c7', '#b45309', 1.6);
    text(`+${cr.reward.power}`, cr.x, dropY, 15, '#7c2d12', '');
    text('🪂 空投', cr.x, dropY + 26, 12, '#fef08a', ink);
  }
}

function supplies() {
  for (const d of drops) drawRmbDrop(d);
  for (const m of markers) {
    if (m.done) continue;
    if (m.tent) drawMysteryTent(m);
  }
}

function drawMiniCompass() {
  if (!rescueMission) return;
  const { vh } = viewportSize();
  const cx = 42;
  const cy = vh < 520 ? 102 : 140;
  const compass = usesCompass(save.n);
  const labels = compass ? ['北', '南', '西', '东'] : ['上', '下', '左', '右'];
  c.save();
  circle(cx, cy, 28, '#15304ad8', '#ffce44', 2.5);
  line(cx, cy - 14, cx, cy + 14, '#ffffff55', 1.5);
  line(cx - 14, cy, cx + 14, cy, '#ffffff55', 1.5);
  text(labels[0], cx, cy - 18, 12, '#ff8080', '');
  text(labels[1], cx, cy + 18, 12, '#fffce8', '');
  text(labels[2], cx - 18, cy, 12, '#fffce8', '');
  text(labels[3], cx + 18, cy, 12, '#fffce8', '');
  text((info.landmark || LANDMARKS.windmill).short, cx, cy, 10, '#ffce44', '');
  c.restore();
}

function drawTankTrailer() {
  const rescued = save.rescued || [];
  if (rescued.length <= 3) return;
  const passengers = rescued.slice(3);
  const anchor = tankTrail[Math.min(tankTrail.length - 1, 9)] || shift(p, p.body, -58);
  const hitch = shift(p, p.body, -26);
  const trailerAngle = Math.atan2(hitch.y - anchor.y, hitch.x - anchor.x);

  line(hitch.x, hitch.y, anchor.x, anchor.y, '#223440', 6);
  line(hitch.x, hitch.y, anchor.x, anchor.y, '#ffce44', 2.5);

  const cheerBounce = p.cheer > 0 ? Math.abs(Math.sin(t * 20)) * 6 : Math.sin(t * 6) * 1.5;
  local(anchor, trailerAngle, () => {
    rect(-30, -18, 56, 40, 10, '#11293738');
    for (const wy of [-21, 21]) {
      rect(-22, wy - 4, 16, 8, 3, '#223440', ink);
      rect(6, wy - 4, 16, 8, 3, '#223440', ink);
    }
    rect(-30, -19, 54, 38, 10, '#ff9f43', ink, 3);
    rect(-25, -14, 44, 28, 7, '#fff3c4', '#b45309', 2);
  });

  const shown = passengers.slice(0, 6);
  const slots = [[-14, -7], [0, -7], [14, -7], [-14, 8], [0, 8], [14, 8]];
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

function drawTankPassengers() {
  const rescued = (save.rescued || []).slice(0, 3);
  if (!rescued.length) return;
  const cheerBounce = p.cheer > 0 ? Math.abs(Math.sin(t * 22)) * 8 : Math.sin(t * 5.5) * 1.8;
  const seats = [[-22, -14], [-22, 14], [-28, 0]];
  const cos = Math.cos(p.body), sin = Math.sin(p.body);
  rescued.forEach((a, idx) => {
    const [lx, ly] = seats[idx];
    const wx = p.x + lx * cos - ly * sin;
    const wy = p.y + lx * sin + ly * cos - cheerBounce;
    circle(wx, wy + 2, 11, '#fff3c4dd', ink, 2);
    text(a.icon, wx, wy, 18, cream, '');
  });
}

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

// 屏幕空间天气与昼夜氛围层（细雨雨丝 / 飘雪雪花 / 星夜萤火虫）
function drawWeatherOverlay(vw, vh) {
  const sc = info.scene;
  c.save();
  if (sc.weather === 'rain') {
    c.strokeStyle = 'rgba(205, 240, 255, 0.48)';
    c.lineWidth = 1.8;
    for (let i = 0; i < 55; i++) {
      const rx = ((i * 173 + t * 210) % (vw + 80)) - 40;
      const ry = ((i * 97 + t * 560) % (vh + 60)) - 30;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 8, ry + 18); c.stroke();
    }
  } else if (sc.weather === 'snow') {
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 149 + Math.sin(t * 1.4 + i) * 32) % vw + vw) % vw;
      const sy = ((i * 89 + t * (45 + (i % 3) * 18)) % vh);
      circle(sx, sy, 2.2 + (i % 3) * 1.1, 'rgba(255,255,255,0.82)');
    }
  } else if (sc.weather === 'petals') {
    // 🧧 新春飘落桃花瓣与金色星屑
    for (let i = 0; i < 36; i++) {
      const px = ((i * 163 + Math.sin(t * 1.6 + i) * 38) % vw + vw) % vw;
      const py = ((i * 97 + t * (38 + (i % 3) * 14)) % vh);
      circle(px, py, 3 + (i % 2) * 1.2, i % 3 === 0 ? 'rgba(255,215,0,0.85)' : 'rgba(244,114,182,0.82)');
    }
  } else if (sc.night) {
    c.fillStyle = 'rgba(8, 20, 48, 0.22)';
    c.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 24; i++) {
      const fx = ((i * 197 + Math.sin(t * 0.9 + i) * 45) % vw + vw) % vw;
      const fy = ((i * 131 + Math.cos(t * 1.1 + i) * 35) % vh + vh) % vh;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + i));
      circle(fx, fy, 3.5, `rgba(253, 224, 71, ${glow})`);
    }
  }
  c.restore();
}

function drawPinyinSignboards() {
  for (const o of enemies) {
    if (!o.pinyin || o.hp <= 0) continue;
    const isAimed = o === aimedEnemy;
    const y = o.y - 48;
    const py = o.pinyin.text || '';
    const bw = Math.max(78, py.length * 18 + 36);
    const bh = 36;
    const borderCol = o.bounceFlash > 0 ? '#ff5252' : isAimed ? '#ffdf49' : '#8c5223';
    rect(o.x - bw / 2, y - bh / 2 - 4, bw, bh, 11, '#fffdf5', borderCol, isAimed ? 3.8 : 2.8);
    const topY = y - bh / 2 + 4;
    const step = 7.5;
    for (let gi = 0; gi < 4; gi++) {
      const ly = topY + gi * step;
      c.save();
      c.strokeStyle = (gi === 1 || gi === 2) ? 'rgba(239, 68, 68, 0.34)' : 'rgba(56, 189, 248, 0.36)';
      c.lineWidth = 1.2;
      if (gi === 1 || gi === 2) c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(o.x - bw / 2 + 8, ly); c.lineTo(o.x + bw / 2 - 8, ly); c.stroke();
      c.restore();
    }
    c.save();
    c.font = '800 24px "Nunito", "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#29170a';
    c.fillText(py, o.x, y - 3);
    c.restore();
  }
}

// 📣 夸张「龙珠级」彩虹古诗声波炮：坦克蓄能气场 + 炮口光球 + 4 层巨型霓虹声波弧 + 能量闪电束 + 飞舞汉字音符！
function drawSonicPulses() {
  if (typeof sonicGate === 'undefined' || !sonicGate) return;
  const sg = sonicGate;
  const lvl = clamp((sg.voiceLevel || 0) * 6, 0, 1);
  const gx = W - 36, gy = 420;
  const aimA = angle(p, point(gx, gy));
  const mx = p.x + Math.cos(aimA) * 34;
  const my = p.y + Math.sin(aimA) * 34;

  // 1) 玩家坦克四周旋转声波蓄能气场 + 炮口发光超新星核心！
  if (!sg.done && (lvl > 0.08 || sg.pulses.length > 0)) {
    const auraR = 46 + lvl * 34 + Math.sin(t * 22) * 5;
    c.save();
    circle(p.x, p.y, auraR, `rgba(253, 224, 71, ${0.14 + lvl * 0.22})`, '#fde047', 3.5);
    circle(p.x, p.y, auraR * 0.78, 'rgba(56, 189, 248, 0.14)', '#38bdf8', 2.4);
    // 炮口炽热聚能核
    const coreR = 13 + lvl * 14 + Math.sin(t * 32) * 3;
    circle(mx, my, coreR * 1.5, 'rgba(253, 224, 71, 0.35)');
    circle(mx, my, coreR, '#fffdf0', '#f59e0b', 3);
    c.restore();
  }

  // 2) 巨型 4 层同心彩虹声波冲击波 + 能量闪电尾焰 + 飞舞汉字/音符！
  for (const pl of sg.pulses) {
    const k = clamp(pl.age / pl.dur, 0, 1);
    const ease = 1 - Math.pow(1 - k, 1.5);
    const x = pl.sx + (pl.tx - pl.sx) * ease;
    const y = pl.sy + (pl.ty - pl.sy) * ease;
    const baseR = (pl.mega ? 42 : 30) + ease * (pl.mega ? 120 : 90);
    const alpha = clamp(1 - k * 0.65, 0.2, 1);

    c.save();
    c.globalAlpha = alpha;
    // 连接炮口与冲击波的金色声波主光束 + 锯齿闪电
    line(pl.sx, pl.sy, x, y, `hsla(${pl.hue}, 95%, 65%, ${0.42 * (1 - k * 0.5)})`, pl.mega ? 16 : 10);
    line(pl.sx, pl.sy, x, y, `rgba(255, 253, 230, ${0.65 * (1 - k * 0.5)})`, pl.mega ? 6 : 3.5);

    // 4 层同心霓虹彩虹巨型扇形声波弧！
    c.translate(x, y);
    c.rotate(pl.a);
    const rings = pl.mega ? 4 : 3;
    for (let ring = 0; ring < rings; ring++) {
      const rr = Math.max(12, baseR - ring * 18);
      const hue = (pl.hue + ring * 48) % 360;
      // 外发光阴影
      c.strokeStyle = `hsla(${hue}, 98%, 62%, 0.35)`;
      c.lineWidth = (pl.mega ? 18 : 13) - ring * 2;
      c.beginPath(); c.arc(0, 0, rr, -1.02, 1.02); c.stroke();
      // 高亮霓虹实线
      c.strokeStyle = ring === 1 ? '#fffdf0' : `hsl(${hue}, 96%, 62%)`;
      c.lineWidth = (pl.mega ? 8.5 : 6.5) - ring * 1.1;
      c.beginPath(); c.arc(0, 0, rr, -0.98, 0.98); c.stroke();
    }
    c.restore();

    // 随声波一起轰向石拱门的金色发光背诵汉字 + 彩色跳动音符！
    c.save();
    c.globalAlpha = clamp(1 - k * 0.45, 0.25, 1);
    const perpX = -Math.sin(pl.a), perpY = Math.cos(pl.a);
    const spread = 24 + ease * 46;
    circle(x, y, pl.mega ? 22 : 17, '#fff7cc', `hsl(${pl.hue}, 92%, 52%)`, 3);
    text(pl.rune || '♪', x, y + 1, pl.mega ? 22 : 18, '#7c2d12', '');
    text('♪', x + perpX * spread, y + perpY * spread, 20, `hsl(${(pl.hue + 90) % 360}, 95%, 65%)`, ink);
    text('♫', x - perpX * spread, y - perpY * spread, 20, `hsl(${(pl.hue + 210) % 360}, 95%, 65%)`, ink);
    c.restore();
  }
}

function draw() {
  const { vw, vh } = viewportSize();
  const w = vw / cam.s;
  const h = vh / cam.s;
  if (cam.fullView) {
    cam.x = (W - w) / 2;
    const safeCenterY = (cam.topPad + (vh - cam.bottomPad)) / 2;
    cam.y = H / 2 - safeCenterY / cam.s;
  } else {
    cam.x = clamp(p.x, w * 0.34, W - w * 0.34) - w / 2;
    cam.y = clamp(p.y, h * 0.33, H - h * 0.33) - h * (vh < 490 ? 0.52 : 0.52);
  }

  c.save();
  c.scale(cam.s, cam.s);
  c.translate(-cam.x + shake * (Math.random() - 0.5), -cam.y + shake * (Math.random() - 0.5));
  c.lineJoin = 'round';
  c.lineCap = 'round';

  landscape();
  supplies();
  drawSpecialBattleFx();
  // 石拱门已开时，画一条闪耀的金色虚线指引坦克开进右侧过关通道！
  if (gateOpen && !stageTransition) {
    c.save();
    c.setLineDash([12, 10]);
    c.lineDashOffset = -t * 54;
    line(p.x, p.y, W - 36, 420, '#ffdf49cc', 4.5);
    c.restore();
  }
  // 从玩家炮塔到当前锁定目标（敌车或古诗汉字靶）画金色激光瞄准虚线
  if (aimedEnemy && ((poemStage && !aimedEnemy.hit) || (!poemStage && aimedEnemy.hp > 0))) {
    c.save();
    c.setLineDash([10, 8]);
    c.lineDashOffset = -t * 48;
    line(p.x, p.y, aimedEnemy.x, aimedEnemy.y, '#ffdf49bb', 3.2);
    c.restore();
  }
  for (const e of enemies) tank(e);
  drawTankTrailer();
  tank(p);
  drawTankPassengers();
  drawRustlingBushes();
  // 汉字木靶、四线三格拼音牌与符文流星渲染在草丛之上，永远 100% 清晰不被绿叶遮挡！
  drawPinyinSignboards();
  drawPoemTargets();
  drawRuneOrbs();
  drawSonicPulses();
  drawRescueAnims();

  const shellStyle = (typeof save !== 'undefined' && save.tankShell) || 'classic';
  for (const b of shots) {
    const tail = shift(b, b.a, -24);
    if (b.hostile) {
      line(tail.x, tail.y, b.x, b.y, '#f54037aa', 7);
      circle(b.x, b.y, 8, '#ff443b', cream, 2);
      continue;
    }
    // 💥 8 款坦克炮弹装饰真实战场飞行特效（中心始终保留清晰数字或拼音字标！）
    if (shellStyle === 'rainbow') {
      ['#ef4444cc', '#facc15cc', '#38bdf8cc'].forEach((rc, ri) => {
        const off = (ri - 1) * 5;
        const px = -Math.sin(b.a) * off, py = Math.cos(b.a) * off;
        line(tail.x + px, tail.y + py, b.x + px, b.y + py, rc, 5);
      });
      circle(b.x, b.y, 16, `hsl(${Math.floor(t * 360) % 360}, 92%, 65%)`, '#fffdf5', 2.8);
    } else if (shellStyle === 'flame') {
      line(tail.x, tail.y, b.x, b.y, '#ef4444cc', 13);
      line(shift(b, b.a, -16).x, shift(b, b.a, -16).y, b.x, b.y, '#fde047dd', 7);
      circle(b.x, b.y, 15, '#fb923c', '#fef08a', 2.8);
    } else if (shellStyle === 'frost') {
      line(tail.x, tail.y, b.x, b.y, '#7dd3fccc', 11);
      circle(b.x, b.y, 16, '#bae6fd', '#0284c7', 2.8);
      text('❄️', tail.x, tail.y, 12, '#fff', '');
    } else if (shellStyle === 'star') {
      line(tail.x, tail.y, b.x, b.y, '#fde047cc', 11);
      circle(b.x, b.y, 16, '#fef08a', '#f59e0b', 2.8);
      text('✨', tail.x, tail.y, 13, '#fde047', '');
    } else if (shellStyle === 'candy') {
      line(tail.x, tail.y, b.x, b.y, '#f472b6cc', 11);
      circle(b.x, b.y, 15, '#f472b6', '#fef08a', 3);
      circle(b.x, b.y, 11, '#38bdf8', '#fffdf5', 1.8);
    } else if (shellStyle === 'heart') {
      line(tail.x, tail.y, b.x, b.y, '#fb7185cc', 11);
      circle(b.x, b.y, 15, '#fda4af', '#be123c', 2.8);
      text('💖', tail.x, tail.y, 12, '#fff', '');
    } else if (shellStyle === 'dragon') {
      line(tail.x, tail.y, b.x, b.y, '#10b981cc', 13);
      line(tail.x, tail.y, b.x, b.y, '#fde047dd', 5);
      circle(b.x, b.y, 16, '#10b981', '#fde047', 3);
    } else {
      line(tail.x, tail.y, b.x, b.y, b.color + 'bb', 10);
      circle(b.x, b.y, 13, b.color, cream, 2.5);
    }
    const bTxt = b.pinyinShell ? (PINYIN_SHELLS[b.pinyinShell]?.badge || '拼') : String(b.power);
    text(bTxt, b.x, b.y + 1, 13, (b.pinyinShell || shellStyle === 'dragon' || shellStyle === 'flame') ? '#fff' : '#15304a', '');
  }

  for (const f of fx) {
    if (f.life <= 0) continue;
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
        const col = f.trail === 'rainbow' ? `hsla(${f.hue || 0}, 92%, 58%, 0.72)`
          : f.trail === 'snow' ? 'rgba(186, 230, 253, 0.8)'
          : f.trail === 'fire' ? 'rgba(249, 115, 22, 0.75)'
          : f.trail === 'sakura' ? 'rgba(244, 114, 182, 0.75)'
          : f.trail === 'electric' ? 'rgba(56, 189, 248, 0.85)'
          : '#17453340';
        for (const y of [-17, 17]) rect(0, y, f.trail === 'fire' ? 8 : 5, 10, 2, col);
        if (f.trail === 'snow') circle(2, 0, 3, '#ffffffcc');
        if (f.trail === 'sakura') circle(2, 0, 3.2, '#fbcfe8');
        if (f.trail === 'electric') circle(0, 0, 4 * f.life, '#7dd3fc');
        if (f.trail === 'fire') circle(-4, 0, 5 * f.life, '#fde047');
      });
    } else {
      circle(f.x, f.y, Math.max(0.5, 9 * f.life), f.color);
    }
  }
  c.globalAlpha = 1;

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
  drawWeatherOverlay(vw, vh);
  drawMiniCompass();
  drawSealShatter(vw, vh);
  drawStageCurtain(vw, vh);
}
