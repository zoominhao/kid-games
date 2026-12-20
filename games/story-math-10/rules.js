// Pure deterministic rules engine for 《小院算式放映机》 (10以内看图列式)
// Shared by browser play and window.__GA__ deterministic verification.

export const SCENE_META = [
  {
    id: 'join-dogs',
    ruleId: 'K1',
    shortName: '小狗集合',
    icon: '🐶',
    title: '第一场：草坪小狗一共有多少只？',
    badge: '两群合起来',
    hasStepBadge: false,
  },
  {
    id: 'pair-pencils',
    ruleId: 'K2',
    shortName: '一图两式',
    icon: '✏️',
    title: '第二场：彩铅盒一图两式',
    badge: '加减互逆',
    hasStepBadge: false,
  },
  {
    id: 'house-hedgehogs',
    ruleId: 'K3',
    shortName: '刺猬小屋',
    icon: '🦔',
    title: '第三场：小屋里藏着几只刺猬？',
    badge: '已知总数连减',
    hasStepBadge: true,
  },
  {
    id: 'mixed-icecream',
    ruleId: 'K4',
    shortName: '甜品冰激凌',
    icon: '🍦',
    title: '第四场：吃掉又推来冰淇淋',
    badge: '划掉又添上',
    hasStepBadge: true,
  },
  {
    id: 'chain-choir',
    ruleId: 'K5',
    shortName: '阶梯合唱',
    icon: '🎵',
    title: '第五场：合唱台一共有多少人？',
    badge: '三批连加',
    hasStepBadge: true,
  },
];

export const MAX_FILMS = 6;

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

