// 部编版小学生必背古诗 79 首全量配置（含 15 首近期抽背全诗）
// 每首包含：id、grade（年级）、title、author、lines（经典名句）、fullLines（完整全诗，破封印逐句打全）、splitAt（双层封印第1层震碎句数）、distractors（干扰字）、voice（MiniMax 真人音轨）
// ✅ 近期重点抽背配置：默认 2026-12-29 起连续 10 天循环抽背这 15 首，10 天后自动恢复全部古诗；可随时改日期、天数或诗单！

const POEM_FOCUS_CONFIG = {
  enabled: true,
  startDate: '2026-12-29',
  days: 10,
  // 1.江南 2.长歌行 3.敕勒歌 4.咏鹅 5.风 6.咏柳 7.回乡偶书 8.凉州词(王之涣)
  // 9.登鹳雀楼 10.春晓 11.凉州词(王翰) 12.出塞 13.芙蓉楼送辛渐 14.鹿柴 15.送元二使安西
  ids: [1, 75, 18, 0, 5, 20, 76, 77, 14, 6, 49, 48, 58, 43, 78],
};

const POEM_CATALOG = [
  // ===== 一年级（启蒙短诗，节奏明快）=====
  { id: 0,  grade: 1, title: '咏鹅',       author: '骆宾王', lines: ['白毛浮绿水', '红掌拨清波'], fullLines: ['鹅鹅鹅', '曲项向天歌', '白毛浮绿水', '红掌拨清波'], splitAt: 2, distractors: ['青', '山', '风'], voice: 'v-poem-0' },
  { id: 1,  grade: 1, title: '江南',       author: '汉乐府', lines: ['江南可采莲', '莲叶何田田'], fullLines: ['江南可采莲', '莲叶何田田', '鱼戏莲叶间', '鱼戏莲叶东', '鱼戏莲叶西', '鱼戏莲叶南', '鱼戏莲叶北'], splitAt: 3, distractors: ['山', '水', '花'], voice: 'v-poem-id-1' },
  { id: 2,  grade: 1, title: '画',         author: '王维',   lines: ['远看山有色', '近听水无声'],       distractors: ['鸟', '树', '石'], voice: 'v-poem-5' },
  { id: 3,  grade: 1, title: '悯农（其二）', author: '李绅',   lines: ['锄禾日当午', '汗滴禾下土'],       distractors: ['米', '草', '天'], voice: 'v-poem-3' },
  { id: 4,  grade: 1, title: '古朗月行',   author: '李白',   lines: ['小时不识月', '呼作白玉盘'],       distractors: ['星', '云', '风'], voice: 'v-poem-id-4' },
  { id: 5,  grade: 1, title: '风',         author: '李峤',   lines: ['解落三秋叶', '能开二月花'], fullLines: ['解落三秋叶', '能开二月花', '过江千尺浪', '入竹万竿斜'], splitAt: 2, distractors: ['雨', '雪', '云'], voice: 'v-poem-id-5' },
  { id: 6,  grade: 1, title: '春晓',       author: '孟浩然', lines: ['春眠不觉晓', '处处闻啼鸟'], fullLines: ['春眠不觉晓', '处处闻啼鸟', '夜来风雨声', '花落知多少'], splitAt: 2, distractors: ['云', '叶', '虫'], voice: 'v-poem-2' },
  { id: 7,  grade: 1, title: '赠汪伦',     author: '李白',   lines: ['桃花潭水深千尺', '不及汪伦送我情'], distractors: ['山', '风', '月'], voice: 'v-poem-id-7' },
  { id: 8,  grade: 1, title: '静夜思',     author: '李白',   lines: ['床前明月光', '疑是地上霜'],       distractors: ['星', '花', '云'], voice: 'v-poem-1' },
  { id: 9,  grade: 1, title: '寻隐者不遇', author: '贾岛',   lines: ['松下问童子', '言师采药去'],       distractors: ['竹', '石', '风'], voice: 'v-poem-id-9' },
  { id: 10, grade: 1, title: '池上',       author: '白居易', lines: ['小娃撑小艇', '偷采白莲回'],       distractors: ['鱼', '水', '花'], voice: 'v-poem-id-10' },
  { id: 11, grade: 1, title: '小池',       author: '杨万里', lines: ['小荷才露尖尖角', '早有蜻蜓立上头'], distractors: ['风', '雨', '鱼'], voice: 'v-poem-id-11' },

  // ===== 二年级 =====
  { id: 12, grade: 2, title: '梅花',       author: '王安石', lines: ['墙角数枝梅', '凌寒独自开'],       distractors: ['雪', '风', '竹'], voice: 'v-poem-id-12' },
  { id: 13, grade: 2, title: '小儿垂钓',   author: '胡令能', lines: ['路人借问遥招手', '怕得鱼惊不应人'], distractors: ['水', '船', '风'], voice: 'v-poem-id-13' },
  { id: 14, grade: 2, title: '登鹳雀楼',   author: '王之涣', lines: ['白日依山尽', '黄河入海流'], fullLines: ['白日依山尽', '黄河入海流', '欲穷千里目', '更上一层楼'], splitAt: 2, distractors: ['江', '林', '月'], voice: 'v-poem-4' },
  { id: 15, grade: 2, title: '望庐山瀑布', author: '李白',   lines: ['飞流直下三千尺', '疑是银河落九天'], distractors: ['云', '风', '石'], voice: 'v-poem-id-15' },
  { id: 16, grade: 2, title: '江雪',       author: '柳宗元', lines: ['千山鸟飞绝', '万径人踪灭'],       distractors: ['水', '风', '云'], voice: 'v-poem-id-16' },
  { id: 17, grade: 2, title: '夜宿山寺',   author: '李白',   lines: ['危楼高百尺', '手可摘星辰'],       distractors: ['月', '云', '风'], voice: 'v-poem-id-17' },
  { id: 18, grade: 2, title: '敕勒歌',     author: '北朝民歌', lines: ['天苍苍野茫茫', '风吹草低见牛羊'], fullLines: ['敕勒川阴山下', '天似穹庐', '笼盖四野', '天苍苍野茫茫', '风吹草低见牛羊'], splitAt: 3, distractors: ['马', '花', '水'], voice: 'v-poem-id-18' },
  { id: 19, grade: 2, title: '村居',       author: '高鼎',   lines: ['草长莺飞二月天', '拂堤杨柳醉春烟'], distractors: ['花', '云', '雨'], voice: 'v-poem-id-19' },
  { id: 20, grade: 2, title: '咏柳',       author: '贺知章', lines: ['碧玉妆成一树高', '万条垂下绿丝绦'], fullLines: ['碧玉妆成一树高', '万条垂下绿丝绦', '不知细叶谁裁出', '二月春风似剪刀'], splitAt: 2, distractors: ['花', '云', '雨'], voice: 'v-poem-id-20' },
  { id: 21, grade: 2, title: '赋得古原草送别', author: '白居易', lines: ['离离原上草', '一岁一枯荣'],     distractors: ['风', '花', '山'], voice: 'v-poem-id-21' },
  { id: 22, grade: 2, title: '晓出净慈寺送林子方', author: '杨万里', lines: ['接天莲叶无穷碧', '映日荷花别样红'], distractors: ['水', '风', '云'], voice: 'v-poem-id-22' },
  { id: 23, grade: 2, title: '绝句（两个黄鹂）', author: '杜甫', lines: ['两个黄鹂鸣翠柳', '一行白鹭上青天'], distractors: ['山', '水', '风'], voice: 'v-poem-id-23' },
  { id: 24, grade: 2, title: '悯农（其一）', author: '李绅',   lines: ['春种一粒粟', '秋收万颗子'],       distractors: ['禾', '米', '田'], voice: 'v-poem-id-24' },

  // ===== 三年级 =====
  { id: 25, grade: 3, title: '所见',       author: '袁枚',   lines: ['牧童骑黄牛', '歌声振林樾'],       distractors: ['羊', '树', '风'], voice: 'v-poem-id-25' },
  { id: 26, grade: 3, title: '山行',       author: '杜牧',   lines: ['停车坐爱枫林晚', '霜叶红于二月花'], distractors: ['云', '石', '风'], voice: 'v-poem-id-26' },
  { id: 27, grade: 3, title: '赠刘景文',   author: '苏轼',   lines: ['一年好景君须记', '最是橙黄橘绿时'], distractors: ['春', '花', '风'], voice: 'v-poem-id-27' },
  { id: 28, grade: 3, title: '夜书所见',   author: '叶绍翁', lines: ['萧萧梧叶送寒声', '江上秋风动客情'], distractors: ['雨', '月', '云'], voice: 'v-poem-id-28' },
  { id: 29, grade: 3, title: '望天门山',   author: '李白',   lines: ['天门中断楚江开', '碧水东流至此回'], distractors: ['云', '风', '船'], voice: 'v-poem-id-29' },
  { id: 30, grade: 3, title: '饮湖上初晴后雨', author: '苏轼', lines: ['欲把西湖比西子', '淡妆浓抹总相宜'], distractors: ['山', '风', '花'], voice: 'v-poem-id-30' },
  { id: 31, grade: 3, title: '望洞庭',     author: '刘禹锡', lines: ['湖光秋月两相和', '潭面无风镜未磨'], distractors: ['山', '云', '水'], voice: 'v-poem-id-31' },
  { id: 32, grade: 3, title: '早发白帝城', author: '李白',   lines: ['两岸猿声啼不住', '轻舟已过万重山'], distractors: ['水', '风', '云'], voice: 'v-poem-id-32' },
  { id: 33, grade: 3, title: '采莲曲',     author: '王昌龄', lines: ['荷叶罗裙一色裁', '芙蓉向脸两边开'], distractors: ['水', '风', '花'], voice: 'v-poem-id-33' },
  { id: 34, grade: 3, title: '绝句（迟日江山丽）', author: '杜甫', lines: ['迟日江山丽', '春风花草香'],     distractors: ['鸟', '水', '云'], voice: 'v-poem-id-34' },
  { id: 35, grade: 3, title: '惠崇春江晚景', author: '苏轼',   lines: ['竹外桃花三两枝', '春江水暖鸭先知'], distractors: ['风', '云', '鱼'], voice: 'v-poem-id-35' },
  { id: 36, grade: 3, title: '三衢道中',   author: '曾几',   lines: ['梅子黄时日日晴', '小溪泛尽却山行'], distractors: ['风', '云', '花'], voice: 'v-poem-id-36' },
  { id: 37, grade: 3, title: '忆江南',     author: '白居易', lines: ['日出江花红胜火', '春来江水绿如蓝'], distractors: ['风', '山', '云'], voice: 'v-poem-id-37' },
  { id: 38, grade: 3, title: '元日',       author: '王安石', lines: ['爆竹声中一岁除', '春风送暖入屠苏'], distractors: ['花', '灯', '雪'], voice: 'v-poem-id-38' },
  { id: 39, grade: 3, title: '清明',       author: '杜牧',   lines: ['清明时节雨纷纷', '路上行人欲断魂'], distractors: ['风', '云', '花'], voice: 'v-poem-id-39' },
  { id: 40, grade: 3, title: '九月九日忆山东兄弟', author: '王维', lines: ['独在异乡为异客', '每逢佳节倍思亲'], distractors: ['风', '月', '山'], voice: 'v-poem-id-40' },
  { id: 41, grade: 3, title: '滁州西涧',   author: '韦应物', lines: ['独怜幽草涧边生', '上有黄鹂深树鸣'], distractors: ['风', '水', '花'], voice: 'v-poem-id-41' },
  { id: 42, grade: 3, title: '大林寺桃花', author: '白居易', lines: ['人间四月芳菲尽', '山寺桃花始盛开'], distractors: ['风', '云', '雨'], voice: 'v-poem-id-42' },

  // ===== 四年级 =====
  { id: 43, grade: 4, title: '鹿柴',       author: '王维',   lines: ['空山不见人', '但闻人语响'], fullLines: ['空山不见人', '但闻人语响', '返景入深林', '复照青苔上'], splitAt: 2, distractors: ['风', '云', '水'], voice: 'v-poem-id-43' },
  { id: 44, grade: 4, title: '暮江吟',     author: '白居易', lines: ['一道残阳铺水中', '半江瑟瑟半江红'], distractors: ['风', '月', '云'], voice: 'v-poem-id-44' },
  { id: 45, grade: 4, title: '题西林壁',   author: '苏轼',   lines: ['横看成岭侧成峰', '远近高低各不同'], distractors: ['云', '水', '风'], voice: 'v-poem-id-45' },
  { id: 46, grade: 4, title: '雪梅',       author: '卢钺',   lines: ['梅须逊雪三分白', '雪却输梅一段香'], distractors: ['风', '霜', '花'], voice: 'v-poem-id-46' },
  { id: 47, grade: 4, title: '嫦娥',       author: '李商隐', lines: ['云母屏风烛影深', '长河渐落晓星沉'], distractors: ['月', '雨', '花'], voice: 'v-poem-id-47' },
  { id: 48, grade: 4, title: '出塞',       author: '王昌龄', lines: ['秦时明月汉时关', '万里长征人未还'], fullLines: ['秦时明月汉时关', '万里长征人未还', '但使龙城飞将在', '不教胡马度阴山'], splitAt: 2, distractors: ['风', '云', '水'], voice: 'v-poem-id-48' },
  { id: 49, grade: 4, title: '凉州词（王翰）', author: '王翰', lines: ['葡萄美酒夜光杯', '欲饮琵琶马上催'], fullLines: ['葡萄美酒夜光杯', '欲饮琵琶马上催', '醉卧沙场君莫笑', '古来征战几人回'], splitAt: 2, distractors: ['风', '月', '雪'], voice: 'v-poem-id-49' },
  { id: 50, grade: 4, title: '夏日绝句',   author: '李清照', lines: ['生当作人杰', '死亦为鬼雄'],       distractors: ['山', '江', '风'], voice: 'v-poem-id-50' },
  { id: 51, grade: 4, title: '别董大',     author: '高适',   lines: ['莫愁前路无知己', '天下谁人不识君'], distractors: ['风', '雪', '云'], voice: 'v-poem-id-51' },
  { id: 52, grade: 4, title: '四时田园杂兴（其二十五）', author: '范成大', lines: ['梅子金黄杏子肥', '麦花雪白菜花稀'], distractors: ['风', '雨', '鸟'], voice: 'v-poem-id-52' },
  { id: 53, grade: 4, title: '宿新市徐公店', author: '杨万里', lines: ['儿童急走追黄蝶', '飞入菜花无处寻'], distractors: ['风', '云', '鸟'], voice: 'v-poem-id-53' },
  { id: 54, grade: 4, title: '清平乐·村居', author: '辛弃疾', lines: ['最喜小儿亡赖', '溪头卧剥莲蓬'],     distractors: ['水', '花', '风'], voice: 'v-poem-id-54' },
  { id: 55, grade: 4, title: '江畔独步寻花', author: '杜甫',   lines: ['桃花一簇开无主', '可爱深红爱浅红'], distractors: ['风', '雨', '云'], voice: 'v-poem-id-55' },
  { id: 56, grade: 4, title: '蜂',         author: '罗隐',   lines: ['采得百花成蜜后', '为谁辛苦为谁甜'], distractors: ['风', '蝶', '春'], voice: 'v-poem-id-56' },
  { id: 57, grade: 4, title: '独坐敬亭山', author: '李白',   lines: ['相看两不厌', '只有敬亭山'],       distractors: ['云', '鸟', '风'], voice: 'v-poem-id-57' },
  { id: 58, grade: 4, title: '芙蓉楼送辛渐', author: '王昌龄', lines: ['洛阳亲友如相问', '一片冰心在玉壶'], fullLines: ['寒雨连江夜入吴', '平明送客楚山孤', '洛阳亲友如相问', '一片冰心在玉壶'], splitAt: 2, distractors: ['风', '云', '月'], voice: 'v-poem-id-58' },
  { id: 59, grade: 4, title: '塞下曲',     author: '卢纶',   lines: ['月黑雁飞高', '单于夜遁逃'],       distractors: ['雪', '风', '马'], voice: 'v-poem-id-59' },
  { id: 60, grade: 4, title: '墨梅',       author: '王冕',   lines: ['不要人夸好颜色', '只留清气满乾坤'], distractors: ['风', '花', '雪'], voice: 'v-poem-id-60' },

  // ===== 五、六年级 =====
  { id: 61, grade: 5, title: '蝉',         author: '虞世南', lines: ['居高声自远', '非是藉秋风'],       distractors: ['树', '露', '云'], voice: 'v-poem-id-61' },
  { id: 62, grade: 5, title: '乞巧',       author: '林杰',   lines: ['七夕今宵看碧霄', '牵牛织女渡河桥'], distractors: ['月', '星', '云'], voice: 'v-poem-id-62' },
  { id: 63, grade: 5, title: '示儿',       author: '陆游',   lines: ['王师北定中原日', '家祭无忘告乃翁'], distractors: ['山', '江', '风'], voice: 'v-poem-id-63' },
  { id: 64, grade: 5, title: '题临安邸',   author: '林升',   lines: ['山外青山楼外楼', '西湖歌舞几时休'], distractors: ['风', '水', '云'], voice: 'v-poem-id-64' },
  { id: 65, grade: 5, title: '己亥杂诗',   author: '龚自珍', lines: ['我劝天公重抖擞', '不拘一格降人材'], distractors: ['风', '雷', '云'], voice: 'v-poem-id-65' },
  { id: 66, grade: 5, title: '山居秋暝',   author: '王维',   lines: ['明月松间照', '清泉石上流'],       distractors: ['风', '竹', '云'], voice: 'v-poem-id-66' },
  { id: 67, grade: 5, title: '枫桥夜泊',   author: '张继',   lines: ['月落乌啼霜满天', '江枫渔火对愁眠'], distractors: ['风', '钟', '船'], voice: 'v-poem-id-67' },
  { id: 68, grade: 5, title: '渔歌子',     author: '张志和', lines: ['西塞山前白鹭飞', '桃花流水鳜鱼肥'], distractors: ['风', '雨', '云'], voice: 'v-poem-id-68' },
  { id: 69, grade: 5, title: '从军行',     author: '王昌龄', lines: ['黄沙百战穿金甲', '不破楼兰终不还'], distractors: ['风', '雪', '马'], voice: 'v-poem-id-69' },
  { id: 70, grade: 5, title: '秋夜将晓出篱门迎凉有感', author: '陆游', lines: ['三万里河东入海', '五千仞岳上摩天'], distractors: ['风', '云', '山'], voice: 'v-poem-id-70' },
  { id: 71, grade: 5, title: '闻官军收河南河北', author: '杜甫', lines: ['白日放歌须纵酒', '青春作伴好还乡'], distractors: ['风', '花', '云'], voice: 'v-poem-id-71' },
  { id: 72, grade: 6, title: '宿建德江',   author: '孟浩然', lines: ['野旷天低树', '江清月近人'],       distractors: ['风', '舟', '云'], voice: 'v-poem-id-72' },
  { id: 73, grade: 6, title: '六月二十七日望湖楼醉书', author: '苏轼', lines: ['黑云翻墨未遮山', '白雨跳珠乱入船'], distractors: ['风', '水', '雷'], voice: 'v-poem-id-73' },
  { id: 74, grade: 6, title: '江南春',     author: '杜牧',   lines: ['千里莺啼绿映红', '水村山郭酒旗风'], distractors: ['云', '雨', '花'], voice: 'v-poem-id-74' },

  // ===== 近期抽背重点补全（汉乐府 / 盛唐名篇完整全诗）=====
  { id: 75, grade: 3, title: '长歌行',     author: '汉乐府', lines: ['少壮不努力', '老大徒伤悲'], fullLines: ['青青园中葵', '朝露待日晞', '阳春布德泽', '万物生光辉', '常恐秋节至', '焜黄华叶衰', '百川东到海', '何时复西归', '少壮不努力', '老大徒伤悲'], splitAt: 6, distractors: ['风', '月', '雪'], voice: 'v-poem-id-75' },
  { id: 76, grade: 2, title: '回乡偶书',   author: '贺知章', lines: ['少小离家老大回', '乡音无改鬓毛衰'], fullLines: ['少小离家老大回', '乡音无改鬓毛衰', '儿童相见不相识', '笑问客从何处来'], splitAt: 2, distractors: ['风', '雪', '山'], voice: 'v-poem-id-76' },
  { id: 77, grade: 4, title: '凉州词（王之涣）', author: '王之涣', lines: ['黄河远上白云间', '一片孤城万仞山'], fullLines: ['黄河远上白云间', '一片孤城万仞山', '羌笛何须怨杨柳', '春风不度玉门关'], splitAt: 2, distractors: ['月', '雨', '花'], voice: 'v-poem-id-77' },
  { id: 78, grade: 4, title: '送元二使安西', author: '王维',   lines: ['劝君更尽一杯酒', '西出阳关无故人'], fullLines: ['渭城朝雨浥轻尘', '客舍青青柳色新', '劝君更尽一杯酒', '西出阳关无故人'], splitAt: 2, distractors: ['风', '雪', '山'], voice: 'v-poem-id-78' },
];

