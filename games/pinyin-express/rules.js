// Pure deterministic rules engine for 《拼音小火车》 (4 stations)
import { applyTone, BLEND_ITEMS, RULE_ITEMS, SWITCH_ITEMS, TONE_ITEMS, TONE_META } from './data.js';

export const STATION_META = [
  { id: 'tones', shortName: '声调过山车', icon: '🎢', ruleId: 'K1', total: TONE_ITEMS.length },
  { id: 'blend', shortName: '拼读小火车', icon: '🚂', ruleId: 'K2', total: BLEND_ITEMS.length },
  { id: 'switch', shortName: '易混道岔站', icon: '🔀', ruleId: 'K3', total: SWITCH_ITEMS.length },
  { id: 'rules', shortName: '标调与摘墨镜', icon: '🎩', ruleId: 'K4', total: RULE_ITEMS.length },
];

export const MAX_TICKETS = 6;

export function createGameEngine(seed = 1) {
  let currentSeed = Number(seed) || 1;
  let state = null;

  function initState(newSeed) {
    currentSeed = Number(newSeed) || 1;
    state = {
      seed: currentSeed,
      stationIndex: 0,
      itemIndex: 0,
      // Station 2 builder picks
      selInitial: null,
      selFinal: null,
      selTone: null,
      // Visual animation states
      trainAnim: 'idle', // 'idle' | 'go-tone-1..4' | 'go-ok' | 'go-oops' | 'switch-N' | 'hat-N' | 'dots-drop' | 'dots-keep'
      itemSolved: false,
      stationCleared: [false, false, false, false],
      donePerStation: [0, 0, 0, 0],
      stars: 0,
      tickets: MAX_TICKETS,
      hintsUsed: 0,
      lastResult: null,
      status: 'playing',
      lossCause: '',
      turn: 0,
    };
    return getState();
  }

  function currentList(stationIndex = state.stationIndex) {
    if (stationIndex === 0) return TONE_ITEMS;
    if (stationIndex === 1) return BLEND_ITEMS;
    if (stationIndex === 2) return SWITCH_ITEMS;
    return RULE_ITEMS;
  }

  function currentItem() {
    const list = currentList();
    return list[Math.min(state.itemIndex, list.length - 1)];
  }

  function resetItemUi() {
    state.selInitial = null;
    state.selFinal = null;
    state.selTone = null;
    state.trainAnim = 'idle';
    state.itemSolved = false;
    state.lastResult = null;
  }

  function loadStation(idx) {
    const safe = Math.max(0, Math.min(3, idx));
    state.stationIndex = safe;
    state.itemIndex = Math.min(state.donePerStation[safe], currentList(safe).length - 1);
    resetItemUi();
    if (state.status === 'lost') {
      state.tickets = MAX_TICKETS;
      state.status = 'playing';
      state.lossCause = '';
    }
  }

  function markItemSolved() {
    state.itemSolved = true;
    const s = state.stationIndex;
    if (state.itemIndex + 1 > state.donePerStation[s]) {
      state.donePerStation[s] = state.itemIndex + 1;
      state.stars = state.donePerStation.reduce((a, b) => a + b, 0);
    }
    if (state.donePerStation[s] >= currentList(s).length) {
      state.stationCleared[s] = true;
    }
    state.tickets = MAX_TICKETS;
    if (state.stationCleared.every(Boolean)) {
      state.status = 'won';
    }
  }

  function recordMistake(msg, voiceId, anim = 'go-oops') {
    state.trainAnim = anim;
    state.tickets = Math.max(0, state.tickets - 1);
    if (state.tickets === 0) {
      state.status = 'lost';
      state.lossCause = '车票用完啦！点一下“领新车票”马上继续发车！';
      state.lastResult = { ok: false, kind: 'lost', voiceId: 'fb-tickets-empty', message: state.lossCause };
    } else {
      state.lastResult = { ok: false, kind: 'wrong', voiceId, message: msg };
    }
  }

  function getState() {
    return JSON.parse(JSON.stringify(state));
  }

  function legalActions() {
    if (state.status === 'lost') {
      return [
        { id: 'retry-tickets', label: '领新车票继续发车', type: 'retry' },
        { id: 'hint-step', label: '小提示', type: 'hint', idle: true },
      ];
    }
    const actions = [];
    for (let s = 0; s < 4; s++) {
      actions.push({ id: `station-${s}`, label: STATION_META[s].shortName, type: 'station' });
    }
    const item = currentItem();
    if (!state.itemSolved) {
      if (state.stationIndex === 0) {
        for (let t = 1; t <= 4; t++) actions.push({ id: `tone-${t}`, label: TONE_META[t - 1].name, type: 'tone' });
      } else if (state.stationIndex === 1) {
        item.initialOpts.forEach((v, i) => actions.push({ id: `init-${i}`, label: v, type: 'init' }));
        item.finalOpts.forEach((v, i) => actions.push({ id: `fin-${i}`, label: v, type: 'fin' }));
        for (let t = 1; t <= 4; t++) actions.push({ id: `btone-${t}`, label: TONE_META[t - 1].mark, type: 'btone' });
        actions.push({ id: 'depart-train', label: '拼读发车', type: 'play' });
      } else if (state.stationIndex === 2) {
        item.tracks.forEach((tr, i) => actions.push({ id: `track-${i}`, label: tr.letter, type: 'track' }));
      } else if (state.stationIndex === 3) {
        if (item.kind === 'hat') {
          item.vowelIndices.forEach((vIdx) => actions.push({ id: `hat-${vIdx}`, label: item.letters[vIdx], type: 'hat' }));
        } else {
          actions.push({ id: 'dots-drop', label: '摘掉两点墨镜', type: 'dots' });
          actions.push({ id: 'dots-keep', label: '留着两点墨镜', type: 'dots' });
        }
      }
    } else {
      actions.push({ id: 'next-item', label: '下一班火车', type: 'next' });
    }
    actions.push({ id: 'read-item', label: '再听读音', type: 'read' });
    actions.push({ id: 'hint-step', label: '小提示', type: 'hint', idle: true });
    return actions;
  }

  function actionTags(action) {
    const id = typeof action === 'string' ? action : action?.id;
    const item = currentItem();
    if (state.stationIndex === 0 && id?.startsWith('tone-')) {
      return Number(id.slice(5)) === item.tone ? ['K1:follow'] : ['K1:violate'];
    }
    if (state.stationIndex === 1 && id === 'depart-train') {
      const ok = state.selInitial === item.initial && state.selFinal === item.final && state.selTone === item.tone;
      return [ok ? 'K2:follow' : 'K2:violate'];
    }
    if (state.stationIndex === 2 && id?.startsWith('track-')) {
      const tr = item.tracks[Number(id.slice(6))];
      return tr ? [tr.letter === item.answer ? 'K3:follow' : 'K3:violate'] : [];
    }
    if (state.stationIndex === 3 && (id?.startsWith('hat-') || id === 'dots-drop' || id === 'dots-keep')) {
      const ok = item.kind === 'hat'
        ? Number(id.slice(4)) === item.answerIndex
        : (id === 'dots-drop') === item.dropDots;
      return [ok ? 'K4:follow' : 'K4:violate'];
    }
    return [];
  }

  function step(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (!id) return getState();
    state.turn += 1;
    const item = currentItem();

    if (id === 'retry-tickets') {
      state.tickets = MAX_TICKETS;
      state.status = 'playing';
      state.lossCause = '';
      state.lastResult = null;
      return getState();
    }

    if (id === 'read-item') {
      state.lastResult = {
        ok: null,
        kind: 'read',
        voiceId: item.voiceId,
        message: `🔊 仔细听读音：${item.icon} ${item.word}`,
      };
      return getState();
    }

    if (id === 'hint-step') {
      state.hintsUsed += 1;
      if (state.stationIndex === 0) {
        const tm = TONE_META[item.tone - 1];
        state.lastResult = { ok: null, kind: 'hint', voiceId: item.voiceId, message: `💡 听声音起伏：“${item.word}”走的是「${tm.name} · ${tm.track}」哦！` };
      } else if (state.stationIndex === 1) {
        state.lastResult = { ok: null, kind: 'hint', voiceId: item.voiceId, message: `💡 声母车头是「${item.initial}」，韵母车厢是「${item.final}」，再选第 ${item.tone} 声！` };
      } else if (state.stationIndex === 2) {
        state.lastResult = { ok: null, kind: 'hint', voiceId: item.voiceId, message: `💡 ${item.tip}` };
      } else {
        state.lastResult = { ok: null, kind: 'hint', voiceId: item.voiceId, message: `💡 ${item.rhyme}` };
      }
      return getState();
    }

    if (id.startsWith('station-')) {
      loadStation(Number(id.slice(8)));
      return getState();
    }

    if (id === 'next-item') {
      const list = currentList();
      if (state.itemIndex + 1 < list.length) {
        state.itemIndex += 1;
        resetItemUi();
      } else {
        loadStation((state.stationIndex + 1) % 4);
      }
      return getState();
    }

    // Station 0: Tone Roller Coaster
    if (state.stationIndex === 0 && id.startsWith('tone-') && !state.itemSolved) {
      const picked = Number(id.slice(5));
      if (picked === item.tone) {
        state.trainAnim = `go-tone-${picked}`;
        markItemSolved();
        state.lastResult = {
          ok: true,
          kind: 'ok',
          voiceId: item.voiceId,
          message: `🎢 太准啦！${item.syllable}（${item.word}）正是「${TONE_META[picked - 1].name} · ${TONE_META[picked - 1].track}」！`,
        };
      } else {
        const pickedMeta = TONE_META[picked - 1];
        recordMistake(
          `咦，${pickedMeta.name}（${applyTone(item.base, picked)}）听起来不太对哦！再点「🔊 听读音」感受一下音高变化！`,
          'fb-tone-wrong',
          `go-tone-${picked}`,
        );
      }
      return getState();
    }

    // Station 1: Blending Train
    if (state.stationIndex === 1 && !state.itemSolved) {
      if (id.startsWith('init-')) {
        state.selInitial = item.initialOpts[Number(id.slice(5))] ?? null;
        state.lastResult = null;
        return getState();
      }
      if (id.startsWith('fin-')) {
        state.selFinal = item.finalOpts[Number(id.slice(4))] ?? null;
        state.lastResult = null;
        return getState();
      }
      if (id.startsWith('btone-')) {
        state.selTone = Number(id.slice(6));
        state.lastResult = null;
        return getState();
      }
      if (id === 'depart-train') {
        if (!state.selInitial || !state.selFinal || !state.selTone) {
          state.lastResult = { ok: false, kind: 'incomplete', voiceId: 'fb-incomplete', message: '请先把「声母车头」「韵母车厢」和「声调旗」都选好，再发车哦！' };
          return getState();
        }
        if (state.selInitial === item.initial && state.selFinal === item.final && state.selTone === item.tone) {
          state.trainAnim = 'go-ok';
          markItemSolved();
          state.lastResult = {
            ok: true,
            kind: 'ok',
            voiceId: item.voiceId,
            message: `🚂 嘟嘟发车啦！${item.initial} + ${applyTone(item.final, item.tone)} → ${item.syllable}（${item.word}）！`,
          };
        } else {
          const built = state.selInitial + applyTone(state.selFinal, state.selTone);
          const detail =
            state.selInitial !== item.initial ? '声母车头选错啦' :
            state.selFinal !== item.final ? '韵母车厢选错啦' : '声调旗选错啦';
          recordMistake(`现在拼出来是 ${built}，${detail}！再听一遍「${item.word}」调一调！`, 'fb-blend-wrong');
        }
        return getState();
      }
    }

    // Station 2: Confusable Initials Switchyard
    if (state.stationIndex === 2 && id.startsWith('track-') && !state.itemSolved) {
      const idx = Number(id.slice(6));
      const tr = item.tracks[idx];
      if (!tr) return getState();
      if (tr.letter === item.answer) {
        state.trainAnim = `switch-${idx}`;
        markItemSolved();
        state.lastResult = {
          ok: true,
          kind: 'ok',
          voiceId: item.voiceId,
          message: `🔀 进站成功！${item.syllable}（${item.word}）—— ${item.tip}`,
        };
      } else {
        recordMistake(`走岔路啦！${tr.letter} 是「${tr.hint}」，再仔细听一听「${item.word}」的开头声母！`, 'fb-switch-wrong', `switch-${idx}`);
      }
      return getState();
    }

    // Station 3: Tone-Hat & ü Sunglasses Magic
    if (state.stationIndex === 3 && !state.itemSolved) {
      if (item.kind === 'hat' && id.startsWith('hat-')) {
        const pickedIdx = Number(id.slice(4));
        if (pickedIdx === item.answerIndex) {
          state.trainAnim = `hat-${pickedIdx}`;
          markItemSolved();
          state.lastResult = {
            ok: true,
            kind: 'ok',
            voiceId: item.voiceId,
            message: `🎩 戴对啦！${item.result}（${item.word}）—— ${item.rhyme}`,
          };
        } else {
          recordMistake(`帽子滑下来啦！记住标调歌：有 a 不放过，没 a 找 o e，i u 并列标在后！`, 'fb-hat-wrong', `hat-${pickedIdx}`);
        }
        return getState();
      }
      if (item.kind === 'dots' && (id === 'dots-drop' || id === 'dots-keep')) {
        const dropped = id === 'dots-drop';
        if (dropped === item.dropDots) {
          state.trainAnim = dropped ? 'dots-drop' : 'dots-keep';
          markItemSolved();
          state.lastResult = {
            ok: true,
            kind: 'ok',
            voiceId: item.voiceId,
            message: `🕶️ 魔术成功！${item.result}（${item.word}）—— ${item.rhyme}`,
          };
        } else {
          recordMistake(
            item.dropDots
              ? `哎呀，小 ü 见到 ${item.initial} 要懂礼貌摘掉两点墨镜哦！`
              : `哎呀，小 ü 见到 ${item.initial} 不能摘墨镜，不然就读成 ${item.wrongResult} 啦！`,
            'fb-dots-wrong',
            dropped ? 'dots-drop' : 'dots-keep',
          );
        }
        return getState();
      }
    }

    return getState();
  }

  function progress() {
    const total = TONE_ITEMS.length + BLEND_ITEMS.length + SWITCH_ITEMS.length + RULE_ITEMS.length;
    return Number((state.stars / total).toFixed(3));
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
    phase: () => STATION_META[state.stationIndex].id,
  };
}
