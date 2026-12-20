// 实景绘本 SVG（一）：童话卧室方位捉迷藏 + 玩具屋图形伪装捉迷藏（含躲藏烟尘与星芒爆开动效）

import { BEDROOM_SPOTS } from './scenes-data.js';

/**
 * 通用“抓到啦！”原地彩色星芒炸开效果（用于内层 <g>，不带 translate）
 */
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
 * 1) 童话卧室实景捉迷藏（上下左右、前后里外）
 */
export function renderBedroomScene(round, hidingAnim) {
  const checked = new Set(round.checkedIds || []);
  const foundTarget = round.found;
  const curtainOpen = checked.has('curtain-behind') || (foundTarget && round.targetSpotId === 'curtain-behind');
  const boxOpen = checked.has('box-inside') || (foundTarget && round.targetSpotId === 'box-inside');
  const hideSpot = round.targetSpot;

  const hotspots = BEDROOM_SPOTS.map((sp) => {
    const isChecked = checked.has(sp.id);
    const isFound = foundTarget && round.targetSpotId === sp.id;
    const emptyEmoji = (sp.emptyProp || '✨').split(' ')[0];
    return `
      <g class="svg-hotspot ${isChecked ? 'checked' : ''} ${isFound ? 'found-spot' : ''}"
         data-spot-id="${sp.id}" data-spot-label="${sp.label}" role="button" tabindex="0" aria-label="翻找${sp.label}">
        <rect x="${sp.x - sp.w / 2}" y="${sp.y - sp.h / 2}" width="${sp.w}" height="${sp.h}" rx="16"
              class="hotspot-zone" />
        ${
          isFound
            ? `<g transform="translate(${sp.x}, ${sp.y})">
                 ${renderBurstStars(66)}
                 <g class="animal-emerge">
                   <text x="-48" y="-36" font-size="22" class="float-spark">🎉</text>
                   <text x="40" y="-38" font-size="22" class="float-spark">✨</text>
                   <circle r="38" fill="#FEF08A" stroke="#2F9E44" stroke-width="5" />
                   <text y="14" text-anchor="middle" font-size="46">${round.animal.emoji}</text>
                   <rect x="-58" y="-66" width="116" height="28" rx="14" fill="#2F9E44" stroke="#FFFFFF" stroke-width="2.5" />
                   <text y="-47" text-anchor="middle" font-size="14" font-weight="900" fill="#FFFFFF">哇！被抓到啦！</text>
                 </g>
               </g>`
            : isChecked
            ? `<g transform="translate(${sp.x}, ${sp.y})">
                 <g class="empty-pop">
                   <text y="-10" text-anchor="middle" font-size="22">${emptyEmoji}</text>
                   <rect x="-42" y="2" width="84" height="22" rx="11" fill="rgba(255,255,255,0.94)" stroke="#F59E0B" stroke-width="2" />
                   <text y="17" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">空空的哦~</text>
                 </g>
               </g>`
            : `<g transform="translate(${sp.x}, ${sp.y})">
                 <g class="sparkle-hint">
                   <circle r="13" fill="rgba(255,255,255,0.72)" stroke="#EA580C" stroke-width="2" stroke-dasharray="4 3" />
                   <text y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#C2410C">?</text>
                 </g>
               </g>`
        }
      </g>
    `;
  }).join('');

  // 躲好后偶尔探出小眼睛晃一下（增加真实找人的兴奋感）
  const peekCue = !hidingAnim && !foundTarget
    ? `<g transform="translate(${hideSpot.x}, ${hideSpot.y - 12})" pointer-events="none">
         <g class="peek-blink">
           <circle cx="-7" cy="0" r="4" fill="#FFFFFF" stroke="#7C2D12" stroke-width="1.5" />
           <circle cx="7" cy="0" r="4" fill="#FFFFFF" stroke="#7C2D12" stroke-width="1.5" />
           <circle cx="-6" cy="0" r="2" fill="#1E293B" />
           <circle cx="8" cy="0" r="2" fill="#1E293B" />
         </g>
       </g>`
    : '';

  // 开场 1-2-3 蹦跳冲向藏身处 + 落地烟尘 puff！
  const runner = hidingAnim
    ? `<g class="hiding-runner" style="--sx:400px; --sy:365px; --tx:${hideSpot.x}px; --ty:${hideSpot.y}px;">
         <text x="-38" y="20" font-size="22" opacity="0.85">💨</text>
         <circle r="36" fill="#FFFBEB" stroke="#EA580C" stroke-width="4.5" />
         <text y="13" text-anchor="middle" font-size="44">${round.animal.emoji}</text>
         <rect x="-70" y="-60" width="140" height="28" rx="14" fill="#EA580C" stroke="#FFFFFF" stroke-width="2" />
         <text y="-41" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">1、2、3 跑去藏好！</text>
       </g>
       <g transform="translate(${hideSpot.x}, ${hideSpot.y})">
         <g class="hide-puff">
           <circle cx="-16" cy="0" r="14" fill="#FFFFFF" opacity="0.88" />
           <circle cx="16" cy="4" r="16" fill="#FEF3C7" opacity="0.88" />
           <circle cx="0" cy="-12" r="18" fill="#FFFFFF" opacity="0.92" />
         </g>
       </g>`
    : '';

  return `
    <svg viewBox="0 0 800 480" class="scene-svg" role="img" aria-label="童话卧室方位捉迷藏场景">
      <defs>
        <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF5E1" />
          <stop offset="100%" stop-color="#FDE6C4" />
        </linearGradient>
        <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E7C292" />
          <stop offset="100%" stop-color="#D4A36A" />
        </linearGradient>
      </defs>

      <rect width="800" height="305" fill="url(#wallGrad)" />
      <rect y="305" width="800" height="175" fill="url(#floorGrad)" />
      <line x1="0" y1="305" x2="800" y2="305" stroke="#C5935A" stroke-width="5" />
      <g stroke="rgba(146,84,26,0.16)" stroke-width="2">
        <line x1="0" y1="350" x2="800" y2="350" />
        <line x1="0" y1="400" x2="800" y2="400" />
        <line x1="0" y1="448" x2="800" y2="448" />
      </g>

      <ellipse cx="420" cy="404" rx="220" ry="52" fill="#FEF3C7" stroke="#F59E0B" stroke-width="4" stroke-dasharray="10 6" />
      <ellipse cx="420" cy="404" rx="170" ry="34" fill="#FDE68A" opacity="0.6" />

      <!-- 窗户 -->
      <g transform="translate(275, 58)">
        <rect width="160" height="150" rx="14" fill="#BAE6FD" stroke="#92400E" stroke-width="8" />
        <circle cx="122" cy="36" r="18" fill="#FDE047" />
        <ellipse cx="52" cy="46" rx="26" ry="12" fill="#FFFFFF" />
        <ellipse cx="95" cy="76" rx="20" ry="10" fill="#FFFFFF" opacity="0.9" />
        <line x1="80" y1="0" x2="80" y2="150" stroke="#92400E" stroke-width="5" />
        <line x1="0" y1="75" x2="160" y2="75" stroke="#92400E" stroke-width="5" />
      </g>
      <g class="curtain-leaf ${curtainOpen ? 'open' : ''}">
        <path d="M 272 52 L 352 52 L 348 225 Q 312 216 272 228 Z" fill="#FB7185" stroke="#BE123C" stroke-width="3" />
        <path d="M 294 52 L 292 222 M 322 52 L 320 220" stroke="#FDA4AF" stroke-width="3" />
      </g>
      <path d="M 412 52 L 444 52 L 444 224 Q 428 214 412 222 Z" fill="#FB7185" stroke="#BE123C" stroke-width="3" />
      <rect x="256" y="46" width="204" height="10" rx="5" fill="#78350F" />

      <!-- 盆栽 -->
      <g transform="translate(416, 175)">
        <ellipse cx="0" cy="-16" rx="34" ry="26" fill="#22C55E" stroke="#15803D" stroke-width="3" />
        <ellipse cx="-22" cy="-2" rx="22" ry="18" fill="#4ADE80" stroke="#15803D" stroke-width="3" />
        <ellipse cx="22" cy="-2" rx="22" ry="18" fill="#16A34A" stroke="#15803D" stroke-width="3" />
        <path d="M -22 14 L 22 14 L 16 50 L -16 50 Z" fill="#EA580C" stroke="#9A3412" stroke-width="3" />
        <rect x="-26" y="10" width="52" height="10" rx="4" fill="#FB923C" stroke="#9A3412" stroke-width="3" />
      </g>

      <!-- 大书桌 -->
      <g>
        <rect x="88" y="294" width="120" height="80" fill="rgba(120,53,15,0.12)" rx="8" />
        <rect x="74" y="292" width="16" height="96" rx="4" fill="#92400E" />
        <rect x="206" y="292" width="16" height="96" rx="4" fill="#92400E" />
        <rect x="64" y="274" width="168" height="22" rx="8" fill="#D97706" stroke="#78350F" stroke-width="3" />
        <rect x="84" y="256" width="32" height="18" rx="4" fill="#3B82F6" stroke="#1D4ED8" stroke-width="2" />
        <rect x="88" y="246" width="28" height="11" rx="3" fill="#F43F5E" stroke="#BE123C" stroke-width="2" />
        <path d="M 196 274 L 196 244 L 182 232" stroke="#475569" stroke-width="4" fill="none" stroke-linecap="round" />
        <path d="M 170 238 L 196 226 L 200 244 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="2.5" />
        <text x="148" y="290" text-anchor="middle" font-size="12" font-weight="900" fill="#FFFBEB">大书桌</text>
      </g>

      <!-- 小木床 -->
      <g>
        <rect x="576" y="256" width="140" height="44" rx="6" fill="rgba(120,53,15,0.16)" />
        <rect x="708" y="176" width="18" height="126" rx="6" fill="#92400E" />
        <rect x="568" y="218" width="14" height="84" rx="5" fill="#92400E" />
        <rect x="572" y="226" width="144" height="32" rx="10" fill="#E0F2FE" stroke="#0284C7" stroke-width="3" />
        <rect x="668" y="206" width="38" height="22" rx="10" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5" />
        <path d="M 578 232 L 664 232 L 664 260 L 578 260 Z" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5" />
        <text x="646" y="251" text-anchor="middle" font-size="12" font-weight="900" fill="#FFFFFF">小木床</text>
      </g>

      <!-- 红沙发 -->
      <g>
        <rect x="352" y="264" width="132" height="58" rx="18" fill="#EF4444" stroke="#991B1B" stroke-width="3.5" />
        <rect x="342" y="308" width="152" height="46" rx="14" fill="#F87171" stroke="#991B1B" stroke-width="3.5" />
        <rect x="334" y="294" width="24" height="62" rx="10" fill="#DC2626" stroke="#991B1B" stroke-width="3" />
        <rect x="478" y="294" width="24" height="62" rx="10" fill="#DC2626" stroke="#991B1B" stroke-width="3" />
        <rect x="348" y="354" width="12" height="14" rx="3" fill="#78350F" />
        <rect x="476" y="354" width="12" height="14" rx="3" fill="#78350F" />
        <text x="418" y="336" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">红沙发</text>
      </g>

      <!-- 玩具箱 -->
      <g>
        <rect x="634" y="334" width="90" height="64" rx="10" fill="#F59E0B" stroke="#92400E" stroke-width="3.5" />
        <g class="box-lid ${boxOpen ? 'open' : ''}" transform-origin="634px 334px">
          <rect x="628" y="318" width="102" height="20" rx="7" fill="#FBBF24" stroke="#92400E" stroke-width="3.5" />
          <circle cx="679" cy="328" r="4" fill="#92400E" />
        </g>
        <text x="679" y="372" text-anchor="middle" font-size="13" font-weight="900" fill="#78350F">玩具箱</text>
      </g>

      ${peekCue}
      ${hotspots}
      ${runner}
    </svg>
  `;
}