function parseIsoDayUtc(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// 判断当前日期是否处于「近期 N 天重点抽背窗口」内（如 2026-12-29 起 10 天）
function isPoemFocusWindowActive(now = new Date(), cfg = POEM_FOCUS_CONFIG) {
  if (!cfg || !cfg.enabled || !Array.isArray(cfg.ids) || !cfg.ids.length) return false;
  const startMs = parseIsoDayUtc(cfg.startDate);
  if (!Number.isFinite(startMs)) return true;
  const d = now instanceof Date ? now : new Date(now);
  const todayMs = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.max(1, Number(cfg.days) || 10);
  return todayMs >= startMs && todayMs < startMs + days * 86400000;
}

// 按用户配置或 10 天重点窗口返回当前生效的古诗循环池
function getActivePoemPool(saveState = null, now = new Date(), cfg = POEM_FOCUS_CONFIG) {
  const byId = new Map(POEM_CATALOG.map((p) => [p.id, p]));
  const mode = saveState?.poemPoolMode || 'auto';
  if (mode === 'all') return POEM_CATALOG;
  if (mode === 'custom' && Array.isArray(saveState?.customPoemIds) && saveState.customPoemIds.length) {
    const custom = saveState.customPoemIds.map((id) => byId.get(id)).filter(Boolean);
    if (custom.length) return custom;
  }
  if (mode === 'focus' || (mode === 'auto' && isPoemFocusWindowActive(now, cfg))) {
    const focused = (cfg?.ids || []).map((id) => byId.get(id)).filter(Boolean);
    if (focused.length) return focused;
  }
  return POEM_CATALOG;
}

// 获取一首诗破封印时的完整逐句列表与双层封印分界索引（字数多的长诗自动分两层破封！）
function getPoemSealLines(poem) {
  if (!poem) return [];
  if (Array.isArray(poem.fullLines) && poem.fullLines.length) return poem.fullLines;
  return Array.isArray(poem.lines) ? poem.lines : [];
}

function getPoemSealSplitIndex(poem) {
  const lines = getPoemSealLines(poem);
  if (lines.length < 4) return 0; // 2 句短诗单层破封，4 句及以上分双层封印（先破第 1 层再破第 2 层！）
  if (Number.isInteger(poem.splitAt) && poem.splitAt > 0 && poem.splitAt < lines.length) return poem.splitAt;
  return Math.ceil(lines.length / 2);
}

// 按闯关序号循环取出小学生必背古诗（支持全量索引）
function pickCatalogPoem(index = 0) {
  const n = POEM_CATALOG.length;
  return POEM_CATALOG[((index % n) + n) % n];
}

// 按当前生效的抽背配置池（默认 10 天内循环 15 首）取出古诗
function pickActivePoem(index = 0, saveState = null, now = new Date(), cfg = POEM_FOCUS_CONFIG) {
  const pool = getActivePoemPool(saveState, now, cfg);
  const n = pool.length;
  return pool[((index % n) + n) % n];
}

// 在当前战场实景开阔地安全生成「诗文木靶 / 古诗护盾石柱」（自动避开当前地形障碍、河道与中央地标）
function buildScenePoemTargets(poem, lineIdx = 0, obstacleBlocks = [], customLines = null) {
  const sourceLines = Array.isArray(customLines) && customLines.length ? customLines : getPoemSealLines(poem);
  const line = sourceLines[lineIdx] || sourceLines[0] || '';
  const chars = [...line];
  const items = chars.map((ch, idx) => ({ char: ch, needed: true, orderIdx: idx }));
  const distCount = chars.length <= 5 ? 2 : 1; // 5言放7靶、7言放8靶，保持场景清爽不拥挤
  let addedDist = 0;
  for (const d of poem.distractors || []) {
    if (addedDist >= distCount) break;
    if (!chars.includes(d)) {
      items.push({ char: d, needed: false, orderIdx: -1 });
      addedDist++;
    }
  }

  // 分布在当前地图开阔草地的 24 个候选立靶点（y>=240 避开顶部诗句卷轴与横幅，确保 6 套地形均 >= 12 个零障碍点）
  const candidates = [
    [950, 255], [950, 610], [890, 345], [890, 505],
    [740, 250], [740, 625], [640, 260], [640, 625],
    [520, 250], [520, 625], [355, 255], [355, 610],
    [340, 415], [945, 415], [700, 330], [700, 505],
    [130, 275], [130, 560], [1150, 275], [1150, 560],
    [335, 685], [945, 685], [480, 360], [800, 360],
  ];

  const isFree = (x, y) => !(obstacleBlocks || []).some(
    (b) => b.hp > 0 && Math.abs(x - b.x) < b.r + 36 && Math.abs(y - b.y) < b.r + 36
  );

  const openSlots = candidates.filter(([x, y]) => isFree(x, y));
  const pool = openSlots.length >= items.length ? openSlots : candidates;
  const chosen = pool.slice(0, items.length);
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }

  return items.map((it, i) => ({
    ...it,
    x: chosen[i][0],
    y: chosen[i][1],
    hit: false,
    wobble: 0,
    hp: 1,
  }));
}

if (typeof module !== 'undefined') {
  module.exports = {
    POEM_FOCUS_CONFIG,
    POEM_CATALOG,
    isPoemFocusWindowActive,
    getActivePoemPool,
    getPoemSealLines,
    getPoemSealSplitIndex,
    pickCatalogPoem,
    pickActivePoem,
    buildScenePoemTargets,
  };
}
