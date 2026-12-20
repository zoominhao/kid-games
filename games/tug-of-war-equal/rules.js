// Pure deterministic rules engine for 《拔河公平裁判》 (10以内同样多 / 移多补少)

export const METHOD_META = [
  {
    id: 'add-right',
    ruleId: 'K1',
    shortName: '方法一：补少',
    icon: '➕',
    badge: '右边叫替补',
    trialActionLabel: '🙋 叫1位替补上右队',
    trialUndoLabel: '↩ 退回1位',
  },
  {
    id: 'sub-left',
    ruleId: 'K2',
    shortName: '方法二：去多',
    icon: '➖',
    badge: '左边去休息',
    trialActionLabel: '🥤 请1位左队去休息',
    trialUndoLabel: '↩ 请回1位',
  },
  {
    id: 'move-half',
    ruleId: 'K3',
    shortName: '方法三：移多补少',
    icon: '🔁',
    badge: '左边换去右边',
    trialActionLabel: '🏃 派1人从左去右',
    trialUndoLabel: '↩ 喊回1人',
  },
];

// Curated pool of 10-within tug-of-war pairs with even positive difference (left > right)
// Index 0 is the exact classic textbook problem: Left 10, Right 6 (diff 4, half 2).
export const PAIR_POOL = [
  { left: 10, right: 6 },
  { left: 8, right: 4 },
  { left: 9, right: 5 },
  { left: 10, right: 4 },
  { left: 7, right: 3 },
  { left: 10, right: 2 },
  { left: 8, right: 2 },
  { left: 9, right: 3 },
  { left: 6, right: 2 },
  { left: 9, right: 7 },
  { left: 8, right: 6 },
  { left: 7, right: 5 },
];

export const MAX_WHISTLES = 6;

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

export function pickPair(roundVariant = 0, rng = createRng(1)) {
  if (roundVariant === 0) return { ...PAIR_POOL[0] };
  const idx = 1 + Math.floor(rng() * (PAIR_POOL.length - 1));
  return { ...PAIR_POOL[idx] };
}

export function buildMethodState(methodIndex, pair) {
  const { left, right } = pair;
  const diff = left - right;
  const half = diff / 2;
  const mid = right + half;

  if (methodIndex === 0) {
    return {
      methodId: 'add-right',
      left,
      right,
      diff,
      half,
      mid,
      trialCount: 0, // substitutes added on field for experimentation
      slots: [
        { kind: 'num', value: null, label: '右边原有' },
        { kind: 'num', value: null, label: '再加几人' },
        { kind: 'num', value: null, label: '变成几人' },
      ],
      prompt: '方法一（补少）：红队和蓝队人数不公平！右边再加几人，两边就一样多啦？点队员数一数，也可以先叫替补试试！',
      promptVoiceId: 'prompt-m1',
    };
  }

  if (methodIndex === 1) {
    return {
      methodId: 'sub-left',
      left,
      right,
      diff,
      half,
      mid,
      trialCount: 0, // red players sent to rest bench
      slots: [
        { kind: 'num', value: null, label: '左边原有' },
        { kind: 'num', value: null, label: '减去几人' },
        { kind: 'num', value: null, label: '剩下几人' },
      ],
      prompt: '方法二（去多）：让左边多出的几人去休息，两边就一样多啦？摆出减法算式吹哨试一试！',
      promptVoiceId: 'prompt-m2',
    };
  }

  return {
    methodId: 'move-half',
    left,
    right,
    diff,
    half,
    mid,
    trialCount: 0, // red players sent across line to blue team
    slots: [
      { kind: 'num', value: null, label: '左边原有' },
      { kind: 'num', value: null, label: '移走几人' },
      { kind: 'num', value: null, label: '右边原有' },
      { kind: 'num', value: null, label: '添来几人' },
    ],
    prompt: '方法三（移多补少）：不加人也不减人，让左边几个人跑到右边，两边就一样多啦？小心大陷阱，先派人试试再摆算式！',
    promptVoiceId: 'prompt-m3',
  };
}

export function findFirstEmpty(slots) {
  const i = slots.findIndex((s) => s.value === null);
  return i >= 0 ? i : 0;
}

