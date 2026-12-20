// Five animated Chinese ink-and-wash storybook SVG scenes (one per classic 1st-grade poem)
import { POEMS } from './poems.js';

function sealStamp(x, y, text) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="-15" y="-15" width="30" height="30" rx="5" fill="#C84B31" opacity="0.9"/>
      <rect x="-12" y="-12" width="24" height="24" rx="3" fill="none" stroke="#FAF6EC" stroke-width="1.4"/>
      <text y="5" text-anchor="middle" fill="#FAF6EC" font-size="14" font-weight="900">${text}</text>
    </g>
  `;
}

function renderYongE(n) {
  return `
    <defs>
      <linearGradient id="pondSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E7F3EE"/>
        <stop offset="100%" stop-color="#FAF6EC"/>
      </linearGradient>
      <linearGradient id="jadeWater" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${n >= 3 ? '#6CC4A1' : '#CBE5DA'}"/>
        <stop offset="100%" stop-color="${n >= 3 ? '#3A9679' : '#9CC7B7'}"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#pondSky)"/>
    <!-- Misty ink hills -->
    <path d="M0 142 Q120 74 260 128 Q420 62 590 122 Q680 94 760 132 L760 160 L0 160 Z" fill="#B8D4C8" opacity="0.65"/>
    <!-- Willow branches -->
    <path d="M35 0 Q60 60 45 125 M75 0 Q96 50 86 110 M110 0 Q126 42 120 92" fill="none" stroke="#588B76" stroke-width="3" stroke-linecap="round" class="sway"/>
    <!-- Pond -->
    <rect x="0" y="148" width="760" height="102" fill="url(#jadeWater)"/>
    <!-- Lotus leaves -->
    <ellipse cx="135" cy="204" rx="44" ry="12" fill="#4A8B6B" opacity="0.7"/>
    <ellipse cx="630" cy="194" rx="48" ry="13" fill="#4A8B6B" opacity="0.7"/>
    ${n >= 4 ? `
      <!-- Clear ripples from red webbed feet -->
      <ellipse cx="385" cy="204" rx="95" ry="16" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.85" class="ripple"/>
      <ellipse cx="385" cy="204" rx="135" ry="22" fill="none" stroke="#E0FFF4" stroke-width="2" opacity="0.6" class="ripple"/>
      <!-- Red webbed feet paddling -->
      <path d="M358 192 L346 210 L358 206 L368 212 Z" fill="#E63946" stroke="#8A1C24" stroke-width="1.6" class="paddle"/>
      <path d="M398 192 L388 212 L400 206 L412 210 Z" fill="#E63946" stroke="#8A1C24" stroke-width="1.6" class="paddle"/>
    ` : ''}
    ${n >= 1 ? `
      <!-- White goose -->
      <g class="goose-float" transform="translate(380, 152)">
        <ellipse cx="0" cy="22" rx="64" ry="28" fill="#FFFFFF" stroke="#4A5568" stroke-width="2.6"/>
        ${n >= 3 ? `<path d="M-40 16 Q-8 4 36 16 M-30 28 Q2 18 42 28" fill="none" stroke="#E2E8F0" stroke-width="3" stroke-linecap="round"/>` : ''}
        <!-- Curved neck -->
        <path d="M-42 12 C-74 -6 -62 -52 -32 -52 C-18 -52 -16 -38 -26 -30" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round"/>
        <path d="M-42 12 C-74 -6 -62 -52 -32 -52 C-18 -52 -16 -38 -26 -30" fill="none" stroke="#4A5568" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="-30" cy="-50" r="13" fill="#FFFFFF" stroke="#4A5568" stroke-width="2.4"/>
        <!-- Red crown & orange beak pointing skyward when singing -->
        <circle cx="-32" cy="-63" r="5" fill="#E63946"/>
        <polygon points="-20,-54 -2,-60 -18,-45" fill="#F77F00" stroke="#9A4200" stroke-width="1.5"/>
        <circle cx="-29" cy="-52" r="2.2" fill="#1E293B"/>
      </g>
    ` : `<text x="380" y="135" text-anchor="middle" font-size="18" font-weight="800" fill="#52796F">🎨 选下方画面积木，把《咏鹅》画活吧！</text>`}
    ${n >= 2 ? `
      <text x="415" y="76" font-size="26" fill="#C84B31" class="float-note">♪</text>
      <text x="452" y="54" font-size="22" fill="#D9A441" class="float-note">♫</text>
      <text x="488" y="74" font-size="20" fill="#2E7D6B" class="float-note">鹅~</text>
    ` : ''}
    ${sealStamp(716, 38, '鹅')}
  `;
}

function renderJingYeSi(n) {
  return `
    <defs>
      <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E2D4D"/>
        <stop offset="100%" stop-color="#354F7D"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#nightSky)"/>
    <!-- Window frame -->
    <rect x="40" y="24" width="230" height="145" rx="12" fill="#152238" stroke="#8C5A2B" stroke-width="6"/>
    <line x1="155" y1="24" x2="155" y2="169" stroke="#8C5A2B" stroke-width="3"/>
    <line x1="40" y1="96" x2="270" y2="96" stroke="#8C5A2B" stroke-width="3"/>
    <!-- Room floor & bed -->
    <rect x="0" y="176" width="760" height="74" fill="#3B322C"/>
    <rect x="46" y="152" width="165" height="46" rx="8" fill="#8C5A2B" stroke="#5C3A1B" stroke-width="2.5"/>
    <rect x="56" y="144" width="145" height="18" rx="6" fill="#E8DCC4"/>
    ${n >= 1 ? `
      <!-- Bright full moon & beam -->
      <circle cx="110" cy="64" r="28" fill="#FFF3B0" class="sun-pulse"/>
      <polygon points="110,92 250,176 470,250 180,250" fill="#FFF9D6" opacity="0.22"/>
    ` : `<text x="480" y="120" text-anchor="middle" font-size="18" font-weight="800" fill="#CBD5E1">🌕 选下方画面积木，点亮静夜思！</text>`}
    ${n >= 2 ? `
      <!-- Frosty moonlight shimmer on ground -->
      <ellipse cx="325" cy="218" rx="135" ry="22" fill="#E0F2FE" opacity="0.58"/>
      <text x="255" y="222" font-size="18" fill="#FFFFFF" class="twinkle">✦</text>
      <text x="320" y="212" font-size="16" fill="#FFFFFF" class="twinkle">✧</text>
      <text x="390" y="224" font-size="18" fill="#FFFFFF" class="twinkle">✦</text>
    ` : ''}
    ${n >= 3 ? `
      <!-- Little Tang poet standing -->
      <g transform="translate(465, 152)">
        <path d="M-20 48 L-14 0 L14 0 L22 48 Z" fill="#64748B" stroke="#E2E8F0" stroke-width="2"/>
        <circle cx="0" cy="${n >= 4 ? -10 : -18}" r="16" fill="#FFE0C2" stroke="#334155" stroke-width="2"/>
        <path d="M-12 ${n >= 4 ? -22 : -30} L12 ${n >= 4 ? -22 : -30} L8 ${n >= 4 ? -32 : -40} L-8 ${n >= 4 ? -32 : -40} Z" fill="#1E293B"/>
        <circle cx="-6" cy="${n >= 4 ? -8 : -20}" r="2" fill="#1E293B"/>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <!-- Warm hometown dream cloud -->
      <g transform="translate(610, 88)" class="float-note">
        <ellipse cx="0" cy="0" rx="74" ry="42" fill="#FFF8E7" stroke="#F59E0B" stroke-width="2.5" opacity="0.95"/>
        <polygon points="-28,6 0,-18 28,6" fill="#C84B31"/>
        <rect x="-20" y="6" width="40" height="22" rx="3" fill="#FDE68A" stroke="#92400E" stroke-width="1.6"/>
        <text y="-22" text-anchor="middle" font-size="13" font-weight="900" fill="#B45309">思故乡</text>
      </g>
    ` : ''}
    ${sealStamp(716, 38, '月')}
  `;
}

function renderChunXiao(n) {
  return `
    <defs>
      <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${n >= 1 ? '#FFD6BA' : '#E2E8F0'}"/>
        <stop offset="100%" stop-color="#FFF9EC"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#dawnSky)"/>
    ${n >= 1 ? `<circle cx="145" cy="78" r="34" fill="#FF9F68" class="sun-pulse"/>` : `<text x="380" y="130" text-anchor="middle" font-size="18" font-weight="800" fill="#64748B">🌅 选下方画面积木，唤醒春晓！</text>`}
    <path d="M0 185 Q240 155 480 182 Q630 164 760 184 L760 250 L0 250 Z" fill="#A8D8A0"/>
    <!-- Peach branch -->
    <path d="M760 72 Q580 86 440 122 Q370 140 305 130" fill="none" stroke="#6D4C3D" stroke-width="8" stroke-linecap="round"/>
    <circle cx="520" cy="96" r="10" fill="#FF9EB5"/>
    <circle cx="430" cy="120" r="9" fill="#FFB3C6"/>
    <circle cx="615" cy="82" r="10" fill="#FF8FA3"/>
    ${n >= 2 ? `
      <!-- Singing birds -->
      <g transform="translate(475, 86)" class="goose-float">
        <ellipse cx="0" cy="0" rx="16" ry="11" fill="#F4A261" stroke="#6D3B12" stroke-width="2"/>
        <circle cx="-11" cy="-6" r="8" fill="#F4A261" stroke="#6D3B12" stroke-width="2"/>
        <polygon points="-19,-6 -26,-3 -19,-1" fill="#E76F51"/>
        <text x="16" y="-12" font-size="18" fill="#C84B31" class="float-note">♪</text>
      </g>
      <g transform="translate(360, 114)" class="goose-float">
        <ellipse cx="0" cy="0" rx="14" ry="10" fill="#52B788" stroke="#1B4332" stroke-width="2"/>
        <circle cx="10" cy="-6" r="7.5" fill="#52B788" stroke="#1B4332" stroke-width="2"/>
        <text x="-20" y="-14" font-size="16" fill="#2D6A4F" class="float-note">♫</text>
      </g>
    ` : ''}
    ${n >= 3 ? `
      <!-- Spring rain streaks -->
      <g stroke="#60A5FA" stroke-width="2.4" stroke-linecap="round" opacity="0.65">
        <line x1="220" y1="28" x2="202" y2="68"/><line x1="290" y1="36" x2="272" y2="76"/>
        <line x1="390" y1="22" x2="372" y2="62"/><line x1="560" y1="26" x2="542" y2="66"/>
        <line x1="650" y1="44" x2="632" y2="84"/>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <!-- Falling pink petals -->
      <g fill="#FF8FA3" class="float-note">
        <ellipse cx="330" cy="186" rx="8" ry="4" transform="rotate(20 330 186)"/>
        <ellipse cx="410" cy="210" rx="8" ry="4" transform="rotate(-15 410 210)"/>
        <ellipse cx="495" cy="196" rx="9" ry="4.5" transform="rotate(30 495 196)"/>
        <ellipse cx="585" cy="218" rx="8" ry="4" transform="rotate(-25 585 218)"/>
        <ellipse cx="265" cy="222" rx="8" ry="4" transform="rotate(10 265 222)"/>
      </g>
    ` : ''}
    ${sealStamp(716, 38, '春')}
  `;
}

function renderHua(n) {
  return `
    <rect width="760" height="250" rx="18" fill="#F4EFE6"/>
    <!-- Hanging scroll wooden rods -->
    <rect x="148" y="10" width="464" height="12" rx="6" fill="#8C5A2B"/>
    <rect x="168" y="22" width="424" height="206" fill="#FAF6EC" stroke="#C4A47C" stroke-width="4"/>
    <rect x="148" y="228" width="464" height="12" rx="6" fill="#8C5A2B"/>
    ${n === 0 ? `<text x="380" y="132" text-anchor="middle" font-size="18" font-weight="800" fill="#64748B">🖼️ 选下方画面积木，画出这首神奇的谜语诗！</text>` : ''}
    ${n >= 1 ? `
      <!-- Layered emerald ink mountains -->
      <path d="M174 202 L265 82 L352 178 L440 94 L535 192 L586 202 Z" fill="#4E8B74" opacity="0.88"/>
      <path d="M210 202 L305 112 L410 202 Z" fill="#2D6A4F" opacity="0.8"/>
    ` : ''}
    ${n >= 2 ? `
      <!-- Silent waterfall -->
      <path d="M352 122 C368 148 346 178 362 204 L388 204 C374 176 394 148 378 122 Z" fill="#93C5FD" opacity="0.9"/>
      <rect x="330" y="168" width="68" height="24" rx="12" fill="#FFFFFF" stroke="#3B82F6" stroke-width="1.8"/>
      <text x="364" y="185" text-anchor="middle" font-size="12" font-weight="900" fill="#1D4ED8">🔇 水无声</text>
    ` : ''}
    ${n >= 3 ? `
      <!-- Eternal red blossoms -->
      <path d="M586 112 Q520 118 475 134" fill="none" stroke="#5D4037" stroke-width="5" stroke-linecap="round"/>
      <circle cx="515" cy="118" r="10" fill="#E63946"/>
      <circle cx="485" cy="132" r="9" fill="#FF6B6B"/>
      <circle cx="545" cy="112" r="8" fill="#E63946"/>
    ` : ''}
    ${n >= 4 ? `
      <!-- Calm bird + kid approaching scroll -->
      <g transform="translate(505, 102)">
        <ellipse cx="0" cy="0" rx="12" ry="8" fill="#264653"/>
        <circle cx="-9" cy="-5" r="6" fill="#264653"/>
        <text x="16" y="-6" font-size="13" font-weight="900" fill="#1E293B">不惊!</text>
      </g>
      <g transform="translate(658, 168)">
        <circle cx="0" cy="-16" r="14" fill="#FFE0C2" stroke="#334155" stroke-width="2"/>
        <rect x="-12" y="-2" width="24" height="32" rx="8" fill="#3B82F6" stroke="#1E3A8A" stroke-width="2"/>
        <text y="48" text-anchor="middle" font-size="13" font-weight="900" fill="#92400E">原来是画!</text>
      </g>
    ` : ''}
    ${sealStamp(204, 52, '画')}
  `;
}

function renderMinNong(n) {
  return `
    <defs>
      <linearGradient id="noonSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${n >= 1 ? '#FFE4A3' : '#F1F5F9'}"/>
        <stop offset="100%" stop-color="#FFFDF4"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#noonSky)"/>
    <!-- Paddy field -->
    <rect x="0" y="156" width="760" height="94" fill="#9C6B3B"/>
    <path d="M0 156 Q380 142 760 156 L760 180 L0 180 Z" fill="#65A30D"/>
    ${n === 0 ? `<text x="380" y="116" text-anchor="middle" font-size="18" font-weight="800" fill="#78350F">🌾 选下方画面积木，画出《悯农》！</text>` : ''}
    ${n >= 1 ? `
      <!-- Blazing midday sun -->
      <circle cx="380" cy="48" r="28" fill="#F97316" class="sun-pulse"/>
      <!-- Farmer with straw hat & hoe -->
      <g transform="translate(260, 140)">
        <polygon points="-32,-24 32,-24 0,-46" fill="#E9C46A" stroke="#8C5A1C" stroke-width="2.2"/>
        <circle cx="0" cy="-14" r="11" fill="#F4C089" stroke="#5D4037" stroke-width="2"/>
        <rect x="-12" y="-2" width="24" height="32" rx="7" fill="#577590" stroke="#2B3A4A" stroke-width="2"/>
        <line x1="12" y1="8" x2="52" y2="44" stroke="#6D4C3D" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="44" y="40" width="18" height="8" rx="2" fill="#475569"/>
      </g>
      <!-- Green rice shoots -->
      <g stroke="#2D6A4F" stroke-width="3" stroke-linecap="round">
        <path d="M120 198 Q114 176 105 166 M120 198 Q126 174 134 166"/>
        <path d="M185 205 Q179 183 170 173 M185 205 Q191 181 199 173"/>
        <path d="M360 202 Q354 180 345 170 M360 202 Q366 178 374 170"/>
      </g>
    ` : ''}
    ${n >= 2 ? `
      <!-- Sweat drops falling to soil -->
      <g fill="#38BDF8" class="float-note">
        <path d="M292 146 Q298 158 292 162 Q286 158 292 146 Z"/>
        <path d="M312 166 Q318 178 312 182 Q306 178 312 166 Z"/>
      </g>
    ` : ''}
    ${n >= 3 ? `
      <!-- Steaming bowl of rice -->
      <g transform="translate(575, 168)">
        <ellipse cx="0" cy="-10" rx="44" ry="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
        <path d="M-48 -10 Q0 44 48 -10 Z" fill="#F8FAFC" stroke="#3B82F6" stroke-width="3"/>
        <path d="M-16 -36 Q-20 -48 -14 -58 M0 -40 Q-4 -52 2 -62 M16 -36 Q12 -48 18 -58" fill="none" stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round" class="float-note"/>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <text x="575" y="96" text-anchor="middle" font-size="16" font-weight="900" fill="#B45309" class="twinkle">✨ 粒粒皆辛苦 ✨</text>
    ` : ''}
    ${sealStamp(716, 38, '农')}
  `;
}

export function renderPoemSvg(state) {
  const poem = POEMS[state.poemIndex];
  const n = state.paintedCount;
  let body = '';
  if (poem.id === 'yong-e') body = renderYongE(n);
  else if (poem.id === 'jing-ye-si') body = renderJingYeSi(n);
  else if (poem.id === 'chun-xiao') body = renderChunXiao(n);
  else if (poem.id === 'hua') body = renderHua(n);
  else body = renderMinNong(n);

  const flash = state.wrongPropFlash
    ? `<g transform="translate(380, 125)">
         <rect x="-150" y="-28" width="300" height="56" rx="28" fill="#FEF2F2" stroke="#EF4444" stroke-width="3"/>
         <text y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#B91C1C">😄 串台啦：${state.wrongPropFlash.icon} ${state.wrongPropFlash.label}</text>
       </g>`
    : '';

  return `<svg viewBox="0 0 760 250" class="stage-svg" role="img" aria-label="${poem.title}水墨绘本舞台">${body}${flash}</svg>`;
}
