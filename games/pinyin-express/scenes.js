// Storybook SVG renderer for all 4 Pinyin Express stations
// Outer <g transform="translate(x,y)"> ONLY positions; inner <g class="anim-*"> ONLY animates.
import { applyTone, BLEND_ITEMS, RULE_ITEMS, SWITCH_ITEMS, TONE_ITEMS, TONE_META } from './data.js';

function drawMiniTrain(x, y, label = '', color = '#E63946') {
  return `
    <g transform="translate(${x}, ${y})">
      <g class="anim-bob">
        <rect x="-34" y="-22" width="68" height="32" rx="10" fill="${color}" stroke="#7F1D1D" stroke-width="2.4"/>
        <rect x="10" y="-34" width="22" height="16" rx="4" fill="#FFD166" stroke="#92400E" stroke-width="2"/>
        <rect x="-26" y="-31" width="12" height="11" rx="3" fill="#334155"/>
        <circle cx="-20" cy="13" r="8" fill="#1E293B" stroke="#F8FAFC" stroke-width="2"/>
        <circle cx="18" cy="13" r="8" fill="#1E293B" stroke="#F8FAFC" stroke-width="2"/>
        <text y="-1" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="900">${label}</text>
      </g>
    </g>
  `;
}

// Station 1: 4-Track Tone Roller Coaster
function renderToneCoaster(st) {
  const item = TONE_ITEMS[st.itemIndex];
  const picked = st.trainAnim.startsWith('go-tone-') ? Number(st.trainAnim.slice(8)) : 0;

  const tracks = [
    { tone: 1, x: 40, label: '一声平 ˉ', path: 'M 0 38 L 136 38', trainPos: [68, 22], color: '#3B82F6' },
    { tone: 2, x: 214, label: '二声扬 ˊ', path: 'M 0 64 L 136 16', trainPos: [76, 26], color: '#10B981' },
    { tone: 3, x: 388, label: '三声拐弯 ˇ', path: 'M 0 24 L 68 68 L 136 22', trainPos: [68, 48], color: '#F59E0B' },
    { tone: 4, x: 562, label: '四声降 ˋ', path: 'M 0 16 L 136 66', trainPos: [74, 34], color: '#EF4444' },
  ];

  return `
    <rect width="760" height="236" rx="18" fill="#F0F9FF"/>
    <g transform="translate(88, 34)"><g class="anim-drift"><ellipse cx="0" cy="0" rx="28" ry="11" fill="#FFFFFF" opacity="0.9"/><ellipse cx="18" cy="-4" rx="18" ry="10" fill="#FFFFFF" opacity="0.9"/></g></g>
    <g transform="translate(696, 36)"><g class="anim-pulse"><circle cx="0" cy="0" r="18" fill="#FFD166"/></g></g>
    <rect x="0" y="182" width="760" height="54" fill="#A7E38C"/>
    <!-- Cargo station prompt card -->
    <g transform="translate(380, 38)">
      <rect x="-175" y="-24" width="350" height="48" rx="24" fill="#FFFFFF" stroke="#60A5FA" stroke-width="3"/>
      <text y="7" text-anchor="middle" font-size="22" font-weight="900" fill="#1E293B">
        ${item.icon} ${item.word} · ${st.itemSolved ? item.syllable : `${item.base} (?)`}
      </text>
    </g>
    <!-- 4 visual tone roller coaster tracks -->
    ${tracks.map((tr) => {
      const isPicked = picked === tr.tone;
      const isRight = st.itemSolved && tr.tone === item.tone;
      return `
        <g transform="translate(${tr.x}, 82)">
          <rect x="-10" y="-8" width="156" height="106" rx="16"
            fill="${isRight ? '#DCFCE7' : isPicked ? '#FEF2F2' : '#FFFFFF'}"
            stroke="${isRight ? '#22C55E' : isPicked ? '#EF4444' : '#CBD5E1'}"
            stroke-width="${isRight || isPicked ? '3.5' : '2.2'}"/>
          <path d="${tr.path}" fill="none" stroke="${tr.color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="68" y="90" text-anchor="middle" font-size="14" font-weight="900" fill="${tr.color}">${tr.label}</text>
          ${isPicked ? drawMiniTrain(tr.trainPos[0], tr.trainPos[1], applyTone(item.base, tr.tone), isRight ? '#22C55E' : '#EF4444') : ''}
        </g>
      `;
    }).join('')}
  `;
}

