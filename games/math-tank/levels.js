// 算术坦克大战 · 5 大一年级知识点题目生成 + 共用元角分钱包

export const WALLET_KEY = 'kid_games_wallet_jiao';
export const UPGRADES_KEY = 'kid_games_tank_upgrades';

export const MODES = [
  { id: 'calc20', icon: '➕', name: '加减炮台', badge: '20以内加减' },
  { id: 'make10', icon: '🔟', name: '凑十破盾', badge: '凑十法' },
  { id: 'compare', icon: '⚖️', name: '单双比大小', badge: '单双数/比较' },
  { id: 'shapes', icon: '🔷', name: '图形破防', badge: '认识图形' },
  { id: 'direction', icon: '🧭', name: '方位空投', badge: '上下左右+硬币' },
];

export const SHAPE_LIST = [
  { id: 'circle', name: '圆形', icon: '⭕', color: '#EF4444' },
  { id: 'square', name: '正方形', icon: '🟧', color: '#F59E0B' },
  { id: 'triangle', name: '三角形', icon: '🔺', color: '#0EA5E9' },
  { id: 'rect', name: '长方形', icon: '🟩', color: '#10B981' },
];

export const SHOP_ITEMS = [
  {
    id: 'turbo',
    icon: '⚡',
    name: '涡轮履带',
    priceJiao: 8,
    desc: '坦克跑得更快更灵活',
  },
  {
    id: 'twin',
    icon: '🔫',
    name: '双发炮管',
    priceJiao: 15,
    desc: '一次发射两枚彩色炮弹',
  },
  {
    id: 'shield',
    icon: '🛡️',
    name: '金钟罩护盾',
    priceJiao: 20,
    desc: '帅气光环 + 每次得分多赚 2 角',
  },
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
    // 忽略隐私模式
  }
}

