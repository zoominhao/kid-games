const $=id=>document.getElementById(id),canvas=$('field'),c=canvas.getContext('2d');
const cam={x:0,y:0,s:1};
const ink='#18354b',cream='#fff9dc';
const themes=[['#82cb67','#74bd5c','#529346','#328b55','#57af55'],['#ffd17d','#f2bf68','#bc8145','#cc6843','#ff9650'],['#e6f7ff','#d3ebf6','#8bbdd9','#388398','#7fb6ca']];
function resize(){
  const d=Math.min(2,devicePixelRatio||1);canvas.width=innerWidth*d;canvas.height=innerHeight*d;
  c.setTransform(d,0,0,d,0,0);cam.s=Math.min(innerWidth/565,innerHeight/455,Math.max(innerWidth/1050,innerHeight/670));
}
function rect(x,y,w,h,r,col,line='',size=2){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();if(line){c.lineWidth=size;c.strokeStyle=line;c.stroke()}
}
function circle(x,y,r,col,line='',size=2){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();if(line){c.lineWidth=size;c.strokeStyle=line;c.stroke()}
}
function line(x,y,u,v,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function text(s,x,y,size=17,col=cream,border=ink){
  c.font=`900 ${size}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';
  if(border){c.strokeStyle=border;c.lineWidth=4;c.strokeText(s,x,y)}c.fillStyle=col;c.fillText(s,x,y);
}
function local(o,a,fn){c.save();c.translate(o.x,o.y);c.rotate(a);fn();c.restore()}
function tree(x,y,pal){
  circle(x+5,y+7,22,'#22453732');rect(x-5,y-14,10,25,4,'#945333');
  circle(x,y-14,24,pal[3]);circle(x,y-21,22,pal[4]);circle(x-6,y-27,13,info.zone===2?'white':'#ffffff39');
  circle(x+11,y-25,4,'#fff5a8');
}
function landscape(){
  const pal=themes[info.zone];
  rect(-2500,-1600,6400,4200,0,'#39aecb');
  for(let i=0;i<100;i++)rect((i*239)%1700-220+Math.sin(t+i)*8,(i*107)%1100-100,30,5,3,'#ffffff4d');
  rect(0,14,W,H,86,'#b6864c','#a3eddf',12);rect(0,0,W,H,86,pal[0],'#ffe4a5',12);
  for(let x=78;x<W-50;x+=86)for(let y=82;y<H-50;y+=86){
    if((x+y)%172===160)rect(x-40,y-40,86,86,0,'#ffffff0b');
    const a=x+Math.sin(y*x)*30,b=y+Math.cos(x+y)*28;
    line(a,b,a-3,b-6,pal[2]+'70',3);line(a+4,b,a+7,b-4,pal[2]+'70',3);
    if(Math.sin(x*y)>.75){circle(a+14,b,4,cream);circle(a+14,b,2,'#ffb331')}
  }
  for(const x of [210,1070]){
    rect(x-34,235,68,378,32,pal[2]);rect(x-31,243,62,362,29,'#43bbd5','#b3f3eb',4);
    for(let y=265;y<590;y+=35)rect(x-15+9*Math.cos(y+t),y,24,4,2,'#a0edf1');
    for(let i=-2;i<=2;i++)rect(x-50+i*21,400,20,53,4,'#eaa059','#915533');
  }
  for(let i=0;i<17;i++){tree(55+i*72,47+12*Math.sin(i),pal);tree(55+i*72,827+9*Math.cos(i),pal)}
  for(let y=126;y<780;y+=76){tree(26,y,pal);tree(W-27,y,pal)}
  for(const [x,y] of grass){
    for(let j=0;j<6;j++){
      const dx=x+j*13,dy=y+Math.sin(j)*5;
      circle(dx,dy+3,14,pal[3]);circle(dx,dy-3,13,pal[4]);circle(dx-3,dy-8,5,'#ffffff44');
    }
  }
  local(point(640,390),0,()=>{
    rect(-15,-24,30,49,5,cream,'#985330');rect(-6,4,12,21,4,'#965139');
    local(point(0,-22),performance.now()*.0006,()=>{for(let i=0;i<4;i++){c.rotate(Math.PI/2);rect(1,-5,33,10,3,'#fff6c6','#bf5439');rect(23,-4,10,8,2,'#ef6549')}});
    circle(0,-22,7,'#ffc836',ink);
  });
  for(const b of blocks)if(b.hp>0&&b.kind!=='pond')local(b,0,()=>{
    const box=b.kind==='box';rect(-22,-17,44,44,6,'#844338');rect(-22,-24,44,42,6,box?'#e7a44d':'#d86a4c','#924835');
    rect(-19,-21,38,6,3,'#ffffff50');
    if(box){line(-15,-16,15,11,'#975733',6);line(15,-16,-15,11,'#975733',6);text('+',0,-3,26)}
    else{line(-21,-2,21,-2,'#944334',3);line(3,-2,3,17,'#944334',3);if(b.hp<3)text('ϟ',0,0)}
  });
}
function tank(o){
  const me=o===p,boss=o.boss;
  const paint=me?['#209deb','#69d5ff']: [['#e84538','#ff8c59'],['#f17327','#ffbb44'],['#82458d','#c990d9'],['#ab2d45','#ff6981'],['#855531','#f39157'],['#354682','#7980dd'],['#98263e','#ff6341']][o.type];
  local(o,0,()=>{
    c.scale(boss?1.75:me?1.15:1,boss?1.75:me?1.15:1);
    if(me){circle(0,1,32,'#fff7bb45','#fff8b5',2);if(o.shield>0||o.immune>0)circle(0,0,37,'#aaffff44','#9affff',3)}
    if(o.wind>0){line(0,0,Math.cos(o.a)*400,Math.sin(o.a)*400,'#ff413875',4);circle(0,0,33+o.wind*12,'#ff493024','#ff4027',3)}
    rect(-22,-13,49,40,12,'#11293746');
    local(point(0,0),o.body,()=>{
      for(const y of [-17,17]){
        rect(-23,y-6,46,12,5,'#223440',ink);
        for(let x=-18;x<22;x+=8)rect(x,y-4,5,8,2,'#536478');
        if(boss&&info.zone===0)circle(25,y*1.55,10,'#ff6952',ink);
      }
      rect(-21,-16,42,32,7,paint[0],ink,3);rect(-17,-13,31,26,5,paint[1]);
      for(const y of [-10,10])circle(16,y,3,'#fff598');
    });
    local(point(0,0),o.a,()=>{
      for(const y of me&&p.gun===1?[-6,6]:[0]){
        const end=32-Math.max(0,o.kick)*6;rect(0,y-5,end,10,3,'#b4cbd6',ink,2);
        rect(end-6,y-7,9,14,2,paint[0],ink);if(o.kick>.63)circle(end+7,y,7,'#fff291');
      }
    });
    circle(0,0,15,o.flash>0?'white':paint[0],ink,2.5);circle(-2,-3,11,paint[1]);
    if(me)text('★',0,-1,18,'#fff599','#08508d');else{rect(-11,-5,22,10,4,ink);for(const x of [-5,5])circle(x,0,2.7,'#ffed73')}
    if(boss)text(['♋','◆'.repeat(o.plates),'♛'][info.zone],0,-20,16,'#ffdf33');
  });
  if(!me){const y=o.y-(boss?64:39);rect(o.x-23,y-5,46,11,5,ink);rect(o.x-21,y-3,42*o.hp/o.max,7,3,o.slow>0?'#76fbff':'#ff6251');text(o.hp,o.x,y,15)}
}
function supplies(){
  for(const d of drops){circle(d.x,d.y,13,d.kit?'#27b884':'#ffc332',cream,3);text(d.kit?'+':'¥',d.x,d.y,17,cream,d.kit?'#146952':'#96540d')}
  for(const m of markers)if(!m.done){
    const y=m.y+4*Math.sin(t*3);circle(m.x,m.y+8,24,'#244e4738');
    rect(m.x-29,y-20,58,39,9,m.pet?'#ef9741':'#157d8e',cream,3);text(m.title,m.x,y,m.pet?29:16);
    if(m.pet)text('救我',m.x,y-34,15);else if(m.good&&save.pal===3)text('★',m.x,y-32,20,'#ffda39');
  }
}
function draw(){
  const w=innerWidth/cam.s,h=innerHeight/cam.s;
  cam.x=clamp(p.x,w*.34,W-w*.34)-w/2;cam.y=clamp(p.y,h*.33,H-h*.33)-h*(innerHeight<490?.61:.56);
  c.save();c.scale(cam.s,cam.s);c.translate(-cam.x+shake*(Math.random()-.5),-cam.y+shake*(Math.random()-.5));
  c.lineJoin='round';c.lineCap='round';landscape();supplies();
  for(const e of enemies)tank(e);tank(p);
  if(save.pal>=0)text(pals[save.pal],p.x-39,p.y+27+Math.sin(t*5)*3,25,cream,'');
  if(save.names[save.pal])text(save.names[save.pal],p.x-39,p.y+49,13);
  if(has(11))text('✈',p.x+38*Math.cos(t*3),p.y+38*Math.sin(t*3),23);
  for(const b of shots){const a=shift(b,b.a,-19);line(a.x,a.y,b.x,b.y,b.hostile?'#f54037aa':'#ffffaeaa',7);circle(b.x,b.y,b.hostile?8:6+has(8)*3,b.hostile?'#ff443b':['#ffdc27','#ffdc27','#42eaff','#ff712e','#bd84ff','#ff922c'][b.gun],cream,2)}
  for(const f of fx){c.globalAlpha=Math.min(1,f.life*4);if(f.text)text(f.text,f.x,f.y,19,f.color);else if(f.to)line(f.x,f.y,f.to.x,f.to.y,'#baffff',5);else if(f.track)local(f,f.a,()=>{for(const y of [-17,17])rect(0,y,5,10,1,'#17453340')});else circle(f.x,f.y,9*f.life,f.color)}c.globalAlpha=1;
  for(const o of [...enemies,...markers.filter(m=>!m.done&&m.pet)]){
    const x=clamp(o.x,cam.x+30,cam.x+w-30),y=clamp(o.y,cam.y+85,cam.y+h-42);
    if(x!==o.x||y!==o.y)local(point(x,y),angle(p,o),()=>text('➤',0,0,25,o.pet?'#fff08a':'#ff6b55'));
  }
  c.restore();
}