function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Generate problem data for each of the 5 scenes.
// variant === 0 produces the exact classic worksheet numbers!
export function buildProblem(sceneIndex, variant = 0, rng = createRng(1)) {
  if (sceneIndex === 0) {
    // 1. Two groups of puppies joining: classic 2 + 6 = 8
    let left = 2;
    let right = 6;
    if (variant > 0) {
      left = randInt(rng, 1, 5);
      right = randInt(rng, 1, Math.min(7, 10 - left));
      if (left === 2 && right === 6) right = 5;
    }
    return {
      sceneId: 'join-dogs',
      left,
      right,
      total: left + right,
      slots: [
        { kind: 'num', value: null, locked: false, label: '左边' },
        { kind: 'op', value: null, locked: false, label: '符号' },
        { kind: 'num', value: null, locked: false, label: '右边' },
        { kind: 'num', value: null, locked: false, label: '得数' },
      ],
      prompt: '数一数草坪左边和右边的小狗，一共有多少只？摆出算式演一演吧！（点小狗能语音点数哦）',
      promptVoiceId: 'prompt-dogs',
    };
  }

  if (sceneIndex === 1) {
    // 2. Pencils pair (一图两式): classic 3 + 6 = 9 AND 9 - 3 = 6 (or 9 - 6 = 3)
    let left = 3;
    let right = 6;
    if (variant > 0) {
      left = randInt(rng, 2, 5);
      right = randInt(rng, 2, Math.min(7, 10 - left));
      if (left === right) right = Math.min(10 - left, right + 1);
      if (left === 3 && right === 6) left = 4;
    }
    const total = left + right;
    return {
      sceneId: 'pair-pencils',
      left,
      right,
      total,
      subStep: 0, // 0 = addition (合装大盒), 1 = subtraction (从整盒抽走)
      slots: [
        { kind: 'num', value: null, locked: false, label: '第一堆' },
        { kind: 'op', value: '+', locked: true, label: '加号' },
        { kind: 'num', value: null, locked: false, label: '第二堆' },
        { kind: 'num', value: null, locked: false, label: '一共' },
      ],
      prompt: '第一式（加法）：数一数左边和右边的彩铅，合装进大笔盒一共多少支？',
      promptVoiceId: 'prompt-pencils-0',
    };
  }

  if (sceneIndex === 2) {
    // 3. House hedgehogs: classic 10 - 3 - 2 = 5
    let total = 10;
    let out1 = 3;
    let out2 = 2;
    if (variant > 0) {
      total = randInt(rng, 7, 10);
      out1 = randInt(rng, 1, Math.min(4, total - 3));
      out2 = randInt(rng, 1, Math.min(4, total - out1 - 1));
      if (total === 10 && out1 === 3 && out2 === 2) out1 = 4;
    }
    const inside = total - out1 - out2;
    return {
      sceneId: 'house-hedgehogs',
      total,
      out1,
      out2,
      inside,
      slots: [
        { kind: 'num', value: null, locked: false, label: '总数' },
        { kind: 'op', value: null, locked: false, label: '符号1' },
        { kind: 'num', value: null, locked: false, label: '第一批' },
        { kind: 'op', value: null, locked: false, label: '符号2' },
        { kind: 'num', value: null, locked: false, label: '第二批' },
        { kind: 'num', value: null, locked: false, label: '屋里' },
      ],
      prompt: `牌子上写着一共有 ${total} 只小刺猬！数一数外面跑出来的两批，小屋里还藏着几只？`,
      promptVoiceId: `prompt-hedgehogs-${total}`,
    };
  }

  if (sceneIndex === 3) {
    // 4. Mixed ice cream: classic 5 - 2 + 3 = 6
    let start = 5;
    let crossed = 2;
    let added = 3;
    if (variant > 0) {
      start = randInt(rng, 4, 7);
      crossed = randInt(rng, 1, start - 1);
      added = randInt(rng, 1, Math.min(5, 10 - (start - crossed)));
      if (start === 5 && crossed === 2 && added === 3) added = 4;
    }
    const afterSub = start - crossed;
    const total = afterSub + added;
    return {
      sceneId: 'mixed-icecream',
      start,
      crossed,
      added,
      afterSub,
      total,
      slots: [
        { kind: 'num', value: start, locked: false, label: '原来' },
        { kind: 'op', value: null, locked: false, label: '符号1' },
        { kind: 'num', value: null, locked: false, label: '划掉' },
        { kind: 'op', value: null, locked: false, label: '符号2' },
        { kind: 'num', value: null, locked: false, label: '又添来' },
        { kind: 'num', value: null, locked: false, label: '现在' },
      ],
      prompt: `左边托盘原来有 ${start} 个冰淇淋，数数划掉了几个、小推车又送来几个？现在一共有几个？`,
      promptVoiceId: `prompt-icecream-${start}`,
    };
  }

  // 5. Chain choir: classic 5 + 2 + 2 = 9
  let g1 = 5;
  let g2 = 2;
  let g3 = 2;
  if (variant > 0) {
    g1 = randInt(rng, 2, 5);
    g2 = randInt(rng, 1, Math.min(4, 9 - g1));
    g3 = randInt(rng, 1, Math.min(4, 10 - g1 - g2));
    if (g1 === 5 && g2 === 2 && g3 === 2) g2 = 3;
  }
  return {
    sceneId: 'chain-choir',
    g1,
    g2,
    g3,
    total: g1 + g2 + g3,
    slots: [
      { kind: 'num', value: null, locked: false, label: '台上' },
      { kind: 'op', value: null, locked: false, label: '符号1' },
      { kind: 'num', value: null, locked: false, label: '台前' },
      { kind: 'op', value: null, locked: false, label: '符号2' },
      { kind: 'num', value: null, locked: false, label: '走来' },
      { kind: 'num', value: null, locked: false, label: '一共' },
    ],
    prompt: '数一数台上的、台前的和右边走来的小朋友，一共有多少人来合唱？',
    promptVoiceId: 'prompt-choir',
  };
}

export function findFirstEmptySlot(slots) {
  for (let i = 0; i < slots.length; i++) {
    if (!slots[i].locked && slots[i].value === null) return i;
  }
  for (let i = 0; i < slots.length; i++) {
    if (!slots[i].locked) return i;
  }
  return 0;
}

export function findNextEditableSlot(slots, fromIndex) {
  for (let i = fromIndex + 1; i < slots.length; i++) {
    if (!slots[i].locked && slots[i].value === null) return i;
  }
  for (let i = 0; i < slots.length; i++) {
    if (!slots[i].locked && slots[i].value === null) return i;
  }
  return fromIndex;
}

export function computeStepPreview(slots) {
  if (slots.length !== 6) return null;
  const a = slots[0].value;
  const op1 = slots[1].value;
  const b = slots[2].value;
  if (a === null || op1 === null || b === null) return null;
  return op1 === '+' ? a + b : a - b;
}

export function isFormulaComplete(slots) {
  return slots.every((s) => s.value !== null);
}

