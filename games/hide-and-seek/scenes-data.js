// 绘本捉迷藏 · 5 大一年级核心知识题库与随机出题器

export const WALLET_KEY = 'kid_games_wallet_jiao';

export const SCENES = [
  { id: 'position', icon: '🏠', name: '方位躲猫猫', badge: '上下左右·里外' },
  { id: 'shapes', icon: '🧊', name: '图形伪装大师', badge: '立体图形' },
  { id: 'clock', icon: '🕰️', name: '时间魔术钟', badge: '整时与半时' },
  { id: 'pattern', icon: '🐾', name: '脚印找规律', badge: '找规律·数序' },
  { id: 'hanzi', icon: '🌳', name: '汉字小精灵', badge: '偏旁/反义词/量词' },
];

export function formatMoney(jiao) {
  const total = Math.max(0, Math.round(jiao));
  const yuan = Math.floor(total / 10);
  const rem = total % 10;
  if (yuan === 0) return `${rem}角`;
  if (rem === 0) return `${yuan}元`;
  return `${yuan}元${rem}角`;
}

export function loadWalletJiao() {
  try {
    const raw = window.localStorage.getItem(WALLET_KEY);
    if (raw === null || raw === '') return 10; // 初始送 1 元启动金
    const val = Number(raw);
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 10;
  } catch {
    return 10;
  }
}

export function saveWalletJiao(jiao) {
  try {
    window.localStorage.setItem(WALLET_KEY, String(Math.max(0, Math.floor(jiao))));
  } catch {
    // 忽略
  }
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 1) 方位躲猫猫房间结构
export const ROOM_FURNITURE = [
  {
    id: 'desk',
    name: '大书桌',
    emoji: '🪑',
    spots: [
      { id: 'desk-top', label: '书桌上面', short: '⬆️ 上面' },
      { id: 'desk-bottom', label: '书桌下面', short: '⬇️ 下面' },
    ],
  },
  {
    id: 'sofa',
    name: '红沙发',
    emoji: '🛋️',
    spots: [
      { id: 'sofa-left', label: '沙发左边', short: '⬅️ 左边' },
      { id: 'sofa-right', label: '沙发右边', short: '➡️ 右边' },
    ],
  },
  {
    id: 'box',
    name: '玩具箱',
    emoji: '📦',
    spots: [
      { id: 'box-in', label: '玩具箱里面', short: '📥 里面' },
      { id: 'box-out', label: '玩具箱外面', short: '📤 外面' },
    ],
  },
  {
    id: 'bed',
    name: '小木床',
    emoji: '🛏️',
    spots: [
      { id: 'bed-top', label: '小床上面', short: '⬆️ 上面' },
      { id: 'bed-bottom', label: '床底下面', short: '⬇️ 下面' },
    ],
  },
  {
    id: 'tree',
    name: '窗边盆栽',
    emoji: '🪴',
    spots: [
      { id: 'tree-front', label: '盆栽前面', short: '🔽 前面' },
      { id: 'tree-back', label: '盆栽后面', short: '🔼 后面' },
    ],
  },
  {
    id: 'shelf',
    name: '绘本架',
    emoji: '📚',
    spots: [
      { id: 'shelf-left', label: '书架左边', short: '⬅️ 左边' },
      { id: 'shelf-right', label: '书架右边', short: '➡️ 右边' },
    ],
  },
];

const ANIMALS = [
  { emoji: '🐱', name: '小花猫' },
  { emoji: '🐶', name: '小黄狗' },
  { emoji: '🐰', name: '小白兔' },
  { emoji: '🐻', name: '小棕熊' },
  { emoji: '🐼', name: '小熊猫' },
];

