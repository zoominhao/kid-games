// Five animated Chinese ink-and-wash storybook SVG scenes (all transforms cleanly isolated!)
// Rule: Outer <g transform="translate(x,y)"> ONLY positions; inner <g class="anim-*"> ONLY animates.
import { POEMS } from './poems.js';

function sealStamp(x, y, text) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="-15" y="-15" width="30" height="30" rx="5" fill="#C84B31" opacity="0.92"/>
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
        <stop offset="0%" stop-color="${n >= 3 ? '#6BC5A2' : '#CFE6DC'}"/>
        <stop offset="100%" stop-color="${n >= 3 ? '#3A9679' : '#A5CEBE'}"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#pondSky)"/>
    <!-- Misty ink hills -->
    <path d="M0 144 Q130 78 270 130 Q425 64 590 124 Q685 96 760 132 L760 156 L0 156 Z" fill="#B8D4C8" opacity="0.65"/>
    <!-- Willow branches on top-left -->
    <g transform="translate(36, 0)">
      <g class="anim-sway">
        <path d="M0 0 Q18 54 6 116 M34 0 Q52 46 42 102 M66 0 Q80 38 74 86" fill="none" stroke="#588B76" stroke-width="3" stroke-linecap="round"/>
      </g>
    </g>
    <!-- Jade pond -->
    <rect x="0" y="148" width="760" height="102" fill="url(#jadeWater)"/>
    <!-- Lotus leaves & pink lotus bud -->
    <ellipse cx="145" cy="204" rx="46" ry="12" fill="#438969" opacity="0.78"/>
    <ellipse cx="622" cy="198" rx="50" ry="13" fill="#438969" opacity="0.78"/>
    <g transform="translate(612, 186)">
      <ellipse cx="0" cy="0" rx="8" ry="12" fill="#F48FB1"/>
      <ellipse cx="-8" cy="3" rx="6" ry="9" transform="rotate(-24 -8 3)" fill="#F8BBD0"/>
      <ellipse cx="8" cy="3" rx="6" ry="9" transform="rotate(24 8 3)" fill="#F8BBD0"/>
    </g>
    ${n >= 4 ? `
      <!-- Clear ripples from red webbed feet -->
      <g transform="translate(380, 202)">
        <ellipse cx="0" cy="0" rx="92" ry="15" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.88"/>
        <ellipse cx="0" cy="2" rx="138" ry="22" fill="none" stroke="#E6FFF7" stroke-width="2.2" opacity="0.62"/>
      </g>
    ` : ''}
    ${n >= 1 ? `
      <!-- White goose positioned cleanly on outer <g>, gently bobbing on inner <g> -->
      <g transform="translate(380, 152)">
        <g class="anim-bob">
          ${n >= 4 ? `
            <!-- Red webbed feet paddling underwater -->
            <path d="M-24 34 L-36 52 L-22 48 L-12 54 Z" fill="#E63946" stroke="#8A1C24" stroke-width="1.6"/>
            <path d="M16 34 L6 54 L18 48 L30 52 Z" fill="#E63946" stroke="#8A1C24" stroke-width="1.6"/>
          ` : ''}
          <!-- Plump white body -->
          <ellipse cx="0" cy="18" rx="62" ry="27" fill="#FFFFFF" stroke="#475569" stroke-width="2.5"/>
          ${n >= 3 ? `<path d="M-38 14 Q-6 2 34 14 M-28 25 Q4 15 40 25" fill="none" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"/>` : ''}
          <!-- Graceful curved neck (curved even higher when singing at n>=2) -->
          <path d="M-40 10 C-74 -8 -60 -52 -32 -52 C-18 -52 -16 -38 -25 -30" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round"/>
          <path d="M-40 10 C-74 -8 -60 -52 -32 -52 C-18 -52 -16 -38 -25 -30" fill="none" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="-30" cy="-50" r="13" fill="#FFFFFF" stroke="#475569" stroke-width="2.4"/>
          <circle cx="-32" cy="-63" r="5" fill="#E63946"/>
          <polygon points="-20,-54 -2,-61 -18,-45" fill="#F77F00" stroke="#9A4200" stroke-width="1.5"/>
          <circle cx="-28" cy="-52" r="2.2" fill="#1E293B"/>
        </g>
      </g>
    ` : `<text x="380" y="130" text-anchor="middle" font-size="18" font-weight="800" fill="#476E62">🎨 选下方画面卡片，把《咏鹅》画活吧！</text>`}
    ${n >= 2 ? `
      <!-- Floating musical notes near goose's beak -->
      <g transform="translate(415, 78)">
        <g class="anim-float">
          <text x="0" y="0" font-size="25" fill="#C84B31">♪</text>
          <text x="34" y="-18" font-size="21" fill="#D9A441">♫</text>
          <text x="64" y="-2" font-size="18" font-weight="900" fill="#2E7D6B">鹅~</text>
        </g>
      </g>
    ` : ''}
    ${sealStamp(716, 36, '鹅')}
  `;
}