// Evaluate player's submitted formula against real domain rules & detect exact 1st-grade misconceptions
export function evaluateSubmission(problem) {
  const { sceneId, slots } = problem;
  if (!isFormulaComplete(slots)) {
    return {
      ok: false,
      incomplete: true,
      kind: 'incomplete',
      ruleTag: null,
      speech: '还有小方框空着呢，先把算式积木摆满，再点演一演哦！',
      message: '请先把空着的积木框填满！',
      animMode: 'shake',
    };
  }

  // Scene 1: Join dogs (a + b = c)
  if (sceneId === 'join-dogs') {
    const [a, op, b, ans] = slots.map((s) => s.value);
    const matchesGroups =
      (a === problem.left && b === problem.right) ||
      (a === problem.right && b === problem.left);
    if (op === '-') {
      return {
        ok: false,
        kind: 'wrong-op',
        ruleTag: 'K1:violate',
        animMode: 'dogs-run-away',
        message: '哎呀，选了减号小狗跑走啦！求“一共有多少只”要把两群合起来，用加号哦！',
        speech: '哎呀，选了减号，小狗跑走啦！想算一共有多少只，要把两群小狗合起来，用加号哦！',
      };
    }
    if (!matchesGroups) {
      return {
        ok: false,
        kind: 'wrong-count',
        ruleTag: 'K1:violate',
        animMode: 'dogs-recount',
        message: `再点着小狗数一数：左边是 ${problem.left} 只，右边是 ${problem.right} 只哦！`,
        speech: `再点着画面上的小狗数一数吧！左边是 ${problem.left} 只，右边是 ${problem.right} 只哦！`,
      };
    }
    if (a + b !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K1:violate',
        animMode: 'dogs-miscount',
        message: `${a} 只加上 ${b} 只，再合起来数一遍，看看垫子上坐了几只？`,
        speech: `${a} 只加上 ${b} 只，合起来不是 ${ans} 只哦，再数一遍垫子上的小狗！`,
      };
    }
    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K1:follow',
      animMode: 'dogs-join',
      message: `太棒啦！${a} + ${b} = ${ans}，两群小狗开心合体！`,
      speech: `太棒啦！${a} 加 ${b} 等于 ${ans}！一共有 ${ans} 只小狗！`,
    };
  }

  // Scene 2: Pair pencils (一图两式)
  if (sceneId === 'pair-pencils') {
    const [a, op, b, ans] = slots.map((s) => s.value);
    if (problem.subStep === 0) {
      // Addition stage
      const matchesGroups =
        (a === problem.left && b === problem.right) ||
        (a === problem.right && b === problem.left);
      if (!matchesGroups) {
        return {
          ok: false,
          kind: 'wrong-count',
          ruleTag: 'K2:violate',
          animMode: 'pencils-recount',
          message: `先数清楚两堆铅笔：左边 ${problem.left} 支，右边 ${problem.right} 支哦！`,
          speech: `先数清楚两堆铅笔吧！左边有 ${problem.left} 支，右边有 ${problem.right} 支！`,
        };
      }
      if (a + b !== ans) {
        return {
          ok: false,
          kind: 'wrong-calc',
          ruleTag: 'K2:violate',
          animMode: 'pencils-recount',
          message: `${a} 支加 ${b} 支装进大盒，再数数一共几支？`,
          speech: `${a} 加 ${b} 不是 ${ans} 哦，装进大笔盒再数一数！`,
        };
      }
      return {
        ok: true,
        advanceSubStep: true,
        kind: 'substep-correct',
        ruleTag: 'K2:follow',
        animMode: 'pencils-pack',
        message: `第一式成功！${a} + ${b} = ${ans}！现在来写第二式减法：从一整盒 ${problem.total} 支里抽走一堆！`,
        speech: `真厉害！${a} 加 ${b} 等于 ${ans}！现在整盒有 ${problem.total} 支铅笔，请摆出减法算式，从整盒里抽走一堆！`,
      };
    }

    // Subtraction stage (total - left = right OR total - right = left)
    if (a !== problem.total) {
      return {
        ok: false,
        kind: 'part-minus-part',
        ruleTag: 'K2:violate',
        animMode: 'pencils-wrong-start',
        message: `小心大陷阱！减法要从一整盒总数 ${problem.total} 支里抽走，不能从 ${a} 支开始减哦！`,
        speech: `小心哦！写减法的时候，要从一整盒一共 ${problem.total} 支铅笔里拿走，不能只从 ${a} 支里拿！`,
      };
    }
    const validTake = b === problem.left || b === problem.right;
    if (!validTake) {
      return {
        ok: false,
        kind: 'wrong-part',
        ruleTag: 'K2:violate',
        animMode: 'pencils-recount',
        message: `从 ${problem.total} 支里可以抽走左边的 ${problem.left} 支，或者右边的 ${problem.right} 支哦！`,
        speech: `从 ${problem.total} 支里，可以拿走左边的 ${problem.left} 支，或者右边的 ${problem.right} 支！`,
      };
    }
    if (a - b !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K2:violate',
        animMode: 'pencils-recount',
        message: `一整盒 ${a} 支拿走 ${b} 支，看看还剩哪一堆？`,
        speech: `${a} 减 ${b} 不是 ${ans} 哦，看看笔盒里还剩几支！`,
      };
    }
    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K2:follow',
      animMode: 'pencils-unpack',
      message: `一图两式全通关！${a} - ${b} = ${ans}，你识破了减法要从总数减的秘密！`,
      speech: `太厉害了！${a} 减 ${b} 等于 ${ans}！一图两式全部通关！`,
    };
  }

  // Scene 3: House hedgehogs (total - out1 - out2 = inside)
  if (sceneId === 'house-hedgehogs') {
    const [a, op1, b, op2, c, ans] = slots.map((s) => s.value);
    const step1 = op1 === '+' ? a + b : a - b;
    if (a !== problem.total) {
      return {
        ok: false,
        kind: 'wrong-total',
        ruleTag: 'K3:violate',
        animMode: 'hedgehogs-total-hint',
        step1Value: step1,
        message: `看屋顶牌子！一共有 ${problem.total} 只刺猬，连减要从总数 ${problem.total} 开始哦！`,
        speech: `看看牌子，一共有 ${problem.total} 只小刺猬，要从总数 ${problem.total} 开始往外减哦！`,
      };
    }
    if (op1 !== '-' || op2 !== '-') {
      return {
        ok: false,
        kind: 'wrong-op',
        ruleTag: 'K3:violate',
        animMode: 'hedgehogs-wrong-op',
        step1Value: step1,
        message: '屋外的两批刺猬都在屋子外面，要从总数里把它们都减去，才能找到屋里剩几只哦！',
        speech: '哎呀，不能用加号哦！要从一共的刺猬里，减掉外面两批，才知道小屋里藏着几只！',
      };
    }
    const matchesOuts =
      (b === problem.out1 && c === problem.out2) ||
      (b === problem.out2 && c === problem.out1);
    if (!matchesOuts) {
      return {
        ok: false,
        kind: 'wrong-count',
        ruleTag: 'K3:violate',
        animMode: 'hedgehogs-recount',
        step1Value: step1,
        message: `数数屋子外面两批小刺猬：第一批 ${problem.out1} 只，第二批 ${problem.out2} 只哦！`,
        speech: `再数数外面两批小刺猬：一批是 ${problem.out1} 只，另一批是 ${problem.out2} 只！`,
      };
    }
    if (step1 - c !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K3:violate',
        animMode: 'hedgehogs-step-hint',
        step1Value: step1,
        message: `分步看灯牌：先算 ${a} - ${b} = ${step1}，再算 ${step1} - ${c} 等于几呢？`,
        speech: `我们分步算：先算 ${a} 减 ${b} 等于 ${step1}，再算 ${step1} 减 ${c}，不是 ${ans} 哦！`,
      };
    }
    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K3:follow',
      animMode: 'hedgehogs-reveal',
      step1Value: step1,
      message: `推开门啦！${a} - ${b} = ${step1}，${step1} - ${c} = ${ans}，屋里果然藏着 ${ans} 只小刺猬！`,
      speech: `太棒啦！${a} 减 ${b} 剩 ${step1}，再减 ${c} 等于 ${ans}！推开门，小屋里正好藏着 ${ans} 只小刺猬！`,
    };
  }

  // Scene 4: Mixed ice cream (start - crossed + added = total)
  if (sceneId === 'mixed-icecream') {
    const [a, op1, b, op2, c, ans] = slots.map((s) => s.value);
    const step1 = op1 === '+' ? a + b : a - b;
    if (a === problem.start - problem.crossed) {
      return {
        ok: false,
        kind: 'forgot-crossed-in-start',
        ruleTag: 'K4:violate',
        animMode: 'icecream-show-all',
        step1Value: step1,
        message: `注意！被划掉的 ${problem.crossed} 个原本也在托盘里，原来一共有 ${problem.start} 个，要从 ${problem.start} 开始减哦！`,
        speech: `小心哦！被划掉的 ${problem.crossed} 个原来也在托盘里，所以原来一共有 ${problem.start} 个，要从 ${problem.start} 开始减！`,
      };
    }
    if (a !== problem.start) {
      return {
        ok: false,
        kind: 'wrong-start',
        ruleTag: 'K4:violate',
        animMode: 'icecream-show-all',
        step1Value: step1,
        message: `数一数左边托盘原来一共有几个冰淇淋（含划掉的）？一共是 ${problem.start} 个哦！`,
        speech: `左边托盘里，原来连划掉的一共有 ${problem.start} 个冰淇淋哦！`,
      };
    }
    if (op1 !== '-' || op2 !== '+') {
      return {
        ok: false,
        kind: 'wrong-op',
        ruleTag: 'K4:violate',
        animMode: 'icecream-wrong-op',
        step1Value: step1,
        message: '划掉表示吃掉（用减号 -），小推车新送来表示添上（用加号 +）哦！',
        speech: '记住小口诀：划掉吃掉用减号，新送过来用加号！先减再加哦！',
      };
    }
    if (b !== problem.crossed || c !== problem.added) {
      return {
        ok: false,
        kind: 'wrong-count',
        ruleTag: 'K4:violate',
        animMode: 'icecream-recount',
        step1Value: step1,
        message: `划掉了 ${problem.crossed} 个，小推车送来了 ${problem.added} 个，核对一下数字积木吧！`,
        speech: `数数看，划掉了 ${problem.crossed} 个，小推车送来了 ${problem.added} 个哦！`,
      };
    }
    if (step1 + c !== ans) {
      return {
        ok: false,
        kind: 'wrong-calc',
        ruleTag: 'K4:violate',
        animMode: 'icecream-step-hint',
        step1Value: step1,
        message: `看中间灯牌：${a} - ${b} 剩下 ${step1} 个，再加上 ${c} 个一共几个？`,
        speech: `分步算更简单：${a} 减 ${b} 等于 ${step1}，再加上 ${c}，不是 ${ans} 哦！`,
      };
    }
    return {
      ok: true,
      kind: 'correct',
      ruleTag: 'K4:follow',
      animMode: 'icecream-play',
      step1Value: step1,
      message: `甜品大成功！${a} - ${b} = ${step1}，${step1} + ${c} = ${ans} 个美味冰淇淋！`,
      speech: `太棒啦！${a} 减 ${b} 剩 ${step1}，再加 ${c} 等于 ${ans}！现在一共有 ${ans} 个冰淇淋！`,
    };
  }

  // Scene 5: Chain choir (g1 + g2 + g3 = total)
  const [a, op1, b, op2, c, ans] = slots.map((s) => s.value);
  const step1 = op1 === '+' ? a + b : a - b;
  if (op1 !== '+' || op2 !== '+') {
    return {
      ok: false,
      kind: 'wrong-op',
      ruleTag: 'K5:violate',
      animMode: 'choir-wrong-op',
      step1Value: step1,
      message: '三批小朋友都在往合唱台集合，求一共有多少人，两个符号都要用加号 + 哦！',
      speech: '小朋友们都是来参加合唱的，要把三批都合起来，两个符号都要选加号哦！',
    };
  }
  const expectedSorted = [problem.g1, problem.g2, problem.g3].sort((x, y) => x - y).join(',');
  const actualSorted = [a, b, c].sort((x, y) => x - y).join(',');
  if (expectedSorted !== actualSorted) {
    return {
      ok: false,
      kind: 'wrong-count',
      ruleTag: 'K5:violate',
      animMode: 'choir-recount',
      step1Value: step1,
      message: `点着小朋友数三批：台上有 ${problem.g1} 人、台前 ${problem.g2} 人、走来 ${problem.g3} 人哦！`,
      speech: `数一数三批小朋友：台上有 ${problem.g1} 个，台前有 ${problem.g2} 个，右边走来 ${problem.g3} 个！`,
    };
  }
  if (step1 + c !== ans) {
    return {
      ok: false,
      kind: 'wrong-calc',
      ruleTag: 'K5:violate',
      animMode: 'choir-step-hint',
      step1Value: step1,
      message: `看中间灯牌：先算 ${a} + ${b} = ${step1}，再加上 ${c} 一共多少人？`,
      speech: `先算 ${a} 加 ${b} 等于 ${step1}，再加上 ${c}，再数数合唱台一共有几个人！`,
    };
  }
  return {
    ok: true,
    kind: 'correct',
    ruleTag: 'K5:follow',
    animMode: 'choir-sing',
    step1Value: step1,
    message: `合唱大成功！${a} + ${b} = ${step1}，${step1} + ${c} = ${ans} 人齐声歌唱！`,
    speech: `太棒啦！${a} 加 ${b} 等于 ${step1}，再加 ${c} 等于 ${ans}！一共有 ${ans} 个小朋友大合唱！`,
  };
}

