// Clean MP3-only audio system (studio chimes + clear Mandarin syllable MP3s, zero eerie synth waves)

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
      sfxPlayer.volume = 0.5;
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

  function playSfx(file, volume = 0.45) {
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

  function stopVoice() {
    playSeq += 1;
    if (voicePlayer) {
      try {
        voicePlayer.pause();
        voicePlayer.currentTime = 0;
      } catch {}
    }
  }

  function playVoice(clipId, { force = false } = {}) {
    if (!voiceEnabled && !force) return;
    ensurePlayers();
    if (!clipId || !voicePlayer) return;
    const seq = ++playSeq;
    try {
      voicePlayer.pause();
      voicePlayer.muted = false;
      voicePlayer.src = `./voices/${clipId}.mp3`;
      voicePlayer.currentTime = 0;
      const p = voicePlayer.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => { if (seq !== playSeq) return; });
      }
    } catch {}
  }

  return {
    unlock,
    playTap: () => playSfx('sfx-chime', 0.42),
    playWin: () => playSfx('sfx-win', 0.58),
    playVoice,
    stopVoice,
    setSfx(v) { sfxEnabled = Boolean(v); },
    setVoice(v) { voiceEnabled = Boolean(v); if (!voiceEnabled) stopVoice(); },
    get sfxEnabled() { return sfxEnabled; },
    get voiceEnabled() { return voiceEnabled; },
  };
}