// Station 2: Blending Train (Locomotive + Carriage + Tone Flag)
function renderBlendStation(st) {
  const item = BLEND_ITEMS[st.itemIndex];
  const initLabel = st.selInitial || '?';
  const finLabel = st.selFinal ? (st.selTone ? applyTone(st.selFinal, st.selTone) : st.selFinal) : '?';
  const fullBuilt = st.selInitial && st.selFinal
    ? st.selInitial + (st.selTone ? applyTone(st.selFinal, st.selTone) : st.selFinal)
    : '___';
  const shiftX = st.itemSolved ? 90 : 0;

  return `
    <rect width="760" height="236" rx="18" fill="#FFFBEB"/>
    <rect x="0" y="176" width="760" height="60" fill="#A3D977"/>
    <!-- Wooden railway tracks -->
    <line x1="20" y1="184" x2="740" y2="184" stroke="#64748B" stroke-width="6"/>
    <line x1="20" y1="194" x2="740" y2="194" stroke="#475569" stroke-width="5"/>
    <!-- Target animal waiting on platform -->
    <g transform="translate(615, 112)">
      <rect x="-78" y="-58" width="156" height="106" rx="20" fill="#FFFFFF" stroke="#F59E0B" stroke-width="3"/>
      <text y="-6" text-anchor="middle" font-size="44">${item.icon}</text>
      <text y="32" text-anchor="middle" font-size="18" font-weight="900" fill="#92400E">
        ${item.word}${st.itemSolved ? ` (${item.syllable})` : ''}
      </text>
    </g>
    <!-- Live coupled train -->
    <g class="train-move" transform="translate(${135 + shiftX}, 136)">
      <!-- Connector coupler -->
      <line x1="92" y1="14" x2="132" y2="14" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
      <!-- Locomotive (Initial) -->
      <g transform="translate(0, 0)">
        <rect x="0" y="-26" width="96" height="58" rx="14" fill="#EF4444" stroke="#7F1D1D" stroke-width="3"/>
        <rect x="14" y="-44" width="22" height="20" rx="4" fill="#334155"/>
        <rect x="54" y="-40" width="34" height="18" rx="5" fill="#FEF08A" stroke="#92400E" stroke-width="2"/>
        <circle cx="24" cy="36" r="12" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
        <circle cx="72" cy="36" r="12" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
        <text x="48" y="-12" text-anchor="middle" font-size="11" font-weight="800" fill="#FEE2E2">声母车头</text>
        <text x="48" y="18" text-anchor="middle" font-size="30" font-weight="900" fill="#FFFFFF">${initLabel}</text>
      </g>
      <!-- Carriage (Final + Tone Flag) -->
      <g transform="translate(128, 0)">
        ${st.selTone ? `
          <line x1="56" y1="-26" x2="56" y2="-62" stroke="#92400E" stroke-width="3"/>
          <rect x="56" y="-62" width="54" height="24" rx="6" fill="#F59E0B"/>
          <text x="83" y="-45" text-anchor="middle" font-size="15" font-weight="900" fill="#FFFFFF">${TONE_META[st.selTone - 1].name}</text>
        ` : ''}
        <rect x="0" y="-26" width="112" height="58" rx="14" fill="#3B82F6" stroke="#1E3A8A" stroke-width="3"/>
        <circle cx="28" cy="36" r="12" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
        <circle cx="84" cy="36" r="12" fill="#1E293B" stroke="#F8FAFC" stroke-width="2.5"/>
        <text x="56" y="-12" text-anchor="middle" font-size="11" font-weight="800" fill="#DBEAFE">韵母车厢</text>
        <text x="56" y="18" text-anchor="middle" font-size="30" font-weight="900" fill="#FFFFFF">${finLabel}</text>
      </g>
    </g>
    <!-- Live syllable preview badge -->
    <g transform="translate(260, 38)">
      <rect x="-125" y="-22" width="250" height="44" rx="22" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5"/>
      <text y="7" text-anchor="middle" font-size="22" font-weight="900" fill="#1E3A8A">当前拼出：${fullBuilt}</text>
    </g>
  `;
}