// Compute a gentle spoken/visual hint for the currently active slot
export function getGentleHint(problem) {
  const { sceneId, slots } = problem;
  if (sceneId === 'join-dogs') {
    return `先数左边有 ${problem.left} 只小狗，右边有 ${problem.right} 只小狗，求“一共多少只”要把它们用加号 + 合起来！`;
  }
  if (sceneId === 'pair-pencils') {
    if (problem.subStep === 0) {
      return `左边 ${problem.left} 支，右边 ${problem.right} 支，先用加法算出一整盒共有多少支！`;
    }
    return `记住小秘诀：减法必须从一整盒总数 ${problem.total} 支开始，拿走左边 ${problem.left} 支或右边 ${problem.right} 支！`;
  }
  if (sceneId === 'house-hedgehogs') {
    return `先填屋顶牌子上的总数 ${problem.total}，再依次减去外面的 ${problem.out1} 只和 ${problem.out2} 只，看中间灯牌算出还剩几只！`;
  }
  if (sceneId === 'mixed-icecream') {
    return `原来左边托盘一共有 ${problem.start} 个（含划掉的），先减掉划掉的 ${problem.crossed} 个，再加上推车送来的 ${problem.added} 个！`;
  }
  return `台上 ${problem.g1} 人、台前 ${problem.g2} 人、右边走来 ${problem.g3} 人，三批合起来都用加号 +！`;
}

