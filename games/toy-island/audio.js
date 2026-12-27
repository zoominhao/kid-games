// Studio Human Voice & Real Toy SFX Engine (Web Audio API decoded AudioBuffers)
// Eliminates iPad Safari <audio> autoplay blocks and media pipeline stalls!

const AUDIO = (() => {
  let ctx = null;
  let unlocked = false;
  const bufferCache = new Map();
  const loadingMap = new Map();
  let currentVoiceSrc = null;
  let voiceSeq = 0;
  let lastVoiceAt = 0;
  let lastVoiceKey = '';

  function ensureCtx() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    const ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!unlocked) {
      unlocked = true;
      try {
        // 播放 1 帧静音采样，彻底解锁 iPad Safari 的 Web Audio 输出
        const buf = ac.createBuffer(1, 1, 22050);
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.connect(ac.destination);
        src.start(0);
      } catch {}
      // 预热高频音效，保证首枪 0 延迟，并温和启动八音盒 BGM
      ['sfx-shoot', 'sfx-hit', 'sfx-bounce', 'sfx-boom', 'sfx-select', 'sfx-coin', 'sfx-win', 'v-welcome'].forEach(loadClip);
      setTimeout(syncBgm, 120);
    }
  }

  // 全局任意一次触屏/点击即刻自动解锁 iPad 声音
  if (typeof document !== 'undefined') {
    const autoUnlock = () => unlock();
    document.addEventListener('touchstart', autoUnlock, { capture: true, passive: true });
    document.addEventListener('pointerdown', autoUnlock, { capture: true, passive: true });
    document.addEventListener('keydown', autoUnlock, { capture: true, passive: true });
  }

  function loadClip(name) {
    if (!name) return Promise.resolve(null);
    if (bufferCache.has(name)) return Promise.resolve(bufferCache.get(name));
    if (loadingMap.has(name)) return loadingMap.get(name);
    const ac = ensureCtx();
    if (!ac || typeof fetch === 'undefined') return Promise.resolve(null);

    const p = fetch(`./voices/${name}.mp3`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((ab) => new Promise((resolve, reject) => {
        // 兼容旧版 Safari 回调式与新版 Promise 式 decodeAudioData
        let done = false;
        const ok = (buf) => { if (!done) { done = true; resolve(buf); } };
        const fail = (err) => { if (!done) { done = true; reject(err); } };
        const ret = ac.decodeAudioData(ab, ok, fail);
        if (ret && typeof ret.then === 'function') ret.then(ok, fail);
      }))
      .then((decoded) => {
        bufferCache.set(name, decoded);
        loadingMap.delete(name);
        return decoded;
      })
      .catch(() => {
        loadingMap.delete(name);
        return null;
      });

    loadingMap.set(name, p);
    return p;
  }

  function playBuffer(buf, volume = 0.85, onEnd = null) {
    const ac = ensureCtx();
    if (!ac || !buf) {
      if (onEnd) onEnd();
      return null;
    }
    try {
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buf;
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(ac.destination);
      src.onended = () => {
        try { src.disconnect(); gain.disconnect(); } catch {}
        if (onEnd) onEnd();
      };
      src.start(0);
      return src;
    } catch {
      if (onEnd) onEnd();
      return null;
    }
  }

  function stopVoice() {
    voiceSeq++;
    if (currentVoiceSrc) {
      try {
        currentVoiceSrc.onended = null;
        currentVoiceSrc.stop(0);
        currentVoiceSrc.disconnect();
      } catch {}
      currentVoiceSrc = null;
    }
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    } catch {}
  }

  function playSfx(name, volume = 0.72) {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    loadClip(name).then((buf) => {
      if (!buf || (typeof save !== 'undefined' && !save.sound)) return;
      playBuffer(buf, volume);
    });
  }

  function playVoice(clipId, { force = false, cooldownMs = 1400 } = {}) {
    if (typeof save !== 'undefined' && !save.sound) return;
    if (!clipId) return;
    unlock();
    const now = Date.now();
    if (!force && currentVoiceSrc && now - lastVoiceAt < cooldownMs) return;
    if (!force && clipId === lastVoiceKey && now - lastVoiceAt < 3200) return;
    lastVoiceAt = now;
    lastVoiceKey = clipId;
    stopVoice();
    const seq = voiceSeq;
    loadClip(clipId).then((buf) => {
      if (seq !== voiceSeq || !buf || (typeof save !== 'undefined' && !save.sound)) return;
      duckBgm(true);
      currentVoiceSrc = playBuffer(buf, 0.96, () => {
        if (seq === voiceSeq) {
          currentVoiceSrc = null;
          duckBgm(false);
        }
      });
    });
  }

  // 队列连续播报多条真人语音（基于 Web Audio，在 iPad Safari 100% 稳定续播）
  function playVoiceSequence(clipIds, { force = true } = {}) {
    if (typeof save !== 'undefined' && !save.sound) return;
    const queue = (clipIds || []).filter(Boolean);
    if (!queue.length) return;
    unlock();
    const now = Date.now();
    if (!force && currentVoiceSrc && now - lastVoiceAt < 1000) return;
    lastVoiceAt = now;
    lastVoiceKey = queue.join(',');
    stopVoice();
    const seq = voiceSeq;
    // 并行预加载队列里所有音频，衔接无缝零停顿
    queue.forEach(loadClip);

    let idx = 0;
    const next = () => {
      if (seq !== voiceSeq || idx >= queue.length) {
        if (seq === voiceSeq) currentVoiceSrc = null;
        return;
      }
      const id = queue[idx++];
      loadClip(id).then((buf) => {
        if (seq !== voiceSeq || (typeof save !== 'undefined' && !save.sound)) return;
        if (!buf) { next(); return; }
        currentVoiceSrc = playBuffer(buf, 0.96, () => {
          if (seq === voiceSeq) next();
        });
      });
    };
    next();
  }

  // 朗读任意一首小学生古诗：优先播放录制的 MiniMax 真人 MP3，未录音的其余 69 首平滑调用中文语音朗读！
  function speakText(text) {
    if (typeof save !== 'undefined' && !save.sound) return;
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.88;
      u.pitch = 1.08;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function speakPoem(poem, prefixClip = null) {
    if (!poem || (typeof save !== 'undefined' && !save.sound)) return;
    if (poem.voice) {
      if (prefixClip) playVoiceSequence([prefixClip, poem.voice], { force: true });
      else playVoice(poem.voice, { force: true });
      return;
    }
    const readStr = `${poem.title}。${poem.lines[0]}，${poem.lines[1]}。`;
    if (prefixClip) {
      unlock();
      stopVoice();
      const seq = voiceSeq;
      loadClip(prefixClip).then((buf) => {
        if (seq !== voiceSeq || (typeof save !== 'undefined' && !save.sound)) return;
        if (!buf) { speakText(readStr); return; }
        currentVoiceSrc = playBuffer(buf, 0.96, () => {
          if (seq === voiceSeq) {
            currentVoiceSrc = null;
            speakText(readStr);
          }
        });
      });
    } else {
      stopVoice();
      speakText(readStr);
    }
  }

  // 🎼 实时 Web Audio 彩虹木琴音阶合成（清脆木质共鸣，零延迟适配 iPad Safari）
  function playNote(freq = 523.25, dur = 0.42) {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const overtone = ac.createOscillator();
      const gain = ac.createGain();
      const overGain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      overGain.gain.setValueAtTime(0.001, now);
      overGain.gain.exponentialRampToValueAtTime(0.1, now + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.55);
      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ac.destination);
      overGain.connect(ac.destination);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + dur + 0.02);
      overtone.stop(now + dur + 0.02);
    } catch {}
  }

  // 🪖 玩具坦克柔和发动机低鸣（只在移动时响起，一停立刻平滑静音，不吵不闹）
  let engineNodes = null;
  function setEngineMoving(active) {
    const want = Boolean(active) && !(typeof save !== 'undefined' && !save.sound);
    if (!want) {
      if (engineNodes && ctx) {
        try {
          engineNodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
        } catch {}
      }
      return;
    }
    const ac = ensureCtx();
    if (!ac || ac.state !== 'running') return;
    if (!engineNodes) {
      try {
        const osc = ac.createOscillator();
        const lfo = ac.createOscillator();
        const lfoGain = ac.createGain();
        const filter = ac.createBiquadFilter();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 54;
        lfo.type = 'sine';
        lfo.frequency.value = 11;
        lfoGain.gain.value = 8;
        filter.type = 'lowpass';
        filter.frequency.value = 155;
        gain.gain.value = 0.0001;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        osc.start();
        lfo.start();
        engineNodes = { osc, lfo, gain };
      } catch {
        return;
      }
    }
    try {
      engineNodes.gain.gain.setTargetAtTime(0.075, ac.currentTime, 0.06);
    } catch {}
  }

  // 💥 玩家坦克自己被击中时的专属金属沉闷撞击音效（与命中敌车区分开！）
  function playPlayerHit() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const clang = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      clang.type = 'square';
      clang.frequency.setValueAtTime(340, now);
      clang.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      clang.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      clang.start(now);
      osc.stop(now + 0.26);
      clang.stop(now + 0.26);
    } catch {}
  }

  // 🏪 超市收银台扫码「嘀！」声
  function playBeep() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1520, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.1);
    } catch {}
  }

  // 🧾 收银箱「叮！」+ 热敏小票机「滋滋滋」出纸声
  function playReceiptPrint() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      // 1. 清脆收银铃声（双泛音叮当）
      for (const [freq, vol, dur] of [[1760, 0.22, 0.36], [2637, 0.12, 0.28]]) {
        const bell = ac.createOscillator();
        const bg = ac.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(freq, now);
        bg.gain.setValueAtTime(0.001, now);
        bg.gain.exponentialRampToValueAtTime(vol, now + 0.01);
        bg.gain.exponentialRampToValueAtTime(0.001, now + dur);
        bell.connect(bg); bg.connect(ac.destination);
        bell.start(now); bell.stop(now + dur + 0.02);
      }
      // 2. 0.12s 后热敏纸「滋滋滋」机械吐纸声（短白噪脉冲）
      const len = Math.floor(ac.sampleRate * 0.34);
      const nbuf = ac.createBuffer(1, len, ac.sampleRate);
      const ch = nbuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI) * (0.55 + 0.45 * Math.sin(i * 0.045));
        ch[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      const nsrc = ac.createBufferSource();
      const filter = ac.createBiquadFilter();
      const ng = ac.createGain();
      filter.type = 'bandpass';
      filter.frequency.value = 1900;
      nsrc.buffer = nbuf;
      ng.gain.value = 0.24;
      nsrc.connect(filter); filter.connect(ng); ng.connect(ac.destination);
      nsrc.start(now + 0.12);
    } catch {}
  }

  // 🕹️ 抓娃娃机投币「叮当」入槽声
  function playCoinSlot() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      for (const [t, f] of [[0, 1480], [0.065, 2220], [0.13, 2960]]) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.exponentialRampToValueAtTime(0.18, now + t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.14);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now + t); osc.stop(now + t + 0.16);
      }
    } catch {}
  }

  // ⚙️ 机械爪 / 转盘电机轻鸣
  function playClawMotor(dur = 0.14, pitch = 210) {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const flt = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.linearRampToValueAtTime(pitch * 1.12, now + dur);
      flt.type = 'bandpass';
      flt.frequency.value = 520;
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(flt); flt.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch {}
  }

  // 🚂 货运小火车双音汽笛「呜—呜—！」
  function playTrainWhistle() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      for (const start of [0, 0.24]) {
        for (const freq of [523.25, 659.25]) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + start);
          g.gain.setValueAtTime(0.001, now + start);
          g.gain.exponentialRampToValueAtTime(0.14, now + start + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, now + start + 0.2);
          osc.connect(g); g.connect(ac.destination);
          osc.start(now + start); osc.stop(now + start + 0.22);
        }
      }
    } catch {}
  }

  // 🐦 布谷鸟钟楼报时「布—谷！」
  function playCuckoo() {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      for (const [t, f, d] of [[0, 784, 0.14], [0.18, 622.25, 0.22]]) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + t);
        g.gain.setValueAtTime(0.001, now + t);
        g.gain.exponentialRampToValueAtTime(0.24, now + t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + d);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now + t); osc.stop(now + t + d + 0.02);
      }
    } catch {}
  }

  // 🚿 温室水壶洒水 / 车库喷漆嘶嘶声
  function playSpray(high = false) {
    if (typeof save !== 'undefined' && !save.sound) return;
    unlock();
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const len = Math.floor(ac.sampleRate * 0.28);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.25;
      }
      const src = ac.createBufferSource();
      const flt = ac.createBiquadFilter();
      const g = ac.createGain();
      src.buffer = buf;
      flt.type = 'bandpass';
      flt.frequency.value = high ? 2800 : 1200;
      g.gain.value = 0.22;
      src.connect(flt); flt.connect(g); g.connect(ac.destination);
      src.start(now);
    } catch {}
  }

  // 🎵 任天堂绘本风轻柔八音盒/马林巴 BGM（战场欢快 / 乐园梦幻，播报真人语音时自动压低闪避！）
  let bgmTimer = 0;
  let bgmGain = null;
  let bgmMode = 'battle';
  let bgmStep = 0;
  let bgmDucked = false;
  const BGM_TUNES = {
    battle: {
      ms: 360,
      notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
              523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0],
    },
    park: {
      ms: 520,
      notes: [523.25, 392.0, 659.25, 392.0, 698.46, 440.0, 659.25, 392.0,
              587.33, 392.0, 523.25, 659.25, 783.99, 0, 659.25, 0],
    },
  };

  function isBgmAllowed() {
    if (typeof save !== 'undefined' && (!save.sound || save.bgm === false)) return false;
    return unlocked;
  }

  function duckBgm(duck) {
    bgmDucked = Boolean(duck);
    if (!bgmGain || !ctx) return;
    try {
      const target = !isBgmAllowed() ? 0.0001 : (bgmDucked ? 0.011 : 0.044);
      bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.09);
    } catch {}
  }

  function playBgmTick() {
    if (!isBgmAllowed()) { duckBgm(false); return; }
    const ac = ensureCtx();
    if (!ac || ac.state !== 'running') return;
    if (!bgmGain) {
      bgmGain = ac.createGain();
      bgmGain.gain.value = bgmDucked ? 0.011 : 0.044;
      bgmGain.connect(ac.destination);
    }
    const tune = BGM_TUNES[bgmMode] || BGM_TUNES.battle;
    const freq = tune.notes[bgmStep % tune.notes.length];
    bgmStep++;
    if (!freq) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const env = ac.createGain();
      osc.type = bgmMode === 'park' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(1.0, now + 0.018);
      env.gain.exponentialRampToValueAtTime(0.001, now + (bgmMode === 'park' ? 0.48 : 0.28));
      osc.connect(env); env.connect(bgmGain);
      osc.start(now); osc.stop(now + 0.52);
    } catch {}
  }

  function syncBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = 0; }
    if (!isBgmAllowed()) { duckBgm(false); return; }
    const tune = BGM_TUNES[bgmMode] || BGM_TUNES.battle;
    duckBgm(Boolean(currentVoiceSrc));
    bgmTimer = setInterval(playBgmTick, tune.ms);
  }

  function setBgmMode(mode) {
    bgmMode = mode === 'park' ? 'park' : 'battle';
    bgmStep = 0;
    syncBgm();
  }

  function preloadVoices(clipIds) {
    for (const id of (clipIds || [])) loadClip(id);
  }

  return {
    unlock, playSfx, playVoice, playVoiceSequence, speakText, speakPoem,
    playNote, setEngineMoving, playPlayerHit, playBeep, playReceiptPrint,
    playCoinSlot, playClawMotor, playTrainWhistle, playCuckoo, playSpray,
    setBgmMode, syncBgm, preloadVoices, stopVoice,
  };
})();
