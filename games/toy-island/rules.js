const arms=['星星炮','双管炮','冰冻炮','火焰炮','闪电炮','追踪弹'];
const perks=['三连散射','加速履带','快速装填','吸金磁铁','钢铁装甲','急救包','闪电跳跃','冰霜弹','超大炮弹','反弹护盾','火花溅射','跟随无人机','火箭推进','赏金翻倍','幸运修理'];
const pals=['🐰','🐶','🐼','🦊','🐲'];
const talents=['加速','捡钱','维修','寻宝','喷火'];
const rescues=[1,3,5,7,10];
const places=['风车草原','小溪营地','松果山谷','螃蟹港','金沙绿洲','日落驿站','琥珀矿场','机械要塞','雪松镇','水晶冰原','极光码头','国王城堡'];
const chiefs=['铁钳螃蟹','装甲蜈蚣','机械国王'];
const hit=(hp,d)=>[Math.max(0,hp-d),d===hp?2:d>hp?1:0];
const heal=(hp,d)=>Math.min(100,hp+d);
const pay=(cash,price,given)=>given>cash||given<price?null:cash-price;
function stage(n){return {zone:Math.floor((n-1)/4),boss:n%4===0,gun:Math.floor((n-1)/2),name:places[n-1]}}
// Each pair is a pair of physical supply crates. The first contains the bonus.
const clues=[
 ['跟着脚印找小兔','🐾','石','小兔留下的脚印！'],['给车库送圆轮胎','●','▲','圆形会滚动'],
 ['信号灯：红、蓝、红、接下来…','蓝','红','红蓝交替'],['双数站有护盾','8','7','8 能分成 4 和 4'],
 ['找更远的射程','45米','38米','45 比 38 大 7'],['补给车 9:20 出发，10 分钟后到','9:30','9:40','20 分加 10 分是 30 分'],
 ['12 个苹果平分给 3 只小狗，每只…','4 个','6 个','4 + 4 + 4 = 12'],['3 排炮台，每排 4 座','12 座','7 座','3 × 4 = 12'],
 ['给 shān 字路牌送信','山','水','山 shān · 水 shuǐ'],['油够走 60 米，哪条路能到？','55米','65米','60 − 55 = 5'],
 ['宝物没在树下，也没在桥边','塔','桥','排除桥和树，只剩塔'],['维修 25 分钟，从 8:45 到几点？','9:10','9:00','先过 15 分钟，再过 10 分钟']
];
if(typeof module!=='undefined')module.exports={hit,pay,heal,stage,perks,arms,clues};
