// 绘本捉迷藏 · 主控逻辑

import { createSeekAudio } from './audio.js';
import { renderClockSVG } from './clock-widget.js';
import {
  ROOM_FURNITURE,
  SCENES,
  formatMoney,
  generateRound,
  loadWalletJiao,
  saveWalletJiao,
} from './scenes-data.js';

const app = document.getElementById('app');
const confettiLayer = document.getElementById('confetti');
const audio = createSeekAudio();

const state = {
  sceneId: 'position',
  round: null,
  stars: 0,
  walletJiao: loadWalletJiao(),
  clockHour: 12,
  clockMinute: 0,
  feedback: { text: '点击场景里的藏身处，把小动物找出来吧！', kind: '' },
  locked: false,
};

function launchConfetti() {
  confettiLayer.innerHTML = '';
  const colors = ['#EA580C', '#2F9E44', '#0284C7', '#F59E0B', '#EC4899'];
  for (let i = 0; i < 28; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `${-10 - Math.random() * 20}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    confettiLayer.appendChild(piece);
  }
  setTimeout(() => { confettiLayer.innerHTML = ''; }, 1400);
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
  state.round = generateRound(state.sceneId);
  state.locked = false;
  if (state.sceneId === 'clock') {
    state.clockHour = (state.round.targetHour + 4) % 12 || 12;
    state.clockMinute = state.round.targetMinute === 0 ? 30 : 0;
  }
  state.feedback = { text: state.round.sub, kind: '' };
  render();
  if (shouldSpeak) audio.speak(state.round.voice);
}

function handleWin(roundRef) {
  if (state.locked) return;
  state.locked = true;
  const earned = roundRef.rewardJiao || 3;
  state.stars += 1;
  state.walletJiao += earned;
  saveWalletJiao(state.walletJiao);
  audio.playFound();
  launchConfetti();
  setFeedback(`🎉 找到啦！赢得 ${formatMoney(earned)} 零花钱！`, 'good');
  audio.speak(roundRef.successVoice);
  renderHeaderStats();

  setTimeout(() => {
    if (state.round === roundRef) {
      startNewRound(true);
    }
  }, 1900);
}

function renderHeaderStats() {
  const walletEl = document.getElementById('walletPill');
  const starEl = document.getElementById('starChip');
  if (walletEl) walletEl.textContent = `🪙 零花钱：${formatMoney(state.walletJiao)}`;
  if (starEl) starEl.textContent = `⭐ ${state.stars}`;
}

function renderStageContent() {
  const r = state.round;
  if (!r) return '';

  if (r.sceneId === 'position') {
    return `
      <div class="room-grid">
        ${ROOM_FURNITURE.map(
          (f) => `
          <div class="furniture-zone">
            <div class="furniture-hero">
              <span class="furniture-emoji">${f.emoji}</span>
              <span>${f.name}</span>
            </div>
            <div class="spot-row">
              ${f.spots
                .map((sp) => {
                  const revealed = state.locked && sp.id === r.targetSpotId;
                  return `
                    <button type="button" class="spot-btn ${revealed ? 'found' : ''}" data-spot-id="${sp.id}" data-spot-label="${sp.label}">
                      <span>${revealed ? `${r.animal.emoji} 找到啦！` : sp.short}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
        ).join('')}
      </div>
    `;
  }

  if (r.sceneId === 'shapes') {
    return `
      <div class="card-grid">
        ${r.items
          .map(
            (item, idx) => `
          <button type="button" class="hide-card ${item.found ? 'found' : ''}" data-shape-idx="${idx}" ${item.found ? 'disabled' : ''}>
            <span class="hide-card-icon">${item.found ? `${r.animal.emoji}${item.emoji}` : item.emoji}</span>
            <span class="hide-card-label">${item.name}</span>
            ${item.found ? `<span class="hide-card-sub">✅ ${item.shape}</span>` : ''}
          </button>
        `
          )
          .join('')}
      </div>
    `;
  }

  if (r.sceneId === 'clock') {
    const showMin = state.clockMinute === 0 ? '00' : '30';
    const zhRead = state.clockMinute === 0 ? `${state.clockHour} 时整` : `${state.clockHour} 时半`;
    return `
      <div class="clock-stage">
        <div class="clock-face-wrap" id="clockFaceWrap">
          ${renderClockSVG(state.clockHour, state.clockMinute)}
        </div>
        <div class="clock-controls">
          <div class="digital-readout">${state.clockHour}:${showMin}（${zhRead}）</div>
          <div style="font-size:13px;font-weight:800;color:#6B5E51;text-align:center;">
            🔴 红短针是时针 · 🔵 蓝长针是分针（也可直接点钟面数字）
          </div>
          <div class="clock-btn-row">
            <button type="button" class="clock-btn" data-clock-act="h-minus">⬅️ 时针 -1</button>
            <button type="button" class="clock-btn" data-clock-act="h-plus">时针 +1 ➡️</button>
          </div>
          <div class="clock-btn-row">
            <button type="button" class="clock-btn ${state.clockMinute === 0 ? 'active' : ''}" data-clock-act="m-0">整时（分针指12）</button>
            <button type="button" class="clock-btn ${state.clockMinute === 30 ? 'active' : ''}" data-clock-act="m-30">半时（分针指6）</button>
          </div>
          <button type="button" class="primary-btn" id="checkClockBtn">🔔 摇铃呼唤 ${r.animal.name}！</button>
        </div>
      </div>
    `;
  }

  if (r.sceneId === 'pattern') {
    return `
      <div class="trail-row" aria-label="规律脚印序列">
        ${r.steps
          .map((step, i) => {
            const isMystery = step === '?';
            const cls = isMystery ? (r.solved ? 'trail-step solved' : 'trail-step mystery') : 'trail-step';
            const val = isMystery && r.solved ? r.answer : step;
            return `
              <div class="${cls}">${val}</div>
              ${i < r.steps.length - 1 ? '<span class="trail-arrow">➜</span>' : ''}
            `;
          })
          .join('')}
      </div>
      <div class="option-row">
        ${r.options
          .map(
            (opt) => `
          <button type="button" class="option-bush" data-pattern-opt="${opt}">🌿 ${opt}</button>
        `
          )
          .join('')}
      </div>
    `;
  }

  // hanzi 场景
  return `
    <div class="card-grid">
      ${r.cards
        .map((c, idx) => {
          const isMeasure = r.subKind === 'measure';
          return `
            <button type="button" class="hide-card ${c.found ? 'found' : ''}" data-hanzi-idx="${idx}" ${c.found ? 'disabled' : ''}>
              ${
                isMeasure
                  ? `<span class="hide-card-icon">${c.found ? `${r.animal.emoji}${c.emoji}` : c.emoji}</span>
                     <span class="hide-card-label">${c.name}</span>`
                  : `<span class="hide-card-hanzi">${c.char}</span>
                     ${c.py ? `<span class="hide-card-label">${c.py}</span>` : ''}`
              }
              ${c.found ? '<span class="hide-card-sub">✅ 抓到了！</span>' : ''}
            </button>
          `;
        })
        .join('')}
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

    <nav class="scene-tabs" id="sceneTabs" aria-label="捉迷藏场景">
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
        <button type="button" class="mini-btn" id="nextBtn">🔄 换一题</button>
      </div>
    </section>

    <main class="stage-card">
      <div id="feedbackBanner" class="feedback-banner ${state.feedback.kind}" role="status">${state.feedback.text}</div>
      ${renderStageContent()}
    </main>
  `;
}

function flashMiss(el) {
  if (!el) return;
  el.classList.remove('miss');
  void el.offsetWidth;
  el.classList.add('miss');
  setTimeout(() => el.classList.remove('miss'), 360);
}

app.addEventListener('click', (e) => {
  audio.unlock();

  const tab = e.target.closest('[data-scene]');
  if (tab) {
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
  if (!r || state.locked) return;

  // 1) 方位躲猫猫点击
  const spotBtn = e.target.closest('[data-spot-id]');
  if (spotBtn && r.sceneId === 'position') {
    const id = spotBtn.getAttribute('data-spot-id');
    const label = spotBtn.getAttribute('data-spot-label');
    if (id === r.targetSpotId) {
      spotBtn.classList.add('found');
      spotBtn.innerHTML = `<span>${r.animal.emoji} 找到啦！</span>`;
      handleWin(r);
    } else {
      audio.playMiss();
      flashMiss(spotBtn);
      const msg = `掀开了【${label}】，空的哦！再找找【${r.targetLabel}】吧！`;
      setFeedback(msg, 'warn');
      audio.speak(`这里是${label}，再找找${r.targetLabel}哦！`);
    }
    return;
  }

  // 2) 图形伪装大师点击
  const shapeBtn = e.target.closest('[data-shape-idx]');
  if (shapeBtn && r.sceneId === 'shapes') {
    const idx = Number(shapeBtn.getAttribute('data-shape-idx'));
    const item = r.items[idx];
    if (!item || item.found) return;
    if (item.isCorrect) {
      item.found = true;
      audio.playFound();
      const left = r.items.filter((x) => x.isCorrect && !x.found).length;
      if (left === 0) {
        render();
        handleWin(r);
      } else {
        setFeedback(`✅ 抓到${item.name}（${item.shape}）！${item.tip} 还有 ${left} 个！`, 'good');
        audio.speak(`抓到${item.name}，它是${item.shape}！${item.tip}`);
        render();
      }
    } else {
      audio.playMiss();
      flashMiss(shapeBtn);
      const msg = `${item.name}是【${item.shape}】，我们要找的是【${r.targetShape}】哦！`;
      setFeedback(msg, 'warn');
      audio.speak(`${item.name}是${item.shape}，再找找${r.targetShape}吧！`);
    }
    return;
  }

  // 3) 时间魔术钟交互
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
    if (act === 'h-minus') state.clockHour = state.clockHour === 1 ? 12 : state.clockHour - 1;
    if (act === 'h-plus') state.clockHour = state.clockHour === 12 ? 1 : state.clockHour + 1;
    if (act === 'm-0') state.clockMinute = 0;
    if (act === 'm-30') state.clockMinute = 30;
    audio.playTick();
    render();
    return;
  }

  if (e.target.id === 'checkClockBtn' && r.sceneId === 'clock') {
    if (state.clockHour === r.targetHour && state.clockMinute === r.targetMinute) {
      handleWin(r);
    } else {
      audio.playMiss();
      const curText = state.clockMinute === 0 ? `${state.clockHour}时整` : `${state.clockHour}时半`;
      const msg = `现在表上是【${curText}】，${r.animal.name}要在【${r.timeText}】才出来哦！`;
      setFeedback(msg, 'warn');
      audio.speak(`现在是${curText}，再调成${r.timeText}试试！`);
    }
    return;
  }

  // 4) 脚印找规律点击
  const optBtn = e.target.closest('[data-pattern-opt]');
  if (optBtn && r.sceneId === 'pattern') {
    const val = optBtn.getAttribute('data-pattern-opt');
    if (val === r.answer) {
      r.solved = true;
      render();
      handleWin(r);
    } else {
      audio.playMiss();
      flashMiss(optBtn);
      setFeedback(`草丛里不是 ${val}，提示：${r.ruleTip}，再算算哦！`, 'warn');
      audio.speak(`再想想哦，${r.ruleTip}！`);
    }
    return;
  }

  // 5) 汉字小精灵点击
  const hzBtn = e.target.closest('[data-hanzi-idx]');
  if (hzBtn && r.sceneId === 'hanzi') {
    const idx = Number(hzBtn.getAttribute('data-hanzi-idx'));
    const card = r.cards[idx];
    if (!card || card.found) return;
    if (card.isCorrect) {
      card.found = true;
      const left = r.cards.filter((x) => x.isCorrect && !x.found).length;
      if (left === 0) {
        render();
        handleWin(r);
      } else {
        audio.playFound();
        setFeedback(`✅ 抓到「${card.char || card.name}」！还剩 ${left} 个小精灵！`, 'good');
        audio.speak(`抓到${card.char || card.name}，真棒！还剩${left}个！`);
        render();
      }
    } else {
      audio.playMiss();
      flashMiss(hzBtn);
      setFeedback(`「${card.char || card.name}」躲错地方啦，再仔细看看题目提示哦！`, 'warn');
      audio.speak('这个不是目标小精灵，再仔细看看哦！');
    }
  }
});

startNewRound(false);