function renderPlayroomProp(obj) {
  switch (obj.id) {
    case 'rubik':
      return `
        <g>
          <polygon points="-26,-16 0,-30 26,-16 0,-2" fill="#FDE047" stroke="#78350F" stroke-width="2.5" />
          <polygon points="-26,-16 0,-2 0,28 -26,14" fill="#EF4444" stroke="#78350F" stroke-width="2.5" />
          <polygon points="0,-2 26,-16 26,14 0,28" fill="#3B82F6" stroke="#78350F" stroke-width="2.5" />
          <line x1="-13" y1="-9" x2="-13" y2="21" stroke="#FFFFFF" stroke-width="2" />
          <line x1="13" y1="-9" x2="13" y2="21" stroke="#FFFFFF" stroke-width="2" />
          <line x1="-26" y1="0" x2="0" y2="14" stroke="#FFFFFF" stroke-width="2" />
          <line x1="0" y1="14" x2="26" y2="0" stroke="#FFFFFF" stroke-width="2" />
        </g>`;
    case 'dice':
      return `
        <g>
          <polygon points="-24,-14 0,-28 24,-14 0,0" fill="#FFFFFF" stroke="#475569" stroke-width="2.5" />
          <polygon points="-24,-14 0,0 0,26 -24,12" fill="#F1F5F9" stroke="#475569" stroke-width="2.5" />
          <polygon points="0,0 24,-14 24,12 0,26" fill="#E2E8F0" stroke="#475569" stroke-width="2.5" />
          <circle cx="0" cy="-14" r="3.5" fill="#EF4444" />
          <circle cx="-12" cy="4" r="3" fill="#1E293B" />
          <circle cx="-6" cy="12" r="3" fill="#1E293B" />
          <circle cx="12" cy="6" r="3" fill="#1E293B" />
        </g>`;
    case 'ball':
      return `
        <g>
          <circle r="28" fill="#F97316" stroke="#9A3412" stroke-width="3" />
          <path d="M -27 0 L 27 0 M 0 -27 L 0 27" stroke="#9A3412" stroke-width="2.2" />
          <path d="M -18 -20 Q -6 0 -18 20 M 18 -20 Q 6 0 18 20" stroke="#9A3412" stroke-width="2.2" fill="none" />
          <ellipse cx="-9" cy="-10" rx="6" ry="4" fill="rgba(255,255,255,0.35)" />
        </g>`;
    case 'globe':
      return `
        <g>
          <path d="M -16 32 L 16 32 M 0 24 L 0 32" stroke="#78350F" stroke-width="4" stroke-linecap="round" />
          <circle r="25" fill="#38BDF8" stroke="#0369A1" stroke-width="3" />
          <path d="M -12 -10 Q -2 -18 8 -8 Q 14 2 4 10 Q -8 8 -12 -10 Z" fill="#4ADE80" />
          <path d="M -18 6 Q -10 14 -2 18 Q -14 20 -18 6 Z" fill="#22C55E" />
        </g>`;
    case 'can':
      return `
        <g>
          <rect x="-20" y="-20" width="40" height="44" fill="#FB7185" stroke="#9F1239" stroke-width="2.5" />
          <ellipse cx="0" cy="24" rx="20" ry="7" fill="#E11D48" stroke="#9F1239" stroke-width="2.5" />
          <ellipse cx="0" cy="-20" rx="20" ry="7" fill="#FECDD3" stroke="#9F1239" stroke-width="2.5" />
          <rect x="-20" y="-6" width="40" height="12" fill="#FEF08A" />
        </g>`;
    case 'drum':
      return `
        <g>
          <rect x="-26" y="-14" width="52" height="34" fill="#EF4444" stroke="#7F1D1D" stroke-width="2.5" />
          <ellipse cx="0" cy="20" rx="26" ry="9" fill="#DC2626" stroke="#7F1D1D" stroke-width="2.5" />
          <ellipse cx="0" cy="-14" rx="26" ry="9" fill="#FEF9C3" stroke="#7F1D1D" stroke-width="2.5" />
          <path d="M -20 -6 L -10 16 L 0 -6 L 10 16 L 20 -6" stroke="#FDE047" stroke-width="2.5" fill="none" />
        </g>`;
    case 'book':
      return `
        <g>
          <polygon points="-36,-10 -8,-24 36,-10 8,4" fill="#3B82F6" stroke="#1E3A8A" stroke-width="2.5" />
          <polygon points="-36,-10 8,4 8,22 -36,8" fill="#1D4ED8" stroke="#1E3A8A" stroke-width="2.5" />
          <polygon points="8,4 36,-10 36,8 8,22" fill="#FFFBEB" stroke="#1E3A8A" stroke-width="2.5" />
          <line x1="12" y1="9" x2="32" y2="-1" stroke="#CBD5E1" stroke-width="2" />
        </g>`;
    default:
      return `
        <g>
          <polygon points="-24,-18 4,-28 28,-18 0,-8" fill="#FFFFFF" stroke="#0369A1" stroke-width="2.5" />
          <polygon points="-24,-18 0,-8 0,28 -24,18" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5" />
          <polygon points="0,-8 28,-18 28,18 0,28" fill="#E0F2FE" stroke="#0369A1" stroke-width="2.5" />
          <rect x="-19" y="0" width="14" height="12" rx="2" fill="#FFFFFF" />
        </g>`;
  }
}