export function findNextEmpty(slots, from) {
  for (let i = from + 1; i < slots.length; i++) {
    if (slots[i].value === null) return i;
  }
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].value === null) return i;
  }
  return from;
}

export function evaluateMethod(m) {
  const vals = m.slots.map((s) => s.value);
  if (vals.some((v) => v === null)) {
    return {
      ok: false,
      incomplete: true,
      kind: 'incomplete',
      ruleTag: null,
      pullDir: 'none',
      simLeft: m.left,
      simRight: m.right,
      simDelta: 0,
      voiceId: 'fb-incomplete',
      message: '还有算式方框空着呢，先把数字积木填满，再吹哨开拔哦！',
    };
  }

  // Method 1: □ + □ = □  (right + diff = left OR diff + right = left)
  if (m.methodId === 'add-right') {
    const [a, b, ans] = vals;
    const isRightPlusAdd = a === m.right;
    const isAddPlusRight = b === m.right;

    if (!isRightPlusAdd && !isAddPlusRight) {
      return {
        ok: false,
        kind: 'wrong-base',
        ruleTag: 'K1:violate',
        pullDir: 'left',
        simLeft: m.left,
        simRight: m.right,
        simDelta: 0,
        voiceId: 'fb-m1-recount',
        message: `先点着队员数清楚：左边红队 ${m.left} 人，右边蓝队 ${m.right} 人哦！`,
      };
    }

    const added = isRightPlusAdd ? b : a;
    const simRight = Math.min(12, m.right + added);
    const pullDir = m.left > simRight ? 'left' : m.left < simRight ? 'right' : 'fair';

    if (added !== m.diff) {
      return {
        ok: false,
        kind: added < m.diff ? 'too-few' : 'too-many',
        ruleTag: 'K1:violate',
        pullDir,
        simLeft: m.left,
        simRight,
        simDelta: added,
        voiceId: added < m.diff ? 'fb-m1-too-few' : 'fb-m1-too-many',
        message:
          added < m.diff
            ? `右边只加 ${added} 人变成 ${simRight} 人，红队还是人多，把绳子拽走啦！再多加一点试试！`
            : `哇，右边加 ${added} 人变成 ${simRight} 人，反倒超过红队 ${m.left} 人啦！少加一点试试！`,
      };
    }

    if (a + b !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K1:violate',
        pullDir: 'fair',
        simLeft: m.left,
        simRight: m.left,
        simDelta: added,
        voiceId: 'fb-m1-calc',
        message: `人加对啦！再算算等号右边：${a} + ${b} 等于多少呢？`,
      };
    }

    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K1:follow',
      pullDir: 'fair',
      simLeft: m.left,
      simRight: m.left,
      simDelta: added,
      voiceId: 'fb-m1-win',
      message: `公平开拔！右边再加 ${m.diff} 人，${a} + ${b} = ${ans}，两边都是 ${m.left} 人啦！`,
    };
  }

  // Method 2: □ - □ = □  (left - diff = right)
  if (m.methodId === 'sub-left') {
    const [a, b, ans] = vals;
    if (a !== m.left) {
      return {
        ok: false,
        kind: 'wrong-start',
        ruleTag: 'K2:violate',
        pullDir: 'left',
        simLeft: m.left,
        simRight: m.right,
        simDelta: 0,
        voiceId: 'fb-m2-wrong-start',
        message: `减法要从人多的左边红队（${m.left} 人）开始减哦！`,
      };
    }

    const removed = b;
    const simLeft = Math.max(0, m.left - removed);
    const pullDir = simLeft > m.right ? 'left' : simLeft < m.right ? 'right' : 'fair';

    if (removed !== m.diff) {
      return {
        ok: false,
        kind: removed < m.diff ? 'too-few' : 'too-many',
        ruleTag: 'K2:violate',
        pullDir,
        simLeft,
        simRight: m.right,
        simDelta: removed,
        voiceId: removed < m.diff ? 'fb-m2-too-few' : 'fb-m2-too-many',
        message:
          removed < m.diff
            ? `左边只请走 ${removed} 人还剩 ${simLeft} 人，比右边 ${m.right} 人还是多，绳子往左歪啦！`
            : `左边请走 ${removed} 人只剩 ${simLeft} 人，比右边 ${m.right} 人还少，绳子被蓝队拽走啦！`,
      };
    }

    if (a - b !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K2:violate',
        pullDir: 'fair',
        simLeft: m.right,
        simRight: m.right,
        simDelta: removed,
        voiceId: 'fb-m2-calc',
        message: `减走的人数对啦！再算算 ${a} - ${b} 剩下几人？`,
      };
    }

    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K2:follow',
      pullDir: 'fair',
      simLeft: m.right,
      simRight: m.right,
      simDelta: removed,
      voiceId: 'fb-m2-win',
      message: `公平开拔！左边减去 ${m.diff} 人，${a} - ${b} = ${ans}，两边都是 ${m.right} 人啦！`,
    };
  }

  // Method 3: □ - □ = □ + □  (left - half = right + half)
  const [a, take, c, add] = vals;
  if (a !== m.left) {
    return {
      ok: false,
      kind: 'wrong-left',
      ruleTag: 'K3:violate',
      pullDir: 'left',
      simLeft: m.left,
      simRight: m.right,
      simDelta: 0,
      voiceId: 'fb-m3-recount',
      message: `等号左边要从红队原来的 ${m.left} 人开始减哦！`,
    };
  }

  // Allow right side to be right + add OR add + right
  let rightBase = c;
  let rightAdd = add;
  if (c !== m.right && add === m.right) {
    rightBase = add;
    rightAdd = c;
  }

  if (rightBase !== m.right) {
    return {
      ok: false,
      kind: 'wrong-right',
      ruleTag: 'K3:violate',
      pullDir: 'left',
      simLeft: m.left,
      simRight: m.right,
      simDelta: 0,
      voiceId: 'fb-m3-recount',
      message: `等号右边要填蓝队原来的 ${m.right} 人加上跑过去的人数哦！`,
    };
  }

  if (take !== rightAdd) {
    return {
      ok: false,
      kind: 'mismatch-move',
      ruleTag: 'K3:violate',
      pullDir: m.left - take > m.right + rightAdd ? 'left' : m.left - take < m.right + rightAdd ? 'right' : 'left',
      simLeft: Math.max(0, m.left - take),
      simRight: Math.min(12, m.right + rightAdd),
      simDelta: take,
      voiceId: 'fb-m3-mismatch',
      message: `从左边跑走 ${take} 人，右边就要多来同样多的 ${take} 人！这两个移走的数字必须一样哦！`,
    };
  }

  const moved = take;
  const simLeft = Math.max(0, m.left - moved);
  const simRight = Math.min(12, m.right + moved);
  const pullDir = simLeft > simRight ? 'left' : simLeft < simRight ? 'right' : 'fair';

  // Classic #1 misconception: moving the FULL difference instead of HALF!
  if (moved === m.diff) {
    return {
      ok: false,
      kind: 'moved-full-diff',
      ruleTag: 'K3:violate',
      pullDir: 'right',
      simLeft,
      simRight,
      simDelta: moved,
      voiceId: 'fb-m3-full-diff',
      message: `哎呀踩坑啦！把多出来的 ${m.diff} 人全派去右边，变成左 ${simLeft} 人、右 ${simRight} 人，蓝队反倒把绳子拽飞啦！把多出来的 ${m.diff} 人平分一半试试！`,
    };
  }

  if (moved !== m.half) {
    return {
      ok: false,
      kind: moved < m.half ? 'moved-too-few' : 'moved-too-many',
      ruleTag: 'K3:violate',
      pullDir,
      simLeft,
      simRight,
      simDelta: moved,
      voiceId: moved < m.half ? 'fb-m3-too-few' : 'fb-m3-too-many',
      message:
        moved < m.half
          ? `只移过去 ${moved} 人，变成左 ${simLeft} 人、右 ${simRight} 人，红队还是多一点！再多移过去一点试试！`
          : `移过去 ${moved} 人，变成左 ${simLeft} 人、右 ${simRight} 人，蓝队反超把绳子拽走啦！少移一点试试！`,
    };
  }

  return {
    ok: true,
    kind: 'correct',
    ruleTag: 'K3:follow',
    pullDir: 'fair',
    simLeft: m.mid,
    simRight: m.mid,
    simDelta: moved,
    voiceId: 'fb-m3-win',
    message: `移多补少大成功！${a} - ${moved} = ${rightBase} + ${moved}，两边都是 ${m.mid} 人，超级公平！`,
  };
}

