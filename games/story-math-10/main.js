import { createAudioSystem } from './audio.js';
import { createGameEngine, getResultVoiceId, MAX_FILMS, SCENE_META } from './rules.js';
import { renderSceneSvg } from './scenes.js';

window.__GA_READY__ = false;

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || 1;
const fastMode = params.get('fast') === '1';

const audio = createAudioSystem();
const engine = createGameEngine(initialSeed);

const root = document.getElementById('app');
const confettiLayer = document.getElementById('confetti');

let animPhase = { mode: 'idle', step: 0 };
let animTimers = [];
let countMap = {};
let countOrder = 0;

function clearAnimTimers() {
  for (const t of animTimers) clearTimeout(t);
  animTimers = [];
}

function resetCounts() {
  countMap = {};
  countOrder = 0;
}

function burstConfetti() {
  if (fastMode || !confettiLayer) return;
  confettiLayer.innerHTML = '';
  const colors = ['#FF6B6B', '#FFD166', '#06D6A0', '#4EA8DE', '#C77DFF', '#FF9F1C'];
  for (let i = 0; i < 32; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = `${Math.random() * 100}%`;
    el.style.top = `${-10 - Math.random() * 40}px`;
    el.style.background = colors[i % colors.length];
    el.style.animationDelay = `${Math.random() * 0.28}s`;
    confettiLayer.appendChild(el);
  }
  setTimeout(() => { confettiLayer.innerHTML = ''; }, 1700);
}

function runPlayAnimation(nextState) {
  const result = nextState.lastResult;
  clearAnimTimers();
  if (!result) {
    animPhase = { mode: 'idle', step: 0 };
    render();
    return;
  }

  const mode = result.animMode || 'idle';
  if (fastMode) {
    animPhase = { mode, step: 2 };
    render();
    return;
  }

  animPhase = { mode, step: 1 };
  render();

  if (result.step1Value !== undefined && result.ok) {
    audio.playStepDing();
  }

  const voiceId = getResultVoiceId(nextState.problem.sceneId, result, nextState.status);
  if (voiceId || result.speech) {
    audio.playVoiceClip(voiceId, result.speech);
  }

  if (result.ok) {
    const delay = mode === 'hedgehogs-reveal' || mode === 'icecream-play' || mode === 'choir-sing' ? 900 : 450;
    animTimers.push(setTimeout(() => {
      animPhase = { mode, step: 2 };
      audio.playSuccessFanfare();
      burstConfetti();
      render();
    }, delay));
  } else {
    audio.playOops();
    animTimers.push(setTimeout(() => {
      animPhase = { mode: 'idle', step: 0 };
      render();
    }, 2200));
  }
}

function handleAction(actionId, { fromHuman = false } = {}) {
  if (fromHuman) audio.unlock();

  if (actionId === 'toggle-sfx') {
    audio.setSfx(!audio.sfxEnabled);
    render();
    return;
  }
  if (actionId === 'toggle-voice') {
    audio.setVoice(!audio.voiceEnabled);
    render();
    return;
  }
  if (actionId === 'read-prompt') {
    const st = engine.state();
    audio.playVoiceClip(st.problem.promptVoiceId, st.problem.prompt, { force: true });
    return;
  }

  if (actionId.startsWith('scene-') || actionId === 'next-scene' || actionId === 'new-numbers') {
    clearAnimTimers();
    animPhase = { mode: 'idle', step: 0 };
    resetCounts();
  }

  if (actionId.startsWith('pick-')) {
    audio.playBlockTap(Number(actionId.slice(5)));
  } else if (actionId === 'op-plus' || actionId === 'op-minus') {
    audio.playOpTap(actionId === 'op-plus' ? '+' : '-');
  } else if (actionId === 'clear-formula') {
    audio.playClear();
  }

  const nextState = engine.step(actionId);

  if (actionId === 'play-scene') {
    runPlayAnimation(nextState);
  } else if (actionId === 'hint-step') {
    audio.playStepDing();
    if (fromHuman && nextState.lastResult) {
      audio.playVoiceClip(nextState.lastResult.voiceId, nextState.lastResult.speech);
    }
    render();
  } else {
    if (fromHuman && (actionId.startsWith('scene-') || actionId === 'next-scene' || actionId === 'new-numbers')) {
      audio.playVoiceClip(nextState.problem.promptVoiceId, nextState.problem.prompt);
    }
    render();
  }
}

