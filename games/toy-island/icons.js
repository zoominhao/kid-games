// 🎨 统一任天堂绘本手绘风高清矢量图标库（6 座传奇纪念碑 + 20 座装扮奇观 + 仓库/火车/派对/天气，共 46 枚）
// 100% 离线矢量、Retina/iPad 4K 无限清晰，彻底告别系统原生丑 emoji！
(function (root) {
  const wrap = (inner, size = 46, cls = '') =>
    `<span class="g-ico ${cls}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">${inner}</svg></span>`;

  const ICONS = {
    // ================= 🏛️ 6 座钞票传奇纪念碑专属定制徽章 =================
    monument_dragon: `
      <defs>
        <radialGradient id="ig-drg" cx="50%" cy="45%" r="52%"><stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#047857"/></radialGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#064e3b" stroke="#fde047" stroke-width="3"/>
      <ellipse cx="32" cy="40" rx="20" ry="7" fill="none" stroke="#6ee7b7" stroke-width="2.2" opacity="0.85"/>
      <path d="M28 28 Q38 10 52 16 Q42 26 32 30 Z" fill="#34d399" stroke="#022c22" stroke-width="2.2"/>
      <path d="M18 38 C22 24, 34 44, 46 30" fill="none" stroke="url(#ig-drg)" stroke-width="9" stroke-linecap="round"/>
      <path d="M18 38 C22 24, 34 44, 46 30" fill="none" stroke="#022c22" stroke-width="2" stroke-linecap="round"/>
      <circle cx="20" cy="27" r="8.5" fill="#10b981" stroke="#022c22" stroke-width="2.4"/>
      <path d="M16 19 L12 11 M22 19 L25 11" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
      <circle cx="17.5" cy="26" r="2.2" fill="#fef08a"/>
      <circle cx="9" cy="27" r="4.8" fill="#fde047" stroke="#b45309" stroke-width="1.8"/>
      <path d="M32 8 L33.6 12 L37.5 13.5 L33.6 15 L32 19 L30.4 15 L26.5 13.5 L30.4 12 Z" fill="#fef08a"/>
    `,
    monument: `
      <defs>
        <linearGradient id="ig-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#451a03" stroke="#fde047" stroke-width="3"/>
      <g stroke="#fde047" stroke-width="2.2" opacity="0.55">
        <line x1="32" y1="8" x2="32" y2="56"/><line x1="8" y1="32" x2="56" y2="32"/>
        <line x1="15" y1="15" x2="49" y2="49"/><line x1="49" y1="15" x2="15" y2="49"/>
      </g>
      <rect x="13" y="42" width="38" height="9" rx="4.5" fill="#92400e" stroke="#451a03" stroke-width="2.2"/>
      <circle cx="20" cy="46.5" r="2.5" fill="#fde047"/><circle cx="32" cy="46.5" r="2.5" fill="#fde047"/><circle cx="44" cy="46.5" r="2.5" fill="#fde047"/>
      <rect x="16" y="30" width="32" height="14" rx="5" fill="url(#ig-gold)" stroke="#78350f" stroke-width="2.4"/>
      <circle cx="31" cy="28" r="9.5" fill="#fde047" stroke="#78350f" stroke-width="2.4"/>
      <rect x="37" y="24.5" width="17" height="6" rx="2.5" fill="#fbbf24" stroke="#78350f" stroke-width="2.2"/>
      <path d="M21 19 L19 10 L26 14 L31 7 L36 14 L43 10 L41 19 Z" fill="#fde047" stroke="#92400e" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="31" cy="14" r="2.3" fill="#ef4444"/><circle cx="24" cy="15.5" r="1.7" fill="#38bdf8"/><circle cx="38" cy="15.5" r="1.7" fill="#38bdf8"/>
    `,
    monument_lion: `
      <defs>
        <radialGradient id="ig-fire" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fef08a"/><stop offset="65%" stop-color="#f97316"/><stop offset="100%" stop-color="#b91c1c"/></radialGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#450a0a" stroke="#fb923c" stroke-width="3"/>
      <path d="M18 35 Q4 20 8 15 Q16 20 22 28 Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/>
      <path d="M46 35 Q60 20 56 15 Q48 20 42 28 Z" fill="#f97316" stroke="#7c2d12" stroke-width="2"/>
      <polygon points="32,12 37,19 46,16 44,25 52,31 44,37 46,46 37,43 32,51 27,43 18,46 20,37 12,31 20,25 18,16 27,19" fill="url(#ig-fire)" stroke="#7c2d12" stroke-width="2.2"/>
      <circle cx="32" cy="32" r="12" fill="#fbbf24" stroke="#78350f" stroke-width="2.4"/>
      <circle cx="27" cy="30" r="2.5" fill="#dc2626"/><circle cx="37" cy="30" r="2.5" fill="#dc2626"/>
      <polygon points="29,35 35,35 32,39" fill="#92400e"/>
      <path d="M23 19 L21 11 L28 15 L32 8 L36 15 L43 11 L41 19 Z" fill="#fde047" stroke="#92400e" stroke-width="2"/>
    `,
    monument_mouse: `
      <defs>
        <radialGradient id="ig-ms" cx="45%" cy="35%" r="58%"><stop offset="0%" stop-color="#fef9c3"/><stop offset="60%" stop-color="#facc15"/><stop offset="100%" stop-color="#d97706"/></radialGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#7f1d1d" stroke="#fde047" stroke-width="3"/>
      <circle cx="17" cy="22" r="9.5" fill="url(#ig-ms)" stroke="#78350f" stroke-width="2.3"/>
      <circle cx="17" cy="22" r="5.5" fill="#fda4af"/>
      <circle cx="47" cy="22" r="9.5" fill="url(#ig-ms)" stroke="#78350f" stroke-width="2.3"/>
      <circle cx="47" cy="22" r="5.5" fill="#fda4af"/>
      <circle cx="32" cy="30" r="13.5" fill="url(#ig-ms)" stroke="#78350f" stroke-width="2.4"/>
      <circle cx="27" cy="28" r="2.5" fill="#1e293b"/><circle cx="37" cy="28" r="2.5" fill="#1e293b"/>
      <circle cx="26.2" cy="27.2" r="0.9" fill="#fff"/><circle cx="36.2" cy="27.2" r="0.9" fill="#fff"/>
      <circle cx="32" cy="33" r="2.7" fill="#f43f5e"/>
      <path d="M18 33 L25 32 M18 36 L25 35 M46 33 L39 32 M46 36 L39 35" stroke="#92400e" stroke-width="1.6" stroke-linecap="round"/>
      <polygon points="19,53 45,53 41,40 22,43" fill="#fde047" stroke="#92400e" stroke-width="2.3" stroke-linejoin="round"/>
      <circle cx="28" cy="48" r="2.3" fill="#b45309"/><circle cx="36" cy="49.5" r="1.9" fill="#b45309"/><circle cx="35" cy="44" r="1.6" fill="#b45309"/>
      <path d="M23 17 L21 9 L28 13 L32 6 L36 13 L43 9 L41 17 Z" fill="#fde047" stroke="#92400e" stroke-width="2"/>
      <circle cx="32" cy="12" r="2" fill="#ef4444"/>
    `,
    monument_mecha: `
      <defs>
        <linearGradient id="ig-mec" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#581c87"/></linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#1e1b4b" stroke="#c084fc" stroke-width="3"/>
      <ellipse cx="32" cy="36" rx="22" ry="8" fill="none" stroke="#38bdf8" stroke-width="2" transform="rotate(-18 32 36)"/>
      <rect x="13" y="29" width="8" height="13" rx="3" fill="#7e22ce" stroke="#0f172a" stroke-width="2"/>
      <rect x="43" y="29" width="8" height="13" rx="3" fill="#7e22ce" stroke="#0f172a" stroke-width="2"/>
      <rect x="14" y="22" width="4.5" height="8" rx="1.5" fill="#f43f5e"/>
      <rect x="45.5" y="22" width="4.5" height="8" rx="1.5" fill="#38bdf8"/>
      <rect x="20" y="28" width="24" height="22" rx="6" fill="url(#ig-mec)" stroke="#0f172a" stroke-width="2.4"/>
      <polygon points="32,33 38,39 32,45 26,39" fill="#f0abfc" stroke="#fde047" stroke-width="2"/>
      <rect x="23" y="15" width="18" height="14" rx="5" fill="#9333ea" stroke="#0f172a" stroke-width="2.2"/>
      <rect x="26" y="20" width="12" height="4.5" rx="2" fill="#38bdf8"/>
      <path d="M21 9 L32 16 L43 9" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="11,18 16,28 11,34 15,44" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
      <polyline points="53,18 48,28 53,34 49,44" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
    `,
    monument_galaxy: `
      <defs>
        <linearGradient id="ig-gal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="50%" stop-color="#e879f9"/><stop offset="100%" stop-color="#fde047"/></linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      <ellipse cx="32" cy="35" rx="24" ry="8.5" fill="none" stroke="#fde047" stroke-width="2.5" transform="rotate(-18 32 35)"/>
      <ellipse cx="32" cy="35" rx="20" ry="7" fill="none" stroke="#38bdf8" stroke-width="2" transform="rotate(20 32 35)"/>
      <polygon points="32,16 44,34 32,52 20,34" fill="url(#ig-gal)" stroke="#fffdf6" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="32,22 38,34 32,40 26,34" fill="#ffffff" opacity="0.6"/>
      <circle cx="13" cy="40" r="4.5" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
      <circle cx="51" cy="27" r="5" fill="#fb923c" stroke="#fff" stroke-width="1.5"/>
      <ellipse cx="51" cy="27" rx="8.5" ry="2.6" fill="none" stroke="#fde047" stroke-width="1.5" transform="rotate(-22 51 27)"/>
      <path d="M24 15 L22 8 L28 11 L32 5 L36 11 L42 8 L40 15 Z" fill="#fde047" stroke="#b45309" stroke-width="1.8"/>
    `,

    // ================= 🌸 20 座乐园游玩设施 & 梦想奇观 =================
    sunflowers: `
      <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <rect x="29.5" y="34" width="5" height="19" rx="2.5" fill="#16a34a"/>
      <ellipse cx="23" cy="44" rx="7" ry="3.8" fill="#22c55e" transform="rotate(-24 23 44)"/>
      <ellipse cx="41" cy="44" rx="7" ry="3.8" fill="#22c55e" transform="rotate(24 41 44)"/>
      <g fill="#facc15" stroke="#b45309" stroke-width="1.6">
        <ellipse cx="32" cy="14" rx="4.5" ry="7"/><ellipse cx="32" cy="40" rx="4.5" ry="7"/>
        <ellipse cx="19" cy="27" rx="7" ry="4.5"/><ellipse cx="45" cy="27" rx="7" ry="4.5"/>
        <ellipse cx="22.5" cy="17.5" rx="4.5" ry="6.5" transform="rotate(-45 22.5 17.5)"/>
        <ellipse cx="41.5" cy="17.5" rx="4.5" ry="6.5" transform="rotate(45 41.5 17.5)"/>
        <ellipse cx="22.5" cy="36.5" rx="4.5" ry="6.5" transform="rotate(45 22.5 36.5)"/>
        <ellipse cx="41.5" cy="36.5" rx="4.5" ry="6.5" transform="rotate(-45 41.5 36.5)"/>
      </g>
      <circle cx="32" cy="27" r="8.5" fill="#78350f" stroke="#451a03" stroke-width="2"/>
      <circle cx="29" cy="25.5" r="1.4" fill="#fef08a"/><circle cx="35" cy="25.5" r="1.4" fill="#fef08a"/>
      <path d="M29 29 Q32 32 35 29" fill="none" stroke="#fef08a" stroke-width="1.6" stroke-linecap="round"/>
    `,
    sakura: `
      <circle cx="32" cy="32" r="26" fill="#fff1f2" stroke="#f472b6" stroke-width="2.5"/>
      <g fill="#f9a8d4" stroke="#db2777" stroke-width="2">
        <circle cx="32" cy="18" r="9"/><circle cx="45" cy="28" r="9"/><circle cx="40" cy="43" r="9"/>
        <circle cx="24" cy="43" r="9"/><circle cx="19" cy="28" r="9"/>
      </g>
      <circle cx="32" cy="32" r="7" fill="#fde047" stroke="#b45309" stroke-width="2"/>
      <circle cx="32" cy="32" r="2.8" fill="#f97316"/>
    `,
    camp: `
      <circle cx="32" cy="32" r="26" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5"/>
      <polygon points="10,48 32,14 54,48" fill="#f97316" stroke="#7c2d12" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="22,48 32,27 42,48" fill="#fde047" stroke="#7c2d12" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="27,48 32,36 37,48" fill="#7c2d12"/>
      <circle cx="23" cy="24" r="2.4" fill="#fef08a"/><circle cx="41" cy="24" r="2.4" fill="#38bdf8"/>
    `,
    rainbow: `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <path d="M12 44 A20 20 0 0 1 52 44" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>
      <path d="M16.5 44 A15.5 15.5 0 0 1 47.5 44" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>
      <path d="M21 44 A11 11 0 0 1 43 44" fill="none" stroke="#22c55e" stroke-width="5" stroke-linecap="round"/>
      <path d="M25.5 44 A6.5 6.5 0 0 1 38.5 44" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="14" cy="45" r="6" fill="#fff"/><circle cx="50" cy="45" r="6" fill="#fff"/>
    `,
    carousel: `
      <circle cx="32" cy="32" r="26" fill="#fdf2f8" stroke="#db2777" stroke-width="2.5"/>
      <polygon points="12,26 32,10 52,26" fill="#ec4899" stroke="#831843" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="22,26 32,10 42,26" fill="#fde047" stroke="#831843" stroke-width="2"/>
      <rect x="16" y="45" width="32" height="7" rx="3.5" fill="#f59e0b" stroke="#78350f" stroke-width="2.2"/>
      <line x1="22" y1="26" x2="22" y2="45" stroke="#fde047" stroke-width="3"/>
      <line x1="32" y1="26" x2="32" y2="45" stroke="#fde047" stroke-width="3"/>
      <line x1="42" y1="26" x2="42" y2="45" stroke="#fde047" stroke-width="3"/>
      <circle cx="22" cy="36" r="4.5" fill="#fff" stroke="#831843" stroke-width="1.8"/>
      <circle cx="42" cy="35" r="4.5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.8"/>
    `,
    balloon: `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <path d="M32 10 C18 10 15 24 22 36 L42 36 C49 24 46 10 32 10 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.4"/>
      <path d="M32 10 C25 10 24 24 27 36 L37 36 C40 24 39 10 32 10 Z" fill="#fde047"/>
      <line x1="26" y1="36" x2="27" y2="44" stroke="#78350f" stroke-width="2"/>
      <line x1="38" y1="36" x2="37" y2="44" stroke="#78350f" stroke-width="2"/>
      <rect x="24" y="44" width="16" height="9" rx="3" fill="#b45309" stroke="#451a03" stroke-width="2.2"/>
    `,
    slide: `
      <circle cx="32" cy="32" r="26" fill="#ecfeff" stroke="#0891b2" stroke-width="2.5"/>
      <line x1="18" y1="18" x2="18" y2="50" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="26" y1="18" x2="26" y2="50" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="18" y1="28" x2="26" y2="28" stroke="#fde047" stroke-width="3"/>
      <line x1="18" y1="38" x2="26" y2="38" stroke="#fde047" stroke-width="3"/>
      <path d="M24 20 Q36 22 40 36 Q44 47 52 47" fill="none" stroke="#f97316" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M24 20 Q36 22 40 36 Q44 47 52 47" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
    `,
    trampoline: `
      <circle cx="32" cy="32" r="26" fill="#f3e8ff" stroke="#9333ea" stroke-width="2.5"/>
      <line x1="18" y1="42" x2="16" y2="52" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="46" y1="42" x2="48" y2="52" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="32" cy="40" rx="20" ry="8" fill="#ec4899" stroke="#831843" stroke-width="2.5"/>
      <ellipse cx="32" cy="40" rx="13" ry="4.5" fill="#1e293b"/>
      <path d="M32 14 L34.5 21 L42 21 L36 25.5 L38 32 L32 28 L26 32 L28 25.5 L22 21 L29.5 21 Z" fill="#fde047" stroke="#b45309" stroke-width="1.8"/>
    `,
    duckboat: `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <path d="M12 36 Q32 42 52 36 Q48 48 32 48 Q16 48 12 36 Z" fill="#facc15" stroke="#92400e" stroke-width="2.4"/>
      <circle cx="24" cy="27" r="9" fill="#fde047" stroke="#92400e" stroke-width="2.3"/>
      <circle cx="22" cy="25" r="2" fill="#1e293b"/>
      <ellipse cx="14" cy="28" rx="4.5" ry="2.5" fill="#f97316" stroke="#92400e" stroke-width="1.5"/>
      <path d="M10 49 Q21 45 32 49 Q43 53 54 49" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
    `,
    icecream: `
      <circle cx="32" cy="32" r="26" fill="#fff1f2" stroke="#f43f5e" stroke-width="2.5"/>
      <polygon points="22,32 42,32 32,54" fill="#f59e0b" stroke="#92400e" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="25" cy="27" r="8" fill="#f9a8d4" stroke="#db2777" stroke-width="2"/>
      <circle cx="39" cy="27" r="8" fill="#6ee7b7" stroke="#059669" stroke-width="2"/>
      <circle cx="32" cy="20" r="8.5" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
      <circle cx="32" cy="11" r="3.5" fill="#ef4444"/>
    `,
    fireworks: `
      <circle cx="32" cy="32" r="26" fill="#1e1b4b" stroke="#fde047" stroke-width="2.5"/>
      <g stroke-width="3" stroke-linecap="round">
        <line x1="32" y1="30" x2="32" y2="12" stroke="#fde047"/><line x1="32" y1="30" x2="48" y2="20" stroke="#f43f5e"/>
        <line x1="32" y1="30" x2="50" y2="36" stroke="#38bdf8"/><line x1="32" y1="30" x2="42" y2="49" stroke="#a855f7"/>
        <line x1="32" y1="30" x2="22" y2="49" stroke="#34d399"/><line x1="32" y1="30" x2="14" y2="36" stroke="#fb923c"/>
        <line x1="32" y1="30" x2="16" y2="20" stroke="#f472b6"/>
      </g>
      <circle cx="32" cy="30" r="5.5" fill="#fffdf6"/>
    `,
    wishtree: `
      <circle cx="32" cy="32" r="26" fill="#1e1b4b" stroke="#facc15" stroke-width="2.5"/>
      <rect x="28" y="35" width="8" height="17" rx="3" fill="#92400e"/>
      <circle cx="32" cy="26" r="14" fill="#10b981" stroke="#064e3b" stroke-width="2.2"/>
      <circle cx="22" cy="29" r="9" fill="#34d399" stroke="#064e3b" stroke-width="2"/>
      <circle cx="42" cy="29" r="9" fill="#34d399" stroke="#064e3b" stroke-width="2"/>
      <circle cx="26" cy="22" r="3" fill="#fde047"/><circle cx="38" cy="24" r="3" fill="#fde047"/><circle cx="32" cy="30" r="2.6" fill="#fef08a"/>
    `,
    stage: `
      <circle cx="32" cy="32" r="26" fill="#fae8ff" stroke="#c026d3" stroke-width="2.5"/>
      <rect x="14" y="18" width="36" height="28" rx="6" fill="#3b0764" stroke="#facc15" stroke-width="2.4"/>
      <circle cx="24" cy="32" r="7" fill="#1e293b" stroke="#38bdf8" stroke-width="2.4"/><circle cx="24" cy="32" r="2.6" fill="#fde047"/>
      <circle cx="40" cy="32" r="7" fill="#1e293b" stroke="#f472b6" stroke-width="2.4"/><circle cx="40" cy="32" r="2.6" fill="#fde047"/>
      <path d="M28 12 L28 20 M38 10 L38 18 M28 12 L38 10" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
    `,
    mushroom: `
      <circle cx="32" cy="32" r="26" fill="#fef2f2" stroke="#dc2626" stroke-width="2.5"/>
      <rect x="22" y="32" width="20" height="19" rx="5" fill="#fffbeb" stroke="#78350f" stroke-width="2.4"/>
      <path d="M28 51 L28 40 A4 4 0 0 1 36 40 L36 51 Z" fill="#b45309"/>
      <path d="M12 34 C12 14 52 14 52 34 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.5"/>
      <circle cx="24" cy="24" r="3.6" fill="#fff"/><circle cx="36" cy="21" r="4" fill="#fff"/><circle cx="44" cy="28" r="2.8" fill="#fff"/>
    `,
    teahouse: `
      <circle cx="32" cy="32" r="26" fill="#fdf2f8" stroke="#db2777" stroke-width="2.5"/>
      <path d="M11 28 Q32 14 53 28 L49 32 L15 32 Z" fill="#be123c" stroke="#4c0519" stroke-width="2.3"/>
      <rect x="18" y="32" width="28" height="18" fill="#fffbeb" stroke="#78350f" stroke-width="2.3"/>
      <rect x="27" y="36" width="10" height="14" rx="2" fill="#f9a8d4" stroke="#9d174d" stroke-width="1.8"/>
      <circle cx="15" cy="34" r="3.2" fill="#f43f5e"/><circle cx="49" cy="34" r="3.2" fill="#f43f5e"/>
    `,
    goldfount: `
      <circle cx="32" cy="32" r="26" fill="#fefce8" stroke="#ca8a04" stroke-width="2.5"/>
      <ellipse cx="32" cy="46" rx="20" ry="7" fill="#38bdf8" stroke="#b45309" stroke-width="2.6"/>
      <rect x="28" y="28" width="8" height="16" rx="2" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
      <path d="M32 28 Q22 14 16 32 M32 28 Q42 14 48 32 M32 28 L32 12" fill="none" stroke="#fde047" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="32" cy="11" r="3" fill="#fffdf6"/>
    `,
    mechadino: `
      <circle cx="32" cy="32" r="26" fill="#dcfce7" stroke="#15803d" stroke-width="2.5"/>
      <rect x="17" y="26" width="24" height="20" rx="6" fill="#22c55e" stroke="#14532d" stroke-width="2.4"/>
      <rect x="27" y="14" width="21" height="14" rx="4" fill="#16a34a" stroke="#14532d" stroke-width="2.4"/>
      <circle cx="36" cy="19" r="2.6" fill="#fde047"/>
      <rect x="20" y="46" width="7" height="7" rx="2" fill="#15803d"/><rect x="33" y="46" width="7" height="7" rx="2" fill="#15803d"/>
      <polygon points="48,20 56,16 53,24 57,26 48,26" fill="#f97316"/>
    `,
    castle: `
      <circle cx="32" cy="32" r="26" fill="#eff6ff" stroke="#3b82f6" stroke-width="2.5"/>
      <rect x="15" y="28" width="34" height="22" rx="3" fill="#f8fafc" stroke="#1e3a8a" stroke-width="2.3"/>
      <rect x="25" y="18" width="14" height="32" fill="#e0f2fe" stroke="#1e3a8a" stroke-width="2.3"/>
      <polygon points="13,28 19,15 25,28" fill="#60a5fa" stroke="#1e3a8a" stroke-width="2"/>
      <polygon points="39,28 45,15 51,28" fill="#60a5fa" stroke="#1e3a8a" stroke-width="2"/>
      <polygon points="24,18 32,8 40,18" fill="#ec4899" stroke="#831843" stroke-width="2"/>
      <path d="M28 50 L28 39 A4 4 0 0 1 36 39 L36 50 Z" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
    `,
    coaster: `
      <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <circle cx="32" cy="30" r="15" fill="none" stroke="#ef4444" stroke-width="4.5"/>
      <line x1="12" y1="45" x2="52" y2="45" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
      <rect x="25" y="11" width="14" height="8" rx="3.5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
      <circle cx="28" cy="19" r="2.2" fill="#fde047"/><circle cx="36" cy="19" r="2.2" fill="#fde047"/>
    `,
    rocket: `
      <circle cx="32" cy="32" r="26" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
      <path d="M32 10 C40 16 42 28 40 42 L24 42 C22 28 24 16 32 10 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M26 17 Q32 12 38 17 L32 10 Z" fill="#ef4444"/>
      <polygon points="24,34 15,44 24,42" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.8"/>
      <polygon points="40,34 49,44 40,42" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.8"/>
      <circle cx="32" cy="26" r="5" fill="#38bdf8" stroke="#0369a1" stroke-width="2"/>
      <polygon points="27,42 37,42 32,55" fill="#f97316"/><polygon points="29.5,42 34.5,42 32,50" fill="#fde047"/>
    `,
    treehouse: `
      <circle cx="32" cy="32" r="26" fill="#dcfce7" stroke="#15803d" stroke-width="2.5"/>
      <rect x="26" y="36" width="12" height="17" rx="3" fill="#92400e" stroke="#451a03" stroke-width="2.2"/>
      <circle cx="32" cy="24" r="15" fill="#22c55e" stroke="#14532d" stroke-width="2.3"/>
      <circle cx="20" cy="28" r="9.5" fill="#4ade80" stroke="#14532d" stroke-width="2"/>
      <circle cx="44" cy="28" r="9.5" fill="#4ade80" stroke="#14532d" stroke-width="2"/>
      <rect x="22" y="23" width="20" height="15" rx="3" fill="#f59e0b" stroke="#78350f" stroke-width="2.2"/>
      <polygon points="19,24 32,13 45,24" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.1" stroke-linejoin="round"/>
      <circle cx="32" cy="30" r="3.6" fill="#fef08a" stroke="#78350f" stroke-width="1.6"/>
      <circle cx="48" cy="38" r="3.2" fill="#fde047"/>
    `,

    // ================= 🛒 炮弹仓库 / 强化 / 火车 / 派对 / 游艇 / 天气 =================
    'extra-heal': `
      <circle cx="32" cy="32" r="26" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
      <path d="M32 49 C18 39 14 31 14 24 A9 9 0 0 1 32 21 A9 9 0 0 1 50 24 C50 31 46 39 32 49 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.4"/>
      <rect x="29" y="25" width="6" height="14" rx="2" fill="#fffdf6"/><rect x="25" y="29" width="14" height="6" rx="2" fill="#fffdf6"/>
    `,
    'extra-shield': `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <path d="M32 11 L49 18 V32 C49 43 41 50 32 54 C23 50 15 43 15 32 V18 Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M32 17 L43 21.5 V31.5 C43 39 38 44.5 32 47.5 Z" fill="#bae6fd" opacity="0.7"/>
      <polygon points="32,23 34.5,29 41,29.5 36,33.5 37.5,40 32,36.5 26.5,40 28,33.5 23,29.5 29.5,29" fill="#fde047" stroke="#92400e" stroke-width="1.5"/>
    `,
    'upgrade-hp': `
      <circle cx="32" cy="32" r="26" fill="#ffe4e6" stroke="#e11d48" stroke-width="2.5"/>
      <path d="M32 49 C18 39 14 31 14 24 A9 9 0 0 1 32 21 A9 9 0 0 1 50 24 C50 31 46 39 32 49 Z" fill="#f43f5e" stroke="#881337" stroke-width="2.4"/>
      <path d="M24 22 Q27 18 30 22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    `,
    'upgrade-armor': `
      <circle cx="32" cy="32" r="26" fill="#e2e8f0" stroke="#475569" stroke-width="2.5"/>
      <path d="M32 11 L49 18 V32 C49 43 41 50 32 54 C23 50 15 43 15 32 V18 Z" fill="#64748b" stroke="#0f172a" stroke-width="2.6"/>
      <path d="M32 16 L43 21 V32 C43 40 38 45 32 48 C26 45 21 40 21 32 V21 Z" fill="#94a3b8"/>
    `,
    'upgrade-speed': `
      <circle cx="32" cy="32" r="26" fill="#fef9c3" stroke="#ca8a04" stroke-width="2.5"/>
      <polygon points="36,10 17,35 30,35 26,54 47,28 34,28" fill="#facc15" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round"/>
    `,
    'train-unlock': `
      <circle cx="32" cy="32" r="26" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
      <rect x="14" y="25" width="34" height="19" rx="5" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.4"/>
      <rect x="18" y="16" width="14" height="12" rx="3" fill="#b91c1c" stroke="#7f1d1d" stroke-width="2.2"/>
      <rect x="37" y="17" width="7" height="10" rx="2" fill="#475569" stroke="#0f172a" stroke-width="2"/>
      <rect x="21" y="19" width="8" height="6" rx="1.5" fill="#fde047"/>
      <circle cx="22" cy="45" r="5" fill="#fde047" stroke="#78350f" stroke-width="2.2"/>
      <circle cx="40" cy="45" r="5" fill="#fde047" stroke="#78350f" stroke-width="2.2"/>
    `,
    'train-car': `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <rect x="12" y="23" width="40" height="20" rx="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2.4"/>
      <rect x="17" y="27" width="12" height="9" rx="2" fill="#fef08a" stroke="#0c4a6e" stroke-width="1.8"/>
      <rect x="35" y="27" width="12" height="9" rx="2" fill="#fef08a" stroke="#0c4a6e" stroke-width="1.8"/>
      <circle cx="21" cy="45" r="4.8" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
      <circle cx="43" cy="45" r="4.8" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
    `,
    'loco-classic': `
      <circle cx="32" cy="32" r="26" fill="#fee2e2" stroke="#b91c1c" stroke-width="2.5"/>
      <rect x="14" y="25" width="36" height="18" rx="5" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.4"/>
      <rect x="36" y="16" width="8" height="11" rx="2" fill="#334155"/>
      <circle cx="22" cy="45" r="5" fill="#fde047" stroke="#78350f" stroke-width="2"/>
      <circle cx="42" cy="45" r="5" fill="#fde047" stroke="#78350f" stroke-width="2"/>
    `,
    'loco-candy': `
      <circle cx="32" cy="32" r="26" fill="#fce7f3" stroke="#db2777" stroke-width="2.5"/>
      <rect x="14" y="25" width="36" height="18" rx="5" fill="#ec4899" stroke="#831843" stroke-width="2.4"/>
      <rect x="18" y="28" width="28" height="5" rx="2.5" fill="#67e8f9"/>
      <circle cx="22" cy="45" r="5" fill="#fde047" stroke="#831843" stroke-width="2"/>
      <circle cx="42" cy="45" r="5" fill="#fde047" stroke="#831843" stroke-width="2"/>
    `,
    'loco-royal': `
      <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#b45309" stroke-width="2.5"/>
      <rect x="14" y="26" width="36" height="18" rx="5" fill="#f59e0b" stroke="#78350f" stroke-width="2.4"/>
      <path d="M23 23 L21 14 L28 18 L32 11 L36 18 L43 14 L41 23 Z" fill="#fde047" stroke="#92400e" stroke-width="2"/>
      <circle cx="22" cy="46" r="5" fill="#fffbeb" stroke="#78350f" stroke-width="2"/>
      <circle cx="42" cy="46" r="5" fill="#fffbeb" stroke="#78350f" stroke-width="2"/>
    `,
    cake: `
      <circle cx="32" cy="32" r="26" fill="#fff1f2" stroke="#ec4899" stroke-width="2.5"/>
      <rect x="15" y="34" width="34" height="15" rx="5" fill="#f9a8d4" stroke="#9d174d" stroke-width="2.3"/>
      <rect x="20" y="24" width="24" height="12" rx="4" fill="#fffbeb" stroke="#b45309" stroke-width="2.2"/>
      <rect x="30" y="14" width="4" height="10" rx="1.5" fill="#38bdf8"/>
      <ellipse cx="32" cy="11.5" rx="3" ry="4.5" fill="#fde047" stroke="#f97316" stroke-width="1.4"/>
    `,
    superfire: `
      <circle cx="32" cy="32" r="26" fill="#312e81" stroke="#facc15" stroke-width="2.5"/>
      <g stroke-width="3.2" stroke-linecap="round">
        <line x1="32" y1="32" x2="32" y2="11" stroke="#fde047"/><line x1="32" y1="32" x2="50" y2="22" stroke="#fb7185"/>
        <line x1="32" y1="32" x2="48" y2="45" stroke="#38bdf8"/><line x1="32" y1="32" x2="16" y2="45" stroke="#34d399"/>
        <line x1="32" y1="32" x2="14" y2="22" stroke="#c084fc"/>
      </g>
      <circle cx="32" cy="32" r="6" fill="#fff"/>
    `,
    goldegg: `
      <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <path d="M32 11 C43 11 48 26 48 37 C48 47 41 53 32 53 C23 53 16 47 16 37 C16 26 21 11 32 11 Z" fill="#facc15" stroke="#92400e" stroke-width="2.6"/>
      <path d="M24 23 Q27 17 31 19" fill="none" stroke="#fffdf6" stroke-width="3" stroke-linecap="round"/>
      <polyline points="20,34 27,30 33,36 40,31 45,35" fill="none" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/>
    `,
    bubblefest: `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <circle cx="26" cy="34" r="13" fill="#bae6fd" stroke="#0284c7" stroke-width="2.3" opacity="0.88"/>
      <circle cx="42" cy="24" r="9.5" fill="#fbcfe8" stroke="#db2777" stroke-width="2.2" opacity="0.9"/>
      <circle cx="43" cy="43" r="6.5" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <path d="M20 27 Q23 23 27 25" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="39" cy="20" r="2.2" fill="#fff"/>
    `,
    balloons: `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.5"/>
      <ellipse cx="22" cy="26" rx="9" ry="11" fill="#f43f5e" stroke="#881337" stroke-width="2.2"/>
      <ellipse cx="42" cy="24" rx="9" ry="11" fill="#facc15" stroke="#92400e" stroke-width="2.2"/>
      <ellipse cx="32" cy="20" rx="10" ry="12" fill="#a855f7" stroke="#581c87" stroke-width="2.3"/>
      <path d="M22 37 Q24 44 26 51 M32 32 Q32 42 32 52 M42 35 Q40 43 38 51" fill="none" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>
    `,
    rockfest: `
      <circle cx="32" cy="32" r="26" fill="#fae8ff" stroke="#a855f7" stroke-width="2.5"/>
      <line x1="25" y1="39" x2="46" y2="18" stroke="#78350f" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="23" cy="41" r="10.5" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.4"/>
      <circle cx="23" cy="41" r="4" fill="#fde047" stroke="#78350f" stroke-width="1.6"/>
      <polygon points="44,12 52,16 48,22 42,18" fill="#facc15" stroke="#92400e" stroke-width="1.8"/>
      <path d="M16 17 L16 25 M24 14 L24 22 M16 17 L24 14" stroke="#9333ea" stroke-width="2.4" stroke-linecap="round"/>
    `,
    airdrop: `
      <circle cx="32" cy="32" r="26" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
      <path d="M14 25 A18 14 0 0 1 50 25 Z" fill="#f97316" stroke="#7c2d12" stroke-width="2.3"/>
      <path d="M24 25 A8 14 0 0 1 40 25 Z" fill="#fde047"/>
      <line x1="17" y1="25" x2="25" y2="38" stroke="#475569" stroke-width="1.8"/>
      <line x1="47" y1="25" x2="39" y2="38" stroke="#475569" stroke-width="1.8"/>
      <rect x="22" y="36" width="20" height="16" rx="4" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.2"/>
      <rect x="30" y="36" width="4" height="16" fill="#fde047"/><rect x="22" y="42" width="20" height="4" fill="#fde047"/>
    `,
    lanterns: `
      <circle cx="32" cy="32" r="26" fill="#1e1b4b" stroke="#facc15" stroke-width="2.5"/>
      <path d="M12 45 Q22 41 32 45 Q42 49 52 45" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M16 40 Q22 24 32 34 Q42 24 48 40 Z" fill="#f472b6" stroke="#9d174d" stroke-width="2.2"/>
      <path d="M22 40 Q32 16 42 40 Z" fill="#fde047" stroke="#b45309" stroke-width="2.2"/>
      <circle cx="32" cy="31" r="4.5" fill="#fffdf6"/>
    `,
    parade: `
      <circle cx="32" cy="32" r="26" fill="#451a03" stroke="#fde047" stroke-width="2.5"/>
      <path d="M14 42 L11 22 L23 30 L32 14 L41 30 L53 22 L50 42 Z" fill="#facc15" stroke="#92400e" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="14" y="42" width="36" height="7" rx="3" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
      <circle cx="32" cy="29" r="3.6" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.4"/>
      <circle cx="20" cy="35" r="2.6" fill="#38bdf8"/><circle cx="44" cy="35" r="2.6" fill="#38bdf8"/>
    `,
    wand: `
      <circle cx="32" cy="32" r="26" fill="#312e81" stroke="#c084fc" stroke-width="2.5"/>
      <line x1="15" y1="49" x2="36" y2="28" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round"/>
      <polygon points="41,11 44,19 53,20 46,25 48,34 41,29 34,34 36,25 29,20 38,19" fill="#fde047" stroke="#b45309" stroke-width="2"/>
      <circle cx="20" cy="20" r="2.6" fill="#38bdf8"/><circle cx="48" cy="43" r="2.4" fill="#f472b6"/>
    `,
    'ferry-1': `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/>
      <polygon points="12,38 52,38 46,49 18,49" fill="#f59e0b" stroke="#78350f" stroke-width="2.4"/>
      <polygon points="31,13 31,36 16,36" fill="#fffbeb" stroke="#78350f" stroke-width="2"/>
      <polygon points="34,17 34,36 48,36" fill="#fde047" stroke="#78350f" stroke-width="2"/>
    `,
    'ferry-2': `
      <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#2563eb" stroke-width="2.5"/>
      <polygon points="10,40 54,40 48,49 16,49" fill="#f8fafc" stroke="#1e3a8a" stroke-width="2.4"/>
      <polygon points="18,40 26,26 46,26 42,40" fill="#ec4899" stroke="#831843" stroke-width="2.2"/>
      <rect x="27" y="30" width="13" height="5" rx="2" fill="#67e8f9"/>
      <path d="M12 52 Q24 48 36 52 Q46 55 54 51" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
    `,
    'car-1': `
      <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
      <path d="M10 38 L15 28 L31 24 L45 29 L54 35 L52 43 L12 43 Z" fill="#f59e0b" stroke="#78350f" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="22,28 31,25 40,29 22,30" fill="#bae6fd" stroke="#0c4a6e" stroke-width="1.6"/>
      <rect x="16" y="34" width="32" height="3.5" rx="1.5" fill="#fef08a"/>
      <circle cx="20" cy="44" r="5.5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>
      <circle cx="44" cy="44" r="5.5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>
    `,
    'car-2': `
      <circle cx="32" cy="32" r="26" fill="#fdf2f8" stroke="#db2777" stroke-width="2.5"/>
      <rect x="11" y="18" width="42" height="25" rx="6" fill="#ec4899" stroke="#831843" stroke-width="2.4"/>
      <rect x="13" y="29" width="38" height="4" fill="#fde047"/>
      <rect x="15" y="21" width="9" height="6.5" rx="2" fill="#bae6fd"/><rect x="27" y="21" width="9" height="6.5" rx="2" fill="#bae6fd"/><rect x="39" y="21" width="10" height="6.5" rx="2" fill="#bae6fd"/>
      <rect x="15" y="34" width="9" height="6" rx="2" fill="#e0f2fe"/><rect x="27" y="34" width="9" height="6" rx="2" fill="#e0f2fe"/>
      <circle cx="20" cy="45" r="5.2" fill="#1e293b" stroke="#fde047" stroke-width="2"/>
      <circle cx="44" cy="45" r="5.2" fill="#1e293b" stroke="#fde047" stroke-width="2"/>
    `,
    'heli-1': `
      <circle cx="32" cy="32" r="26" fill="#fef9c3" stroke="#ca8a04" stroke-width="2.5"/>
      <line x1="12" y1="18" x2="52" y2="18" stroke="#78350f" stroke-width="3.6" stroke-linecap="round"/>
      <line x1="32" y1="18" x2="32" y2="25" stroke="#78350f" stroke-width="3"/>
      <path d="M18 35 C18 25 28 24 38 25 C46 26 48 33 46 39 L20 39 Z" fill="#f59e0b" stroke="#78350f" stroke-width="2.4"/>
      <path d="M32 26 C40 26 44 29 44 35 L32 35 Z" fill="#bae6fd" stroke="#0c4a6e" stroke-width="1.8"/>
      <line x1="19" y1="32" x2="9" y2="29" stroke="#b45309" stroke-width="4" stroke-linecap="round"/>
      <circle cx="9" cy="29" r="3.5" fill="#fde047" stroke="#78350f" stroke-width="1.6"/>
      <line x1="18" y1="45" x2="46" y2="45" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
      <line x1="25" y1="39" x2="24" y2="45" stroke="#78350f" stroke-width="2.4"/><line x1="39" y1="39" x2="40" y2="45" stroke="#78350f" stroke-width="2.4"/>
    `,
    'heli-2': `
      <circle cx="32" cy="32" r="26" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/>
      <path d="M22 30 A10 10 0 0 1 42 30 Z" fill="#bae6fd" stroke="#38bdf8" stroke-width="2.2"/>
      <ellipse cx="32" cy="34" rx="22" ry="8.5" fill="#c084fc" stroke="#fde047" stroke-width="2.5"/>
      <circle cx="19" cy="34" r="2.6" fill="#fde047"/><circle cx="32" cy="36" r="3" fill="#38bdf8"/><circle cx="45" cy="34" r="2.6" fill="#f472b6"/>
      <polygon points="24,42 40,42 45,52 19,52" fill="#38bdf8" opacity="0.45"/>
    `,

    // ================= 🌤️ 10 种梦幻天气图标 =================
    'weather-sunny': `<circle cx="32" cy="32" r="26" fill="#fef9c3" stroke="#eab308" stroke-width="2.5"/><circle cx="32" cy="32" r="12" fill="#facc15" stroke="#b45309" stroke-width="2.4"/><g stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"><line x1="32" y1="10" x2="32" y2="15"/><line x1="32" y1="49" x2="32" y2="54"/><line x1="10" y1="32" x2="15" y2="32"/><line x1="49" y1="32" x2="54" y2="32"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="44" y1="44" x2="48" y2="48"/><line x1="48" y1="16" x2="44" y2="20"/><line x1="20" y1="44" x2="16" y2="48"/></g>`,
    'weather-sakura': `<circle cx="32" cy="32" r="26" fill="#fff1f2" stroke="#f472b6" stroke-width="2.5"/><g fill="#f9a8d4" stroke="#db2777" stroke-width="2"><circle cx="32" cy="20" r="8"/><circle cx="43" cy="29" r="8"/><circle cx="39" cy="42" r="8"/><circle cx="25" cy="42" r="8"/><circle cx="21" cy="29" r="8"/></g><circle cx="32" cy="32" r="6" fill="#fde047"/>`,
    'weather-snow': `<circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/><g stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"><line x1="32" y1="12" x2="32" y2="52"/><line x1="14" y1="22" x2="50" y2="42"/><line x1="50" y1="22" x2="14" y2="42"/></g><circle cx="32" cy="32" r="6" fill="#fff" stroke="#0284c7" stroke-width="2.5"/>`,
    'weather-rain': `<circle cx="32" cy="32" r="26" fill="#dbeafe" stroke="#2563eb" stroke-width="2.5"/><path d="M18 35 A9 9 0 0 1 25 18 A11 11 0 0 1 45 21 A8 8 0 0 1 46 35 Z" fill="#fff" stroke="#3b82f6" stroke-width="2.4"/><g stroke="#0284c7" stroke-width="3" stroke-linecap="round"><line x1="22" y1="41" x2="19" y2="49"/><line x1="32" y1="41" x2="29" y2="49"/><line x1="42" y1="41" x2="39" y2="49"/></g>`,
    'weather-rainbow': `<circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.5"/><path d="M13 43 A19 19 0 0 1 51 43" fill="none" stroke="#ef4444" stroke-width="4.5"/><path d="M18 43 A14 14 0 0 1 46 43" fill="none" stroke="#facc15" stroke-width="4.5"/><path d="M23 43 A9 9 0 0 1 41 43" fill="none" stroke="#22c55e" stroke-width="4.5"/>`,
    'weather-firefly': `<circle cx="32" cy="32" r="26" fill="#1e1b4b" stroke="#fde047" stroke-width="2.5"/><path d="M36 14 A14 14 0 1 0 48 39 A11 11 0 1 1 36 14 Z" fill="#fde047"/><circle cx="20" cy="24" r="3" fill="#bef264"/><circle cx="44" cy="22" r="2.5" fill="#bef264"/><circle cx="40" cy="46" r="3" fill="#fde047"/>`,
    'weather-maple': `<circle cx="32" cy="32" r="26" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5"/><polygon points="32,12 37,24 49,21 41,32 48,40 36,39 32,48 28,39 16,40 23,32 15,21 27,24" fill="#ea580c" stroke="#7c2d12" stroke-width="2.2" stroke-linejoin="round"/><line x1="32" y1="44" x2="32" y2="54" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>`,
    'weather-meteor': `<circle cx="32" cy="32" r="26" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5"/><line x1="15" y1="47" x2="40" y2="22" stroke="#fde047" stroke-width="5" stroke-linecap="round"/><line x1="15" y1="47" x2="36" y2="26" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/><polygon points="44,12 46,18 52,19 47,23 48,29 44,25 39,29 40,23 36,19 42,18" fill="#fde047"/>`,
    'weather-butterfly': `<circle cx="32" cy="32" r="26" fill="#fdf4ff" stroke="#c026d3" stroke-width="2.5"/><ellipse cx="22" cy="27" rx="10" ry="8" fill="#f472b6" stroke="#831843" stroke-width="2" transform="rotate(-20 22 27)"/><ellipse cx="42" cy="27" rx="10" ry="8" fill="#f472b6" stroke="#831843" stroke-width="2" transform="rotate(20 42 27)"/><ellipse cx="23" cy="39" rx="7" ry="6" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/><ellipse cx="41" cy="39" rx="7" ry="6" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/><rect x="30" y="21" width="4" height="22" rx="2" fill="#451a03"/>`,
    'weather-confetti': `<circle cx="32" cy="32" r="26" fill="#fef2f2" stroke="#ef4444" stroke-width="2.5"/><rect x="20" y="20" width="24" height="24" rx="10" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.4"/><rect x="25" y="15" width="14" height="6" rx="2" fill="#fde047" stroke="#78350f" stroke-width="1.8"/><rect x="25" y="43" width="14" height="6" rx="2" fill="#fde047" stroke="#78350f" stroke-width="1.8"/><line x1="32" y1="49" x2="32" y2="55" stroke="#f59e0b" stroke-width="3"/>`,
  };

  function gameIconHtml(id, fallback = '', size = 46, cls = '') {
    const svg = ICONS[id];
    if (svg) return wrap(svg, size, cls);
    return `<span class="decor-ico">${fallback}</span>`;
  }

  function hasGameIcon(id) {
    return Object.prototype.hasOwnProperty.call(ICONS, id);
  }

  root.GAME_ICONS = ICONS;
  root.gameIconHtml = gameIconHtml;
  root.hasGameIcon = hasGameIcon;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GAME_ICONS: ICONS, gameIconHtml, hasGameIcon };
  }
})(typeof window !== 'undefined' ? window : globalThis);
