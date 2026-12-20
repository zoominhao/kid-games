// 时间魔术钟 · 可交互 SVG 钟面组件（整时与半时）

export function renderClockSVG(hour, minute) {
  const h = ((hour - 1 + 12) % 12) + 1;
  const m = minute === 30 ? 30 : 0;
  // 时针在半点时正好走到两个数字正中间
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;

  const numbers = Array.from({ length: 12 }, (_, idx) => {
    const num = idx + 1;
    const rad = ((num * 30 - 90) * Math.PI) / 180;
    const x = 140 + Math.cos(rad) * 96;
    const y = 140 + Math.sin(rad) * 96;
    return `
      <g class="clock-num-hit" data-set-hour="${num}" style="cursor:pointer;">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="${num === h ? '#FEF3C7' : 'transparent'}" />
        <text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle"
          font-size="22" font-weight="900" fill="${num === h ? '#C2410C' : '#334155'}">${num}</text>
      </g>
    `;
  }).join('');

  const ticks = Array.from({ length: 60 }, (_, idx) => {
    const rad = ((idx * 6 - 90) * Math.PI) / 180;
    const isMajor = idx % 5 === 0;
    const r1 = isMajor ? 118 : 122;
    const r2 = 128;
    const x1 = 140 + Math.cos(rad) * r1;
    const y1 = 140 + Math.sin(rad) * r1;
    const x2 = 140 + Math.cos(rad) * r2;
    const y2 = 140 + Math.sin(rad) * r2;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
      stroke="${isMajor ? '#D97706' : '#CBD5E1'}" stroke-width="${isMajor ? 3 : 1.5}" stroke-linecap="round" />`;
  }).join('');

  return `
    <svg viewBox="0 0 280 280" width="100%" height="100%" role="img" aria-label="可拨动魔术时钟，当前显示 ${h} 时 ${m === 30 ? '半' : '整'}">
      <circle cx="140" cy="140" r="134" fill="#FEF3C7" stroke="#F59E0B" stroke-width="8" />
      <circle cx="140" cy="140" r="126" fill="#FFFFFF" />
      ${ticks}
      ${numbers}
      <!-- 分针（蓝色长针） -->
      <line x1="140" y1="140" x2="140" y2="54"
        stroke="#0284C7" stroke-width="7" stroke-linecap="round"
        transform="rotate(${minAngle} 140 140)" />
      <!-- 时针（红色短针） -->
      <line x1="140" y1="140" x2="140" y2="78"
        stroke="#DC2626" stroke-width="10" stroke-linecap="round"
        transform="rotate(${hourAngle} 140 140)" />
      <circle cx="140" cy="140" r="10" fill="#EA580C" stroke="#FFFFFF" stroke-width="3" />
    </svg>
  `;
}