/**
 * 2) 玩具游乐室：图形伪装捉迷藏（开场魔法变身烟雾 + 抓到时星芒炸开现形欢呼！）
 */
export function renderPlayroomScene(round, hidingAnim) {
  const propsMarkup = round.objects
    .map((obj, idx) => {
      const isShaking = round.shakeIdx === idx;
      return `
        <g class="svg-hotspot playroom-prop ${obj.found ? 'found-spot' : ''}"
           transform="translate(${obj.x}, ${obj.y})"
           data-shape-idx="${idx}" role="button" tabindex="0" aria-label="${obj.name}">
          <circle r="46" fill="transparent" class="prop-hit" />
          <g class="${isShaking ? 'door-nope' : ''}">
            ${renderPlayroomProp(obj)}
          </g>
          ${
            hidingAnim && obj.isCorrect
              ? `<g class="magic-disguise">
                   <circle r="36" fill="#FEF08A" opacity="0.85" />
                   <text y="10" text-anchor="middle" font-size="32">${round.animal.emoji}</text>
                   <text x="26" y="-20" font-size="18">✨</text>
                 </g>`
              : ''
          }
          <rect x="-38" y="34" width="76" height="22" rx="11"
                fill="${obj.found ? '#2F9E44' : 'rgba(255,255,255,0.92)'}"
                stroke="${obj.found ? '#1E7A30' : '#CBD5E1'}" stroke-width="2" />
          <text y="49" text-anchor="middle" font-size="12" font-weight="900"
                fill="${obj.found ? '#FFFFFF' : '#334155'}">${obj.found ? `✅ ${obj.shape}` : obj.name}</text>
          ${
            obj.found
              ? `<g transform="translate(0, -34)">
                   ${renderBurstStars(48)}
                   <g class="animal-emerge">
                     <text x="-34" y="-22" font-size="18" class="float-spark">✨</text>
                     <text x="28" y="-24" font-size="18" class="float-spark">🎉</text>
                     <circle r="28" fill="#FEF08A" stroke="#2F9E44" stroke-width="4" />
                     <text y="11" text-anchor="middle" font-size="34">${round.animal.emoji}</text>
                   </g>
                 </g>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 800 480" class="scene-svg" role="img" aria-label="玩具屋立体图形伪装捉迷藏场景">
      <rect width="800" height="310" fill="#FEF9EC" />
      <rect y="310" width="800" height="170" fill="#E8C99B" />
      <line x1="0" y1="310" x2="800" y2="310" stroke="#C5935A" stroke-width="5" />

      <path d="M 30 28 Q 400 72 770 28" stroke="#D97706" stroke-width="3" fill="none" />
      <polygon points="110,38 134,42 120,66" fill="#FB7185" />
      <polygon points="220,48 244,50 232,74" fill="#38BDF8" />
      <polygon points="340,54 364,54 352,78" fill="#FACC15" />
      <polygon points="460,54 484,52 472,76" fill="#4ADE80" />
      <polygon points="580,46 604,44 592,68" fill="#A78BFA" />
      <polygon points="680,36 704,32 694,58" fill="#FB923C" />

      <rect x="64" y="182" width="672" height="18" rx="8" fill="#D97706" stroke="#78350F" stroke-width="3" />
      <rect x="110" y="200" width="16" height="30" rx="4" fill="#92400E" />
      <rect x="674" y="200" width="16" height="30" rx="4" fill="#92400E" />

      <rect x="76" y="330" width="648" height="120" rx="28" fill="#ECFDF5" stroke="#34D399" stroke-width="4" />

      ${propsMarkup}
    </svg>
  `;
}
