// Pure deterministic 3-act rules engine for 《诗画小剧场》
import { POEMS } from './poems.js';

export const ACT_META = [
  { id: 'paint', shortName: '第一幕：摆景演诗', icon: '🎨', ruleId: 'K1' },
  { id: 'lantern', shortName: '第二幕：诗句灯笼', icon: '🏮', ruleId: 'K2' },
  { id: 'recite', shortName: '第三幕：盖布背诵', icon: '🎭', ruleId: 'K3' },
];

export const MAX_HEARTS = 6;

export function createRng(seed = 1) {
  let a = (Number(seed) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle(items, rng) {
  const arr = items.map((item, idx) => ({ ...item, _orig: idx }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure at least one element moved when length >= 3 and items are distinct
  const labels = arr.map((x) => x.text || x.label);
  if (arr.length >= 3 && arr.every((x, i) => x._orig === i) && new Set(labels).size > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function buildAct1Options(poem, lineIdx, rng) {
  const line = poem.lines[lineIdx];
  const raw = [
    { id: 'prop-correct', icon: line.propIcon, label: line.propLabel, correct: true },
    { id: 'prop-wrong-0', icon: line.distractors[0].icon, label: line.distractors[0].label, correct: false },
    { id: 'prop-wrong-1', icon: line.distractors[1].icon, label: line.distractors[1].label, correct: false },
  ];
  return deterministicShuffle(raw, rng).map((item, idx) => ({
    slot: idx,
    icon: item.icon,
    label: item.label,
    correct: item.correct,
  }));
}

function buildAct2Lanterns(poem, lineIdx, rng) {
  const chunks = poem.lines[lineIdx].chunks;
  const raw = chunks.map((text, idx) => ({ text, targetPos: idx }));
  const shuffled = deterministicShuffle(raw, rng);
  return shuffled.map((item, idx) => ({
    slot: idx,
    text: item.text,
    used: false,
  }));
}

export function createGameEngine(seed = 1) {
  let currentSeed = Number(seed) || 1;
  let rng = createRng(currentSeed);
  let state = null;

  function initPoemProgress() {
    return POEMS.map(() => [false, false, false]); // [act1, act2, act3]
  }

  function loadAct(poemIndex, actIndex) {
    const safePoem = Math.max(0, Math.min(POEMS.length - 1, poemIndex));
    const safeAct = Math.max(0, Math.min(2, actIndex));
    const poem = POEMS[safePoem];

    state.poemIndex = safePoem;
    state.actIndex = safeAct;
    state.lineIndex = 0;
    state.paintedCount = safeAct === 0 ? 0 : 4;
    state.act1Options = buildAct1Options(poem, 0, rng);
    state.act2Lanterns = buildAct2Lanterns(poem, 0, rng);
    state.act2Built = [];
    state.act2DoneLines = [];
    state.reciteMode = 'half'; // 'half' | 'full'
    state.reciteRevealed = [false, false, false, false];
    state.reciteStamped = [false, false, false, false];
    state.wrongPropFlash = null;
    state.actSolved = false;
    state.lastResult = null;
    if (state.status === 'lost') {
      state.hearts = MAX_HEARTS;
      state.status = 'playing';
      state.lossCause = '';
    }
  }

  function initState(newSeed) {
    currentSeed = Number(newSeed) || 1;
    rng = createRng(currentSeed);
    state = {
      seed: currentSeed,
      poemIndex: 0,
      actIndex: 0,
      lineIndex: 0,
      paintedCount: 0,
      act1Options: [],
      act2Lanterns: [],
      act2Built: [],
      act2DoneLines: [],
      reciteMode: 'half',
      reciteRevealed: [false, false, false, false],
      reciteStamped: [false, false, false, false],
      wrongPropFlash: null,
      actSolved: false,
      cleared: initPoemProgress(),
      seals: 0,
      hearts: MAX_HEARTS,
      hintsUsed: 0,
      readAllCount: 0,
      lastResult: null,
      status: 'playing',
      lossCause: '',
      turn: 0,
    };
    loadAct(0, 0);
    return getState();
  }

  function markCurrentActCleared() {
    if (!state.cleared[state.poemIndex][state.actIndex]) {
      state.cleared[state.poemIndex][state.actIndex] = true;
      state.seals = state.cleared.flat().filter(Boolean).length;
    }
    state.actSolved = true;
    state.hearts = MAX_HEARTS;
    // Winning a full poem (all 3 acts of current poem) or all 15 acts triggers celebration
    if (state.cleared[state.poemIndex].every(Boolean) && state.seals >= 3) {
      if (state.seals >= POEMS.length * 3) {
        state.status = 'won';
      }
    }
  }

  function getState() {
    return JSON.parse(JSON.stringify(state));
  }

  function legalActions() {
    if (state.status === 'lost') {
      return [
        { id: 'retry-hearts', label: '补充灵感继续背', type: 'retry' },
        { id: 'hint-step', label: '听听小提示', type: 'hint', idle: true },
      ];
    }
    const actions = [];
    for (let p = 0; p < POEMS.length; p++) {
      actions.push({ id: `poem-${p}`, label: POEMS[p].title, type: 'poem' });
    }
    for (let a = 0; a < 3; a++) {
      actions.push({ id: `act-${a}`, label: ACT_META[a].shortName, type: 'act' });
    }
    if (state.actIndex === 0 && !state.actSolved) {
      for (let i = 0; i < state.act1Options.length; i++) {
        actions.push({ id: `pick-prop-${i}`, label: state.act1Options[i].label, type: 'pick-prop' });
      }
    } else if (state.actIndex === 1 && !state.actSolved) {
      for (let i = 0; i < state.act2Lanterns.length; i++) {
        if (!state.act2Lanterns[i].used) {
          actions.push({ id: `pick-lantern-${i}`, label: state.act2Lanterns[i].text, type: 'pick-lantern' });
        }
      }
      actions.push({ id: 'clear-lantern', label: '重拼本句', type: 'clear' });
    } else if (state.actIndex === 2) {
      actions.push({ id: 'toggle-mask', label: state.reciteMode === 'half' ? '切全遮挑战' : '切半遮提示', type: 'mask' });
      for (let i = 0; i < 4; i++) {
        actions.push({ id: `reveal-line-${i}`, label: `揭开第${i + 1}句`, type: 'reveal' });
        if (state.reciteRevealed[i] && !state.reciteStamped[i]) {
          actions.push({ id: `stamp-line-${i}`, label: `第${i + 1}句背对啦`, type: 'stamp' });
        }
      }
    }
    if (state.actSolved && state.actIndex < 2) {
      actions.push({ id: 'next-act', label: '进入下一幕', type: 'next' });
    }
    actions.push({ id: 'read-full', label: '整首朗诵', type: 'read' });
    actions.push({ id: 'hint-step', label: '听听小提示', type: 'hint', idle: true });
    return actions;
  }

  function actionTags(action) {
    const id = typeof action === 'string' ? action : action?.id;
    const poem = POEMS[state.poemIndex];
    if (id?.startsWith('pick-prop-')) {
      const opt = state.act1Options[Number(id.slice(10))];
      return opt ? [opt.correct ? 'K1:follow' : 'K1:violate'] : [];
    }
    if (id?.startsWith('pick-lantern-')) {
      const lan = state.act2Lanterns[Number(id.slice(13))];
      const expected = poem.lines[state.lineIndex]?.chunks[state.act2Built.length];
      return lan ? [lan.text === expected ? 'K2:follow' : 'K2:violate'] : [];
    }
    if (id?.startsWith('stamp-line-')) return ['K3:follow'];
    return [];
  }

  function step(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (!id) return getState();
    state.turn += 1;
    const poem = POEMS[state.poemIndex];

    if (id === 'retry-hearts') {
      state.hearts = MAX_HEARTS;
      state.status = 'playing';
      state.lossCause = '';
      state.lastResult = null;
      return getState();
    }

    if (id === 'read-full') {
      state.readAllCount += 1;
      state.lastResult = {
        ok: null,
        kind: 'read-full',
        voiceId: `poem-${poem.id}-full`,
        message: `🎵 跟着温柔主播一起朗诵《${poem.title}》吧！`,
      };
      return getState();
    }

    if (id === 'hint-step') {
      state.hintsUsed += 1;
      const line = poem.lines[Math.min(3, state.lineIndex)];
      if (state.actIndex === 0) {
        state.lastResult = {
          ok: null,
          kind: 'hint',
          voiceId: `line-${poem.id}-${state.lineIndex}`,
          message: `💡 听这句诗的画面：“${line.text}” —— ${line.kidMeaning}`,
        };
      } else if (state.actIndex === 1) {
        const nextChunk = line.chunks[state.act2Built.length] || line.chunks[0];
        state.lastResult = {
          ok: null,
          kind: 'hint',
          voiceId: `line-${poem.id}-${state.lineIndex}`,
          message: `💡 听一遍再拼哦！下一个灯笼是「${nextChunk}」！`,
        };
      } else {
        state.lastResult = {
          ok: null,
          kind: 'hint',
          voiceId: `poem-${poem.id}-full`,
          message: `💡 看着水墨画卷大声背诵，再点丝绸幕布逐句核对并盖上印章吧！`,
        };
      }
      return getState();
    }

    if (id.startsWith('poem-')) {
      loadAct(Number(id.slice(5)), 0);
      return getState();
    }

    if (id.startsWith('act-')) {
      loadAct(state.poemIndex, Number(id.slice(4)));
      return getState();
    }

    if (id === 'next-act') {
      if (state.actIndex < 2) loadAct(state.poemIndex, state.actIndex + 1);
      else loadAct((state.poemIndex + 1) % POEMS.length, 0);
      return getState();
    }

    // ACT 1: Paint the scene
    if (id.startsWith('pick-prop-') && state.actIndex === 0 && !state.actSolved) {
      const idx = Number(id.slice(10));
      const opt = state.act1Options[idx];
      if (!opt) return getState();
      const line = poem.lines[state.lineIndex];
      if (opt.correct) {
        state.wrongPropFlash = null;
        state.paintedCount = state.lineIndex + 1;
        const doneLine = state.lineIndex;
        if (state.lineIndex < 3) {
          state.lineIndex += 1;
          state.act1Options = buildAct1Options(poem, state.lineIndex, rng);
          state.lastResult = {
            ok: true,
            kind: 'line-painted',
            voiceId: `line-${poem.id}-${doneLine}`,
            message: `🎨 画上去啦！“${line.text}” —— ${line.kidMeaning}`,
          };
        } else {
          markCurrentActCleared();
          state.lastResult = {
            ok: true,
            kind: 'act1-win',
            voiceId: `poem-${poem.id}-full`,
            message: `✨ 整幅《${poem.title}》水墨画卷活起来啦！听完整首诗，准备去点亮诗句灯笼吧！`,
          };
        }
      } else {
        state.wrongPropFlash = { icon: opt.icon, label: opt.label };
        state.hearts = Math.max(0, state.hearts - 1);
        if (state.hearts === 0) {
          state.status = 'lost';
          state.lossCause = '小灵感用完啦，点一下补充灵感马上继续画诗！';
          state.lastResult = {
            ok: false,
            kind: 'lost',
            voiceId: 'fb-hearts-empty',
            message: state.lossCause,
          };
        } else {
          state.lastResult = {
            ok: false,
            kind: 'wrong-prop',
            voiceId: 'fb-wrong-prop',
            message: `哈哈串台啦！“${opt.label}”不是这句诗的画面哦，再看看“${line.text}”！`,
          };
        }
      }
      return getState();
    }

    // ACT 2: Poem Lanterns (word order & rhythm)
    if (id === 'clear-lantern' && state.actIndex === 1 && !state.actSolved) {
      state.act2Built = [];
      for (const lan of state.act2Lanterns) lan.used = false;
      state.lastResult = null;
      return getState();
    }

    if (id.startsWith('pick-lantern-') && state.actIndex === 1 && !state.actSolved) {
      const idx = Number(id.slice(13));
      const lan = state.act2Lanterns[idx];
      if (!lan || lan.used) return getState();
      const line = poem.lines[state.lineIndex];
      const expected = line.chunks[state.act2Built.length];
      if (lan.text === expected) {
        lan.used = true;
        state.act2Built.push(lan.text);
        if (state.act2Built.length === line.chunks.length) {
          const finishedIdx = state.lineIndex;
          state.act2DoneLines.push(line.text);
          if (state.lineIndex < 3) {
            state.lineIndex += 1;
            state.act2Built = [];
            state.act2Lanterns = buildAct2Lanterns(poem, state.lineIndex, rng);
            state.lastResult = {
              ok: true,
              kind: 'lantern-line-ok',
              voiceId: `line-${poem.id}-${finishedIdx}`,
              message: `🏮 拼对啦！“${line.text}” 灯笼点亮，继续拼下一句！`,
            };
          } else {
            markCurrentActCleared();
            state.lastResult = {
              ok: true,
              kind: 'act2-win',
              voiceId: 'fb-act2-win',
              message: `🏮 太棒啦！《${poem.title}》四句灯笼全部点亮，语序记得牢牢的！去挑战第三幕盖布背诵吧！`,
            };
          }
        } else {
          state.lastResult = {
            ok: true,
            kind: 'lantern-step',
            voiceId: null,
            message: `点亮了「${lan.text}」，接着点下一个灯笼！`,
          };
        }
      } else {
        state.hearts = Math.max(0, state.hearts - 1);
        if (state.hearts === 0) {
          state.status = 'lost';
          state.lossCause = '小灵感用完啦，点一下补充灵感马上继续拼灯笼！';
          state.lastResult = { ok: false, kind: 'lost', voiceId: 'fb-hearts-empty', message: state.lossCause };
        } else {
          state.lastResult = {
            ok: false,
            kind: 'wrong-lantern',
            voiceId: 'fb-wrong-lantern',
            message: `顺序差一点点哦！想一想这句诗先念哪几个字？点「💡 小提示」可以再听一遍！`,
          };
        }
      }
      return getState();
    }

    // ACT 3: Curtain Recitation
    if (id === 'toggle-mask' && state.actIndex === 2) {
      state.reciteMode = state.reciteMode === 'half' ? 'full' : 'half';
      state.reciteRevealed = [false, false, false, false];
      state.reciteStamped = [false, false, false, false];
      state.actSolved = false;
      state.lastResult = {
        ok: null,
        kind: 'mask-changed',
        voiceId: state.reciteMode === 'full' ? 'fb-mode-full' : 'fb-mode-half',
        message:
          state.reciteMode === 'full'
            ? '🎭 已切换「全遮看画背诵」！看着水墨画大声背出来，再逐句揭幕核对！'
            : '🎭 已切换「半遮留提示词」！先借开头两字顺一顺，再揭幕核对！',
      };
      return getState();
    }

    if (id.startsWith('reveal-line-') && state.actIndex === 2) {
      const idx = Number(id.slice(12));
      if (idx >= 0 && idx < 4) {
        state.reciteRevealed[idx] = true;
        state.lineIndex = idx;
        state.lastResult = {
          ok: null,
          kind: 'revealed',
          voiceId: `line-${poem.id}-${idx}`,
          message: `第 ${idx + 1} 句：“${poem.lines[idx].text}” —— 背对了吗？点绿色按钮盖上通关印章！`,
        };
      }
      return getState();
    }

    if (id.startsWith('stamp-line-') && state.actIndex === 2) {
      const idx = Number(id.slice(11));
      if (idx >= 0 && idx < 4 && state.reciteRevealed[idx]) {
        state.reciteStamped[idx] = true;
        if (state.reciteStamped.every(Boolean)) {
          markCurrentActCleared();
          state.lastResult = {
            ok: true,
            kind: 'act3-win',
            voiceId: state.status === 'won' ? 'fb-grand-win' : 'fb-act3-win',
            message:
              state.status === 'won'
                ? '🏆 哇塞！一年级必背 5 首古诗全部集齐印章，你是真正的小小古诗大王！'
                : `💮 盖满 4 枚朱砂印章！你已经把《${poem.title}》稳稳背下来啦！可以切换下一首古诗继续玩！`,
          };
        } else {
          state.lastResult = {
            ok: true,
            kind: 'stamped',
            voiceId: 'fb-stamp-ok',
            message: `💮 第 ${idx + 1} 句背对啦，盖上朱砂红印！继续揭开下一句吧！`,
          };
        }
      }
      return getState();
    }

    return getState();
  }

  function progress() {
    const base = state.seals / (POEMS.length * 3);
    const local = state.actIndex === 0 ? state.paintedCount / 16 : state.actIndex === 1 ? state.act2DoneLines.length / 16 : state.reciteStamped.filter(Boolean).length / 16;
    return Math.min(1, Number((base + local).toFixed(3)));
  }

  function snapshot() {
    return JSON.stringify(state);
  }

  function restore(snap) {
    state = typeof snap === 'string' ? JSON.parse(snap) : JSON.parse(JSON.stringify(snap));
    return getState();
  }

  initState(currentSeed);

  return {
    version: 1,
    reset: initState,
    state: getState,
    status: () => state.status,
    legalActions,
    step,
    progress,
    snapshot,
    restore,
    actionTags,
    phase: () => `${POEMS[state.poemIndex].id}-${ACT_META[state.actIndex].id}`,
  };
}