// Map evaluation result + problem to exact pre-generated neural voice clip ID
export function getResultVoiceId(sceneId, result, status) {
  if (!result) return null;
  if (status === 'lost') return 'fb-films-empty';
  if (result.incomplete) return 'fb-incomplete';
  if (status === 'won' && result.ok && !result.advanceSubStep) return 'fb-grand-win';
  if (result.kind === 'hint') return result.voiceId || null;

  if (sceneId === 'join-dogs') {
    if (result.ok) return 'fb-dogs-win';
    if (result.kind === 'wrong-op') return 'fb-dogs-wrong-op';
    if (result.kind === 'wrong-calc') return 'fb-dogs-calc';
    return 'fb-dogs-recount';
  }
  if (sceneId === 'pair-pencils') {
    if (result.advanceSubStep) return 'fb-pencils-substep';
    if (result.ok) return 'fb-pencils-win';
    if (result.kind === 'part-minus-part') return 'fb-pencils-part-minus';
    if (result.kind === 'wrong-part') return 'fb-pencils-wrong-part';
    if (result.kind === 'wrong-calc') return 'fb-pencils-calc';
    return 'fb-pencils-recount';
  }
  if (sceneId === 'house-hedgehogs') {
    if (result.ok) return 'fb-hh-win';
    if (result.kind === 'wrong-total') return 'fb-hh-wrong-total';
    if (result.kind === 'wrong-op') return 'fb-hh-wrong-op';
    if (result.kind === 'wrong-calc') return 'fb-hh-calc';
    return 'fb-hh-recount';
  }
  if (sceneId === 'mixed-icecream') {
    if (result.ok) return 'fb-ice-win';
    if (result.kind === 'forgot-crossed-in-start') return 'fb-ice-forgot-crossed';
    if (result.kind === 'wrong-start') return 'fb-ice-wrong-start';
    if (result.kind === 'wrong-op') return 'fb-ice-wrong-op';
    if (result.kind === 'wrong-calc') return 'fb-ice-calc';
    return 'fb-ice-recount';
  }
  if (result.ok) return 'fb-choir-win';
  if (result.kind === 'wrong-op') return 'fb-choir-wrong-op';
  if (result.kind === 'wrong-calc') return 'fb-choir-calc';
  return 'fb-choir-recount';
}

