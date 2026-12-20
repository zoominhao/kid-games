// 绘本捉迷藏 · 5 大实景藏身点坐标与一年级知识题库

export const WALLET_KEY = 'kid_games_wallet_jiao';

export const SCENES = [
  { id: 'position', icon: '🏠', name: '卧室方位捉迷藏', badge: '上下左右·前后里外' },
  { id: 'shapes', icon: '🧊', name: '玩具屋图形捉迷藏', badge: '立体图形伪装' },
  { id: 'clock', icon: '🕰️', name: '树洞钟楼捉迷藏', badge: '整时与半时' },
  { id: 'pattern', icon: '🐾', name: '森林脚印捉迷藏', badge: '找规律·数序' },
  { id: 'hanzi', icon: '🌳', name: '魔法森林捉迷藏', badge: '偏旁/反义词/量词' },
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
    if (raw === null || raw === '') return 10;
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

export const ANIMALS = [
  { emoji: '🐱', name: '小花猫' },
  { emoji: '🐶', name: '小黄狗' },
  { emoji: '🐰', name: '小白兔' },
  { emoji: '🐻', name: '小棕熊' },
  { emoji: '🐼', name: '小熊猫' },
];

// 1) 童话卧室里的 10 个真实空间藏身点（坐标对应 800x480 SVG 卧室画布）
export const BEDROOM_SPOTS = [
  { id: 'desk-top', label: '书桌上面', x: 148, y: 248, w: 120, h: 52, emptyProp: '✏️ 只有几支彩笔' },
  { id: 'desk-under', label: '书桌下面', x: 148, y: 330, w: 112, h: 66, emptyProp: '🧶 只有一个毛线球' },
  { id: 'sofa-left', label: '沙发左边', x: 312, y: 318, w: 68, h: 78, emptyProp: '🪴 落地灯旁空空的' },
  { id: 'sofa-right', label: '沙发右边', x: 524, y: 318, w: 68, h: 78, emptyProp: '🧸 只有一只小抱枕' },
  { id: 'box-inside', label: '玩具箱里面', x: 678, y: 344, w: 102, h: 68, emptyProp: '🪀 箱子里只有溜溜球' },
  { id: 'box-outside', label: '玩具箱左边', x: 604, y: 382, w: 64, h: 52, emptyProp: '👟 地毯上只有小拖鞋' },
  { id: 'bed-top', label: '小床上面', x: 646, y: 214, w: 130, h: 52, emptyProp: '🛏️ 掀开被子空空的' },
  { id: 'bed-under', label: '小床下面', x: 646, y: 274, w: 124, h: 40, emptyProp: '🧦 床底下只有一只袜子' },
  { id: 'plant-front', label: '盆栽前面', x: 416, y: 238, w: 66, h: 48, emptyProp: '🐞 花盆前有一只小瓢虫' },
  { id: 'curtain-behind', label: '窗帘后面', x: 326, y: 158, w: 68, h: 98, emptyProp: '🦋 拉开窗帘飞出小蝴蝶' },
];

// 2) 玩具屋里自然摆放的 8 件日常物品（对应 800x480 SVG 游乐室里的位置）
export const PLAYROOM_OBJECTS = [
  { id: 'rubik', name: '彩色魔方', shape: '正方体', tip: '六个面都是方方正正的正方形！', x: 132, y: 154 },
  { id: 'dice', name: '大骰子', shape: '正方体', tip: '每个面都一样大，四四方方！', x: 656, y: 372 },
  { id: 'ball', name: '橙色篮球', shape: '球', tip: '圆滚滚的，往哪边都能滚！', x: 170, y: 378 },
  { id: 'globe', name: '地球仪', shape: '球', tip: '没有平平的面，是个大圆球！', x: 648, y: 146 },
  { id: 'can', name: '糖果罐', shape: '圆柱', tip: '上下两个圆一样大，放倒就能滚！', x: 256, y: 152 },
  { id: 'drum', name: '小圆鼓', shape: '圆柱', tip: '直直立着稳稳的，躺下就能滚！', x: 468, y: 378 },
  { id: 'book', name: '故事书', shape: '长方体', tip: '长长方方的，有 6 个平平的面！', x: 404, y: 156 },
  { id: 'milk', name: '牛奶盒', shape: '长方体', tip: '长长方方的盒子，不会乱滚！', x: 328, y: 368 },
];

// 5) 魔法森林里的 6 个天然掩体坐标（云朵、大树洞、花丛、3 朵彩色大蘑菇）
export const FOREST_HIDERS = [
  { id: 'cloud1', kind: 'cloud', x: 185, y: 95 },
  { id: 'cloud2', kind: 'cloud', x: 615, y: 95 },
  { id: 'hollow', kind: 'hollow', x: 400, y: 182 },
  { id: 'mush1', kind: 'mushroom', x: 155, y: 350, capColor: '#EF4444' },
  { id: 'mush2', kind: 'mushroom', x: 400, y: 368, capColor: '#F59E0B' },
  { id: 'mush3', kind: 'mushroom', x: 645, y: 350, capColor: '#8B5CF6' },
];

const RADICAL_GROUPS = [
  {
    radical: '氵（三点水）',
    hint: '都和水有关，仔细看左边偏旁哦！',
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
    hint: '和花草植物有关，看看头顶偏旁！',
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
    hint: '和嘴巴说话吃东西有关！',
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
    const target = BEDROOM_SPOTS[randInt(0, BEDROOM_SPOTS.length - 1)];
    return {
      sceneId,
      animal,
      targetSpotId: target.id,
      targetSpot: target,
      targetLabel: target.label,
      checkedIds: [],
      found: false,
      title: `${animal.name}：“1、2、3 我藏好啦！我在【${target.label}】！”`,
      sub: '直接在卧室画里点对应的地方翻找，掀开窗帘、箱盖、床底或书桌下！',
      voice: `${animal.name}藏好啦！我躲在${target.label}，快到房间里找我吧！`,
      successVoice: `哇！被你找到啦！${animal.name}就躲在${target.label}！`,
      rewardJiao: 3,
    };
  }

  if (sceneId === 'shapes') {
    const shapeChoices = ['正方体', '球', '圆柱', '长方体'];
    const targetShape = shapeChoices[randInt(0, shapeChoices.length - 1)];
    const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];
    const objects = PLAYROOM_OBJECTS.map((obj) => ({
      ...obj,
      isCorrect: obj.shape === targetShape,
      found: false,
      checked: false,
    }));
    const needCount = objects.filter((o) => o.isCorrect).length;
    return {
      sceneId,
      animal,
      targetShape,
      needCount,
      objects,
      title: `有 ${needCount} 只小精灵伪装成了【${targetShape}】藏在玩具屋里！`,
      sub: '点一点房间里你觉得是该立体图形的物品，让伪装小精灵现出原形！',
      voice: `玩具屋捉迷藏！有 ${needCount} 只小精灵伪装成了${targetShape}，快把它们点出来吧！`,
      successVoice: `太棒了！屋里 ${needCount} 个${targetShape}小精灵全被你抓出来啦！`,
      rewardJiao: 4,
    };
  }

  if (sceneId === 'clock') {
    const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];
    const targetHour = randInt(1, 12);
    const targetMinute = Math.random() < 0.5 ? 0 : 30;
    const timeText = targetMinute === 0 ? `${targetHour} 时整` : `${targetHour} 时半`;
    return {
      sceneId,
      animal,
      targetHour,
      targetMinute,
      timeText,
      doorOpen: false,
      title: `${animal.name}躲在树洞里偷看：“我只在【${timeText}】开门出来！”`,
      sub: '直接点钟楼上的数字或用按钮拨准红时针与蓝分针，再按树洞旁的金色门铃！',
      voice: `${animal.name}躲在树洞里说，我只在${timeText}开门，快把钟楼拨到${timeText}再按门铃吧！`,
      successVoice: `咔哒！现在正好是${timeText}，${animal.name}打开树洞门蹦出来啦！`,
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
      const step = [1, 2, 2, 3, 5][randInt(0, 4)];
      const start = step === 5 ? 5 : randInt(1, 6);
      const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
      answer = String(seq[4]);
      steps = [...seq.slice(0, 4).map(String), '?'];
      const set = new Set([Number(answer)]);
      for (const d of [-step, step, 1, -1, 2, -2, 3]) {
        if (set.size >= 4) break;
        const c = Number(answer) + d;
        if (c > 0 && c !== Number(answer)) set.add(c);
      }
      options = shuffle([...set].map(String));
      ruleTip = `脚印每次加 ${step}`;
    } else if (mode === 1) {
      const step = [1, 2][randInt(0, 1)];
      const start = randInt(12, 20);
      const seq = Array.from({ length: 5 }, (_, i) => start - i * step);
      answer = String(seq[4]);
      steps = [...seq.slice(0, 4).map(String), '?'];
      const set = new Set([Number(answer)]);
      for (const d of [1, -1, 2, -2, 3]) {
        if (set.size >= 4) break;
        const c = Number(answer) + d;
        if (c >= 0 && c !== Number(answer)) set.add(c);
      }
      options = shuffle([...set].map(String));
      ruleTip = `脚印每次减 ${step}`;
    } else {
      const pairPool = [
        ['🍎', '🍌', '🍇', '🍉'],
        ['⭐', '🌙', '☀️', '☁️'],
        ['🐶', '🐱', '🐰', '🐻'],
      ];
      const icons = pairPool[randInt(0, pairPool.length - 1)];
      const isABAB = Math.random() < 0.6;
      const seq = isABAB
        ? [icons[0], icons[1], icons[0], icons[1], icons[0]]
        : [icons[0], icons[0], icons[1], icons[1], icons[0]];
      answer = seq[4];
      steps = [...seq.slice(0, 4), '?'];
      options = shuffle(icons);
      ruleTip = isABAB ? '两个图案交替出现' : '每种图案连续两次再换';
    }

    const bushes = options.map((val, idx) => ({
      id: `bush-${idx}`,
      value: val,
      isCorrect: val === answer,
      opened: false,
      x: 135 + idx * 176,
      y: 122 + (idx % 2) * 14,
    }));

    return {
      sceneId,
      animal,
      steps,
      answer,
      ruleTip,
      bushes,
      solved: false,
      title: '小狐狸钻进灌木丛啦！顺着荷叶脚印规律，拨开哪簇草丛能抓到它？',
      sub: '看清小径上的脚印规律，点击对应木牌后面的灌木丛拨开抓狐狸！',
      voice: '小狐狸沿着规律脚印钻进了灌木丛！快算出下一个脚印，拨开草丛抓住它！',
      successVoice: `哇！草丛拨开抓到小狐狸啦！${ruleTip}，下一个就是${answer}！`,
      rewardJiao: 4,
    };
  }

  // 5) 魔法森林：偏旁 / 反义词 / 量词
  const subKind = ['radical', 'antonym', 'measure'][randInt(0, 2)];
  const animal = ANIMALS[randInt(0, ANIMALS.length - 1)];

  if (subKind === 'radical') {
    const group = RADICAL_GROUPS[randInt(0, RADICAL_GROUPS.length - 1)];
    const good = shuffle(group.good).slice(0, 3).map((x) => ({ ...x, isCorrect: true }));
    const bad = shuffle(group.bad).slice(0, 3).map((x) => ({ ...x, isCorrect: false }));
    const mixed = shuffle([...good, ...bad]);
    const spots = FOREST_HIDERS.map((h, i) => ({
      ...h,
      ...mixed[i],
      opened: false,
      found: false,
    }));
    return {
      sceneId,
      subKind,
      animal,
      needCount: 3,
      spots,
      title: `魔法森林捉迷藏：翻开云朵、树洞和蘑菇，找出 3 个带【${group.radical}】的字！`,
      sub: `小提示：${group.hint}`,
      voice: `魔法森林里藏了 3 个带${group.radical.split('（')[0]}偏旁的汉字精灵，快去翻开云朵、树洞和蘑菇找它们吧！`,
      successVoice: `找齐啦！3 个${group.radical}汉字精灵全都被你揪出来了！`,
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
    const mixed = shuffle([
      { char: targetWord, isCorrect: true },
      ...distractors.map((w) => ({ char: w, isCorrect: false })),
    ]);
    const spots = FOREST_HIDERS.map((h, i) => ({
      ...h,
      ...mixed[i],
      opened: false,
      found: false,
    }));
    return {
      sceneId,
      subKind,
      animal,
      needCount: 1,
      spots,
      title: `反义词捉迷藏：「${promptWord}」的反义词躲在魔法森林哪儿？`,
      sub: '看看云朵、树洞和大蘑菇上的小牌子，点中意思相反的字把它揪出来！',
      voice: `和${promptWord}意思相反的反义词躲在魔法森林里，快去翻开它！`,
      successVoice: `找到啦！${promptWord}的反义词就是${targetWord}！`,
      rewardJiao: 3,
    };
  }

  const chosen = MEASURE_WORDS[randInt(0, MEASURE_WORDS.length - 1)];
  const others = shuffle(MEASURE_WORDS.filter((m) => m.mw !== chosen.mw)).slice(0, 5);
  const mixed = shuffle([
    { emoji: chosen.good.emoji, name: chosen.good.name, isCorrect: true },
    ...others.map((m) => ({ emoji: m.good.emoji, name: m.good.name, isCorrect: false })),
  ]);
  const spots = FOREST_HIDERS.map((h, i) => ({
    ...h,
    ...mixed[i],
    opened: false,
    found: false,
  }));
  return {
    sceneId,
    subKind,
    animal,
    needCount: 1,
    spots,
    title: `量词捉迷藏：能配【${chosen.mw}】的小宝贝藏在森林哪儿？`,
    sub: '翻开云朵、树洞和大蘑菇，把能用这个量词搭配的小物品找出来！',
    voice: `${chosen.mw}什么呢？它正躲在魔法森林里，快去翻出来吧！`,
    successVoice: `真棒！找到啦，就是${chosen.mw}${chosen.good.name}！`,
    rewardJiao: 3,
  };
}