// 2) 图形伪装库
const SOLID_ITEMS = [
  { id: 'rubik', emoji: '🧊', name: '魔方', shape: '正方体', tip: '六个面都是方方正正的正方形！' },
  { id: 'dice', emoji: '🎲', name: '骰子', shape: '正方体', tip: '每个面都一样大，四四方方！' },
  { id: 'ball', emoji: '🏀', name: '篮球', shape: '球', tip: '圆滚滚的，往哪边都能滚！' },
  { id: 'globe', emoji: '🌍', name: '地球仪', shape: '球', tip: '没有平平的面，是个大圆球！' },
  { id: 'soccer', emoji: '⚽', name: '足球', shape: '球', tip: '圆圆的球最喜欢在草地上滚！' },
  { id: 'can', emoji: '🥫', name: '罐头盒', shape: '圆柱', tip: '上下两个圆一样大，放倒就能滚！' },
  { id: 'drum', emoji: '🥁', name: '小圆鼓', shape: '圆柱', tip: '直直立着稳稳的，躺下就能滚！' },
  { id: 'roll', emoji: '🧻', name: '卷纸筒', shape: '圆柱', tip: '上下一样粗的圆柱体！' },
  { id: 'book', emoji: '📕', name: '故事书', shape: '长方体', tip: '长长方方的，有 6 个平平的面！' },
  { id: 'milk', emoji: '🧃', name: '果汁盒', shape: '长方体', tip: '长长方方的盒子，不会乱滚！' },
  { id: 'brick', emoji: '🧱', name: '小积木', shape: '长方体', tip: '面是长方形的长方体！' },
];

// 5) 汉字小精灵题库
const RADICAL_GROUPS = [
  {
    radical: '氵（三点水）',
    hint: '和水有关哦！',
    good: [
      { char: '河', py: 'hé' },
      { char: '海', py: 'hǎi' },
      { char: '清', py: 'qīng' },
      { char: '江', py: 'jiāng' },
    ],
    bad: [
      { char: '林', py: 'lín' },
      { char: '花', py: 'huā' },
      { char: '明', py: 'míng' },
      { char: '吃', py: 'chī' },
    ],
  },
  {
    radical: '艹（草字头）',
    hint: '和花草植物有关哦！',
    good: [
      { char: '花', py: 'huā' },
      { char: '草', py: 'cǎo' },
      { char: '苗', py: 'miáo' },
      { char: '芽', py: 'yá' },
    ],
    bad: [
      { char: '河', py: 'hé' },
      { char: '树', py: 'shù' },
      { char: '星', py: 'xīng' },
      { char: '叫', py: 'jiào' },
    ],
  },
  {
    radical: '木（木字旁）',
    hint: '和树木木头有关哦！',
    good: [
      { char: '树', py: 'shù' },
      { char: '林', py: 'lín' },
      { char: '桥', py: 'qiáo' },
      { char: '桃', py: 'táo' },
    ],
    bad: [
      { char: '江', py: 'jiāng' },
      { char: '草', py: 'cǎo' },
      { char: '听', py: 'tīng' },
      { char: '云', py: 'yún' },
    ],
  },
  {
    radical: '口（口字旁）',
    hint: '和嘴巴说话吃东西有关哦！',
    good: [
      { char: '吃', py: 'chī' },
      { char: '叫', py: 'jiào' },
      { char: '听', py: 'tīng' },
      { char: '唱', py: 'chàng' },
    ],
    bad: [
      { char: '海', py: 'hǎi' },
      { char: '苗', py: 'miáo' },
      { char: '桃', py: 'táo' },
      { char: '山', py: 'shān' },
    ],
  },
];

const ANTONYMS = [
  ['大', '小'],
  ['多', '少'],
  ['高', '矮'],
  ['长', '短'],
  ['黑', '白'],
  ['开', '关'],
  ['上', '下'],
  ['远', '近'],
];

const MEASURE_WORDS = [
  { mw: '一条', good: { emoji: '🐟', name: '小鱼' } },
  { mw: '一朵', good: { emoji: '🌸', name: '红花' } },
  { mw: '一本', good: { emoji: '📖', name: '故事书' } },
  { mw: '一只', good: { emoji: '🐦', name: '小鸟' } },
  { mw: '一把', good: { emoji: '☂️', name: '雨伞' } },
  { mw: '一颗', good: { emoji: '⭐', name: '星星' } },
  { mw: '一辆', good: { emoji: '🚗', name: '小汽车' } },
  { mw: '一棵', good: { emoji: '🌲', name: '大树' } },
];

