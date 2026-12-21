const storageKey='toy-island-v1';
const grass=[[343,300],[940,550],[516,680],[800,154],[370,580],[904,250]];
const hiddenInGrass=()=>grass.some(([x,y])=>Math.abs(p.x-x-32)<48&&Math.abs(p.y-y)<23);
let save={n:1,cash:0,pal:-1,friends:[],sound:true,homes:[],names:{},wins:0},canSave=true;
try{Object.assign(save,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{canSave=false}
function store(){try{localStorage.setItem(storageKey,JSON.stringify(save))}catch{canSave=false}}
let audio,ready=false,markers=[],toastUntil=0,perkTime=0,repairTime=0,said=false,learned=false;
const keys=new Set(),stick=point(0,0),panel=$('panel'),offer=$('offer');
let padId=null,fireId=null;
const steer=()=>point(stick.x+keys.has('ArrowRight')+keys.has('d')-keys.has('a')-keys.has('ArrowLeft'),stick.y+keys.has('s')+keys.has('ArrowDown')-keys.has('w')-keys.has('ArrowUp'));
const firing=()=>fireId!==null||keys.has(' ');
function unlock(){
  if(!audio&&window.AudioContext)audio=new AudioContext();
  if(audio?.state==='suspended')audio.resume();
  if(!ready){ready=true;$('fire').firstElementChild.removeAttribute('data-ga-prompt');sound(540,.12);say(save.n===1?'开动小坦克，救出小兔子！':info.name+'，出发！')}
}
function sound(freq,duration){
  if(!audio||!save.sound)return;
  const a=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  a.type='triangle';a.frequency.value=freq;a.frequency.exponentialRampToValueAtTime(freq*.43,now+duration);
  g.gain.value=.13;g.gain.exponentialRampToValueAtTime(.001,now+duration);a.connect(g);g.connect(audio.destination);a.start();a.stop(now+duration);
}
function say(s){
  if(!save.sound||!window.speechSynthesis||!ready)return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='zh-CN';u.rate=.98;speechSynthesis.speak(u);
}
function notify(s,voice=false){$('toast').textContent=s;toastUntil=t+2.3;if(voice)say(s)}
function resetControls(){
  padId=fireId=null;stick.x=stick.y=0;keys.clear();$('pad').firstElementChild.style.transform='';$('fire').classList.remove('held');
}
function drag(e){
  if(e.pointerId!==padId)return;
  const b=$('pad').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const r=b.width*.32,d=Math.max(r,Math.hypot(x,y));stick.x=x/d;stick.y=y/d;
  $('pad').firstElementChild.style.transform=`translate(${r*x/d}px,${r*y/d}px)`;
}
function bindControls(){
  const pad=$('pad'),fire=$('fire');
  pad.onpointerdown=e=>{unlock();padId=e.pointerId;pad.setPointerCapture(padId);drag(e)};
  pad.onpointermove=drag;
  pad.onlostpointercapture=e=>{if(e.pointerId===padId){padId=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}};
  fire.onpointerdown=e=>{if(e.button!==0||fireId!==null)return;fireId=e.pointerId;fire.setPointerCapture(fireId);pressFire();fire.classList.add('held')};
  fire.onpointerup=fire.onpointercancel=fire.onlostpointercapture=e=>{if(e.pointerId===fireId){fireId=null;fire.classList.remove('held')}};
  fire.onclick=e=>{if(!e.detail&&!e.pointerType)pressFire()};
  canvas.onpointerdown=e=>{
    unlock();const pos=point(e.clientX/cam.s+cam.x,e.clientY/cam.s+cam.y);
    focusTarget=enemies.find(o=>dist(o,pos)<58);
  };
  window.onkeydown=e=>{
    if(panel.open)return;
    if(e.key==='p'||e.key==='Escape'){e.preventDefault();pauseGame();return}
    if(e.key===' '&&document.activeElement.tagName==='BUTTON'&&document.activeElement!==fire)return;
    if([' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','e'].includes(e.key)){
      e.preventDefault();
      if(e.key===' '){if(e.repeat||keys.has(' '))return;pressFire()}else unlock();
      keys.add(e.key);if(e.key==='e')special();
    }
  };
  window.onkeyup=e=>keys.delete(e.key);
  window.onblur=()=>{resetControls();if(ready&&!panel.open)pauseGame()};
  document.onvisibilitychange=()=>{if(document.hidden)window.onblur()};
  $('pause').onclick=pauseGame;$('wallet').onclick=shop;$('special').onclick=special;
  panel.oncancel=e=>{e.preventDefault();if(completed)victory();else resume()};
}
const money=v=>[Math.floor(v/100)?Math.floor(v/100)+'元':'',Math.floor(v/10)%10?Math.floor(v/10)%10+'角':'',v%10?v%10+'分':''].join('')||'0元';
function repair(n){const old=p.hp;p.hp=heal(old,n);if(p.hp>old)label(p,`${old}+${p.hp-old}=${p.hp}`,'#83ffc6')}
function special(){
  if(save.n<2||p.charge<100)return;
  p.charge=0;p.shield=3;shake=6;shots=shots.filter(b=>!b.hostile);
  for(const e of enemies)if(dist(p,e)<480)damage(e,25);
  burst(p,'#aeffff',54);sound(170,.5);$('special').blur();
}
let direction='',hunt='';
function treasure(){
  if(save.n<2)return;
  const north=Math.random()<.5,east=Math.random()<.5;
  const spot={x:east?940:340,y:north?135:725};
  hunt=save.n<5?`风车${east?'右':'左'}${north?'上':'下'}方`:`风车${east?'东':'西'}${north?'北':'南'}方`;
  markers.push({...spot,treasure:true,title:'宝藏'});
  notify('藏宝图：'+hunt,true);
}
function setupMission(){
  markers=[];hunt='';learned=said=false;perkTime=0;repairTime=10;toastUntil=0;offer.replaceChildren();$('toast').textContent='';
  const id=rescues.indexOf(save.n),east=save.n%3!==0;
  direction=save.n===1?'风车右边':save.n===3?'风车左上方':east?'风车东北方':'风车西北方';
  if(id>=0&&!save.friends.includes(id))markers.push({x:east?880:407,y:save.n===1?390:222,pet:true,id,title:pals[id]});
  const reverse=Math.random()<.5;
  if(save.n>1)for(let i=0;i<2;i++)markers.push({x:640+(i?130:-130),y:635,good:reverse===!!i,title:clues[save.n-1][reverse===!!i?1:2]});
}
let mathHint='';
function repairRun(){
  if(save.n<2||!learned)return;
  const cap=Math.min(100,20+10*(save.n-2),20+10*(save.practice||0));
  const a=Math.floor(cap*(.25+Math.random()*.45));
  const correct=cap-a,alt=correct+(correct>10?-10:5);
  mathHint=`给发电站充满电：${a} + ? = ${cap}`;
  const side=rand([-1,1]);
  for(const k of [1,-1])markers.push({x:640+side*k*130,y:635,battery:true,good:k===1,title:'+'+(k===1?correct:alt)});
  say(mathHint.replace('?','几'));
}
function adopt(m){
  m.done=true;save.pal=m.id;save.friends.push(m.id);p.shield=save.homes.includes(1)?12:5;store();
  notify(m.title+' 加入小队！'+talents[m.id]+' 帮手',true);burst(m,'#ffea65',22);sound(980,.32);
}
function collect(m){
  if(m.pet){adopt(m);return}
  m.done=true;
  if(m.treasure){hunt='';save.cash+=250;p.boost=15;store();burst(m,'#ffe05c',32);notify('找到宝藏！2元5角和重炮',true);return}
  if(m.battery){
    if(m.good){
      markers.filter(a=>a.battery).forEach(a=>a.done=true);
      p.charge=100;save.practice=Math.min(8,(save.practice||0)+1);
      notify(mathHint.split('：')[1].replace('?',m.title.slice(1))+' · 满电！',true);mathHint='';
    }else{
      save.practice=Math.max(0,(save.practice||0)-2);
      notify('再试试另一块电池',true);
    }
    store();return;
  }
  if(m.good){
    learned=true;markers.filter(a=>!a.pet&&!a.treasure).forEach(a=>a.done=true);p.shield=7;save.cash+=105;store();
    notify(clues[save.n-1][3]+' · 护盾 +7秒',true);sound(900,.22);burst(p,'#7affee');
  }else notify(clues[save.n-1][3]+'，再找找看',true);
}
function missionStep(dt){
  for(const d of drops){
    d.age+=dt;const gap=dist(p,d);
    if(gap<118+has(3)*200+(save.pal===1?220:0)||d.cash&&(d.age>2||clearTime))Object.assign(d,shift(d,angle(d,p),Math.min(gap,dt*560)));
    if(gap<32){
      d.done=true;if(d.kit)repair(d.kit);else{save.cash+=d.cash;store();sound(1230,.09);label(p,'+'+money(d.cash))}
    }
  }
  drops=drops.filter(d=>!d.done);
  for(const m of markers)if(!m.done&&dist(p,m)<48)collect(m);
  if(t>repairTime){if(save.pal===2||save.homes.includes(2))repair(10);repairTime=t+10}
  if(t>toastUntil)$('toast').textContent='';
  if(perkTime&&t>perkTime)offer.firstElementChild?.click();
  if(!said&&t>4){said=true;say(missionHint())}
}
function missionHint(){
  const pet=markers.find(m=>m.pet&&!m.done);
  if(pet)return `去${direction}救${['小兔','小狗','熊猫','狐狸','小龙'][pet.id]}`;
  if(mathHint)return mathHint;
  if(hunt&&(learned||Math.floor(t/7)%2))return '寻宝 · '+hunt;
  if(!learned&&save.n>1)return '风车下方 · '+clues[save.n-1][0];
  return '';
}
function hud(){
  $('hp').textContent=`♥ ${p.hp}/100`;$('bar').style.width=p.hp+'%';
  $('level').textContent=`${save.n} · ${innerWidth>560?info.name+' ':''}${wave}/3`;
  $('wallet').textContent='¥ '+(save.cash/100).toFixed(2);
  $('special').hidden=save.n<2;$('special').disabled=p.charge<100;
  $('special').textContent=p.charge>=100?'释放冲击波':'⚡ '+p.charge+'%';
  if(!ready){$('hint').innerHTML='<b data-ga-copy="title">夺回玩具岛</b><span data-ga-copy="subtitle">拖左边开车，按右边开炮</span>';return}
  $('hint').textContent=perkTime?'选一个强化 · '+Math.ceil(perkTime-t)+' 秒后自动装备':hiddenInGrass()?'隐藏在草丛里':missionHint()||(clearTime?'安全啦！收集战利品':t<7?arms[p.gun]+' · 点按单发，长按连发':'');
}
function btn(where,title,action,gold=false){
  const b=document.createElement('button');b.textContent=title;if(gold)b.className='gold';
  b.onclick=()=>{b.blur();action()};where.append(b);return b;
}
function offerPerks(previous=[]){
  const choices=perks.map((_,i)=>i).filter(i=>!has(i)&&i<Math.min(15,4+save.n*2));
  perkTime=t+5;
  for(let j=0;j<3;j++){
    const i=previous[j]??choices.splice(Math.floor(Math.random()*choices.length),1)[0];
    btn(offer,perks[i],()=>{
      buffs[i]=1;if(i===5)repair(50);if(i===12)p.boost=14;
      offer.replaceChildren();perkTime=0;notify('装备了'+perks[i]);sound(800,.2);
    },j===0);
  }
}
function show(title,desc){
  resetControls();panel.replaceChildren();
  const h=document.createElement('h2'),s=document.createElement('p');h.textContent=title;s.textContent=desc;panel.append(h,s);
  if(!panel.open)panel.showModal();
}
function resume(){panel.close();document.activeElement?.blur()}
function pauseGame(){
  show('坦克小队 · '+info.name,`${arms[p.gun]}　方向键 / WASD 移动。自动瞄准，点敌人锁定。开炮键或空格点按单发，长按连发。${save.n>1?'E 冲击波。正好击破金币翻倍。':''}`);
  btn(panel,'继续冒险',resume,true);btn(panel,save.sound?'关闭声音':'开启声音',()=>{save.sound=!save.sound;window.speechSynthesis?.cancel();store();pauseGame()});
  btn(panel,'补给车',shop);btn(panel,'我的基地',()=>base(pauseGame));
  if(!canSave)panel.append('当前浏览器无法保存进度');
}
function shop(){
  show('补给车 · '+money(save.cash),'点商品，用钱包里的钱付款。');
  const items=[['维修 +30',150,()=>repair(30)],['护盾 15 秒',205,()=>p.shield+=15],['重炮 25 秒',350,()=>p.boost+=25]];
  for(const [title,price,apply] of items)btn(panel,title+' · '+money(price),()=>checkout(title,price,apply)).disabled=save.cash<price;
  btn(panel,'返回战场',resume,true);
}
function checkout(title,price,apply){
  let given=0;
  const redraw=()=>{
    show(title+' · '+money(price),`钱包 ${money(save.cash)}　已付 ${money(given)}　${given>=price?'找回 '+money(given-price):'还差 '+money(price-given)}`);
    for(const v of [500,200,100,50,10,5])btn(panel,money(v),()=>{given+=v;redraw()}).disabled=given+v>save.cash;
    panel.append(document.createElement('br'));btn(panel,'重放零钱',()=>{given=0;redraw()});btn(panel,'算了',shop);
    btn(panel,'付款',()=>{
      const rest=pay(save.cash,price,given);if(rest===null)return;
      save.cash=rest;apply();store();resume();notify(`付 ${money(given)}，找回 ${money(given-price)}`,true);
    },true).disabled=given<price;
  };redraw();
}
const buildings=['车库','动物乐园','修理厂','金币银行','火箭塔','实验室'];
function base(back){
  show('我的玩具基地',save.homes.length?save.homes.map(i=>['🏠','🎪','🏭','🏦','🚀','🔬'][i]+buildings[i]).join('　'):'救回伙伴，赚金币扩建基地。');
  for(const id of save.friends)btn(panel,pals[id]+(save.names[id]||talents[id]),()=>{save.pal=id;store();base(back)},id===save.pal);
  if(save.pal>=0)btn(panel,'给伙伴起名',()=>{
    const name=prompt('伙伴的新名字（最多六个字）',save.names[save.pal]||'');if(name?.trim()){save.names[save.pal]=name.trim().slice(0,6);store();base(back)}
  });
  panel.append(document.createElement('br'));
  const k=save.homes.length,cost=300+200*k;
  if(k<buildings.length)btn(panel,'建'+buildings[k]+' · '+money(cost),()=>{save.cash-=cost;save.homes.push(k);store();base(back)}).disabled=save.cash<cost;
  btn(panel,'返回',back,true);
}
let completed=false;
function victory(){
  show(save.n===12?'玩具岛得救啦！':info.name+' · 胜利！',`第 ${save.n} 关　${save.friends.map(i=>pals[i]).join(' ')}　钱包 ${money(save.cash)}`);
  btn(panel,save.n===12?'再探玩具岛':'出发 · '+places[save.n],()=>{
    save.n=save.n%12+1;save.won=false;store();completed=false;resume();begin();ready=true;
    notify(info.name+' · '+arms[p.gun],true);
  },true);btn(panel,'我的基地',()=>base(victory));
}
function finish(){
  completed=true;clearTime=0;
  for(const m of markers)if(m.pet&&!m.done)adopt(m);
  save.cash+=100+(save.homes.includes(3)?100:0)+drops.reduce((s,d)=>s+(d.cash||0),0);save.wins++;save.won=true;store();sound(1160,.5);victory();
}
let prev=0;
function frame(now){
  const dt=Math.min(.035,(now-prev)/1000);prev=now;
  if(!panel.open){if(ready)tick(dt);draw()}
  requestAnimationFrame(frame);
}
resize();window.onresize=resize;bindControls();begin();requestAnimationFrame(frame);
if(save.won){completed=true;draw();victory()}
window.__GA__={version:1,state:()=>({level:save.n,wave,hp:p.hp,x:p.x,y:p.y,shots:shots.length,time:t}),
  status:()=>completed?'won':'playing',
  progress:()=>completed?1:(wave-1)/3,
  actionTags(action){const id=action?.id??action;return id==='fire'?['damage']:id==='idle'?[]:['direction']},
  snapshot(){return JSON.stringify({save,ready,completed,p,enemies,shots,blocks:blocks.filter(b=>b.kind!=='pond'),drops,fx,t,wave,countdown,clearTime,buffs,reserves,arrival,markers,toastUntil,perkTime,repairTime,said,learned,direction,hunt,mathHint,focus:enemies.indexOf(focusTarget),options:[...offer.children].map(b=>perks.indexOf(b.textContent))})},
  restore(snap){
    const data=typeof snap==='string'?JSON.parse(snap):structuredClone(snap);
    resume();resetControls();offer.replaceChildren();
    const water=blocks.filter(b=>b.kind==='pond');
    ({save,ready,completed,p,enemies,shots,blocks,drops,fx,t,wave,countdown,clearTime,buffs,reserves,arrival,markers,toastUntil,perkTime,repairTime,said,learned,direction,hunt,mathHint}=data);
    blocks.push(...water);info=stage(save.n);focusTarget=enemies[data.focus];shake=0;$('toast').textContent='';
    if(data.options.length){offerPerks(data.options);perkTime=data.perkTime}
    hud();draw();if(completed)victory();return this.state();
  },
  reset(){resume();ready=completed=false;begin();$('fire').firstElementChild.dataset.gaPrompt='fire';draw();return this.state()},
  legalActions:()=>panel.open?[]:[{id:'idle',idle:true},{id:'fire',type:'fire'},...['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].map(id=>({id,type:'move'}))],
  step(action){const id=action?.id??action;if(!this.legalActions().some(a=>a.id===id))return;if(id==='fire')pressFire();else if(id!=='idle'){unlock();keys.add(id)}for(let i=0;i<10&&ready&&!completed;i++)tick(1/30);keys.delete(id);draw();return this.state()}};
