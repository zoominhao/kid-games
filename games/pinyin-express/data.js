// Curated 1st-grade Mandarin Pinyin dataset across 4 interactive railway stations
// Every tone mark, spelling rule, and mnemonic verified against 《汉语拼音方案》.

export const TONE_META = [
  { tone: 1, mark: 'ˉ', name: '一声平', track: '平平直轨', example: 'ā' },
  { tone: 2, mark: 'ˊ', name: '二声扬', track: '冲上山坡', example: 'á' },
  { tone: 3, mark: 'ˇ', name: '三声拐弯', track: '先下再上', example: 'ǎ' },
  { tone: 4, mark: 'ˋ', name: '四声降', track: '呼啸滑梯', example: 'à' },
];

const VOWEL_TONES = {
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

// Apply standard Mandarin tone mark rule: a > o/e > second of i/u
export function applyTone(finalStr, tone) {
  if (!finalStr || tone < 1 || tone > 4) return finalStr || '';
  const idx = tone - 1;
  if (finalStr.includes('a')) return finalStr.replace('a', VOWEL_TONES.a[idx]);
  if (finalStr.includes('o')) return finalStr.replace('o', VOWEL_TONES.o[idx]);
  if (finalStr.includes('e')) return finalStr.replace('e', VOWEL_TONES.e[idx]);
  if (finalStr.includes('iu')) return finalStr.replace('u', VOWEL_TONES.u[idx]);
  if (finalStr.includes('ui')) return finalStr.replace('i', VOWEL_TONES.i[idx]);
  for (const v of ['i', 'u', 'ü']) {
    if (finalStr.includes(v)) return finalStr.replace(v, VOWEL_TONES[v][idx]);
  }
  return finalStr;
}

// Station 1: 声调过山车 (4 tone tracks)
export const TONE_ITEMS = [
  { id: 't-ma1', icon: '👩', word: '妈妈', base: 'ma', syllable: 'mā', tone: 1, voiceId: 's1-ma1' },
  { id: 't-ba2', icon: '🥕', word: '拔萝卜', base: 'ba', syllable: 'bá', tone: 2, voiceId: 's1-ba2' },
  { id: 't-ma3', icon: '🐴', word: '小马', base: 'ma', syllable: 'mǎ', tone: 3, voiceId: 's1-ma3' },
  { id: 't-ba4', icon: '👨', word: '爸爸', base: 'ba', syllable: 'bà', tone: 4, voiceId: 's1-ba4' },
  { id: 't-yi1', icon: '1️⃣', word: '数字一', base: 'yi', syllable: 'yī', tone: 1, voiceId: 's1-yi1' },
  { id: 't-yi2', icon: '👩‍🦰', word: '阿姨', base: 'yi', syllable: 'yí', tone: 2, voiceId: 's1-yi2' },
  { id: 't-yi3', icon: '🪑', word: '椅子', base: 'yi', syllable: 'yǐ', tone: 3, voiceId: 's1-yi3' },
  { id: 't-tu4', icon: '🐰', word: '小兔', base: 'tu', syllable: 'tù', tone: 4, voiceId: 's1-tu4' },
];

// Station 2: 拼读小火车 (Initial + Final + Tone)
export const BLEND_ITEMS = [
  {
    id: 'b-mao1', icon: '🐱', word: '小猫', syllable: 'māo',
    initial: 'm', final: 'ao', tone: 1,
    initialOpts: ['m', 'b', 'n'], finalOpts: ['ao', 'ou', 'ai'],
    voiceId: 's2-mao1',
  },
  {
    id: 'b-niu2', icon: '🐮', word: '小牛', syllable: 'niú',
    initial: 'n', final: 'iu', tone: 2,
    initialOpts: ['n', 'l', 'm'], finalOpts: ['iu', 'ui', 'ou'],
    voiceId: 's2-niu2',
  },
  {
    id: 'b-ma3', icon: '🐴', word: '小马', syllable: 'mǎ',
    initial: 'm', final: 'a', tone: 3,
    initialOpts: ['m', 'p', 'd'], finalOpts: ['a', 'o', 'e'],
    voiceId: 's2-ma3',
  },
  {
    id: 'b-tu4', icon: '🐰', word: '小兔', syllable: 'tù',
    initial: 't', final: 'u', tone: 4,
    initialOpts: ['t', 'd', 'n'], finalOpts: ['u', 'o', 'a'],
    voiceId: 's2-tu4',
  },
  {
    id: 'b-zhu1', icon: '🐷', word: '小猪', syllable: 'zhū',
    initial: 'zh', final: 'u', tone: 1,
    initialOpts: ['zh', 'z', 'ch'], finalOpts: ['u', 'a', 'i'],
    voiceId: 's2-zhu1',
  },
  {
    id: 'b-gui1', icon: '🐢', word: '乌龟', syllable: 'guī',
    initial: 'g', final: 'ui', tone: 1,
    initialOpts: ['g', 'k', 'h'], finalOpts: ['ui', 'iu', 'ei'],
    voiceId: 's2-gui1',
  },
  {
    id: 'b-li2', icon: '🍐', word: '鸭梨', syllable: 'lí',
    initial: 'l', final: 'i', tone: 2,
    initialOpts: ['l', 'n', 'd'], finalOpts: ['i', 'u', 'e'],
    voiceId: 's2-li2',
  },
  {
    id: 'b-wa1', icon: '🐸', word: '青蛙', syllable: 'wā',
    initial: 'w', final: 'a', tone: 1,
    initialOpts: ['w', 'y', 'm'], finalOpts: ['a', 'o', 'u'],
    voiceId: 's2-wa1',
  },
];

// Station 3: 易混道岔站 (b/d/p/q, z/zh, s/sh, n/l)
export const SWITCH_ITEMS = [
  {
    id: 'sw-ba4', icon: '👨', word: '爸爸', tail: 'à', answer: 'b', syllable: 'bà',
    tip: '右下半圆 b b b，像听广播！',
    tracks: [
      { letter: 'b', hint: '右下半圆' },
      { letter: 'd', hint: '左下半圆' },
      { letter: 'p', hint: '右上半圆' },
      { letter: 'q', hint: '左上半圆' },
    ],
    voiceId: 's3-ba4',
  },
  {
    id: 'sw-da4', icon: '🐘', word: '大象', tail: 'à', answer: 'd', syllable: 'dà',
    tip: '左下半圆 d d d，小马蹄印！',
    tracks: [
      { letter: 'b', hint: '右下半圆' },
      { letter: 'd', hint: '左下半圆' },
      { letter: 'p', hint: '右上半圆' },
      { letter: 'q', hint: '左上半圆' },
    ],
    voiceId: 's3-da4',
  },
  {
    id: 'sw-pa2', icon: '⛰️', word: '爬山', tail: 'á', answer: 'p', syllable: 'pá',
    tip: '右上半圆 p p p，上山坡泼水！',
    tracks: [
      { letter: 'b', hint: '右下半圆' },
      { letter: 'd', hint: '左下半圆' },
      { letter: 'p', hint: '右上半圆' },
      { letter: 'q', hint: '左上半圆' },
    ],
    voiceId: 's3-pa2',
  },
  {
    id: 'sw-qi2', icon: '🚩', word: '红旗', tail: 'í', answer: 'q', syllable: 'qí',
    tip: '左上半圆 q q q，像圆气球！',
    tracks: [
      { letter: 'b', hint: '右下半圆' },
      { letter: 'd', hint: '左下半圆' },
      { letter: 'p', hint: '右上半圆' },
      { letter: 'q', hint: '左上半圆' },
    ],
    voiceId: 's3-qi2',
  },
  {
    id: 'sw-zhu1', icon: '🐷', word: '小猪', tail: 'ū', answer: 'zh', syllable: 'zhū',
    tip: '小猪 zhū 是翘舌音，舌尖轻轻卷起来！',
    tracks: [
      { letter: 'z', hint: '平舌音' },
      { letter: 'zh', hint: '翘舌音' },
    ],
    voiceId: 's3-zhu1',
  },
  {
    id: 'sw-san3', icon: '☂️', word: '雨伞', tail: 'ǎn', answer: 's', syllable: 'sǎn',
    tip: '雨伞 sǎn 是平舌音，舌尖平平的！',
    tracks: [
      { letter: 's', hint: '平舌音' },
      { letter: 'sh', hint: '翘舌音' },
    ],
    voiceId: 's3-san3',
  },
  {
    id: 'sw-shan1', icon: '🏔️', word: '高山', tail: 'ān', answer: 'sh', syllable: 'shān',
    tip: '高山 shān 是翘舌音，舌尖向上翘！',
    tracks: [
      { letter: 's', hint: '平舌音' },
      { letter: 'sh', hint: '翘舌音' },
    ],
    voiceId: 's3-shan1',
  },
  {
    id: 'sw-li2', icon: '🍐', word: '鸭梨', tail: 'í', answer: 'l', syllable: 'lí',
    tip: '鸭梨 lí 是边音 l，不是鼻音 n 哦！',
    tracks: [
      { letter: 'n', hint: '鼻音（鼻子出气）' },
      { letter: 'l', hint: '边音（舌边出气）' },
    ],
    voiceId: 's3-li2',
  },
];

// Station 4: 标调小帽子 & 小鱼 ü 摘墨镜规则
export const RULE_ITEMS = [
  {
    id: 'r-hao3', kind: 'hat', icon: '👍', word: '真好',
    letters: ['h', 'a', 'o'], vowelIndices: [1, 2], answerIndex: 1, tone: 3, result: 'hǎo',
    rhyme: '标调歌：有 a 不放过！帽子稳稳戴在 a 头上！',
    voiceId: 's4-hao3',
  },
  {
    id: 'r-xue2', kind: 'hat', icon: '🎒', word: '学习',
    letters: ['x', 'u', 'e'], vowelIndices: [1, 2], answerIndex: 2, tone: 2, result: 'xué',
    rhyme: '标调歌：没有 a，找 o e！帽子戴在 e 头上！',
    voiceId: 's4-xue2',
  },
  {
    id: 'r-liu4', kind: 'hat', icon: '6️⃣', word: '数字六',
    letters: ['l', 'i', 'u'], vowelIndices: [1, 2], answerIndex: 2, tone: 4, result: 'liù',
    rhyme: '标调歌：i u 并列标在后！u 在后面，帽子戴在 u 头上！',
    voiceId: 's4-liu4',
  },
  {
    id: 'r-gui1', kind: 'hat', icon: '🐢', word: '乌龟',
    letters: ['g', 'u', 'i'], vowelIndices: [1, 2], answerIndex: 2, tone: 1, result: 'guī',
    rhyme: '标调歌：i u 并列标在后！i 在后面，帽子戴在 i 头上！',
    voiceId: 's4-gui1',
  },
  {
    id: 'r-ju2', kind: 'dots', icon: '🌼', word: '菊花',
    initial: 'j', tone: 2, dropDots: true, result: 'jú', wrongResult: 'jǘ',
    rhyme: '小 ü 见到 j q x，有礼貌地摘掉两点小墨镜！写作 jú！',
    voiceId: 's4-ju2',
  },
  {
    id: 'r-qu4', kind: 'dots', icon: '🚶', word: '出去',
    initial: 'q', tone: 4, dropDots: true, result: 'qù', wrongResult: 'qǜ',
    rhyme: '小 ü 见到 j q x，摘掉两点小墨镜！写作 qù！',
    voiceId: 's4-qu4',
  },
  {
    id: 'r-nv3', kind: 'dots', icon: '👧', word: '女孩',
    initial: 'n', tone: 3, dropDots: false, result: 'nǚ', wrongResult: 'nǔ',
    rhyme: '小 ü 见到 n 和 l，不能摘墨镜哦，不然就变成 nǔ 啦！写作 nǚ！',
    voiceId: 's4-nv3',
  },
  {
    id: 'r-lv4', kind: 'dots', icon: '🌿', word: '绿色',
    initial: 'l', tone: 4, dropDots: false, result: 'lǜ', wrongResult: 'lù',
    rhyme: '小 ü 见到 n 和 l，留着两点小墨镜！写作 lǜ！',
    voiceId: 's4-lv4',
  },
];