function renderJingYeSi(n) {
  return `
    <defs>
      <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1A2847"/>
        <stop offset="100%" stop-color="#314975"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#nightSky)"/>
    <!-- Subtle stars -->
    <circle cx="310" cy="40" r="2" fill="#FEF08A" opacity="0.7"/>
    <circle cx="360" cy="64" r="1.6" fill="#FFFFFF" opacity="0.6"/>
    <circle cx="420" cy="34" r="2" fill="#FEF08A" opacity="0.65"/>
    <!-- Wooden lattice window -->
    <rect x="40" y="22" width="220" height="136" rx="10" fill="#111C33" stroke="#8C5A2B" stroke-width="6"/>
    <line x1="150" y1="22" x2="150" y2="158" stroke="#8C5A2B" stroke-width="3"/>
    <line x1="40" y1="90" x2="260" y2="90" stroke="#8C5A2B" stroke-width="3"/>
    <!-- Room floor & wooden bed -->
    <rect x="0" y="176" width="760" height="74" fill="#3D322B"/>
    <rect x="44" y="150" width="166" height="46" rx="8" fill="#8C5A2B" stroke="#5C3A1B" stroke-width="2.5"/>
    <rect x="54" y="142" width="146" height="18" rx="6" fill="#ECE2CC"/>
    ${n >= 1 ? `
      <!-- Full moon inside window + silver moonlight beam -->
      <g transform="translate(104, 60)">
        <g class="anim-pulse">
          <circle cx="0" cy="0" r="25" fill="#FFF3B0"/>
        </g>
      </g>
      <polygon points="104,86 248,176 465,250 185,250" fill="#FFF9D6" opacity="0.2"/>
    ` : `<text x="485" y="122" text-anchor="middle" font-size="18" font-weight="800" fill="#E2E8F0">🌕 选下方画面卡片，点亮《静夜思》！</text>`}
    ${n >= 2 ? `
      <!-- Shimmering frost on floor -->
      <ellipse cx="328" cy="218" rx="128" ry="20" fill="#E0F2FE" opacity="0.62"/>
      <text x="260" y="223" font-size="17" fill="#FFFFFF" class="anim-twinkle">✦</text>
      <text x="326" y="213" font-size="15" fill="#FFFFFF" class="anim-twinkle">✧</text>
      <text x="392" y="224" font-size="17" fill="#FFFFFF" class="anim-twinkle">✦</text>
    ` : ''}
    ${n >= 3 ? `
      <!-- Tang poet standing beside moonlight -->
      <g transform="translate(476, 152)">
        <path d="M-20 48 L-14 0 L14 0 L22 48 Z" fill="#64748B" stroke="#E2E8F0" stroke-width="2"/>
        <circle cx="0" cy="${n >= 4 ? -11 : -18}" r="15" fill="#FFE0C2" stroke="#334155" stroke-width="2"/>
        <path d="M-11 ${n >= 4 ? -23 : -30} L11 ${n >= 4 ? -23 : -30} L7 ${n >= 4 ? -32 : -39} L-7 ${n >= 4 ? -32 : -39} Z" fill="#1E293B"/>
        <circle cx="-5.5" cy="${n >= 4 ? -9 : -20}" r="2" fill="#1E293B"/>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <!-- Hometown memory cloud positioned cleanly on outer <g> -->
      <g transform="translate(610, 92)">
        <g class="anim-float">
          <ellipse cx="0" cy="0" rx="72" ry="40" fill="#FFF8E7" stroke="#F59E0B" stroke-width="2.5"/>
          <polygon points="-26,8 0,-16 26,8" fill="#C84B31"/>
          <rect x="-18" y="8" width="36" height="20" rx="3" fill="#FDE68A" stroke="#92400E" stroke-width="1.6"/>
          <text y="-20" text-anchor="middle" font-size="13" font-weight="900" fill="#B45309">思故乡</text>
        </g>
      </g>
    ` : ''}
    ${sealStamp(716, 36, '月')}
  `;
}

