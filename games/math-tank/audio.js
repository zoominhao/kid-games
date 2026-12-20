// 算术坦克大战 · Web Audio 音效 + 中文语音播报

export function createTankAudio() {
  let ctx = null;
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

  function unlock() {
    ensureCtx();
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
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playShoot() {
    tone(420, 0.1, 'square', 0.1, 0, 140);
  }

  function playHitGood() {
    tone(523.25, 0.1, 'triangle', 0.18, 0);
    tone(659.25, 0.1, 'triangle', 0.18, 0.07);
    tone(783.99, 0.16, 'triangle', 0.2, 0.14);
    tone(1046.5, 0.22, 'sine', 0.18, 0.22);
  }

  function playHitBounce() {
    tone(260, 0.12, 'sawtooth', 0.1, 0, 180);
  }

  function playPickup() {
    tone(660, 0.09, 'sine', 0.16, 0);
    tone(990, 0.16, 'sine', 0.18, 0.08);
  }

  function playCoin() {
    tone(1174.66, 0.08, 'sine', 0.16, 0);
    tone(1567.98, 0.18, 'sine', 0.18, 0.07);
  }

  function playBuy() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      tone(f, 0.14, 'triangle', 0.18, idx * 0.08);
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
      // 忽略浏览器语音权限限制
    }
  }

  return {
    unlock,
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