export function getHintInfo(m) {
  if (m.methodId === 'add-right') {
    return {
      voiceId: 'hint-m1',
      message: `小提示：看下面对齐的圆圈！左边有 ${m.left} 个，右边有 ${m.right} 个，右边空了 ${m.diff} 个位置，再加 ${m.diff} 人就一样多啦！`,
    };
  }
  if (m.methodId === 'sub-left') {
    return {
      voiceId: 'hint-m2',
      message: `小提示：看下面对齐的圆圈！左边比右边多出 ${m.diff} 个，从左边 ${m.left} 人里减去多出的 ${m.diff} 人，就和右边一样多啦！`,
    };
  }
  return {
    voiceId: 'hint-m3',
    message: `小提示：左边比右边多出 ${m.diff} 人。移多补少秘诀——把多出来的 ${m.diff} 人平分成两半，只让一半（${m.half} 人）跑到右边去！`,
  };
}

export function createGameEngine(seed = 1) {
  let currentSeed = Number(seed) || 1;
  let rng = createRng(currentSeed);
  let state = null;

  function initState(newSeed) {
    currentSeed = Number(newSeed) || 1;
    rng = createRng(currentSeed);
    const pair = pickPair(0, rng);
    const method = buildMethodState(0, pair);
    state = {
      seed: currentSeed,
      roundVariant: 0,
      pair,
      methodIndex: 0,
      cleared: [false, false, false],
      medals: 0,
      whistles: MAX_WHISTLES,
      attempts: 0,
      hintsUsed: 0,
      activeSlot: 0,
      method,
      methodSolved: false,
      lastResult: null,
      status: 'playing',
      lossCause: '',
      turn: 0,
    };
    return getState();
  }

  function loadMethod(idx) {
    const safeIdx = Math.max(0, Math.min(2, idx));
    const method = buildMethodState(safeIdx, state.pair);
    state.methodIndex = safeIdx;
    state.method = method;
    state.activeSlot = 0;
    state.methodSolved = false;
    state.lastResult = null;
    if (state.status === 'lost') {
      state.whistles = MAX_WHISTLES;
      state.status = 'playing';
      state.lossCause = '';
    }
  }

  function newRound() {
    state.roundVariant += 1;
    state.pair = pickPair(state.roundVariant, rng);
    state.cleared = [false, false, false];
    state.medals = 0;
    state.whistles = MAX_WHISTLES;
    state.status = 'playing';
    state.lossCause = '';
    loadMethod(0);
  }

  function getState() {
    return JSON.parse(JSON.stringify(state));
  }

  function legalActions() {
    if (state.status === 'lost') {
      return [
        { id: 'retry-whistles', label: '换新哨子继续裁判', type: 'retry' },
        { id: 'hint-step', label: '小提示', type: 'hint', idle: true },
      ];
    }
    const actions = [];
    for (let n = 0; n <= 10; n++) {
      actions.push({ id: `pick-${n}`, label: String(n), type: 'pick' });
    }
    for (let i = 0; i < state.method.slots.length; i++) {
      actions.push({ id: `slot-${i}`, label: `选第${i + 1}格`, type: 'slot' });
    }
    actions.push({ id: 'trial-plus', label: METHOD_META[state.methodIndex].trialActionLabel, type: 'trial' });
    actions.push({ id: 'trial-minus', label: METHOD_META[state.methodIndex].trialUndoLabel, type: 'trial' });
    actions.push({ id: 'blow-whistle', label: '吹哨开拔', type: 'play' });
    actions.push({ id: 'clear-formula', label: '清空重摆', type: 'clear' });
    actions.push({ id: 'new-numbers', label: '换一组数', type: 'shuffle' });
    for (let m = 0; m < 3; m++) {
      actions.push({ id: `method-${m}`, label: METHOD_META[m].shortName, type: 'method' });
    }
    if (state.methodSolved && state.methodIndex < 2) {
      actions.push({ id: 'next-method', label: '下一种方法', type: 'next' });
    }
    actions.push({ id: 'hint-step', label: '小提示', type: 'hint', idle: true });
    return actions;
  }

  function actionTags(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (id !== 'blow-whistle') return [];
    const res = evaluateMethod(state.method);
    return res.ruleTag ? [res.ruleTag] : [];
  }

  function step(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (!id) return getState();
    state.turn += 1;

    if (id === 'retry-whistles') {
      state.whistles = MAX_WHISTLES;
      state.status = 'playing';
      state.lossCause = '';
      state.lastResult = null;
      return getState();
    }

    if (id === 'hint-step') {
      state.hintsUsed += 1;
      const hint = getHintInfo(state.method);
      state.lastResult = {
        ok: null,
        kind: 'hint',
        pullDir: 'none',
        voiceId: hint.voiceId,
        message: hint.message,
      };
      return getState();
    }

    if (id.startsWith('method-')) {
      const idx = Number(id.slice(7));
      if (Number.isInteger(idx) && idx >= 0 && idx < 3) loadMethod(idx);
      return getState();
    }

    if (id === 'next-method') {
      loadMethod((state.methodIndex + 1) % 3);
      return getState();
    }

    if (id === 'new-numbers') {
      newRound();
      return getState();
    }

    if (id === 'clear-formula') {
      for (const s of state.method.slots) s.value = null;
      state.method.trialCount = 0;
      state.activeSlot = 0;
      state.lastResult = null;
      return getState();
    }

    if (id === 'trial-plus') {
      const maxTrial =
        state.method.methodId === 'add-right'
          ? Math.min(6, 10 - state.method.right)
          : Math.min(6, state.method.left - 1);
      state.method.trialCount = Math.min(maxTrial, state.method.trialCount + 1);
      state.lastResult = null;
      return getState();
    }

    if (id === 'trial-minus') {
      state.method.trialCount = Math.max(0, state.method.trialCount - 1);
      state.lastResult = null;
      return getState();
    }

    if (id.startsWith('slot-')) {
      const idx = Number(id.slice(5));
      if (idx >= 0 && idx < state.method.slots.length) state.activeSlot = idx;
      return getState();
    }

    if (id.startsWith('pick-')) {
      const val = Number(id.slice(5));
      if (val >= 0 && val <= 10 && state.method.slots[state.activeSlot]) {
        state.method.slots[state.activeSlot].value = val;
        state.activeSlot = findNextEmpty(state.method.slots, state.activeSlot);
        state.lastResult = null;
      }
      return getState();
    }

    if (id === 'blow-whistle') {
      state.attempts += 1;
      const res = evaluateMethod(state.method);
      state.lastResult = res;
      if (res.ok) {
        state.method.trialCount = res.simDelta;
        state.methodSolved = true;
        if (!state.cleared[state.methodIndex]) {
          state.cleared[state.methodIndex] = true;
          state.medals = state.cleared.filter(Boolean).length;
        }
        state.whistles = MAX_WHISTLES;
        if (state.medals >= 3) {
          state.status = 'won';
          state.lastResult = { ...res, voiceId: 'fb-grand-win' };
        }
      } else if (!res.incomplete) {
        state.whistles = Math.max(0, state.whistles - 1);
        if (state.whistles === 0) {
          state.status = 'lost';
          state.lossCause = '哨子吹累啦！点一下“换新哨子”马上继续裁判！';
          state.lastResult = { ...res, voiceId: 'fb-whistles-empty' };
        }
      }
      return getState();
    }

    return getState();
  }

  function progress() {
    const base = state.cleared.filter(Boolean).length / 3;
    const filled = state.method.slots.filter((s) => s.value !== null).length / state.method.slots.length;
    return Math.min(1, Number((base + filled * 0.2).toFixed(3)));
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
    phase: () => METHOD_META[state.methodIndex].id,
  };
}
