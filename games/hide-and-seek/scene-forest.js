// 实景绘本 SVG（二）：树洞钟楼 + 森林脚印追踪 + 魔法森林（含开场躲藏与被抓欢呼特效）

function renderBurstStars(radius = 58) {
  const angles = [0, 45, 90, 135, 180, 225, 270, 315];
  const colors = ['#F59E0B', '#EF4444', '#38BDF8', '#22C55E', '#EC4899', '#A855F7', '#FACC15', '#FB923C'];
  return `
    <g class="burst-ring" pointer-events="none">
      <circle r="${radius}" fill="none" stroke="#FACC15" stroke-width="5" class="burst-wave" />
      ${angles
        .map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = Math.cos(rad) * (radius * 0.45);
          const y1 = Math.sin(rad) * (radius * 0.45);
          const x2 = Math.cos(rad) * radius;
          const y2 = Math.sin(rad) * radius;
          return `
            <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
                  stroke="${colors[i]}" stroke-width="4.5" stroke-linecap="round" />
            <circle cx="${(x2 * 1.15).toFixed(1)}" cy="${(y2 * 1.15).toFixed(1)}" r="5" fill="${colors[i]}" />
          `;
        })
        .join('')}
    </g>
  `;
}

/**
 * 3) 树洞钟楼：时间捉迷藏
 */
