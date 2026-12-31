const storageKey = 'toy_island_v2_save';
const hiddenInGrass = () => grass.some(([x, y]) => Math.abs(p.x - x - 32) < 48 && Math.abs(p.y - y) < 23);

let save = {
  n: 1,
  cash: 150, // 启动资金 1元5角
  pal: -1,
  friends: [],
  rescued: [],     // 当前坐在坦克/拖车上的小动物 [{ icon, name }]
  parkAnimals: [], // 已放回基地乐园安家的小动物 [{ icon, name, lv, exp, stars }]
  codexCounts: {}, // 图鉴累计救回统计 { '🐰': 3, ... }
  poemIdx: 0,      // 小学生必背 75 首古诗进度序号
  bank: { principal: 0, interest: 0 },            // 🏦 金币银行存钱罐
  greenhouse: { plantId: null, stage: 0, harvested: 0 }, // 🌱 魔法温室种植进度
  decors: [],      // 🌸 已购买的大岛场景装饰 id 列表
  ownedHats: [],   // 🎀 已解锁的小动物装扮帽 id 列表
  seeds: [],       // 🌱 战场捡回的神秘植物种子 id 列表
  plantCounts: {}, // 🌻 温室累计收获每种植物的数量 { sunflower: 2, ... }
  gems: {},        // 💎 战场搜藏的 8 种科普宝石数量 { ruby: 1, diamond: 1, ... }
  skin: 0,         // 坦克涂装皮肤 id
  sound: true,
  homes: [],
  names: {},
  wins: 0,
  ammo: { ...INITIAL_AMMO },
  giftedShells: [],
};
let canSave = true;
try {
  const loaded = JSON.parse(localStorage.getItem(storageKey) || '{}');
  Object.assign(save, loaded);
  if (!save.ammo || typeof save.ammo !== 'object') save.ammo = { ...INITIAL_AMMO };
  if (!Array.isArray(save.giftedShells)) save.giftedShells = [];
  if (!Array.isArray(save.rescued)) save.rescued = [];
  if (!Array.isArray(save.parkAnimals)) save.parkAnimals = [];
} catch {
  canSave = false;
}

function store() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(save));
  } catch {
    canSave = false;
  }
}

let ready = false;
let markers = [];
let toastUntil = 0;
let perkTime = 0;
let repairTime = 10;
let completed = false;

const keys = new Set();
const stick = point(0, 0);
const panel = $('panel');
const offer = $('offer');
const rack = $('rack');
let padId = null;

const steer = () => point(
  stick.x + keys.has('ArrowRight') + keys.has('d') - keys.has('a') - keys.has('ArrowLeft'),
  stick.y + keys.has('s') + keys.has('ArrowDown') - keys.has('w') - keys.has('ArrowUp'),
);

function unlock() {
  AUDIO.unlock();
  if (!ready) {
    ready = true;
    $('fire').firstElementChild.removeAttribute('data-ga-prompt');
    // 若开局即处于第 1 波古诗护盾石柱，直接播护盾与古诗朗读，避免旧欢迎语覆盖！
    if (poemStage && poemStage.mode === 'pillar' && poemStage.poem) {
      AUDIO.speakPoem(poemStage.poem, 'v-poem-pillar-in');
    } else if (typeof isPinyinMode === 'function' && isPinyinMode()) {
      AUDIO.playVoice('v-py-wave', { force: true });
    } else {
      AUDIO.playVoice(info?.scene?.id === 'xmas' ? 'v-xmas-welcome' : 'v-welcome', { force: true });
    }
  }
}

function notify(s) {
  $('toast').textContent = s;
  toastUntil = t + 2.1;
}

function resetControls() {
  padId = null;
  stick.x = stick.y = 0;
  keys.clear();
  $('pad').firstElementChild.style.transform = '';
  $('fire').classList.remove('held');
}

function drag(e) {
  if (e.pointerId !== padId) return;
  const b = $('pad').getBoundingClientRect();
  const x = e.clientX - b.left - b.width / 2;
  const y = e.clientY - b.top - b.height / 2;
  const r = b.width * 0.32;
  const d = Math.max(r, Math.hypot(x, y));
  stick.x = x / d;
  stick.y = y / d;
  $('pad').firstElementChild.style.transform = `translate(${r * x / d}px,${r * y / d}px)`;
}

function renderRack() {
  if (!rack || !info) return;
  rack.replaceChildren();
  if (typeof isPinyinMode === 'function' && isPinyinMode()) {
    rack.classList.add('pinyin-rack');
    ['sm', 'ym', 'zt'].forEach((key, idx) => {
      const spec = PINYIN_SHELLS[key];
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.py = key;
      b.className = 'shell-btn py-shell-btn'
        + (selectedPinyinShell === key ? ' active' : '')
        + (pinyinHintKey === key ? ' hint-glow' : '');
      b.setAttribute('aria-label', `${spec.name}，免费无限`);

      const keyTag = document.createElement('span');
      keyTag.className = 'shell-key';
      keyTag.textContent = String(idx + 1);

      const orb = document.createElement('span');
      orb.className = 'shell-orb py-shell-orb';
      orb.style.background = spec.bg;
      orb.style.borderColor = spec.border;
      orb.textContent = spec.short;

      const stockTag = document.createElement('span');
      stockTag.className = 'shell-stock';
      stockTag.textContent = pinyinHintKey === key ? '👇 选我!' : '∞ 免费';

      b.append(keyTag, orb, stockTag);
      b.onclick = () => {
        unlock();
        selectPinyinShell(key);
      };
      rack.append(b);
    });
    updateCooldownUi();
    return;
  }
  rack.classList.remove('pinyin-rack');
  info.deck.forEach((power, idx) => {
    const spec = SHELL_TYPES[power];
    const stock = getStock(power);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.power = String(power);
    b.className = 'shell-btn' + (selectedShell === power ? ' active' : '') + (stock <= 0 ? ' empty' : '');
    b.setAttribute('aria-label', `${spec.name}，数值${power}，剩余${spec.free ? '无限' : stock + '发'}`);

    const keyTag = document.createElement('span');
    keyTag.className = 'shell-key';
    keyTag.textContent = String(idx + 1);

    const orb = document.createElement('span');
    orb.className = 'shell-orb';
    orb.style.background = spec.color;
    orb.textContent = `+${power}`;

    const stockTag = document.createElement('span');
    stockTag.className = 'shell-stock';
    stockTag.textContent = spec.free ? '∞ 免费' : stock > 0 ? `×${stock}发` : '🛒 去买';

    const cdMask = document.createElement('span');
    cdMask.className = 'cd-mask';

    b.append(keyTag, orb, stockTag, cdMask);
    b.onclick = () => {
      unlock();
      selectShell(power);
    };
    rack.append(b);
  });

  updateCooldownUi();
}

function updateCooldownUi() {
  const fireBtn = $('fire');
  const fireVal = $('fire-val');
  if (typeof isPinyinMode === 'function' && isPinyinMode()) {
    if (fireBtn) fireBtn.classList.remove('cooling');
    if (fireVal) fireVal.textContent = PINYIN_SHELLS[selectedPinyinShell]?.short || '拼音炮';
    return;
  }
  const oneBtn = rack?.querySelector('[data-power="1"]');
  const cdTotal = shellCooldown(1);
  if (oneBtn) {
    const cooling = oneCd > 0.02;
    oneBtn.classList.toggle('cooling', cooling);
    const mask = oneBtn.querySelector('.cd-mask');
    const stockTag = oneBtn.querySelector('.shell-stock');
    if (mask) mask.style.height = cooling ? `${Math.min(100, (oneCd / cdTotal) * 100)}%` : '0%';
    if (stockTag) stockTag.textContent = cooling ? `⏳ ${oneCd.toFixed(1)}s` : '∞ 免费';
  }
  const blockedByOneCd = selectedShell === 1 && oneCd > 0.02;
  if (fireBtn) fireBtn.classList.toggle('cooling', blockedByOneCd);
  if (fireVal) fireVal.textContent = blockedByOneCd ? `⏳ ${oneCd.toFixed(1)}s` : `+${selectedShell}`;
}

