import { createAudioSystem } from './audio.js';
import { POEMS } from './poems.js';
import { ACT_META, createGameEngine, MAX_HEARTS } from './rules.js';
import { renderPoemSvg } from './scenes.js';

window.__GA_READY__ = false;

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || 1;

const audio = createAudioSystem();
const engine = createGameEngine(initialSeed);
const root = document.getElementById('app');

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

  if (fromHuman) {
    if (actionId.startsWith('poem-')) {
      const p = POEMS[nextState.poemIndex];
      audio.playPaintBrush();
      audio.playVoiceClip(`poem-${p.id}-full`, `${p.title}，${p.lines.map((l) => l.text).join('')}`);
    } else if (actionId === 'read-full') {
      const p = POEMS[nextState.poemIndex];
      audio.playSuccessArpeggio();
      audio.playVoiceClip(`poem-${p.id}-full`, `${p.title}，${p.lines.map((l) => l.text).join('')}`, { force: true });
    } else if (res) {
      if (res.kind === 'line-painted') audio.playPaintBrush();
      else if (res.kind === 'act1-win' || res.kind === 'act2-win' || res.kind === 'act3-win') audio.playSuccessArpeggio();
      else if (res.kind === 'lantern-step' || res.kind === 'lantern-line-ok') audio.playLanternStep(nextState.act2Built.length);
      else if (res.kind === 'stamped') audio.playStamp();
      else if (res.ok === false) audio.playGentleOops();

      if (res.voiceId) {
        audio.playVoiceClip(res.voiceId, res.message);
      }
    }
  }

  render();
}

