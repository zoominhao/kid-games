// 绘本捉迷藏 · 实景互动主控逻辑（1-2-3躲藏动画 + 实景翻找 + 拨钟开门 + 撒花）

import { createSeekAudio } from './audio.js';
import {
  BEDROOM_SPOTS,
  SCENES,
  formatMoney,
  generateRound,
  loadWalletJiao,
  saveWalletJiao,
} from './scenes-data.js';
import { renderBedroomScene, renderPlayroomScene } from './scene-room.js';
import {
  renderClockTreeScene,
  renderMagicForestScene,
  renderPatternTrailScene,
} from './scene-forest.js';

const app = document.getElementById('app');
const confettiLayer = document.getElementById('confetti');
const audio = createSeekAudio();

const initialScene = (() => {
  try {
    const q = new URLSearchParams(window.location.search).get('scene');
    return SCENES.some((s) => s.id === q) ? q : 'position';
  } catch {
    return 'position';
  }
})();

const state = {
  sceneId: initialScene,
  round: null,
  stars: 0,
  walletJiao: loadWalletJiao(),
  clockHour: 12,
  clockMinute: 0,
  hidingAnim: false,
  feedback: { text: '1、2、3 躲好啦，点击画面里的藏身处找找看！', kind: '' },
  locked: false,
};

let hideTimer = null;