// Station 3: Switchyard for Confusable Initials (b/d/p/q, z/zh, s/sh, n/l)
function renderSwitchyard(st) {
  const item = SWITCH_ITEMS[st.itemIndex];
  const pickedIdx = st.trainAnim.startsWith('switch-') ? Number(st.trainAnim.slice(7)) : -1;
  const count = item.tracks.length;
  const startY = count === 2 ? 72 : 34;
  const gapY = count === 2 ? 96 : 52;

  return `
    <rect width="760" height="236" rx="18" fill="#F0FDF4"/>
    <!-- Incoming cargo train on left -->
    <g transform="translate(115, 118)">
      <rect x="-86" y="-56" width="172" height="112" rx="20" fill="#FFFFFF" stroke="#10B981" stroke-width="3.2"/>
      <text y="-8" text-anchor="middle" font-size="44">${item.icon}</text>
      <text y="28" text-anchor="middle" font-size="20" font-weight="900" fill="#065F46">${item.word}</text>
      <text y="48" text-anchor="middle" font-size="16" font-weight="900" fill="#0F766E">
        ${st.itemSolved ? item.syllable : `(?)${item.tail}`}
      </text>
    </g>
    <!-- Branching switchyard rails -->
    ${item.tracks.map((tr, idx) => {
      const ty = startY + idx * gapY;
      const isPicked = pickedIdx === idx;
      const isRight = st.itemSolved && tr.letter === item.answer;
      return `
        <path d="M 205 118 C 280 118, 290 ${ty + 18}, 360 ${ty + 18} L 430 ${ty + 18}"
          fill="none" stroke="${isRight ? '#22C55E' : isPicked ? '#EF4444' : '#94A3B8'}"
          stroke-width="${isRight || isPicked ? '7' : '4.5'}" stroke-linecap="round"/>
        <g transform="translate(432, ${ty - 4})">
          <rect x="0" y="0" width="290" height="44" rx="14"
            fill="${isRight ? '#DCFCE7' : isPicked ? '#FEF2F2' : '#FFFFFF'}"
            stroke="${isRight ? '#22C55E' : isPicked ? '#EF4444' : '#CBD5E1'}"
            stroke-width="${isRight || isPicked ? '3.2' : '2.2'}"/>
          <text x="40" y="30" text-anchor="middle" font-size="28" font-weight="900" fill="#1E293B">${tr.letter}</text>
          <text x="172" y="28" text-anchor="middle" font-size="16" font-weight="800" fill="#475569">${tr.hint}</text>
        </g>
      `;
    }).join('')}
  `;
}

