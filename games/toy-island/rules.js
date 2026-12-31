// 坦克小队核心规则：
// 1. 精准凑血炮弹（加起来正好等于敌车生命值才击破，多了弹飞重置、少了累加）
// 2. 风车罗盘方位营救（1-4关上下左右及斜向，5-12关东南西北及斜向）
// 3. 真实中国人民币奖励与炮弹仓库付款找零

const SHELL_TYPES = {
  1:  { power: 1,  name: '1号小弹',   pack: 0, price: 0,    color: '#ffe45e', free: true },
  2:  { power: 2,  name: '2号双豆弹', pack: 6, price: 100,  color: '#60efff', free: false },
  3:  { power: 3,  name: '3号三棱弹', pack: 6, price: 150,  color: '#7dff8a', free: false },
  5:  { power: 5,  name: '5号重锤弹', pack: 6, price: 250,  color: '#ff9f43', free: false },
  10: { power: 10, name: '10号火箭弹', pack: 6, price: 500,  color: '#ff6b81', free: false },
  20: { power: 20, name: '20号雷霆弹', pack: 6, price: 1000, color: '#c56cf0', free: false },
  25: { power: 25, name: '25号王者弹', pack: 6, price: 1500, color: '#ff4757', free: false },
};

// 真实流通中国人民币（单位：分，配最新版第五套人民币实拍样图）
const RMB_BILLS = [
  { value: 10,    label: '1角',   kind: 'coin', bg: '#cfd8dc', img: './assets/rmb/rmb-10.png' },
  { value: 50,    label: '5角',   kind: 'coin', bg: '#f6c84c', img: './assets/rmb/rmb-50.png' },
  { value: 100,   label: '1元',   kind: 'bill', bg: '#6c9757', img: './assets/rmb/rmb-100.jpg' },
  { value: 500,   label: '5元',   kind: 'bill', bg: '#8b5da8', img: './assets/rmb/rmb-500.jpg' },
  { value: 1000,  label: '10元',  kind: 'bill', bg: '#3775b8', img: './assets/rmb/rmb-1000.jpg' },
  { value: 2000,  label: '20元',  kind: 'bill', bg: '#c17739', img: './assets/rmb/rmb-2000.jpg' },
  { value: 5000,  label: '50元',  kind: 'bill', bg: '#2b9475', img: './assets/rmb/rmb-5000.jpg' },
  { value: 10000, label: '100元', kind: 'bill', bg: '#d43f45', img: './assets/rmb/rmb-10000.jpg' },
];

// 以中央风车 (640, 390) 及左右木桥 (210, 426) / (1070, 426) 为参照的营救方位点
const RESCUE_DIRECTIONS = {
  everydayCardinal: [
    { key: 'up',    ref: 'windmill', label: '风车 · 正上方', voice: 'v-dir-up',    x: 640, y: 188 },
    { key: 'down',  ref: 'windmill', label: '风车 · 正下方', voice: 'v-dir-down',  x: 640, y: 608 },
    { key: 'left',  ref: 'windmill', label: '风车 · 正左边', voice: 'v-dir-left',  x: 330, y: 400 },
    { key: 'right', ref: 'windmill', label: '风车 · 正右边', voice: 'v-dir-right', x: 950, y: 400 },
  ],
  everydayDiagonal: [
    { key: 'ul', ref: 'windmill', label: '风车 · 左上方', voice: 'v-dir-ul', x: 380, y: 196 },
    { key: 'ur', ref: 'windmill', label: '风车 · 右上方', voice: 'v-dir-ur', x: 900, y: 196 },
    { key: 'dl', ref: 'windmill', label: '风车 · 左下方', voice: 'v-dir-dl', x: 380, y: 602 },
    { key: 'dr', ref: 'windmill', label: '风车 · 右下方', voice: 'v-dir-dr', x: 900, y: 602 },
  ],
  everydayBridge: [
    { key: 'lb-up',   ref: 'lbridge', label: '左木桥 · 正上方', voice: 'v-dir-lbridge-up',   x: 210,  y: 175 },
    { key: 'lb-down', ref: 'lbridge', label: '左木桥 · 正下方', voice: 'v-dir-lbridge-down', x: 210,  y: 668 },
    { key: 'rb-up',   ref: 'rbridge', label: '右木桥 · 正上方', voice: 'v-dir-rbridge-up',   x: 1070, y: 175 },
    { key: 'rb-down', ref: 'rbridge', label: '右木桥 · 正下方', voice: 'v-dir-rbridge-down', x: 1070, y: 668 },
  ],
  compassCardinal: [
    { key: 'n', ref: 'windmill', label: '风车 · 正北方', voice: 'v-dir-n', x: 640, y: 188 },
    { key: 's', ref: 'windmill', label: '风车 · 正南方', voice: 'v-dir-s', x: 640, y: 608 },
    { key: 'w', ref: 'windmill', label: '风车 · 正西方', voice: 'v-dir-w', x: 330, y: 400 },
    { key: 'e', ref: 'windmill', label: '风车 · 正东方', voice: 'v-dir-e', x: 950, y: 400 },
  ],
  compassDiagonal: [
    { key: 'nw', ref: 'windmill', label: '风车 · 西北方', voice: 'v-dir-nw', x: 380, y: 196 },
    { key: 'ne', ref: 'windmill', label: '风车 · 东北方', voice: 'v-dir-ne', x: 900, y: 196 },
    { key: 'sw', ref: 'windmill', label: '风车 · 西南方', voice: 'v-dir-sw', x: 380, y: 602 },
    { key: 'se', ref: 'windmill', label: '风车 · 东南方', voice: 'v-dir-se', x: 900, y: 602 },
  ],
  compassBridge: [
    { key: 'lb-n', ref: 'lbridge', label: '左木桥 · 正北方', voice: 'v-dir-lbridge-n', x: 210,  y: 175 },
    { key: 'lb-s', ref: 'lbridge', label: '左木桥 · 正南方', voice: 'v-dir-lbridge-s', x: 210,  y: 668 },
    { key: 'rb-n', ref: 'rbridge', label: '右木桥 · 正北方', voice: 'v-dir-rbridge-n', x: 1070, y: 175 },
    { key: 'rb-s', ref: 'rbridge', label: '右木桥 · 正南方', voice: 'v-dir-rbridge-s', x: 1070, y: 668 },
  ],
};

// 4 大地图核心参照地标（不再只有风车，随不同地形动态切换并配全套真人方位语音）
const LANDMARKS = {
  windmill:   { id: 'windmill',   name: '大风车',   short: '风' },
  house:      { id: 'house',      name: '小红房子', short: '房' },
  fountain:   { id: 'fountain',   name: '许愿喷泉', short: '泉' },
  lighthouse: { id: 'lighthouse', name: '大灯塔',   short: '塔' },
};

function makeLandmarkCardinal(landmarkId, compass) {
  const lm = LANDMARKS[landmarkId] || LANDMARKS.windmill;
  if (lm.id === 'windmill') {
    return compass ? RESCUE_DIRECTIONS.compassCardinal : RESCUE_DIRECTIONS.everydayCardinal;
  }
  const defs = compass
    ? [
      ['n', '正北方', 640, 188],
      ['s', '正南方', 640, 608],
      ['w', '正西方', 330, 400],
      ['e', '正东方', 950, 400],
    ]
    : [
      ['up',    '正上方', 640, 188],
      ['down',  '正下方', 640, 608],
      ['left',  '正左边', 330, 400],
      ['right', '正右边', 950, 400],
    ];
  return defs.map(([dirKey, dirTxt, x, y]) => ({
    key: `${lm.id}-${dirKey}`,
    ref: lm.id,
    label: `${lm.name} · ${dirTxt}`,
    voice: `v-dir-${lm.id}-${dirKey}`,
    x,
    y,
  }));
}

// 渐进复杂方位 + 多地标参考点：
// - 风车地形保留 4→8 方位渐进与木桥切换；
// - 小红房子 / 许愿喷泉 / 大灯塔地形：第1关用对应地标 4 方位，第2关起用「中央地标 4 方位 + 左右木桥 4 方位」多参照物切换！
function rescueDirectionSet(stageNum, landmarkId = 'windmill') {
  const lmId = LANDMARKS[landmarkId] ? landmarkId : 'windmill';
  const compass = usesCompass(stageNum);
  if (lmId !== 'windmill') {
    const cardinal = makeLandmarkCardinal(lmId, compass);
    if (stageNum === 1) return cardinal;
    const bridges = compass ? RESCUE_DIRECTIONS.compassBridge : RESCUE_DIRECTIONS.everydayBridge;
    return [...cardinal, ...bridges];
  }
  if (stageNum === 1) return RESCUE_DIRECTIONS.everydayCardinal;
  if (stageNum === 2) return [...RESCUE_DIRECTIONS.everydayCardinal, ...RESCUE_DIRECTIONS.everydayDiagonal];
  if (stageNum <= 4) return [...RESCUE_DIRECTIONS.everydayBridge, ...RESCUE_DIRECTIONS.everydayDiagonal];
  if (stageNum <= 6) return [...RESCUE_DIRECTIONS.compassCardinal, ...RESCUE_DIRECTIONS.compassDiagonal];
  return [...RESCUE_DIRECTIONS.compassBridge, ...RESCUE_DIRECTIONS.compassDiagonal];
}

// 每过 2 关触发一次「📜 古诗靶场关」：坦克打固定木质汉字靶子，按顺序拼出整首古诗！
const POEM_STAGES = [
  { id: 0, title: '咏鹅',     author: '骆宾王', voice: 'v-poem-0', lines: ['白毛浮绿水', '红掌拨清波'], distractors: ['青', '山', '风'], reward: 1000 },
  { id: 1, title: '静夜思',   author: '李白',   voice: 'v-poem-1', lines: ['床前明月光', '疑是地上霜'], distractors: ['星', '花', '云'], reward: 1500 },
  { id: 2, title: '春晓',     author: '孟浩然', voice: 'v-poem-2', lines: ['春眠不觉晓', '处处闻啼鸟'], distractors: ['雨', '叶', '虫'], reward: 2000 },
  { id: 3, title: '悯农',     author: '李绅',   voice: 'v-poem-3', lines: ['锄禾日当午', '汗滴禾下土'], distractors: ['米', '草', '天'], reward: 2500 },
  { id: 4, title: '登鹳雀楼', author: '王之涣', voice: 'v-poem-4', lines: ['白日依山尽', '黄河入海流'], distractors: ['江', '林', '月'], reward: 3000 },
  { id: 5, title: '画',       author: '王维',   voice: 'v-poem-5', lines: ['远看山有色', '近听水无声'], distractors: ['鸟', '树', '石'], reward: 5000 },
];

const POEM_TARGET_SLOTS = [
  [230, 275], [470, 260], [810, 260], [1050, 275],
  [260, 445], [485, 430], [795, 430], [1020, 445],
];

function shouldRunPoemStage(completedStageNum) {
  return completedStageNum > 0 && completedStageNum % 2 === 0;
}

function poemForStage(stageNum) {
  const idx = Math.max(0, Math.floor(Math.max(1, stageNum) / 2) - 1);
  return POEM_STAGES[idx % POEM_STAGES.length];
}

function buildPoemTargets(poem, lineIdx = 0) {
  const line = poem.lines[lineIdx] || poem.lines[0];
  const chars = [...line];
  const items = chars.map((ch, idx) => ({ char: ch, needed: true, orderIdx: idx }));
  for (const d of (poem.distractors || []).slice(0, 3)) {
    if (!chars.includes(d)) items.push({ char: d, needed: false, orderIdx: -1 });
  }
  // Fisher-Yates shuffle positions
  const slots = POEM_TARGET_SLOTS.slice(0, items.length);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return items.map((it, i) => ({
    ...it,
    x: slots[i][0],
    y: slots[i][1],
    hit: false,
    wobble: 0,
    hp: 1,
  }));
}

function checkPoemShot(targetChar, expectedChar) {
  return targetChar === expectedChar ? 'correct' : 'wrong';
}

function usesCompass(stageNum) {
  return stageNum >= 5;
}

function usesBridgeLandmark(stageNum) {
  return (stageNum >= 3 && stageNum <= 4) || stageNum >= 7;
}

// +1 免费炮弹有 2.0 秒装填冷却，防止一直狂按 +1；花钱买的大炮弹保持 0.28 秒爽快射速
function shellCooldown(power) {
  return power === 1 ? 2.0 : 0.28;
}

// 营救找错帐篷惩罚：第1次不扣，第2次奖金减半（按1角取整），第3次及以上归零
function rescueRewardAfterMisses(baseReward, misses) {
  if (misses <= 1) return baseReward;
  if (misses === 2) return Math.max(10, Math.floor(baseReward / 2 / 10) * 10);
  return 0;
}

// 基地 9 座可视化建筑（适配 2200×1260 超大可拖动四区探索海岛！建筑与玩法直接融合，零底栏杂乱按钮）
const BASE_BUILDINGS = [
  { id: 0, icon: '🏠', name: '坦克车库',   price: 500,  x: 590,  y: 860, perk: '▶ 炮弹仓库', desc: '开局护盾·仓库', game: 'shop' },
  { id: 1, icon: '🎡', name: '动物游乐场', price: 1000, x: 1100, y: 265, perk: '护盾翻倍10秒', desc: '护盾翻倍10秒' },
  { id: 2, icon: '🔧', name: '修理厂',     price: 1500, x: 1790, y: 310, perk: '每10秒回血+10', desc: '每10秒自动回血' },
  { id: 3, icon: '🏦', name: '金币银行',   price: 2000, x: 365,  y: 635, perk: '▶ 存钱生息', desc: '存钱每关涨20%息', game: 'bank' },
  { id: 4, icon: '🌱', name: '魔法温室',   price: 2500, x: 1850, y: 665, perk: '▶ 种花量尺', desc: '种花量厘米·充能', game: 'greenhouse' },
  { id: 5, icon: '🎨', name: '涂装工坊',   price: 3000, x: 1365, y: 785, perk: '▶ 换涂装',   desc: '解锁4套皮肤',   game: 'skin' },
  { id: 6, icon: '🕰️', name: '魔法钟楼',   price: 4000, x: 690,  y: 415, perk: '▶ 认时钟',   desc: '认时钟赢真钱',   game: 'clock' },
  { id: 7, icon: '🔭', name: '星空天文台', price: 6000, x: 1475, y: 335, perk: '▶ 找规律',   desc: '找规律赢真钱',   game: 'pattern' },
  { id: 8, icon: '🎼', name: '彩虹音乐厅', price: 8000, x: 1515, y: 970, perk: '▶ 弹木琴',   desc: '弹木琴赢真钱',   game: 'music' },
];

// 基地 10 大玩法「真钱纸币 + 免费炮弹」双奖励配置 + 真实入场门票/材料费（认真过关净赚，乱点或半途放弃真花钱！）
const PARK_GAME_REWARDS = {
  bubble:     { cash: 50,  shells: [2, 3],   shellQty: 1 }, // 免费玩 -> +5角 + 1发（零钱兜底）
  feed:       { cash: 150, shells: [3, 5],   shellQty: 1 }, // 买零食5角 -> 奖1元5角 + 1发
  sort:       { cash: 200, shells: [5],      shellQty: 1 }, // 火车票1元 -> 奖2元 + 1发
  clock:      { cash: 200, shells: [5, 10],  shellQty: 1 }, // 钟楼票1元 -> 奖2元 + 1发
  pattern:    { cash: 250, shells: [10],     shellQty: 1 }, // 天文票1元 -> 奖2元5角 + 1发
  music:      { cash: 300, shells: [10, 20], shellQty: 2 }, // 音乐票1元 -> 奖3元 + 2发
  greenhouse: { cash: 250, shells: [10, 20], shellQty: 2 }, // 种子+浇水施肥1元~1.5元 -> 卖花2元5角 + 2发
  english:    { cash: 150, shells: [3, 5],   shellQty: 1 }, // 英语屋5角 -> 奖1元5角 + 1发
  pylab:      { cash: 200, shells: [5, 10],  shellQty: 1 }, // 拼音坊1元 -> 奖2元 + 1发
  poemtea:    { cash: 150, shells: [3, 5],   shellQty: 1 }, // 古诗亭5角 -> 奖1元5角 + 1发
};

const PARK_ENTRY_FEES = {
  bubble: 0,
  feed: 50,
  sort: 100,
  clock: 100,
  pattern: 100,
  music: 100,
  english: 50,
  pylab: 100,
  poemtea: 50,
};

const GREENHOUSE_COSTS = {
  starterSeed: 50,
  rareSeed: 100,
  careSupply: 50,
};

// 战斗失败「满血续打本小局（保进度）」修车/续时费：1-3关1元、4-8关2元、9-12关3元（钱不够可免费重开本关兜底）
function waveRepairFee(stageNum = 1) {
  const n = Math.max(1, Number(stageNum) || 1);
  if (n <= 3) return 100;
  if (n <= 8) return 200;
  return 300;
}

// 🕹️ 彩虹抓娃娃机（每次 2 元 · 汉字反义词 + 启蒙英文词，抓中珍稀新动物回乐园安家！）
const CLAW_COST = 200;
const CLAW_RARE_PETS = [
  { icon: '🦄', name: '独角兽' },
  { icon: '🐧', name: '小企鹅' },
  { icon: '🐨', name: '小考拉' },
  { icon: '🦁', name: '小狮子' },
  { icon: '🦒', name: '长颈鹿' },
];
const CLAW_QUESTIONS = [
  // 反义词（10 题）
  { kind: '反义词', prompt: '「大」的反义词是哪个？', answer: '小', opts: ['小', '高', '长', '快', '热'], voice: 'v-claw-q-0' },
  { kind: '反义词', prompt: '「冷」的反义词是哪个？', answer: '热', opts: ['热', '冰', '白', '暗', '慢'], voice: 'v-claw-q-1' },
  { kind: '反义词', prompt: '「高」的反义词是哪个？', answer: '矮', opts: ['矮', '远', '大', '轻', '甜'], voice: 'v-claw-q-2' },
  { kind: '反义词', prompt: '「黑」的反义词是哪个？', answer: '白', opts: ['白', '红', '灰', '蓝', '绿'], voice: 'v-claw-q-3' },
  { kind: '反义词', prompt: '「长」的反义词是哪个？', answer: '短', opts: ['短', '粗', '圆', '高', '轻'], voice: 'v-claw-q-4' },
  { kind: '反义词', prompt: '「快」的反义词是哪个？', answer: '慢', opts: ['慢', '早', '近', '重', '小'], voice: 'v-claw-q-5' },
  { kind: '反义词', prompt: '「多」的反义词是哪个？', answer: '少', opts: ['少', '满', '大', '高', '新'], voice: 'v-claw-q-12' },
  { kind: '反义词', prompt: '「胖」的反义词是哪个？', answer: '瘦', opts: ['瘦', '圆', '重', '粗', '长'], voice: 'v-claw-q-13' },
  { kind: '反义词', prompt: '「上」的反义词是哪个？', answer: '下', opts: ['下', '左', '右', '前', '后'], voice: 'v-claw-q-14' },
  { kind: '反义词', prompt: '「开」的反义词是哪个？', answer: '关', opts: ['关', '进', '出', '来', '去'], voice: 'v-claw-q-15' },
  // 启蒙英文词（10 题）
  { kind: '英文词', prompt: '🍎 苹果的英文是哪个？', answer: 'Apple', opts: ['Apple', 'Cat', 'Sun', 'Car', 'Dog'], voice: 'v-claw-q-6' },
  { kind: '英文词', prompt: '🐱 小猫的英文是哪个？', answer: 'Cat',   opts: ['Cat', 'Dog', 'Fish', 'Bird', 'Star'], voice: 'v-claw-q-7' },
  { kind: '英文词', prompt: '🐶 小狗的英文是哪个？', answer: 'Dog',   opts: ['Dog', 'Cat', 'Pig', 'Duck', 'Cake'], voice: 'v-claw-q-8' },
  { kind: '英文词', prompt: '☀️ 太阳的英文是哪个？', answer: 'Sun',   opts: ['Sun', 'Moon', 'Star', 'Rain', 'Book'], voice: 'v-claw-q-9' },
  { kind: '英文词', prompt: '⭐ 星星的英文是哪个？', answer: 'Star',  opts: ['Star', 'Sun', 'Tree', 'Milk', 'Ball'], voice: 'v-claw-q-10' },
  { kind: '英文词', prompt: '🚗 汽车的英文是哪个？', answer: 'Car',   opts: ['Car', 'Bus', 'Bike', 'Boat', 'Pen'], voice: 'v-claw-q-11' },
  { kind: '英文词', prompt: '🐟 小鱼的英文是哪个？', answer: 'Fish',  opts: ['Fish', 'Bird', 'Duck', 'Bear', 'Frog'], voice: 'v-claw-q-16' },
  { kind: '英文词', prompt: '🐦 小鸟的英文是哪个？', answer: 'Bird',  opts: ['Bird', 'Fish', 'Ant', 'Bee', 'Cow'], voice: 'v-claw-q-17' },
  { kind: '英文词', prompt: '🥛 牛奶的英文是哪个？', answer: 'Milk',  opts: ['Milk', 'Cake', 'Egg', 'Tea', 'Rice'], voice: 'v-claw-q-18' },
  { kind: '英文词', prompt: '📖 故事书的英文是哪个？', answer: 'Book', opts: ['Book', 'Pen', 'Bag', 'Hat', 'Cup'], voice: 'v-claw-q-19' },
  // 趣味自然猜谜（4 题）
  { kind: '猜谜语', prompt: '🎋 爱吃竹子的黑白国宝是？', answer: '熊猫', opts: ['熊猫', '老虎', '小兔', '山羊', '狐狸'], voice: 'v-claw-q-20' },
  { kind: '猜谜语', prompt: '💦 长长鼻子会喷水的是？',   answer: '大象', opts: ['大象', '长颈鹿', '狮子', '斑马', '猴子'], voice: 'v-claw-q-21' },
  { kind: '猜谜语', prompt: '🐾 汪汪叫会看门的是？',     answer: '小狗', opts: ['小狗', '小猫', '小鸭', '青蛙', '松鼠'], voice: 'v-claw-q-22' },
  { kind: '猜谜语', prompt: '🥚 清晨喔喔叫会下蛋的是？', answer: '小鸡', opts: ['小鸡', '小鱼', '海豚', '企鹅', '考拉'], voice: 'v-claw-q-23' },
  // 扩充反义词（+8 → 共18题）
  { kind: '反义词', prompt: '「甜」的反义词是哪个？', answer: '苦', opts: ['苦', '酸', '辣', '咸', '香'], voice: 'v-claw-q-24' },
  { kind: '反义词', prompt: '「轻」的反义词是哪个？', answer: '重', opts: ['重', '大', '长', '高', '满'], voice: 'v-claw-q-25' },
  { kind: '反义词', prompt: '「远」的反义词是哪个？', answer: '近', opts: ['近', '短', '小', '低', '慢'], voice: 'v-claw-q-26' },
  { kind: '反义词', prompt: '「新」的反义词是哪个？', answer: '旧', opts: ['旧', '老', '坏', '暗', '冷'], voice: 'v-claw-q-27' },
  { kind: '反义词', prompt: '「笑」的反义词是哪个？', answer: '哭', opts: ['哭', '唱', '跳', '跑', '睡'], voice: 'v-claw-q-28' },
  { kind: '反义词', prompt: '「早」的反义词是哪个？', answer: '晚', opts: ['晚', '黑', '慢', '旧', '少'], voice: 'v-claw-q-29' },
  { kind: '反义词', prompt: '「干」的反义词是哪个？', answer: '湿', opts: ['湿', '冷', '冰', '凉', '软'], voice: 'v-claw-q-30' },
  { kind: '反义词', prompt: '「软」的反义词是哪个？', answer: '硬', opts: ['硬', '重', '粗', '圆', '紧'], voice: 'v-claw-q-31' },
  // 扩充启蒙英文词（+8 → 共18题）
  { kind: '英文词', prompt: '🌙 月亮的英文是哪个？', answer: 'Moon',   opts: ['Moon', 'Sun', 'Star', 'Sky', 'Wind'], voice: 'v-claw-q-32' },
  { kind: '英文词', prompt: '🌳 大树的英文是哪个？', answer: 'Tree',   opts: ['Tree', 'Leaf', 'Grass', 'Park', 'Hill'], voice: 'v-claw-q-33' },
  { kind: '英文词', prompt: '🎂 蛋糕的英文是哪个？', answer: 'Cake',   opts: ['Cake', 'Milk', 'Egg', 'Pear', 'Rice'], voice: 'v-claw-q-34' },
  { kind: '英文词', prompt: '🦆 小鸭的英文是哪个？', answer: 'Duck',   opts: ['Duck', 'Fish', 'Frog', 'Bear', 'Lion'], voice: 'v-claw-q-35' },
  { kind: '英文词', prompt: '🐷 小猪的英文是哪个？', answer: 'Pig',    opts: ['Pig', 'Cow', 'Dog', 'Cat', 'Fox'], voice: 'v-claw-q-36' },
  { kind: '英文词', prompt: '🐻 小熊的英文是哪个？', answer: 'Bear',   opts: ['Bear', 'Deer', 'Wolf', 'Goat', 'Seal'], voice: 'v-claw-q-37' },
  { kind: '英文词', prompt: '🌸 花朵的英文是哪个？', answer: 'Flower', opts: ['Flower', 'Tree', 'Rain', 'Snow', 'Cloud'], voice: 'v-claw-q-38' },
  { kind: '英文词', prompt: '⚽ 足球的英文是哪个？', answer: 'Ball',   opts: ['Ball', 'Boat', 'Bike', 'Book', 'Bell'], voice: 'v-claw-q-39' },
  // 扩充趣味自然猜谜（+8 → 共12题）
  { kind: '猜谜语', prompt: '🥕 红眼睛长耳朵爱吃胡萝卜？', answer: '小兔',   opts: ['小兔', '小猫', '松鼠', '小羊', '小熊'], voice: 'v-claw-q-40' },
  { kind: '猜谜语', prompt: '🌿 脖子最长爱吃高树叶？',     answer: '长颈鹿', opts: ['长颈鹿', '斑马', '大象', '骆驼', '袋鼠'], voice: 'v-claw-q-41' },
  { kind: '猜谜语', prompt: '🐢 背着硬壳慢慢爬的是？',     answer: '乌龟',   opts: ['乌龟', '螃蟹', '青蛙', '刺猬', '蜗牛'], voice: 'v-claw-q-42' },
  { kind: '猜谜语', prompt: '❄️ 黑白衣服不怕冷爱滑冰？',   answer: '企鹅',   opts: ['企鹅', '海豚', '白熊', '小鸭', '海狮'], voice: 'v-claw-q-43' },
  { kind: '猜谜语', prompt: '👑 头顶鬃毛的草原之王？',     answer: '狮子',   opts: ['狮子', '老虎', '狐狸', '大狼', '猎豹'], voice: 'v-claw-q-44' },
  { kind: '猜谜语', prompt: '🌙 晚上咕咕叫的大眼睛夜行侠？', answer: '猫头鹰', opts: ['猫头鹰', '鹦鹉', '老鹰', '燕子', '孔雀'], voice: 'v-claw-q-45' },
  { kind: '猜谜语', prompt: '🍌 爱吃香蕉树枝荡秋千？',     answer: '小猴',   opts: ['小猴', '考拉', '松鼠', '小熊', '小鹿'], voice: 'v-claw-q-46' },
  { kind: '猜谜语', prompt: '🍯 忙着采花蜜嗡嗡飞的是？',   answer: '蜜蜂',   opts: ['蜜蜂', '蝴蝶', '蜻蜓', '蚂蚁', '瓢虫'], voice: 'v-claw-q-47' },
];

