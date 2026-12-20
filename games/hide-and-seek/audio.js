// 绘本捉迷藏 · 童趣音效 + 温柔中文语音播报

export function createSeekAudio() {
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

  function tone(freq, dur = 0.14, type = 'triangle', vol = 0.16, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playPeek() {
    tone(480, 0.08, 'sine', 0.13, 0);
  }

  function playTick() {
    tone(720, 0.05, 'triangle', 0.12, 0);
  }

  function playFound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.15, 'triangle', 0.18, i * 0.07);
    });
  }

  function playMiss() {
    tone(310, 0.12, 'sine', 0.12, 0);
    tone(250, 0.14, 'sine', 0.12, 0.08);
  }

  function speak(text) {
    if (!voiceEnabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.95;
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
    playPeek,
    playTick,
    playFound,
    playMiss,
    speak,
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