// Station 4: Tone Hat & ü Sunglasses Magic
function renderRuleStation(st) {
  const item = RULE_ITEMS[st.itemIndex];
  if (item.kind === 'hat') {
    const hatAt = st.trainAnim.startsWith('hat-') ? Number(st.trainAnim.slice(4)) : -1;
    const toneMark = TONE_META[item.tone - 1].mark;
    return `
      <rect width="760" height="236" rx="18" fill="#FFF7ED"/>
      <g transform="translate(380, 38)">
        <rect x="-270" y="-22" width="540" height="44" rx="22" fill="#FFFFFF" stroke="#FB923C" stroke-width="2.6"/>
        <text y="7" text-anchor="middle" font-size="18" font-weight="900" fill="#9A3412">
          🎩 标调歌：把「${TONE_META[item.tone - 1].name}」戴到谁头上？（${item.icon} ${item.word}）
        </text>
      </g>
      <!-- Three big letter carriages -->
      ${item.letters.map((ch, idx) => {
        const cx = 210 + idx * 170;
        const isVowel = item.vowelIndices.includes(idx);
        const hasHat = hatAt === idx;
        const isRight = st.itemSolved && idx === item.answerIndex;
        return `
          <g transform="translate(${cx}, 152)">
            ${hasHat ? `
              <g transform="translate(0, -64)">
                <g class="anim-bob">
                  <rect x="-36" y="-18" width="72" height="34" rx="12" fill="${isRight ? '#22C55E' : '#EF4444'}"/>
                  <text y="16" text-anchor="middle" font-size="30" font-weight="900" fill="#FFFFFF">${toneMark}</text>
                </g>
              </g>
            ` : ''}
            <rect x="-54" y="-42" width="108" height="92" rx="20"
              fill="${isRight ? '#DCFCE7' : isVowel ? '#FEF3C7' : '#F1F5F9'}"
              stroke="${isRight ? '#22C55E' : isVowel ? '#F59E0B' : '#CBD5E1'}"
              stroke-width="3.5"/>
            <text y="20" text-anchor="middle" font-size="52" font-weight="900" fill="#1E293B">
              ${isRight ? applyTone(ch, item.tone) : ch}
            </text>
          </g>
        `;
      }).join('')}
    `;
  }

  // Little fish ü meets j/q/x or n/l!
  const dropped = st.trainAnim === 'dots-drop';
  const kept = st.trainAnim === 'dots-keep';
  const showDots = !dropped;
  return `
    <rect width="760" height="236" rx="18" fill="#ECFEFF"/>
    <g transform="translate(380, 38)">
      <rect x="-240" y="-22" width="480" height="44" rx="22" fill="#FFFFFF" stroke="#06B6D4" stroke-width="2.6"/>
      <text y="7" text-anchor="middle" font-size="19" font-weight="900" fill="#155E75">
        🕶️ 小鱼 ü 遇见声母「${item.initial}」(${item.icon} ${item.word})：两点墨镜摘不摘？
      </text>
    </g>
    <!-- Locomotive initial -->
    <g transform="translate(225, 146)">
      <rect x="-64" y="-48" width="128" height="96" rx="22" fill="#3B82F6" stroke="#1E3A8A" stroke-width="3.5"/>
      <text y="22" text-anchor="middle" font-size="58" font-weight="900" fill="#FFFFFF">${item.initial}</text>
    </g>
    <text x="342" y="160" text-anchor="middle" font-size="40" font-weight="900" fill="#0E7490">+</text>
    <!-- Cute fish ü with optional sunglasses -->
    <g transform="translate(465, 146)">
      <rect x="-68" y="-48" width="136" height="96" rx="22"
        fill="${st.itemSolved ? '#DCFCE7' : '#FEF3C7'}"
        stroke="${st.itemSolved ? '#22C55E' : '#F59E0B'}" stroke-width="3.5"/>
      <text y="22" text-anchor="middle" font-size="58" font-weight="900" fill="#1E293B">u</text>
      ${showDots ? `
        <!-- Two cute round sunglasses dots above u -->
        <circle cx="-18" cy="-26" r="10" fill="#1E293B" stroke="#F59E0B" stroke-width="2.5"/>
        <circle cx="18" cy="-26" r="10" fill="#1E293B" stroke="#F59E0B" stroke-width="2.5"/>
        <line x1="-8" y1="-26" x2="8" y2="-26" stroke="#F59E0B" stroke-width="3"/>
      ` : `
        <text y="-22" text-anchor="middle" font-size="16" font-weight="900" fill="#16A34A">✨ 墨镜摘掉啦!</text>
      `}
    </g>
    ${(dropped || kept) ? `
      <g transform="translate(645, 146)">
        <rect x="-64" y="-36" width="128" height="72" rx="18" fill="${st.itemSolved ? '#DCFCE7' : '#FEF2F2'}" stroke="${st.itemSolved ? '#22C55E' : '#EF4444'}" stroke-width="3"/>
        <text y="12" text-anchor="middle" font-size="38" font-weight="900" fill="${st.itemSolved ? '#166534' : '#B91C1C'}">
          ${st.itemSolved ? item.result : item.wrongResult}
        </text>
      </g>
    ` : ''}
  `;
}

export function renderPinyinSvg(st) {
  let body = '';
  if (st.stationIndex === 0) body = renderToneCoaster(st);
  else if (st.stationIndex === 1) body = renderBlendStation(st);
  else if (st.stationIndex === 2) body = renderSwitchyard(st);
  else body = renderRuleStation(st);

  return `<svg viewBox="0 0 760 236" class="stage-svg" role="img" aria-label="拼音小火车互动舞台">${body}</svg>`;
}