function generateClawRound(idx = 0) {
  const q = CLAW_QUESTIONS[Math.abs(idx) % CLAW_QUESTIONS.length];
  const tags = [...q.opts].sort(() => Math.random() - 0.5);
  const dolls = CLAW_RARE_PETS.map((pet, i) => ({
    ...pet,
    tag: tags[i],
    correct: tags[i] === q.answer,
  }));
  return { cost: CLAW_COST, kind: q.kind, prompt: q.prompt, answer: q.answer, voice: q.voice, dolls };
}

// 🎀 小动物装扮帽店（12 款：3~30 元走真钱收银台，买后永久戴在宠物头上逛大岛/坐船/游泳！）
const PET_HATS = [
  { id: 'bow',       icon: '🎀', name: '蝴蝶结',     price: 300 },
  { id: 'top',       icon: '🎩', name: '魔术礼帽',   price: 300 },
  { id: 'glass',     icon: '🕶️', name: '酷炫墨镜',   price: 400 },
  { id: 'scarf',     icon: '🧣', name: '魔法围巾',   price: 500 },
  { id: 'grad',      icon: '🎓', name: '小博士帽',   price: 600 },
  { id: 'cape',      icon: '🦸', name: '超人披风',   price: 800 },
  { id: 'crown',     icon: '👑', name: '黄金小王冠', price: 1200 },
  { id: 'angel',     icon: '🪽', name: '彩虹天使翼', price: 1500 },
  { id: 'wizard',    icon: '🧙', name: '魔法星辰帽', price: 1800 },
  { id: 'astro',     icon: '🚀', name: '宇航员头盔', price: 2000 },
  { id: 'butterfly', icon: '🦋', name: '蝴蝶仙子翅', price: 2500 },
  { id: 'halo',      icon: '🌈', name: '彩虹幸运环', price: 3000 },
];

// 🌸 大岛 20 处可互动游玩场景设施（含 8 款 15~80 元大型梦想奇观，三岛均可自由重复摆放与互动！）
const PARK_DECORS = [
  { id: 'sunflowers', icon: '💐', name: '向日葵花圃',   price: 300,  x: 690,  y: 660,  desc: '点我招蝴蝶采花蜜，逗乐小动物' },
  { id: 'sakura',     icon: '🌸', name: '樱花飘瓣大道', price: 400,  x: 960,  y: 370,  desc: '点我吹起浪漫樱花花瓣雨' },
  { id: 'camp',       icon: '⛺', name: '彩灯露营帐篷', price: 500,  x: 420,  y: 930,  desc: '点我点燃暖暖篝火烤棉花糖' },
  { id: 'rainbow',    icon: '🌈', name: '梦幻彩虹拱门', price: 600,  x: 1100, y: 675,  desc: '点我降下幸运彩虹雨涨经验' },
  { id: 'carousel',   icon: '🎠', name: '旋转木马花灯', price: 800,  x: 1620, y: 780,  desc: '点我奏乐加速旋转载宠物兜风' },
  { id: 'balloon',    icon: '🎈', name: '飘浮热气球',   price: 1000, x: 1290, y: 465,  desc: '点我载着小动物腾空升上蓝天' },
  { id: 'slide',      icon: '🎢', name: '迷你彩虹滑梯', price: 400,  x: 785,  y: 945,  desc: '点我让小动物排排坐呼啸滑下' },
  { id: 'trampoline', icon: '🎪', name: '彩虹蹦蹦床',   price: 400,  x: 1280, y: 865,  desc: '点我周边小动物一起腾空翻跟头' },
  { id: 'duckboat',   icon: '🛶', name: '鸭子脚踏船',   price: 500,  x: 1500, y: 545,  desc: '点我开小黄鸭船在天鹅湖兜风' },
  { id: 'icecream',   icon: '🍦', name: '冰淇淋小推车', price: 500,  x: 1020, y: 940,  desc: '点我摇铃发甜筒喂饱宠物长大' },
  { id: 'fireworks',  icon: '🎆', name: '烟花发射台',   price: 600,  x: 1680, y: 470,  desc: '点我连放三朵绽放大烟花！' },
  { id: 'wishtree',   icon: '✨', name: '星空许愿树',   price: 800,  x: 560,  y: 495,  desc: '点我摇落发光金叶掉幸运零花钱' },
  // 🏰 8 款高阶大型梦想奇观（15元 ~ 80元，给爱攒钱的小朋友超爽大目标！）
  { id: 'stage',      icon: '🎸', name: '彩虹舞台音箱', price: 1500, x: 1320, y: 650,  desc: '点我奏响音乐派对音符漫天飞' },
  { id: 'mushroom',   icon: '🍄', name: '发光蘑菇屋',   price: 2000, x: 520,  y: 620,  desc: '点我点亮精灵蘑菇荧光泡泡' },
  { id: 'teahouse',   icon: '🍵', name: '樱花茶屋',     price: 2500, x: 2540, y: 1280, desc: '点我飘起茶香与樱花花瓣雨' },
  { id: 'goldfount',  icon: '⛲', name: '黄金许愿泉',   price: 3500, x: 1100, y: 410,  desc: '点我喷出金光水柱洒下幸运币' },
  { id: 'mechadino',  icon: '🦖', name: '机械恐龙雕像', price: 4000, x: 2710, y: 440,  desc: '点我霸气喷火闪光引全岛围观' },
  { id: 'castle',     icon: '🏰', name: '水晶梦幻城堡', price: 5000, x: 2630, y: 680,  desc: '点我响起王室礼乐绽放彩虹光' },
  { id: 'coaster',    icon: '🎢', name: '过山车乐园塔', price: 6000,  x: 740,  y: 520,  desc: '点我小车沿大回环极速俯冲！' },
  { id: 'rocket',     icon: '🚀', name: '太空火箭发射塔', price: 8000, x: 1680, y: 660,  desc: '点我倒数点火喷焰直冲云霄！' },
  { id: 'treehouse',  icon: '🌳', name: '精灵树屋',     price: 2800, x: 520,  y: 780,  desc: '点我摇响树屋风铃飘起萤火虫！' },
  // 🏛️ 6 档钞票传奇纪念碑（50 / 100 / 200 / 300 / 500 / 1000 元，精准对应真实纸币 · 豪华铭牌刻名 + 专属流光特效！）
  { id: 'monument_dragon', icon: '🐉', name: '翡翠飞龙浮空碑', plaque: '翡翠飞龙', price: 5000,   x: 760,  y: 560,  isMonument: true, billVal: 5000,  billCount: 1,  desc: '50元绿钞传奇！翡翠盘龙展翅吐灵气，常驻翠绿流光星芒' },
  { id: 'monument',        icon: '👑', name: '黄金坦克纪念碑', plaque: '黄金坦克', price: 10000,  x: 920,  y: 560,  isMonument: true, billVal: 10000, billCount: 1,  desc: '100元百元传奇！纯金英雄坦克加冕太阳圣光轮与闪耀金星' },
  { id: 'monument_lion',   icon: '🔥', name: '烈焰双翼狮碑',   plaque: '烈焰狮王', price: 20000,  x: 1080, y: 560,  isMonument: true, billVal: 10000, billCount: 2,  desc: '200元双红钞！烈焰金翼雄狮配双圣火炬，漫天火星飘扬' },
  { id: 'monument_mouse',  icon: '🐭', name: '黄金鼠王纪念碑', plaque: '黄金鼠王', price: 30000,  x: 790,  y: 695,  isMonument: true, billVal: 10000, billCount: 3,  desc: '300元招财神兽！皇冠金鼠抱发光金奶酪，金元宝绕身闪耀' },
  { id: 'monument_mecha',  icon: '⚡', name: '紫晶雷霆机甲碑', plaque: '雷霆机甲', price: 50000,  x: 950,  y: 695,  isMonument: true, billVal: 10000, billCount: 5,  desc: '500元五红钞！紫晶悬浮机甲双弧闪电，紫蓝电火花常驻' },
  { id: 'monument_galaxy', icon: '🌌', name: '银河宇宙神殿碑', plaque: '银河神殿', price: 100000, x: 1120, y: 695,  isMonument: true, billVal: 10000, billCount: 10, desc: '1000元十红钞终极奇观！星云双环行星轨道七彩极光圣柱' },
];

function isMonumentDecor(decorId) {
  return PARK_DECORS.some((d) => d.id === decorId && d.isMonument);
}

function getMonumentDecors() {
  return PARK_DECORS.filter((d) => d.isMonument);
}

// 🚂 全岛跨海观光小火车配置（15 元通车 + 每 15 元无限加挂车厢，每节载 2 只动物 + 3 款车头涂装！）
const TOUR_TRAIN_CONFIG = {
  unlockPrice: 1500,
  carPrice: 1500,
  locos: [
    { id: 'classic', icon: '🚂', name: '经典红蒸汽号', price: 0,    body: '#dc2626', trim: '#fde047' },
    { id: 'candy',   icon: '🍬', name: '糖果甜心号',   price: 2500, body: '#ec4899', trim: '#60efff' },
    { id: 'royal',   icon: '👑', name: '黄金皇家号',   price: 4000, body: '#f59e0b', trim: '#fffbeb' },
  ],
};

// 📸 照相馆明信片 3 套绘本边框
const POSTCARD_FRAMES = [
  { id: 'sunny',  icon: '☀️', name: '阳光绘本', bg: '#fffbeb', border: '#b45309', accent: '#f59e0b', ink: '#4f2a10' },
  { id: 'gold',   icon: '👑', name: '黄金传奇', bg: '#1e293b', border: '#facc15', accent: '#fde047', ink: '#fef08a' },
  { id: 'sakura', icon: '🌸', name: '樱花物语', bg: '#fff1f2', border: '#db2777', accent: '#f472b6', ink: '#831843' },
];

// 🪄 10 种全岛天气魔法棒（每次 4 元无限切换，三岛实时动态天气渲染！）
const WEATHER_WAND_PRICE = 400;
const PARK_WEATHERS = [
  { id: 'sunny',     icon: '☀️', name: '晴朗微风',   desc: '暖阳云朵轻飘过三岛' },
  { id: 'sakura',    icon: '🌸', name: '樱花飞舞',   desc: '粉色樱花瓣漫天飘落' },
  { id: 'snow',      icon: '❄️', name: '梦幻飘雪',   desc: '晶莹雪花飘满群岛' },
  { id: 'rain',      icon: '🌧️', name: '清凉细雨',   desc: '斜风细雨伴水波涟漪' },
  { id: 'rainbow',   icon: '🌈', name: '彩虹泡泡雨', desc: '七彩长虹 + 漂浮彩虹泡' },
  { id: 'firefly',   icon: '✨', name: '萤火虫星夜', desc: '暮色星夜 + 发光萤火虫' },
  { id: 'maple',     icon: '🍁', name: '金秋枫叶',   desc: '橘红秋叶随风旋舞' },
  { id: 'meteor',    icon: '🌠', name: '流星许愿夜', desc: '深蓝夜空 + 金色流星雨' },
  { id: 'butterfly', icon: '🦋', name: '蝴蝶花海风', desc: '彩蝶翩翩伴金色花粉' },
  { id: 'confetti',  icon: '🎊', name: '节日彩纸雨', desc: '漫天彩带与飘浮红灯笼' },
];

// ⚡ 坦克无限强化工坊（Lv.0 → Lv.1 → Lv.2 … 无上限阶梯涨价，配合敌军随关增压让升级真正救命！）
const TANK_UPGRADES = [
  { key: 'hp',    icon: '❤️', name: '装甲血量上限', basePrice: 500, desc: '每级最大血量 +15，续航更稳！' },
  { key: 'armor', icon: '🛡️', name: '复合防弹装甲', basePrice: 600, desc: '每级受到敌人伤害 -2，硬扛高关炮火！' },
  { key: 'speed', icon: '💨', name: '涡轮引擎提速', basePrice: 500, desc: '每级移速 +5%，灵巧躲避弹幕与迫击炮！' },
];

function tankUpgradeCost(key, currentLv = 0) {
  const spec = TANK_UPGRADES.find((u) => u.key === key) || TANK_UPGRADES[0];
  const lv = Math.max(0, Math.floor(Number(currentLv) || 0));
  return spec.basePrice * (lv + 1);
}

function playerMaxHp(upgrades = null) {
  const lv = Math.max(0, Math.floor(Number(upgrades?.hp) || 0));
  return 100 + lv * 15;
}

function playerArmorReduction(upgrades = null) {
  const lv = Math.max(0, Math.floor(Number(upgrades?.armor) || 0));
  return lv * 2;
}

function playerSpeedMult(upgrades = null) {
  const lv = Math.max(0, Math.floor(Number(upgrades?.speed) || 0));
  return 1 + Math.min(lv, 20) * 0.05;
}

// 敌军火力随关卡温和递增（每关 +1.5，前期友好不挫败、后期仍有升级血量/防弹的价值）
function enemyStageDamage(stageNum = 1, baseDmg = 11) {
  const n = Math.max(1, Math.floor(Number(stageNum) || 1));
  return Math.round(baseDmg + (n - 1) * 1.5);
}

// 🎉 乐园派对、黄金动物盲盒蛋与跨海游艇升级（9 款全岛惊喜派对 + 天气魔法棒 + 2 款游艇 = 12 张 3×4 齐平！）
const PARTY_SHOP_ITEMS = [
  { id: 'cake',       icon: '🎂', name: '豪华蛋糕派对',   price: 500,  desc: '请全岛小动物吃蛋糕，全员😋开心涨经验！' },
  { id: 'superfire',  icon: '🎆', name: '全岛超级烟花秀', price: 800,  desc: '全岛连放 10 朵巨型彩虹烟花，小动物欢呼！' },
  { id: 'goldegg',    icon: '🥚', name: '砸黄金盲盒蛋',   price: 1500, desc: '必出 1 只珍稀小动物，有机会直出 2~3 阶！' },
  { id: 'bubblefest', icon: '🫧', name: '彩虹泡泡狂欢节', price: 800,  desc: '满屏飘浮 16 颗巨型七彩泡泡，点破爆彩花！' },
  { id: 'balloons',   icon: '🎈', name: '热气球大巡游',   price: 1000, desc: '全岛升起 8 只五彩热气球，沿途撒星光彩纸！' },
  { id: 'rockfest',   icon: '🎸', name: '动物摇滚音乐节', price: 1200, desc: '奏响摇滚八连奏，全岛小动物跳舞欢呼涨经验！' },
  { id: 'airdrop',    icon: '🎁', name: '天空空投大礼包', price: 1500, desc: '天降 6 只降落伞礼物盒，砸出彩花与全员经验！' },
  { id: 'lanterns',   icon: '🏮', name: '海上许愿花灯会', price: 2000, desc: '三岛海面与天鹅湖飘满发光金色许愿莲花灯！' },
  { id: 'parade',     icon: '👑', name: '全岛皇室大巡游', price: 3000, desc: '凯旋交响礼乐 + 双层彩虹波，全员直升 2 点经验！' },
];

const FERRY_TIERS = [
  { tier: 0, icon: '⛵', name: '木帆小船',     price: 0,    cap: 3, dur: 2.1, desc: '原装双帆木船 · 一次载 3 只小动物' },
  { tier: 1, icon: '🚢', name: '黄金大帆船',   price: 2500, cap: 6, dur: 1.65, desc: '升级黄金船身 · 一次载 6 只小动物' },
  { tier: 2, icon: '🛥️', name: '彩虹豪华游艇', price: 5000, cap: 8, dur: 1.2, desc: '极速双尾浪游艇 · 一次载 8 只小动物！' },
];

// 🚗 跨海大桥汽车 3 档升级（主岛 ⇄ 东侧英语拼音岛，沿彩虹跨海大桥疾驰！）
const CAR_TIERS = [
  { tier: 0, icon: '🚗', name: '复古甲壳虫车',   price: 0,    cap: 3, dur: 2.15, desc: '经典小红汽车 · 一次载 3 只小动物过桥' },
  { tier: 1, icon: '🏎️', name: '黄金敞篷跑车',   price: 2500, cap: 6, dur: 1.5,  desc: '流线黄金超跑 · 一次载 6 只极速过桥！' },
  { tier: 2, icon: '🚌', name: '彩虹双层梦想巴士', price: 5000, cap: 9, dur: 1.15, desc: '双层敞篷彩虹巴士 · 一次载 9 只欢呼兜风！' },
];

// 🚁 跨海直升飞机 3 档升级（主岛南岸 H 停机坪 ⇄ 第四座独立空岛，直飞跨越海峡！）
const HELI_TIERS = [
  { tier: 0, icon: '🚁', name: '经典红白直升机', price: 0,    cap: 3,  dur: 2.25, desc: '原装螺旋桨直升机 · 一次载 3 只飞空岛' },
  { tier: 1, icon: '🚁', name: '黄金皇家直升机', price: 3000, cap: 6,  dur: 1.55, desc: '纯金涂装疾风桨 · 一次载 6 只金光飞跃！' },
  { tier: 2, icon: '🛸', name: '银河星际飞碟舰', price: 6000, cap: 10, dur: 1.15, desc: '七彩极光星际飞碟 · 一次载 10 只瞬飞空岛！' },
];

function rollGoldenEggPet() {
  const rare = [
    ...CLAW_RARE_PETS,
    { icon: '🐲', name: '小龙' }, { icon: '🐘', name: '小象' }, { icon: '🦉', name: '猫头鹰' }, { icon: '🦌', name: '梅花鹿' },
    { icon: '🐭', name: '黄金小鼠' }, { icon: '🐑', name: '绵绵小羊' }, { icon: '🐢', name: '慢吞小龟' },
  ];
  const picked = rare[Math.floor(Math.random() * rare.length)] || CLAW_RARE_PETS[0];
  const r = Math.random();
  const lv = r < 0.15 ? 3 : r < 0.55 ? 2 : 1;
  return { icon: picked.icon, name: picked.name, lv, exp: 0 };
}

// 🧱 自由沙盒装扮纯规则：兼容老存档、允许同款重复摆放、支持自选位置校验与半价拆除回收！
function normalizePlacedDecors(placedDecors, legacyIds = []) {
  if (Array.isArray(placedDecors)) {
    return placedDecors
      .filter((it) => it && PARK_DECORS.some((d) => d.id === it.id))
      .map((it, idx) => {
        const meta = PARK_DECORS.find((d) => d.id === it.id);
        return {
          uid: it.uid || `dec_${idx}_${it.id}`,
          id: it.id,
          x: Number.isFinite(Number(it.x)) ? Math.round(Number(it.x)) : meta.x,
          y: Number.isFinite(Number(it.y)) ? Math.round(Number(it.y)) : meta.y,
        };
      });
  }
  const out = [];
  for (const id of (Array.isArray(legacyIds) ? legacyIds : [])) {
    const meta = PARK_DECORS.find((d) => d.id === id);
    if (meta) out.push({ uid: `legacy_${id}`, id: meta.id, x: meta.x, y: meta.y });
  }
  return out;
}