function launchConfetti(big = true) {
  confettiLayer.innerHTML = '';
  const colors = ['#EA580C', '#2F9E44', '#0284C7', '#F59E0B', '#EC4899', '#A855F7', '#FACC15'];
  const count = big ? 48 : 20;
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `${-10 - Math.random() * 30}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.width = `${8 + Math.random() * 7}px`;
    piece.style.height = `${10 + Math.random() * 9}px`;
    piece.style.animationDelay = `${Math.random() * 0.32}s`;
    confettiLayer.appendChild(piece);
  }
  setTimeout(() => { confettiLayer.innerHTML = ''; }, 1650);
}

function showCelebrateToast(text) {
  const existing = document.querySelector('.celebrate-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'celebrate-toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

function setFeedback(text, kind = '') {
  state.feedback = { text, kind };
  const el = document.getElementById('feedbackBanner');
  if (el) {
    el.textContent = text;
    el.className = `feedback-banner ${kind}`;
  }
}

function startNewRound(shouldSpeak = true) {
  clearTimeout(hideTimer);
  state.round = generateRound(state.sceneId);
  state.locked = false;
  state.hidingAnim = true;

  if (state.sceneId === 'clock') {
    state.clockHour = (state.round.targetHour + 4) % 12 || 12;
    state.clockMinute = state.round.targetMinute === 0 ? 30 : 0;
  }

  const hideCopyMap = {
    position: `${state.round.animal.emoji} 1、2、3 快闭眼，我跑去藏起来啦！`,
    shapes: `✨ 小精灵施展魔法变身，藏进玩具屋的物品里啦！`,
    clock: `🚪 砰！${state.round.animal.name}躲进树洞关上门啦！`,
    pattern: `🦊 嗖！小狐狸沿着脚印一头扎进灌木丛里啦！`,
    hanzi: `✨ 汉字小精灵闪进云朵、树洞和大蘑菇里藏好啦！`,
  };

  state.feedback = {
    text: hideCopyMap[state.sceneId] || state.round.sub,
    kind: '',
  };

  render();

  if (shouldSpeak) {
    if (state.sceneId === 'position' || state.sceneId === 'pattern') {
      audio.playRunHide();
    } else if (state.sceneId === 'clock') {
      audio.playDoorSlam();
    } else {
      audio.playMagicHide();
    }
  }

  const animDuration = state.sceneId === 'clock' ? 520 : 880;
  hideTimer = setTimeout(() => {
    state.hidingAnim = false;
    state.feedback = { text: state.round.sub, kind: '' };
    render();
    if (shouldSpeak) audio.speak(state.round.voice);
  }, animDuration);
}

function handleWin(roundRef) {
  if (state.locked) return;
  state.locked = true;
  const earned = roundRef.rewardJiao || 3;
  state.stars += 1;
  state.walletJiao += earned;
  saveWalletJiao(state.walletJiao);
  audio.playFound();
  launchConfetti(true);
  showCelebrateToast(`🎉 抓到啦！+${formatMoney(earned)}`);
  state.feedback = { text: `🎉 太棒啦！抓到啦！赢得 ${formatMoney(earned)} 零花钱！`, kind: 'good' };
  render();
  audio.speak(roundRef.successVoice);

  const delay = roundRef.sceneId === 'clock' ? 2800 : 2500;
  setTimeout(() => {
    if (state.round === roundRef) {
      startNewRound(true);
    }
  }, delay);
}

function renderSceneMarkup() {
  const r = state.round;
  if (!r) return '';
  if (r.sceneId === 'position') return renderBedroomScene(r, state.hidingAnim);
  if (r.sceneId === 'shapes') return renderPlayroomScene(r, state.hidingAnim);
  if (r.sceneId === 'clock') return renderClockTreeScene(r, state.clockHour, state.clockMinute, state.hidingAnim);
  if (r.sceneId === 'pattern') return renderPatternTrailScene(r, state.hidingAnim);
  return renderMagicForestScene(r, state.hidingAnim);
}

function renderClockToolbar() {
  if (state.sceneId !== 'clock' || !state.round) return '';
  const showMin = state.clockMinute === 0 ? '00' : '30';
  const zhRead = state.clockMinute === 0 ? `${state.clockHour} 时整` : `${state.clockHour} 时半`;
  return `
    <div class="clock-toolbar">
      <span class="clock-pill">当前：${state.clockHour}:${showMin}（${zhRead}）</span>
      <button type="button" class="clock-btn" data-clock-act="h-minus">⬅️ 时针 -1</button>
      <button type="button" class="clock-btn" data-clock-act="h-plus">时针 +1 ➡️</button>
      <button type="button" class="clock-btn ${state.clockMinute === 0 ? 'active' : ''}" data-clock-act="m-0">整时 (00)</button>
      <button type="button" class="clock-btn ${state.clockMinute === 30 ? 'active' : ''}" data-clock-act="m-30">半时 (30)</button>
      <button type="button" class="primary-btn" data-clock-act="ring">🔔 按门铃呼唤</button>
    </div>
  `;
}

function render() {
  const r = state.round;
  app.innerHTML = `
    <header class="topbar">
      <div class="top-left">
        <a class="back-btn" href="../../index.html">← 返回合集</a>
        <h1 class="brand-title">🔍 绘本捉迷藏</h1>
      </div>
      <div class="top-right">
        <span class="wallet-pill" id="walletPill">🪙 零花钱：${formatMoney(state.walletJiao)}</span>
        <button type="button" class="icon-btn" id="voiceBtn">🔊 语音开</button>
        <button type="button" class="icon-btn" id="sfxBtn">🎵 音效开</button>
      </div>
    </header>

    <nav class="scene-tabs" id="sceneTabs" aria-label="捉迷藏实景切换">
      ${SCENES.map(
        (s) => `
        <button type="button" class="scene-tab ${s.id === state.sceneId ? 'active' : ''}" data-scene="${s.id}">
          <span>${s.icon}</span>
          <span>${s.name}</span>
        </button>
      `
      ).join('')}
    </nav>

    <section class="clue-card" aria-live="polite">
      <div class="clue-left">
        <div class="clue-avatar" aria-hidden="true">${r?.animal?.emoji || '🐱'}</div>
        <div>
          <div class="clue-title">${r?.title || ''}</div>
          <div class="clue-sub">${r?.sub || ''}</div>
        </div>
      </div>
      <div class="clue-actions">
        <span class="stat-chip" id="starChip">⭐ ${state.stars}</span>
        <button type="button" class="mini-btn" id="speakBtn">📢 听线索</button>
        <button type="button" class="mini-btn" id="nextBtn">🔄 重新躲一次</button>
      </div>
    </section>

    <main class="stage-card">
      <div id="feedbackBanner" class="feedback-banner ${state.feedback.kind}" role="status">${state.feedback.text}</div>
      <div class="scene-viewport">
        ${renderSceneMarkup()}
      </div>
      ${renderClockToolbar()}
    </main>
  `;
}

function handleClockRing(r) {
  audio.playBell();
  r.bellRing = true;
  if (state.clockHour === r.targetHour && state.clockMinute === r.targetMinute) {
    r.doorShake = false;
    r.doorOpen = true;
    setTimeout(() => audio.playDoorOpen(), 160);
    handleWin(r);
  } else {
    const curText = state.clockMinute === 0 ? `${state.clockHour}时整` : `${state.clockHour}时半`;
    r.doorShake = true;
    setTimeout(() => audio.playMiss(), 240);
    state.feedback = {
      text: `🔔 树洞里探出小爪子摇了摇：“现在是【${curText}】，要拨到【${r.timeText}】我才开门哦！”`,
      kind: 'warn',
    };
    render();
    audio.speak(`现在是${curText}，要拨到${r.timeText}我才开门哦！`);
    setTimeout(() => {
      if (state.round === r && !r.doorOpen) {
        r.doorShake = false;
        r.bellRing = false;
        render();
      }
    }, 950);
  }
}

app.addEventListener('click', (e) => {
  audio.unlock();

  const tab = e.target.closest('[data-scene]');
  if (tab) {
    audio.playTap();
    state.sceneId = tab.getAttribute('data-scene');
    startNewRound(true);
    return;
  }

  if (e.target.id === 'voiceBtn') {
    const on = audio.toggleVoice();
    e.target.textContent = on ? '🔊 语音开' : '🔇 语音关';
    return;
  }

  if (e.target.id === 'sfxBtn') {
    const on = audio.toggleSfx();
    e.target.textContent = on ? '🎵 音效开' : '🔇 音效关';
    return;
  }

  if (e.target.id === 'speakBtn') {
    if (state.round) audio.speak(state.round.voice);
    return;
  }

  if (e.target.id === 'nextBtn') {
    startNewRound(true);
    return;
  }

  const r = state.round;
  if (!r || state.locked || state.hidingAnim) return;

  // 1) 童话卧室实景翻找
  const spotEl = e.target.closest('[data-spot-id]');
  if (spotEl && r.sceneId === 'position') {
    const id = spotEl.getAttribute('data-spot-id');
    const spotObj = BEDROOM_SPOTS.find((s) => s.id === id);
    const isWoodSpot = id.startsWith('box-') || id.startsWith('desk-');
    if (id === r.targetSpotId) {
      if (isWoodSpot) audio.playWoodOpen();
      else audio.playRustle();
      r.found = true;
      handleWin(r);
    } else {
      if (isWoodSpot) audio.playWoodOpen();
      else audio.playRustle();
      setTimeout(() => audio.playMiss(), 120);
      if (!r.checkedIds.includes(id)) r.checkedIds.push(id);
      state.feedback = {
        text: `翻开了【${spotObj?.label || ''}】——${spotObj?.emptyProp || '空空的'}！再找找【${r.targetLabel}】吧！`,
        kind: 'warn',
      };
      render();
      audio.speak(`这里是${spotObj?.label || ''}，空的哦，再找找${r.targetLabel}！`);
    }
    return;
  }

  // 2) 玩具屋图形伪装翻找
  const shapeEl = e.target.closest('[data-shape-idx]');
  if (shapeEl && r.sceneId === 'shapes') {
    const idx = Number(shapeEl.getAttribute('data-shape-idx'));
    const obj = r.objects[idx];
    if (!obj || obj.found) return;
    if (obj.isCorrect) {
      obj.found = true;
      const left = r.objects.filter((x) => x.isCorrect && !x.found).length;
      if (left === 0) {
        handleWin(r);
      } else {
        audio.playPopSurprise();
        launchConfetti(false);
        state.feedback = {
          text: `🎉 ${obj.name}现形啦！它是【${obj.shape}】：${obj.tip} 屋里还藏着 ${left} 只！`,
          kind: 'good',
        };
        render();
        audio.speak(`哇，现形啦！${obj.name}是${obj.shape}！${obj.tip}`);
      }
    } else {
      audio.playMiss();
      r.shakeIdx = idx;
      state.feedback = {
        text: `点了一下${obj.name}，它摇了摇头：“我是【${obj.shape}】，这里没藏着哦！”再找【${r.targetShape}】！`,
        kind: 'warn',
      };
      render();
      audio.speak(`${obj.name}是${obj.shape}，我们要找${r.targetShape}哦！`);
      setTimeout(() => {
        if (state.round === r && r.shakeIdx === idx) {
          r.shakeIdx = -1;
          render();
        }
      }, 500);
    }
    return;
  }

  // 3) 树洞钟楼拨针 & 门铃
  const clockNum = e.target.closest('[data-set-hour]');
  if (clockNum && r.sceneId === 'clock') {
    state.clockHour = Number(clockNum.getAttribute('data-set-hour'));
    audio.playTick();
    render();
    return;
  }

  const clockAct = e.target.closest('[data-clock-act]');
  if (clockAct && r.sceneId === 'clock') {
    const act = clockAct.getAttribute('data-clock-act');
    if (act === 'ring') {
      handleClockRing(r);
      return;
    }
    if (act === 'h-minus') state.clockHour = state.clockHour === 1 ? 12 : state.clockHour - 1;
    if (act === 'h-plus') state.clockHour = state.clockHour === 12 ? 1 : state.clockHour + 1;
    if (act === 'm-0') state.clockMinute = 0;
    if (act === 'm-30') state.clockMinute = 30;
    audio.playTick();
    render();
    return;
  }

  // 4) 森林脚印灌木丛拨开
  const bushEl = e.target.closest('[data-pattern-opt]');
  if (bushEl && r.sceneId === 'pattern') {
    const val = bushEl.getAttribute('data-pattern-opt');
    const bush = r.bushes.find((b) => b.value === val);
    if (!bush) return;
    audio.playRustle();
    bush.opened = true;
    if (bush.isCorrect) {
      r.solved = true;
      handleWin(r);
    } else {
      audio.playMiss();
      state.feedback = {
        text: `拨开了【${val}】号灌木丛，小狐狸不在这！提示：${r.ruleTip}，再看看石板规律！`,
        kind: 'warn',
      };
      render();
      audio.speak(`这里没有小狐狸哦，${r.ruleTip}，再算算下一个！`);
    }
    return;
  }

  // 5) 魔法森林掩体翻找
  const hzEl = e.target.closest('[data-hanzi-idx]');
  if (hzEl && r.sceneId === 'hanzi') {
    const idx = Number(hzEl.getAttribute('data-hanzi-idx'));
    const sp = r.spots[idx];
    if (!sp || sp.found) return;
    audio.playRustle();
    if (sp.isCorrect) {
      sp.found = true;
      const left = r.spots.filter((x) => x.isCorrect && !x.found).length;
      if (left === 0) {
        handleWin(r);
      } else {
        audio.playPopSurprise();
        launchConfetti(false);
        state.feedback = {
          text: `🎉 抓到小精灵「${sp.char || sp.name}」！森林里还藏着 ${left} 只，继续翻找！`,
          kind: 'good',
        };
        render();
        audio.speak(`抓到${sp.char || sp.name}，真棒！还剩${left}只！`);
      }
    } else {
      audio.playMiss();
      r.shakeIdx = idx;
      state.feedback = {
        text: `翻开看到「${sp.char || sp.name}」，不是这次要找的小精灵哦，再仔细看看线索！`,
        kind: 'warn',
      };
      render();
      audio.speak('这个不是目标小精灵，再仔细看看线索哦！');
      setTimeout(() => {
        if (state.round === r && r.shakeIdx === idx) {
          r.shakeIdx = -1;
          render();
        }
      }, 500);
    }
  }
});

startNewRound(false);
