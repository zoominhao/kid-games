import { createAudioSystem } from './audio.js';
import { createGameEngine, MAX_WHISTLES, METHOD_META } from './rules.js';
import { renderTugStage } from './scenes.js';

window.__GA_READY__ = false;

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || 1;
const fastMode = params.get('fast') === '1';

const audio = createAudioSystem();
const engine = createGameEngine(initialSeed);

const root = document.getElementById('app');
const confettiLayer = document.getElementById('confetti');

let animPhase = { active: false, pullDir: 'none', simLeft: undefined, simRight: undefined };
let animTimer = null;
let countMap = {};
let redCount = 0;
let blueCount = 0;

function resetCounts() {
  countMap = {};
  redCount = 0;
  blueCount = 0;
}

function burstConfetti() {
  if (fastMode || !confettiLayer) return;
  confettiLayer.innerHTML = '';
  const colors = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#C77DFF', '#FF9F1C'];
  for (let i = 0; i < 32; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = `${Math.random() * 100}%`;
    el.style.top = `${-10 - Math.random() * 40}px`;
    el.style.background = colors[i % colors.length];
    el.style.animationDelay = `${Math.random() * 0.25}s`;
    confettiLayer.appendChild(el);
  }
  setTimeout(() => { confettiLayer.innerHTML = ''; }, 1700);
}

function triggerWhistleAnimation(st) {
  if (animTimer) clearTimeout(animTimer);
  const res = st.lastResult;
  if (!res) return;

  if (fastMode) {
    animPhase = { active: true, pullDir: res.pullDir || 'none', simLeft: res.simLeft, simRight: res.simRight };
    render();
    return;
  }

  audio.playWhistle();
  animPhase = {
    active: !res.incomplete,
    pullDir: res.pullDir || 'none',
    simLeft: res.simLeft,
    simRight: res.simRight,
  };
  render();

  if (res.voiceId || res.message) {
    audio.playVoiceClip(res.voiceId, res.message);
  }

  if (res.ok) {
    animTimer = setTimeout(() => {
      audio.playSuccessFanfare();
      burstConfetti();
    }, 360);
  } else if (!res.incomplete) {
    setTimeout(() => audio.playRopeYankOops(), 280);
    animTimer = setTimeout(() => {
      animPhase = { active: false, pullDir: 'none' };
      render();
    }, 2800);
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
    audio.playVoiceClip(st.method.promptVoiceId, st.method.prompt, { force: true });
    return;
  }

  if (actionId.startsWith('method-') || actionId === 'next-method' || actionId === 'new-numbers' || actionId === 'clear-formula') {
    if (animTimer) clearTimeout(animTimer);
    animPhase = { active: false, pullDir: 'none' };
    if (actionId !== 'clear-formula') resetCounts();
  }

  if (actionId.startsWith('pick-')) {
    audio.playBlockTap(Number(actionId.slice(5)));
  } else if (actionId === 'trial-plus') {
    audio.playMovePop(false);
    animPhase = { active: false, pullDir: 'none' };
  } else if (actionId === 'trial-minus') {
    audio.playMovePop(true);
    animPhase = { active: false, pullDir: 'none' };
  } else if (actionId === 'clear-formula') {
    audio.playClear();
  }

  const nextState = engine.step(actionId);

  if (actionId === 'blow-whistle') {
    triggerWhistleAnimation(nextState);
  } else if (actionId === 'hint-step') {
    if (fromHuman && nextState.lastResult) {
      audio.playVoiceClip(nextState.lastResult.voiceId, nextState.lastResult.message);
    }
    render();
  } else {
    if (fromHuman && (actionId.startsWith('method-') || actionId === 'next-method' || actionId === 'new-numbers')) {
      audio.playVoiceClip(nextState.method.promptVoiceId, nextState.method.prompt);
    }
    render();
  }
}