export function loadUpgrades() {
  try {
    const raw = window.localStorage.getItem(UPGRADES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUpgrades(list) {
  try {
    window.localStorage.setItem(UPGRADES_KEY, JSON.stringify(list));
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

function uniqueDistractors(answer, count, minVal = 1, maxVal = 20) {
  const set = new Set([answer]);
  const offsets = shuffle([-3, -2, -1, 1, 2, 3, 4, -4, 5, -5]);
  for (const off of offsets) {
    if (set.size >= count + 1) break;
    const cand = answer + off;
    if (cand >= minVal && cand <= maxVal) set.add(cand);
  }
  while (set.size < count + 1) {
    set.add(randInt(minVal, maxVal));
  }
  set.delete(answer);
  return [...set].slice(0, count);
}

/**
 * 为指定模式生成一轮关卡任务
 */
export function generateWave(modeId) {
  if (modeId === 'calc20') {
    const isAdd = Math.random() < 0.6;
    let a, b, answer, expr;
    if (isAdd) {
      a = randInt(2, 13);
      b = randInt(2, Math.min(9, 20 - a));
      answer = a + b;
      expr = `${a} + ${b} = ?`;
    } else {
      a = randInt(6, 20);
      b = randInt(1, Math.min(9, a - 1));
      answer = a - b;
      expr = `${a} - ${b} = ?`;
    }
    const wrong = uniqueDistractors(answer, 3, 0, 20);
    const targets = shuffle([
      { label: String(answer), isCorrect: true, color: '#3B82F6' },
      ...wrong.map((n, i) => ({
        label: String(n),
        isCorrect: false,
        color: ['#F97316', '#8B5CF6', '#EC4899'][i % 3],
      })),
    ]);
    return {
      modeId,
      title: `算一算：${expr}`,
      sub: '找到答案正确的敌方坦克，开炮击中它！',
      voice: `${a}${isAdd ? '加' : '减'}${b}等于几？打中正确答案的坦克！`,
      successVoice: `太棒了！${a}${isAdd ? '加' : '减'}${b}等于${answer}！`,
      rewardJiao: 3,
      targets,
    };
  }

  if (modeId === 'make10') {
    const bossNum = randInt(1, 9);
    const need = 10 - bossNum;
    const wrong = uniqueDistractors(need, 2, 1, 9);
    const crates = shuffle([
      { value: need, isCorrect: true },
      ...wrong.map((v) => ({ value: v, isCorrect: false })),
    ]);
    return {
      modeId,
      title: `凑十破盾：Boss 护盾是【${bossNum}】`,
      sub: `先开车去捡能和 ${bossNum} 凑成 10 的炮弹箱，再轰碎 Boss！`,
      voice: `Boss 护盾是 ${bossNum}，先捡能凑成 10 的炮弹，再开炮！`,
      successVoice: `好厉害！${bossNum} 和 ${need} 凑成 10，成功破盾！`,
      rewardJiao: 5,
      bossNum,
      needAmmo: need,
      crates,
    };
  }

  if (modeId === 'compare') {
    const variants = ['odd', 'even', 'max', 'min'];
    const kind = variants[randInt(0, variants.length - 1)];

    if (kind === 'odd' || kind === 'even') {
      const wantOdd = kind === 'odd';
      const correctPool = shuffle(
        Array.from({ length: 19 }, (_, i) => i + 1).filter((n) => (n % 2 === 1) === wantOdd)
      ).slice(0, 2);
      const wrongPool = shuffle(
        Array.from({ length: 19 }, (_, i) => i + 1).filter((n) => (n % 2 === 1) !== wantOdd)
      ).slice(0, 2);
      const targets = shuffle([
        ...correctPool.map((n) => ({ label: String(n), isCorrect: true, color: '#0EA5E9' })),
        ...wrongPool.map((n) => ({ label: String(n), isCorrect: false, color: '#F97316' })),
      ]);
      const label = wantOdd ? '单数' : '双数';
      return {
        modeId,
        title: `找出所有【${label}】坦克（2 辆）`,
        sub: wantOdd ? '提示：1、3、5、7、9 结尾的是单数' : '提示：0、2、4、6、8 结尾的是双数',
        voice: `请找出并击中所有的${label}坦克！`,
        successVoice: `全打中啦！你把${label}认得真准！`,
        rewardJiao: 4,
        targets,
      };
    }

    const nums = shuffle(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, 4);
    const goal = kind === 'max' ? Math.max(...nums) : Math.min(...nums);
    const targets = nums.map((n, i) => ({
      label: String(n),
      isCorrect: n === goal,
      color: ['#3B82F6', '#F97316', '#8B5CF6', '#10B981'][i % 4],
    }));
    const word = kind === 'max' ? '最大' : '最小';
    return {
      modeId,
      title: `比大小：轰开数字【${word}】的坦克`,
      sub: '看清所有敌方坦克身上的数字，挑出目标开炮！',
      voice: `比一比，打中数字${word}的那辆坦克！`,
      successVoice: `真棒！${goal} 是这一轮里${word}的数！`,
      rewardJiao: 3,
      targets,
    };
  }

  if (modeId === 'shapes') {
    const picked = shuffle(SHAPE_LIST).slice(0, 3);
    const targets = picked.map((s) => ({
      label: s.name,
      shapeId: s.id,
      shapeIcon: s.icon,
      color: s.color,
      isCorrect: true,
    }));
    return {
      modeId,
      title: '图形破防：切换同形状炮弹击破护盾！',
      sub: '点击下方炮弹图标（或按数字键 1-4）切弹，用同形状炮弹打碎对应护盾。',
      voice: '选好和敌人护盾一样形状的炮弹，把它们全部击破！',
      successVoice: '图形小达人！所有护盾都被击破啦！',
      rewardJiao: 5,
      targets,
    };
  }

  // direction 模式：上下左右 + 硬币空投
  const zones = [
    { id: 'tl', name: '左上方', x: 0.16, y: 0.2 },
    { id: 'tr', name: '右上方', x: 0.84, y: 0.2 },
    { id: 'bl', name: '左下方', x: 0.16, y: 0.82 },
    { id: 'br', name: '右下方', x: 0.84, y: 0.82 },
    { id: 'top', name: '正上方', x: 0.5, y: 0.16 },
    { id: 'left', name: '正左边', x: 0.14, y: 0.5 },
    { id: 'right', name: '正右边', x: 0.86, y: 0.5 },
  ];
  const chosen = zones[randInt(0, zones.length - 1)];
  const coinChoices = [
    { value: 1, label: '1角' },
    { value: 5, label: '5角' },
    { value: 10, label: '1元' },
  ];
  const coin = coinChoices[randInt(0, coinChoices.length - 1)];
  return {
    modeId,
    title: `方位空投：快去【${chosen.name}】捡走 ${coin.label} 硬币！`,
    sub: '用方向键（或直接点目标方向）把坦克开到空投箱上领金币！',
    voice: `雷达发现空投！${coin.label}硬币落在了${chosen.name}，快开车去捡！`,
    successVoice: `收到 ${coin.label}！你的方向感真棒！`,
    rewardJiao: coin.value,
    drop: { ...chosen, coinLabel: coin.label, coinValue: coin.value },
    decoys: zones
      .filter((z) => z.id !== chosen.id)
      .slice(0, 2)
      .map((z) => ({ ...z })),
  };
}
