// Animated playground tug-of-war SVG stage + textbook 1-to-1 circle alignment strip

function drawTugPlayer(x, y, { id, team, lean = 0, badgeNum = null, tag = '', resting = false } = {}) {
  const shirt = team === 'red' ? '#EF476F' : '#118AB2';
  const stroke = team === 'red' ? '#8A1C38' : '#0A4E66';
  const dir = team === 'red' ? -1 : 1; // left team leans left, right team leans right
  const rot = resting ? 0 : dir * (8 + lean);
  return `
    <g class="actor player" data-actor-id="${id}" transform="translate(${x}, ${y})">
      <ellipse cx="0" cy="28" rx="13" ry="4" fill="rgba(30,60,30,0.18)"/>
      <g transform="rotate(${rot})">
        <!-- Legs -->
        <line x1="-4" y1="15" x2="-8" y2="27" stroke="#2B3A4A" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="4" y1="15" x2="8" y2="27" stroke="#2B3A4A" stroke-width="3.6" stroke-linecap="round"/>
        <!-- Jersey -->
        <rect x="-10" y="-1" width="20" height="19" rx="6" fill="${shirt}" stroke="${stroke}" stroke-width="2"/>
        ${tag === 'new' || tag === 'moved'
          ? `<rect x="-10" y="6" width="20" height="5" fill="#FFD166"/>`
          : ''}
        <!-- Arms reaching to rope -->
        ${resting
          ? `<circle cx="10" cy="7" r="4" fill="#FFD166" stroke="#9A5B00" stroke-width="1.4"/>`
          : `<line x1="${-dir * 4}" y1="6" x2="${-dir * 16}" y2="9" stroke="#FFE0C2" stroke-width="4" stroke-linecap="round"/>`
        }
        <!-- Head -->
        <circle cx="0" cy="-12" r="11" fill="#FFE0C2" stroke="#2B3A4A" stroke-width="2"/>
        <path d="M-11 -14 C-9 -24 9 -24 11 -14 C6 -17 -6 -17 -11 -14 Z" fill="#3D2C2E"/>
        ${tag === 'moved'
          ? `<path d="M-10 -16 Q0 -21 10 -16" fill="none" stroke="#FFD166" stroke-width="3.5" stroke-linecap="round"/>`
          : ''}
        <circle cx="${-dir * 3.5}" cy="-12" r="1.7" fill="#2B3A4A"/>
        <path d="M${-dir * 6} -7 Q${-dir * 3} -5 ${-dir * 1} -7" fill="none" stroke="#2B3A4A" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      ${badgeNum ? `<g transform="translate(0,-34)"><circle r="10.5" fill="${team === 'red' ? '#E63946' : '#1D4ED8'}" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

export function renderTugStage(state, animPhase, countMap) {
  const m = state.method;
  const pullDir = animPhase?.pullDir || 'none'; // 'none' | 'left' | 'right' | 'fair'
  const simulating = animPhase?.active === true;

  // Determine how many players are shown on each side right now
  let activeLeft = m.left;
  let activeRight = m.right;
  let restedCount = 0;
  let addedRightCount = 0;
  let movedCount = 0;

  if (simulating && animPhase.simLeft !== undefined) {
    activeLeft = animPhase.simLeft;
    activeRight = animPhase.simRight;
    if (m.methodId === 'add-right') addedRightCount = Math.max(0, activeRight - m.right);
    if (m.methodId === 'sub-left') restedCount = Math.max(0, m.left - activeLeft);
    if (m.methodId === 'move-half') movedCount = Math.max(0, m.left - activeLeft);
  } else {
    if (m.methodId === 'add-right') {
      addedRightCount = m.trialCount;
      activeRight = Math.min(10, m.right + addedRightCount);
    } else if (m.methodId === 'sub-left') {
      restedCount = m.trialCount;
      activeLeft = Math.max(0, m.left - restedCount);
    } else if (m.methodId === 'move-half') {
      movedCount = m.trialCount;
      activeLeft = Math.max(0, m.left - movedCount);
      activeRight = Math.min(12, m.right + movedCount);
    }
  }

  const ropeShiftX =
    pullDir === 'left' ? -62 :
    pullDir === 'right' ? 62 :
    0;

  const isFairNow = activeLeft === activeRight;

  // Place red team along left rope (right-to-left from center so they hug the rope neatly)
  const leftPlayers = [];
  const leftSpacing = activeLeft > 8 ? 26 : 30;
  for (let i = 0; i < activeLeft; i++) {
    const x = 338 - i * leftSpacing;
    const y = 128 + (i % 2 === 0 ? 0 : 4);
    const id = `red-${i}`;
    leftPlayers.push(drawTugPlayer(x, y, {
      id,
      team: 'red',
      lean: pullDir === 'left' ? 8 : pullDir === 'right' ? -10 : 0,
      badgeNum: countMap[id],
    }));
  }

  // Place rested red players on cozy rest bench (Method 2)
  const restedPlayers = [];
  for (let i = 0; i < restedCount; i++) {
    const x = 44 + i * 28;
    const y = 66;
    restedPlayers.push(drawTugPlayer(x, y, {
      id: `rest-${i}`,
      team: 'red',
      resting: true,
      badgeNum: countMap[`rest-${i}`],
    }));
  }

  // Place blue team along right rope (left-to-right from center)
  const rightPlayers = [];
  const rightSpacing = activeRight > 8 ? 26 : 30;
  for (let i = 0; i < activeRight; i++) {
    const x = 422 + i * rightSpacing;
    const y = 128 + (i % 2 === 0 ? 0 : 4);
    const isAdded = i >= m.right;
    const tag = isAdded ? (m.methodId === 'move-half' ? 'moved' : 'new') : '';
    const id = `blue-${i}`;
    rightPlayers.push(drawTugPlayer(x, y, {
      id,
      team: 'blue',
      lean: pullDir === 'right' ? 8 : pullDir === 'left' ? -10 : 0,
      badgeNum: countMap[id],
      tag,
    }));
  }

  // Build textbook 1-to-1 circle alignment strip (10 slots max per row, aligned column by column!)
  const maxCols = Math.max(m.left, activeLeft, activeRight, 10);
  const startX = 186;
  const colGap = 44;

  const topCircles = [];
  for (let i = 0; i < Math.max(m.left, activeLeft); i++) {
    const cx = startX + i * colGap;
    const gone = i >= activeLeft;
    topCircles.push(`
      <g class="circle-dot" transform="translate(${cx}, 212)">
        <circle r="13" fill="${gone ? '#F8FAFC' : '#EF476F'}" stroke="${gone ? '#CBD5E1' : '#9B1D3B'}" stroke-width="2.6" ${gone ? 'stroke-dasharray="4 3"' : ''}/>
        ${gone ? `<line x1="-8" y1="-8" x2="8" y2="8" stroke="#94A3B8" stroke-width="2.2" stroke-linecap="round"/>` : ''}
      </g>
    `);
  }

  const bottomCircles = [];
  for (let i = 0; i < Math.max(m.right, activeRight); i++) {
    const cx = startX + i * colGap;
    const isExtra = i >= m.right;
    bottomCircles.push(`
      <g class="circle-dot" transform="translate(${cx}, 250)">
        <circle r="13" fill="${isExtra ? '#FFD166' : '#118AB2'}" stroke="${isExtra ? '#C97B00' : '#0A4E66'}" stroke-width="2.6"/>
        ${isExtra ? `<text y="4.5" text-anchor="middle" font-size="13" font-weight="900" fill="#7C2D12">${m.methodId === 'move-half' ? '移' : '+'}</text>` : ''}
      </g>
    `);
  }

  // Pairing vertical connector lines showing 1-to-1 match
  const pairs = Math.min(activeLeft, activeRight);
  const pairLines = [];
  for (let i = 0; i < pairs; i++) {
    const cx = startX + i * colGap;
    pairLines.push(`<line x1="${cx}" y1="226" x2="${cx}" y2="236" stroke="${isFairNow ? '#16A34A' : '#CBD5E1'}" stroke-width="2.5" stroke-dasharray="3 2"/>`);
  }

  const statusPillText =
    pullDir === 'fair'
      ? `🎉 公平开拔！红队 ${activeLeft} 人 ＝ 蓝队 ${activeRight} 人`
      : pullDir === 'left'
        ? `⬅️ 绳子被红队拽走啦！（左 ${activeLeft} 人 ＞ 右 ${activeRight} 人）`
        : pullDir === 'right'
          ? `➡️ 绳子被蓝队反向拽走啦！（左 ${activeLeft} 人 ＜ 右 ${activeRight} 人）`
          : m.trialCount > 0
            ? (isFairNow
                ? `✨ 试调对齐啦！现在左 ${activeLeft} 人 ＝ 右 ${activeRight} 人，快把算式填进下面吹哨！`
                : `试调中：现在左 ${activeLeft} 人，右 ${activeRight} 人（还没对齐哦）`)
            : '👆 点队员可以一个个语音数数，也可以先点下方按钮动手试调！';

  return `
    <svg viewBox="0 0 760 286" class="stage-svg" role="img" aria-label="拔河公平裁判操场舞台">
      <defs>
        <linearGradient id="skyTug" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#D6F0FF"/>
          <stop offset="100%" stop-color="#FFFDF5"/>
        </linearGradient>
        <linearGradient id="lawnTug" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#B5E48C"/>
          <stop offset="100%" stop-color="#84CC6C"/>
        </linearGradient>
      </defs>

      <!-- Sky & lawn -->
      <rect width="760" height="286" rx="20" fill="url(#skyTug)"/>
      <circle cx="708" cy="36" r="20" fill="#FFD166" class="sun-pulse"/>
      <!-- Pennants -->
      <path d="M20 18 Q380 42 740 18" fill="none" stroke="#CBD5E1" stroke-width="2"/>
      <polygon points="110,24 128,26 118,40" fill="#EF476F"/>
      <polygon points="210,29 228,30 218,44" fill="#FFD166"/>
      <polygon points="530,30 548,29 540,44" fill="#118AB2"/>
      <polygon points="630,26 648,24 640,40" fill="#06D6A0"/>

      <rect x="0" y="96" width="760" height="190" fill="url(#lawnTug)"/>

      <!-- Rest bench for Method 2 -->
      ${restedCount > 0 ? `
        <rect x="18" y="82" width="${Math.max(90, restedCount * 30 + 24)}" height="12" rx="4" fill="#C97B42" stroke="#6E3B16" stroke-width="2"/>
        <text x="64" y="34" text-anchor="middle" font-size="12" font-weight="800" fill="#7C2D12">🥤 休息区(${restedCount}人)</text>
        ${restedPlayers.join('')}
      ` : ''}

      <!-- Center chalk fair line -->
      <line x1="380" y1="98" x2="380" y2="178" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="9 6" opacity="0.9"/>
      <rect x="336" y="42" width="88" height="24" rx="12" fill="${isFairNow ? '#DCFCE7' : '#FEF3C7'}" stroke="${isFairNow ? '#22C55E' : '#F59E0B'}" stroke-width="2"/>
      <text x="380" y="58" text-anchor="middle" font-size="13" font-weight="900" fill="${isFairNow ? '#166534' : '#92400E'}">
        ${isFairNow ? '⚖️ 公平!' : '⚖️ 中线'}
      </text>

      <!-- Moving rope + teams assembly -->
      <g class="rope-rig ${pullDir === 'fair' ? 'tug-even' : ''}" transform="translate(${ropeShiftX}, 0)">
        <!-- Braided rope -->
        <line x1="36" y1="138" x2="724" y2="138" stroke="#B6803B" stroke-width="8" stroke-linecap="round"/>
        <line x1="36" y1="138" x2="724" y2="138" stroke="#E6B86A" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"/>
        <!-- Center red ribbon knot -->
        <polygon points="380,138 370,162 380,155 390,162" fill="#E63946" stroke="#7F1D1D" stroke-width="1.8"/>
        <circle cx="380" cy="138" r="6" fill="#E63946" stroke="#fff" stroke-width="2"/>
        ${leftPlayers.join('')}
        ${rightPlayers.join('')}
      </g>

      <!-- Textbook 1-to-1 Circle Alignment Card -->
      <rect x="18" y="184" width="724" height="92" rx="16" fill="rgba(255,255,255,0.94)" stroke="${isFairNow ? '#4ADE80' : '#E2E8F0'}" stroke-width="2.6"/>
      <text x="34" y="217" font-size="14" font-weight="900" fill="#BE123C">红队圆圈</text>
      <text x="34" y="255" font-size="14" font-weight="900" fill="#0369A1">蓝队圆圈</text>
      <text x="112" y="217" font-size="13" font-weight="800" fill="#64748B">${m.trialCount > 0 || simulating ? `${activeLeft}人` : '数一数'}</text>
      <text x="112" y="255" font-size="13" font-weight="800" fill="#64748B">${m.trialCount > 0 || simulating ? `${activeRight}人` : '数一数'}</text>
      ${pairLines.join('')}
      ${topCircles.join('')}
      ${bottomCircles.join('')}

      <!-- Live stage caption -->
      <rect x="108" y="6" width="544" height="28" rx="14" fill="rgba(255,255,255,0.9)" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="380" y="25" text-anchor="middle" font-size="14" font-weight="800" fill="#1E293B">${statusPillText}</text>
    </svg>
  `;
}