function renderChunXiao(n) {
  return `
    <defs>
      <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${n >= 1 ? '#FFD8BE' : '#E2E8F0'}"/>
        <stop offset="100%" stop-color="#FFF9EC"/>
      </linearGradient>
    </defs>
    <rect width="760" height="250" rx="18" fill="url(#dawnSky)"/>
    ${n >= 1 ? `
      <g transform="translate(132, 74)">
        <g class="anim-pulse">
          <circle cx="0" cy="0" r="32" fill="#FF9F68"/>
        </g>
      </g>
    ` : `<text x="380" y="132" text-anchor="middle" font-size="18" font-weight="800" fill="#64748B">🌅 选下方画面卡片，唤醒《春晓》！</text>`}
    <path d="M0 184 Q240 156 480 182 Q630 166 760 184 L760 250 L0 250 Z" fill="#A8D8A0"/>
    <!-- Blossoming peach branch -->
    <path d="M760 66 Q585 84 440 118 Q365 136 298 126" fill="none" stroke="#6D4C3D" stroke-width="8" stroke-linecap="round"/>
    <circle cx="530" cy="92" r="10" fill="#FF9EB5"/>
    <circle cx="430" cy="118" r="9" fill="#FFB3C6"/>
    <circle cx="622" cy="78" r="10" fill="#FF8FA3"/>
    ${n >= 2 ? `
      <!-- Two chirping spring birds positioned cleanly on outer <g> -->
      <g transform="translate(476, 84)">
        <g class="anim-bob">
          <ellipse cx="0" cy="0" rx="16" ry="11" fill="#F4A261" stroke="#6D3B12" stroke-width="2"/>
          <circle cx="-11" cy="-6" r="8" fill="#F4A261" stroke="#6D3B12" stroke-width="2"/>
          <polygon points="-19,-6 -26,-3 -19,-1" fill="#E76F51"/>
          <circle cx="-13" cy="-7" r="1.6" fill="#1E293B"/>
          <text x="16" y="-12" font-size="18" fill="#C84B31">♪</text>
        </g>
      </g>
      <g transform="translate(362, 110)">
        <g class="anim-bob">
          <ellipse cx="0" cy="0" rx="14" ry="10" fill="#52B788" stroke="#1B4332" stroke-width="2"/>
          <circle cx="10" cy="-6" r="7.5" fill="#52B788" stroke="#1B4332" stroke-width="2"/>
          <polygon points="17,-6 24,-3 17,-1" fill="#F4A261"/>
          <circle cx="12" cy="-7" r="1.5" fill="#1E293B"/>
          <text x="-20" y="-14" font-size="16" fill="#2D6A4F">♫</text>
        </g>
      </g>
    ` : ''}
    ${n >= 3 ? `
      <!-- Gentle spring rain streaks -->
      <g stroke="#60A5FA" stroke-width="2.4" stroke-linecap="round" opacity="0.65">
        <line x1="220" y1="26" x2="202" y2="66"/><line x1="292" y1="34" x2="274" y2="74"/>
        <line x1="392" y1="22" x2="374" y2="62"/><line x1="560" y1="26" x2="542" y2="66"/>
        <line x1="650" y1="42" x2="632" y2="82"/>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <!-- Falling pink petals -->
      <g transform="translate(0, 0)">
        <g class="anim-float" fill="#FF8FA3">
          <ellipse cx="326" cy="196" rx="8" ry="4" transform="rotate(20 326 196)"/>
          <ellipse cx="412" cy="216" rx="8" ry="4" transform="rotate(-15 412 216)"/>
          <ellipse cx="496" cy="202" rx="9" ry="4.5" transform="rotate(28 496 202)"/>
          <ellipse cx="585" cy="222" rx="8" ry="4" transform="rotate(-22 585 222)"/>
          <ellipse cx="260" cy="224" rx="8" ry="4" transform="rotate(12 260 224)"/>
        </g>
      </g>
    ` : ''}
    ${sealStamp(716, 36, '春')}
  `;
}