function bindControls() {
  const pad = $('pad');
  const fire = $('fire');

  // 彻底阻止 iPad Safari 双击缩放、焦点滚屏与双指缩放导致整屏偏移
  const blockZoom = (el) => {
    if (!el) return;
    el.addEventListener('touchstart', (e) => { if (!panel.open) e.preventDefault(); }, { passive: false });
    el.addEventListener('dblclick', (e) => e.preventDefault());
  };
  blockZoom(pad);
  blockZoom(fire);
  blockZoom(canvas);
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

  const releasePad = (e) => {
    if (e.pointerId === padId) {
      padId = null;
      stick.x = stick.y = 0;
      pad.firstElementChild.style.transform = '';
    }
  };
  pad.onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    padId = e.pointerId;
    try { pad.setPointerCapture(padId); } catch {}
    drag(e);
  };
  pad.onpointermove = drag;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = releasePad;
  window.addEventListener('pointerup', releasePad);
  window.addEventListener('pointercancel', releasePad);

  fire.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    fire.blur();
    fire.classList.add('held');
    pressFire();
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  };
  fire.onpointerup = fire.onpointercancel = fire.onpointerleave = () => {
    fire.classList.remove('held');
  };
  fire.onclick = (e) => {
    if (!e.detail && !e.pointerType) pressFire();
  };

  canvas.onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    if (sonicGate && !sonicGate.done) return;
    const pos = point(e.clientX / cam.s + cam.x, e.clientY / cam.s + cam.y);
    const pyMode = typeof isPinyinMode === 'function' && isPinyinMode();
    const picked = poemStage
      ? pickPoemTargetAtPoint(pos)
      : pickEnemyAtPoint(pyMode ? enemies.filter((o) => o.hp > 0 && o.pinyin) : enemies, pos);
    if (!picked) return;
    if (picked === focusTarget) {
      // 再点一下已锁定的目标（敌车或古诗汉字靶），直接开炮！
      pressFire();
    } else {
      focusTarget = picked;
      aim();
      AUDIO.playSfx('sfx-select', 0.65);
      // 仅对常规数字凑血敌车播放「凑满数字」语音，拼音战车 / 护盾敌车绝不误报！
      if (!poemStage && !picked.pinyin && !picked.bossShield && !picked.poemShielded) {
        AUDIO.playVoice('v-target-lock', { cooldownMs: 12000 });
      }
      fx.push({ x: picked.x, y: picked.y, ring: true, color: '#ffdf49', life: 0.36, maxLife: 0.36, a: 0, v: 0 });
      label(picked, poemStage ? `瞄准「${picked.char}」` : picked.pinyin ? `瞄准「${picked.pinyin.text}」` : '锁定!', '#ffdf49');
      hud();
    }
  };

  // 📣 关底声波终结技按钮绑定（开始麦克风声波检测 / 重听范读 / 静音兜底发声波）
  const sonicMicBtn = $('sonic-mic-btn');
  if (sonicMicBtn) {
    sonicMicBtn.onclick = () => {
      unlock();
      startSonicMic();
    };
  }
  const sonicPeekBtn = $('sonic-peek-btn');
  if (sonicPeekBtn) {
    sonicPeekBtn.onclick = () => {
      unlock();
      if (sonicGate && !sonicGate.done) {
        sonicGate.peekUntil = t + 2.6;
        hud();
      }
    };
  }
  const sonicListenBtn = $('sonic-listen-btn');
  if (sonicListenBtn) {
    sonicListenBtn.onclick = () => {
      unlock();
      if (sonicGate?.poem) AUDIO.speakPoem(sonicGate.poem);
    };
  }
  const sonicBlastBtn = $('sonic-blast-btn');
  if (sonicBlastBtn) {
    sonicBlastBtn.onclick = () => {
      unlock();
      emitSonicWave(25, true, '♪', true);
      hud();
    };
  }

  // 古诗卷轴：重听朗读 + 👀 偷看 3 秒诗句（零卡关！）
  const replayBtn = $('poem-replay-btn');
  if (replayBtn) {
    replayBtn.onclick = (e) => {
      e.stopPropagation();
      unlock();
      if (poemStage?.poem) AUDIO.speakPoem(poemStage.poem);
    };
  }
  const peekBtn = $('poem-peek-btn');
  if (peekBtn) {
    peekBtn.onclick = (e) => {
      e.stopPropagation();
      unlock();
      if (poemStage && !poemStage.done) {
        poemStage.peekUntil = t + 3.2;
        AUDIO.playSfx('sfx-select', 0.6);
        AUDIO.speakPoem(poemStage.poem);
        hud();
      }
    };
  }

  // 点击顶部方位呼救提示条可重听真人呼救语音
  $('hint').style.pointerEvents = 'auto';
  $('hint').onclick = () => {
    if (rescueMission?.dir?.voice) {
      AUDIO.playVoice(rescueMission.dir.voice, { force: true });
    } else if (gateOpen) {
      AUDIO.playVoice('v-gate-open', { force: true });
    }
  };

  window.onkeydown = (e) => {
    if (panel.open) return;
    if (e.key === 'p' || e.key === 'Escape') {
      e.preventDefault();
      pauseGame();
      return;
    }
    if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (typeof isPinyinMode === 'function' && isPinyinMode()) {
        const pyKeys = ['sm', 'ym', 'zt'];
        if (pyKeys[idx]) {
          e.preventDefault();
          unlock();
          selectPinyinShell(pyKeys[idx]);
        }
        return;
      }
      if (info.deck[idx] !== undefined) {
        e.preventDefault();
        unlock();
        selectShell(info.deck[idx]);
      }
      return;
    }
    if (e.key === ' ' && document.activeElement.tagName === 'BUTTON' && document.activeElement !== fire) return;
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].includes(e.key)) {
      e.preventDefault();
      if (e.key === ' ') {
        if (e.repeat) return;
        pressFire();
      } else {
        unlock();
      }
      keys.add(e.key);
    }
  };
  window.onkeyup = (e) => keys.delete(e.key);
  window.onblur = () => {
    resetControls();
    AUDIO.setEngineMoving(false);
    if (ready && !panel.open) pauseGame();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) window.onblur();
  };

  $('pause').onclick = pauseGame;
  $('wallet').onclick = () => shop();
  $('crew').onclick = () => BASE_PARK.open(resume);
  $('snd').onclick = () => {
    save.sound = !save.sound;
    store();
    if (save.sound) {
      AUDIO.unlock();
      AUDIO.syncBgm();
      AUDIO.playSfx('sfx-coin', 0.8);
      notify('🔊 声音已开启');
    } else {
      AUDIO.stopVoice();
      AUDIO.syncBgm();
      AUDIO.setEngineMoving(false);
      notify('🔇 已静音');
    }
    hud();
  };
  panel.oncancel = (e) => {
    e.preventDefault();
    if (completed) victory();
    else resume();
  };
}

function repair(n) {
  const old = p.hp;
  const maxHp = p.maxHp || playerMaxHp(save.tankUpgrades);
  p.hp = heal(old, n, maxHp);
  if (p.hp > old) label(p, `+${p.hp - old} 血`, '#83ffc6');
}

function setupMission() {
  markers = [];
  perkTime = 0;
  repairTime = 10;
  toastUntil = 0;
  offer.replaceChildren();
  $('toast').textContent = '';
}

function spawnBillBurst(origin, fen) {
  const bills = splitToBills(fen).slice(0, 6);
  bills.forEach((bill, idx) => {
    const a = -Math.PI / 2 + (idx - (bills.length - 1) / 2) * 0.45;
    fx.push({ x: origin.x, y: origin.y - 16, bill, a, v: 95 + idx * 12, life: 1.4 });
  });
}

function onAnimalBoarded(animal) {
  save.rescued.push({ icon: animal.icon, name: animal.name });
  store();
  p.cheer = 0.65;
  burst(p, '#ffdf49', 18);
  AUDIO.playSfx('sfx-select', 0.8);
  label(p, `${animal.icon} 上车啦！共${save.rescued.length}只`, '#ffdf49');
  const crewBtn = $('crew');
  if (crewBtn) {
    crewBtn.classList.remove('pop');
    void crewBtn.offsetWidth;
    crewBtn.classList.add('pop');
  }
  hud();
}

function inspectTent(m) {
  if (m.done || m.checked) return;

  if (!m.correct) {
    m.checked = true;
    burst(m, '#cbd5e1', 12);
    AUDIO.playSfx('sfx-bounce', 0.72);
    label(m, '空的', '#ffd166');
    if (rescueMission) {
      rescueMission.misses++;
      rescueMission.reward = rescueRewardAfterMisses(rescueMission.baseReward, rescueMission.misses);
      if (rescueMission.misses === 1) {
        AUDIO.playVoiceSequence(['v-tent-empty', rescueMission.dir.voice], { force: true });
        notify(`⛺ 空的 · 去【${rescueMission.dir.label}】`);
      } else if (rescueMission.misses === 2) {
        AUDIO.playVoiceSequence(['v-wrong-half', rescueMission.dir.voice], { force: true });
        notify(`⚠️ 找错2次！奖金减半 → ${money(rescueMission.reward)}`);
      } else {
        AUDIO.playVoiceSequence(['v-wrong-zero', rescueMission.dir.voice], { force: true });
        notify('💔 找错3次！奖金归零，跟光圈去救吧！');
      }
    } else {
      AUDIO.playVoice('v-tent-empty', { force: true });
    }
    return;
  }

  // 找对正确方位的营地：彩色礼花爆开 + 真钱飞出（若有奖金）+ 小动物欢呼跃入坦克座舱！
  const mission = rescueMission;
  rescueMission = null;
  markers.forEach((x) => { x.done = true; });

  save.cash += mission.reward;
  if (mission.isPartner && mission.partnerId >= 0) {
    save.pal = mission.partnerId;
    if (!save.friends.includes(mission.partnerId)) save.friends.push(mission.partnerId);
    p.shield = save.homes.includes(1) ? 10 : 5;
  }
  store();

  ['#ff6b6b', '#ffce44', '#60efff', '#7dff8a', '#c56cf0'].forEach((col) => burst(m, col, 8));
  fx.push({ x: m.x, y: m.y, ring: true, color: '#ffdf49', life: 0.6, maxLife: 0.6, a: 0, v: 0 });
  if (mission.reward > 0) spawnBillBurst(m, mission.reward);
  rescueAnims.push({ animal: mission.animal, sx: m.x, sy: m.y, age: 0, dur: 1.35, landed: false });

  AUDIO.playSfx('sfx-coin', 0.9);
  AUDIO.playVoice(rand(['v-rescue-1', 'v-rescue-2']), { force: true });
  label(m, mission.reward > 0 ? `${mission.animal.icon} +${money(mission.reward)}` : `${mission.animal.icon} 得救啦！`, '#ffdf49');
  notify(mission.reward > 0 ? `🎉 ${mission.animal.icon} +${money(mission.reward)}` : `🎉 ${mission.animal.icon} 安全救出（下次别找错拿奖金）`);

  if (wave < 3) {
    countdown = 4.6;
    offerPerks();
  } else {
    clearTime = 1.6;
  }
}