function render() {
  const st = engine.state();
  const meta = SCENE_META[st.sceneIndex];
  const p = st.problem;
  const activeSlotObj = p.slots[st.activeSlot];
  const needNum = activeSlotObj?.kind === 'num' && !activeSlotObj.locked;
  const needOp = activeSlotObj?.kind === 'op' && !activeSlotObj.locked;
  const last = st.lastResult;

  const toastClass = !last ? '' : last.ok === true ? 'ok' : last.ok === false ? 'err' : 'hint';
  const toastText = last
    ? last.message
    : '点下面的数字和加减号积木摆出算式，再点绿色「演一演」！';

  const slotsHtml = p.slots
    .map((slot, idx) => {
      const isLast = idx === p.slots.length - 1;
      const eqHtml = isLast ? '<span class="eq-sign">=</span>' : '';
      const cls = [
        'slot-btn',
        slot.kind === 'op' ? 'op' : 'num',
        slot.value !== null ? 'filled' : '',
        slot.locked ? 'locked' : '',
        st.activeSlot === idx && !slot.locked ? 'active' : '',
      ].filter(Boolean).join(' ');
      const display = slot.value === null ? (slot.kind === 'op' ? '○' : '?') : slot.value;
      const attr = slot.locked ? 'disabled' : `data-ga-action="slot-${idx}"`;
      return `${eqHtml}<button type="button" class="${cls}" ${attr} aria-label="${slot.label}">${display}</button>`;
    })
    .join('');

  const showStepV = meta.hasStepBadge;
  const stepLit = st.stepPreview !== null && (animPhase.step >= 1 || st.stepPreview !== null);
  const stepVHtml = showStepV
    ? `<div class="step-v-wrap">
         <svg class="step-v-svg" viewBox="0 0 150 22" aria-hidden="true">
           <path d="M12 2 L75 20 L138 2" fill="none" stroke="${stepLit ? '#F59E0B' : '#94A3B8'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
         </svg>
         <div class="step-badge ${stepLit ? 'lit' : ''}">
           ${st.stepPreview === null ? '第一步=?' : `先算得 ${st.stepPreview}`}
         </div>
       </div>`
    : '';

  const numButtonsHtml = Array.from({ length: 11 }, (_, n) => {
    const dim = needNum ? '' : 'dimmed';
    return `<button type="button" class="num-block ${dim}" data-ga-action="pick-${n}">${n}</button>`;
  }).join('');

  const ceremonyHtml =
    st.status === 'won'
      ? `<div class="ceremony-bar" role="status">
           <span>🏆 太厉害了！5 大看图列式全部集齐 5 颗星！可以点「换一组数」继续挑战新题！</span>
           <button type="button" class="next-btn" data-ga-action="new-numbers">🎲 出新题再玩</button>
         </div>`
      : st.status === 'lost'
        ? `<div class="ceremony-bar loss" role="alert" data-ga-cause="films-empty">
             <span>🎞️ ${st.lossCause}</span>
             <button type="button" class="next-btn" data-ga-action="retry-films">🎞️ 换新胶卷继续拍</button>
           </div>`
        : '';

  root.innerHTML = `
    <header class="top-bar">
      <div class="brand">
        <a href="../../index.html" class="icon-btn" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;">🏠 大厅</a>
        <span>🎬 小院算式放映机</span>
      </div>
      <nav class="scene-tabs" aria-label="选择场景">
        ${SCENE_META.map((m, idx) => `
          <button type="button"
            class="scene-tab ${st.sceneIndex === idx ? 'active' : ''} ${st.cleared[idx] ? 'cleared' : ''}"
            data-ga-action="scene-${idx}">
            ${m.icon} ${m.shortName}${st.cleared[idx] ? '⭐' : ''}
          </button>
        `).join('')}
      </nav>
      <div class="tool-group">
        <span class="meter-pill" data-ga-meter="stars">⭐ ${st.stars}/5</span>
        <span class="meter-pill" data-ga-meter="films">🎞️ ${st.films}/${MAX_FILMS}</span>
        <button type="button" class="icon-btn voice-btn" data-ui-action="read-prompt">🔊 读题</button>
        <button type="button" class="icon-btn ${audio.sfxEnabled ? '' : 'off'}" data-ui-action="toggle-sfx">${audio.sfxEnabled ? '🎵 音效开' : '🔇 静音'}</button>
        <button type="button" class="icon-btn ${audio.voiceEnabled ? '' : 'off'}" data-ui-action="toggle-voice">${audio.voiceEnabled ? '🗣️ 语音开' : '🗣️ 语音关'}</button>
      </div>
    </header>

    ${ceremonyHtml}

    <section class="stage-card" data-ga-world data-ga-art-stage data-ga-world-surface>
      <div class="story-banner">
        <div class="story-text">${meta.icon} ${p.prompt}</div>
        <button type="button" class="icon-btn" data-ga-action="new-numbers">🎲 换一组数</button>
      </div>
      <div class="stage-wrap">
        ${renderSceneSvg(st, animPhase, countMap)}
      </div>
      <div class="feedback-toast ${toastClass}" role="status" aria-live="polite">
        <span>${toastText}</span>
        ${st.sceneSolved && st.sceneIndex < 4
          ? `<button type="button" class="next-btn" style="min-height:44px;font-size:16px;padding:6px 14px;" data-ga-action="next-scene">下一场戏 ➡️</button>`
          : ''}
      </div>
    </section>

    <section class="director-console" aria-label="算式导演台">
      <div class="formula-area">
        <div class="formula-row">${slotsHtml}</div>
        ${stepVHtml}
      </div>

      <div class="controls-grid">
        <div class="blocks-row">
          <button type="button" class="op-block plus ${needOp ? '' : 'dimmed'}" data-ga-action="op-plus">＋ 加</button>
          <button type="button" class="op-block minus ${needOp ? '' : 'dimmed'}" data-ga-action="op-minus">－ 减</button>
          ${numButtonsHtml}
        </div>
        <div class="action-row">
          <button type="button" class="play-btn" data-ga-action="play-scene">▶ 演一演</button>
          <button type="button" class="sec-btn" data-ga-action="clear-formula">⌫ 清空重摆</button>
          <button type="button" class="sec-btn" data-ga-action="hint-step">💡 小提示</button>
        </div>
      </div>
    </section>
  `;
}