function renderHua(n) {
  return `
    <rect width="760" height="250" rx="18" fill="#F4EFE6"/>
    <!-- Hanging Chinese scroll -->
    <rect x="148" y="10" width="464" height="12" rx="6" fill="#8C5A2B"/>
    <rect x="168" y="22" width="424" height="206" fill="#FAF6EC" stroke="#C4A47C" stroke-width="4"/>
    <rect x="148" y="228" width="464" height="12" rx="6" fill="#8C5A2B"/>
    ${n === 0 ? `<text x="380" y="132" text-anchor="middle" font-size="18" font-weight="800" fill="#64748B">🖼️ 选下方画面卡片，画出这首谜语诗！</text>` : ''}
    ${n >= 1 ? `
      <path d="M174 206 L265 82 L352 178 L440 94 L535 192 L586 206 Z" fill="#4E8B74" opacity="0.88"/>
      <path d="M210 206 L305 112 L410 206 Z" fill="#2D6A4F" opacity="0.82"/>
    ` : ''}
    ${n >= 2 ? `
      <path d="M352 122 C368 148 346 178 362 206 L388 206 C374 176 394 148 378 122 Z" fill="#93C5FD" opacity="0.92"/>
      <rect x="330" y="168" width="72" height="24" rx="12" fill="#FFFFFF" stroke="#3B82F6" stroke-width="1.8"/>
      <text x="366" y="185" text-anchor="middle" font-size="12" font-weight="900" fill="#1D4ED8">🔇 水无声</text>
    ` : ''}
    ${n >= 3 ? `
      <path d="M586 112 Q520 118 475 134" fill="none" stroke="#5D4037" stroke-width="5" stroke-linecap="round"/>
      <circle cx="515" cy="118" r="10" fill="#E63946"/>
      <circle cx="485" cy="132" r="9" fill="#FF6B6B"/>
      <circle cx="545" cy="112" r="8" fill="#E63946"/>
    ` : ''}
    ${n >= 4 ? `
      <g transform="translate(505, 100)">
        <ellipse cx="0" cy="0" rx="12" ry="8" fill="#264653"/>
        <circle cx="-9" cy="-5" r="6" fill="#264653"/>
        <text x="16" y="-5" font-size="13" font-weight="900" fill="#1E293B">不惊!</text>
      </g>
      <g transform="translate(662, 168)">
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
    <rect x="0" y="156" width="760" height="94" fill="#9C6B3B"/>
    <path d="M0 156 Q380 142 760 156 L760 180 L0 180 Z" fill="#65A30D"/>
    ${n === 0 ? `<text x="380" y="116" text-anchor="middle" font-size="18" font-weight="800" fill="#78350F">🌾 选下方画面卡片，画出《悯农》！</text>` : ''}
    ${n >= 1 ? `
      <g transform="translate(380, 46)">
        <g class="anim-pulse">
          <circle cx="0" cy="0" r="26" fill="#F97316"/>
        </g>
      </g>
      <g transform="translate(260, 140)">
        <polygon points="-32,-24 32,-24 0,-46" fill="#E9C46A" stroke="#8C5A1C" stroke-width="2.2"/>
        <circle cx="0" cy="-14" r="11" fill="#F4C089" stroke="#5D4037" stroke-width="2"/>
        <rect x="-12" y="-2" width="24" height="32" rx="7" fill="#577590" stroke="#2B3A4A" stroke-width="2"/>
        <line x1="12" y1="8" x2="52" y2="44" stroke="#6D4C3D" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="44" y="40" width="18" height="8" rx="2" fill="#475569"/>
      </g>
      <g stroke="#2D6A4F" stroke-width="3" stroke-linecap="round">
        <path d="M120 198 Q114 176 105 166 M120 198 Q126 174 134 166"/>
        <path d="M185 205 Q179 183 170 173 M185 205 Q191 181 199 173"/>
        <path d="M360 202 Q354 180 345 170 M360 202 Q366 178 374 170"/>
      </g>
    ` : ''}
    ${n >= 2 ? `
      <g transform="translate(296, 156)">
        <g class="anim-float" fill="#38BDF8">
          <path d="M0 -8 Q6 4 0 8 Q-6 4 0 -8 Z"/>
          <path d="M20 12 Q26 24 20 28 Q14 24 20 12 Z"/>
        </g>
      </g>
    ` : ''}
    ${n >= 3 ? `
      <g transform="translate(575, 168)">
        <ellipse cx="0" cy="-10" rx="44" ry="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
        <path d="M-48 -10 Q0 44 48 -10 Z" fill="#F8FAFC" stroke="#3B82F6" stroke-width="3"/>
        <g class="anim-float" fill="none" stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round">
          <path d="M-16 -36 Q-20 -48 -14 -58 M0 -40 Q-4 -52 2 -62 M16 -36 Q12 -48 18 -58"/>
        </g>
      </g>
    ` : ''}
    ${n >= 4 ? `
      <text x="575" y="92" text-anchor="middle" font-size="16" font-weight="900" fill="#B45309" class="anim-twinkle">✨ 粒粒皆辛苦 ✨</text>
    ` : ''}
    ${sealStamp(716, 36, '农')}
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
         <rect x="-155" y="-28" width="310" height="56" rx="28" fill="#FEF2F2" stroke="#EF4444" stroke-width="3"/>
         <text y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#B91C1C">😄 串台啦：${state.wrongPropFlash.icon} ${state.wrongPropFlash.label}</text>
       </g>`
    : '';

  return `<svg viewBox="0 0 760 250" class="stage-svg" role="img" aria-label="${poem.title}水墨绘本舞台">${body}${flash}</svg>`;
}