export function generateRound(sceneId) {
  if (sceneId === 'position') {
    const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];
    const allSpots = ROOM_FURNITURE.flatMap((f) => f.spots);
    const target = allSpots[randInt(0, allSpots.length - 1)];
    return {
      sceneId,
      animal,
      targetSpotId: target.id,
      targetLabel: target.label,
      title: `${animal.name}：“我藏在【${target.label}】！”`,
      sub: '仔细看看房间里的家具方位，点击对应的位置掀开抓它！',
      voice: `${animal.name}说，我藏在${target.label}，快来找我吧！`,
      successVoice: `找到啦！${animal.name}就藏在${target.label}！`,
      rewardJiao: 3,
    };
  }

  if (sceneId === 'shapes') {
    const shapeChoices = ['正方体', '球', '圆柱', '长方体'];
    const targetShape = shapeChoices[randInt(0, shapeChoices.length - 1)];
    const goodItems = shuffle(SOLID_ITEMS.filter((i) => i.shape === targetShape)).slice(0, 2);
    const badItems = shuffle(SOLID_ITEMS.filter((i) => i.shape !== targetShape)).slice(0, 4);
    const items = shuffle([...goodItems, ...badItems]).map((item) => ({
      ...item,
      isCorrect: item.shape === targetShape,
      found: false,
    }));
    const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];
    return {
      sceneId,
      animal,
      targetShape,
      needCount: goodItems.length,
      items,
      title: `揪出藏在生活里的【${goodItems.length} 个${targetShape}】！`,
      sub: '图形小精灵伪装成了日常物品，点出所有属于该立体图形的物品。',
      voice: `图形伪装大师来啦！请找出藏起来的 ${goodItems.length} 个${targetShape}！`,
      successVoice: `火眼金睛！${goodItems.length} 个${targetShape}全被你抓出来啦！`,
      rewardJiao: 4,
    };
  }

  if (sceneId === 'clock') {
    const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];
    const targetHour = randInt(1, 12);
    const targetMinute = Math.random() < 0.5 ? 0 : 30;
    const timeText = targetMinute === 0 ? `${targetHour} 时整` : `${targetHour} 时半`;
    const digitalText = `${targetHour}:${targetMinute === 0 ? '00' : '30'}`;
    return {
      sceneId,
      animal,
      targetHour,
      targetMinute,
      timeText,
      digitalText,
      title: `${animal.name}约好在【${timeText}】探头！`,
      sub: '拨动下方的时钟按钮（或直接点钟面数字），调准时间后按「摇铃呼唤」！',
      voice: `${animal.name}说，我只在${timeText}探出头来，快把魔术钟拨到${timeText}吧！`,
      successVoice: `叮咚！现在正好是${timeText}，${animal.name}探头被你抓住啦！`,
      rewardJiao: 4,
    };
  }

  if (sceneId === 'pattern') {
    const animal = { emoji: '🦊', name: '小狐狸' };
    const mode = randInt(0, 2);
    let steps = [];
    let answer = '';
    let options = [];
    let ruleTip = '';

    if (mode === 0) {
      // 递增等差（+1 / +2 / +3 / +5）
      const step = [1, 2, 2, 3, 5][randInt(0, 4)];
      const start = step === 5 ? 5 : randInt(1, 6);
      const seq = Array.from({ length: 6 }, (_, i) => start + i * step);
      const hole = randInt(3, 5);
      answer = String(seq[hole]);
      steps = seq.map((n, i) => (i === hole ? '?' : String(n)));
      const wrong = new Set([Number(answer)]);
      for (const d of [-step, step, 1, -1, 2, -2, 3]) {
        if (wrong.size >= 4) break;
        const c = Number(answer) + d;
        if (c > 0 && c !== Number(answer)) wrong.add(c);
      }
      options = shuffle([...wrong].map(String));
      ruleTip = `规律是每次加 ${step}`;
    } else if (mode === 1) {
      // 递减等差（-1 / -2）
      const step = [1, 2][randInt(0, 1)];
      const start = randInt(12, 20);
      const seq = Array.from({ length: 6 }, (_, i) => start - i * step);
      const hole = randInt(3, 5);
      answer = String(seq[hole]);
      steps = seq.map((n, i) => (i === hole ? '?' : String(n)));
      const wrong = new Set([Number(answer)]);
      for (const d of [1, -1, 2, -2, 3]) {
        if (wrong.size >= 4) break;
        const c = Number(answer) + d;
        if (c >= 0 && c !== Number(answer)) wrong.add(c);
      }
      options = shuffle([...wrong].map(String));
      ruleTip = `规律是每次减 ${step}`;
    } else {
      // ABAB 或 AABB 图形脚印规律
      const pairPool = [
        ['🍎', '🍌', '🍇', '🍉'],
        ['⭐', '🌙', '☀️', '☁️'],
        ['🐶', '🐱', '🐰', '🐻'],
      ];
      const icons = pairPool[randInt(0, pairPool.length - 1)];
      const isABAB = Math.random() < 0.6;
      const seq = isABAB
        ? [icons[0], icons[1], icons[0], icons[1], icons[0], icons[1]]
        : [icons[0], icons[0], icons[1], icons[1], icons[0], icons[0]];
      answer = seq[5];
      steps = [...seq.slice(0, 5), '?'];
      options = shuffle(icons);
      ruleTip = isABAB ? '两个图案交替出现' : '每种图案连续出现两次';
    }

    return {
      sceneId,
      animal,
      steps,
      answer,
      options,
      ruleTip,
      solved: false,
      title: '顺着小狐狸的脚印找规律，问号处藏着谁？',
      sub: '看清前面脚印的变化规律，点中藏在草丛里的正确答案堵截小狐狸！',
      voice: '小狐狸顺着规律脚印逃跑啦，快算出问号处应该是哪一个！',
      successVoice: `抓到小狐狸啦！${ruleTip}，答案就是${answer}！`,
      rewardJiao: 4,
    };
  }

  // 5) 汉字小精灵：偏旁 / 反义词 / 量词 三种玩法轮换
  const subKind = ['radical', 'antonym', 'measure'][randInt(0, 2)];
  const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];

  if (subKind === 'radical') {
    const group = RADICAL_GROUPS[randInt(0, RADICAL_GROUPS.length - 1)];
    const good = shuffle(group.good).slice(0, 3).map((x) => ({ ...x, isCorrect: true, found: false }));
    const bad = shuffle(group.bad).slice(0, 3).map((x) => ({ ...x, isCorrect: false, found: false }));
    return {
      sceneId,
      subKind,
      animal,
      needCount: good.length,
      cards: shuffle([...good, ...bad]),
      title: `偏旁捉迷藏：找出 3 个带【${group.radical}】的字`,
      sub: `小提示：${group.hint}`,
      voice: `请找出藏起来的 3 个带${group.radical.split('（')[0]}偏旁的汉字！`,
      successVoice: `太厉害了！3 个${group.radical}的汉字小精灵全被你找到了！`,
      rewardJiao: 4,
    };
  }

  if (subKind === 'antonym') {
    const pair = ANTONYMS[randInt(0, ANTONYMS.length - 1)];
    const flip = Math.random() < 0.5;
    const promptWord = flip ? pair[0] : pair[1];
    const targetWord = flip ? pair[1] : pair[0];
    const distractors = shuffle(
      ANTONYMS.flat().filter((w) => w !== promptWord && w !== targetWord)
    ).slice(0, 5);
    const cards = shuffle([
      { char: targetWord, isCorrect: true, found: false },
      ...distractors.map((w) => ({ char: w, isCorrect: false, found: false })),
    ]);
    return {
      sceneId,
      subKind,
      animal,
      needCount: 1,
      cards,
      title: `反义词捉迷藏：给「${promptWord}」找到它的反义词朋友！`,
      sub: '点中意思完全相反的那个汉字小精灵。',
      voice: `和${promptWord}意思相反的反义词躲在哪儿呢？快把它翻出来！`,
      successVoice: `找对啦！${promptWord}的反义词就是${targetWord}！`,
      rewardJiao: 3,
    };
  }

  // 量词找朋友
  const chosen = MEASURE_WORDS[randInt(0, MEASURE_WORDS.length - 1)];
  const others = shuffle(MEASURE_WORDS.filter((m) => m.mw !== chosen.mw)).slice(0, 5);
  const cards = shuffle([
    { emoji: chosen.good.emoji, name: chosen.good.name, isCorrect: true, found: false },
    ...others.map((m) => ({ emoji: m.good.emoji, name: m.good.name, isCorrect: false, found: false })),
  ]);
  return {
    sceneId,
    subKind,
    animal,
    needCount: 1,
    cards,
    title: `量词找朋友：【${chosen.mw}】后面应该配谁？`,
    sub: '读一读量词短语，把躲在森林里的正确小物品揪出来！',
    voice: `${chosen.mw}什么呢？快把正确的小物品找出来吧！`,
    successVoice: `说得真顺口！${chosen.mw}${chosen.good.name}！`,
    rewardJiao: 3,
  };
}
