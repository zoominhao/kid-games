// Guzheng-style pentatonic plucked Web Audio synthesizer + Neural Mandarin Poetry Narrator MP3s

// Chinese pentatonic scale (宫商角徵羽: C D E G A) across 2 octaves
const GUZHENG_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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
        player.src = './voices/fb-stamp-ok.mp3';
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
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && /Ting|Meijia|Xiaoxiao|Google/i.test(v.name)) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      null;
    return zhVoice;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    pickZhVoice();
    window.speechSynthesis.onvoiceschanged = pickZhVoice;
  }

  // Plucked guzheng-like string sound (triangle + soft harmonic decay)
  function pluck(index, delay = 0, volume = 0.16, duration = 0.65) {
    const ac = ensureCtx();
    if (!ac) return;
    const freq = GUZHENG_NOTES[Math.max(0, Math.min(GUZHENG_NOTES.length - 1, index))];
    const now = ac.currentTime + delay;

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
  }

  function playPaintBrush() {
    pluck(5, 0, 0.14, 0.45);
    pluck(7, 0.07, 0.14, 0.5);
    pluck(9, 0.14, 0.15, 0.65);
  }

  function playLanternStep(stepIdx) {
    pluck(5 + (stepIdx % 5), 0, 0.16, 0.42);
  }

  function playStamp() {
    pluck(7, 0, 0.16, 0.35);
    pluck(10, 0.08, 0.18, 0.6);
  }

  function playSuccessArpeggio() {
    [5, 6, 7, 8, 10].forEach((n, i) => pluck(n, i * 0.075, 0.16, 0.7));
  }

  function playGentleOops() {
    pluck(3, 0, 0.14, 0.25);
    pluck(1, 0.1, 0.12, 0.32);
  }

  function speakFallback(text) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 0.88;
      utter.pitch = 1.05;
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

  function playVoiceClip(clipId, fallbackText = '', { force = false, onEnd = null } = {}) {
    if (!voiceEnabled && !force) {
      if (onEnd) onEnd();
      return;
    }
    const player = ensureVoicePlayer();
    if (!clipId || !player) {
      if (fallbackText) speakFallback(fallbackText);
      if (onEnd) onEnd();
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
      player.onended = () => {
        if (seq === playSeq && onEnd) onEnd();
      };
      const p = player.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (seq === playSeq && fallbackText) speakFallback(fallbackText);
          if (seq === playSeq && onEnd) onEnd();
        });
      }
    } catch {
      if (seq === playSeq && fallbackText) speakFallback(fallbackText);
      if (seq === playSeq && onEnd) onEnd();
    }
  }

  return {
    unlock,
    playPaintBrush,
    playLanternStep,
    playStamp,
    playSuccessArpeggio,
    playGentleOops,
    playVoiceClip,
    stopSpeech,
    setSfx(v) { sfxEnabled = Boolean(v); },
    setVoice(v) { voiceEnabled = Boolean(v); if (!voiceEnabled) stopSpeech(); },
    get sfxEnabled() { return sfxEnabled; },
    get voiceEnabled() { return voiceEnabled; },
  };
}