function renderFormulaRow(st) {
  const slots = st.method.slots;
  const btn = (idx) => {
    const s = slots[idx];
    const cls = ['slot-btn', s.value !== null ? 'filled' : '', st.activeSlot === idx ? 'active' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-ga-action="slot-${idx}" aria-label="${s.label}">${s.value === null ? '?' : s.value}</button>`;
  };
  if (st.method.methodId === 'add-right') {
    return `${btn(0)}<span class="sym">+</span>${btn(1)}<span class="sym">=</span>${btn(2)}`;
  }
  if (st.method.methodId === 'sub-left') {
    return `${btn(0)}<span class="sym">−</span>${btn(1)}<span class="sym">=</span>${btn(2)}`;
  }
  return `${btn(0)}<span class="sym">−</span>${btn(1)}<span class="sym">=</span>${btn(2)}<span class="sym">+</span>${btn(3)}`;
}

function renderSentenceLine(st) {
  const m = st.method;
  if (m.methodId === 'add-right') {
    const v = m.slots[1].value ?? (m.trialCount || '?');
    return `方法一：右边再加 <span class="hl">${v}</span> 人，两边的人数就一样多了。`;
  }
  if (m.methodId === 'sub-left') {
    const v = m.slots[1].value ?? (m.trialCount || '?');
    return `方法二：左边减去 <span class="hl">${v}</span> 人，两边的人数就一样多了。`;
  }
  const v = m.slots[1].value ?? (m.trialCount || '?');
  return `方法三：让左边 <span class="hl">${v}</span> 人去右边，两边的人数就一样多了。`;
}

function render() {
  const st = engine.state();
  const meta = METHOD_META[st.methodIndex];
  const m = st.method;
  const last = st.lastResult;

  const toastClass = !last ? '' : last.ok === true ? 'ok' : last.ok === false ? 'err' : 'hint';
  const toastText = last
    ? last.message
    : '可以先点蓝按钮动手调队看圆圈对齐，再摆出下面算式点「📣 吹哨开拔」！';

  const ceremonyHtml =
    st.status === 'won'
      ? `<div class="ceremony-bar" role="status">
           <span>🏆 太棒了！三种方法全通关，你是金牌拔河公平裁判！点「换一组数」再来挑战新题！</span>
           <button type="button" class="next-btn" data-ga-action="new-numbers">🎲 出新题再战</button>
         </div>`
      : st.status === 'lost'
        ? `<div class="ceremony-bar loss" role="alert" data-ga-cause="whistles-empty">
             <span>📣 ${st.lossCause}</span>
             <button type="button" class="next-btn" data-ga-action="retry-whistles">📣 换新哨子继续裁判</button>
           </div>`
        : '';

  const numButtons = Array.from({ length: 11 }, (_, n) =>
    `<button type="button" class="num-block" data-ga-action="pick-${n}">${n}</button>`
  ).join('');

  root.innerHTML = `
    <header class="top-bar">
      <div class="brand">
        <a href="../../index.html" class="icon-btn" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;">🏠 大厅</a>
        <span>⚖️ 拔河公平裁判</span>
      </div>
      <nav class="method-tabs" aria-label="选择方法">
        ${METHOD_META.map((item, idx) => `
          <button type="button"
            class="method-tab ${st.methodIndex === idx ? 'active' : ''} ${st.cleared[idx] ? 'cleared' : ''}"
            data-ga-action="method-${idx}">
            ${item.icon} ${item.shortName}${st.cleared[idx] ? '🏆' : ''}
          </button>
        `).join('')}
      </nav>
      <div class="tool-group">
        <span class="meter-pill" data-ga-meter="medals">🏆 ${st.medals}/3</span>
        <span class="meter-pill" data-ga-meter="whistles">📣 ${st.whistles}/${MAX_WHISTLES}</span>
        <button type="button" class="icon-btn voice-btn" data-ui-action="read-prompt">🔊 读题</button>
        <button type="button" class="icon-btn ${audio.sfxEnabled ? '' : 'off'}" data-ui-action="toggle-sfx">${audio.sfxEnabled ? '🎵 音效开' : '🔇 静音'}</button>
        <button type="button" class="icon-btn ${audio.voiceEnabled ? '' : 'off'}" data-ui-action="toggle-voice">${audio.voiceEnabled ? '🗣️ 语音开' : '🗣️ 语音关'}</button>
      </div>
    </header>

    ${ceremonyHtml}

    <section class="stage-card" data-ga-world data-ga-art-stage data-ga-world-surface>
      <div class="story-banner">
        <div class="story-text">${meta.icon} ${m.prompt}</div>
        <button type="button" class="icon-btn" data-ga-action="new-numbers">🎲 换一组数</button>
      </div>
      <div class="stage-wrap">
        ${renderTugStage(st, animPhase, countMap)}
      </div>
      <div class="trial-bar">
        <button type="button" class="trial-btn" data-ga-action="trial-plus">${meta.trialActionLabel}</button>
        <button type="button" class="trial-btn undo" data-ga-action="trial-minus">${meta.trialUndoLabel}（已调 ${m.trialCount} 人）</button>
      </div>
      <div class="feedback-toast ${toastClass}" role="status" aria-live="polite">
        <span>${toastText}</span>
        ${st.methodSolved && st.methodIndex < 2
          ? `<button type="button" class="next-btn" style="min-height:42px;font-size:15px;padding:6px 14px;" data-ga-action="next-method">试下一种方法 ➡️</button>`
          : ''}
      </div>
    </section>

    <section class="console-card" aria-label="裁判算式台">
      <div class="sentence-line">${renderSentenceLine(st)}</div>
      <div class="formula-row">${renderFormulaRow(st)}</div>
      <div class="blocks-row">${numButtons}</div>
      <div class="action-row">
        <button type="button" class="play-btn" data-ga-action="blow-whistle">📣 吹哨开拔！</button>
        <button type="button" class="sec-btn" data-ga-action="clear-formula">⌫ 清空重摆</button>
        <button type="button" class="sec-btn" data-ga-action="hint-step">💡 小提示</button>
      </div>
    </section>
  `;
}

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
    let num = countMap[id];
    if (!num) {
      if (id.startsWith('red-') || id.startsWith('rest-')) {
        redCount += 1;
        num = redCount;
      } else {
        blueCount += 1;
        num = blueCount;
      }
      countMap[id] = num;
    }
    audio.playCountPop(num);
    if (num >= 0 && num <= 10) {
      audio.playVoiceClip(`num-${num}`, String(num));
    }
    render();
  }
});

window.__GA__ = {
  version: 1,
  reset(seed) {
    if (animTimer) clearTimeout(animTimer);
    animPhase = { active: false, pullDir: 'none' };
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
    if (id === 'blow-whistle' && st.lastResult) {
      animPhase = {
        active: !st.lastResult.incomplete,
        pullDir: st.lastResult.pullDir || 'none',
        simLeft: st.lastResult.simLeft,
        simRight: st.lastResult.simRight,
      };
    } else if (id?.startsWith('method-') || id === 'next-method' || id === 'new-numbers' || id === 'clear-formula') {
      animPhase = { active: false, pullDir: 'none' };
      if (id !== 'clear-formula') resetCounts();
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