export function getHintVoiceId(problem) {
  if (problem.sceneId === 'join-dogs') return 'hint-0';
  if (problem.sceneId === 'pair-pencils') return problem.subStep === 0 ? 'hint-1' : 'hint-1-sub';
  if (problem.sceneId === 'house-hedgehogs') return 'hint-2';
  if (problem.sceneId === 'mixed-icecream') return 'hint-3';
  return 'hint-4';
}

// Stateful deterministic game kernel
export function createGameEngine(seed = 1) {
  let currentSeed = Number(seed) || 1;
  let rng = createRng(currentSeed);
  let state = null;

  function initState(newSeed) {
    currentSeed = Number(newSeed) || 1;
    rng = createRng(currentSeed);
    const variants = [0, 0, 0, 0, 0];
    const problem = buildProblem(0, 0, rng);
    state = {
      seed: currentSeed,
      sceneIndex: 0,
      variants,
      cleared: [false, false, false, false, false],
      stars: 0,
      films: MAX_FILMS,
      attempts: 0,
      hintsUsed: 0,
      countedIds: [],
      activeSlot: findFirstEmptySlot(problem.slots),
      problem,
      stepPreview: computeStepPreview(problem.slots),
      sceneSolved: false,
      lastResult: null,
      status: 'playing',
      lossCause: '',
      turn: 0,
    };
    return getObservableState();
  }

  function loadScene(idx, bumpVariant = false) {
    const safeIdx = Math.max(0, Math.min(4, idx));
    if (bumpVariant) {
      state.variants[safeIdx] += 1;
    }
    const prob = buildProblem(safeIdx, state.variants[safeIdx], rng);
    state.sceneIndex = safeIdx;
    state.problem = prob;
    state.activeSlot = findFirstEmptySlot(prob.slots);
    state.stepPreview = computeStepPreview(prob.slots);
    state.sceneSolved = false;
    state.countedIds = [];
    state.lastResult = null;
    if (state.status === 'lost') {
      state.films = MAX_FILMS;
      state.status = 'playing';
      state.lossCause = '';
    }
  }

  function switchPencilToSubtraction() {
    const p = state.problem;
    p.subStep = 1;
    p.slots = [
      { kind: 'num', value: null, locked: false, label: '一整盒' },
      { kind: 'op', value: '-', locked: true, label: '减号' },
      { kind: 'num', value: null, locked: false, label: '抽走' },
      { kind: 'num', value: null, locked: false, label: '剩下' },
    ];
    p.prompt = `第二式（减法）：现在一整盒共有 ${p.total} 支铅笔，抽走其中一堆，还剩几支？`;
    p.promptVoiceId = `prompt-pencils-1-${p.total}`;
    state.activeSlot = findFirstEmptySlot(p.slots);
    state.stepPreview = null;
  }

  function getObservableState() {
    return JSON.parse(JSON.stringify(state));
  }

  function legalActions() {
    if (state.status === 'lost') {
      return [
        { id: 'retry-films', label: '换新胶卷继续拍', type: 'retry' },
        { id: 'hint-step', label: '小提示', type: 'hint', idle: true },
      ];
    }
    const actions = [];
    const slot = state.problem.slots[state.activeSlot];
    if (slot && !slot.locked) {
      if (slot.kind === 'num') {
        for (let n = 0; n <= 10; n++) {
          actions.push({ id: `pick-${n}`, label: String(n), type: 'pick' });
        }
      } else {
        actions.push({ id: 'op-plus', label: '+', type: 'op' });
        actions.push({ id: 'op-minus', label: '-', type: 'op' });
      }
    }
    for (let i = 0; i < state.problem.slots.length; i++) {
      if (!state.problem.slots[i].locked) {
        actions.push({ id: `slot-${i}`, label: `选第${i + 1}格`, type: 'slot' });
      }
    }
    actions.push({ id: 'play-scene', label: '演一演', type: 'play' });
    actions.push({ id: 'clear-formula', label: '清空重摆', type: 'clear' });
    actions.push({ id: 'new-numbers', label: '换一组数', type: 'shuffle' });
    for (let s = 0; s < 5; s++) {
      actions.push({ id: `scene-${s}`, label: SCENE_META[s].shortName, type: 'scene' });
    }
    if (state.sceneSolved && state.sceneIndex < 4) {
      actions.push({ id: 'next-scene', label: '下一场戏', type: 'next' });
    }
    actions.push({ id: 'hint-step', label: '语音提示', type: 'hint', idle: true });
    return actions;
  }

  function actionTags(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (id !== 'play-scene') return [];
    const res = evaluateSubmission(state.problem);
    return res.ruleTag ? [res.ruleTag] : [];
  }

  function step(action) {
    const id = typeof action === 'string' ? action : action?.id;
    if (!id) return getObservableState();
    state.turn += 1;

    if (id === 'retry-films') {
      state.films = MAX_FILMS;
      state.status = 'playing';
      state.lossCause = '';
      state.lastResult = null;
      return getObservableState();
    }

    if (id === 'hint-step') {
      state.hintsUsed += 1;
      const hint = getGentleHint(state.problem);
      state.lastResult = {
        ok: null,
        kind: 'hint',
        animMode: 'hint',
        voiceId: getHintVoiceId(state.problem),
        message: hint,
        speech: hint,
      };
      return getObservableState();
    }

    if (id.startsWith('scene-')) {
      const idx = Number(id.slice(6));
      if (Number.isInteger(idx) && idx >= 0 && idx < 5) {
        loadScene(idx, false);
      }
      return getObservableState();
    }

    if (id === 'next-scene') {
      loadScene((state.sceneIndex + 1) % 5, false);
      return getObservableState();
    }

    if (id === 'new-numbers') {
      loadScene(state.sceneIndex, true);
      return getObservableState();
    }

    if (id === 'clear-formula') {
      for (const s of state.problem.slots) {
        if (!s.locked) s.value = null;
      }
      if (state.problem.sceneId === 'mixed-icecream') {
        state.problem.slots[0].value = state.problem.start;
      }
      state.activeSlot = findFirstEmptySlot(state.problem.slots);
      state.stepPreview = computeStepPreview(state.problem.slots);
      state.lastResult = null;
      return getObservableState();
    }

    if (id.startsWith('slot-')) {
      const idx = Number(id.slice(5));
      if (idx >= 0 && idx < state.problem.slots.length && !state.problem.slots[idx].locked) {
        state.activeSlot = idx;
      }
      return getObservableState();
    }

    if (id.startsWith('pick-')) {
      const val = Number(id.slice(5));
      const slot = state.problem.slots[state.activeSlot];
      if (slot && !slot.locked && slot.kind === 'num' && val >= 0 && val <= 10) {
        slot.value = val;
        state.activeSlot = findNextEditableSlot(state.problem.slots, state.activeSlot);
        state.stepPreview = computeStepPreview(state.problem.slots);
        state.lastResult = null;
      }
      return getObservableState();
    }

    if (id === 'op-plus' || id === 'op-minus') {
      const val = id === 'op-plus' ? '+' : '-';
      let targetIdx = state.activeSlot;
      if (!state.problem.slots[targetIdx] || state.problem.slots[targetIdx].kind !== 'op' || state.problem.slots[targetIdx].locked) {
        targetIdx = state.problem.slots.findIndex((s) => s.kind === 'op' && !s.locked && s.value === null);
        if (targetIdx < 0) targetIdx = state.problem.slots.findIndex((s) => s.kind === 'op' && !s.locked);
      }
      if (targetIdx >= 0) {
        state.problem.slots[targetIdx].value = val;
        state.activeSlot = findNextEditableSlot(state.problem.slots, targetIdx);
        state.stepPreview = computeStepPreview(state.problem.slots);
        state.lastResult = null;
      }
      return getObservableState();
    }

    if (id === 'play-scene') {
      state.attempts += 1;
      const result = evaluateSubmission(state.problem);
      state.lastResult = result;
      if (result.ok) {
        if (result.advanceSubStep) {
          switchPencilToSubtraction();
        } else {
          state.sceneSolved = true;
          if (!state.cleared[state.sceneIndex]) {
            state.cleared[state.sceneIndex] = true;
            state.stars = state.cleared.filter(Boolean).length;
          }
          state.films = MAX_FILMS;
          if (state.stars >= 5) {
            state.status = 'won';
          }
        }
      } else if (!result.incomplete) {
        state.films = Math.max(0, state.films - 1);
        if (state.films === 0) {
          state.status = 'lost';
          state.lossCause = '小胶卷用完啦！点一下“换新胶卷”马上继续拍！';
        }
      }
      return getObservableState();
    }

    return getObservableState();
  }

  function progress() {
    const base = state.cleared.filter(Boolean).length / 5;
    const filled = state.problem.slots.filter((s) => s.value !== null).length / state.problem.slots.length;
    return Math.min(1, Number((base + filled * 0.15).toFixed(3)));
  }

  function snapshot() {
    return JSON.stringify(state);
  }

  function restore(snap) {
    state = typeof snap === 'string' ? JSON.parse(snap) : JSON.parse(JSON.stringify(snap));
    return getObservableState();
  }

  initState(currentSeed);

  return {
    version: 1,
    reset: initState,
    state: getObservableState,
    status: () => state.status,
    legalActions,
    step,
    progress,
    snapshot,
    restore,
    actionTags,
    phase: () => SCENE_META[state.sceneIndex].id,
  };
}