function missionStep(dt) {
  for (const d of drops) {
    d.age += dt;
    const gap = dist(p, d);
    if (gap < 130 + has(1) * 200 + (save.pal === 1 ? 220 : 0) + (save.tankFront === 'unicorn' || save.tankTopper === 'unicorn' ? 120 : 0) || (d.cash && (d.age > 2.2 || clearTime))) {
      Object.assign(d, shift(d, angle(d, p), Math.min(gap, dt * 560)));
    }
    if (gap < 36) {
      d.done = true;
      if (d.kit) {
        repair(d.kit);
        AUDIO.playSfx('sfx-select', 0.65);
      } else if (d.seed) {
        if (!Array.isArray(save.seeds)) save.seeds = [];
        if (!save.seeds.includes(d.seed.id)) save.seeds.push(d.seed.id);
        store();
        AUDIO.playSfx('sfx-coin', 0.85);
        AUDIO.playVoice('v-drop-seed', { force: true });
        label(p, `🌱 ${d.seed.name}种子!`, '#86efac');
        notify(`🌱 捡到【${d.seed.name}】种子！回魔法温室种下吧`);
      } else if (d.gem) {
        if (!save.gems || typeof save.gems !== 'object') save.gems = {};
        save.gems[d.gem.id] = (save.gems[d.gem.id] || 0) + 1;
        store();
        AUDIO.playSfx('sfx-coin', 0.9);
        AUDIO.playVoice('v-drop-gem', { force: true });
        label(p, `${d.gem.icon} ${d.gem.name}!`, '#fde047');
        notify(`${d.gem.icon} 搜藏到【${d.gem.name}】！回乐园大百科看看`);
      } else {
        save.cash += d.cash;
        store();
        AUDIO.playSfx('sfx-coin', 0.72);
        label(p, '+' + money(d.cash), '#ffdf49');
      }
    }
  }
  drops = drops.filter((d) => !d.done);

  for (const m of markers) {
    if (!m.done && m.tent && dist(p, m) < 58) inspectTent(m);
  }

  if (t > repairTime) {
    if (save.pal === 2 || save.homes.includes(2)) repair(10);
    repairTime = t + 10;
  }
  if (t > toastUntil) $('toast').textContent = '';
  if (perkTime && t > perkTime) offer.firstElementChild?.click();
}

function missionHint() {
  if (gateOpen) {
    return '🏰 右侧石拱门开了！开坦克冲进去过关！';
  }
  if (rescueMission) {
    return `${rescueMission.animal.icon} ${rescueMission.dir.label}（奖 ${money(rescueMission.reward)}）· 点我重听`;
  }
  return '';
}

function formatTimer(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

// 📣 双引擎盲背引擎：Web Speech API 实时识字翻牌 + 纯本地 Web Audio 麦克风实时声波驱动巨型特效！
let sonicMicStream = null;
let sonicMicCtx = null;
let sonicMicAnalyser = null;
let sonicMicBuf = null;
let sonicSpeechRec = null;

function stopSonicMic() {
  if (sonicSpeechRec) {
    try { sonicSpeechRec.onend = null; sonicSpeechRec.stop(); } catch {}
    sonicSpeechRec = null;
  }
  if (sonicMicStream) {
    try { sonicMicStream.getTracks().forEach((tr) => tr.stop()); } catch {}
    sonicMicStream = null;
  }
  if (sonicMicCtx) {
    try { sonicMicCtx.close(); } catch {}
    sonicMicCtx = null;
  }
  sonicMicAnalyser = null;
  sonicMicBuf = null;
  if (sonicGate && sonicGate.micState === 'listening') sonicGate.micState = 'idle';
}

function startSonicSpeechRec() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || !sonicGate || sonicGate.done) return;
  try {
    const rec = new SR();
    rec.lang = 'zh-CN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      if (!sonicGate || sonicGate.done) return;
      let latest = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        latest += ev.results[i][0]?.transcript || '';
      }
      if (latest) applySonicSpeechTranscript(latest);
    };
    rec.onerror = () => {};
    rec.onend = () => {
      if (sonicGate && !sonicGate.done && sonicGate.micState === 'listening') {
        try { rec.start(); } catch {}
      }
    };
    rec.start();
    sonicSpeechRec = rec;
  } catch {}
}

async function startSonicMic() {
  if (!sonicGate || sonicGate.done) return;
  if (sonicGate.micState === 'listening') return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    sonicGate.micState = 'denied';
    notify('🔇 当前设备未开放麦克风，直接点「静音·点我发声波」也能震碎石门！');
    hud();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!sonicGate || sonicGate.done) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    if (ac.state === 'suspended') await ac.resume();
    const src = ac.createMediaStreamSource(stream);
    const analyser = ac.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    sonicMicStream = stream;
    sonicMicCtx = ac;
    sonicMicAnalyser = analyser;
    sonicMicBuf = new Uint8Array(analyser.fftSize);
    sonicGate.micState = 'listening';
    startSonicSpeechRec();
    notify('🎤 麦克风已就绪！大声背出这首古诗，背出一句翻牌亮金发巨型声波！');
    hud();
  } catch {
    if (sonicGate) sonicGate.micState = 'denied';
    notify('🔇 未开启麦克风权限，点「静音·点我发声波」同样爽快破门！');
    hud();
  }
}

