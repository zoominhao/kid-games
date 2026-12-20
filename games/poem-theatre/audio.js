// Studio audio player powered by Sampo Audio Lab outputs:
// - Voice: MiniMax Speech 2.8 HD (Calm_Woman)
// - SFX: ElevenLabs Sound Effects v3 (real guzheng pluck & victory chime)
// Zero synthetic Web Audio oscillators!

export function createAudioSystem() {
  let sfxEnabled = true;
  let voiceEnabled = true;
  let voicePlayer = null;
  let sfxPlayer = null;
  let unlocked = false;
  let playSeq = 0;

  function ensurePlayers() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!voicePlayer) {
      voicePlayer = new Audio();
      voicePlayer.preload = 'auto';
      voicePlayer.playsInline = true;
    }
    if (!sfxPlayer) {
      sfxPlayer = new Audio();
      sfxPlayer.preload = 'auto';
      sfxPlayer.playsInline = true;
      sfxPlayer.volume = 0.65;
    }
  }

  function unlock() {
    ensurePlayers();
    if (unlocked || !sfxPlayer) return;
    unlocked = true;
    if (sfxPlayer.paused && !sfxPlayer.src) {
      sfxPlayer.muted = true;
      sfxPlayer.src = './voices/sfx-chime.mp3';
      sfxPlayer.play().then(() => {
        sfxPlayer.pause();
        sfxPlayer.currentTime = 0;
        sfxPlayer.muted = false;
      }).catch(() => {
        sfxPlayer.muted = false;
      });
    }
  }

  function playSfx(file, volume = 0.6) {
    if (!sfxEnabled) return;
    ensurePlayers();
    if (!sfxPlayer) return;
    try {
      sfxPlayer.pause();
      sfxPlayer.muted = false;
      sfxPlayer.volume = volume;
      sfxPlayer.src = `./voices/${file}.mp3`;
      sfxPlayer.currentTime = 0;
      const p = sfxPlayer.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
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
  }

  function playVoiceClip(clipId, _fallbackText = '', { force = false, onEnd = null } = {}) {
    if (!voiceEnabled && !force) {
      if (onEnd) onEnd();
      return;
    }
    ensurePlayers();
    if (!clipId || !voicePlayer) {
      if (onEnd) onEnd();
      return;
    }
    const seq = ++playSeq;
    try {
      voicePlayer.pause();
      voicePlayer.muted = false;
      voicePlayer.src = `./voices/${clipId}.mp3`;
      voicePlayer.currentTime = 0;
      voicePlayer.onended = () => {
        if (seq === playSeq && onEnd) onEnd();
      };
      const p = voicePlayer.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }

  return {
    unlock,
    playPaintBrush: () => playSfx('sfx-chime', 0.55),
    playLanternStep: () => playSfx('sfx-chime', 0.5),
    playStamp: () => playSfx('sfx-chime', 0.65),
    playSuccessArpeggio: () => playSfx('sfx-win', 0.72),
    playGentleOops: () => {},
    playVoiceClip,
    stopSpeech,
    setSfx(v) { sfxEnabled = Boolean(v); },
    setVoice(v) { voiceEnabled = Boolean(v); if (!voiceEnabled) stopSpeech(); },
    get sfxEnabled() { return sfxEnabled; },
    get voiceEnabled() { return voiceEnabled; },
  };
}
