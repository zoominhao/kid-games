import { createAudioSystem } from './audio.js';
import { BLEND_ITEMS, RULE_ITEMS, SWITCH_ITEMS, TONE_ITEMS, TONE_META } from './data.js';
import { createGameEngine, MAX_TICKETS, STATION_META } from './rules.js';
import { renderPinyinSvg } from './scenes.js';

window.__GA_READY__ = false;

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || 1;

const audio = createAudioSystem();
const engine = createGameEngine(initialSeed);
const root = document.getElementById('app');

function currentItem(st) {
  if (st.stationIndex === 0) return TONE_ITEMS[st.itemIndex];
  if (st.stationIndex === 1) return BLEND_ITEMS[st.itemIndex];
  if (st.stationIndex === 2) return SWITCH_ITEMS[st.itemIndex];
  return RULE_ITEMS[st.itemIndex];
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

  const nextState = engine.step(actionId);
  const res = nextState.lastResult;
  const item = currentItem(nextState);

  if (fromHuman) {
    if (actionId === 'read-item') {
      audio.playVoice(item.voiceId, { force: true });
    } else if (actionId.startsWith('station-') || actionId === 'next-item') {
      audio.playVoice(item.voiceId);
    } else if (actionId.startsWith('init-') || actionId.startsWith('fin-') || actionId.startsWith('btone-')) {
      audio.playTap();
    } else if (res) {
      if (res.ok === true) {
        audio.playWin();
        if (res.voiceId) audio.playVoice(res.voiceId);
      } else if (res.voiceId) {
        audio.playVoice(res.voiceId);
      }
    }
  }

  render();
}

function renderConsole(st) {
  const item = currentItem(st);

  if (st.itemSolved) {
    const isLastInStation = st.itemIndex + 1 >= STATION_META[st.stationIndex].total;
    return `
      <div class="action-row">
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 再听一遍读音</button>
        <button type="button" class="next-btn" data-ga-action="next-item">
          ${isLastInStation ? '进入下一站 🚂' : '下一班火车 ➡️'}
        </button>
      </div>
    `;
  }

  if (st.stationIndex === 0) {
    return `
      <div class="choice-grid-4">
        ${TONE_META.map((tm) => `
          <button type="button" class="big-choice" data-ga-action="tone-${tm.tone}">
            <span class="big-char">${tm.mark}</span>
            <span>${tm.name}</span>
            <span class="sub-hint">${tm.track}</span>
          </button>
        `).join('')}
      </div>
      <div class="action-row">
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 小提示</button>
      </div>
    `;
  }

  if (st.stationIndex === 1) {
    return `
      <div class="blend-rows">
        <div class="blend-row">
          <span class="row-label">声母车头：</span>
          ${item.initialOpts.map((v, i) => `
            <button type="button" class="chip-btn init ${st.selInitial === v ? 'sel' : ''}" data-ga-action="init-${i}">${v}</button>
          `).join('')}
        </div>
        <div class="blend-row">
          <span class="row-label">韵母车厢：</span>
          ${item.finalOpts.map((v, i) => `
            <button type="button" class="chip-btn fin ${st.selFinal === v ? 'sel' : ''}" data-ga-action="fin-${i}">${v}</button>
          `).join('')}
        </div>
        <div class="blend-row">
          <span class="row-label">声调小旗：</span>
          ${TONE_META.map((tm) => `
            <button type="button" class="chip-btn tone ${st.selTone === tm.tone ? 'sel' : ''}" data-ga-action="btone-${tm.tone}">${tm.mark} ${tm.tone}声</button>
          `).join('')}
        </div>
      </div>
      <div class="action-row">
        <button type="button" class="play-btn" data-ga-action="depart-train">🚂 拼读发车！</button>
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 小提示</button>
      </div>
    `;
  }

  if (st.stationIndex === 2) {
    const gridCls = item.tracks.length === 4 ? 'choice-grid-4' : 'choice-grid-2';
    return `
      <div class="${gridCls}">
        ${item.tracks.map((tr, i) => `
          <button type="button" class="big-choice" data-ga-action="track-${i}">
            <span class="big-char">${tr.letter}</span>
            <span class="sub-hint">${tr.hint}</span>
          </button>
        `).join('')}
      </div>
      <div class="action-row">
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 口诀提示</button>
      </div>
    `;
  }

  // Station 3: Tone-Hat & ü Sunglasses Magic
  if (item.kind === 'hat') {
    return `
      <div class="choice-grid-2">
        ${item.vowelIndices.map((vIdx) => `
          <button type="button" class="big-choice" data-ga-action="hat-${vIdx}">
            <span class="big-char">🎩 戴在「${item.letters[vIdx]}」头上</span>
            <span class="sub-hint">按标调歌选正确韵母</span>
          </button>
        `).join('')}
      </div>
      <div class="action-row">
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 标调歌提示</button>
      </div>
    `;
  }

  return `
    <div class="choice-grid-2">
      <button type="button" class="big-choice" data-ga-action="dots-drop">
        <span class="big-char">✨ 摘掉两点墨镜</span>
        <span class="sub-hint">变成 ${item.initial} + u</span>
      </button>
      <button type="button" class="big-choice" data-ga-action="dots-keep">
        <span class="big-char">🕶️ 留着两点墨镜</span>
        <span class="sub-hint">保留 ${item.initial} + ü</span>
      </button>
    </div>
    <div class="action-row">
      <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
      <button type="button" class="icon-btn" data-ga-action="hint-step">💡 小 ü 规则提示</button>
    </div>
  `;
}