function sampleSonicMicLevel() {
  if (!sonicMicAnalyser || !sonicMicBuf) return 0;
  sonicMicAnalyser.getByteTimeDomainData(sonicMicBuf);
  let sum = 0;
  for (let i = 0; i < sonicMicBuf.length; i++) {
    const v = (sonicMicBuf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / sonicMicBuf.length);
}

function renderSonicBar() {
  const el = $('sonic-bar');
  if (!el) return;
  if (!sonicGate || sonicGate.done) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const sg = sonicGate;
  const pct = Math.round(clamp(sg.energy || 0, 0, 100));
  const peeking = (sg.peekUntil || 0) > t;
  $('sonic-title').textContent = `📣 盲背《${sg.poem.title}》发巨型声波！`;
  $('sonic-pct').textContent = `${sg.revealedCount}/${sg.chars.length}字`;
  const heardEl = $('sonic-heard');
  if (heardEl) heardEl.textContent = sg.heardText ? `🎙️「${sg.heardText}」` : '';
  const fill = $('sonic-fill');
  if (fill) fill.style.width = `${pct}%`;

  // 盲背翻牌格：未背出的字遮成金色符文盲盒，背出来立刻翻牌弹出亮金正字！（点👀偷看短暂显现2.6秒）
  const poemEl = $('sonic-poem');
  const key = `${sg.poem.id}-${sg.revealedCount}-${peeking ? 1 : 0}`;
  if (poemEl && poemEl.dataset.key !== key) {
    poemEl.dataset.key = key;
    poemEl.innerHTML = '';
    let globalIdx = 0;
    const startLine = sg.lines.length > 4
      ? Math.max(0, Math.min(sg.lines.length - 4, Math.floor((sg.revealedCount / Math.max(1, sg.chars.length)) * sg.lines.length) - 1))
      : 0;
    const shownLines = sg.lines.slice(startLine, startLine + 4);
    for (let li = 0; li < startLine; li++) globalIdx += sg.lines[li].length;
    shownLines.forEach((ln) => {
      const row = document.createElement('div');
      row.className = 'sonic-line';
      for (const ch of ln) {
        const sp = document.createElement('span');
        if (globalIdx < sg.revealedCount) {
          sp.className = 'sonic-ch revealed';
          sp.textContent = ch;
        } else if (peeking) {
          sp.className = 'sonic-ch peeked';
          sp.textContent = ch;
        } else if (globalIdx === sg.revealedCount) {
          sp.className = 'sonic-ch next-blind';
          sp.textContent = '？';
        } else {
          sp.className = 'sonic-ch blind';
          sp.textContent = '·';
        }
        row.append(sp);
        globalIdx++;
      }
      poemEl.append(row);
    });
  }

  // 实时彩虹声波条（10 根柱子随麦克风音量夸张起伏！）
  const eq = $('sonic-eq');
  if (eq) {
    if (!eq.children.length) {
      for (let i = 0; i < 10; i++) {
        const bar = document.createElement('i');
        bar.style.background = `hsl(${i * 32 + 12}, 94%, 58%)`;
        eq.append(bar);
      }
    }
    const lvl = sg.micState === 'listening' ? clamp((sg.voiceLevel || 0) * 7.5, 0.08, 1) : 0.14;
    for (let i = 0; i < eq.children.length; i++) {
      const waveH = 20 + Math.round(lvl * 80 * (0.45 + 0.55 * Math.abs(Math.sin(t * 14 + i * 0.9))));
      eq.children[i].style.height = `${clamp(waveH, 16, 100)}%`;
    }
  }

  const micBtn = $('sonic-mic-btn');
  if (micBtn) {
    micBtn.textContent = sg.micState === 'listening'
      ? '🎙️ 正在听你大声背诵…'
      : sg.micState === 'denied'
        ? '🎤 重新开启麦克风'
        : '🎤 按这里开始大声背诵';
    micBtn.classList.toggle('listening', sg.micState === 'listening');
  }
}

function renderPoemScroll() {
  const el = $('poem-scroll');
  if (!el) return;
  if (!poemStage || poemStage.done) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const stageLines = poemStage.lines || getPoemSealLines(poemStage.poem);
  const line = stageLines[poemStage.lineIdx] || '';
  const peeking = (poemStage.peekUntil || 0) > t;
  const isPillar = poemStage.mode === 'pillar';
  const layerPrefix = poemStage.totalLayers === 2 ? `第${poemStage.layer}/2层封印` : '全诗破封印';
  $('poem-title').textContent = isPillar
    ? `🛡️ 破古诗护盾《${poemStage.poem.title}》`
    : `📜 ${layerPrefix}《${poemStage.poem.title}》(${poemStage.lineIdx + 1}/${stageLines.length})`;
  const slotsEl = $('poem-slots');
  const key = `${poemStage.mode}-${poemStage.poem.id}-${poemStage.lineIdx}-${poemStage.charIdx}-${peeking ? 1 : 0}`;
  if (slotsEl.dataset.key === key) return;
  slotsEl.dataset.key = key;
  slotsEl.innerHTML = '';
  [...line].forEach((ch, idx) => {
    const sp = document.createElement('span');
    if (idx < poemStage.charIdx) {
      sp.className = 'poem-slot filled';
      sp.textContent = ch;
    } else if (peeking) {
      sp.className = 'poem-slot peeked';
      sp.textContent = ch;
    } else if (idx === poemStage.charIdx) {
      sp.className = 'poem-slot next';
      sp.textContent = '？';
    } else {
      sp.className = 'poem-slot';
      sp.textContent = '·';
    }
    slotsEl.append(sp);
  });
}

function hud() {
  const maxHp = p.maxHp || playerMaxHp(save.tankUpgrades);
  $('hp').textContent = maxHp > 100 ? `${p.hp}/${maxHp}` : String(p.hp);
  $('bar').style.width = `${clamp((p.hp / maxHp) * 100, 0, 100)}%`;
  const inSonic = Boolean(sonicGate && !sonicGate.done);
  const pyMode = typeof isPinyinMode === 'function' && isPinyinMode();
  const pyLeft = pyMode ? (pinyinQueue.length + enemies.filter((e) => e.hp > 0 && e.pinyin).length) : 0;
  $('level').textContent = inSonic
    ? '📣 声波破门'
    : poemStage
      ? (poemStage.mode === 'pillar' ? '🛡️ 古诗护盾' : '📜 全诗破封')
      : pyMode
        ? `🔤 拼音战车 · 剩${pyLeft}辆`
        : `第${save.n}关 · ${wave}/3`;

  const timerEl = $('timer');
  const timerTxt = $('timer-txt');
  if (timerEl && timerTxt) {
    timerEl.style.display = (poemStage || inSonic) ? 'none' : '';
    timerTxt.textContent = formatTimer(timeLeft);
    timerEl.classList.toggle('urgent', !poemStage && !inSonic && !rescueMission && timeLeft <= 20);
  }

  const rackEl = $('rack');
  if (rackEl) rackEl.style.display = (poemStage || inSonic) ? 'none' : '';
  const fireVal = $('fire-val');
  if (fireVal && inSonic) fireVal.textContent = '声波炮';
  else if (fireVal && poemStage) fireVal.textContent = poemStage.mode === 'pillar' ? '破盾炮' : '汉字炮';

  renderPoemScroll();
  renderSonicBar();

  const boss = !poemStage && !inSonic && enemies.find((e) => e.boss && e.hp > 0);
  const bossBar = $('bossbar');
  if (bossBar) {
    bossBar.hidden = !boss;
    if (boss) {
      $('boss-name').textContent = `${chiefs[info.zone]} ${'◆'.repeat(boss.plates + 1)}`;
      $('boss-fill').style.width = `${clamp((boss.progress / boss.max) * 100, 0, 100)}%`;
      $('boss-num').textContent = boss.progress > 0 ? `${boss.progress} / ${boss.max}` : `目标 ${boss.max}`;
    }
  }

  const crewTxt = $('crew-txt');
  if (crewTxt) {
    const onboard = save.rescued.length;
    const total = onboard + save.parkAnimals.length;
    crewTxt.textContent = onboard > 0 ? `车${onboard}·园${save.parkAnimals.length}` : `乐园 ${total}`;
  }

  const wBtn = $('wallet');
  const wTxt = $('wallet-txt');
  if (wTxt) wTxt.textContent = money(save.cash);
  const lowPaidAmmo = !poemStage && !inSonic && !pyMode && info.deck.some((v) => !SHELL_TYPES[v].free && getStock(v) === 0);
  wBtn.classList.toggle('pulse', lowPaidAmmo && save.cash >= 100);

  const sndBtn = $('snd');
  if (sndBtn) {
    sndBtn.classList.toggle('muted', !save.sound);
  }

  if (!poemStage && !inSonic) updateCooldownUi();

  // 战斗中不再显示重复的「目标 X」顶部胶囊，避免切目标闪烁；仅在开局/营救/石拱门开启/选帮手时出现
  if (!ready) {
    $('hint').innerHTML = '<b data-ga-copy="title">坦克小队</b><span data-ga-copy="subtitle">点敌车锁定，选炮弹正好凑满数字</span>';
    return;
  }
  // 有声波终结技或古诗卷轴时隐藏 #hint，绝不出现双层顶部提示条重叠！
  if (inSonic || (poemStage && !poemStage.done)) {
    $('hint').textContent = '';
    return;
  }
  const msg = perkTime
    ? `选一个战地帮手 · ${Math.ceil(perkTime - t)}s`
    : missionHint();
  $('hint').textContent = msg;
}

// 坦克乘客舱图鉴（纯视觉展示所有已救出坐进坦克/小拖车的小动物，激励收集）
function crewModal() {
  unlock();
  const count = save.rescued.length;
  show(`🚌 坦克乘客舱 · 已救 ${count} 只`);

  const grid = document.createElement('div');
  grid.className = 'crew-grid';
  const totalSlots = Math.max(12, Math.ceil((count + 2) / 6) * 6);
  for (let i = 0; i < totalSlots; i++) {
    const seat = document.createElement('div');
    const a = save.rescued[i];
    seat.className = 'crew-seat' + (a ? ' filled' : ' empty');
    if (a) {
      seat.innerHTML = `<span class="seat-icon">${a.icon}</span><span class="seat-num">#${i + 1}</span>`;
    } else {
      seat.innerHTML = '<span class="seat-empty">?</span>';
    }
    grid.append(seat);
  }
  panel.append(grid);
  btn(panel, '⬅️ 回战场', resume, true);
}

function btn(where, title, action, gold = false) {
  const b = document.createElement('button');
  b.textContent = title;
  if (gold) b.className = 'gold';
  b.onclick = () => {
    b.blur();
    action();
  };
  where.append(b);
  return b;
}

function offerPerks(previous = []) {
  const choices = perks.map((_, i) => i).filter((i) => !has(i));
  if (!choices.length) return;
  perkTime = t + 5;
  AUDIO.playVoice('v-perk-offer', { cooldownMs: 4500 });
  for (let j = 0; j < Math.min(3, choices.length); j++) {
    const i = previous[j] ?? choices.splice(Math.floor(Math.random() * choices.length), 1)[0];
    btn(offer, perks[i], () => {
      buffs[i] = 1;
      if (i === 3) repair(45);
      if (i === 8) {
        const best = info.deck[info.deck.length - 1];
        save.ammo[best] = (save.ammo[best] || 0) + 3;
        store();
        renderRack();
      }
      offer.replaceChildren();
      perkTime = 0;
      notify('装备了 ' + perks[i]);
      AUDIO.playSfx('sfx-select', 0.7);
    }, j === 0);
  }
}

function show(title, desc = '') {
  resetControls();
  AUDIO.setEngineMoving(false);
  panel.classList.remove('park-dialog');
  panel.replaceChildren();
  const h = document.createElement('h2');
  h.textContent = title;
  panel.append(h);
  if (desc) {
    const s = document.createElement('p');
    s.textContent = desc;
    panel.append(s);
  }
  if (!panel.open) panel.showModal();
}

function resume() {
  if (typeof BASE_PARK !== 'undefined') BASE_PARK.stopLoop();
  panel.close();
  document.activeElement?.blur();
}

// 真实人民币小图标签（用于钱包条、已放托盘、找零展示）
function makeRmbThumb(bill, clickable = false) {
  const wrap = document.createElement('span');
  wrap.className = `rmb-thumb ${bill.kind}${clickable ? ' removable' : ''}`;
  const im = document.createElement('img');
  im.src = bill.img;
  im.alt = bill.label;
  im.draggable = false;
  wrap.append(im);
  return wrap;
}

// 玩具炮弹箱 SVG 插画（看图秒懂炮弹数值与数量，无需读字）
function ammoCrateSvg(power, color, pack = 6) {
  return `<svg class="crate-svg" viewBox="0 0 116 74" aria-hidden="true">
    <g>
      <rect x="20" y="6" width="18" height="34" rx="9" fill="${color}" stroke="#15304a" stroke-width="3"/>
      <rect x="49" y="2" width="18" height="38" rx="9" fill="${color}" stroke="#15304a" stroke-width="3"/>
      <rect x="78" y="6" width="18" height="34" rx="9" fill="${color}" stroke="#15304a" stroke-width="3"/>
      <circle cx="29" cy="14" r="3" fill="#ffffff99"/>
      <circle cx="58" cy="10" r="3" fill="#ffffff99"/>
      <circle cx="87" cy="14" r="3" fill="#ffffff99"/>
      <rect x="10" y="28" width="96" height="40" rx="10" fill="#d98a3c" stroke="#15304a" stroke-width="3.5"/>
      <rect x="14" y="32" width="88" height="10" rx="4" fill="#f3b664"/>
      <rect x="33" y="34" width="50" height="28" rx="9" fill="#15304a"/>
      <text x="58" y="54" text-anchor="middle" fill="${color}" font-size="21" font-weight="900" font-family="system-ui,sans-serif">+${power}</text>
      <rect x="82" y="48" width="28" height="18" rx="9" fill="#ffce44" stroke="#15304a" stroke-width="2.5"/>
      <text x="96" y="61" text-anchor="middle" fill="#15304a" font-size="11" font-weight="900" font-family="system-ui,sans-serif">×${pack}</text>
    </g>
  </svg>`;
}

function makeWalletStrip() {
  const wrap = document.createElement('div');
  wrap.className = 'wallet-strip';
  const lead = document.createElement('b');
  lead.textContent = `💰 ${money(save.cash)}`;
  wrap.append(lead);
  const bills = splitToBills(save.cash);
  if (!bills.length) {
    wrap.append(' 0元');
  } else {
    bills.slice(0, 8).forEach((b) => wrap.append(makeRmbThumb(b)));
    if (bills.length > 8) {
      const more = document.createElement('span');
      more.className = 'wallet-more';
      more.textContent = `+${bills.length - 8}`;
      wrap.append(more);
    }
  }
  return wrap;
}

let shopBackFn = null;

// 炮弹仓库：支持「🚀 买炮弹补给（超市购物车多箱囤货合单结账）」与「⚡ 坦克无限强化」双页签！
function shop(highlightPower = null, backFn = null, initialTab = 'ammo') {
  unlock();
  shopBackFn = backFn;
  let tab = initialTab === 'upgrade' ? 'upgrade' : 'ammo';
  const cart = {}; // key -> { key, label, shortLabel, unitPrice, qty, power, pack, applyEach }
  AUDIO.playVoice('v-shop-open', { cooldownMs: 4000 });

  const cartSummary = () => summarizeCart(Object.values(cart));

  const adjustCart = (meta, delta) => {
    const cur = cart[meta.key] || { ...meta, qty: 0 };
    if (delta > 0) {
      const sum = cartSummary();
      if (!canAddToCart(save.cash, sum.totalPrice, meta.unitPrice, delta)) {
        AUDIO.playSfx('sfx-bounce', 0.65);
        notify(`💰 钱包余额 ${money(save.cash)}，放不下更多啦！`);
        return;
      }
      cur.qty += delta;
      cart[meta.key] = cur;
      AUDIO.playSfx('sfx-select', 0.68);
    } else if (delta < 0 && cur.qty > 0) {
      cur.qty = Math.max(0, cur.qty + delta);
      if (cur.qty === 0) delete cart[meta.key];
      else cart[meta.key] = cur;
      AUDIO.playSfx('sfx-select', 0.45);
    }
    redraw();
  };

  const redraw = () => {
    show(tab === 'upgrade' ? '⚡ 坦克无限强化工坊' : '🛒 炮弹仓库 · 购物车囤货');
    panel.append(makeWalletStrip());

    const tabBar = document.createElement('div');
    tabBar.className = 'sort-dim-bar';
    for (const [id, lbl] of [['ammo', '🚀 买炮弹补给'], ['upgrade', '⚡ 坦克无限强化']]) {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'sort-dim-pill' + (tab === id ? ' active' : '');
      tb.textContent = lbl;
      tb.onclick = () => { tab = id; AUDIO.playSfx('sfx-select', 0.55); redraw(); };
      tabBar.append(tb);
    }
    panel.append(tabBar);

    if (tab === 'upgrade') {
      if (!save.tankUpgrades || typeof save.tankUpgrades !== 'object') save.tankUpgrades = { hp: 0, armor: 0, speed: 0 };
      const tip = document.createElement('p');
      tip.className = 'codex-tip';
      tip.textContent = `关卡越高敌军火力越猛！当前满血 ${playerMaxHp(save.tankUpgrades)} · 防弹减伤 -${playerArmorReduction(save.tankUpgrades)} · 移速 ${Math.round(playerSpeedMult(save.tankUpgrades) * 100)}%`;
      panel.append(tip);

      const uGrid = document.createElement('div');
      uGrid.className = 'decor-grid';
      for (const up of TANK_UPGRADES) {
        const lv = Math.max(0, Math.floor(Number(save.tankUpgrades[up.key]) || 0));
        const price = tankUpgradeCost(up.key, lv);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'decor-card';
        card.innerHTML = `${gameIconHtml(`upgrade-${up.key}`, up.icon, 48)}<b>${up.name} Lv.${lv} → ${lv + 1}</b><small>${up.desc}</small><span class="decor-price">${money(price)}</span>`;
        card.onclick = () => {
          if (save.cash < price) {
            AUDIO.playSfx('sfx-bounce', 0.7);
            AUDIO.playVoice('v-base-need-money', { force: true });
            notify(`💰 升到 Lv.${lv + 1} 还需要 ${money(price - save.cash)}！`);
            return;
          }
          checkout(
            `${up.name} Lv.${lv + 1}`, gameIconHtml(`upgrade-${up.key}`, up.icon, 42), price,
            () => {
              save.tankUpgrades[up.key] = lv + 1;
              if (up.key === 'hp') {
                p.maxHp = playerMaxHp(save.tankUpgrades);
                p.hp = Math.min(p.maxHp, p.hp + 15);
              }
              store();
              hud();
            },
            () => shop(null, backFn, 'upgrade'),
          );
        };
        uGrid.append(card);
      }
      panel.append(uGrid);
      const actions = document.createElement('div');
      actions.className = 'dialog-actions';
      btn(actions, backFn ? '⬅️ 返回' : '⬅️ 回战场', () => (backFn ? backFn() : resume()), true);
      panel.append(actions);
      return;
    }

    const summary = cartSummary();
    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    const buildCartCard = (meta, stockTxt, isZero, artHtml, isHighlight) => {
      const inQty = cart[meta.key]?.qty || 0;
      const canAdd1 = canAddToCart(save.cash, summary.totalPrice, meta.unitPrice, 1);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shop-card cart-shop-card'
        + (isHighlight ? ' highlight' : '')
        + (inQty > 0 ? ' in-cart' : '');
      card.disabled = !canAdd1;

      const stockBadge = document.createElement('span');
      stockBadge.className = 'stock-pill' + (isZero ? ' zero' : '');
      stockBadge.textContent = stockTxt;

      const qtyBadge = document.createElement('span');
      qtyBadge.className = 'cart-qty-badge';
      qtyBadge.textContent = `🛒 ×${inQty}`;
      if (inQty === 0) qtyBadge.hidden = true;

      const art = document.createElement('div');
      art.className = 'card-art';
      art.innerHTML = artHtml;

      const priceRow = document.createElement('div');
      priceRow.className = 'card-price-row';
      const priceBills = document.createElement('div');
      priceBills.className = 'price-bills';
      splitToBills(meta.unitPrice).slice(0, 2).forEach((b) => priceBills.append(makeRmbThumb(b)));
      const priceNum = document.createElement('b');
      priceNum.textContent = money(meta.unitPrice);
      priceRow.append(priceBills, priceNum);

      card.append(stockBadge, qtyBadge, art, priceRow);
      card.onclick = () => adjustCart(meta, 1);
      return card;
    };

    for (const power of unlockedShopShells(save.n)) {
      const spec = SHELL_TYPES[power];
      const stock = getStock(power);
      const meta = {
        key: `shell-${power}`,
        label: `+${power} 炮弹`,
        shortLabel: `+${power}弹`,
        unitPrice: spec.price,
        power,
        pack: spec.pack,
        applyEach: (qty) => {
          save.ammo[power] = (save.ammo[power] || 0) + spec.pack * qty;
          if (info.deck.includes(power)) selectedShell = power;
        },
      };
      grid.append(buildCartCard(
        meta,
        stock > 0 ? `有 ${stock}` : '空',
        stock === 0,
        ammoCrateSvg(power, spec.color, spec.pack),
        highlightPower === power,
      ));
    }

    const extras = [
      { key: 'extra-heal', icon: '🔧', label: '维修 +40', shortLabel: '🔧维修', badge: `♥ ${p.hp}`, unitPrice: 200, applyEach: (qty) => repair(40 * qty) },
      { key: 'extra-shield', icon: '🛡️', label: '护盾 15s', shortLabel: '🛡️护盾', badge: '15s', unitPrice: 300, applyEach: (qty) => { p.shield += 15 * qty; } },
    ];
    for (const ex of extras) {
      grid.append(buildCartCard(
        ex,
        ex.badge,
        false,
        `<div class="extra-art">${gameIconHtml(ex.key, ex.icon, 52)}</div>`,
        false,
      ));
    }

    panel.append(grid);

    // 🛒 底部超市购物车合单栏（连点卡片一直加购；点底部商品标签可减 1 箱，一起进收银台结账！）
    const cartBar = document.createElement('div');
    cartBar.className = 'cart-bar' + (summary.totalQty > 0 ? ' active' : '');
    if (summary.totalQty === 0) {
      cartBar.innerHTML = '<span class="cart-empty-tip">🛒 连点上方炮弹箱一直加进购物车，囤够了一起去收银台结账！</span>';
    } else {
      const leftInfo = document.createElement('div');
      leftInfo.className = 'cart-summary';
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'cart-chips';
      for (const ln of summary.lines) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cart-chip';
        chip.title = '点我减掉 1 件';
        chip.textContent = `${ln.shortLabel} ×${ln.pack ? `${ln.pack * ln.qty}发` : ln.qty} ✕`;
        chip.onclick = () => adjustCart(ln, -1);
        chipsWrap.append(chip);
      }
      const totalEl = document.createElement('div');
      totalEl.className = 'cart-total';
      totalEl.innerHTML = `共 <b>${summary.totalQty}</b> 件 · 合计 <b>${money(summary.totalPrice)}</b> <small style="color:#92400e">（点标签可减1件）</small>`;
      leftInfo.append(chipsWrap, totalEl);

      const rightBtns = document.createElement('div');
      rightBtns.className = 'cart-actions';
      const clrBtn = document.createElement('button');
      clrBtn.type = 'button';
      clrBtn.className = 'cart-clear-btn';
      clrBtn.textContent = '🧹 清空';
      clrBtn.onclick = () => {
        for (const k of Object.keys(cart)) delete cart[k];
        AUDIO.playSfx('sfx-select', 0.45);
        redraw();
      };
      const payBtn = document.createElement('button');
      payBtn.type = 'button';
      payBtn.className = 'gold cart-pay-btn';
      payBtn.textContent = `💳 一起结账 (${money(summary.totalPrice)})`;
      payBtn.onclick = () => {
        const lines = summary.lines.map((ln) => ({
          name: ln.pack ? `${ln.label} ×${ln.pack * ln.qty}发` : `${ln.label} ×${ln.qty}`,
          subtotal: ln.subtotal,
        }));
        const title = summary.lines.length === 1
          ? lines[0].name
          : `🛒 购物车共 ${summary.totalQty} 件`;
        checkout(
          title,
          '<span class="checkout-emoji">🛒</span>',
          summary.totalPrice,
          () => {
            for (const ln of summary.lines) ln.applyEach(ln.qty);
            renderRack();
          },
          null,
          lines,
        );
      };
      rightBtns.append(clrBtn, payBtn);
      cartBar.append(leftInfo, rightBtns);
    }
    panel.append(cartBar);

    const returnTarget = shopBackFn || (completed ? victory : failed ? () => failModal(lastFailReason) : resume);
    const backLabel = shopBackFn ? '⬅️ 回乐园' : (completed || failed ? '⬅️ 返回' : '⬅️ 回战场');
    btn(panel, backLabel, () => {
      const fn = returnTarget;
      shopBackFn = null;
      fn();
    }, summary.totalQty === 0);
  };
  redraw();
}

