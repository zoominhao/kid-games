// 绘本捉迷藏 · 拟真 Foley 音效（沙沙拨草/拉窗帘、木门开关、钟表滴答、铜铃、弹簧蹦出、礼炮掌声、金币叮当）

export function createSeekAudio() {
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
    const len = Math.floor(ac.sampleRate * 0.6);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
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

  function tone(freq, dur = 0.14, type = 'triangle', vol = 0.16, delay = 0, freqEnd = null) {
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

  function noiseBurst({ dur = 0.16, freqStart = 1200, freqEnd = 2400, q = 1.6, vol = 0.18, delay = 0, filterType = 'bandpass' } = {}) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);

    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + dur);
    }

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // 清脆木块点击音（切换场景/按钮手感）
  function playTap() {
    tone(620, 0.055, 'triangle', 0.13, 0, 460);
  }

  // 小动物“哒哒哒哒—咻！”轻快脚步跑去躲起来 + 钻进掩体沙沙声
  function playRunHide() {
    [420, 500, 460, 560, 640].forEach((f, i) => {
      tone(f, 0.055, 'triangle', 0.13, i * 0.095, f * 1.16);
    });
    // 钻进掩体的“咻+沙沙”
    tone(760, 0.16, 'sine', 0.12, 0.48, 280);
    noiseBurst({ dur: 0.2, freqStart: 900, freqEnd: 2400, vol: 0.16, delay: 0.52 });
  }

  // 魔法棒“叮铃铃咻~”变身藏进物品
  function playMagicHide() {
    [659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((f, i) => {
      tone(f, 0.12, 'sine', 0.12, i * 0.055);
    });
    noiseBurst({ dur: 0.18, freqStart: 3200, freqEnd: 1400, q: 2.2, vol: 0.09, delay: 0.22 });
  }

  // 真实沙沙拨草 / 拉窗帘 / 掀被子声
  function playRustle() {
    noiseBurst({ dur: 0.18, freqStart: 900, freqEnd: 2600, q: 1.4, vol: 0.2, delay: 0 });
    noiseBurst({ dur: 0.14, freqStart: 1800, freqEnd: 1100, q: 1.8, vol: 0.14, delay: 0.09 });
  }

  // 木箱掀盖 / 敲桌子咚咚声
  function playWoodOpen() {
    tone(190, 0.1, 'triangle', 0.2, 0, 95);
    tone(280, 0.09, 'sine', 0.14, 0.07, 410);
  }

  // 树洞木门“砰咔！”关上
  function playDoorSlam() {
    tone(160, 0.13, 'triangle', 0.22, 0, 68);
    noiseBurst({ dur: 0.08, freqStart: 600, freqEnd: 260, q: 1.0, vol: 0.18, delay: 0 });
  }

  // 树洞木门“吱呀—咔！”推开
  function playDoorOpen() {
    tone(320, 0.2, 'sawtooth', 0.055, 0, 560);
    tone(560, 0.16, 'sine', 0.08, 0.16, 440);
    noiseBurst({ dur: 0.09, freqStart: 1400, freqEnd: 800, q: 1.8, vol: 0.1, delay: 0.02 });
  }

  // 真实老式机械钟“滴答”拨针声
  function playTick() {
    tone(1100, 0.028, 'square', 0.08, 0, 520);
    noiseBurst({ dur: 0.03, freqStart: 2800, freqEnd: 1800, q: 2.0, vol: 0.11, delay: 0 });
  }

  // 金色铜门铃“叮—咚—”（双泛音钟声）
  function playBell() {
    // 叮
    tone(1046.5, 0.28, 'sine', 0.18, 0);
    tone(2093.0, 0.18, 'sine', 0.07, 0);
    tone(2820.0, 0.12, 'sine', 0.04, 0);
    // 咚
    tone(783.99, 0.42, 'sine', 0.18, 0.18);
    tone(1567.98, 0.24, 'sine', 0.07, 0.18);
  }

  // 卡通弹簧“啵！叮叮！”惊喜蹦出音（找到其中一只）
  function playPopSurprise() {
    tone(240, 0.11, 'sine', 0.2, 0, 780);
    tone(880, 0.14, 'triangle', 0.18, 0.08);
    tone(1318.51, 0.2, 'sine', 0.16, 0.15);
  }

  // 硬币“叮当！”落袋声
  function playCoin() {
    tone(1318.51, 0.09, 'sine', 0.15, 0);
    tone(1760.0, 0.24, 'sine', 0.16, 0.07);
  }

  // 抓到啦彻底过关！弹簧蹦出 + 礼炮砰 + 欢快凯旋旋律 + 模拟掌声 + 金币入袋
  function playFound() {
    // 1) 礼炮“砰！” + 卡通弹簧蹦出
    noiseBurst({ dur: 0.12, freqStart: 1200, freqEnd: 320, q: 0.9, vol: 0.24, delay: 0 });
    tone(220, 0.12, 'sine', 0.2, 0.02, 740);

    // 2) 欢快明亮凯旋旋律
    const melody = [
      { f: 523.25, t: 0.08, d: 0.13 },
      { f: 659.25, t: 0.17, d: 0.13 },
      { f: 783.99, t: 0.26, d: 0.13 },
      { f: 1046.5, t: 0.36, d: 0.28 },
      { f: 987.77, t: 0.52, d: 0.12 },
      { f: 1046.5, t: 0.62, d: 0.36 },
    ];
    melody.forEach((n) => tone(n.f, n.d, 'triangle', 0.19, n.t));

    // 3) 轻快小掌声（几下错落的滤波拍手声）
    [0.24, 0.33, 0.41, 0.5, 0.59, 0.68].forEach((t, idx) => {
      noiseBurst({
        dur: 0.06,
        freqStart: 1300 + (idx % 3) * 260,
        freqEnd: 950,
        q: 1.5,
        vol: 0.11,
        delay: t,
      });
    });

    // 4) 结尾金币叮当入袋
    tone(1318.51, 0.08, 'sine', 0.14, 0.82);
    tone(1760.0, 0.22, 'sine', 0.15, 0.89);
  }

  // 翻开是空的俏皮“啵呜~”
  function playMiss() {
    tone(380, 0.11, 'sine', 0.14, 0, 260);
    tone(260, 0.15, 'triangle', 0.13, 0.09, 195);
  }

  function speak(text) {
    if (!voiceEnabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.96;
      u.pitch = 1.12;
      if (!zhVoice) pickZhVoice();
      if (zhVoice) u.voice = zhVoice;
      window.speechSynthesis.speak(u);
    } catch {
      // 忽略
    }
  }

  return {
    unlock: () => ensureCtx(),
    playTap,
    playRunHide,
    playMagicHide,
    playRustle,
    playWoodOpen,
    playDoorSlam,
    playDoorOpen,
    playTick,
    playBell,
    playPopSurprise,
    playCoin,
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
