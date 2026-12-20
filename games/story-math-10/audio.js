// Web Audio playful synthesizer + Pre-generated Neural Mandarin Storyteller MP3s
// Falls back to SpeechSynthesis only if an MP3 clip is missing or fails.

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
      // Prime reusable audio element on iPad Safari without interrupting if already playing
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
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && /Ting|Meijia|Xiaoxiao|Google|Yating|Sin/i.test(v.name)) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      voices.find((v) => /^zh/i.test(v.lang)) ||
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

  function playBlockTap(num = 0) {
    const idx = Math.abs(Number(num) || 0) % PENTATONIC.length;
    playTone(PENTATONIC[idx], 0.12, 'triangle', 0.16);
  }

  function playOpTap(op) {
    playTone(op === '+' ? 659.25 : 440, 0.13, 'sine', 0.16);
    playTone(op === '+' ? 880 : 349.23, 0.12, 'triangle', 0.12, 0.06);
  }

  function playCountPop(count) {
    const idx = Math.max(0, Math.min(PENTATONIC.length - 1, count - 1));
    playTone(PENTATONIC[idx], 0.16, 'sine', 0.2);
  }

  function playStepDing() {
    playTone(783.99, 0.14, 'sine', 0.18, 0);
    playTone(1046.5, 0.22, 'triangle', 0.2, 0.08);
  }

  function playSuccessFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      playTone(f, i === 3 ? 0.42 : 0.16, 'triangle', 0.2, i * 0.09);
    });
    playTone(1318.51, 0.38, 'sine', 0.14, 0.27);
  }

  function playOops() {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  function playClear() {
    playTone(480, 0.08, 'sine', 0.12, 0);
    playTone(360, 0.1, 'sine', 0.1, 0.05);
  }

  function speakFallback(text, rate = 0.96) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = rate;
      utter.pitch = 1.08;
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
      try {
        window.speechSynthesis.cancel();
      } catch {}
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
    playBlockTap,
    playOpTap,
    playCountPop,
    playStepDing,
    playSuccessFanfare,
    playOops,
    playClear,
    playVoiceClip,
    speak: (text, opts = {}) => {
      if (!voiceEnabled && !opts.force) return;
      speakFallback(text, opts.rate || 0.96);
    },
    stopSpeech,
    setSfx(v) { sfxEnabled = Boolean(v); },
    setVoice(v) { voiceEnabled = Boolean(v); if (!voiceEnabled) stopSpeech(); },
    get sfxEnabled() { return sfxEnabled; },
    get voiceEnabled() { return voiceEnabled; },
  };
}