let receiptSeq = 1;

// 🧾 超市热敏纸小票弹窗（付款后从出纸口「滋滋」滑出，支持单品或购物车多行明细 + 找零）
function showReceiptModal({ title, price, given, diff, placed, restCash, receiptLines = null, onDone }) {
  const no = String(receiptSeq++).padStart(4, '0');
  show('🧾 购物小票出纸啦！');

  const slot = document.createElement('div');
  slot.className = 'printer-slot';
  panel.append(slot);

  const clip = document.createElement('div');
  clip.className = 'receipt-clip';
  const paper = document.createElement('div');
  paper.className = 'receipt-paper';

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const paidThumbs = placed.slice(0, 6).map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`).join('');
  const changeThumbs = diff > 0
    ? splitToBills(diff).slice(0, 6).map((b) => `<span class="rmb-thumb ${b.kind}"><img src="${b.img}" alt="${b.label}"></span>`).join('')
    : '';
  const itemsHtml = Array.isArray(receiptLines) && receiptLines.length > 1
    ? `<div class="receipt-item-list">${receiptLines.map((ln) => `<div class="receipt-row"><span>${ln.name}</span><b>${money(ln.subtotal)}</b></div>`).join('')}</div>`
    : `<div class="receipt-row"><span>商品</span><b>${title}</b></div>`;

  paper.innerHTML = `
    <div class="receipt-head">
      <b>🏪 玩具岛百货小铺</b>
      <small>单号 #${no} · ${timeStr}</small>
    </div>
    ${itemsHtml}
    <div class="receipt-row"><span>应付金额</span><b>${money(price)}</b></div>
    <div class="receipt-row"><span>实付真钱</span><b>${money(given)}</b></div>
    ${paidThumbs ? `<div class="receipt-bills">${paidThumbs}</div>` : ''}
    <div class="receipt-row emph">
      <span>${diff > 0 ? `找零 (${money(given)} - ${money(price)})` : '找零（刚刚好！）'}</span>
      <b>${money(diff)}</b>
    </div>
    ${changeThumbs ? `<div class="receipt-bills">${changeThumbs}</div>` : ''}
    <div class="receipt-row" style="margin-top:4px;color:#64748b;font-size:12.5px;"><span>钱包余额</span><b>${money(restCash)}</b></div>
    <div class="receipt-barcode" aria-hidden="true"></div>
    <div class="receipt-foot">❤️ 谢谢小车长惠顾，欢迎再来！</div>
  `;
  clip.append(paper);
  panel.append(clip);

  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  btn(actions, '🧾 收好小票', onDone, true);
  panel.append(actions);
}

// 真实人民币收银台（木艺 LED 发光电子屏 + 扫码嘀声 + 付款后吐出锯齿热敏小票！）
function checkout(title, artHtml, price, apply, afterReturn = null, receiptLines = null) {
  const placed = [];
  let announcedReady = false;
  let announcedMore = false;
  AUDIO.playVoice('v-checkout-open', { force: true });

  const redraw = () => {
    const given = placed.reduce((s, b) => s + b.value, 0);
    const diff = given - price;
    show('🏪 玩具岛收银台');

    const reg = document.createElement('div');
    reg.className = 'pos-register';

    const scr = document.createElement('div');
    scr.className = 'pos-screen';
    scr.innerHTML = `
      <div class="pos-screen-top">
        <span class="pos-item-tag">${artHtml}<span>${title}</span></span>
        <span class="pos-wallet-led">👜 钱包 ${money(save.cash)}</span>
      </div>
      <div class="pos-digits">
        <div class="pos-cell"><small>应付</small><b>${money(price)}</b></div>
        <div class="pos-cell"><small>已放</small><b>${money(given)}</b></div>
        <div class="pos-cell ${diff >= 0 ? 'ready' : 'need'}">
          <small>${diff >= 0 ? '找零' : '还差'}</small>
          <b>${diff >= 0 ? money(diff) : money(-diff)}</b>
        </div>
      </div>
    `;

    if (diff > 0) {
      const chBar = document.createElement('div');
      chBar.className = 'pos-change-bar';
      const lbl = document.createElement('span');
      lbl.textContent = '✅ 应找回：';
      chBar.append(lbl);
      splitToBills(diff).slice(0, 5).forEach((b) => chBar.append(makeRmbThumb(b)));
      scr.append(chBar);
    } else if (diff === 0 && given > 0) {
      const chBar = document.createElement('div');
      chBar.className = 'pos-change-bar';
      chBar.textContent = '✅ 金额刚刚好，可以打小票啦！';
      scr.append(chBar);
    }
    reg.append(scr);

    const tray = document.createElement('div');
    tray.className = 'tray-bills';
    if (!placed.length) {
      const tip = document.createElement('span');
      tip.className = 'tray-hint';
      tip.textContent = '👇 点下面真人民币放进收银台';
      tray.append(tip);
    } else {
      placed.forEach((b, idx) => {
        const thumb = makeRmbThumb(b, true);
        thumb.title = '点一下拿回';
        thumb.onclick = () => {
          placed.splice(idx, 1);
          AUDIO.playSfx('sfx-select', 0.45);
          redraw();
        };
        tray.append(thumb);
      });
    }
    reg.append(tray);
    panel.append(reg);

    const rmbGrid = document.createElement('div');
    rmbGrid.className = 'rmb-grid';
    for (const bill of RMB_BILLS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `rmb-photo-btn ${bill.kind}`;
      b.disabled = given + bill.value > save.cash;
      b.setAttribute('aria-label', bill.label);

      const im = document.createElement('img');
      im.src = bill.img;
      im.alt = bill.label;
      im.draggable = false;

      const tag = document.createElement('span');
      tag.className = 'rmb-tag';
      tag.textContent = bill.label;

      b.append(im, tag);
      b.onclick = () => {
        placed.push(bill);
        const nextGiven = placed.reduce((s, x) => s + x.value, 0);
        AUDIO.playBeep();
        if (nextGiven >= price && !announcedReady) {
          announcedReady = true;
          AUDIO.playVoice('v-checkout-ready', { force: true });
        } else if (nextGiven < price && !announcedMore) {
          announcedMore = true;
          AUDIO.playVoice('v-checkout-more', { cooldownMs: 3500 });
        }
        redraw();
      };
      rmbGrid.append(b);
    }
    panel.append(rmbGrid);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🔄 重放', () => {
      placed.length = 0;
      redraw();
    });
    btn(actions, '⬅️ 返回', () => (afterReturn ? afterReturn() : shop(null, shopBackFn)));
    const confirmBtn = btn(actions, '🧾 付款打小票', () => {
      const rest = pay(save.cash, price, given);
      if (rest === null) return;
      save.cash = rest;
      apply();
      store();
      hud();
      AUDIO.playReceiptPrint();
      AUDIO.playVoice(diff > 0 ? 'v-buy-change' : 'v-buy-ok', { force: true });
      notify(diff > 0 ? `🧾 ${title} · 找回 ${money(diff)}` : `🧾 ${title}`);

      const finishCheckout = () => {
        if (afterReturn) afterReturn();
        else if (shopBackFn) { const fn = shopBackFn; shopBackFn = null; fn(); }
        else if (completed) victory();
        else if (failed) failModal(lastFailReason);
        else resume();
        hud();
      };
      showReceiptModal({
        title,
        price,
        given,
        diff,
        placed: [...placed],
        restCash: save.cash,
        receiptLines,
        onDone: finishCheckout,
      });
    }, true);
    confirmBtn.disabled = given < price;
    panel.append(actions);
  };

  redraw();
}

function base(back) {
  BASE_PARK.open(back);
}

function openPoemCatalogModal() {
  const mode = save.poemPoolMode || 'auto';
  const focusActive = isPoemFocusWindowActive();
  const activePool = getActivePoemPool(save);
  const modeDesc = mode === 'all'
    ? `当前：📚 全部 ${POEM_CATALOG.length} 首循环`
    : mode === 'custom'
      ? `当前：✏️ 自定义勾选（${activePool.length} 首循环）`
      : focusActive
        ? `当前：📌 近期 ${POEM_FOCUS_CONFIG.days} 天重点 ${POEM_FOCUS_CONFIG.ids.length} 首循环（${POEM_FOCUS_CONFIG.startDate} 起）`
        : `当前：📚 全部 ${POEM_CATALOG.length} 首循环`;
  show('📜 古诗抽背诗单配置', modeDesc);

  const modeRow = document.createElement('div');
  modeRow.className = 'dialog-actions';
  btn(modeRow, '📌 重点 15 首（10天默认）', () => {
    save.poemPoolMode = 'focus';
    save.poemIdx = 0;
    store();
    openPoemCatalogModal();
  }, mode === 'focus' || (mode === 'auto' && focusActive));
  btn(modeRow, `📚 全部 ${POEM_CATALOG.length} 首`, () => {
    save.poemPoolMode = 'all';
    save.poemIdx = 0;
    store();
    openPoemCatalogModal();
  }, mode === 'all' || (mode === 'auto' && !focusActive));
  panel.append(modeRow);

  // 展示近期 15 首抽背清单（支持单独勾选自定义、🔊试听真人标准发音、🎯直接实景打靶）
  const grid = document.createElement('div');
  grid.className = 'poem-cfg-grid';
  const customSet = new Set(Array.isArray(save.customPoemIds) && save.customPoemIds.length ? save.customPoemIds : POEM_FOCUS_CONFIG.ids);
  const focusPoems = POEM_FOCUS_CONFIG.ids.map((id) => POEM_CATALOG.find((pm) => pm.id === id)).filter(Boolean);
  focusPoems.forEach((pm, idx) => {
    const row = document.createElement('div');
    const checked = mode === 'custom' ? customSet.has(pm.id) : activePool.some((x) => x.id === pm.id);
    row.className = 'poem-cfg-row' + (checked ? ' on' : '');
    const chk = document.createElement('button');
    chk.type = 'button';
    chk.className = 'poem-cfg-toggle';
    chk.textContent = `${checked ? '☑' : '☐'} ${idx + 1}. 《${pm.title}》${pm.author}`;
    chk.onclick = () => {
      if (customSet.has(pm.id)) {
        if (customSet.size > 1) customSet.delete(pm.id);
      } else {
        customSet.add(pm.id);
      }
      save.poemPoolMode = 'custom';
      save.customPoemIds = [...customSet];
      save.poemIdx = 0;
      store();
      openPoemCatalogModal();
    };
    const spk = document.createElement('button');
    spk.type = 'button';
    spk.className = 'poem-cfg-mini';
    spk.textContent = '🔊';
    spk.title = '试听精准真人朗读';
    spk.onclick = () => AUDIO.speakPoem(pm);
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'poem-cfg-mini';
    go.textContent = '🎯';
    go.title = '立刻整首打靶';
    go.onclick = () => {
      resume();
      ready = true;
      startGatePoemSeal(pm, true);
    };
    row.append(chk, spk, go);
    grid.append(row);
  });
  panel.append(grid);

  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  btn(actions, '🎲 随机抽一首马上打靶', () => {
    resume();
    ready = true;
    startGatePoemSeal(rand(activePool), true);
  }, true);
  btn(actions, '⬅️ 返回', pauseGame);
  panel.append(actions);
}

const DEBUG_MODE = typeof location !== 'undefined' && /[?&]debug=1\b/.test(location.search || '');
let verTapCount = 0;
let verTapAt = 0;
let resetArmed = false;

// 🛠️ 隐藏家长测试作弊面板（暂停菜单底部版本号连点 5 下，或 URL 加 ?debug=1 直接显示入口）
function openCheatModal() {
  resetArmed = false;
  const renderCheat = () => {
    show('🛠️ 家长测试作弊面板', '仅用于开发与体验测试 · 改动立即写入本地存档');
    panel.append(makeWalletStrip());

    const addSec = (title, items) => {
      const h = document.createElement('div');
      h.className = 'cheat-sec-title';
      h.textContent = title;
      panel.append(h);
      const g = document.createElement('div');
      g.className = 'cheat-grid';
      for (const [label, fn, danger] of items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cheat-btn' + (danger ? ' danger' : '');
        b.textContent = label;
        b.onclick = () => {
          fn();
          store();
          hud();
          AUDIO.playSfx('sfx-coin', 0.72);
          renderCheat();
        };
        g.append(b);
      }
      panel.append(g);
    };

    const allAnimalCatalog = () => [...waveAnimals, ...CLAW_RARE_PETS];
    const addPet = (sp, lv = 1) => {
      save.parkAnimals = addAnimalToPark(save.parkAnimals || [], { icon: sp.icon, name: sp.name, lv, exp: 0 }).list;
      if (!save.codexCounts || typeof save.codexCounts !== 'object') save.codexCounts = {};
      save.codexCounts[sp.icon] = (save.codexCounts[sp.icon] || 0) + 1;
    };

    addSec('💰 零花钱', [
      ['+100元', () => { save.cash += 10000; notify('🛠️ 钱包 +100元'); }],
      ['+1000元', () => { save.cash += 100000; notify('🛠️ 钱包 +1000元'); }],
      ['+5000元', () => { save.cash += 500000; notify('🛠️ 钱包 +5000元'); }],
      ['重置为 1元5角', () => { save.cash = 150; notify('🛠️ 钱包已重置为 1元5角'); }],
    ]);

    addSec(`🐾 乐园动物（当前 ${(save.parkAnimals || []).length} 只）`, [
      ['随机 +3 只同种(测进化)', () => {
        const cat = allAnimalCatalog();
        const picked = cat[Math.floor(Math.random() * cat.length)];
        for (let i = 0; i < 3; i++) addPet(picked, 1);
        notify(`🛠️ 已添加 3 只 ${picked.icon}${picked.name}，进乐园可测 3合1 进化！`);
      }],
      ['+🐭金鼠 🐑小羊 🐢小龟', () => {
        for (const ic of ['🐭', '🐑', '🐢']) {
          const sp = allAnimalCatalog().find((x) => x.icon === ic);
          if (sp) addPet(sp, 2);
        }
        notify('🛠️ 已添加 2阶 🐭黄金小鼠、🐑绵绵小羊、🐢慢吞小龟！');
      }],
      ['24 种全图鉴各 +1', () => {
        for (const sp of allAnimalCatalog()) addPet(sp, 1);
        notify('🛠️ 24 种小动物已全图鉴入园！');
      }],
      ['全园动物升 1 阶', () => {
        save.parkAnimals = (save.parkAnimals || []).map((a) => ({ ...a, lv: Math.min(5, (a.lv || 1) + 1), exp: 0 }));
        notify('🛠️ 全园小动物集体提升 1 阶（最高 5 阶）！');
      }],
    ]);

    addSec('🏗️ 建筑 · 三栖载具 · 收藏', [
      ['一键建齐 9 座建筑', () => {
        save.homes = BASE_BUILDINGS.map((b) => b.id);
        notify('🛠️ 乐园 9 座建筑已全部落成！');
      }],
      ['满级海陆空载具+火车', () => {
        save.ferryTier = 2;
        save.carTier = 2;
        save.heliTier = 2;
        save.tourTrain = { unlocked: true, cars: Math.max(3, save.tourTrain?.cars || 0), loco: 'royal', ownedLocos: ['classic', 'candy', 'royal'] };
        notify('🛠️ 已满级彩虹游艇 + 双层巴士 + 银河飞碟 + 皇家观光火车！');
      }],
      ['全16植物种子 + 8宝石', () => {
        save.seeds = GREENHOUSE_PLANTS.map((pl) => pl.id);
        if (!save.gems || typeof save.gems !== 'object') save.gems = {};
        for (const gm of GEM_CATALOG) save.gems[gm.id] = (save.gems[gm.id] || 0) + 1;
        notify('🛠️ 已解锁全部 16 种植物种子且 8 种宝石各 +1！');
      }],
    ]);

    addSec('⚔️ 战场捷径', [
      ['全炮弹+50 & 满血 & 60s盾', () => {
        for (const pw of [2, 3, 5, 10, 20]) save.ammo[pw] = (save.ammo[pw] || 0) + 50;
        p.maxHp = playerMaxHp(save.tankUpgrades);
        p.hp = p.maxHp;
        p.shield = Math.max(p.shield, 60);
        notify('🛠️ 全炮弹 +50 发，满血并获 60 秒护盾！');
      }],
      ['秒清本波敌车', () => {
        if (enemies.length > 0) {
          enemies.forEach((e) => { e.hp = 0; e.dead = true; });
          enemies.length = 0;
          notify('🛠️ 已清空本波敌车，继续游戏即触发过波/营救！');
        } else {
          notify('🛠️ 当前波次没有敌方坦克哦');
        }
      }],
      ['跳到下一关', () => {
        save.n += 1;
        store();
        load(save.n);
        notify(`🛠️ 已直达第 ${save.n} 关！`);
      }],
    ]);

    addSec('♻️ 存档还原', [
      [resetArmed ? '⚠️ 再点一次确认清空重来！' : '清空测试存档（还原新档）', () => {
        if (!resetArmed) { resetArmed = true; return; }
        try { localStorage.removeItem(storageKey); } catch {}
        location.reload();
      }, true],
    ]);

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    btn(actions, '🏠 去乐园看效果', () => base(openCheatModal), true);
    btn(actions, '⬅️ 返回暂停', pauseGame);
    panel.append(actions);
  };
  renderCheat();
}
if (typeof window !== 'undefined') window.openCheatModal = openCheatModal;

function pauseGame() {
  stopSonicMic();
  show(sonicGate ? `📣 声波破门 · 《${sonicGate.poem.title}》` : poemStage ? `📜 古诗靶场 · 《${poemStage.poem.title}》` : `🪖 第 ${save.n} 关 · ${info.name}`);
  AUDIO.playVoice('v-pause-open', { cooldownMs: 3000 });
  panel.append(makeWalletStrip());
  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  btn(actions, '▶️ 继续', resume, true);
  btn(actions, save.sound ? '🔊 声音开' : '🔇 声音关', () => {
    save.sound = !save.sound;
    if (!save.sound) AUDIO.stopVoice();
    AUDIO.syncBgm();
    store();
    pauseGame();
  });
  btn(actions, save.bgm !== false ? '🎵 音乐开' : '🎵 音乐关', () => {
    save.bgm = save.bgm === false;
    AUDIO.syncBgm();
    store();
    pauseGame();
  });
  btn(actions, '📜 抽背诗单', openPoemCatalogModal);
  btn(actions, '🛒 仓库', () => shop());
  btn(actions, '🏠 乐园', () => base(pauseGame));
  if (DEBUG_MODE) btn(actions, '🛠️ 测试工具', openCheatModal);
  panel.append(actions);
  if (!canSave) panel.append('当前浏览器无法保存进度');

  // 隐藏入口：极低调的版本号小字，连点 5 下开启家长测试作弊面板（小朋友不易误触）
  const verEl = document.createElement('div');
  verEl.className = 'pause-ver-tap';
  verEl.textContent = 'v37 · 玩具岛';
  verEl.onclick = () => {
    const now = Date.now();
    verTapCount = (now - verTapAt < 1800) ? verTapCount + 1 : 1;
    verTapAt = now;
    if (verTapCount >= 5) {
      verTapCount = 0;
      AUDIO.playSfx('sfx-win', 0.7);
      openCheatModal();
    }
  };
  panel.append(verEl);
}

let lastFailReason = 'timeout';

// 血量归零或倒计时归零 -> 付修车/续时费保进度重打本小局，或免费重开本关（零卡死！）
function failModal(reason = 'timeout') {
  lastFailReason = reason;
  const isHp = reason === 'hp';
  const fee = waveRepairFee(save.n);
  AUDIO.playSfx('sfx-bounce', 0.85);
  AUDIO.playVoice(isHp ? 'v-repair' : 'v-time-up', { force: true });
  show(
    isHp ? `💥 第 ${wave} 小局坦克没血啦！` : `⏰ 第 ${wave} 小局时间到啦！`,
    `付 ${money(fee)} 修车续打可保留本小局进度，也可免费重开本关！`,
  );
  panel.append(makeWalletStrip());
  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  const repairBtn = btn(actions, `🔧 付 ${money(fee)} 满血续打本小局`, () => {
    if (save.cash < fee) {
      AUDIO.playSfx('sfx-bounce', 0.7);
      AUDIO.playVoice('v-base-need-money', { force: true });
      notify(`💰 钱包不够 ${money(fee)}，点「免费重开本关」赚零花钱吧！`);
      return;
    }
    let paidRepair = false;
    checkout(
      isHp ? `第 ${wave} 小局坦克修车` : `第 ${wave} 小局加时续战`,
      `<span class="checkout-emoji">${isHp ? '🔧' : '⏱️'}</span>`,
      fee,
      () => { paidRepair = true; },
      () => {
        if (!paidRepair) { failModal(lastFailReason); return; }
        resume();
        retryCurrentWave();
        ready = true;
        AUDIO.playVoice('v-repair-done', { force: true });
        notify(`🔧 修车完成！第 ${wave} 小局满血再战！`);
      },
    );
  }, save.cash >= fee);
  repairBtn.disabled = save.cash < fee;
  btn(actions, '🔁 免费重开本关', () => {
    resume();
    begin(false);
    ready = true;
    notify(`🪖 第 ${save.n} 关免费重新出发！`);
  }, save.cash < fee);
  btn(actions, '🛒 买强力炮弹', () => shop());
  btn(actions, '🏠 乐园基地', () => BASE_PARK.open(() => failModal(lastFailReason)));
  panel.append(actions);
}

function timeOutFail() {
  failModal('timeout');
}

function advanceToNextStage() {
  save.n = Math.max(1, Number(save.n) || 1) + 1;
  save.bestStage = Math.max(save.bestStage || 1, save.n);
  save.won = false;
  store();
  completed = false;
  resume();
  begin(true);
  ready = true;
  AUDIO.setBgmMode('battle');
  notify(`🪖 第 ${save.n} 关 · ${info.name}`);
}

function finishPoemStage() {
  const ps = poemStage;
  const poem = ps?.poem || POEM_CATALOG[0];
  poemStage = null;
  gateOpen = false;
  show(`📜 《${poem.title}》破封成功！`, `${poem.lines[0]}，${poem.lines[1]}。`);
  panel.append(makeWalletStrip());
  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  btn(actions, '🔊 再听一遍', () => AUDIO.speakPoem(poem));
  btn(actions, '🎲 再打一首古诗', () => {
    resume();
    ready = true;
    startGatePoemSeal(rand(POEM_CATALOG), true);
  });
  btn(actions, '➡️ 回到战场', () => {
    resume();
    begin(true);
    ready = true;
  }, true);
  panel.append(actions);
}

function victory() {
  show(save.n >= 13 ? `🏆 无限冠军第 ${save.n} 关胜利！` : `🎉 第 ${save.n} 关胜利！`);
  panel.append(makeWalletStrip());
  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  if (save.rescued.length > 0) {
    btn(actions, `🏠 回乐园放 ${save.rescued.length} 只下车`, () => BASE_PARK.open(victory), true);
  }
  btn(actions, '🛒 买炮弹', () => shop(), save.rescued.length === 0);
  btn(actions, `➡️ 开进第 ${save.n + 1} 关`, advanceToNextStage, save.rescued.length === 0);
  if (save.rescued.length === 0) {
    btn(actions, '🏠 乐园基地', () => BASE_PARK.open(victory));
  }
  panel.append(actions);
}

function finish() {
  completed = true;
  clearTime = 0;
  // 若有正在飞扑进车的小动物，先让它完成上车计入乘客舱
  for (const a of rescueAnims) {
    if (!a.landed) {
      a.landed = true;
      save.rescued.push({ icon: a.animal.icon, name: a.animal.name });
    }
  }
  rescueAnims = [];
  const clearBonus = (save.homes.includes(3) ? 200 : 100) + drops.reduce((s, d) => s + (d.cash || 0), 0);
  save.cash += clearBonus;
  // 🏦 若建成金币银行且有存款，每过一关自动涨 20% 成长利息！
  if (save.homes.includes(3) && save.bank && save.bank.principal > 0) {
    const res = accrueBankOnStageClear(save.bank);
    save.bank = res.bank;
    if (res.gained > 0) notify(`🏦 银行利息到账 +${money(res.gained)}！去乐园金库看看吧`);
  }
  save.wins++;
  save.won = true;
  store();
  AUDIO.playSfx('sfx-win', 0.85);
  AUDIO.playVoice('v-stage-win', { force: true });
  victory();
}

let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.035, prev ? (now - prev) / 1000 : 0.016);
  prev = now;
  try {
    if (!panel.open) {
      if (ready) tick(dt);
      draw();
    }
  } catch {}
}

resize();
window.onresize = resize;
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
bindControls();
begin();
requestAnimationFrame(frame);
if (save.won) {
  completed = true;
  draw();
  victory();
}

window.__GA__ = {
  version: 2,
  state: () => ({
    level: save.n,
    wave,
    hp: p.hp,
    cash: save.cash,
    shell: selectedShell,
    ammo: { ...save.ammo },
    enemies: enemies.map((e) => ({ progress: e.progress, max: e.max })),
    rescueDir: rescueMission?.dir?.label || null,
    time: t,
  }),
  status: () => (completed ? 'won' : 'playing'),
  progress: () => (completed ? 1 : (wave - 1) / 3),
  reset() {
    resume();
    ready = completed = false;
    begin();
    $('fire').firstElementChild.dataset.gaPrompt = 'fire';
    draw();
    return this.state();
  },
};