function decorRefundAmount(decorId) {
  const meta = PARK_DECORS.find((d) => d.id === decorId);
  if (!meta) return 0;
  return Math.max(10, Math.floor(meta.price / 2));
}

function isValidDecorSpot(decorId, x, y, buildings = BASE_BUILDINGS, props = []) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const inLake = Math.pow((x - 1480) / 165, 2) + Math.pow((y - 560) / 102, 2) <= 1;
  if (decorId === 'duckboat') return inLake;
  if (inLake) return false;
  // 四岛连海群岛（3200×2260）：主岛、东侧糖果拼音岛、东南竹林古诗岛、正南独立纯空梦想岛，禁止摆在海峡水面！
  const onMain = x >= 230 && x <= 1970 && y >= 170 && y <= 1110;
  const onEast = Math.pow((x - 2650) / 370, 2) + Math.pow((y - 560) / 295, 2) <= 1;
  const onPoem = Math.pow((x - 2640) / 345, 2) + Math.pow((y - 1210) / 215, 2) <= 1;
  const onSky  = Math.pow((x - 1100) / 760, 2) + Math.pow((y - 1810) / 275, 2) <= 1;
  if (!onMain && !onEast && !onPoem && !onSky) return false;
  // 留出正南空岛北岸直升机 H 停机坪（1100, 1565）与西北角英语口语剧场（555, 1745）安全区
  if (Math.hypot(x - 1100, y - 1565) < 76 || Math.hypot(x - 1100, y - 1110) < 76 || Math.hypot(x - 555, y - 1745) < 88) return false;
  for (const b of (buildings || [])) {
    if (Math.hypot(x - b.x, y - b.y) < 76) return false;
  }
  for (const pr of (props || [])) {
    if (Math.hypot(x - pr.x, y - pr.y) < 66) return false;
  }
  return true;
}

// 📍 买完装饰自动寻找安全无遮挡空地（按默认点向外螺旋避让建筑、湖面与已有装饰，确保付款瞬间落盘绝不丢货！）
function findSafeDecorSpot(decorId, existingDecors = [], buildings = BASE_BUILDINGS, props = []) {
  const def = PARK_DECORS.find((d) => d.id === decorId);
  const occupied = (existingDecors || []).filter((it) => it && Number.isFinite(it.x) && Number.isFinite(it.y));
  const minGap = decorId === 'duckboat' ? 58 : 82;
  const freeFromOthers = (x, y) => occupied.every((it) => Math.hypot(x - it.x, y - it.y) >= minGap);

  if (decorId === 'duckboat') {
    const lakeBases = [[1480, 560], [1410, 545], [1545, 575], [1465, 515], [1510, 600]];
    for (const [lx, ly] of lakeBases) {
      if (isValidDecorSpot('duckboat', lx, ly, buildings, props) && freeFromOthers(lx, ly)) return { x: lx, y: ly };
    }
    return { x: 1480, y: 560 };
  }

  const baseX = def?.x || 1100;
  const baseY = def?.y || 660;
  const radii = [0, 88, 155, 225, 305, 395, 490];
  for (const r of radii) {
    const steps = r === 0 ? 1 : 12;
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      const cx = Math.round(baseX + Math.cos(a) * r);
      const cy = Math.round(baseY + Math.sin(a) * r);
      if (isValidDecorSpot(decorId, cx, cy, buildings, props) && freeFromOthers(cx, cy)) {
        return { x: cx, y: cy };
      }
    }
  }
  const backups = [
    [980, 640], [1220, 640], [820, 620], [1620, 740], [660, 720],
    [2640, 540], [2560, 680], [2540, 1220], [2780, 1180],
    [820, 1780], [1100, 1810], [1380, 1780], [640, 1820], [1560, 1820],
  ];
  for (const [bx, by] of backups) {
    if (isValidDecorSpot(decorId, bx, by, buildings, props) && freeFromOthers(bx, by)) return { x: bx, y: by };
  }
  return { x: 1020, y: 660 };
}

// 🏦 金币银行：小猪存钱罐 20% 成长利息（按 1 元向上取整，直观演示“钱生钱”）
function calcBankInterest(principalFen) {
  const p = Math.max(0, Math.round(Number(principalFen) || 0));
  if (p <= 0) return 0;
  return Math.max(100, Math.ceil((p * 0.2) / 100) * 100);
}

function accrueBankOnStageClear(bank) {
  const cur = {
    principal: Math.max(0, Math.round(Number(bank?.principal) || 0)),
    interest: Math.max(0, Math.round(Number(bank?.interest) || 0)),
  };
  const gained = calcBankInterest(cur.principal);
  cur.interest += gained;
  return { bank: cur, gained };
}

// 🌱 魔法温室：16 种科普植物（8 种厘米花草 + 8 种米级参天大树！支持厘米 cm 与 米 m 双刻度测高仪！）
const GREENHOUSE_PLANTS = [
  { id: 'sunflower',  voice: 'v-plant-q-sunflower',  icon: '🌻', sprout: '🌱', bud: '🌿', name: '向日葵',     unit: 'cm', careQ: '向日葵最喜欢什么？',   good: '☀️ 多晒太阳',   bad: '🧊 放进冰箱', heights: [6, 14],  starter: true,  fact: '向日葵的花盘会跟着太阳转方向' },
  { id: 'berry',      voice: 'v-plant-q-berry',      icon: '🍓', sprout: '🌱', bud: '🪴', name: '草莓树',     unit: 'cm', careQ: '草莓苗口渴了怎么办？', good: '💧 浇点清水',   bad: '🥤 倒冰可乐', heights: [5, 12],  starter: true,  fact: '草莓表面小芝麻其实是真正的果实' },
  { id: 'tulip',      voice: 'v-plant-q-tulip',      icon: '🌷', sprout: '🌱', bud: '🌿', name: '彩虹郁金香', unit: 'cm', careQ: '郁金香需要什么营养？', good: '🪴 松土施肥',   bad: '🪨 压大石头', heights: [7, 16],  starter: true,  fact: '郁金香花瓣晚上会轻轻合拢睡觉' },
  { id: 'cactus',     voice: 'v-plant-q-cactus',     icon: '🌵', sprout: '🌱', bud: '🌵', name: '沙漠仙人掌', unit: 'cm', careQ: '仙人掌怎么照顾才对？', good: '☀️ 少水多晒',   bad: '🌊 天天泡水', heights: [4, 11],  starter: true,  fact: '仙人掌的尖刺是为了减少水分蒸发' },
  { id: 'pumpkin',    voice: 'v-plant-q-pumpkin',    icon: '🎃', sprout: '🌱', bud: '🌿', name: '黄金大南瓜', unit: 'cm', careQ: '大南瓜爬藤需要什么？', good: '☀️ 充足阳光',   bad: '❄️ 盖上冰雪', heights: [8, 17],  starter: false, fact: '南瓜藤能沿着地面爬出好几米远' },
  { id: 'mushroom',   voice: 'v-plant-q-mushroom',   icon: '🍄', sprout: '🌱', bud: '🍄', name: '荧光小蘑菇', unit: 'cm', careQ: '小蘑菇最爱哪里？',   good: '🌧️ 湿润树荫',  bad: '🔥 烈日暴晒', heights: [4, 9],   starter: false, fact: '蘑菇不是植物，而是神奇的真菌王国' },
  { id: 'melon',      voice: 'v-plant-q-melon',      icon: '🍉', sprout: '🌱', bud: '🌿', name: '夏日冰西瓜', unit: 'cm', careQ: '西瓜变甜需要什么？', good: '☀️ 白天晒太阳', bad: '🌑 关进黑屋', heights: [7, 15],  starter: false, fact: '西瓜里超过 90% 都是解渴的水分' },
  { id: 'lotus',      voice: 'v-plant-q-lotus',      icon: '🪷', sprout: '🌱', bud: '🌿', name: '荷塘睡莲',   unit: 'cm', careQ: '小睡莲长在哪里？',   good: '💧 清澈池水',   bad: '🏜️ 干燥沙堆', heights: [6, 13],  starter: false, fact: '荷叶表面有微小蜡质，水珠会滚来滚去' },
  // 🌳 8 种参天大树与巨型植物（单位：米 m！让小朋友同步认识 1米 = 100厘米！）
  { id: 'ginkgo',     voice: 'v-plant-q-ginkgo',     icon: '🍂', sprout: '🌱', bud: '🪴', name: '金秋银杏树', unit: 'm',  careQ: '金秋银杏树的扇形叶子在秋天会变成什么颜色？', good: '💛 闪亮金黄色', bad: '💜 深紫色',   heights: [2, 4],   starter: true,  fact: '银杏树是亿年前的活化石，秋天满树金黄扇叶' },
  { id: 'coconut',    voice: 'v-plant-q-coconut',    icon: '🌴', sprout: '🌱', bud: '🌿', name: '热带椰子树', unit: 'm',  careQ: '热带椰子树最喜欢长在哪里？',                 good: '🏖️ 阳光海滩边', bad: '❄️ 冰雪山顶', heights: [3, 7],   starter: true,  fact: '椰子壳能漂在海面上旅行几百公里去生根发芽' },
  { id: 'pine',       voice: 'v-plant-q-pine',       icon: '🌲', sprout: '🌱', bud: '🌲', name: '参天雪松树', unit: 'm',  careQ: '参天雪松树冬天叶子会掉光吗？',               good: '🌲 四季常青不掉', bad: '🍂 冬天全掉光', heights: [4, 10], starter: true,  fact: '松树的针形叶不怕严寒，整个冬天都绿油油的' },
  { id: 'orange',     voice: 'v-plant-q-orange',     icon: '🍊', sprout: '🌱', bud: '🌿', name: '黄金桔子树', unit: 'm',  careQ: '黄金桔子树要结出甜橘子需要什么？',           good: '☀️ 阳光和蜜蜂授粉', bad: '🌑 盖黑布不见光', heights: [1, 3], starter: true, fact: '桔子花香香的，蜜蜂帮它授粉后就会结出大甜橘' },
  { id: 'cherrytree', voice: 'v-plant-q-cherrytree', icon: '🌸', sprout: '🌱', bud: '🌿', name: '千年巨樱树', unit: 'm',  careQ: '千年巨樱树什么时候开满粉色花朵？',           good: '🌸 温暖的春天', bad: '❄️ 冰冷的寒冬', heights: [4, 8],   starter: false, fact: '春天樱花先开花后长叶，风一吹就下起粉色花雨' },
  { id: 'bamboo',     voice: 'v-plant-q-bamboo',     icon: '🎋', sprout: '🌱', bud: '🎋', name: '翡翠大竹林', unit: 'm',  careQ: '翡翠大竹林长得飞快，最需要什么营养？',       good: '🌧️ 春雨和肥沃土', bad: '🪨 全是碎石块', heights: [5, 12], starter: false, fact: '竹子是长最快的植物之一，春雨后一天能窜高 1 米' },
  { id: 'baobab',     voice: 'v-plant-q-baobab',     icon: '🌳', sprout: '🌱', bud: '🪴', name: '非洲猴面包树', unit: 'm', careQ: '非洲猴面包树粗壮的树干里藏着什么秘密？',     good: '💧 能储存海量淡水', bad: '🍬 全是棉花糖', heights: [6, 15], starter: false, fact: '猴面包树像天然大水塔，雨季时粗树干能存上万升水' },
  { id: 'redwood',    voice: 'v-plant-q-redwood',    icon: '🌲', sprout: '🌱', bud: '🌲', name: '彩虹参天巨杉', unit: 'm', careQ: '彩虹参天巨杉最高能长到多少米？',             good: '🏔️ 高过几十层大楼', bad: '📏 只有一本书高', heights: [8, 18], starter: false, fact: '世界最高的红杉树超过 100 米，比三十层楼还要高' },
];

// 💎 8 种自然科普宝石矿石收藏馆（战场击破敌车/Boss 随机掉落搜藏，未来可围绕硬度/颜色/对称拓展玩法）
const GEM_CATALOG = [
  { id: 'ruby',     icon: '♦️',  badge: '🔴', name: '红宝石', hardness: 9,  color: '#ef4444', fact: '硬度高达 9，因含铬元素闪耀火焰红' },
  { id: 'sapphire', icon: '🔷',  badge: '🔵', name: '蓝宝石', hardness: 9,  color: '#2563eb', fact: '和红宝石是一对亲兄弟，都属于刚玉家族' },
  { id: 'emerald',  icon: '💚',  badge: '🟢', name: '祖母绿', hardness: 8,  color: '#16a34a', fact: '古人称它为“绿宝石之王”，像春天的森林' },
  { id: 'amethyst', icon: '🔮',  badge: '🟣', name: '紫水晶', hardness: 7,  color: '#9333ea', fact: '水晶家族里的紫色精灵，常长成六棱柱' },
  { id: 'citrine',  icon: '🔶',  badge: '🟡', name: '黄水晶', hardness: 7,  color: '#eab308', fact: '像把温暖的阳光装进了透明石头里' },
  { id: 'diamond',  icon: '💎',  badge: '⚪', name: '金刚钻石', hardness: 10, color: '#38bdf8', fact: '硬度满分 10！自然界最坚硬的透明宝石' },
  { id: 'amber',    icon: '🟠',  badge: '🟠', name: '松脂琥珀', hardness: 2,  color: '#d97706', fact: '远古松树树脂变成的化石，有时藏着小昆虫' },
  { id: 'rose',     icon: '🩷',  badge: '🩷', name: '粉红晶石', hardness: 7,  color: '#ec4899', fact: '带着柔和樱花粉色的温柔石英晶体' },
];

function generateRulerQuestion(targetVal, unit = 'cm') {
  const cm = Math.max(2, Math.min(19, Math.round(targetVal || 10)));
  const step = unit === 'm' && cm <= 5 ? 1 : 2;
  const alt1 = cm > step + 1 ? cm - step : cm + step + 1;
  const alt2 = cm < 19 - step ? cm + step : cm - step - 1;
  const choices = [cm, alt1, alt2].sort(() => Math.random() - 0.5);
  return { cm, val: cm, unit, unitLabel: unit === 'm' ? '米' : '厘米', choices };
}

// 🐾 小动物活态互动心愿池（仅抽取当前大岛已建成或自带设施可满足的心愿，永不卡关）
const ANIMAL_WISHES = [
  { id: 'swim',       icon: '🏊', label: '想去天鹅湖游泳' },
  { id: 'beach',      icon: '🏖️', label: '想去西南沙滩晒太阳' },
  { id: 'feed',       icon: '🧺', label: '肚子饿啦想分零食' },
  { id: 'bubble',     icon: '🫧', label: '想去喷泉戳泡泡' },
  { id: 'sort',       icon: '🚂', label: '想坐码头分类火车' },
  { id: 'wheel',      icon: '🎡', label: '想坐摩天轮兜风', needHome: 1 },
  { id: 'greenhouse', icon: '🌱', label: '想去温室种花量尺', needHome: 4 },
  { id: 'clock',      icon: '🕰️', label: '怕错过钟楼小火车', needHome: 6 },
  { id: 'pattern',    icon: '🔭', label: '想去天文台看星星', needHome: 7 },
  { id: 'music',      icon: '🎼', label: '想去音乐厅弹木琴', needHome: 8 },
];

function pickAnimalWish(builtHomes = []) {
  const homes = Array.isArray(builtHomes) ? builtHomes : [];
  const pool = ANIMAL_WISHES.filter((w) => w.needHome === undefined || homes.includes(w.needHome));
  return pool[Math.floor(Math.random() * pool.length)] || ANIMAL_WISHES[0];
}

function completeAnimalWish(animal, wishId, actionId) {
  const matched = Boolean(wishId && wishId === actionId);
  const grown = growAnimal(animal, matched ? 2 : 1);
  return {
    fulfilled: matched,
    animal: grown.animal,
    leveledUp: grown.leveledUp,
    bonusCash: matched ? 30 : 0,
  };
}

// 每小波清完按表盘剩余倒计时发额外「⚡ 速通真钱奖」（适配 100s 起倒计时）
function waveTimeBonus(remainingSec) {
  const s = Math.max(0, Math.floor(Number(remainingSec) || 0));
  if (s >= 70) return { cash: 100, label: '⚡ 闪电速通奖' };
  if (s >= 50) return { cash: 50,  label: '🚀 神速通关奖' };
  if (s >= 30) return { cash: 30,  label: '⏱️ 时间奖励' };
  if (s >= 10) return { cash: 10,  label: '⏱️ 时间奖励' };
  return { cash: 0, label: '' };
}