function renderConsole(st) {
  const poem = POEMS[st.poemIndex];

  // ACT 1: Paint the scene
  if (st.actIndex === 0) {
    const line = poem.lines[Math.min(3, st.lineIndex)];
    if (st.actSolved) {
      return `
        <div class="line-spotlight">
          <div class="line-pinyin">${poem.author}</div>
          <div class="line-hanzi">${poem.lines.map((l) => l.text).join(' ')}</div>
        </div>
        <div class="action-row">
          <button type="button" class="icon-btn primary" data-ga-action="read-full">🎵 再听整首朗诵</button>
          <button type="button" class="next-btn" data-ga-action="next-act">进入第二幕：诗句灯笼 🏮</button>
        </div>
      `;
    }
    return `
      <div class="line-spotlight">
        <div class="line-pinyin">第 ${st.lineIndex + 1}/4 句 · ${line.pinyin}</div>
        <div class="line-hanzi">${line.text}</div>
      </div>
      <div class="prop-grid">
        ${st.act1Options.map((opt) => `
          <button type="button" class="prop-card" data-ga-action="pick-prop-${opt.slot}">
            <span class="p-ico">${opt.icon}</span>
            <span>${opt.label}</span>
          </button>
        `).join('')}
      </div>
      <div class="action-row">
        <button type="button" class="icon-btn primary" data-ga-action="read-full">🎵 整首朗诵</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 听这句诗</button>
      </div>
    `;
  }

  // ACT 2: Poem Lanterns
  if (st.actIndex === 1) {
    if (st.actSolved) {
      return `
        <div class="scroll-lines">
          ${poem.lines.map((l) => `<span class="scroll-chip">🏮 ${l.text}</span>`).join('')}
        </div>
        <div class="action-row">
          <button type="button" class="icon-btn primary" data-ga-action="read-full">🎵 整首朗诵</button>
          <button type="button" class="next-btn" data-ga-action="next-act">进入第三幕：盖布背诵 🎭</button>
        </div>
      `;
    }
    const line = poem.lines[st.lineIndex];
    return `
      ${st.act2DoneLines.length ? `<div class="scroll-lines">${st.act2DoneLines.map((t) => `<span class="scroll-chip">✓ ${t}</span>`).join('')}</div>` : ''}
      <div class="line-spotlight">
        <div class="line-pinyin">第 ${st.lineIndex + 1}/4 句 · 按五言节奏依次点亮灯笼（${line.kidMeaning}）</div>
        <div class="lantern-slots" style="margin-top:6px;">
          ${line.chunks.map((_, idx) => {
            const val = st.act2Built[idx];
            return `<div class="lantern-slot ${val ? 'filled' : ''}">${val || '?'}</div>`;
          }).join('')}
        </div>
      </div>
      <div class="lantern-tray">
        ${st.act2Lanterns.map((lan) => `
          <button type="button" class="lantern-btn" data-ga-action="pick-lantern-${lan.slot}" ${lan.used ? 'disabled' : ''}>
            🏮 ${lan.text}
          </button>
        `).join('')}
      </div>
      <div class="action-row">
        <button type="button" class="icon-btn" data-ga-action="clear-lantern">⌫ 重拼本句</button>
        <button type="button" class="icon-btn" data-ga-action="hint-step">💡 听这句提示</button>
        <button type="button" class="icon-btn primary" data-ga-action="read-full">🎵 整首朗诵</button>
      </div>
    `;
  }

  // ACT 3: Curtain Recitation
  return `
    <div class="action-row">
      <button type="button" class="icon-btn" data-ga-action="toggle-mask">
        ${st.reciteMode === 'half' ? '🎭 切全遮看画背诵（进阶）' : '🎭 切半遮提示词（入门）'}
      </button>
      <button type="button" class="icon-btn primary" data-ga-action="read-full">🎵 整首跟读朗诵</button>
      <button type="button" class="icon-btn" data-ga-action="hint-step">💡 背诵提示</button>
    </div>
    <div class="recite-grid">
      ${poem.lines.map((line, idx) => {
        const revealed = st.reciteRevealed[idx];
        const stamped = st.reciteStamped[idx];
        const coverText = st.reciteMode === 'half' ? `✨ 揭开第 ${idx + 1} 句：${line.halfCue}` : `✨ 看画背完点我揭开第 ${idx + 1} 句`;
        return `
          <div class="curtain-card ${stamped ? 'stamped' : ''}">
            ${revealed
              ? `<div class="line-pinyin">${line.pinyin}</div>
                 <div class="curtain-revealed">${line.text}</div>
                 <div class="curtain-actions">
                   <button type="button" class="icon-btn" data-ga-action="reveal-line-${idx}">🔊 再听</button>
                   ${stamped
                     ? `<span style="color:#065F46;font-weight:900;padding:8px 4px;">💮 已背会</span>`
                     : `<button type="button" class="stamp-btn" data-ga-action="stamp-line-${idx}">✅ 我背对啦</button>`
                   }
                 </div>`
              : `<button type="button" class="curtain-cover" data-ga-action="reveal-line-${idx}">${coverText}</button>`
            }
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function render() {
  const st = engine.state();
  const poem = POEMS[st.poemIndex];
  const last = st.lastResult;
  const toastClass = !last ? '' : last.ok === true ? 'ok' : last.ok === false ? 'err' : 'hint';
  const toastText = last
    ? last.message
    : st.actIndex === 0
      ? `先听诗句，点选最符合《${poem.title}》这一句的画面积木！`
      : st.actIndex === 1
        ? `按正确语序点亮灯笼，拼出《${poem.title}》的每一句！`
        : `看着上面的水墨画大声背出来，再逐句揭开丝绸幕布核对盖印章！`;

  const ceremonyHtml =
    st.status === 'won'
      ? `<div class="ceremony-bar" role="status">
           <span>🏆 太厉害啦！一年级必背 5 首古诗 15 枚朱砂印章全集齐，你是小小古诗大王！</span>
         </div>`
      : st.status === 'lost'
        ? `<div class="ceremony-bar loss" role="alert" data-ga-cause="hearts-empty">
             <span>💡 ${st.lossCause}</span>
             <button type="button" class="next-btn" data-ga-action="retry-hearts">✨ 补充灵感继续玩</button>
           </div>`
        : '';

  root.innerHTML = `
    <header class="top-bar">
      <div class="brand">
        <a href="../../index.html" class="icon-btn" style="text-decoration:none;display:inline-flex;align-items:center;gap:4px;">🏠 大厅</a>
        <span>📜 诗画小剧场</span>
      </div>
      <nav class="poem-tabs" aria-label="选择古诗">
        ${POEMS.map((p, idx) => {
          const allDone = st.cleared[idx].every(Boolean);
          return `
            <button type="button"
              class="poem-tab ${st.poemIndex === idx ? 'active' : ''} ${allDone ? 'done' : ''}"
              data-ga-action="poem-${idx}">
              ${p.icon} ${p.title}${allDone ? '💮' : ''}
            </button>
          `;
        }).join('')}
      </nav>
      <div class="tool-group">
        <span class="meter-pill" data-ga-meter="seals">💮 ${st.seals}/15</span>
        <span class="meter-pill" data-ga-meter="hearts">❤️ ${st.hearts}/${MAX_HEARTS}</span>
        <button type="button" class="icon-btn ${audio.sfxEnabled ? '' : 'off'}" data-ui-action="toggle-sfx">${audio.sfxEnabled ? '🎵 古筝开' : '🔇 静音'}</button>
        <button type="button" class="icon-btn ${audio.voiceEnabled ? '' : 'off'}" data-ui-action="toggle-voice">${audio.voiceEnabled ? '🗣️ 朗诵开' : '🗣️ 朗诵关'}</button>
      </div>
    </header>

    <div class="act-bar">
      <div class="act-tabs" role="tablist">
        ${ACT_META.map((a, idx) => `
          <button type="button"
            class="act-tab ${st.actIndex === idx ? 'active' : ''} ${st.cleared[st.poemIndex][idx] ? 'cleared' : ''}"
            data-ga-action="act-${idx}">
            ${a.icon} ${a.shortName}${st.cleared[st.poemIndex][idx] ? ' ✓' : ''}
          </button>
        `).join('')}
      </div>
      <button type="button" class="icon-btn primary" data-ga-action="read-full">🔊 听整首《${poem.title}》</button>
    </div>

    ${ceremonyHtml}

    <section class="stage-card" data-ga-world data-ga-art-stage data-ga-world-surface>
      <div class="poem-header">
        <div>
          <span class="poem-title">${poem.icon} 《${poem.title}》</span>
          <span class="poem-author">${poem.author}</span>
        </div>
        <span style="font-size:13px;font-weight:700;color:#64748B;">${poem.summary}</span>
      </div>
      <div class="stage-wrap">
        ${renderPoemSvg(st)}
      </div>
      <div class="feedback-toast ${toastClass}" role="status" aria-live="polite">
        <span>${toastText}</span>
        ${st.actSolved && st.actIndex < 2
          ? `<button type="button" class="next-btn" style="min-height:40px;font-size:14px;padding:6px 12px;" data-ga-action="next-act">下一幕 ➡️</button>`
          : ''}
      </div>
    </section>

    <section class="console-card" aria-label="诗画互动台">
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
