// Gentle soft chime Web Audio SFX + Natural Warm Mandarin Poetry Narrator MP3s

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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

  // Clean, soft single-sine wooden chime (short decay, never clashes with voice)
  function softChime(freq, delay = 0, volume = 0.09, duration = 0.14) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playPaintBrush() {
    softChime(659.25, 0, 0.08, 0.12);
    softChime(880.0, 0.06, 0.08, 0.14);
  }

  function playLanternStep(stepIdx) {
    softChime(PENTATONIC[stepIdx % PENTATONIC.length], 0, 0.1, 0.14);
  }

  function playStamp() {
    softChime(783.99, 0, 0.09, 0.12);
    softChime(1046.5, 0.07, 0.1, 0.16);
  }

  function playSuccessArpeggio() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => softChime(f, i * 0.07, 0.09, 0.18));
  }

  function playGentleOops() {
    softChime(392.0, 0, 0.08, 0.12);
    softChime(329.63, 0.08, 0.08, 0.15);
  }

  function speakFallback(text) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 0.94;
      utter.pitch = 1.0;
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