// 🎲 洗牌袋真随机抽题器（整池打乱不连出重复，抽完自动重新洗牌，永不暴露固定顺序或总数）
function createShufflePicker() {
  const bags = {};
  const last = {};
  return function next(key, len) {
    if (len <= 1) return 0;
    if (!bags[key] || !bags[key].length) {
      const arr = Array.from({ length: len }, (_, i) => i);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      if (arr[arr.length - 1] === last[key] && arr.length > 1) {
        [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
      }
      bags[key] = arr;
    }
    const picked = bags[key].pop();
    last[key] = picked;
    return picked;
  };
}

// 🕰️ 魔法钟楼：认时钟小火车（48 题全时段每 5 分钟覆盖）
const CLOCK_PRESETS = [
  { h: 1, m: 0 },  { h: 2, m: 0 },  { h: 3, m: 0 },  { h: 4, m: 0 },
  { h: 5, m: 0 },  { h: 6, m: 0 },  { h: 7, m: 0 },  { h: 8, m: 0 },
  { h: 9, m: 0 },  { h: 10, m: 0 }, { h: 11, m: 0 }, { h: 12, m: 0 },
  { h: 1, m: 30 }, { h: 2, m: 30 }, { h: 3, m: 30 }, { h: 4, m: 30 },
  { h: 5, m: 30 }, { h: 6, m: 30 }, { h: 7, m: 30 }, { h: 8, m: 30 },
  { h: 9, m: 30 }, { h: 10, m: 30 },{ h: 11, m: 30 },{ h: 12, m: 30 },
  { h: 1, m: 15 }, { h: 3, m: 15 }, { h: 5, m: 15 }, { h: 7, m: 15 },
  { h: 9, m: 15 }, { h: 11, m: 15 },{ h: 2, m: 45 }, { h: 4, m: 45 },
  { h: 6, m: 45 }, { h: 8, m: 45 }, { h: 10, m: 45 },{ h: 12, m: 45 },
  { h: 1, m: 5 },  { h: 2, m: 10 }, { h: 3, m: 20 }, { h: 4, m: 25 },
  { h: 5, m: 35 }, { h: 6, m: 40 }, { h: 7, m: 50 }, { h: 8, m: 55 },
  { h: 9, m: 10 }, { h: 10, m: 20 },{ h: 11, m: 40 },{ h: 12, m: 50 },
];

function formatClockLabel(h, m) {
  const mm = String(m).padStart(2, '0');
  const cn = m === 0 ? `${h}点整` : m === 30 ? `${h}点半` : `${h}点${m}分`;
  return { digital: `${h}:${mm}`, cn };
}

function generateClockRound(idx = 0) {
  const target = CLOCK_PRESETS[Math.abs(idx) % CLOCK_PRESETS.length];
  const answer = formatClockLabel(target.h, target.m);
  const alt1H = (target.h % 12) + 1;
  const alt2M = target.m === 0 ? 30 : target.m === 30 ? 0 : (target.m + 15) % 60;
  const opts = [
    { ...answer, correct: true },
    { ...formatClockLabel(alt1H, target.m), correct: false },
    { ...formatClockLabel(target.h, alt2M), correct: false },
  ];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { h: target.h, m: target.m, answer: answer.digital, options: opts, reward: 200 };
}

function checkClockChoice(round, digital) {
  return Boolean(round && round.answer === digital);
}

// 🔭 星空天文台：24 题 8 大思维找规律密码（交替/AAB/ABC/递增/倒数/递增差值/顺逆旋转/数量阶梯/镜像对称）
const PATTERN_BANK = [
  // 1. AB 交替
  { seq: ['🔺', '⭕', '🔺', '⭕'], answer: '🔺', choices: ['🔺', '⭕', '⭐'], hint: '三角形、圆形交替出现' },
  { seq: ['☀️', '🌙', '☀️', '🌙'], answer: '☀️', choices: ['☀️', '🌙', '☁️'], hint: '太阳、月亮轮流值班' },
  { seq: ['🌸', '🍃', '🌸', '🍃'], answer: '🌸', choices: ['🌸', '🍃', '🌻'], hint: '樱花、绿叶一前一后交替' },
  // 2. AAB / ABB 节奏循环
  { seq: ['🍎', '🍎', '🍌', '🍎', '🍎'], answer: '🍌', choices: ['🍎', '🍌', '🍓'], hint: '两个苹果配一根香蕉（AAB）' },
  { seq: ['⭐', '🌙', '🌙', '⭐', '🌙'], answer: '🌙', choices: ['⭐', '🌙', '☀️'], hint: '一颗星配两个月亮（ABB）' },
  { seq: ['🐸', '🐸', '🦆', '🐸', '🐸'], answer: '🦆', choices: ['🐸', '🦆', '🐟'], hint: '两只青蛙配一只小鸭（AAB）' },
  // 3. ABC 三元循环
  { seq: ['🐶', '🐱', '🐰', '🐶', '🐱'], answer: '🐰', choices: ['🐶', '🐱', '🐰'], hint: '小狗、小猫、小兔三人组循环' },
  { seq: ['🔴', '🟡', '🔵', '🔴', '🟡'], answer: '🔵', choices: ['🔴', '🟡', '🔵'], hint: '红、黄、蓝三色灯循环' },
  { seq: ['🚗', '🚌', '🚲', '🚗', '🚌'], answer: '🚲', choices: ['🚗', '🚌', '🚲'], hint: '小汽车、巴士、自行车三人循环' },
  // 4. 递增跳数（+2 / +3 / +5 / +10）
  { seq: ['2', '4', '6', '8'], answer: '10', choices: ['9', '10', '12'], hint: '每次加 2 的双数阶梯' },
  { seq: ['1', '3', '5', '7'], answer: '9', choices: ['8', '9', '11'], hint: '每次加 2 的单数阶梯' },
  { seq: ['3', '6', '9', '12'], answer: '15', choices: ['14', '15', '18'], hint: '三个三个往后数（+3）' },
  { seq: ['5', '10', '15', '20'], answer: '25', choices: ['22', '25', '30'], hint: '五个五个往后数（+5）' },
  { seq: ['10', '20', '30', '40'], answer: '50', choices: ['45', '50', '60'], hint: '十个十个往后数（+10）' },
  // 5. 倒数递减（-2 / -3）
  { seq: ['10', '8', '6', '4'], answer: '2', choices: ['1', '2', '3'], hint: '每次减 2 的双数倒计时' },
  { seq: ['15', '12', '9', '6'], answer: '3', choices: ['2', '3', '4'], hint: '每次减 3 往回倒数' },
  { seq: ['20', '18', '16', '14'], answer: '12', choices: ['10', '12', '13'], hint: '从 20 开始每次减 2' },
  // 6. 递增差值（+1, +2, +3, +4）
  { seq: ['1', '2', '4', '7'], answer: '11', choices: ['10', '11', '12'], hint: '差值越来越大：+1、+2、+3、+4' },
  { seq: ['2', '3', '5', '8'], answer: '12', choices: ['11', '12', '13'], hint: '差值每次多 1：+1、+2、+3、+4' },
  // 7. 方向顺时针/逆时针旋转
  { seq: ['⬆️', '➡️', '⬇️', '⬅️'], answer: '⬆️', choices: ['⬆️', '➡️', '⬇️'], hint: '箭头顺时针转完一圈回到向上' },
  { seq: ['⬆️', '⬅️', '⬇️', '➡️'], answer: '⬆️', choices: ['⬆️', '⬅️', '⬇️'], hint: '箭头逆时针转完一圈回到向上' },
  // 8. 成长/数量阶梯 & 镜像回文对称
  { seq: ['🌱', '🌿', '🌳', '🌱', '🌿'], answer: '🌳', choices: ['🌱', '🌿', '🌳'], hint: '小芽、嫩枝、大树成长循环' },
  { seq: ['●', '●●', '●●●'], answer: '●●●●', choices: ['●●', '●●●', '●●●●'], hint: '圆点每次多 1 颗（1、2、3、4）' },
  { seq: ['🔴', '🟡', '🔵', '🟡'], answer: '🔴', choices: ['🔴', '🟡', '🔵'], hint: '左右照镜子一样的回文对称' },
  // 扩充 24 题（共 48 题：双层交替/加倍减半/字母序/数量递减/四季轮转/乐器几何组合）
  { seq: ['🍓', '🍇', '🍓', '🍇'], answer: '🍓', choices: ['🍓', '🍇', '🍊'], hint: '草莓和葡萄交替排列' },
  { seq: ['🐟', '🐙', '🐟', '🐙'], answer: '🐟', choices: ['🐟', '🐙', '🐳'], hint: '小鱼和章鱼一前一后' },
  { seq: ['💙', '💚', '💙', '💚'], answer: '💙', choices: ['💙', '💚', '💛'], hint: '蓝心、绿心交替出现' },
  { seq: ['🍪', '🍪', '🥛', '🍪', '🍪'], answer: '🥛', choices: ['🍪', '🥛', '🍩'], hint: '两块饼干配一杯牛奶（AAB）' },
  { seq: ['🚗', '🚒', '🚒', '🚗', '🚒'], answer: '🚒', choices: ['🚗', '🚒', '🚌'], hint: '一辆小车配两辆消防车（ABB）' },
  { seq: ['🦋', '🐝', '🐞', '🦋', '🐝'], answer: '🐞', choices: ['🦋', '🐝', '🐞'], hint: '蝴蝶、蜜蜂、瓢虫三虫循环' },
  { seq: ['🌸', '☀️', '🍁', '❄️', '🌸'], answer: '☀️', choices: ['☀️', '🍁', '❄️'], hint: '春夏秋冬四季轮流转' },
  { seq: ['🔺', '🟦', '⭐', '🔺', '🟦'], answer: '⭐', choices: ['🔺', '🟦', '⭐'], hint: '三角、方框、星星三图循环' },
  { seq: ['4', '8', '12', '16'], answer: '20', choices: ['18', '20', '24'], hint: '每次加 4（4的倍数）' },
  { seq: ['6', '12', '18', '24'], answer: '30', choices: ['28', '30', '32'], hint: '每次加 6 往后数' },
  { seq: ['1', '2', '4', '8'], answer: '16', choices: ['12', '16', '14'], hint: '每次翻一倍（×2）' },
  { seq: ['32', '16', '8', '4'], answer: '2', choices: ['1', '2', '3'], hint: '每次减一半（÷2）' },
  { seq: ['25', '20', '15', '10'], answer: '5', choices: ['4', '5', '8'], hint: '每次减 5 倒数' },
  { seq: ['50', '40', '30', '20'], answer: '10', choices: ['5', '10', '15'], hint: '十个十个往回倒数' },
  { seq: ['11', '22', '33', '44'], answer: '55', choices: ['50', '55', '66'], hint: '叠数阶梯：每次加 11' },
  { seq: ['1', '4', '7', '10'], answer: '13', choices: ['12', '13', '14'], hint: '从 1 开始每次加 3' },
  { seq: ['2', '5', '8', '11'], answer: '14', choices: ['13', '14', '15'], hint: '从 2 开始每次加 3' },
  { seq: ['A', 'B', 'C', 'D'], answer: 'E', choices: ['E', 'F', 'G'], hint: '英文字母表按顺序往后排' },
  { seq: ['A', 'B', 'A', 'B'], answer: 'A', choices: ['A', 'B', 'C'], hint: '字母 A、B 轮流站队' },
  { seq: ['1', '2', '3', '2'], answer: '1', choices: ['1', '2', '3'], hint: '数字山坡对称：1-2-3-2-1' },
  { seq: ['⭐', '⭐⭐', '⭐⭐⭐'], answer: '⭐⭐⭐⭐', choices: ['⭐⭐', '⭐⭐⭐', '⭐⭐⭐⭐'], hint: '星星每次多 1 颗' },
  { seq: ['●●●●', '●●●', '●●'], answer: '●', choices: ['●', '●●', '●●●'], hint: '圆点每次少 1 颗（4、3、2、1）' },
  { seq: ['🌕', '🌗', '🌑', '🌓'], answer: '🌕', choices: ['🌕', '🌑', '🌓'], hint: '月亮阴晴圆缺一圈又变圆' },
  { seq: ['1', '1', '2', '3', '5'], answer: '8', choices: ['7', '8', '9'], hint: '前两个数相加等于后一个（3+5=8）' },
];

function generatePatternRound(idx = 0) {
  const p = PATTERN_BANK[Math.abs(idx) % PATTERN_BANK.length];
  const choices = [...p.choices].sort(() => Math.random() - 0.5);
  return { seq: p.seq, answer: p.answer, choices, hint: p.hint, reward: 250 };
}

function checkPatternChoice(round, pick) {
  return Boolean(round && round.answer === pick);
}

// 🎼 彩虹音乐厅：6 键彩虹木琴听觉记忆秀
const MUSIC_NOTES = [
  { id: 0, num: '1', solfege: 'Do', freq: 523.25, col: '#ef4444' },
  { id: 1, num: '2', solfege: 'Re', freq: 587.33, col: '#f97316' },
  { id: 2, num: '3', solfege: 'Mi', freq: 659.25, col: '#eab308' },
  { id: 3, num: '4', solfege: 'Fa', freq: 698.46, col: '#22c55e' },
  { id: 4, num: '5', solfege: 'Sol', freq: 783.99, col: '#38bdf8' },
  { id: 5, num: '6', solfege: 'La', freq: 880.00, col: '#a855f7' },
];

const MUSIC_MELODIES = [
  { title: '小星星（前奏）',     notes: [0, 0, 4, 4, 5, 5] },
  { title: '两只老虎',           notes: [0, 1, 2, 0] },
  { title: '玛丽有只小羊羔',     notes: [2, 1, 0, 1, 2, 2] },
  { title: '欢乐颂',             notes: [2, 2, 3, 4, 4, 3] },
  { title: '伦敦桥',             notes: [4, 5, 4, 3, 2, 3] },
  { title: '粉刷匠',             notes: [4, 2, 4, 2, 4, 2] },
  { title: '上学歌',             notes: [0, 1, 2, 0, 4] },
  { title: '拔萝卜',             notes: [2, 2, 2, 0, 4] },
  { title: '小燕子',             notes: [2, 4, 5, 4, 2] },
  { title: '铃儿响叮当',         notes: [2, 2, 2, 2, 4, 0] },
  { title: '数鸭子',             notes: [4, 2, 4, 2, 1, 0] },
  { title: '洋娃娃和小熊跳舞',   notes: [0, 1, 2, 3, 4, 2] },
  { title: '小毛驴',             notes: [0, 0, 0, 2, 4, 4] },
  { title: '卖报歌',             notes: [2, 2, 2, 1, 0, 2] },
  { title: '彩虹爬楼梯',         notes: [0, 1, 2, 3, 4, 5] },
  { title: '小星星（尾声）',     notes: [3, 3, 2, 2, 1, 1] },
  // 扩充 16 首（共 32 首不重复经典旋律）
  { title: '划小船',             notes: [0, 0, 0, 1, 2] },
  { title: '找朋友',             notes: [4, 5, 4, 2, 4, 2] },
  { title: '丢手绢',             notes: [2, 2, 4, 5, 4, 2] },
  { title: '幸福拍手歌',         notes: [4, 4, 5, 5, 4, 2] },
  { title: '小红帽',             notes: [0, 1, 2, 3, 4, 4] },
  { title: '世上只有妈妈好',     notes: [5, 4, 2, 4, 5, 5] },
  { title: '泥娃娃',             notes: [0, 2, 4, 4, 5, 4] },
  { title: '小兔子乖乖',         notes: [4, 2, 4, 5, 4, 2] },
  { title: '蜗牛与黄鹂鸟',       notes: [2, 2, 1, 0, 1, 2] },
  { title: '采蘑菇的小姑娘',     notes: [5, 4, 2, 1, 0, 2] },
  { title: '种太阳',             notes: [0, 2, 4, 5, 4, 2] },
  { title: '春天在哪里',         notes: [4, 4, 2, 4, 5, 4] },
  { title: '大风车',             notes: [0, 4, 4, 2, 4, 5] },
  { title: '下楼梯滑滑梯',       notes: [5, 4, 3, 2, 1, 0] },
  { title: '双跳小青蛙',         notes: [0, 2, 1, 3, 2, 4] },
  { title: '魔法星空圆舞曲',     notes: [0, 2, 4, 2, 5, 4] },
];

function generateMusicRound(idx = 0) {
  const m = MUSIC_MELODIES[Math.abs(idx) % MUSIC_MELODIES.length];
  return { title: m.title, notes: [...m.notes], reward: 300 };
}

// 🫧 吹泡泡 10 大形状/数字/生活主题规律挑战（0 门票免费玩，兼顾趣味与零钱兜底）
const BUBBLE_CHALLENGES = [
  { id: 'tri',   kind: 'shape', target: 'tri',  label: '戳破所有三角形 🔺',       voice: 'v-bub-tri',   pool: ['tri', 'cir', 'sq', 'star'] },
  { id: 'cir',   kind: 'shape', target: 'cir',  label: '戳破所有圆形 ⭕',         voice: 'v-bub-cir',   pool: ['tri', 'cir', 'sq', 'star'] },
  { id: 'star',  kind: 'shape', target: 'star', label: '戳破所有五角星 ⭐',       voice: 'v-bub-star',  pool: ['tri', 'cir', 'sq', 'star'] },
  { id: 'sq',    kind: 'shape', target: 'sq',   label: '戳破所有正方形 🟦',       voice: 'v-bub-sq',    pool: ['tri', 'cir', 'sq', 'star'] },
  { id: 'even',  kind: 'num',   target: 'even', label: '戳破所有双数 (2/4/6/8)',  voice: 'v-bub-even',  pool: [2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'odd',   kind: 'num',   target: 'odd',  label: '戳破所有单数 (1/3/5/7/9)', voice: 'v-bub-odd',  pool: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'big',   kind: 'num',   target: 'big',  label: '戳破比 5 大的数 (>5)',    voice: 'v-bub-big',   pool: [2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'small', kind: 'num',   target: 'small', label: '戳破比 5 小的数 (<5)',   voice: 'v-bub-small', pool: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'red',     kind: 'group', targetList: ['🍎', '🍓', '🍒'], label: '戳破所有红色水果 🍎🍓', voice: 'v-bub-red',     pool: ['🍎', '🍓', '🍒', '🍌', '🥝', '🍇'] },
  { id: 'sea',     kind: 'group', targetList: ['🐳', '🐟', '🐙'], label: '戳破所有海洋生物 🐳🐟', voice: 'v-bub-sea',     pool: ['🐳', '🐟', '🐙', '🐶', '🐰', '🐻'] },
  { id: 'gt3',     kind: 'num',   target: 'gt3',   label: '戳破比 3 大的数 (>3)',   voice: 'v-bub-gt3',     pool: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'lt7',     kind: 'num',   target: 'lt7',   label: '戳破比 7 小的数 (<7)',   voice: 'v-bub-lt7',     pool: [2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'yellow',  kind: 'group', targetList: ['🍌', '🍋', '🍍'], label: '戳破所有黄色水果 🍌🍋', voice: 'v-bub-yellow',  pool: ['🍌', '🍋', '🍍', '🍎', '🍇', '🍉'] },
  { id: 'green',   kind: 'group', targetList: ['🥦', '🥒', '🥬'], label: '戳破所有绿色蔬菜 🥦🥒', voice: 'v-bub-green',   pool: ['🥦', '🥒', '🥬', '🥕', '🍅', '🌽'] },
  { id: 'fly',     kind: 'group', targetList: ['🦋', '🐝', '🦅'], label: '戳破所有会飞的朋友 🦋🦅', voice: 'v-bub-fly',   pool: ['🦋', '🐝', '🦅', '🐢', '🐸', '🐼'] },
  { id: 'veh',     kind: 'group', targetList: ['🚗', '🚌', '✈️'], label: '戳破所有交通工具 🚗✈️', voice: 'v-bub-veh',     pool: ['🚗', '🚌', '✈️', '🍎', '⚽', '📖'] },
  { id: 'space',   kind: 'group', targetList: ['☀️', '🌙', '🪐'], label: '戳破所有太空星球 ☀️🪐', voice: 'v-bub-space',   pool: ['☀️', '🌙', '🪐', '🌳', '🌸', '🏠'] },
  { id: 'weather', kind: 'group', targetList: ['🌧️', '❄️', '🌈'], label: '戳破所有天气图标 🌧️🌈', voice: 'v-bub-weather', pool: ['🌧️', '❄️', '🌈', '🚗', '🐶', '🍪'] },
  { id: 'sweet',   kind: 'group', targetList: ['🧁', '🍩', '🎂'], label: '戳破所有香甜点心 🧁🍩', voice: 'v-bub-sweet',   pool: ['🧁', '🍩', '🎂', '🥦', '🥕', '🥔'] },
  { id: 'music',   kind: 'group', targetList: ['🎸', '🥁', '🎹'], label: '戳破所有快乐乐器 🎸🎹', voice: 'v-bub-music',   pool: ['🎸', '🥁', '🎹', '⚽', '🏀', '🎾'] },
];

function matchesBubbleChallenge(ch, token) {
  if (!ch) return true;
  if (ch.kind === 'shape') return token === ch.target;
  if (ch.kind === 'group') return Array.isArray(ch.targetList) && ch.targetList.includes(token);
  const n = Number(token);
  if (ch.target === 'even') return n % 2 === 0;
  if (ch.target === 'odd') return n % 2 === 1;
  if (ch.target === 'big') return n > 5;
  if (ch.target === 'small') return n < 5;
  if (ch.target === 'gt3') return n > 3;
  if (ch.target === 'lt7') return n < 7;
  return false;
}

function generateBubbleRound(roundIdx = 0) {
  const ch = BUBBLE_CHALLENGES[Math.abs(roundIdx) % BUBBLE_CHALLENGES.length];
  const goodPool = ch.pool.filter((tok) => matchesBubbleChallenge(ch, tok));
  const badPool = ch.pool.filter((tok) => !matchesBubbleChallenge(ch, tok));
  const tokens = [];
  for (let i = 0; i < 5; i++) tokens.push(goodPool[i % goodPool.length]);
  for (let i = 0; i < 5; i++) tokens.push(badPool[i % badPool.length]);
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  return { challenge: ch, tokens, targetCount: 5, bonus: 50 };
}

// 🎪 魔法多维分类秀（同一个 8 件玩具集合，连续按 3 种完全不同的属性维度分类！不死板、启蒙多元思维）
const MULTI_SORT_SETS = [
  {
    id: 'colorFood',
    title: '🧸 红绿玩具箱',
    reward: 200,
    items: [
      { id: 'car',  icon: '🚗', name: '红汽车', color: 'a', eat: 'b', wheel: 'a' },
      { id: 'fire', icon: '🚒', name: '消防车', color: 'a', eat: 'b', wheel: 'a' },
      { id: 'str',  icon: '🍓', name: '大草莓', color: 'a', eat: 'a', wheel: 'b' },
      { id: 'app',  icon: '🍎', name: '红苹果', color: 'a', eat: 'a', wheel: 'b' },
      { id: 'frog', icon: '🐸', name: '绿青蛙', color: 'b', eat: 'b', wheel: 'b' },
      { id: 'trtl', icon: '🐢', name: '小乌龟', color: 'b', eat: 'b', wheel: 'b' },
      { id: 'cuc',  icon: '🥒', name: '绿黄瓜', color: 'b', eat: 'a', wheel: 'b' },
      { id: 'broc', icon: '🥦', name: '西兰花', color: 'b', eat: 'a', wheel: 'b' },
    ],
    rules: [
      { key: 'color', label: '按颜色分', voice: 'v-sort-dim-color', a: { icon: '🔴', name: '红色车厢', bg: '#ef4444' }, b: { icon: '🟢', name: '绿色车厢', bg: '#22c55e' } },
      { key: 'eat',   label: '按能不能吃分', voice: 'v-sort-dim-eat', a: { icon: '😋', name: '美味食物车', bg: '#f59e0b' }, b: { icon: '🧸', name: '不能吃玩具车', bg: '#3b82f6' } },
    ],
  },
  {
    id: 'shapeBox',
    title: '🎁 形状百宝箱',
    reward: 200,
    items: [
      { id: 'org',  icon: '🍊', name: '大橙子', shape: 'a', eat: 'a', size: 'b' },
      { id: 'wm',   icon: '🍉', name: '大西瓜', shape: 'a', eat: 'a', size: 'a' },
      { id: 'dnt',  icon: '🍩', name: '甜甜圈', shape: 'a', eat: 'a', size: 'b' },
      { id: 'ball', icon: '⚽', name: '小足球', shape: 'a', eat: 'b', size: 'a' },
      { id: 'choc', icon: '🍫', name: '巧克力', shape: 'b', eat: 'a', size: 'b' },
      { id: 'book', icon: '📖', name: '故事书', shape: 'b', eat: 'b', size: 'b' },
      { id: 'gift', icon: '🎁', name: '大礼盒', shape: 'b', eat: 'b', size: 'a' },
      { id: 'tv',   icon: '📺', name: '电视机', shape: 'b', eat: 'b', size: 'a' },
    ],
    rules: [
      { key: 'shape', label: '按形状分', voice: 'v-sort-dim-shape', a: { icon: '⭕', name: '圆滚滚车厢', bg: '#0ea5e9' }, b: { icon: '⬛', name: '方方正正车', bg: '#8b5cf6' } },
      { key: 'eat',   label: '按能不能吃分', voice: 'v-sort-dim-eat', a: { icon: '😋', name: '可以吃车厢', bg: '#f59e0b' }, b: { icon: '🎮', name: '用来玩/看车', bg: '#ec4899' } },
      { key: 'size',  label: '按大小分', voice: 'v-sort-open', a: { icon: '🐘', name: '大块头车厢', bg: '#16a34a' }, b: { icon: '🐣', name: '小巧可爱车', bg: '#f97316' } },
    ],
  },
  {
    id: 'zooShow',
    title: '🐾 神奇动物园',
    reward: 200,
    items: [
      { id: 'eag',  icon: '🦅', name: '大老鹰', wing: 'a', water: 'b' },
      { id: 'btf',  icon: '🦋', name: '花蝴蝶', wing: 'a', water: 'b' },
      { id: 'bee',  icon: '🐝', name: '小蜜蜂', wing: 'a', water: 'b' },
      { id: 'duck', icon: '🦆', name: '小鸭子', wing: 'a', water: 'a' },
      { id: 'dolp', icon: '🐬', name: '小海豚', wing: 'b', water: 'a' },
      { id: 'fish', icon: '🐟', name: '小金鱼', wing: 'b', water: 'a' },
      { id: 'tr2',  icon: '🐢', name: '大海龟', wing: 'b', water: 'a' },
      { id: 'pand', icon: '🐼', name: '大熊猫', wing: 'b', water: 'b' },
    ],
    rules: [
      { key: 'wing',  label: '按有没有翅膀分', voice: 'v-sort-dim-wing', a: { icon: '🪽', name: '有翅膀车厢', bg: '#38bdf8' }, b: { icon: '🐾', name: '没翅膀车厢', bg: '#f59e0b' } },
      { key: 'water', label: '按爱不爱游泳分', voice: 'v-sort-hab', a: { icon: '🌊', name: '爱游泳车厢', bg: '#0284c7' }, b: { icon: '🌿', name: '陆地/天空车', bg: '#22c55e' } },
    ],
  },
  {
    id: 'vehicles',
    title: '🚗 交通工具总动员',
    reward: 200,
    items: [
      { id: 'vcar',  icon: '🚗', name: '小汽车', wheel: 'a', sky: 'b' },
      { id: 'vbus',  icon: '🚌', name: '大巴士', wheel: 'a', sky: 'b' },
      { id: 'vbike', icon: '🚲', name: '自行车', wheel: 'a', sky: 'b' },
      { id: 'vtruk', icon: '🚚', name: '大卡车', wheel: 'a', sky: 'b' },
      { id: 'vpln',  icon: '✈️', name: '大飞机', wheel: 'a', sky: 'a' },
      { id: 'vheli', icon: '🚁', name: '直升机', wheel: 'b', sky: 'a' },
      { id: 'vbal',  icon: '🎈', name: '热气球', wheel: 'b', sky: 'a' },
      { id: 'vship', icon: '⛵', name: '小帆船', wheel: 'b', sky: 'b' },
    ],
    rules: [
      { key: 'wheel', label: '按有没有轮子分', voice: 'v-sort-dim-wheel', a: { icon: '🛞', name: '有轮子车厢', bg: '#f59e0b' }, b: { icon: '🌊', name: '没轮子车厢', bg: '#0ea5e9' } },
      { key: 'sky',   label: '按能不能飞分',   voice: 'v-sort-dim-sky',   a: { icon: '☁️', name: '天上飞车厢', bg: '#38bdf8' }, b: { icon: '🛣️', name: '陆地/水面车', bg: '#16a34a' } },
    ],
  },
  {
    id: 'market',
    title: '🥗 营养蔬果超市',
    reward: 200,
    items: [
      { id: 'mapp', icon: '🍎', name: '红苹果', fv: 'a', tree: 'a' },
      { id: 'mpea', icon: '🍑', name: '水蜜桃', fv: 'a', tree: 'a' },
      { id: 'mban', icon: '🍌', name: '黄香蕉', fv: 'a', tree: 'a' },
      { id: 'mstr', icon: '🍓', name: '红草莓', fv: 'a', tree: 'b' },
      { id: 'mwm',  icon: '🍉', name: '大西瓜', fv: 'a', tree: 'b' },
      { id: 'mcar', icon: '🥕', name: '胡萝卜', fv: 'b', tree: 'b' },
      { id: 'mpot', icon: '🥔', name: '小土豆', fv: 'b', tree: 'b' },
      { id: 'mcorn', icon: '🌽', name: '甜玉米', fv: 'b', tree: 'b' },
    ],
    rules: [
      { key: 'fv',   label: '按水果/蔬菜分', voice: 'v-sort-dim-fv',   a: { icon: '🍎', name: '甜甜水果车', bg: '#ef4444' }, b: { icon: '🥕', name: '营养蔬菜车', bg: '#22c55e' } },
      { key: 'tree', label: '按树上/土里分', voice: 'v-sort-dim-tree', a: { icon: '🌳', name: '长树上车厢', bg: '#16a34a' }, b: { icon: '🌱', name: '土里/藤上车', bg: '#d97706' } },
    ],
  },
  {
    id: 'wardrobe',
    title: '❄️ 四季时尚衣橱',
    reward: 200,
    items: [
      { id: 'wcap',  icon: '👒', name: '遮阳帽', season: 'a', wear: 'a' },
      { id: 'wgl',   icon: '🕶️', name: '太阳镜', season: 'a', wear: 'a' },
      { id: 'wtee',  icon: '👕', name: '短袖衫', season: 'a', wear: 'b' },
      { id: 'wshrt', icon: '🩳', name: '凉爽短裤', season: 'a', wear: 'b' },
      { id: 'wcoat', icon: '🧥', name: '厚棉袄', season: 'b', wear: 'b' },
      { id: 'wscrf', icon: '🧣', name: '暖围巾', season: 'b', wear: 'b' },
      { id: 'wglv',  icon: '🧤', name: '棉手套', season: 'b', wear: 'b' },
      { id: 'wtop',  icon: '🎩', name: '保暖帽', season: 'b', wear: 'a' },
    ],
    rules: [
      { key: 'season', label: '按夏天/冬天分',   voice: 'v-sort-dim-season', a: { icon: '☀️', name: '清凉夏装车', bg: '#f59e0b' }, b: { icon: '❄️', name: '保暖冬装车', bg: '#3b82f6' } },
      { key: 'wear',   label: '按戴头上/穿身上分', voice: 'v-sort-dim-wear',   a: { icon: '👒', name: '戴头上车厢', bg: '#ec4899' }, b: { icon: '👕', name: '穿身上车厢', bg: '#8b5cf6' } },
    ],
  },
  {
    id: 'schoolbag',
    title: '🎒 书包与美味点心',
    reward: 200,
    items: [
      { id: 'spen', icon: '✏️', name: '小铅笔', study: 'a', shape: 'b' },
      { id: 'srlr', icon: '📏', name: '直尺',   study: 'a', shape: 'b' },
      { id: 'sbk',  icon: '📚', name: '课本',   study: 'a', shape: 'b' },
      { id: 'ssc',  icon: '✂️', name: '小剪刀', study: 'a', shape: 'b' },
      { id: 'sdnt', icon: '🍩', name: '甜甜圈', study: 'b', shape: 'a' },
      { id: 'sck',  icon: '🍪', name: '曲奇饼', study: 'b', shape: 'a' },
      { id: 'spiz', icon: '🍕', name: '小披萨', study: 'b', shape: 'b' },
      { id: 'sorg', icon: '🍊', name: '大橘子', study: 'b', shape: 'a' },
    ],
    rules: [
      { key: 'study', label: '按文具/点心分', voice: 'v-sort-dim-study', a: { icon: '✏️', name: '学习文具车', bg: '#2563eb' }, b: { icon: '🍩', name: '美味点心车', bg: '#f97316' } },
      { key: 'shape', label: '按圆/不圆分',   voice: 'v-sort-dim-shape', a: { icon: '⭕', name: '圆滚滚车厢', bg: '#0ea5e9' }, b: { icon: '📐', name: '长长方方车', bg: '#7c3aed' } },
    ],
  },
  {
    id: 'biomeParty',
    title: '🌊 海洋与森林派对',
    reward: 200,
    items: [
      { id: 'bwhl', icon: '🐳', name: '大鲸鱼', biome: 'a', size: 'a' },
      { id: 'bshk', icon: '🦈', name: '大鲨鱼', biome: 'a', size: 'a' },
      { id: 'boct', icon: '🐙', name: '小章鱼', biome: 'a', size: 'b' },
      { id: 'bcrb', icon: '🦀', name: '小螃蟹', biome: 'a', size: 'b' },
      { id: 'bele', icon: '🐘', name: '大象',   biome: 'b', size: 'a' },
      { id: 'blio', icon: '🦁', name: '大狮子', biome: 'b', size: 'a' },
      { id: 'brab', icon: '🐰', name: '小白兔', biome: 'b', size: 'b' },
      { id: 'bsqr', icon: '🐿️', name: '小松鼠', biome: 'b', size: 'b' },
    ],
    rules: [
      { key: 'biome', label: '按海洋/森林分', voice: 'v-sort-dim-biome', a: { icon: '🌊', name: '海洋朋友车', bg: '#0284c7' }, b: { icon: '🌲', name: '陆地森林车', bg: '#15803d' } },
      { key: 'size',  label: '按大块头/小可爱分', voice: 'v-sort-open',   a: { icon: '🐘', name: '大块头车厢', bg: '#d97706' }, b: { icon: '🐰', name: '小巧可爱车', bg: '#ec4899' } },
    ],
  },
  // 扩充 8 套全新生活主题（共 16 套 · 33 个多维分类回合！）
  {
    id: 'skySpace',
    title: '🌌 宇宙与天气站',
    reward: 200,
    items: [
      { id: 'psun',  icon: '☀️', name: '大太阳', space: 'a', hot: 'a' },
      { id: 'pmoon', icon: '🌙', name: '弯月亮', space: 'a', hot: 'b' },
      { id: 'psat',  icon: '🪐', name: '土星',   space: 'a', hot: 'b' },
      { id: 'pstar', icon: '⭐', name: '亮星星', space: 'a', hot: 'a' },
      { id: 'prain', icon: '🌧️', name: '小雨滴', space: 'b', hot: 'b' },
      { id: 'psnow', icon: '❄️', name: '小雪花', space: 'b', hot: 'b' },
      { id: 'prnbw', icon: '🌈', name: '大彩虹', space: 'b', hot: 'a' },
      { id: 'pwind', icon: '💨', name: '阵阵风', space: 'b', hot: 'b' },
    ],
    rules: [
      { key: 'space', label: '按星球/天气分', voice: 'v-sort-dim-space', a: { icon: '🪐', name: '太空星球车', bg: '#6366f1' }, b: { icon: '🌦️', name: '地球天气车', bg: '#0ea5e9' } },
      { key: 'hot',   label: '按暖洋洋/凉飕飕分', voice: 'v-sort-dim-hot', a: { icon: '☀️', name: '暖洋洋车厢', bg: '#f59e0b' }, b: { icon: '❄️', name: '凉飕飕车厢', bg: '#38bdf8' } },
    ],
  },
  {
    id: 'musicSport',
    title: '🎸 乐器与运动馆',
    reward: 200,
    items: [
      { id: 'mgt',  icon: '🎸', name: '小吉他', sport: 'a', shape: 'b' },
      { id: 'mdrm', icon: '🥁', name: '小鼓',   sport: 'a', shape: 'a' },
      { id: 'mpno', icon: '🎹', name: '小钢琴', sport: 'a', shape: 'b' },
      { id: 'mtrm', icon: '🎺', name: '小号',   sport: 'a', shape: 'b' },
      { id: 'mfbl', icon: '⚽', name: '足球',   sport: 'b', shape: 'a' },
      { id: 'mbbl', icon: '🏀', name: '篮球',   sport: 'b', shape: 'a' },
      { id: 'mten', icon: '🎾', name: '网球',   sport: 'b', shape: 'a' },
      { id: 'mskt', icon: '🛹', name: '滑板',   sport: 'b', shape: 'b' },
    ],
    rules: [
      { key: 'sport', label: '按乐器/运动分', voice: 'v-sort-dim-sport', a: { icon: '🎸', name: '快乐乐器车', bg: '#ec4899' }, b: { icon: '⚽', name: '运动器材车', bg: '#16a34a' } },
      { key: 'shape', label: '按圆/不圆分',   voice: 'v-sort-dim-shape', a: { icon: '⭕', name: '圆滚滚车厢', bg: '#0ea5e9' }, b: { icon: '📐', name: '长长方方车', bg: '#8b5cf6' } },
    ],
  },
  {
    id: 'kitchenBath',
    title: '🍳 厨房与浴室柜',
    reward: 200,
    items: [
      { id: 'kpot',  icon: '🍳', name: '平底锅', room: 'a', soft: 'b' },
      { id: 'kbowl', icon: '🥣', name: '小饭碗', room: 'a', soft: 'b' },
      { id: 'kspn',  icon: '🥄', name: '小勺子', room: 'a', soft: 'b' },
      { id: 'kcup',  icon: '☕', name: '热茶杯', room: 'a', soft: 'b' },
      { id: 'ksoap', icon: '🧼', name: '香皂',   room: 'b', soft: 'a' },
      { id: 'kspng', icon: '🧽', name: '洗澡海绵', room: 'b', soft: 'a' },
      { id: 'kbrsh', icon: '🪥', name: '小牙刷', room: 'b', soft: 'b' },
      { id: 'ktwl',  icon: '🧻', name: '软纸巾', room: 'b', soft: 'a' },
    ],
    rules: [
      { key: 'room', label: '按厨房/浴室分', voice: 'v-sort-dim-room', a: { icon: '🍳', name: '厨房餐具车', bg: '#f97316' }, b: { icon: '🧼', name: '洗漱用品车', bg: '#38bdf8' } },
      { key: 'soft', label: '按软/硬分',     voice: 'v-sort-dim-soft', a: { icon: '🧽', name: '软绵绵车厢', bg: '#ec4899' }, b: { icon: '🥄', name: '硬邦邦车厢', bg: '#64748b' } },
    ],
  },
  {
    id: 'bugsBirds',
    title: '🦋 昆虫与小鸟园',
    reward: 200,
    items: [
      { id: 'ibtf', icon: '🦋', name: '蝴蝶',   bug: 'a', wing: 'a' },
      { id: 'ibee', icon: '🐝', name: '小蜜蜂', bug: 'a', wing: 'a' },
      { id: 'ilad', icon: '🐞', name: '瓢虫',   bug: 'a', wing: 'a' },
      { id: 'iant', icon: '🐜', name: '小蚂蚁', bug: 'a', wing: 'b' },
      { id: 'ieag', icon: '🦅', name: '大老鹰', bug: 'b', wing: 'a' },
      { id: 'iowl', icon: '🦉', name: '猫头鹰', bug: 'b', wing: 'a' },
      { id: 'ipar', icon: '🦜', name: '小鹦鹉', bug: 'b', wing: 'a' },
      { id: 'ipgn', icon: '🐧', name: '小企鹅', bug: 'b', wing: 'b' },
    ],
    rules: [
      { key: 'bug',  label: '按昆虫/小鸟分',   voice: 'v-sort-dim-bug',  a: { icon: '🐞', name: '小昆虫车厢', bg: '#22c55e' }, b: { icon: '🦜', name: '小鸟朋友车', bg: '#0ea5e9' } },
      { key: 'wing', label: '按会不会飞分',    voice: 'v-sort-dim-sky',  a: { icon: '🪽', name: '高高飞车厢', bg: '#38bdf8' }, b: { icon: '🐾', name: '地上走车厢', bg: '#d97706' } },
    ],
  },
  {
    id: 'cafeShop',
    title: '🧁 甜点与饮品铺',
    reward: 200,
    items: [
      { id: 'ccake', icon: '🎂', name: '大蛋糕', drink: 'a', hot: 'b' },
      { id: 'ccup',  icon: '🧁', name: '纸杯蛋糕', drink: 'a', hot: 'b' },
      { id: 'cice',  icon: '🍦', name: '冰淇淋', drink: 'a', hot: 'b' },
      { id: 'cpie',  icon: '🥧', name: '热苹果派', drink: 'a', hot: 'a' },
      { id: 'cmilk', icon: '🥛', name: '冰牛奶', drink: 'b', hot: 'b' },
      { id: 'cjuic', icon: '🧃', name: '果汁盒', drink: 'b', hot: 'b' },
      { id: 'ctea',  icon: '🍵', name: '热抹茶', drink: 'b', hot: 'a' },
      { id: 'ccoff', icon: '☕', name: '热可可', drink: 'b', hot: 'a' },
    ],
    rules: [
      { key: 'drink', label: '按甜点/饮品分', voice: 'v-sort-dim-drink', a: { icon: '🧁', name: '美味甜点车', bg: '#ec4899' }, b: { icon: '🧃', name: '解渴饮品车', bg: '#0ea5e9' } },
      { key: 'hot',   label: '按热乎/冰凉分', voice: 'v-sort-dim-hot',   a: { icon: '🔥', name: '热乎乎车厢', bg: '#ef4444' }, b: { icon: '🧊', name: '冰凉凉车厢', bg: '#38bdf8' } },
    ],
  },
  {
    id: 'farmWild',
    title: '🐄 农场与大草原',
    reward: 200,
    items: [
      { id: 'fcow', icon: '🐄', name: '小奶牛', farm: 'a', size: 'a' },
      { id: 'fpig', icon: '🐷', name: '小粉猪', farm: 'a', size: 'b' },
      { id: 'fshp', icon: '🐑', name: '小绵羊', farm: 'a', size: 'b' },
      { id: 'fchk', icon: '🐔', name: '大公鸡', farm: 'a', size: 'b' },
      { id: 'ftgr', icon: '🐯', name: '大老虎', farm: 'b', size: 'a' },
      { id: 'fgrf', icon: '🦒', name: '长颈鹿', farm: 'b', size: 'a' },
      { id: 'fhip', icon: '🦛', name: '大河马', farm: 'b', size: 'a' },
      { id: 'ffox', icon: '🦊', name: '小狐狸', farm: 'b', size: 'b' },
    ],
    rules: [
      { key: 'farm', label: '按农场/野生分', voice: 'v-sort-dim-farm', a: { icon: '🏡', name: '农场伙伴车', bg: '#22c55e' }, b: { icon: '🌴', name: '野生草原车', bg: '#d97706' } },
      { key: 'size', label: '按大块头/小可爱分', voice: 'v-sort-open', a: { icon: '🦒', name: '大块头车厢', bg: '#b45309' }, b: { icon: '🐥', name: '小巧可爱车', bg: '#f472b6' } },
    ],
  },
  {
    id: 'homeLife',
    title: '🛋️ 温馨小家房间',
    reward: 200,
    items: [
      { id: 'htv',  icon: '📺', name: '电视机', home: 'a', soft: 'b' },
      { id: 'hfan', icon: '🌀', name: '小风扇', home: 'a', soft: 'b' },
      { id: 'hlmp', icon: '💡', name: '亮台灯', home: 'a', soft: 'b' },
      { id: 'hphn', icon: '📱', name: '小手机', home: 'a', soft: 'b' },
      { id: 'hbed', icon: '🛏️', name: '软软床', home: 'b', soft: 'a' },
      { id: 'hsof', icon: '🛋️', name: '大沙发', home: 'b', soft: 'a' },
      { id: 'hchr', icon: '🪑', name: '木椅子', home: 'b', soft: 'b' },
      { id: 'hdor', icon: '🚪', name: '小木门', home: 'b', soft: 'b' },
    ],
    rules: [
      { key: 'home', label: '按电器/家具分', voice: 'v-sort-dim-home', a: { icon: '💡', name: '家用电器车', bg: '#3b82f6' }, b: { icon: '🛋️', name: '温馨家具车', bg: '#b45309' } },
      { key: 'soft', label: '按软/硬分',     voice: 'v-sort-dim-soft', a: { icon: '🛏️', name: '软绵绵车厢', bg: '#ec4899' }, b: { icon: '🪑', name: '硬邦邦车厢', bg: '#64748b' } },
    ],
  },
  {
    id: 'partyTime',
    title: '🎉 生日与节日派对',
    reward: 200,
    items: [
      { id: 'pcak', icon: '🎂', name: '生日蛋糕', party: 'a', eat: 'a' },
      { id: 'pbal', icon: '🎈', name: '气球',     party: 'a', eat: 'b' },
      { id: 'pgft', icon: '🎁', name: '生日礼盒', party: 'a', eat: 'b' },
      { id: 'pcnd', icon: '🍬', name: '水果糖',   party: 'a', eat: 'a' },
      { id: 'pxms', icon: '🎄', name: '圣诞树',   party: 'b', eat: 'b' },
      { id: 'plnt', icon: '🏮', name: '红灯笼',   party: 'b', eat: 'b' },
      { id: 'pdmp', icon: '🥟', name: '热饺子',   party: 'b', eat: 'a' },
      { id: 'pmck', icon: '🥮', name: '甜月饼',   party: 'b', eat: 'a' },
    ],
    rules: [
      { key: 'party', label: '按生日/节日分',   voice: 'v-sort-dim-party', a: { icon: '🎂', name: '生日派对车', bg: '#ec4899' }, b: { icon: '🏮', name: '传统节日车', bg: '#ef4444' } },
      { key: 'eat',   label: '按能不能吃分',    voice: 'v-sort-dim-eat',   a: { icon: '😋', name: '美味食物车', bg: '#f59e0b' }, b: { icon: '🎁', name: '装饰礼盒车', bg: '#8b5cf6' } },
    ],
  },
];

function checkMultiSort(item, rule, side) {
  return Boolean(item && rule && item[rule.key] === side);
}

// 兼容保留旧分类引用
const SORT_ROUNDS = MULTI_SORT_SETS;
function generateSortRound(roundIdx = 0) {
  const set = MULTI_SORT_SETS[Math.abs(roundIdx) % MULTI_SORT_SETS.length];
  const rule = set.rules[0];
  return {
    theme: { ...set, boxes: [{ id: 'a', ...rule.a }, { id: 'b', ...rule.b }] },
    queue: set.items.map((x) => ({ ...x, box: x[rule.key] })),
    idx: 0,
    sortedA: [],
    sortedB: [],
  };
}
function checkSortChoice(item, boxId) {
  return Boolean(item && item.box === boxId);
}

// 🛠️ 坦克 6 大改装部位（共 43 款实体配件，全部带进真实战场渲染并附带小加成！）
const TANK_SKINS = [
  { id: 0, name: '蓝星',   price: 0,   body: '#209deb', top: '#69d5ff', star: '#fff599' },
  { id: 1, name: '金龙',   price: 300, body: '#d97706', top: '#fcd34d', star: '#fffbeb' },
  { id: 2, name: '糖果',   price: 400, body: '#ec4899', top: '#f9a8d4', star: '#fef08a' },
  { id: 3, name: '森林',   price: 500, body: '#15803d', top: '#86efac', star: '#fde047' },
  { id: 4, name: '星云紫', price: 500, body: '#7c3aed', top: '#c4b5fd', star: '#fef08a' },
  { id: 5, name: '冰晶蓝', price: 600, body: '#0284c7', top: '#bae6fd', star: '#ffffff' },
  { id: 6, name: '烈焰红', price: 600, body: '#dc2626', top: '#fca5a5', star: '#fde047' },
  { id: 7, name: '黑金甲', price: 800, body: '#1e293b', top: '#fbbf24', star: '#fef08a' },
  { id: 8, name: '薄荷绿', price: 400, body: '#10b981', top: '#a7f3d0', star: '#fef9c3' },
  { id: 9, name: '彩虹霓', price: 900, body: '#f43f5e', top: '#fde047', star: '#38bdf8' },
];

const TANK_TOPPERS = [
  { id: 'none',      icon: '🚫', name: '经典顶盖',   price: 0,   perk: '原装轻便炮塔' },
  { id: 'crown',     icon: '👑', name: '黄金皇冠',   price: 300, perk: '击破敌车额外 +1角' },
  { id: 'bow',       icon: '🎀', name: '粉蝴蝶结',   price: 300, perk: '开炮冒粉红爱心火花' },
  { id: 'propeller', icon: '🚁', name: '竹蜻蜓桨',   price: 400, perk: '坦克移速 +12%' },
  { id: 'flag',      icon: '🚩', name: '迎风战旗',   price: 500, perk: '开局多 3 秒护盾' },
  { id: 'cat',       icon: '🐱', name: '招财猫耳',   price: 400, perk: '击破敌车额外 +1角' },
  { id: 'radar',     icon: '📡', name: '雷达天线',   price: 500, perk: '高速旋转雷达侦察' },
  { id: 'grad',      icon: '🎓', name: '小博士帽',   price: 500, perk: '智慧光环闪耀炮塔' },
  { id: 'star',      icon: '⭐', name: '幸运星冠',   price: 600, perk: '移速 +8% · 闪亮星光' },
];

const TANK_BARRELS = [
  { id: 'classic', icon: '🔩', name: '经典钢炮',   price: 0,   col: '#b4cbd6', tip: '#209deb', perk: '结实耐用标准炮管' },
  { id: 'trumpet', icon: '🎺', name: '黄金喇叭炮', price: 400, col: '#fbbf24', tip: '#d97706', perk: '黄铜喇叭口超拉风' },
  { id: 'candy',   icon: '🍬', name: '糖果拐杖炮', price: 400, col: '#f472b6', tip: '#ffffff', perk: '粉白甜心糖果炮管' },
  { id: 'dragon',  icon: '🐉', name: '青龙双管炮', price: 600, col: '#10b981', tip: '#fde047', perk: '霸气双管龙纹造型' },
  { id: 'bolt',    icon: '⚡', name: '闪电能量炮', price: 600, col: '#38bdf8', tip: '#fde047', perk: '充能发光电弧炮管' },
  { id: 'bubble',  icon: '🫧', name: '彩虹泡泡炮', price: 500, col: '#a855f7', tip: '#60efff', perk: '梦幻七彩光环炮口' },
];

const TANK_FRONTS = [
  { id: 'none',    icon: '➖', name: '原装车头',   price: 0,   perk: '标准轻巧装甲' },
  { id: 'bumper',  icon: '🛡️', name: '黄铜防撞杠', price: 400, perk: '受击减伤 2 点' },
  { id: 'unicorn', icon: '🦄', name: '独角兽尖角', price: 600, perk: '吸钱磁铁范围 +120' },
  { id: 'shark',   icon: '🦈', name: '鲨鱼大钢牙', price: 500, perk: '凶萌鲨鱼齿减伤 2' },
  { id: 'dozer',   icon: '🚜', name: '推土机金铲', price: 500, perk: '车头巨型黄金铲斗' },
  { id: 'energy',  icon: '⚡', name: '能量护盾杠', price: 700, perk: '开局多 2 秒护盾' },
];

const TANK_DECALS = [
  { id: 'none',  icon: '⬜', name: '无贴花',   price: 0,   perk: '简洁纯色车身' },
  { id: 'star',  icon: '⭐', name: '金星徽章', price: 200, perk: '闪耀五角星涂鸦' },
  { id: 'bolt',  icon: '⚡', name: '雷电条纹', price: 300, perk: '炫酷金色闪电纹' },
  { id: 'heart', icon: '❤️', name: '爱心贴纸', price: 300, perk: '暖心红心贴花' },
  { id: 'flame', icon: '🔥', name: '烈焰涂鸦', price: 400, perk: '疾速火焰拉花' },
  { id: 'paw',   icon: '🐾', name: '萌爪印记', price: 300, perk: '小动物可爱爪印' },
];

const TANK_TRAILS = [
  { id: 'none',     icon: '🐾', name: '经典车辙',   price: 0,   perk: '经典泥土车辙' },
  { id: 'rainbow',  icon: '🌈', name: '彩虹履带印', price: 300, perk: '驶过留下七彩车辙' },
  { id: 'star',     icon: '⭐', name: '星光炮火尾', price: 400, perk: '开炮飞散金色星光' },
  { id: 'snow',     icon: '❄️', name: '冰雪雪花迹', price: 400, perk: '行驶飘落晶莹雪花' },
  { id: 'fire',     icon: '🔥', name: '火箭烈焰尾', price: 500, perk: '高速喷出炫酷尾焰' },
  { id: 'sakura',   icon: '🌸', name: '樱花瓣尾迹', price: 400, perk: '行驶飘落粉色樱花' },
  { id: 'electric', icon: '⚡', name: '蓝色电光尾', price: 600, perk: '行驶噼啪蓝色电弧' },
];

// 💥 坦克第 7 改装部位：8 款炮弹装饰（免费~30元，工坊现场试射 + 真实战场绚丽飞行拖尾！）
const TANK_SHELLS = [
  { id: 'classic', icon: '⚪', name: '经典光弹',   price: 0,    col: '#fde047', trail: '#f59e0b', perk: '经典明亮光球炮弹' },
  { id: 'star',    icon: '⭐', name: '金星彗星弹', price: 500,  col: '#facc15', trail: '#fde047', perk: '旋转金星光环 + 星屑尾迹' },
  { id: 'candy',   icon: '🍭', name: '糖果旋转弹', price: 600,  col: '#f472b6', trail: '#38bdf8', perk: '粉青黄三色棒棒糖旋纹' },
  { id: 'heart',   icon: '💖', name: '粉红爱心弹', price: 800,  col: '#fb7185', trail: '#f9a8d4', perk: '爱心光环 + 飘飞小红心' },
  { id: 'flame',   icon: '🔥', name: '烈焰流星弹', price: 1200, col: '#f97316', trail: '#ef4444', perk: '炽热火球 + 烈焰流星尾' },
  { id: 'frost',   icon: '❄️', name: '冰晶雪花弹', price: 1500, col: '#38bdf8', trail: '#bae6fd', perk: '六角冰晶环 + 飘散雪花' },
  { id: 'rainbow', icon: '🌈', name: '彩虹霓虹弹', price: 2000, col: '#c084fc', trail: '#38bdf8', perk: '七彩流光核心 + 彩虹尾带' },
  { id: 'dragon',  icon: '🐉', name: '青龙能量弹', price: 3000, col: '#10b981', trail: '#fde047', perk: '青金龙纹球 + 环绕金电弧' },
];

const PARK_MAX_VISIBLE = 12;
const FEED_SNACKS = [
  '🍎', '🍓', '🥕', '🍪', '🍌', '🍑', '🍇', '🍉', '🧁', '🍩', '🧀', '🍒',
  '🍊', '🍐', '🥝', '🍍', '🥭', '🥐', '🥨', '🥞', '🧇', '🍰', '🍨', '🍿',
];

function normalizeParkAnimal(a) {
  return {
    icon: a.icon,
    name: a.name || '小动物',
    lv: clampLv(a.lv || 1),
    exp: Math.max(0, Number(a.exp) || 0),
    stars: Math.max(1, Math.floor(Number(a.stars) || 1)),
    hat: a.hat || '',
  };
}

function clampLv(v) {
  return Math.max(1, Math.min(5, Math.floor(v || 1)));
}

// 💰 高阶动物吐真钱：Lv.3 吐 1角，Lv.4 吐 5角，Lv.5 传说满级吐 1元（兼容旧星级调用）
function crownCoinValue(starsOrTier = 1) {
  const s = Math.max(1, Math.floor(Number(starsOrTier) || 1));
  if (s >= 3) return 100;
  if (s === 2) return 50;
  return 10;
}

function animalCoinValue(a) {
  const lv = clampLv(a?.lv || 1);
  if (lv >= 5) return 100;
  if (lv === 4) return 50;
  if (lv === 3) return 10;
  return 0;
}

// 规范化乐园动物列表（不再自动合并！所有救回来的动物先放进乐园，集齐3只同级由玩家主动去祭坛合成！）
function consolidateParkAnimals(list) {
  return (list || []).map((raw) => normalizeParkAnimal(raw));
}

// 新动物入园：直接作为实体放入乐园草地，不自动吞并，让小朋友清清楚楚看到每只救回来的小动物！
function addAnimalToPark(list, rawAnimal) {
  const next = consolidateParkAnimals(list);
  const incoming = normalizeParkAnimal(rawAnimal);
  next.push(incoming);
  return { list: next, mergedIntoCrown: false, target: incoming };
}

// 查找可进行 3 合 1 进化的同种同级动物（1→2→3→4→5 阶，优先提示低阶先合成）
function findEvolvableGroup(list) {
  const counts = new Map();
  for (const raw of list || []) {
    const a = normalizeParkAnimal(raw);
    if (a.lv >= 5) continue;
    const key = `${a.icon}:${a.lv}`;
    const entry = counts.get(key) || { icon: a.icon, name: a.name, lv: a.lv, count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  const ready = [...counts.values()].filter((e) => e.count >= 3).sort((a, b) => a.lv - b.lv);
  return ready[0] || null;
}

// 执行手动 3 合 1 进化：移除 3 只 (icon, lv)，在祭坛原地诞生 1 只 (icon, lv + 1)（最高 5 级）
function evolveGroup(list, icon, lv) {
  if (lv >= 5) return null;
  const arr = consolidateParkAnimals(list);
  let removed = 0;
  let name = '小动物';
  let inheritedHat = '';
  const rest = [];
  for (const a of arr) {
    if (removed < 3 && a.icon === icon && a.lv === lv) {
      removed++;
      name = a.name;
      if (!inheritedHat && a.hat) inheritedHat = a.hat;
    } else {
      rest.push(a);
    }
  }
  if (removed < 3) return null;
  const evolved = { icon, name, lv: lv + 1, exp: 0, stars: 1, hat: inheritedHat };
  rest.push(evolved);
  return { list: rest, evolved, mergedIntoCrown: false };
}

// 喂食/陪玩成长：最高可成长至 5 阶满级
function growAnimal(a, gain = 1) {
  const cur = normalizeParkAnimal(a);
  if (cur.lv >= 5) return { animal: cur, leveledUp: false };
  cur.exp += gain;
  const need = [0, 3, 5, 7, 9][cur.lv] || 9;
  if (cur.exp >= need) {
    cur.lv += 1;
    cur.exp = 0;
    return { animal: cur, leveledUp: true };
  }
  return { animal: cur, leveledUp: false };
}

// 选取活跃展示在乐园草地上的动物（上限 12 只，高阶优先，满 5 级也稳稳留在草地！）
function visibleParkAnimals(list, cap = PARK_MAX_VISIBLE) {
  const sorted = consolidateParkAnimals(list)
    .map((a, idx) => ({ ...a, _idx: idx }))
    .sort((a, b) => b.lv - a.lv || a._idx - b._idx);
  return sorted.slice(0, cap);
}

// 构建 16 种小动物《绘本大百科》收藏与 5 阶成长路线统计
function buildAnimalCodex(parkList, savedCounts = {}) {
  const park = consolidateParkAnimals(parkList);
  const catalog = [...waveAnimals, ...CLAW_RARE_PETS];
  return catalog.map((sp) => {
    const mine = park.filter((a) => a.icon === sp.icon);
    const maxLv = mine.reduce((m, a) => Math.max(m, a.lv), 0);
    const best = mine.sort((a, b) => b.lv - a.lv || b.exp - a.exp)[0] || null;
    const exp = best ? best.exp : 0;
    const expNeed = [0, 3, 5, 7, 9, 0][maxLv] || 0;
    const totalRescued = Math.max(Number(savedCounts?.[sp.icon]) || 0, mine.length);
    const isRare = CLAW_RARE_PETS.some((r) => r.icon === sp.icon);
    return {
      icon: sp.icon,
      name: sp.name,
      isRare,
      countInPark: mine.length,
      maxLv,
      maxStars: maxLv >= 3 ? maxLv - 2 : 0,
      exp,
      expNeed,
      totalRescued,
      coinVal: best ? animalCoinValue(best) : 0,
    };
  });
}

// 公平分零食（平均分 / 乘除启蒙）：2~4 只动物平分 6~12 个零食
function generateFairFeedRound(parkList) {
  const pool = (parkList && parkList.length)
    ? parkList.map(normalizeParkAnimal)
    : [{ icon: '🐰', name: '小兔', lv: 1, exp: 0 }, { icon: '🐶', name: '小狗', lv: 1, exp: 0 }, { icon: '🐼', name: '熊猫', lv: 1, exp: 0 }];
  const count = Math.min(4, Math.max(2, pool.length >= 4 ? (Math.random() < 0.5 ? 3 : 4) : pool.length));
  const diners = [];
  for (let i = 0; i < count; i++) diners.push(pool[i % pool.length]);
  const per = count === 4 ? [2, 3][Math.floor(Math.random() * 2)] : [2, 3, 4][Math.floor(Math.random() * 3)];
  const total = count * per;
  const snack = FEED_SNACKS[Math.floor(Math.random() * FEED_SNACKS.length)];
  return { diners, total, per, snack, bowls: Array(count).fill(0), reward: count * 50 };
}

function checkFairShare(bowls, remaining) {
  if (remaining > 0) return { ok: false, reason: 'remaining' };
  const first = bowls[0];
  const allEqual = bowls.length > 0 && bowls.every((v) => v === first);
  return allEqual ? { ok: true, per: first } : { ok: false, reason: 'unfair' };
}

const INITIAL_AMMO = { 2: 8, 3: 6, 5: 6, 10: 4, 20: 2, 25: 2 };

// 仅保留纯辅助强化，绝不产生乱扣血副伤害破坏精准凑数
const perks = [
  '加速履带',
  '吸金磁铁',
  '钢铁装甲',
  '急救包',
  '冰霜减速',
  '反弹护盾',
  '赏金翻倍',
  '幸运修理',
  '炮弹补给箱',
];

const pals = ['🐰', '🐶', '🐼', '🦊', '🐲'];
const palNames = ['小兔', '小狗', '熊猫', '狐狸', '小龙'];
const talents = ['加速', '捡钱', '维修', '寻路', '护盾'];
const rescues = [1, 3, 5, 7, 10];
const waveAnimals = [
  { icon: '🐰', name: '小兔' },
  { icon: '🐶', name: '小狗' },
  { icon: '🐼', name: '熊猫' },
  { icon: '🦊', name: '狐狸' },
  { icon: '🐲', name: '小龙' },
  { icon: '🐱', name: '小猫' },
  { icon: '🐥', name: '小鸡' },
  { icon: '🐻', name: '小熊' },
  { icon: '🐘', name: '小象' },
  { icon: '🦉', name: '猫头鹰' },
  { icon: '🦌', name: '梅花鹿' },
  // 🐾 新增 8 种萌宠（共 24 种，3×8 图鉴满格齐平，全员支持全身走动与 6 表情头！）
  { icon: '🐸', name: '小青蛙' },
  { icon: '🐷', name: '粉小猪' },
  { icon: '🐵', name: '调皮小猴' },
  { icon: '🐯', name: '虎皮小虎' },
  { icon: '🦆', name: '小黄鸭' },
  { icon: '🐭', name: '黄金小鼠' },
  { icon: '🐑', name: '绵绵小羊' },
  { icon: '🐢', name: '慢吞小龟' },
];

const places = [
  '晴朗风车草原', '细雨荷塘小溪', '星夜萤火营地', '金沙螃蟹要塞',
  '阳光松果山谷', '雨雾莲花驿站', '月光琥珀矿场', '极光机械冰原',
  '雪松冬日小镇', '圣诞糖果雪镇', '极光水晶码头', '圣诞国王城堡',
];
const chiefs = ['巨钳铁甲蟹', '装甲蜈蚣王', '圣诞机械大王'];

// 7 大天气 / 昼夜 / 节日主题场景（每关自动随机惊喜切换，不连续重复）
const SCENES = {
  sunny:  { id: 'sunny',  label: '晴朗草原', weather: 'clear',  night: false, sea: '#39aecb', ground: '#82cb67', dark: '#529346', tree1: '#328b55', tree2: '#57af55', river: '#43bbd5', rim: '#ffe4a5', earth: '#b6864c' },
  rain:   { id: 'rain',   label: '细雨荷塘', weather: 'rain',   night: false, sea: '#287a96', ground: '#5fae66', dark: '#397343', tree1: '#236647', tree2: '#3f8f5c', river: '#2f8fb3', rim: '#c7dfca', earth: '#6c7c66' },
  night:  { id: 'night',  label: '星夜营地', weather: 'night',  night: true,  sea: '#12294a', ground: '#2a5a4d', dark: '#1a3b34', tree1: '#153a38', tree2: '#235952', river: '#1b4f78', rim: '#7da1b8', earth: '#2c3d4f' },
  desert: { id: 'desert', label: '金沙绿洲', weather: 'clear',  night: false, sea: '#2fa2be', ground: '#f5ca74', dark: '#bc8145', tree1: '#358852', tree2: '#5cb85c', river: '#37b4cc', rim: '#fff0be', earth: '#b57b3d' },
  snow:   { id: 'snow',   label: '极光雪原', weather: 'snow',   night: false, sea: '#2d7fa3', ground: '#e2f4ff', dark: '#8bbdd9', tree1: '#2e6f87', tree2: '#5ba0b8', river: '#60bfe0', rim: '#ffffff', earth: '#7ea6bf' },
  xmas:   { id: 'xmas',   label: '圣诞雪镇', weather: 'snow',   night: false, sea: '#1f5c8a', ground: '#eef8ff', dark: '#8ebad9', tree1: '#1f6f4a', tree2: '#2e9964', river: '#59bce0', rim: '#ffd97d', earth: '#9e3a3a', festive: true },
  spring: { id: 'spring', label: '新春灯会', weather: 'petals', night: false, sea: '#1e4a73', ground: '#f6d38b', dark: '#b94a3e', tree1: '#c0392b', tree2: '#f472b6', river: '#359ec4', rim: '#ff4d4f', earth: '#8c2323', festive: true },
};

// 6 套结构差异化战场地图布局（每关自动随机，与 7 大主题自由组合 = 42 种战场组合）
// 所有布局保留中央地标 (640, 390) 与左右木桥 (x=210 / 1070) 参照关系，确保 12 个方位营救点零阻挡
const MAP_LAYOUTS = {
  twinRivers: {
    id: 'twinRivers',
    label: '双河草原',
    landmark: 'windmill',
    roadStyle: 'twin',
    rivers: [
      { x: 210,  top: 235, bottom: 613, bridges: [427], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 235, bottom: 613, bridges: [427], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [],
    bricks: [
      [480, 340], [434, 340], [388, 340],
      [800, 476], [846, 476], [892, 476],
    ],
    boxes: [
      [320, 260], [320, 585], [960, 260], [960, 585],
    ],
    rocks: [
      [485, 255], [795, 555],
    ],
    grass: [
      [343, 300], [940, 550], [516, 680], [800, 154], [370, 580], [904, 250],
    ],
    spawns: [
      [560, 265], [760, 265], [410, 190], [870, 190],
      [410, 620], [870, 620], [640, 180], [640, 660],
    ],
  },

  crossFortress: {
    id: 'crossFortress',
    label: '十字要塞',
    landmark: 'house',
    roadStyle: 'cross',
    rivers: [
      { x: 210,  top: 265, bottom: 565, bridges: [415], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 265, bottom: 565, bridges: [415], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [],
    // 中央「回」字四面开口砖墙堡垒 + 外围掩体
    bricks: [
      [485, 275], [531, 275], [485, 321],
      [795, 275], [749, 275], [795, 321],
      [485, 505], [531, 505], [485, 459],
      [795, 505], [749, 505], [795, 459],
    ],
    boxes: [
      [515, 145], [765, 145], [515, 675], [765, 675],
    ],
    rocks: [
      [300, 275], [980, 275], [300, 525], [980, 525],
    ],
    grass: [
      [365, 315], [845, 315], [365, 495], [845, 495],
    ],
    spawns: [
      [340, 165], [940, 165], [340, 650], [940, 650],
      [640, 155], [640, 685], [340, 415], [940, 415],
    ],
  },

  staggeredCanal: {
    id: 'staggeredCanal',
    label: '错落水乡',
    landmark: 'fountain',
    roadStyle: 'diagonal',
    // 左桥偏北、右桥偏南，形成完全不同的斜向穿插路线 + 岛内双荷塘
    rivers: [
      { x: 210,  top: 225, bottom: 585, bridges: [325], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 255, bottom: 615, bridges: [515], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [
      { x: 495, y: 530, r: 30 },
      { x: 785, y: 260, r: 30 },
    ],
    bricks: [
      [455, 290], [501, 290],
      [779, 490], [825, 490],
      [325, 505], [955, 295],
    ],
    boxes: [
      [540, 660], [740, 145], [330, 270], [950, 535],
    ],
    rocks: [
      [460, 415], [820, 385],
    ],
    grass: [
      [290, 430], [890, 365], [535, 190], [670, 635], [405, 565], [825, 175],
    ],
    spawns: [
      [350, 340], [930, 435], [540, 200], [740, 610],
      [410, 640], [870, 170], [640, 175], [640, 670],
    ],
  },

  stoneCanyon: {
    id: 'stoneCanyon',
    label: '石林峡谷',
    landmark: 'lighthouse',
    roadStyle: 'scurve',
    rivers: [
      { x: 210,  top: 275, bottom: 565, bridges: [420], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 275, bottom: 565, bridges: [420], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [],
    bricks: [
      [555, 275], [725, 505], [310, 515], [970, 285],
    ],
    boxes: [
      [550, 665], [730, 145], [330, 290], [950, 510],
    ],
    // 8 组峡谷石林柱，主打 S 形绕掩体游击
    rocks: [
      [465, 310], [465, 480], [815, 310], [815, 480],
      [525, 155], [755, 655], [310, 655], [970, 155],
    ],
    grass: [
      [385, 270], [385, 485], [835, 270], [835, 485], [575, 225], [625, 665],
    ],
    spawns: [
      [350, 200], [930, 600], [560, 210], [720, 600],
      [350, 600], [930, 200], [640, 170], [640, 680],
    ],
  },

  fourBridgeTown: {
    id: 'fourBridgeTown',
    label: '四桥水镇',
    landmark: 'house',
    roadStyle: 'twinAvenue',
    // 左右长运河各架南北两座木桥（共 4 桥通达）+ 中央石砖广场
    rivers: [
      { x: 210,  top: 220, bottom: 620, bridges: [315, 525], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 220, bottom: 620, bridges: [315, 525], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [],
    bricks: [
      [540, 255], [740, 255],
      [540, 515], [740, 515],
      [420, 390], [860, 390],
    ],
    boxes: [
      [455, 245], [825, 245], [455, 560], [825, 560],
    ],
    rocks: [
      [485, 390], [795, 390],
    ],
    grass: [
      [300, 215], [895, 215], [300, 610], [895, 610], [600, 145], [600, 675],
    ],
    spawns: [
      [340, 315], [940, 315], [340, 525], [940, 525],
      [640, 160], [640, 680], [490, 180], [790, 640],
    ],
  },

  ringArena: {
    id: 'ringArena',
    label: '环形竞技场',
    landmark: 'fountain',
    roadStyle: 'ring',
    rivers: [
      { x: 210,  top: 275, bottom: 565, bridges: [420], ref: 'lbridge', label: '左木桥' },
      { x: 1070, top: 275, bottom: 565, bridges: [420], ref: 'rbridge', label: '右木桥' },
    ],
    ponds: [],
    // 四象限弧形碉堡掩体，环绕中央大圆环跑道
    bricks: [
      [465, 258], [512, 232],
      [815, 258], [768, 232],
      [465, 528], [512, 554],
      [815, 528], [768, 554],
    ],
    boxes: [
      [425, 395], [855, 395], [640, 268], [640, 685],
    ],
    rocks: [
      [300, 265], [980, 265], [300, 555], [980, 555],
    ],
    grass: [
      [430, 155], [775, 155], [430, 645], [775, 645],
    ],
    spawns: [
      [390, 315], [890, 315], [390, 480], [890, 480],
      [640, 170], [340, 420], [940, 420], [640, 625],
    ],
  },
};

const LAYOUT_KEYS = Object.keys(MAP_LAYOUTS);

function pickRandomLayout(prevId = null) {
  const pool = LAYOUT_KEYS.filter((k) => k !== prevId);
  const key = pool[Math.floor(Math.random() * pool.length)] || 'twinRivers';
  return MAP_LAYOUTS[key];
}

function layoutForStage(n) {
  return MAP_LAYOUTS[LAYOUT_KEYS[(Math.max(1, n) - 1) % LAYOUT_KEYS.length]] || MAP_LAYOUTS.twinRivers;
}

// 计算单条河流的实体水体碰撞点（自动避开每一座木桥，确保坦克过桥绝不卡边）
function riverPondCenters(river) {
  const bridges = [...river.bridges].sort((a, b) => a - b);
  const segments = [];
  let cursor = river.top + 26;
  for (const by of bridges) {
    const segEnd = by - 64;
    if (segEnd >= cursor) segments.push([cursor, segEnd]);
    cursor = by + 64;
  }
  const finalEnd = river.bottom - 26;
  if (finalEnd >= cursor) segments.push([cursor, finalEnd]);

  const ys = [];
  for (const [a, b] of segments) {
    const span = b - a;
    if (span <= 8) {
      ys.push(Math.round((a + b) / 2));
    } else {
      const steps = Math.max(1, Math.ceil(span / 46));
      for (let i = 0; i <= steps; i++) {
        ys.push(Math.round(a + (span * i) / steps));
      }
    }
  }
  return ys;
}

// 根据地形配置生成全套碰撞障碍物（中央地标 + 岩石 + 砖墙 + 木箱 + 河道/池塘水体）
function buildLayoutBlocks(layout) {
  const lay = layout || MAP_LAYOUTS.twinRivers;
  const list = [{ x: 640, y: 390, r: 28, hp: Infinity, kind: 'landmark' }];
  (lay.rocks || []).forEach(([x, y], idx) => {
    list.push({ x, y, r: 22, hp: Infinity, kind: 'rock', variant: idx % 2 });
  });
  for (const [x, y] of lay.bricks || []) {
    list.push({ x, y, r: 23, hp: 3, kind: 'brick' });
  }
  for (const [x, y] of lay.boxes || []) {
    list.push({ x, y, r: 25, hp: 1, kind: 'box' });
  }
  for (const rv of lay.rivers || []) {
    for (const y of riverPondCenters(rv)) {
      list.push({ x: rv.x, y, r: 26, hp: Infinity, kind: 'pond' });
    }
  }
  for (const pond of lay.ponds || []) {
    list.push({ x: pond.x, y: pond.y, r: pond.r || 28, hp: Infinity, kind: 'pond', inland: true });
  }
  return list;
}

const SCENE_KEYS = Object.keys(SCENES);

function pickRandomScene(prevId = null) {
  const pool = SCENE_KEYS.filter((k) => k !== prevId);
  const key = pool[Math.floor(Math.random() * pool.length)] || 'sunny';
  return SCENES[key];
}

function sceneForStage(n) {
  return SCENES[SCENE_KEYS[(Math.max(1, n) - 1) % SCENE_KEYS.length]] || SCENES.sunny;
}

// 每一小局独立倒计时（秒）：从 100 秒起温和递增（给足小朋友思考凑数和躲避的时间）
function waveTimeLimit(stageNum, waveNum = 1, isBoss = false) {
  const tierBase = stageNum <= 2 ? 100 : stageNum <= 5 ? 115 : stageNum <= 8 ? 130 : 145;
  const w = Math.max(1, Math.min(3, waveNum));
  if (isBoss && w === 3) return tierBase + 45;
  return tierBase + (w - 1) * 10;
}

function stageTimeLimit(n) {
  return waveTimeLimit(n, 1, false);
}

function shellDeck(n) {
  return [1, 2, 3, 5, 10, 20];
}

function unlockedShopShells(n) {
  const list = [2, 3, 5, 10, 20];
  if (n >= 9) list.push(25);
  return list;
}

function pickEnemyTarget(stageNum, waveNum, isBoss, plateIdx = 0) {
  if (isBoss) {
    if (stageNum <= 4) return [12, 15, 20][plateIdx % 3];
    if (stageNum <= 8) return [25, 35, 50][plateIdx % 3];
    if (stageNum <= 12) return [50, 75, 100][plateIdx % 3];
    return [60, 90, 120][plateIdx % 3];
  }
  const pools = stageNum === 1
    ? (waveNum === 1 ? [4, 5, 6] : [5, 6, 7, 8, 9, 10])
    : stageNum === 2
      ? [5, 6, 7, 8, 9, 10]
      : stageNum <= 5
        ? [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20]
        : stageNum <= 8
          ? [15, 16, 20, 21, 25, 26, 30, 31, 35, 40, 45, 50]
          : stageNum <= 12
            ? [25, 30, 35, 36, 40, 45, 50, 55, 60, 75, 80, 90, 100]
            : [40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 110, 120];
  return pools[Math.floor(Math.random() * pools.length)];
}

/**
 * 精准凑血判定：
 * - progress + power === target => exact（正好凑满，打爆！）
 * - progress + power < target   => partial（还没满，继续加）
 * - progress + power > target   => overshoot（超出目标：保留原进度不清零，避免挫败感）
 */
function applyShellHit(progress, target, power) {
  const next = progress + power;
  if (next === target) return { progress: target, outcome: 'exact', attempted: next };
  if (next < target) return { progress: next, outcome: 'partial', attempted: next };
  return { progress, outcome: 'overshoot', attempted: next };
}

function wouldOvershoot(progress, target, power) {
  return progress + power > target;
}

// 宽容点选敌车（点车身或点上方数字血条牌都能精准选中，取距离最近者）
function pickEnemyAtPoint(list, pos) {
  let best = null;
  let bestDist = Infinity;
  for (const e of list || []) {
    if (e.hp <= 0) continue;
    const bodyR = e.boss ? 92 : 76;
    const dBody = Math.hypot(e.x - pos.x, e.y - pos.y);
    const badgeY = e.y - (e.boss ? 76 : 48);
    const inBadge = Math.abs(e.x - pos.x) <= (e.boss ? 78 : 66) && Math.abs(badgeY - pos.y) <= 38;
    const dBadge = Math.hypot(e.x - pos.x, badgeY - pos.y);
    if (dBody <= bodyR || inBadge) {
      const score = Math.min(dBody, dBadge);
      if (score < bestDist) {
        bestDist = score;
        best = e;
      }
    }
  }
  return best;
}

function heal(hp, d, maxHp = 100) {
  return Math.min(Math.max(100, Number(maxHp) || 100), hp + d);
}

function money(fen) {
  const v = Math.max(0, Math.round(fen));
  const yuan = Math.floor(v / 100);
  const jiao = Math.floor((v % 100) / 10);
  const f = v % 10;
  return `${yuan ? yuan + '元' : ''}${jiao ? jiao + '角' : ''}${f ? f + '分' : ''}` || '0元';
}

function splitToBills(fen) {
  let rem = Math.max(0, Math.round(fen));
  const out = [];
  const desc = [...RMB_BILLS].sort((a, b) => b.value - a.value);
  for (const b of desc) {
    while (rem >= b.value) {
      out.push(b);
      rem -= b.value;
    }
  }
  return out;
}

// 打爆敌方坦克掉落的真钱奖励（整体收紧，让每一枚 1角/5角/1元 都更有攒钱价值！）
function enemyKillReward(stageNum, isBoss = false) {
  if (isBoss) {
    if (stageNum <= 4) return 200;  // 2元
    if (stageNum <= 8) return 500;  // 5元
    return 1000;                    // 10元
  }
  if (stageNum <= 2) return 20;     // 2角
  if (stageNum <= 4) return 50;     // 5角
  if (stageNum <= 8) return 100;    // 1元
  return 200;                       // 2元
}

function rescueReward(stageNum, waveNum, isBoss) {
  if (isBoss && waveNum === 3) {
    if (stageNum <= 4) return 1000;  // 10元
    if (stageNum <= 8) return 2000;  // 20元
    return 5000;                     // 50元
  }
  if (stageNum <= 2) return [100, 150, 200][Math.min(2, waveNum - 1)];     // 1元, 1元5角, 2元
  if (stageNum <= 5) return [200, 300, 500][Math.min(2, waveNum - 1)];     // 2元, 3元, 5元
  if (stageNum <= 8) return [500, 800, 1000][Math.min(2, waveNum - 1)];    // 5元, 8元, 10元
  return [1000, 1500, 2000][Math.min(2, waveNum - 1)];                     // 10元, 15元, 20元
}

// 答题选错的温和微惩罚（默认扣 2 角 = 20 分，最低扣至 0 元不欠债，防止小朋友闭眼瞎蒙）
function applyWrongPenalty(cashFen, penaltyFen = 20) {
  const cur = Math.max(0, Math.round(Number(cashFen) || 0));
  const pen = Math.max(0, Math.round(Number(penaltyFen) || 0));
  const deducted = Math.min(cur, pen);
  return { cash: cur - deducted, deducted };
}

// 🚁 特种新战车（6~12关逐步解锁）与方位空投补给纯规则
// 0:侦察 1:楔形 2:重装 3:尖刺 4:散射 5:狙击 | 7:奇偶护盾无人机 8:激光双子车 9:维修工程车 10:冰霜喷射车 11:滚筒迫击炮
function unlockedEnemyTypes(stageNum = 1) {
  const n = Math.max(1, Number(stageNum) || 1);
  const base = [];
  const cap = Math.min(6, n + 1);
  for (let i = 0; i < cap; i++) base.push(i);
  if (n >= 6) base.push(7);  // 🚁 奇偶护盾无人机
  if (n >= 7) base.push(8);  // ⚖️ 大小比较激光双子车
  if (n >= 8) base.push(9);  // 🚑 维修工程车
  if (n >= 9) base.push(10); // ❄️ 冰霜喷射车
  if (n >= 10) base.push(11); // 💣 滚筒迫击炮车
  return base;
}

function matchesParityShield(shield, shellPower) {
  if (!shield) return true;
  const p = Number(shellPower) || 0;
  if (shield === 'even') return p % 2 === 0;
  if (shield === 'odd') return p % 2 === 1;
  return true;
}

function checkTwinTargetOrder(rule, killedVal, partnerVal) {
  if (rule === 'big') return killedVal >= partnerVal;
  if (rule === 'small') return killedVal <= partnerVal;
  return false;
}

function airdropShellReward(stageNum = 1) {
  const n = Math.max(1, Number(stageNum) || 1);
  const power = n >= 8 ? 20 : n >= 5 ? 10 : n >= 3 ? 5 : 3;
  return { power, qty: 2, heal: 20 };
}

// 🔤 部编版小学一年级完整 63 个标准拼音（23声母 + 24韵母 + 16整体认读音节，零重叠）
const PINYIN_SHENGMU = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const PINYIN_YUNMU = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'];
const PINYIN_ZHENGTI = ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'];

const PINYIN_SHELLS = {
  sm: { key: 'sm', name: '声母炮', short: '声母', badge: '声', color: '#38bdf8', bg: '#0284c7', border: '#bae6fd', voiceWrong: 'v-py-wrong-sm' },
  ym: { key: 'ym', name: '韵母炮', short: '韵母', badge: '韵', color: '#4ade80', bg: '#15803d', border: '#bbf7d0', voiceWrong: 'v-py-wrong-ym' },
  zt: { key: 'zt', name: '整体认读炮', short: '整体认读', badge: '整', color: '#c084fc', bg: '#7e22ce', border: '#e9d5ff', voiceWrong: 'v-py-wrong-zt' },
};

// 5 种趣味拼音战车形态（与声母/韵母/整体认读完全随机脱钩，防止看车猜答案）
const PINYIN_FORMS = ['beetle', 'blimp', 'steam', 'rocket', 'clown'];

// 小学一年级最经典易混配对（第 4 关起刻意成对混入拼音战车波，练出真辨别力！）
const PINYIN_CONFUSABLES = [
  ['zh', 'zhi'], ['ch', 'chi'], ['sh', 'shi'], ['r', 'ri'],
  ['z', 'zi'], ['c', 'ci'], ['s', 'si'], ['y', 'yi'],
  ['w', 'wu'], ['ü', 'yu'], ['ie', 'ye'], ['üe', 'yue'],
  ['in', 'yin'], ['un', 'yun'], ['ing', 'ying'],
];

function classifyPinyin(text) {
  if (PINYIN_SHENGMU.includes(text)) return 'sm';
  if (PINYIN_YUNMU.includes(text)) return 'ym';
  if (PINYIN_ZHENGTI.includes(text)) return 'zt';
  return null;
}

function matchesPinyinShell(item, shellKey) {
  if (!item || !shellKey) return false;
  return item.kind === shellKey;
}

// 每波拼音战车总数：第 1~2 关 12 辆、3~5 关 14 辆、6 关起 16 辆（一发打爆，分批增援爽快连爆！）
function pinyinWaveCount(stageNum = 1) {
  const n = Math.max(1, Number(stageNum) || 1);
  if (n <= 2) return 12;
  if (n <= 5) return 14;
  return 16;
}

// 🔤 拼音战车波通关附加小奖（单车一次打对立刻掉 1 角；打错过击破不掉币；清波全对额外奖 5 角，错 1 次减半 → 2 角，错 2 次及以上 → 0 元！）
function pinyinWaveReward(wrongCount = 0) {
  const w = Math.max(0, Math.floor(Number(wrongCount) || 0));
  if (w === 0) return 50;
  if (w === 1) return 20;
  return 0;
}

// 生成均衡洗牌的拼音战车增援队列（每项含 text / kind / form）
function buildPinyinWaveQueue(stageNum = 1, count = null) {
  const n = Math.max(1, Number(stageNum) || 1);
  const total = Math.max(3, Number(count) || pinyinWaveCount(n));
  const shuffle = (arr) => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const smPool = shuffle(n <= 2 ? PINYIN_SHENGMU.slice(0, 14) : PINYIN_SHENGMU);
  const ymPool = shuffle(n <= 2 ? PINYIN_YUNMU.slice(0, 12) : PINYIN_YUNMU);
  const ztPool = shuffle(n <= 2 ? ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu'] : PINYIN_ZHENGTI);
  const picked = [];
  const used = new Set();

  // 第 4 关起先塞入 2~3 组经典易混对（如 zh & zhi, ü & yu）
  if (n >= 4 && total >= 6) {
    const pairs = shuffle(PINYIN_CONFUSABLES).slice(0, Math.min(3, Math.floor(total / 4)));
    for (const [a, b] of pairs) {
      if (picked.length + 2 <= total && !used.has(a) && !used.has(b)) {
        picked.push({ text: a, kind: classifyPinyin(a) });
        picked.push({ text: b, kind: classifyPinyin(b) });
        used.add(a); used.add(b);
      }
    }
  }

  const pools = { sm: smPool, ym: ymPool, zt: ztPool };
  const order = shuffle(['sm', 'ym', 'zt']);
  let cursor = 0;
  while (picked.length < total) {
    const k = order[cursor % 3];
    cursor++;
    const src = pools[k];
    const nextText = src.find((t) => !used.has(t)) || src[cursor % src.length];
    picked.push({ text: nextText, kind: k });
    used.add(nextText);
  }

  return shuffle(picked).map((it, idx) => ({
    ...it,
    form: PINYIN_FORMS[(idx + Math.floor(Math.random() * PINYIN_FORMS.length)) % PINYIN_FORMS.length],
  }));
}

// =========================================================================
// 🏝️ 基地全新游学 3 小馆规则：🧁 英语糖果售货机 / 🎡 拼音风车工坊 / 🏮 竹林古诗茶亭
// =========================================================================

// 🧁 36 个小学启蒙高频英语单词（6大主题 + MiniMax 英文标准真人读音）
// 🎙️ 第四空岛《英语口语绘本剧场》：5 大实景原图 × 26 句标准句型（逐项聚光灯指图开口说英语，全说完过关发真钱！）
const ENGLISH_SPEAK_SCENES = [
  {
    id: 'pets', icon: '🐶', title: '萌宠房间', pattern: "It's a ...", img: './assets/engpics/1_pets.jpg', reward: 500,
    items: [
      { id: 'bird',    voice: 'v-ens-0',  sentence: "It's a bird.",    zh: '它是一只小鸟',   box: [0.27, 0.02, 0.21, 0.26], lead: ['its a', 'it is a', 'this is a'], keys: [['bird', 'parrot', 'birds']] },
      { id: 'cat',     voice: 'v-ens-1',  sentence: "It's a cat.",     zh: '它是一只小白猫', box: [0.57, 0.02, 0.37, 0.28], lead: ['its a', 'it is a', 'this is a'], keys: [['cat', 'kitty', 'kitten', 'cats']] },
      { id: 'dog',     voice: 'v-ens-2',  sentence: "It's a dog.",     zh: '它是一只小狗',   box: [0.09, 0.28, 0.44, 0.35], lead: ['its a', 'it is a', 'this is a'], keys: [['dog', 'puppy', 'dogs']] },
      { id: 'fish',    voice: 'v-ens-3',  sentence: "It's a fish.",    zh: '它是一条小金鱼', box: [0.58, 0.31, 0.36, 0.34], lead: ['its a', 'it is a', 'this is a'], keys: [['fish', 'goldfish']] },
      { id: 'hamster', voice: 'v-ens-4',  sentence: "It's a hamster.", zh: '它是一只小仓鼠', box: [0.02, 0.63, 0.38, 0.35], lead: ['its a', 'it is a', 'this is a'], keys: [['hamster', 'mouse', 'hamsters']] },
      { id: 'turtle',  voice: 'v-ens-5',  sentence: "It's a turtle.",  zh: '它是一只小乌龟', box: [0.57, 0.68, 0.37, 0.28], lead: ['its a', 'it is a', 'this is a'], keys: [['turtle', 'tortoise', 'turtles']] },
    ],
  },
  {
    id: 'family', icon: '👨‍👩‍👧‍👦', title: '温馨全家福', pattern: 'This is my family. This is my ...', img: './assets/engpics/2_family.jpg', reward: 500,
    items: [
      { id: 'dad',     voice: 'v-ens-6',  sentence: 'This is my family. This is my dad.',     zh: '这是我爸爸', box: [0.14, 0.03, 0.22, 0.85], lead: ['this is my'], keys: [['dad', 'daddy', 'father']] },
      { id: 'mom',     voice: 'v-ens-7',  sentence: 'This is my family. This is my mom.',     zh: '这是我妈妈', box: [0.34, 0.05, 0.19, 0.78], lead: ['this is my'], keys: [['mom', 'mum', 'mommy', 'mummy', 'mother']] },
      { id: 'grandpa', voice: 'v-ens-8',  sentence: 'This is my family. This is my grandpa.', zh: '这是我爷爷', box: [0.47, 0.03, 0.19, 0.82], lead: ['this is my'], keys: [['grandpa', 'grandfather', 'granddad']] },
      { id: 'grandma', voice: 'v-ens-9',  sentence: 'This is my family. This is my grandma.', zh: '这是我奶奶', box: [0.62, 0.10, 0.20, 0.78], lead: ['this is my'], keys: [['grandma', 'grandmother', 'granny']] },
      { id: 'brother', voice: 'v-ens-10', sentence: 'This is my family. This is my brother.', zh: '这是我哥哥', box: [0.24, 0.22, 0.17, 0.66], lead: ['this is my'], keys: [['brother']] },
      { id: 'sister',  voice: 'v-ens-11', sentence: 'This is my family. This is my sister.',  zh: '这是我姐姐', box: [0.38, 0.33, 0.16, 0.56], lead: ['this is my'], keys: [['sister']] },
    ],
  },
  {
    id: 'can', icon: '🌟', title: '超能本领', pattern: "I can ... I'm great!", img: './assets/engpics/3_can.jpg', reward: 500,
    items: [
      { id: 'write', voice: 'v-ens-12', sentence: "I can write. I'm great!", zh: '我会写字', box: [0.01, 0.01, 0.32, 0.45], lead: ['i can'], keys: [['write', 'right']] },
      { id: 'draw',  voice: 'v-ens-13', sentence: "I can draw. I'm great!",  zh: '我会画画', box: [0.34, 0.01, 0.32, 0.45], lead: ['i can'], keys: [['draw', 'paint', 'jaw']] },
      { id: 'sing',  voice: 'v-ens-14', sentence: "I can sing. I'm great!",  zh: '我会唱歌', box: [0.67, 0.01, 0.32, 0.45], lead: ['i can'], keys: [['sing', 'song', 'thing']] },
      { id: 'run',   voice: 'v-ens-15', sentence: "I can run. I'm great!",   zh: '我会跑步', box: [0.01, 0.48, 0.48, 0.51], lead: ['i can'], keys: [['run', 'running']] },
      { id: 'read',  voice: 'v-ens-16', sentence: "I can read. I'm great!",  zh: '我会看书', box: [0.50, 0.48, 0.49, 0.51], lead: ['i can'], keys: [['read', 'reading', 'red']] },
    ],
  },
  {
    id: 'feelings', icon: '😊', title: '心情状态', pattern: 'I am ...', img: './assets/engpics/4_feelings.jpg', reward: 500,
    items: [
      { id: 'happy',   voice: 'v-ens-17', sentence: 'I am happy.',   zh: '我很开心', box: [0.04, 0.02, 0.28, 0.46], lead: ['i am', 'im'], keys: [['happy']] },
      { id: 'cold',    voice: 'v-ens-18', sentence: 'I am cold.',    zh: '我觉得冷', box: [0.35, 0.02, 0.29, 0.46], lead: ['i am', 'im'], keys: [['cold', 'code']] },
      { id: 'hot',     voice: 'v-ens-19', sentence: 'I am hot.',     zh: '我觉得热', box: [0.66, 0.02, 0.30, 0.46], lead: ['i am', 'im'], keys: [['hot', 'heart']] },
      { id: 'hungry',  voice: 'v-ens-20', sentence: 'I am hungry.',  zh: '我肚子饿', box: [0.08, 0.49, 0.39, 0.50], lead: ['i am', 'im'], keys: [['hungry']] },
      { id: 'thirsty', voice: 'v-ens-21', sentence: 'I am thirsty.', zh: '我口渴了', box: [0.49, 0.49, 0.44, 0.50], lead: ['i am', 'im'], keys: [['thirsty', 'thirty']] },
    ],
  },
  {
    id: 'supplies', icon: '✏️', title: '书桌文具', pattern: 'I see ... (数字) ...s.', img: './assets/engpics/5_supplies.jpg', reward: 500,
    items: [
      { id: 'pencils',   voice: 'v-ens-22', sentence: 'I see four pencils.',   zh: '我看见四支铅笔', box: [0.02, 0.34, 0.39, 0.56], lead: ['i see', 'see'], keys: [['four', '4', 'for'], ['pencil', 'pencils']] },
      { id: 'rulers',    voice: 'v-ens-23', sentence: 'I see three rulers.',   zh: '我看见三把尺子', box: [0.24, 0.32, 0.46, 0.43], lead: ['i see', 'see'], keys: [['three', '3', 'free'], ['ruler', 'rulers']] },
      { id: 'eraser',    voice: 'v-ens-24', sentence: 'I see one eraser.',     zh: '我看见一块橡皮', box: [0.52, 0.27, 0.20, 0.30], lead: ['i see', 'see'], keys: [['one', '1', 'a', 'an'], ['eraser', 'erasers', 'rubber']] },
      { id: 'pencilbox', voice: 'v-ens-25', sentence: 'I see one pencil box. (或 pencil case)', zh: '我看见一个文具盒', box: [0.60, 0.12, 0.38, 0.46], lead: ['i see', 'see'], keys: [['one', '1', 'a'], ['pencil box', 'pencil case', 'pencilbox', 'pencilcase']] },
    ],
  },
];

function normalizeEnSpeech(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b1\b/g, 'one')
    .replace(/\b2\b/g, 'two')
    .replace(/\b3\b/g, 'three')
    .replace(/\b4\b/g, 'four')
    .replace(/\b5\b/g, 'five')
    .replace(/\s+/g, ' ')
    .trim();
}

// 宽容儿童英文口语匹配：自动等价缩写(It's/It is, I'm/I am)、数字(4/four)及同义词(pencil box / pencil case, dad / father)
function matchEnglishSentence(spoken, item) {
  const norm = normalizeEnSpeech(spoken);
  if (!norm || !item) return { matched: false, score: 0, norm };
  const hasLead = !item.lead || item.lead.length === 0 || item.lead.some((p) => norm.includes(p));
  const keyGroups = item.keys || [];
  let hitKeys = 0;
  for (const grp of keyGroups) {
    if (grp.some((kw) => norm.includes(kw))) hitKeys++;
  }
  const allKeysHit = hitKeys === keyGroups.length && keyGroups.length > 0;
  const words = norm.split(' ').filter(Boolean);
  const matched = allKeysHit && (hasLead || words.length >= Math.max(2, keyGroups.length));
  const score = Math.round(((hitKeys / Math.max(1, keyGroups.length)) * 0.75 + (hasLead ? 0.25 : 0)) * 100);
  return { matched, score, norm };
}

const ENGLISH_WORDS = [
  // 水果
  { word: 'APPLE',      zh: '苹果',   icon: '🍎', cat: '水果', voice: 'v-en-apple' },
  { word: 'BANANA',     zh: '香蕉',   icon: '🍌', cat: '水果', voice: 'v-en-banana' },
  { word: 'ORANGE',     zh: '橘子',   icon: '🍊', cat: '水果', voice: 'v-en-orange' },
  { word: 'GRAPE',      zh: '葡萄',   icon: '🍇', cat: '水果', voice: 'v-en-grape' },
  { word: 'PEACH',      zh: '桃子',   icon: '🍑', cat: '水果', voice: 'v-en-peach' },
  { word: 'STRAWBERRY', zh: '草莓',   icon: '🍓', cat: '水果', voice: 'v-en-strawberry' },
  // 动物
  { word: 'CAT',        zh: '小猫',   icon: '🐱', cat: '动物', voice: 'v-en-cat' },
  { word: 'DOG',        zh: '小狗',   icon: '🐶', cat: '动物', voice: 'v-en-dog' },
  { word: 'RABBIT',     zh: '小兔',   icon: '🐰', cat: '动物', voice: 'v-en-rabbit' },
  { word: 'PANDA',      zh: '熊猫',   icon: '🐼', cat: '动物', voice: 'v-en-panda' },
  { word: 'ELEPHANT',   zh: '大象',   icon: '🐘', cat: '动物', voice: 'v-en-elephant' },
  { word: 'LION',       zh: '狮子',   icon: '🦁', cat: '动物', voice: 'v-en-lion' },
  // 颜色
  { word: 'RED',        zh: '红色',   icon: '🔴', cat: '颜色', voice: 'v-en-red' },
  { word: 'BLUE',       zh: '蓝色',   icon: '🔵', cat: '颜色', voice: 'v-en-blue' },
  { word: 'YELLOW',     zh: '黄色',   icon: '🟡', cat: '颜色', voice: 'v-en-yellow' },
  { word: 'GREEN',      zh: '绿色',   icon: '🟢', cat: '颜色', voice: 'v-en-green' },
  { word: 'PINK',       zh: '粉色',   icon: '🩷', cat: '颜色', voice: 'v-en-pink' },
  { word: 'PURPLE',     zh: '紫色',   icon: '🟣', cat: '颜色', voice: 'v-en-purple' },
  // 自然
  { word: 'SUN',        zh: '太阳',   icon: '☀️', cat: '自然', voice: 'v-en-sun' },
  { word: 'MOON',       zh: '月亮',   icon: '🌙', cat: '自然', voice: 'v-en-moon' },
  { word: 'STAR',       zh: '星星',   icon: '⭐', cat: '自然', voice: 'v-en-star' },
  { word: 'CLOUD',      zh: '白云',   icon: '☁️', cat: '自然', voice: 'v-en-cloud' },
  { word: 'RAIN',       zh: '小雨',   icon: '🌧️', cat: '自然', voice: 'v-en-rain' },
  { word: 'RAINBOW',    zh: '彩虹',   icon: '🌈', cat: '自然', voice: 'v-en-rainbow' },
  // 物品
  { word: 'BOOK',       zh: '书本',   icon: '📖', cat: '物品', voice: 'v-en-book' },
  { word: 'PENCIL',     zh: '铅笔',   icon: '✏️', cat: '物品', voice: 'v-en-pencil' },
  { word: 'BALL',       zh: '皮球',   icon: '⚽', cat: '物品', voice: 'v-en-ball' },
  { word: 'CAR',        zh: '小车',   icon: '🚗', cat: '物品', voice: 'v-en-car' },
  { word: 'TRAIN',      zh: '火车',   icon: '🚂', cat: '物品', voice: 'v-en-train' },
  { word: 'BUS',        zh: '公交车', icon: '🚌', cat: '物品', voice: 'v-en-bus' },
  // 身体
  { word: 'EYE',        zh: '眼睛',   icon: '👁️', cat: '身体', voice: 'v-en-eye' },
  { word: 'NOSE',       zh: '鼻子',   icon: '👃', cat: '身体', voice: 'v-en-nose' },
  { word: 'MOUTH',      zh: '嘴巴',   icon: '👄', cat: '身体', voice: 'v-en-mouth' },
  { word: 'HAND',       zh: '小手',   icon: '✋', cat: '身体', voice: 'v-en-hand' },
  { word: 'FOOT',       zh: '小脚',   icon: '🦶', cat: '身体', voice: 'v-en-foot' },
  { word: 'HEAD',       zh: '脑袋',   icon: '🙂', cat: '身体', voice: 'v-en-head' },
];

function generateEnglishRound(idx = 0, forceMode = null) {
  const target = ENGLISH_WORDS[((idx % ENGLISH_WORDS.length) + ENGLISH_WORDS.length) % ENGLISH_WORDS.length];
  const mode = forceMode || (Math.abs(idx) % 2 === 0 ? 'listen' : 'spell');
  const others = ENGLISH_WORDS.filter((w) => w.word !== target.word).sort(() => Math.random() - 0.5).slice(0, 3);
  const shelf = [target, ...others].sort(() => Math.random() - 0.5);
  // 拼字母糖豆模式：随机挖空 1 个清晰字母，提供 3 颗字母糖豆（1 对 2 错）
  const blankIdx = target.word.length <= 3 ? 1 : (Math.abs(idx) % (target.word.length - 1)) + 1;
  const answerLetter = target.word[blankIdx];
  const alpha = 'AEIOUBCDFGHJKLMNPRSTW'.split('').filter((ch) => ch !== answerLetter).sort(() => Math.random() - 0.5);
  const letterTiles = [answerLetter, alpha[0], alpha[1]].sort(() => Math.random() - 0.5);
  return { mode, target, shelf, blankIdx, answerLetter, letterTiles };
}

// 🎡 拼音风车工坊：4 大一年级高频进阶考点（平翘舌 / 前后鼻音 / 四声调 / 两拼三拼，共 48 题）
const PINYIN_ADV_MODES = [
  {
    id: 'flat_curl',
    title: '平舌音 vs 翘舌音',
    hint: 'z c s 进左边蓝风车，zh ch sh r 进右边橙风车！',
    buckets: [
      { id: 'flat', label: '平舌 z c s', color: '#0284c7' },
      { id: 'curl', label: '翘舌 zh ch sh r', color: '#ea580c' },
    ],
    items: [
      { text: 'zā', bucket: 'flat', voice: 'v-pya-0' }, { text: 'cǎo', bucket: 'flat', voice: 'v-pya-1' }, { text: 'sì', bucket: 'flat', voice: 'v-pya-2' },
      { text: 'zǔ', bucket: 'flat', voice: 'v-pya-3' }, { text: 'sǎn', bucket: 'flat', voice: 'v-pya-4' }, { text: 'cā', bucket: 'flat', voice: 'v-pya-5' },
      { text: 'zhā', bucket: 'curl', voice: 'v-pya-6' }, { text: 'chǎo', bucket: 'curl', voice: 'v-pya-7' }, { text: 'shì', bucket: 'curl', voice: 'v-pya-8' },
      { text: 'rè', bucket: 'curl', voice: 'v-pya-9' }, { text: 'zhú', bucket: 'curl', voice: 'v-pya-10' }, { text: 'shān', bucket: 'curl', voice: 'v-pya-11' },
    ],
  },
  {
    id: 'nasal',
    title: '前鼻音 vs 后鼻音',
    hint: '-n 结尾进左边绿风车，-ng 结尾进右边紫风车！',
    buckets: [
      { id: 'front', label: '前鼻 -n', color: '#16a34a' },
      { id: 'back',  label: '后鼻 -ng', color: '#9333ea' },
    ],
    items: [
      { text: 'an', bucket: 'front', voice: 'v-pya-12' }, { text: 'en', bucket: 'front', voice: 'v-pya-13' }, { text: 'in', bucket: 'front', voice: 'v-pya-14' },
      { text: 'bān', bucket: 'front', voice: 'v-pya-15' }, { text: 'fēn', bucket: 'front', voice: 'v-pya-16' }, { text: 'jīn', bucket: 'front', voice: 'v-pya-17' },
      { text: 'ang', bucket: 'back', voice: 'v-pya-18' }, { text: 'dēng', bucket: 'back', voice: 'v-pya-19' }, { text: 'ing', bucket: 'back', voice: 'v-pya-20' },
      { text: 'bāng', bucket: 'back', voice: 'v-pya-21' }, { text: 'fēng', bucket: 'back', voice: 'v-pya-22' }, { text: 'dōng', bucket: 'back', voice: 'v-pya-23' },
    ],
  },
  {
    id: 'tones',
    title: '四声调小火车过山车',
    hint: '看清声调小帽：一声平 ˉ / 二声扬 ˊ / 三声拐 ˇ / 四声降 ˋ！',
    buckets: [
      { id: 't1', label: '一声 ˉ', color: '#0284c7' },
      { id: 't2', label: '二声 ˊ', color: '#16a34a' },
      { id: 't3', label: '三声 ˇ', color: '#d97706' },
      { id: 't4', label: '四声 ˋ', color: '#dc2626' },
    ],
    items: [
      { text: 'mā', bucket: 't1', voice: 'v-pya-24' }, { text: 'bā', bucket: 't1', voice: 'v-pya-25' }, { text: 'yī', bucket: 't1', voice: 'v-pya-26' },
      { text: 'má', bucket: 't2', voice: 'v-pya-27' }, { text: 'bá', bucket: 't2', voice: 'v-pya-28' }, { text: 'yí', bucket: 't2', voice: 'v-pya-29' },
      { text: 'mǎ', bucket: 't3', voice: 'v-pya-30' }, { text: 'bǎ', bucket: 't3', voice: 'v-pya-31' }, { text: 'yǐ', bucket: 't3', voice: 'v-pya-32' },
      { text: 'mà', bucket: 't4', voice: 'v-pya-33' }, { text: 'bà', bucket: 't4', voice: 'v-pya-34' }, { text: 'yì', bucket: 't4', voice: 'v-pya-35' },
    ],
  },
  {
    id: 'split',
    title: '两拼音节 vs 三拼音节',
    hint: '中间带介母 i / u / ü 的是三拼音节（如 guā / xiǎo）！',
    buckets: [
      { id: 'two',   label: '两拼音节', color: '#0891b2' },
      { id: 'three', label: '三拼音节', color: '#db2777' },
    ],
    items: [
      { text: 'gā', bucket: 'two', voice: 'v-pya-36' }, { text: 'bāo', bucket: 'two', voice: 'v-pya-37' }, { text: 'xiē', bucket: 'two', voice: 'v-pya-38' },
      { text: 'kāi', bucket: 'two', voice: 'v-pya-39' }, { text: 'dà', bucket: 'two', voice: 'v-pya-40' }, { text: 'fēi', bucket: 'two', voice: 'v-pya-41' },
      { text: 'guā', bucket: 'three', voice: 'v-pya-42' }, { text: 'huā', bucket: 'three', voice: 'v-pya-43' }, { text: 'xiǎo', bucket: 'three', voice: 'v-pya-44' },
      { text: 'qiáo', bucket: 'three', voice: 'v-pya-45' }, { text: 'jiā', bucket: 'three', voice: 'v-pya-46' }, { text: 'shuō', bucket: 'three', voice: 'v-pya-47' },
    ],
  },
];

function generatePinyinAdvRound(idx = 0) {
  const mode = PINYIN_ADV_MODES[((idx % PINYIN_ADV_MODES.length) + PINYIN_ADV_MODES.length) % PINYIN_ADV_MODES.length];
  const pool = mode.items.slice().sort(() => Math.random() - 0.5);
  // 保证至少涵盖每个漏斗各 1 个木牌，共 4 块木牌节奏轻快
  const picked = [];
  for (const b of mode.buckets) {
    const found = pool.find((it) => it.bucket === b.id && !picked.includes(it));
    if (found && picked.length < 4) picked.push(found);
  }
  for (const it of pool) {
    if (picked.length >= 4) break;
    if (!picked.includes(it)) picked.push(it);
  }
  return {
    id: mode.id,
    title: mode.title,
    hint: mode.hint,
    buckets: mode.buckets,
    items: picked.sort(() => Math.random() - 0.5),
  };
}

// 🏮 竹林古诗茶亭：自动联动当前生效抽背诗单（近期 15 首 / 全量 79 首），支持「飞花对下句印章」与「诗意选画扇」！
const POEM_FAN_SCENES = [
  { key: 'goose',   match: ['咏鹅'],           icon: '🦢💦🌊', label: '白鹅浮绿水' },
  { key: 'lotus',   match: ['江南', '小池', '池上', '晓出'], icon: '🪷🐟🛶', label: '莲叶戏小鱼' },
  { key: 'prairie', match: ['敕勒歌'],         icon: '🌿☁️🐄', label: '风吹见牛羊' },
  { key: 'willow',  match: ['咏柳', '村居'],   icon: '🌿✂️🌬️', label: '春风绿丝绦' },
  { key: 'wind',    match: ['风'],             icon: '🍂🌸🎋', label: '秋叶竹林风' },
  { key: 'spring',  match: ['春晓'],           icon: '🌸🐦🌧️', label: '春眠闻啼鸟' },
  { key: 'tower',   match: ['登鹳雀楼'],       icon: '🌅🏔️🌊', label: '落日黄河楼' },
  { key: 'frontier',match: ['凉州词', '出塞'], icon: '🌙🐎🏜️', label: '明月玉门关' },
  { key: 'home',    match: ['回乡偶书'],       icon: '🏡🧒👴', label: '笑问客何来' },
  { key: 'farewell',match: ['送元二', '芙蓉楼', '赠汪伦'], icon: '🍷🌿⛵', label: '阳关送故人' },
  { key: 'deer',    match: ['鹿柴'],           icon: '🌲🦌☀️', label: '深林照青苔' },
  { key: 'time',    match: ['长歌行'],         icon: '🌻🌊⏳', label: '少壮惜光阴' },
];

function generatePoemTeaRound(pool = [], idx = 0) {
  const list = Array.isArray(pool) && pool.length >= 3 ? pool : [];
  if (!list.length) return null;
  const target = list[((idx % list.length) + list.length) % list.length];
  const lines = (Array.isArray(target.fullLines) && target.fullLines.length >= 2) ? target.fullLines : target.lines;
  const pairIdx = Math.floor(Math.abs(idx) / list.length) % Math.max(1, Math.floor(lines.length / 2));
  const promptLine = lines[pairIdx * 2] || lines[0];
  const answerLine = lines[pairIdx * 2 + 1] || lines[1];
  const fanMatch = POEM_FAN_SCENES.find((s) => s.match.some((m) => target.title.includes(m)));
  const useFan = Boolean(fanMatch) && Math.abs(idx) % 3 === 2;

  if (useFan) {
    const wrongFans = POEM_FAN_SCENES.filter((s) => s.key !== fanMatch.key).sort(() => Math.random() - 0.5).slice(0, 2);
    const fans = [
      { ...fanMatch, correct: true },
      ...wrongFans.map((f) => ({ ...f, correct: false })),
    ].sort(() => Math.random() - 0.5);
    return { mode: 'fan', poem: target, promptLine, answerLine, fans };
  }

  const wrongLines = list
    .filter((p) => p.id !== target.id)
    .map((p) => {
      const pl = (Array.isArray(p.fullLines) && p.fullLines.length >= 2) ? p.fullLines : p.lines;
      return pl[1] || pl[0];
    })
    .filter((ln) => ln && ln !== answerLine && ln !== promptLine)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  const stamps = [
    { text: answerLine, correct: true },
    ...wrongLines.map((t) => ({ text: t, correct: false })),
  ].sort(() => Math.random() - 0.5);
  return { mode: 'couplet', poem: target, promptLine, answerLine, stamps };
}

// 🏮 整首古诗逐句书写补全规则（把整首诗从第 1 句到末句全部写出来；超 7 句长诗如《长歌行》自动分上下阕各 5 句）
function buildFullPoemFillSteps(poem, partIdx = 0) {
  if (!poem) return null;
  const allLines = (Array.isArray(poem.fullLines) && poem.fullLines.length >= 2) ? poem.fullLines : (poem.lines || []);
  const needSplit = allLines.length > 7;
  const half = needSplit ? Math.ceil(allLines.length / 2) : allLines.length;
  const part = needSplit ? (Math.abs(partIdx) % 2) : 0;
  const lines = needSplit ? (part === 0 ? allLines.slice(0, half) : allLines.slice(half)) : allLines.slice();
  const distractorPool = [
    '春风', '明月', '白云', '青山', '流水', '花落', '杨柳', '江南',
    '黄牛', '深林', '青苔', '玉门', '故人', '清波', '红掌', '牛羊',
    '天地', '星辰', '长河', '归去', '斜阳', '孤城', '霜叶', '碧水',
  ];
  const singlePool = ['风', '月', '山', '水', '花', '春', '云', '鸟', '林', '雪', '天', '日'];
  const steps = lines.map((line, li) => {
    const chars = [...line];
    const blankLen = chars.length <= 4 ? 1 : 2;
    const startIdx = chars.length <= 4
      ? Math.max(0, chars.length - 1)
      : (li % 2 === 0 ? Math.max(1, chars.length - 2) : Math.min(2, chars.length - 2));
    const answer = chars.slice(startIdx, startIdx + blankLen).join('');
    const pool = (blankLen === 1 ? [...(poem.distractors || []), ...singlePool] : distractorPool)
      .filter((x) => x !== answer && !line.includes(x));
    const wrongs = [];
    for (let k = 0; wrongs.length < 2 && k < pool.length; k++) {
      const pick = pool[(li * 5 + k * 3 + (poem.id || 0)) % pool.length];
      if (!wrongs.includes(pick)) wrongs.push(pick);
    }
    const choices = [
      { text: answer, correct: true },
      ...wrongs.map((t) => ({ text: t, correct: false })),
    ].sort(() => Math.random() - 0.5);
    return {
      lineIdx: li,
      line,
      prefix: chars.slice(0, startIdx).join(''),
      blank: answer,
      suffix: chars.slice(startIdx + blankLen).join(''),
      choices,
    };
  });
  return {
    poem,
    lines,
    part,
    totalParts: needSplit ? 2 : 1,
    steps,
  };
}

function pay(cash, price, given) {
  if (given > cash || given < price) return null;
  return cash - price;
}

// 🛒 炮弹仓库购物车汇总与防超支校验（支持一次囤多箱炮弹/维修/护盾合并结账）
function summarizeCart(entries = []) {
  const lines = [];
  let totalPrice = 0;
  let totalQty = 0;
  for (const it of (entries || [])) {
    if (!it) continue;
    const qty = Math.max(0, Math.floor(Number(it.qty) || 0));
    const unitPrice = Math.max(0, Math.round(Number(it.unitPrice) || 0));
    if (qty <= 0) continue;
    const subtotal = unitPrice * qty;
    totalPrice += subtotal;
    totalQty += qty;
    lines.push({ ...it, qty, unitPrice, subtotal });
  }
  return { totalPrice, totalQty, lines };
}

function canAddToCart(cashFen, currentTotalFen, unitPrice, addQty = 1) {
  const q = Math.max(1, Math.floor(Number(addQty) || 1));
  const u = Math.max(0, Math.round(Number(unitPrice) || 0));
  const cur = Math.max(0, Math.round(Number(currentTotalFen) || 0));
  const cash = Math.max(0, Math.round(Number(cashFen) || 0));
  return cur + u * q <= cash;
}

function stage(n, chosenScene = null, chosenLayout = null) {
  const num = Math.max(1, Math.floor(Number(n) || 1));
  const sc = chosenScene || sceneForStage(num);
  const lay = chosenLayout || layoutForStage(num);
  const landmark = LANDMARKS[lay.landmark] || LANDMARKS.windmill;
  return {
    zone: Math.floor((num - 1) / 4) % 3,
    boss: num % 4 === 0,
    scene: sc,
    layout: lay,
    landmark,
    timeLimit: stageTimeLimit(num),
    deck: shellDeck(num),
    name: `${sc.label} · ${lay.label}`,
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    SHELL_TYPES,
    RMB_BILLS,
    LANDMARKS,
    RESCUE_DIRECTIONS,
    rescueDirectionSet,
    usesCompass,
    usesBridgeLandmark,
    POEM_STAGES,
    shouldRunPoemStage,
    poemForStage,
    buildPoemTargets,
    checkPoemShot,
    shellCooldown,
    rescueRewardAfterMisses,
    SCENES,
    MAP_LAYOUTS,
    pickRandomScene,
    pickRandomLayout,
    sceneForStage,
    layoutForStage,
    riverPondCenters,
    buildLayoutBlocks,
    waveTimeLimit,
    stageTimeLimit,
    BASE_BUILDINGS,
    PARK_GAME_REWARDS,
    PARK_ENTRY_FEES,
    GREENHOUSE_COSTS,
    waveRepairFee,
    CLAW_COST,
    CLAW_RARE_PETS,
    CLAW_QUESTIONS,
    generateClawRound,
    PET_HATS,
    PARK_DECORS,
    isMonumentDecor,
    getMonumentDecors,
    TOUR_TRAIN_CONFIG,
    POSTCARD_FRAMES,
    WEATHER_WAND_PRICE,
    PARK_WEATHERS,
    TANK_UPGRADES,
    tankUpgradeCost,
    playerMaxHp,
    playerArmorReduction,
    playerSpeedMult,
    enemyStageDamage,
    PARTY_SHOP_ITEMS,
    FERRY_TIERS,
    CAR_TIERS,
    HELI_TIERS,
    rollGoldenEggPet,
    normalizePlacedDecors,
    decorRefundAmount,
    isValidDecorSpot,
    findSafeDecorSpot,
    calcBankInterest,
    accrueBankOnStageClear,
    GREENHOUSE_PLANTS,
    GEM_CATALOG,
    generateRulerQuestion,
    ANIMAL_WISHES,
    pickAnimalWish,
    completeAnimalWish,
    waveTimeBonus,
    createShufflePicker,
    CLOCK_PRESETS,
    generateClockRound,
    checkClockChoice,
    PATTERN_BANK,
    generatePatternRound,
    checkPatternChoice,
    MUSIC_NOTES,
    MUSIC_MELODIES,
    generateMusicRound,
    BUBBLE_CHALLENGES,
    matchesBubbleChallenge,
    generateBubbleRound,
    SORT_ROUNDS,
    MULTI_SORT_SETS,
    checkMultiSort,
    generateSortRound,
    checkSortChoice,
    TANK_SKINS,
    TANK_TOPPERS,
    TANK_BARRELS,
    TANK_FRONTS,
    TANK_DECALS,
    TANK_TRAILS,
    TANK_SHELLS,
    PARK_MAX_VISIBLE,
    normalizeParkAnimal,
    crownCoinValue,
    animalCoinValue,
    consolidateParkAnimals,
    addAnimalToPark,
    buildAnimalCodex,
    findEvolvableGroup,
    evolveGroup,
    growAnimal,
    visibleParkAnimals,
    generateFairFeedRound,
    checkFairShare,
    INITIAL_AMMO,
    perks,
    shellDeck,
    unlockedShopShells,
    pickEnemyTarget,
    applyShellHit,
    wouldOvershoot,
    pickEnemyAtPoint,
    heal,
    money,
    splitToBills,
    enemyKillReward,
    rescueReward,
    applyWrongPenalty,
    unlockedEnemyTypes,
    matchesParityShield,
    checkTwinTargetOrder,
    airdropShellReward,
    PINYIN_SHENGMU,
    PINYIN_YUNMU,
    PINYIN_ZHENGTI,
    PINYIN_SHELLS,
    PINYIN_FORMS,
    PINYIN_CONFUSABLES,
    classifyPinyin,
    matchesPinyinShell,
    pinyinWaveCount,
    pinyinWaveReward,
    buildPinyinWaveQueue,
    ENGLISH_SPEAK_SCENES,
    matchEnglishSentence,
    ENGLISH_WORDS,
    generateEnglishRound,
    PINYIN_ADV_MODES,
    generatePinyinAdvRound,
    POEM_FAN_SCENES,
    generatePoemTeaRound,
    buildFullPoemFillSteps,
    pay,
    summarizeCart,
    canAddToCart,
    stage,
  };
}