function render() {
  const st = engine.state();
  const sm = STATION_META[st.stationIndex];
  const last = st.lastResult;
  const toastClass = !last ? '' : last.ok === true ? 'ok' : last.ok === false ? 'err' : 'hint';
  const toastText = last
    ? last.message
    : st.stationIndex === 0
      ? '先点「🔊 听读音」，再选对应的声调过山车轨道！'
      : st.stationIndex === 1
        ? '依次挂上声母车头、韵母车厢和声调旗，再点「🚂 拼读发车！」'
        : st.stationIndex === 2
          ? '听清开头声母，扳动道岔把货物送进正确轨道！'
          : '用一年级标调歌和小 ü 摘墨镜口诀，完成拼写魔术！';

  const ceremonyHtml =
    st.status === 'won'
      ? `<div class="ceremony-bar" role="status">
           <span>🏆 太厉害了！4 大拼音车站 32 关全部通关，你是金牌拼音小列车长！</span>
         </div>`
      : st.status === 'lost'
        ? `<div class="ceremony-bar loss" role="alert" data-ga-cause="tickets-empty">
             <span>🎫 ${st.lossCause}</span>
             <button type="button" class="next-btn" data-ga-action="retry-tickets">🎫 领新车票继续</button>
           </div>`
        : '';

  root.innerHTML = `
    <header class="top-bar">
      <div class="brand">
        <a href="../../index.html" class="icon-btn" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;">🏠 大厅</a>
        <span>🚂 拼音小火车</span>
      </div>
      <nav class="station-tabs" aria-label="选择车站">
        ${STATION_META.map((s, idx) => `
          <button type="button"
            class="station-tab ${st.stationIndex === idx ? 'active' : ''} ${st.stationCleared[idx] ? 'done' : ''}"
            data-ga-action="station-${idx}">
            ${s.icon} ${s.shortName} (${st.donePerStation[idx]}/${s.total})
          </button>
        `).join('')}
      </nav>
      <div class="tool-group">
        <span class="meter-pill" data-ga-meter="stars">⭐ ${st.stars}/32</span>
        <span class="meter-pill" data-ga-meter="tickets">🎫 ${st.tickets}/${MAX_TICKETS}</span>
        <button type="button" class="icon-btn ${audio.sfxEnabled ? '' : 'off'}" data-ui-action="toggle-sfx">${audio.sfxEnabled ? '🎵 音效开' : '🔇 静音'}</button>
        <button type="button" class="icon-btn ${audio.voiceEnabled ? '' : 'off'}" data-ui-action="toggle-voice">${audio.voiceEnabled ? '🗣️ 读音开' : '🗣️ 读音关'}</button>
      </div>
    </header>

    ${ceremonyHtml}

    <section class="stage-card" data-ga-world data-ga-art-stage data-ga-world-surface>
      <div class="stage-header">
        <span class="stage-title">${sm.icon} ${sm.shortName} · 第 ${st.itemIndex + 1}/${sm.total} 班车</span>
        <button type="button" class="icon-btn voice-btn" data-ga-action="read-item">🔊 听读音</button>
      </div>
      <div class="stage-wrap">
        ${renderPinyinSvg(st)}
      </div>
      <div class="feedback-toast ${toastClass}" role="status" aria-live="polite">
        <span>${toastText}</span>
        ${st.itemSolved ? `<button type="button" class="next-btn" style="min-height:40px;font-size:15px;padding:6px 14px;" data-ga-action="next-item">下一班 ➡️</button>` : ''}
      </div>
    </section>

    <section class="console-card" aria-label="拼音操作台">
      ${renderConsole(st)}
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
  }
});

window.__GA__ = {
  version: 1,
  reset(seed) {
    const st = engine.reset(seed);
    render();
    return st;
  },
  state: () => engine.state(),
  status: () => engine.status(),
  legalActions: () => engine.legalActions(),
  step(action) {
    const st = engine.step(action);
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
