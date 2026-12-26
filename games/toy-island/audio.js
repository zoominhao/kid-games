// Studio Human Voice & Real Toy SFX Audio Player (Sampo Audio Lab MP3s)
// Zero browser speechSynthesis & zero Web Audio oscillators!

const AUDIO = (() => {
  let voicePlayer = null;
  const sfxPool = [];
  let sfxCursor = 0;
  let unlocked = false;
  let lastVoiceAt = 0;
  let lastVoiceKey = '';
  let voiceSeq = 0;

  function ensurePlayers() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!voicePlayer) {
      voicePlayer = new Audio();
      voicePlayer.preload = 'auto';
      voicePlayer.playsInline = true;
      voicePlayer.volume = 0.95;
    }
    if (!sfxPool.length) {
      for (let i = 0; i < 4; i++) {
        const a = new Audio();
        a.preload = 'auto';
        a.playsInline = true;
        a.volume = 0.7;
        sfxPool.push(a);
      }
    }
  }

  function unlock() {
    ensurePlayers();
    if (unlocked || !sfxPool.length) return;
    unlocked = true;
    const p = sfxPool[0];
    if (p && p.paused && !p.src) {
      p.muted = true;
      p.src = './voices/sfx-select.mp3';
      p.play().then(() => {
        p.pause();
        p.currentTime = 0;
        p.muted = false;
      }).catch(() => {
        p.muted = false;
      });
    }
  }

  function playSfx(name, volume = 0.7) {
    if (typeof save !== 'undefined' && !save.sound) return;
    ensurePlayers();
    if (!sfxPool.length) return;
    const player = sfxPool[sfxCursor % sfxPool.length];
    sfxCursor++;
    try {
      player.pause();
      player.muted = false;
      player.volume = volume;
      player.src = `./voices/${name}.mp3`;
      player.currentTime = 0;
      const pr = player.play();
      if (pr && typeof pr.catch === 'function') pr.catch(() => {});
    } catch {}
  }

  function playVoice(clipId, { force = false, cooldownMs = 1400 } = {}) {
    if (typeof save !== 'undefined' && !save.sound) return;
    if (!clipId) return;
    ensurePlayers();
    if (!voicePlayer) return;
    const now = Date.now();
    if (!force && !voicePlayer.paused && now - lastVoiceAt < cooldownMs) return;
    if (!force && clipId === lastVoiceKey && now - lastVoiceAt < 3200) return;
    lastVoiceAt = now;
    lastVoiceKey = clipId;
    voiceSeq++;
    try {
      voicePlayer.onended = null;
      voicePlayer.pause();
      voicePlayer.muted = false;
      voicePlayer.src = `./voices/${clipId}.mp3`;
      voicePlayer.currentTime = 0;
      const pr = voicePlayer.play();
      if (pr && typeof pr.catch === 'function') pr.catch(() => {});
    } catch {}
  }

  // 队列连续播报多条真人语音（兼容 iPad Safari 单 Audio 连续切换）
  function playVoiceSequence(clipIds, { force = true } = {}) {
    if (typeof save !== 'undefined' && !save.sound) return;
    const queue = (clipIds || []).filter(Boolean);
    if (!queue.length) return;
    ensurePlayers();
    if (!voicePlayer) return;
    const now = Date.now();
    if (!force && !voicePlayer.paused && now - lastVoiceAt < 1000) return;
    lastVoiceAt = now;
    lastVoiceKey = queue.join(',');
    const seq = ++voiceSeq;

    let idx = 0;
    const playNext = () => {
      if (seq !== voiceSeq || idx >= queue.length) {
        if (voicePlayer) voicePlayer.onended = null;
        return;
      }
      const clip = queue[idx++];
      try {
        voicePlayer.pause();
        voicePlayer.muted = false;
        voicePlayer.src = `./voices/${clip}.mp3`;
        voicePlayer.currentTime = 0;
        voicePlayer.onended = () => {
          if (seq === voiceSeq) playNext();
        };
        const pr = voicePlayer.play();
        if (pr && typeof pr.catch === 'function') pr.catch(() => {});
      } catch {}
    };
    playNext();
  }

  function stopVoice() {
    voiceSeq++;
    if (!voicePlayer) return;
    try {
      voicePlayer.onended = null;
      voicePlayer.pause();
      voicePlayer.currentTime = 0;
    } catch {}
  }

  return { unlock, playSfx, playVoice, playVoiceSequence, stopVoice };
})();
