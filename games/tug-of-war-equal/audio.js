// Web Audio referee whistle & playful playground SFX + Neural Storyteller MP3s

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export function createAudioSystem() {
  let ctx = null;
  let sfxEnabled = true;
  let voiceEnabled = true;
  let zhVoice = null;
  let voicePlayer = null;
  let voiceUnlocked = false;
  let playSeq = 0;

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

  function ensureVoicePlayer() {
    if (!voicePlayer && typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      voicePlayer = new Audio();
      voicePlayer.preload = 'auto';
      voicePlayer.playsInline = true;
    }
    return voicePlayer;
  }

  function unlock() {
    ensureCtx();
    const player = ensureVoicePlayer();
    if (player && !voiceUnlocked) {
      voiceUnlocked = true;
      if (player.paused && !player.src) {
        player.muted = true;
        player.src = './voices/num-1.mp3';
        player.play().then(() => {
          player.pause();
          player.currentTime = 0;
          player.muted = false;
        }).catch(() => {
          player.muted = false;
        });
      }
    }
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

  function playTone(freq, duration = 0.14, type = 'triangle', volume = 0.18, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Crisp referee pea-whistle trill!
  function playWhistle() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    const gain = ac.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2450, now);
    osc.frequency.exponentialRampToValueAtTime(2650, now + 0.08);
    osc.frequency.setValueAtTime(2550, now + 0.34);

    lfo.frequency.setValueAtTime(36, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.setValueAtTime(0.13, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.4);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.42);
    lfo.stop(now + 0.42);
  }

  function playBlockTap(num = 0) {
    playTone(PENTATONIC[Math.abs(Number(num) || 0) % PENTATONIC.length], 0.12, 'triangle', 0.16);
  }

  function playCountPop(count) {
    const idx = Math.max(0, Math.min(PENTATONIC.length - 1, count - 1));
    playTone(PENTATONIC[idx], 0.15, 'sine', 0.2);
  }

  function playMovePop(isUndo = false) {
    playTone(isUndo ? 440 : 659.25, 0.11, 'triangle', 0.16);
    playTone(isUndo ? 349.23 : 880, 0.12, 'sine', 0.14, 0.05);
  }

  function playSuccessFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, i === 3 ? 0.42 : 0.15, 'triangle', 0.2, i * 0.09);
    });
  }

  function playRopeYankOops() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.34);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  function playClear() {
    playTone(460, 0.08, 'sine', 0.12);
    playTone(340, 0.1, 'sine', 0.1, 0.05);
  }

  function speakFallback(text, rate = 0.96) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = rate;
      utter.pitch = 1.06;
      if (!zhVoice) pickZhVoice();
      if (zhVoice) utter.voice = zhVoice;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function stopSpeech() {
    playSeq += 1;
    if (voicePlayer) {
      try {
        voicePlayer.pause();
        voicePlayer.currentTime = 0;
      } catch {}
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  function playVoiceClip(clipId, fallbackText = '', { force = false } = {}) {
    if (!voiceEnabled && !force) return;
    const player = ensureVoicePlayer();
    if (!clipId || !player) {
      if (fallbackText) speakFallback(fallbackText);
      return;
    }
    const seq = ++playSeq;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      player.pause();
      player.muted = false;
      player.src = `./voices/${clipId}.mp3`;
      player.currentTime = 0;
      const p = player.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (seq === playSeq && fallbackText) speakFallback(fallbackText);
        });
      }
    } catch {
      if (seq === playSeq && fallbackText) speakFallback(fallbackText);
    }
  }

  return {
    unlock,
    playWhistle,
    playBlockTap,
    playCountPop,
    playMovePop,
    playSuccessFanfare,
    playRopeYankOops,
    playClear,
    playVoiceClip,
    stopSpeech,
    setSfx(v) { sfxEnabled = Boolean(v); },
    setVoice(v) { voiceEnabled = Boolean(v); if (!voiceEnabled) stopSpeech(); },
    get sfxEnabled() { return sfxEnabled; },
    get voiceEnabled() { return voiceEnabled; },
  };
}