export function renderClockTreeScene(round, hour, minute, hidingAnim) {
  const h = ((hour - 1 + 12) % 12) + 1;
  const m = minute === 30 ? 30 : 0;
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;

  const numbers = Array.from({ length: 12 }, (_, idx) => {
    const num = idx + 1;
    const rad = ((num * 30 - 90) * Math.PI) / 180;
    const x = 548 + Math.cos(rad) * 102;
    const y = 242 + Math.sin(rad) * 102;
    return `
      <g class="clock-num-hit" data-set-hour="${num}" style="cursor:pointer;">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="${num === h ? '#FEF08A' : 'transparent'}" />
        <text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle"
              font-size="22" font-weight="900" fill="${num === h ? '#C2410C' : '#334155'}">${num}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 800 480" class="scene-svg" role="img" aria-label="树洞钟楼时间捉迷藏场景">
      <defs>
        <linearGradient id="skyTree" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DBEAFE" />
          <stop offset="100%" stop-color="#FEF3C7" />
        </linearGradient>
      </defs>
      <rect width="800" height="480" fill="url(#skyTree)" />
      <ellipse cx="400" cy="460" rx="460" ry="95" fill="#86EFAC" />
      <ellipse cx="220" cy="450" rx="280" ry="60" fill="#4ADE80" />

      <!-- 魔法大树 -->
      <path d="M 105 440 Q 128 280 132 140 L 298 140 Q 305 280 330 440 Z" fill="#9A5B2F" stroke="#5C3317" stroke-width="4" />
      <circle cx="145" cy="110" r="85" fill="#22C55E" stroke="#15803D" stroke-width="4" />
      <circle cx="235" cy="86" r="95" fill="#4ADE80" stroke="#15803D" stroke-width="4" />
      <circle cx="305" cy="118" r="72" fill="#16A34A" stroke="#15803D" stroke-width="4" />

      <!-- 树洞拱门 -->
      <path d="M 152 405 L 152 276 A 64 64 0 0 1 280 276 L 280 405 Z" fill="#291A10" stroke="#5C3317" stroke-width="5" />

      ${
        round.doorOpen
          ? `
            <ellipse cx="216" cy="346" rx="56" ry="54" fill="#FEF3C7" opacity="0.34" />
            <g class="door-swing-open">
              <path d="M 100 405 L 100 282 Q 124 252 152 276 L 152 405 Z" fill="#D97706" stroke="#78350F" stroke-width="3.5" />
              <circle cx="138" cy="344" r="5" fill="#FEF08A" stroke="#78350F" stroke-width="2" />
            </g>
            <g transform="translate(216, 336)">
              ${renderBurstStars(82)}
              <g class="animal-emerge">
                <text x="-58" y="-44" font-size="24" class="float-spark">🎈</text>
                <text x="46" y="-48" font-size="24" class="float-spark">✨</text>
                <text x="-48" y="20" font-size="20" class="float-spark">🌟</text>
                <circle r="52" fill="#FEF08A" stroke="#2F9E44" stroke-width="5" />
                <text y="18" text-anchor="middle" font-size="60">${round.animal.emoji}</text>
                <rect x="-78" y="-92" width="156" height="34" rx="17" fill="#2F9E44" stroke="#FFFFFF" stroke-width="2.5" />
                <text y="-70" text-anchor="middle" font-size="15" font-weight="900" fill="#FFFFFF">到点啦！我出来啦！</text>
              </g>
            </g>
          `
          : `
            <g class="${round.doorShake ? 'door-nope' : hidingAnim ? 'door-slam' : ''}">
              <path d="M 156 402 L 156 278 A 60 60 0 0 1 276 278 L 276 402 Z" fill="#D97706" stroke="#78350F" stroke-width="3.5" />
              <line x1="216" y1="220" x2="216" y2="402" stroke="#92400E" stroke-width="3" />
              <rect x="180" y="274" width="72" height="32" rx="12" fill="#1E140D" stroke="#78350F" stroke-width="3" />
              <g class="subtle-wiggle">
                <circle cx="202" cy="290" r="7" fill="#FFFFFF" />
                <circle cx="230" cy="290" r="7" fill="#FFFFFF" />
                <circle cx="204" cy="290" r="3.5" fill="#1E293B" />
                <circle cx="232" cy="290" r="3.5" fill="#1E293B" />
              </g>
              <rect x="158" y="330" width="116" height="30" rx="12" fill="#FFFBEB" stroke="#92400E" stroke-width="2.5" />
              <text x="216" y="350" text-anchor="middle" font-size="13" font-weight="900" fill="#92400E">${round.timeText}开门</text>
              ${
                round.doorShake
                  ? `<g transform="translate(216, 200)">
                       <rect x="-66" y="-22" width="132" height="30" rx="15" fill="#EA580C" />
                       <text y="-2" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">还没到${round.timeText}哦~</text>
                     </g>`
                  : ''
              }
            </g>
          `
      }

      <!-- 树洞旁金色门铃 -->
      <g class="svg-hotspot" id="svgBellBtn" data-clock-act="ring" role="button" tabindex="0" aria-label="按金色门铃呼唤小动物" transform="translate(324, 336)">
        <g class="${round.bellRing ? 'bell-ringing' : ''}">
          <circle r="30" fill="#FDE047" stroke="#B45309" stroke-width="4" />
          <text y="8" text-anchor="middle" font-size="26">🔔</text>
        </g>
        <rect x="-34" y="34" width="68" height="22" rx="11" fill="#EA580C" />
        <text y="49" text-anchor="middle" font-size="12" font-weight="900" fill="#FFFFFF">按门铃</text>
      </g>

      <!-- 右侧木头大钟楼 -->
      <g>
        <rect x="406" y="92" width="284" height="316" rx="34" fill="#FEF3C7" stroke="#D97706" stroke-width="6" />
        <polygon points="390,104 548,26 706,104" fill="#EF4444" stroke="#991B1B" stroke-width="5" />
        <circle cx="548" cy="242" r="134" fill="#FFFFFF" stroke="#F59E0B" stroke-width="7" />
        ${numbers}
        <line x1="548" y1="242" x2="548" y2="150" stroke="#0284C7" stroke-width="7" stroke-linecap="round"
              transform="rotate(${minAngle} 548 242)" />
        <line x1="548" y1="242" x2="548" y2="178" stroke="#DC2626" stroke-width="10" stroke-linecap="round"
              transform="rotate(${hourAngle} 548 242)" />
        <circle cx="548" cy="242" r="10" fill="#EA580C" stroke="#FFFFFF" stroke-width="3" />
      </g>
    </svg>
  `;
}

/**
 * 4) 森林荷叶小径：脚印追踪捉迷藏（开场小狐狸沿脚印冲进灌木丛溅出绿叶 + 抓到时跳起投降欢呼！）
 */
export function renderPatternTrailScene(round, hidingAnim) {
  const stepCoords = [
    { x: 118, y: 392 },
    { x: 256, y: 344 },
    { x: 400, y: 370 },
    { x: 544, y: 334 },
    { x: 678, y: 274 },
  ];

  const targetBush = round.bushes.find((b) => b.isCorrect) || round.bushes[0];

  const stones = round.steps
    .map((val, idx) => {
      const pt = stepCoords[idx];
      const isMystery = val === '?';
      const displayVal = isMystery && round.solved ? round.answer : val;
      return `
        <g transform="translate(${pt.x}, ${pt.y})">
          <ellipse rx="42" ry="30" fill="${isMystery ? (round.solved ? '#DCFCE7' : '#FEF08A') : '#ECFDF5'}"
                   stroke="${isMystery ? (round.solved ? '#2F9E44' : '#EA580C') : '#10B981'}"
                   stroke-width="4" stroke-dasharray="${isMystery && !round.solved ? '8 5' : 'none'}" />
          <text y="10" text-anchor="middle" font-size="28" font-weight="900"
                fill="${isMystery ? '#9A3412' : '#065F46'}">${displayVal}</text>
        </g>
      `;
    })
    .join('');

  const bushes = round.bushes
    .map((b, idx) => {
      const showFox = round.solved && b.isCorrect;
      const emptyCritter = ['🦋', '🐸', '🐞', '🐦'][idx % 4];
      return `
        <g class="svg-hotspot bush-hider ${b.opened ? 'opened' : ''}"
           transform="translate(${b.x}, ${b.y})"
           data-pattern-opt="${b.value}" role="button" tabindex="0" aria-label="拨开 ${b.value} 号灌木丛">
          <!-- 左右灌木分开效果 -->
          <g class="${showFox || b.opened ? 'bush-split-left' : 'subtle-wiggle'}">
            <ellipse cx="-26" cy="8" rx="40" ry="30" fill="#22C55E" stroke="#15803D" stroke-width="3.5" />
          </g>
          <g class="${showFox || b.opened ? 'bush-split-right' : 'subtle-wiggle'}">
            <ellipse cx="26" cy="8" rx="40" ry="30" fill="#16A34A" stroke="#15803D" stroke-width="3.5" />
          </g>
          <g class="${showFox || b.opened ? 'bush-fade-mid' : 'subtle-wiggle'}">
            <ellipse cx="0" cy="-10" rx="38" ry="30" fill="#4ADE80" stroke="#15803D" stroke-width="3.5" />
          </g>
          ${
            showFox
              ? `<g transform="translate(0, -16)">
                   ${renderBurstStars(66)}
                   <g class="animal-emerge">
                     <text x="-48" y="-28" font-size="20" class="float-spark">🍃</text>
                     <text x="42" y="-32" font-size="20" class="float-spark">✨</text>
                     <circle r="38" fill="#FEF08A" stroke="#EA580C" stroke-width="5" />
                     <text y="14" text-anchor="middle" font-size="46">🦊</text>
                     <rect x="-64" y="-66" width="128" height="28" rx="14" fill="#EA580C" stroke="#FFFFFF" stroke-width="2" />
                     <text y="-47" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">哎呀，被算准啦！</text>
                   </g>
                 </g>`
              : b.opened
              ? `<g class="empty-pop">
                   <text y="-10" text-anchor="middle" font-size="24">${emptyCritter}</text>
                   <text y="12" text-anchor="middle" font-size="13" font-weight="900" fill="#14532D">空的哦~</text>
                 </g>`
              : ''
          }
          <rect x="-32" y="28" width="64" height="36" rx="12" fill="#FFFBEB" stroke="#92400E" stroke-width="3" />
          <text y="53" text-anchor="middle" font-size="22" font-weight="900" fill="#78350F">${b.value}</text>
        </g>
      `;
    })
    .join('');

  // 开场小狐狸顺着石板冲进目标草丛！
  const foxDash = hidingAnim
    ? `<g class="hiding-runner" style="--sx:118px; --sy:390px; --tx:${targetBush.x}px; --ty:${targetBush.y}px;">
         <text x="-38" y="16" font-size="22">💨</text>
         <circle r="34" fill="#FFFBEB" stroke="#EA580C" stroke-width="4" />
         <text y="13" text-anchor="middle" font-size="42">🦊</text>
         <rect x="-62" y="-56" width="124" height="26" rx="13" fill="#EA580C" />
         <text y="-38" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">钻进草丛躲起来！</text>
       </g>
       <g transform="translate(${targetBush.x}, ${targetBush.y})">
         <g class="hide-puff">
           <text x="-24" y="-12" font-size="22">🍃</text>
           <text x="20" y="-18" font-size="20">🍃</text>
           <circle r="18" fill="#BBF7D0" opacity="0.85" />
         </g>
       </g>`
    : '';

  return `
    <svg viewBox="0 0 800 480" class="scene-svg" role="img" aria-label="森林脚印规律捉迷藏场景">
      <rect width="800" height="190" fill="#DCFCE7" />
      <rect y="170" width="800" height="310" fill="#A7F3D0" />
      <path d="M 50 420 Q 220 310 400 370 T 740 240" stroke="#FDE68A" stroke-width="76" stroke-linecap="round" fill="none" />
      <path d="M 50 420 Q 220 310 400 370 T 740 240" stroke="#D97706" stroke-width="3" stroke-dasharray="10 10" fill="none" opacity="0.5" />

      ${bushes}
      ${stones}
      ${foxDash}
    </svg>
  `;
}

/**
 * 5) 魔法森林：汉字精灵捉迷藏（开场闪光钻进云朵/树洞/蘑菇 + 抓到时星芒蹦出欢呼！）
 */
export function renderMagicForestScene(round, hidingAnim) {
  const spotsMarkup = round.spots
    .map((sp, idx) => {
      const isMeasure = round.subKind === 'measure';
      const labelMain = isMeasure ? `${sp.emoji}` : sp.char;
      const labelSub = isMeasure ? sp.name : sp.py || '';
      const isShaking = round.shakeIdx === idx;

      let hiderArt = '';
      if (sp.kind === 'cloud') {
        hiderArt = `
          <g class="${sp.found ? 'bush-parted' : ''}">
            <ellipse cx="-24" cy="4" rx="30" ry="20" fill="#FFFFFF" stroke="#93C5FD" stroke-width="3" />
            <ellipse cx="24" cy="4" rx="30" ry="20" fill="#FFFFFF" stroke="#93C5FD" stroke-width="3" />
            <ellipse cx="0" cy="-10" rx="34" ry="24" fill="#FFFFFF" stroke="#93C5FD" stroke-width="3" />
          </g>`;
      } else if (sp.kind === 'hollow') {
        hiderArt = `
          <ellipse rx="46" ry="52" fill="#451A03" stroke="#92400E" stroke-width="5" />
          <ellipse rx="36" ry="42" fill="#FEF3C7" opacity="${sp.found ? 1 : 0.92}" />`;
      } else {
        hiderArt = `
          <rect x="-18" y="8" width="36" height="46" rx="12" fill="#FEF3C7" stroke="#D97706" stroke-width="3" />
          <path d="M -64 14 Q 0 -68 64 14 Z" fill="${sp.capColor || '#EF4444'}" stroke="#7F1D1D" stroke-width="3.5" />
          <circle cx="-26" cy="-16" r="9" fill="#FFFFFF" opacity="0.88" />
          <circle cx="26" cy="-18" r="7" fill="#FFFFFF" opacity="0.88" />
          <circle cx="0" cy="-30" r="6" fill="#FFFFFF" opacity="0.85" />`;
      }

      const cardY = sp.kind === 'mushroom' ? 6 : -20;

      return `
        <g class="svg-hotspot ${sp.found ? 'found-spot' : ''}"
           transform="translate(${sp.x}, ${sp.y})"
           data-hanzi-idx="${idx}" role="button" tabindex="0" aria-label="翻开${isMeasure ? sp.name : sp.char}">
          <g class="${isShaking ? 'door-nope' : ''}">
            ${hiderArt}
            <rect x="-34" y="${cardY}" width="68" height="${labelSub ? 48 : 42}" rx="15"
                  fill="${sp.found ? '#DCFCE7' : 'rgba(255,255,255,0.95)'}"
                  stroke="${sp.found ? '#2F9E44' : '#EA580C'}" stroke-width="3" />
            <text y="${cardY + (labelSub ? 27 : 30)}" text-anchor="middle" font-size="${isMeasure ? 26 : 28}" font-weight="900" fill="#1E293B">${labelMain}</text>
            ${labelSub ? `<text y="${cardY + 42}" text-anchor="middle" font-size="11" font-weight="800" fill="#64748B">${labelSub}</text>` : ''}
          </g>
          ${
            hidingAnim
              ? `<g class="magic-disguise">
                   <circle r="30" fill="#FEF08A" opacity="0.8" />
                   <text y="10" text-anchor="middle" font-size="24">✨</text>
                 </g>`
              : ''
          }
          ${
            sp.found
              ? `<g transform="translate(36, -26)">
                   ${renderBurstStars(42)}
                   <g class="animal-emerge">
                     <circle r="24" fill="#FEF08A" stroke="#2F9E44" stroke-width="3.5" />
                     <text y="9" text-anchor="middle" font-size="26">${round.animal.emoji}</text>
                   </g>
                 </g>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 800 480" class="scene-svg" role="img" aria-label="魔法森林汉字精灵捉迷藏场景">
      <defs>
        <linearGradient id="forestSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#BAE6FD" />
          <stop offset="100%" stop-color="#FEF9C3" />
        </linearGradient>
      </defs>
      <rect width="800" height="480" fill="url(#forestSky)" />
      <ellipse cx="400" cy="450" rx="480" ry="135" fill="#86EFAC" />
      <ellipse cx="400" cy="472" rx="430" ry="95" fill="#4ADE80" />

      <path d="M 332 390 Q 348 250 350 130 L 450 130 Q 452 250 468 390 Z" fill="#A16207" stroke="#713F12" stroke-width="4" />
      <circle cx="315" cy="116" r="78" fill="#22C55E" stroke="#15803D" stroke-width="4" />
      <circle cx="400" cy="84" r="94" fill="#4ADE80" stroke="#15803D" stroke-width="4" />
      <circle cx="485" cy="116" r="78" fill="#16A34A" stroke="#15803D" stroke-width="4" />

      ${spotsMarkup}
    </svg>
  `;
}
