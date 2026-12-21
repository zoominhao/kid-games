const W=1280,H=840,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const point=(x,y)=>({x,y});
const shift=(p,a,d)=>point(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);
const rand=a=>a[Math.floor(Math.random()*a.length)];
let p,enemies,shots,blocks,drops,fx,t,info,wave,countdown,clearTime,shake,buffs,focusTarget,reserves,arrival;
const has=i=>buffs[i]||0;
function begin(){
  info=stage(save.n);t=wave=shake=clearTime=0;countdown=-1;focusTarget=null;
  enemies=[];shots=[];blocks=[];drops=[];fx=[];buffs={};
  p={x:640,y:514,hp:100,a:-Math.PI/2,body:-Math.PI/2,cd:0,immune:2,kick:0,gun:info.gun,boost:0,shield:0,charge:0};
  const flip=save.n%2?1:-1;
  if(save.homes.includes(0))p.shield=6;
  if(save.homes.includes(4))p.charge=50;
  if(save.homes.includes(5))p.boost=10;
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)blocks.push({x:640+side*(155+i*46),y:408+flip*side*(60+info.zone*32),r:23,hp:3,kind:'brick'});
    if(save.n>2)for(let j=0;j<=info.zone;j++)blocks.push({x:640+side*(65+save.n%3*46),y:280-j*46,r:23,hp:2,kind:'brick'});
    for(const y of [210,620])blocks.push({x:640+side*350,y,r:26,hp:1,kind:'box'});
    for(const y of [270,322,374,478,530,582])blocks.push({x:640+side*430,y,r:26,hp:Infinity,kind:'pond'});
  }
  mathHint='';setupMission();spawnWave();resetControls();hud();
}
function robot(x,y,type,boss=false){
  const max=boss?100:Math.min(100,([10,15,25,40,55,70][Math.min(save.n-1,5)])+rand([0,0,5])+(type===2?10:0));
  enemies.push({x,y,type,boss,hp:max,max,a:Math.PI/2,body:0,cd:1.6+Math.random(),kick:0,slow:0,flash:0,wind:0,dash:0,phase:0,plates:boss&&info.zone===1?3:0});
}
function spawnWave(reinforce=false){
  if(!reinforce){
    wave++;countdown=-1;reserves=save.n===1?0:save.n<4?1:save.n<7?2:3;
    if(wave===3&&info.boss)reserves=0;
    if(wave===2)treasure();
    if(wave===3)repairRun();
  }
  arrival=0;
  if(wave===3&&info.boss){robot(640,168,6,true);notify(chiefs[info.zone]+' 来了！',true);return}
  const spots=[[550,393],[744,393],[430,160],[900,650],[388,672],[840,130],[620,720],[990,450]];
  const total=Math.min(8,1+wave+Math.floor(save.n/2));
  if(reinforce)spots.push(...spots.splice(0,1+Math.floor(Math.random()*6)));
  for(let i=0;i<total;i++){
    const [x,y]=spots[(i+2*(wave-1))%spots.length];
    const spawn=point(x,y);
    while(terrain(spawn,18))spawn.y-=44;
    if(dist(spawn,p)<125)spawn.y=p.y>400?115:710;
    robot(spawn.x,spawn.y,Math.floor(Math.random()*Math.min(6,save.n)));
  }
}
function terrain(o,r){return blocks.find(b=>b.hp>0&&Math.abs(o.x-b.x)<b.r+r&&Math.abs(o.y-b.y)<b.r+r)}
function move(o,a,d){
  const next=shift(o,a,d),r=o.boss?31:18;
  const x=clamp(next.x,44,W-44),y=clamp(next.y,66,H-48);
  if(!terrain(point(x,o.y),r))o.x=x;
  if(!terrain(point(o.x,y),r))o.y=y;
}
function burst(o,color,n=10){
  for(let i=0;i<n;i++)fx.push({...point(o.x,o.y),a:Math.random()*TAU,v:30+Math.random()*170,color,life:.25+Math.random()*.35});
}
function label(o,text,color='#fff9be'){fx.push({x:o.x,y:o.y-28,text,color,a:-Math.PI/2,v:46,life:1})}
function hurt(d){
  if(p.immune>0||p.shield>0||clearTime)return;
  const old=p.hp;p.hp=Math.max(0,p.hp-Math.max(2,d-2*has(4)));p.immune=1;shake=5;
  label(p,`${old}−${old-p.hp}=${p.hp}`,'#ffb0a1');sound(120,.2);
  if(!p.hp){p.hp=100;p.immune=5;burst(p,'#66edff',24);notify('维修车来了！满血再出发',true)}
}
function damage(e,d){
  if(e.hp<=0)return;
  const old=e.hp;let reward;
  [e.hp,reward]=hit(old,d);e.flash=.1;burst(e,'#ffce55',5);
  if(d<=old)label(e,`${old}−${d}=${e.hp}`);else label(e,'击破！');
  if(!reward)return;
  if(e.plates){e.plates--;e.hp=50;notify('击碎一节装甲！');return}
  shake=e.boss?9:3;burst(e,'#ff7639',22);sound(85,.22);
  drops.push({...point(e.x,e.y),cash:50*reward*(1+has(13))*(e.boss?5:1),age:0});
  if(reward===2){label({...e,y:e.y-29},'精准 ×2','#ffdf49');p.charge+=12}
  p.charge+=16;
  if(has(14))repair(4);
}
function shoot(o,a,v,d,hostile=false,gun=0){
  shots.push({...shift(o,a,20),a,v,d,hostile,life:hostile?4:2.2,gun});o.kick=1;
}
function playerStep(dt){
  const {x,y}=steer();
  if(x||y){
    p.body=Math.atan2(y,x);move(p,p.body,dt*(194+24*has(1)+(save.pal===0?20:0))*Math.min(1,Math.hypot(x,y)));
    if(Math.floor(t*16)!==Math.floor((t-dt)*16))fx.push({...shift(p,p.body,-19),a:p.body,v:0,life:.55,track:true});
  }
  for(const k of ['immune','kick','cd','shield','boost'])p[k]-=dt*(k==='kick'?7:1);
  aim();
  if(firing()&&p.cd<=0)volley();
}
function aim(){
  const targets=enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b));
  const target=targets.includes(focusTarget)?focusTarget:targets[0];
  if(target)p.a=angle(p,target);else p.a=p.body;
}
function pressFire(){
  unlock();aim();volley();
  p.cd=Math.max(.3,p.cd);
}
function volley(){
  const gun=p.gun,d=p.boost>0?25:gun===3?5:gun===5?20:10;
  p.cd=(gun===3?.16:gun===5?.54:.34)/(1+.23*has(2));
  const spread=has(0)?[-.19,0,.19]:gun===1?[-.047,.047]:[0];
  if(t<.2&&wave===1)notify('开火！按住可以连发');
  for(const a of spread)shoot(p,p.a+a,gun===3?420:550,d,false,gun);
  if(has(11)||save.pal===4)shoot(shift(p,t*3,38),p.a,485,5,false,5);
  sound(255,.065);
}
function attack(e){
  const boss=e.boss,z=info.zone;
  if((e.type===3||boss&&z===0)&&e.phase%2===1)e.dash=.52;
  else if(boss){
    const total=z===0?8:z===1?12:16;
    for(let i=0;i<total;i++)shoot(e,e.a+i*TAU/total,155,12,true);
    if(z===2&&e.hp<65&&enemies.length<4)robot(e.x+35,e.y,0);
  }else{
    const pattern=e.type===4?[-.3,0,.3]:[0];
    for(const a of pattern)shoot(e,e.a+a,e.type===5?315:165,e.type===2?15:8,true);
  }
  e.phase++;e.cd=boss?1.2:save.n===1?3:1.65+Math.random();
}
function enemyStep(e,dt){
  e.slow-=dt;e.flash-=dt;e.kick-=dt*8;
  const speed=[58,110,38,85,56,67,75][e.type]*(e.slow>0?.42:1);
  const gap=dist(p,e);
  if(e.dash>0){move(e,e.a,dt*460);e.dash-=dt}
  else if(e.wind>0){e.wind-=dt;if(e.wind<=0)attack(e)}
  else{
    e.a=angle(e,p);e.cd-=dt;
    const reach=e.type===5?360:e.type===3?85:164;
    e.body=e.a+(gap>reach?.24*Math.sin(t):gap<reach*.6?Math.PI:1.57);
    move(e,e.body,speed*dt);
    if(e.cd<=0&&gap<480&&!hiddenInGrass())e.wind=e.boss?.85:.65;
  }
  for(const other of enemies)if(e!==other&&dist(e,other)<48)move(e,angle(other,e),dt*80);
  if(gap<(e.boss?57:39)){hurt(10);move(e,angle(p,e),dt*180)}
}
function bulletStep(b,dt){
  if(b.gun===5&&enemies.length)b.a=angle(b,enemies.reduce((a,e)=>dist(a,b)<dist(e,b)?a:e));
  Object.assign(b,shift(b,b.a,b.v*dt));b.life-=dt;
  const wall=terrain(b,3);
  if(wall&&wall.kind!=='pond'){
    if(--wall.hp===0){burst(wall,'#ffa949');if(wall.kind==='box')drops.push({...point(wall.x,wall.y),kit:30,age:0})}
    b.life=0;return;
  }
  if(b.hostile){
    if(dist(b,p)<25){
      if(has(9)){b.a+=Math.PI;b.hostile=false;b.d=15;return}
      hurt(b.d);b.life=0;
    }return;
  }
  const e=enemies.find(o=>o.hp>0&&dist(b,o)<(o.boss?44:25)+5*has(8));if(!e)return;
  damage(e,b.d);b.life=0;
  if(has(7)||b.gun===2)e.slow=1.7;
  for(const other of enemies)if(other!==e&&dist(e,other)<(b.gun===4||has(6)?182:has(10)||b.gun===3?92:0)){
    damage(other,5);fx.push({...point(e.x,e.y),to:other,life:.14,a:0,v:0});
  }
}
function nextGroup(dt){
  if(enemies.length||clearTime)return;
  if(reserves){
    if(!arrival){arrival=t+3;shots=[];notify('援军靠近！快收集补给')}
    if(t>=arrival){reserves--;spawnWave(true)}
    return;
  }
  if(countdown<0){shots=[];countdown=5;if(wave<3)offerPerks();else clearTime=8}
  else if((countdown-=dt)<=0)spawnWave();
}
function tick(dt){
  t+=dt;shake=Math.max(0,shake-dt*23);playerStep(dt);
  for(const e of enemies)enemyStep(e,dt);
  for(const b of shots)bulletStep(b,dt);
  shots=shots.filter(b=>b.life>0);enemies=enemies.filter(e=>e.hp>0);
  for(const f of fx){Object.assign(f,shift(f,f.a,f.v*dt));f.life-=dt}fx=fx.filter(f=>f.life>0);
  missionStep(dt);
  nextGroup(dt);
  if(clearTime&&(clearTime-=dt)<=0)finish();
  hud();
}
