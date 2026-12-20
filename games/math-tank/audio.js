// 算术坦克大战 · 拟真玩具炮击 / 爆破 / 金属弹开 / 装弹 / 金币音效 + 中文语音

export function createTankAudio() {
  let ctx = null;
  let noiseBuf = null;
  let sfxEnabled = true;
  let voiceEnabled = true;
  let zhVoice = null;

  function ensureCtx() {
    if (!sfxEnabled) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.5);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function pickZhVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    zhVoice =
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && /Ting|Meijia|Xiaoxiao|Google|Yating/i.test(v.name)) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      null;
    return zhVoice;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    pickZhVoice();
    window.speechSynthesis.onvoiceschanged = pickZhVoice;
  }

  function tone(freq, dur = 0.12, type = 'triangle', vol = 0.16, delay = 0, freqEnd = null) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, freqStart, freqEnd, vol, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // 玩具坦克发射“砰！”（低频炮击冲击 + 短促噪声）
  function playShoot() {
    tone(210, 0.13, 'triangle', 0.22, 0, 58);
    noiseBurst(0.09, 1800, 320, 0.2, 0);
  }

  // 命中正确答案！玩具爆破 + 凯旋和弦 + 硬币叮当
  function playHitGood() {
    noiseBurst(0.16, 1400, 220, 0.24, 0);
    tone(140, 0.14, 'sine', 0.2, 0, 48);
    tone(523.25, 0.11, 'triangle', 0.18, 0.06);
    tone(659.25, 0.11, 'triangle', 0.18, 0.13);
    tone(783.99, 0.14, 'triangle', 0.19, 0.2);
    tone(1046.5, 0.26, 'sine', 0.18, 0.28);
  }

  // 打错盾牌金属弹开“咣当—嗡！”
  function playHitBounce() {
    tone(520, 0.14, 'triangle', 0.15, 0, 310);
    tone(785, 0.11, 'sine', 0.1, 0, 490);
    noiseBurst(0.05, 2200, 900, 0.1, 0);
  }

  // 装弹“咔嚓—叮！”
  function playPickup() {
    noiseBurst(0.045, 2400, 1200, 0.14, 0);
    tone(620, 0.08, 'triangle', 0.15, 0.03);
    tone(987.77, 0.16, 'sine', 0.17, 0.09);
  }

  // 硬币“叮当！”
  function playCoin() {
    tone(1318.51, 0.08, 'sine', 0.16, 0);
    tone(1760.0, 0.2, 'sine', 0.18, 0.065);
  }

  // 商店结账成功欢呼
  function playBuy() {
    playCoin();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      tone(f, 0.15, 'triangle', 0.18, 0.14 + idx * 0.08);
    });
  }

  function speak(text) {
    if (!voiceEnabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.96;
      u.pitch = 1.1;
      if (!zhVoice) pickZhVoice();
      if (zhVoice) u.voice = zhVoice;
      window.speechSynthesis.speak(u);
    } catch {
      // 忽略
    }
  }

  return {
    unlock: () => ensureCtx(),
    playShoot,
    playHitGood,
    playHitBounce,
    playPickup,
    playCoin,
    playBuy,
    speak,
    isSfxEnabled: () => sfxEnabled,
    isVoiceEnabled: () => voiceEnabled,
    toggleSfx: () => { sfxEnabled = !sfxEnabled; return sfxEnabled; },
    toggleVoice: () => {
      voiceEnabled = !voiceEnabled;
      if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return voiceEnabled;
    },
  };
}