// Single delegated click/tap listener for snappy iPad response
root.addEventListener('click', (e) => {
  const gaBtn = e.target.closest('[data-ga-action]');
  if (gaBtn) {
    handleAction(gaBtn.getAttribute('data-ga-action'), { fromHuman: true });
    return;
  }
  const uiBtn = e.target.closest('[data-ui-action]');
  if (uiBtn) {
    handleAction(uiBtn.getAttribute('data-ui-action'), { fromHuman: true });
    return;
  }
  const actor = e.target.closest('[data-actor-id]');
  if (actor) {
    audio.unlock();
    const id = actor.getAttribute('data-actor-id');
    const num = countMap[id] || (countOrder += 1, countMap[id] = countOrder);
    audio.playCountPop(num);
    if (num >= 0 && num <= 10) {
      audio.playVoiceClip(`num-${num}`, String(num));
    } else {
      audio.speak(String(num), { rate: 1.15 });
    }
    render();
  }
});

// Expose Game-Anything v1 API synchronously
window.__GA__ = {
  version: 1,
  reset(seed) {
    clearAnimTimers();
    animPhase = { mode: 'idle', step: 0 };
    resetCounts();
    const st = engine.reset(seed);
    render();
    return st;
  },
  state: () => engine.state(),
  status: () => engine.status(),
  legalActions: () => engine.legalActions(),
  step(action) {
    const id = typeof action === 'string' ? action : action?.id;
    const st = engine.step(id);
    if (id === 'play-scene') {
      animPhase = { mode: st.lastResult?.animMode || 'idle', step: fastMode ? 2 : 1 };
    } else if (id?.startsWith('scene-') || id === 'next-scene' || id === 'new-numbers') {
      animPhase = { mode: 'idle', step: 0 };
      resetCounts();
    }
    render();
    return st;
  },
  progress: () => engine.progress(),
  snapshot: () => engine.snapshot(),
  restore(snap) {
    const st = engine.restore(snap);
    render();
    return st;
  },
  actionTags: (action) => engine.actionTags(action),
  phase: () => engine.phase(),
};

render();
window.__GA_READY__ = true;
