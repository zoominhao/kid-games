// Storybook SVG scene renderer + real animation choreography for all 5 scenes.
// Every character/object is clickable to finger-count (1, 2, 3...) on iPad!

function drawPuppy(x, y, scale = 1, id = '', badgeNum = null, extraClass = '', color = '#F4C089') {
  const ear = color === '#F4C089' ? '#C97B42' : '#8D5B4C';
  return `
    <g class="actor puppy ${extraClass}" data-actor-id="${id}" transform="translate(${x}, ${y}) scale(${scale})">
      <ellipse cx="0" cy="24" rx="20" ry="6" fill="rgba(45,75,45,0.18)"/>
      <path d="M16 4 Q28 -6 25 8" fill="none" stroke="${ear}" stroke-width="5" stroke-linecap="round" class="wag-tail"/>
      <ellipse cx="0" cy="10" rx="18" ry="13" fill="${color}" stroke="#5D4037" stroke-width="2.2"/>
      <rect x="-13" y="16" width="6" height="10" rx="3" fill="${color}" stroke="#5D4037" stroke-width="2"/>
      <rect x="6" y="16" width="6" height="10" rx="3" fill="${color}" stroke="#5D4037" stroke-width="2"/>
      <circle cx="-11" cy="-6" r="14" fill="${color}" stroke="#5D4037" stroke-width="2.2"/>
      <ellipse cx="-22" cy="-5" rx="5.5" ry="9" transform="rotate(14 -22 -5)" fill="${ear}" stroke="#5D4037" stroke-width="2"/>
      <ellipse cx="-1" cy="-5" rx="5.5" ry="9" transform="rotate(-14 -1 -5)" fill="${ear}" stroke="#5D4037" stroke-width="2"/>
      <circle cx="-15" cy="-8" r="2.3" fill="#2E2421"/>
      <circle cx="-7" cy="-8" r="2.3" fill="#2E2421"/>
      <ellipse cx="-11" cy="-3" rx="3" ry="2.2" fill="#2E2421"/>
      <path d="M-14 0 Q-11 3 -8 0" fill="none" stroke="#5D4037" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="-18" cy="-3" r="2.6" fill="#FF9AA2" opacity="0.6"/>
      <circle cx="-4" cy="-3" r="2.6" fill="#FF9AA2" opacity="0.6"/>
      ${badgeNum ? `<g class="count-pill" transform="translate(10,-24)"><circle r="11" fill="#FF6B6B" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

function drawPencil(x, y, angle = 18, id = '', badgeNum = null, extraClass = '', color = '#F4A261') {
  return `
    <g class="actor pencil ${extraClass}" data-actor-id="${id}" transform="translate(${x}, ${y}) rotate(${angle})">
      <rect x="-7" y="-36" width="14" height="58" rx="3" fill="${color}" stroke="#4A3728" stroke-width="2.2"/>
      <rect x="-7" y="-36" width="5" height="58" fill="rgba(255,255,255,0.28)"/>
      <rect x="-7" y="-45" width="14" height="10" rx="3" fill="#FF8FA3" stroke="#4A3728" stroke-width="2.2"/>
      <rect x="-7" y="-37" width="14" height="5" fill="#D9D9D9" stroke="#4A3728" stroke-width="1.5"/>
      <polygon points="-7,22 7,22 0,38" fill="#F6D7B0" stroke="#4A3728" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="-2.6,32 2.6,32 0,38" fill="#2B2D42"/>
      ${badgeNum ? `<g class="count-pill" transform="rotate(${-angle}) translate(0,-56)"><circle r="11" fill="#3D5A80" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

function drawHedgehog(x, y, scale = 1, id = '', badgeNum = null, extraClass = '') {
  return `
    <g class="actor hedgehog ${extraClass}" data-actor-id="${id}" transform="translate(${x}, ${y}) scale(${scale})">
      <ellipse cx="0" cy="18" rx="22" ry="6" fill="rgba(40,60,40,0.18)"/>
      <path d="M-24 10 C-26 -14 10 -22 20 2 L24 12 L-22 14 Z" fill="#8D6E63" stroke="#4E342E" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-20 0 L-25 -7 L-14 -7 L-16 -15 L-5 -12 L-2 -20 L6 -13 L14 -16 L13 -7" fill="none" stroke="#4E342E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 -2 C20 -4 28 4 28 11 C28 15 14 16 6 14 Z" fill="#F3D5B5" stroke="#4E342E" stroke-width="2.2"/>
      <circle cx="17" cy="4" r="2.2" fill="#2B211E"/>
      <circle cx="28" cy="9" r="2.8" fill="#2B211E"/>
      <circle cx="14" cy="9" r="2.5" fill="#FF9AA2" opacity="0.65"/>
      <ellipse cx="-10" cy="15" rx="4" ry="3" fill="#4E342E"/>
      <ellipse cx="6" cy="15" rx="4" ry="3" fill="#4E342E"/>
      ${badgeNum ? `<g class="count-pill" transform="translate(0,-26)"><circle r="11" fill="#E76F51" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

function drawIceCream(x, y, { id = '', crossed = false, eaten = false, badgeNum = null, extraClass = '', scoop = '#FF9EB5' } = {}) {
  return `
    <g class="actor icecream ${extraClass}" data-actor-id="${id}" transform="translate(${x}, ${y})">
      <ellipse cx="0" cy="34" rx="18" ry="5" fill="rgba(70,40,30,0.16)"/>
      ${eaten
        ? `<polygon points="-11,8 11,8 0,34" fill="#E9B872" stroke="#7A4F25" stroke-width="2" opacity="0.45"/>
           <text y="2" text-anchor="middle" font-size="14" fill="#B56576" font-weight="700">空</text>`
        : `<polygon points="-13,6 13,6 0,34" fill="#F4C078" stroke="#7A4F25" stroke-width="2.2" stroke-linejoin="round"/>
           <line x1="-8" y1="14" x2="7" y2="18" stroke="#C88A3B" stroke-width="1.5"/>
           <line x1="-5" y1="22" x2="4" y2="25" stroke="#C88A3B" stroke-width="1.5"/>
           <circle cx="0" cy="-6" r="15" fill="${scoop}" stroke="#6B3A42" stroke-width="2.2"/>
           <circle cx="-8" cy="4" r="7" fill="${scoop}" stroke="#6B3A42" stroke-width="2"/>
           <circle cx="8" cy="4" r="7" fill="${scoop}" stroke="#6B3A42" stroke-width="2"/>
           <circle cx="0" cy="-21" r="4.5" fill="#E63946" stroke="#6B1D24" stroke-width="1.6"/>
           <circle cx="-5" cy="-11" r="3" fill="rgba(255,255,255,0.5)"/>`
      }
      ${crossed && !eaten
        ? `<line x1="-18" y1="-22" x2="18" y2="24" stroke="#E63946" stroke-width="4" stroke-linecap="round" class="slash-mark"/>
           <circle cx="15" cy="-20" r="9" fill="#FFE5E5" stroke="#E63946" stroke-width="1.8"/>
           <text x="15" y="-16" text-anchor="middle" font-size="11" fill="#C1121F" font-weight="800">吃</text>`
        : ''}
      ${badgeNum ? `<g class="count-pill" transform="translate(-14,-28)"><circle r="11" fill="#E76F51" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

function drawChild(x, y, { id = '', shirt = '#4EA8DE', cap = false, singing = false, badgeNum = null, extraClass = '' } = {}) {
  return `
    <g class="actor child ${extraClass}" data-actor-id="${id}" transform="translate(${x}, ${y})">
      <ellipse cx="0" cy="30" rx="14" ry="4.5" fill="rgba(30,45,60,0.18)"/>
      <rect x="-11" y="4" width="22" height="20" rx="7" fill="${shirt}" stroke="#2B3A4A" stroke-width="2.2"/>
      <line x1="-5" y1="24" x2="-5" y2="30" stroke="#2B3A4A" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="5" y1="24" x2="5" y2="30" stroke="#2B3A4A" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="0" cy="-10" r="13" fill="#FFE0C2" stroke="#2B3A4A" stroke-width="2.2"/>
      <path d="M-13 -12 C-12 -24 12 -24 13 -12 C8 -16 -8 -16 -13 -12 Z" fill="#3D2C2E"/>
      ${cap ? `<path d="M-13 -16 C-10 -26 10 -26 13 -16 Z" fill="#F77F00" stroke="#2B3A4A" stroke-width="1.8"/><rect x="-4" y="-17" width="18" height="4" rx="2" fill="#F77F00" stroke="#2B3A4A" stroke-width="1.5"/>` : ''}
      <circle cx="-4.5" cy="-10" r="1.9" fill="#2B3A4A"/>
      <circle cx="4.5" cy="-10" r="1.9" fill="#2B3A4A"/>
      ${singing
        ? `<circle cx="0" cy="-4" r="3" fill="#E63946"/><text x="16" y="-20" font-size="16" class="float-note">♪</text>`
        : `<path d="M-4 -4 Q0 -1 4 -4" fill="none" stroke="#2B3A4A" stroke-width="1.8" stroke-linecap="round"/>`
      }
      <circle cx="-8" cy="-6" r="2.2" fill="#FF9AA2" opacity="0.65"/>
      <circle cx="8" cy="-6" r="2.2" fill="#FF9AA2" opacity="0.65"/>
      ${badgeNum ? `<g class="count-pill" transform="translate(0,-31)"><circle r="11" fill="#2A9D8F" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">${badgeNum}</text></g>` : ''}
    </g>
  `;
}

function backdropSkyAndYard() {
  return `
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#CBEFFF"/>
        <stop offset="100%" stop-color="#FFFDF4"/>
      </linearGradient>
      <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#A8E07E"/>
        <stop offset="100%" stop-color="#7BC45A"/>
      </linearGradient>
      <linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FCE8C5"/>
        <stop offset="100%" stop-color="#E7C28D"/>
      </linearGradient>
    </defs>
    <rect width="760" height="300" rx="22" fill="url(#skyGrad)"/>
    <circle cx="690" cy="48" r="26" fill="#FFD166" class="sun-pulse"/>
    <g class="cloud cloud-1" opacity="0.88">
      <ellipse cx="115" cy="44" rx="30" ry="13" fill="#fff"/>
      <ellipse cx="136" cy="40" rx="22" ry="14" fill="#fff"/>
    </g>
    <g class="cloud cloud-2" opacity="0.82">
      <ellipse cx="475" cy="36" rx="28" ry="11" fill="#fff"/>
      <ellipse cx="496" cy="32" rx="18" ry="12" fill="#fff"/>
    </g>
  `;
}

export function renderSceneSvg(state, animPhase, countMap) {
  const p = state.problem;
  const mode = animPhase?.mode || 'idle';
  const step = animPhase?.step || 0; // 0 = rest, 1 = step1, 2 = step2/done

  // 1. JOIN DOGS
  if (p.sceneId === 'join-dogs') {
    const joined = mode === 'dogs-join' && step >= 1;
    const ranAway = mode === 'dogs-run-away' && step >= 1;
    const dogs = [];
    // Left group
    for (let i = 0; i < p.left; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const restX = 105 + col * 58;
      const restY = 152 + row * 56;
      const joinCol = i % 5;
      const joinRow = Math.floor(i / 5);
      const tx = joined ? 245 + joinCol * 66 : ranAway ? 40 + i * 18 : restX;
      const ty = joined ? 150 + joinRow * 58 : ranAway ? 128 : restY;
      const id = `dog-L-${i}`;
      dogs.push(drawPuppy(tx, ty, 0.96, id, countMap[id], joined ? 'happy-hop' : ranAway ? 'run-away' : '', '#F4C089'));
    }
    // Right group
    for (let i = 0; i < p.right; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const restX = 485 + col * 62;
      const restY = 148 + row * 56;
      const globalIdx = p.left + i;
      const joinCol = globalIdx % 5;
      const joinRow = Math.floor(globalIdx / 5);
      const tx = joined ? 245 + joinCol * 66 : ranAway ? 710 : restX;
      const ty = joined ? 150 + joinRow * 58 : ranAway ? 132 : restY;
      const id = `dog-R-${i}`;
      dogs.push(drawPuppy(tx, ty, 0.96, id, countMap[id], joined ? 'happy-hop' : ranAway ? 'run-away' : '', '#F9D8A7'));
    }
    return `
      <svg viewBox="0 0 760 300" class="stage-svg" role="img" aria-label="草坪小狗集合舞台">
        ${backdropSkyAndYard()}
        <path d="M0 112 Q380 86 760 112 L760 300 L0 300 Z" fill="url(#grassGrad)"/>
        <rect x="196" y="114" width="368" height="148" rx="22" fill="#FFF4D6" stroke="#E9A84C" stroke-width="3.5" stroke-dasharray="10 6" opacity="${joined ? '0.95' : '0.45'}"/>
        <text x="380" y="280" text-anchor="middle" font-size="16" font-weight="800" fill="#2D5A27">
          ${joined ? `🎉 全部合起来：一共有 ${p.total} 只小狗坐满野餐垫！` : ranAway ? '💨 选了减号，小狗跑走啦！合起来要用加号 +' : '👆 点小狗可以一只一只数哦！'}
        </text>
        ${!joined && !ranAway ? `
          <rect x="74" y="80" width="110" height="30" rx="15" fill="#fff" stroke="#7BC45A" stroke-width="2"/>
          <text x="129" y="100" text-anchor="middle" font-size="15" font-weight="800" fill="#3B6E22">左边一群</text>
          <rect x="524" y="80" width="110" height="30" rx="15" fill="#fff" stroke="#7BC45A" stroke-width="2"/>
          <text x="579" y="100" text-anchor="middle" font-size="15" font-weight="800" fill="#3B6E22">右边一群</text>
        ` : ''}
        ${dogs.join('')}
      </svg>
    `;
  }

  // 2. PAIR PENCILS (一图两式)
  if (p.sceneId === 'pair-pencils') {
    const packed = (mode === 'pencils-pack' && step >= 1) || p.subStep === 1;
    const unpacked = mode === 'pencils-unpack' && step >= 1;
    const wrongStart = mode === 'pencils-wrong-start' && step >= 1;
    const pencils = [];
    const paletteL = '#FF9F1C';
    const paletteR = '#4EA8DE';
    for (let i = 0; i < p.left; i++) {
      const restX = 128 + i * 38;
      const packX = 240 + i * 32;
      const tx = unpacked ? 120 + i * 38 : packed ? packX : restX;
      const ty = unpacked ? 185 : packed ? 168 : 178;
      const id = `pen-L-${i}`;
      pencils.push(drawPencil(tx, ty, packed && !unpacked ? 0 : 16, id, countMap[id], wrongStart ? 'dim-blink' : '', paletteL));
    }
    for (let i = 0; i < p.right; i++) {
      const restX = 435 + i * 38;
      const packX = 240 + (p.left + i) * 32;
      const tx = unpacked ? 450 + i * 36 : packed ? packX : restX;
      const ty = unpacked ? 185 : packed ? 168 : 178;
      const id = `pen-R-${i}`;
      pencils.push(drawPencil(tx, ty, packed && !unpacked ? 0 : 16, id, countMap[id], '', paletteR));
    }
    return `
      <svg viewBox="0 0 760 300" class="stage-svg" role="img" aria-label="彩铅一图两式舞台">
        <defs>
          <linearGradient id="deskBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFF7E6"/>
            <stop offset="100%" stop-color="#F2D3A0"/>
          </linearGradient>
        </defs>
        <rect width="760" height="300" rx="22" fill="url(#deskBg)"/>
        <rect x="200" y="106" width="360" height="132" rx="20" fill="#FFE082" stroke="#D48806" stroke-width="4" opacity="${packed && !unpacked ? '0.96' : '0.32'}"/>
        <rect x="295" y="92" width="170" height="28" rx="14" fill="#D48806"/>
        <text x="380" y="111" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">
          ${p.subStep === 1 ? `一整盒共 ${p.total} 支彩铅` : '大铅笔盒'}
        </text>
        ${!packed || unpacked ? `
          <rect x="92" y="64" width="130" height="30" rx="15" fill="#fff" stroke="#FF9F1C" stroke-width="2"/>
          <text x="157" y="84" text-anchor="middle" font-size="15" font-weight="800" fill="#C66900">左边橘色彩铅</text>
          <rect x="468" y="64" width="130" height="30" rx="15" fill="#fff" stroke="#4EA8DE" stroke-width="2"/>
          <text x="533" y="84" text-anchor="middle" font-size="15" font-weight="800" fill="#1D6FA5">右边蓝色彩铅</text>
        ` : ''}
        ${pencils.join('')}
        <text x="380" y="276" text-anchor="middle" font-size="16" font-weight="800" fill="#6D4C2F">
          ${wrongStart
            ? `⚠️ 还有橘色铅笔没算进去！减法要从整盒总数 ${p.total} 支里抽走哦！`
            : unpacked
              ? `🎉 从整盒 ${p.total} 支抽走一堆，正好剩下另一堆！`
              : p.subStep === 1
                ? `第 2 式：现在整盒一共 ${p.total} 支，从整盒里抽走一堆！`
                : `第 1 式：先把两堆铅笔合装进大笔盒！`}
        </text>
      </svg>
    `;
  }

  // 3. HOUSE HEDGEHOGS (已知总数连减)
  if (p.sceneId === 'house-hedgehogs') {
    const out1Gone = mode === 'hedgehogs-reveal' && step >= 1;
    const out2Gone = mode === 'hedgehogs-reveal' && step >= 2;
    const doorOpen = out2Gone;
    const items = [];
    // Group 1 outside
    for (let i = 0; i < p.out1; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const tx = out1Gone ? 360 + col * 52 : 318 + col * 58;
      const ty = out1Gone ? 110 + row * 38 : 172 + row * 50;
      const id = `hh-1-${i}`;
      items.push(drawHedgehog(tx, ty, 0.9, id, countMap[id], out1Gone ? 'walk-fade' : ''));
    }
    // Group 2 further right
    for (let i = 0; i < p.out2; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const tx = out2Gone ? 710 : 548 + col * 58;
      const ty = out2Gone ? 145 : 170 + row * 50;
      const id = `hh-2-${i}`;
      items.push(drawHedgehog(tx, ty, 0.9, id, countMap[id], out2Gone ? 'walk-fade' : ''));
    }
    // Revealed inside hedgehogs
    const insideItems = [];
    if (doorOpen) {
      for (let i = 0; i < p.inside; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        insideItems.push(drawHedgehog(112 + col * 48, 178 + row * 42, 0.78, `hh-in-${i}`, i + 1, 'happy-hop'));
      }
    }
    return `
      <svg viewBox="0 0 760 300" class="stage-svg" role="img" aria-label="刺猬小屋连减舞台">
        ${backdropSkyAndYard()}
        <path d="M0 132 Q380 112 760 132 L760 300 L0 300 Z" fill="url(#grassGrad)"/>
        <!-- Total signboard -->
        <rect x="255" y="16" width="250" height="42" rx="14" fill="#FFF3D1" stroke="#C77D20" stroke-width="3.2"/>
        <text x="380" y="43" text-anchor="middle" font-size="20" font-weight="900" fill="#8C4A00">🦔 一共有 ${p.total} 只刺猬</text>
        <!-- Cottage -->
        <g transform="translate(56, 78)">
          <polygon points="105,0 0,68 210,68" fill="#E76F51" stroke="#6E2E1D" stroke-width="3.5" stroke-linejoin="round"/>
          <rect x="18" y="66" width="174" height="122" rx="10" fill="${doorOpen ? '#FFF7E0' : '#FBE7C6'}" stroke="#6E2E1D" stroke-width="3.5"/>
          ${doorOpen
            ? `<rect x="28" y="76" width="154" height="104" rx="8" fill="#FFF2C2"/>`
            : `<rect x="74" y="108" width="62" height="80" rx="28" fill="#A46434" stroke="#5A3315" stroke-width="3"/>
               <circle cx="122" cy="150" r="4.5" fill="#FFD166"/>
               <rect x="60" y="74" width="90" height="28" rx="12" fill="#FFE066" stroke="#B7791F" stroke-width="2.2"/>
               <text x="105" y="94" text-anchor="middle" font-size="16" font-weight="900" fill="#7C2D12">? 只</text>`
          }
        </g>
        ${insideItems.join('')}
        ${items.join('')}
        <text x="480" y="280" text-anchor="middle" font-size="15" font-weight="800" fill="#2D5A27">
          ${doorOpen
            ? `🎉 打开门啦！${p.total} - ${p.out1} = ${p.total - p.out1}，再减 ${p.out2}，屋里正好有 ${p.inside} 只！`
            : '👆 点着屋外的两批刺猬数一数，再算小屋里藏着几只！'}
        </text>
      </svg>
    `;
  }

  // 4. MIXED ICE CREAM (划掉又添上)
  if (p.sceneId === 'mixed-icecream') {
    const ate = mode === 'icecream-play' && step >= 1;
    const cartArrived = mode === 'icecream-play' && step >= 2;
    const highlightAll = mode === 'icecream-show-all' && step >= 1;
    const cones = [];
    const scoops = ['#FF9EB5', '#FFF0A5', '#A8E6CF', '#FFD3B6', '#D4A5FF', '#9BE7FF', '#FFB7B2'];
    // Left tray original cones
    for (let i = 0; i < p.start; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const isCrossed = i >= p.start - p.crossed;
      const id = `ice-L-${i}`;
      cones.push(drawIceCream(112 + col * 72, 138 + row * 78, {
        id,
        crossed: isCrossed,
        eaten: ate && isCrossed,
        badgeNum: countMap[id],
        extraClass: highlightAll ? 'happy-hop' : '',
        scoop: scoops[i % scoops.length],
      }));
    }
    // Right cart new cones
    const cartShiftX = cartArrived ? -120 : 0;
    for (let i = 0; i < p.added; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const id = `ice-R-${i}`;
      cones.push(drawIceCream(515 + cartShiftX + col * 66, 146 + row * 76, {
        id,
        crossed: false,
        eaten: false,
        badgeNum: countMap[id],
        extraClass: cartArrived ? 'happy-hop' : '',
        scoop: scoops[(i + 2) % scoops.length],
      }));
    }
    return `
      <svg viewBox="0 0 760 300" class="stage-svg" role="img" aria-label="甜品台冰淇淋加减混合舞台">
        <rect width="760" height="300" rx="22" fill="#FFF3F6"/>
        <!-- Awning stripes -->
        ${Array.from({ length: 12 }).map((_, i) => `<rect x="${i * 64}" y="0" width="32" height="32" fill="#FF8FA3"/>`).join('')}
        <rect x="0" y="30" width="760" height="8" fill="#FFB3C1"/>
        <!-- Left serving tray -->
        <rect x="52" y="72" width="290" height="196" rx="20" fill="#FFFFFF" stroke="${highlightAll ? '#E63946' : '#F4A261'}" stroke-width="${highlightAll ? '4.5' : '3'}"/>
        <text x="197" y="96" text-anchor="middle" font-size="15" font-weight="800" fill="#9C4221">
          左边托盘（原来一共 ${p.start} 个）
        </text>
        <!-- Right rolling cart -->
        <g transform="translate(${cartShiftX}, 0)" class="smooth-move">
          <rect x="460" y="84" width="250" height="176" rx="20" fill="#E8F8F5" stroke="#2A9D8F" stroke-width="3" stroke-dasharray="8 5"/>
          <text x="585" y="108" text-anchor="middle" font-size="15" font-weight="800" fill="#1D6F63">
            🛒 小推车又送来啦
          </text>
        </g>
        ${cones.join('')}
        <text x="380" y="288" text-anchor="middle" font-size="15" font-weight="800" fill="#7F3948">
          ${cartArrived
            ? `🎉 吃掉 ${p.crossed} 个剩 ${p.afterSub} 个，再添上 ${p.added} 个，现在一共 ${p.total} 个！`
            : highlightAll
              ? `👀 数一数托盘里原来一共 ${p.start} 个（包括被划掉的 ${p.crossed} 个）！`
              : '提示：划掉表示吃掉（-），小推车送来表示添上（+）！'}
        </text>
      </svg>
    `;
  }

  // 5. CHAIN CHOIR (三批连加)
  const step1Merged = mode === 'choir-sing' && step >= 1;
  const allSinging = mode === 'choir-sing' && step >= 2;
  const shirts = ['#4EA8DE', '#F4A261', '#52B788', '#FF758F', '#9B5DE5'];
  const kids = [];
  // Group 1 on risers
  for (let i = 0; i < p.g1; i++) {
    const id = `kid-1-${i}`;
    kids.push(drawChild(125 + i * 54, 134, {
      id,
      shirt: shirts[i % shirts.length],
      singing: allSinging,
      badgeNum: countMap[id],
      extraClass: allSinging ? 'happy-hop' : '',
    }));
  }
  // Group 2 in front of risers
  for (let i = 0; i < p.g2; i++) {
    const id = `kid-2-${i}`;
    const tx = step1Merged ? 150 + i * 58 : 220 + i * 64;
    const ty = step1Merged ? 190 : 228;
    kids.push(drawChild(tx, ty, {
      id,
      shirt: shirts[(i + 2) % shirts.length],
      singing: allSinging,
      badgeNum: countMap[id],
      extraClass: step1Merged ? 'happy-hop' : '',
    }));
  }
  // Group 3 walking from right
  for (let i = 0; i < p.g3; i++) {
    const id = `kid-3-${i}`;
    const tx = allSinging ? 150 + (p.g2 + i) * 58 : 548 + i * 58;
    const ty = allSinging ? 190 : 206;
    kids.push(drawChild(tx, ty, {
      id,
      shirt: shirts[(i + 3) % shirts.length],
      cap: true,
      singing: allSinging,
      badgeNum: countMap[id],
      extraClass: allSinging ? 'happy-hop' : '',
    }));
  }

  return `
    <svg viewBox="0 0 760 300" class="stage-svg" role="img" aria-label="阶梯合唱团三批连加舞台">
      ${backdropSkyAndYard()}
      <path d="M0 142 Q380 124 760 142 L760 300 L0 300 Z" fill="url(#grassGrad)"/>
      <!-- Choir risers -->
      <rect x="76" y="148" width="350" height="32" rx="8" fill="#E9C46A" stroke="#8C5A1C" stroke-width="2.5"/>
      <rect x="64" y="178" width="374" height="38" rx="8" fill="#F4A261" stroke="#8C5A1C" stroke-width="2.5"/>
      <text x="250" y="96" text-anchor="middle" font-size="15" font-weight="800" fill="#264653">
        台上 · 台前 · 右边走来（点小朋友数一数）
      </text>
      ${!allSinging ? `<path d="M525 182 L475 182" stroke="#E76F51" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 5"/>
      <polygon points="468,182 480,174 480,190" fill="#E76F51"/>` : ''}
      ${kids.join('')}
      <text x="380" y="284" text-anchor="middle" font-size="16" font-weight="800" fill="#1D4E2E">
        ${allSinging
          ? `🎵 大合唱开始！${p.g1} + ${p.g2} = ${p.g1 + p.g2}，再加 ${p.g3} 一共 ${p.total} 人！`
          : '👆 点小朋友可以一个一个数，把三批人用连加合起来！'}
      </text>
    </svg>
  `;
}
