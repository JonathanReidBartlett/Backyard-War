// All drawing. Reads game state, never changes it.
const TAU=Math.PI*2;
let ctx;
function circle(x,y,r,fill){ ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fillStyle=fill; ctx.fill(); }
function oval(x,y,rx,ry,fill,rot=0){ ctx.beginPath(); ctx.ellipse(x,y,rx,ry,rot,0,TAU); ctx.fillStyle=fill; ctx.fill(); }
function ring(x,y,r,color,w=2){ ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.strokeStyle=color; ctx.lineWidth=w; ctx.stroke(); }
function line(x1,y1,x2,y2,w,color){ ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineWidth=w; ctx.strokeStyle=color; ctx.lineCap='round'; ctx.stroke(); }
function rect(x,y,w,h,fill,r=0){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill(); }
function text(s,x,y,size,color='#fff'){ ctx.font=`800 ${size}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round'; ctx.lineWidth=3; ctx.strokeStyle='#0009'; ctx.strokeText(s,x,y); ctx.fillStyle=color; ctx.fillText(s,x,y); }
// lit sphere: light from the top left
function ball(x,y,rx,ry,light,dark,rot=0){
  const g=ctx.createRadialGradient(x-rx*0.4,y-ry*0.5,1,x,y,Math.max(rx,ry)*1.1);
  g.addColorStop(0,light); g.addColorStop(1,dark); oval(x,y,rx,ry,g,rot);
}
function seeded(n){ return ()=>(n=(n*16807)%2147483647)/2147483647; }

// ---------- scenery (painted once per stage) ----------
function paintBackground(L,i){
  const c=document.createElement('canvas'); c.width=800; c.height=1320;
  const keep=ctx; ctx=c.getContext('2d'); ctx.scale(2,2);
  const R=seeded(i*977+13);
  const sky=ctx.createLinearGradient(0,0,400,660); sky.addColorStop(0,L.grass[0]); sky.addColorStop(1,L.grass[1]);
  ctx.fillStyle=sky; ctx.fillRect(0,0,400,660);
  for(let k=0;k<70;k++) oval(R()*400,R()*660,20+R()*40,14+R()*26,R()<0.5?'#ffffff0a':'#0000000c');
  for(let k=0;k<1100;k++){ const x=R()*400,y=R()*660; line(x,y,x+(R()-0.5)*4,y-3-R()*4,1.2,R()<0.5?'#2f6b2466':'#b4e06d55'); }
  const trace=()=>{ ctx.beginPath(); L.path.forEach((p,k)=>k?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.lineJoin=ctx.lineCap='round'; };
  [[44,'#00000022'],[40,'#7a5a33'],[34,'#c9a064'],[22,'#d9b579']].forEach(([w,col])=>{ trace(); ctx.lineWidth=w; ctx.strokeStyle=col; ctx.stroke(); });
  let p; for(let d=0;(p=pathPoint(L.path,d));d+=5) circle(p.x+(R()-0.5)*26,p.y+(R()-0.5)*26,0.7+R()*1.8,R()<0.5?'#8a693e99':'#f0d8a899');
  const clear=(x,y)=>{ const n=nearestOnPath(L.path,x,y); return Math.hypot(n.x-x,n.y-y)>34 && L.spots.every(s=>Math.hypot(s[0]-x,s[1]-y)>32); };
  for(let k=0,placed=0;k<300&&placed<34;k++){
    const x=12+R()*376,y=12+R()*630; if(!clear(x,y)) continue; placed++;
    const kind=R();
    if(kind<0.5){ const col=['#fff','#ffd54a','#ff8fb3','#b9a7ff'][Math.floor(R()*4)]; for(let j=0;j<5;j++) circle(x+Math.cos(j*TAU/5)*4,y+Math.sin(j*TAU/5)*4,3,col); circle(x,y,2.5,'#e9a100'); }
    else if(kind<0.75){ oval(x+3,y+4,11,7,'#0003'); ball(x,y,10,8,'#d8d8d0','#6d6d66'); }
    else { oval(x+3,y+6,16,9,'#0003'); for(let j=0;j<6;j++) ball(x+(R()-0.5)*18,y+(R()-0.5)*12,8,8,'#7cc24a','#2c5e1e'); }
  }
  ctx=keep; return c;
}
function picnic(){
  oval(200,650,62,16,'#0003'); rect(150,612,100,52,'#f4f0e6',6);
  ctx.fillStyle='#d6453f'; for(let x=0;x<10;x++) for(let y=0;y<5;y++) if((x+y)%2) ctx.fillRect(150+x*10,612+y*10,10,Math.min(10,664-612-y*10));
  ctx.beginPath(); ctx.moveTo(166,642); ctx.lineTo(194,622); ctx.lineTo(198,648); ctx.closePath(); ctx.fillStyle='#f2c879'; ctx.fill(); ctx.strokeStyle='#a8742f'; ctx.lineWidth=2.5; ctx.stroke();
  line(170,643,193,640,3,'#6dbb3f'); ball(222,636,13,13,'#ff7a6b','#a81f1f'); line(222,624,225,617,2,'#5a3a1a'); oval(229,620,5,2.5,'#5fae3a',-0.5);
}
function plot(x,y){ oval(x+1,y+4,19,13,'#0004'); ball(x,y,18,14,'#b98d55','#6e4c28'); ring(x,y,12,'#fff6',1.5); line(x-5,y,x+5,y,3,'#fff'); line(x,y-5,x,y+5,3,'#fff'); }

// ---------- towers ----------
function base(t){
  oval(t.x+3,t.y+10,22,11,'#0005');
  ball(t.x,t.y+6,20,13,['#c7955a','#c9c9c4','#ffe48a'][t.lvl],['#6b4522','#63635e','#a97800'][t.lvl]);
  oval(t.x,t.y+3,15,9,'#0002');
}
function drawTower(t,G){
  base(t);
  const x=t.x,y=t.y-4;
  if(t.type==='sling'){
    const a=t.aim??-Math.PI/2, kick=Math.max(0,t.cd/TOWERS.sling.rate[t.lvl]-0.7)*22;
    ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.translate(-kick,0);
    line(-10,0,3,0,8,'#5b3513'); line(3,0,15,-11,7,'#5b3513'); line(3,0,15,11,7,'#5b3513');
    line(-10,0,3,0,4,'#a86a2c'); line(3,0,15,-11,3.5,'#a86a2c'); line(3,0,15,11,3.5,'#a86a2c');
    line(15,-11,6+kick,0,2.5,'#e0463c'); line(15,11,6+kick,0,2.5,'#e0463c'); ball(6+kick,0,4,4,'#bbb','#333'); ctx.restore();
  } else if(t.type==='sprinkler'){
    rect(x-4,y-4,8,14,'#8d99a3',2); ball(x,y-6,11,9,'#8ed0ff','#14578f');
    const a=G.time*(t.cd>0?6:0.8);
    for(let j=0;j<3;j++){ const b=a+j*TAU/3, ex=x+Math.cos(b)*17, ey=y-6+Math.sin(b)*10; line(x,y-6,ex,ey,5,'#5d6b75'); ball(ex,ey,3.5,3.5,'#fff','#4aa8e0'); }
    ball(x,y-8,5,5,'#fff','#3a7fb5');
  } else {
    rect(x-13,y-8,26,18,'#4f6b2f',3); rect(x-13,y-8,26,6,'#6d8f42',3); rect(x-4,y,8,10,'#26361a',2);
    line(x+6,y-8,x+6,y-24,2,'#5a3a1a'); ctx.beginPath(); ctx.moveTo(x+7,y-24); ctx.lineTo(x+21,y-20+Math.sin(G.time*5)*2); ctx.lineTo(x+7,y-15); ctx.fillStyle='#d6453f'; ctx.fill();
  }
}
function soldier(s,G){
  const foe=G.enemies.find(e=>e.id===s.foe), t=G.towers.find(t=>t.id===s.tower), a=foe?Math.atan2(foe.y-s.y,foe.x-s.x):-Math.PI/2;
  const jab=foe&&s.cd>TOWERS.soldiers.rate[t.lvl]-0.2?8:0, x=s.x,y=s.y;
  oval(x+2,y+8,8,3.5,'#0004');
  line(x-3,y+2,x-4,y+8,3.5,'#3b6b1f'); line(x+3,y+2,x+4,y+8,3.5,'#3b6b1f');
  ball(x,y,5.5,6.5,'#a6dc5c','#3f7a1f'); ball(x,y-8,4.5,4.5,'#b9e77a','#4c8a28'); oval(x,y-10.5,6,3.2,'#35611c');
  line(x,y,x+Math.cos(a)*(9+jab),y+Math.sin(a)*(9+jab),2.5,'#2c3a1e'); circle(x+Math.cos(a)*(10+jab),y+Math.sin(a)*(10+jab),1.8,'#e8eef2');
  health(x,y-17,14,s.hp/s.max);
}
function health(x,y,w,f){ rect(x-w/2-1,y-1,w+2,5,'#000a',2); rect(x-w/2,y,Math.max(0,w*f),3,f>0.5?'#7dff6a':f>0.25?'#ffd23f':'#ff5a4a',1.5); }

// ---------- bugs (drawn facing right, then turned) ----------
function legs(n,len,step,color,w){ for(let j=0;j<n;j++){ const x=(j-(n-1)/2)*5, sw=Math.sin(step+j*2.1)*3; for(const side of [-1,1]){ line(x,side*3,x+sw*side,side*len*0.7,w,color); line(x+sw*side,side*len*0.7,x+sw*side*1.7-2,side*len,w*0.8,color); } } }
function ant(step,scale,light,dark){
  ctx.scale(scale,scale); legs(3,11,step,'#2a0f08',1.8);
  ball(-9,0,8,6.5,light,dark); ball(0,0,4.5,4,light,dark); ball(8,0,6,5.5,light,dark);
  for(const s of [-1,1]){ line(11,s*3,16,s*7,1.4,'#2a0f08'); circle(16.5,s*7.5,1.4,'#2a0f08'); circle(10,s*3,2.2,'#fff'); circle(11,s*3,1.2,'#000'); line(13,s*2,16,s,1.6,'#2a0f08'); }
}
function bug(e,G){
  const E=ENEMIES[e.type], fly=E.flying?16:0, step=e.d*0.5;
  oval(e.x+3,e.y+5,E.r*1.1,E.r*0.6,'#0004');
  ctx.save(); ctx.translate(e.x,e.y-fly+(fly?Math.sin(G.time*9+e.id)*2:0)); ctx.rotate(e.ang||0);
  if(e.type==='ant') ant(step,0.95,'#d0603a','#4a150a');
  else if(e.type==='queen'){ ant(step*0.5,2.1,'#c2418a','#3d0a2a'); ball(-14,0,9,7,'#ffb3e0','#8a1c62'); ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.moveTo(5,-6); [[12,-8],[8,-3],[15,0],[8,3],[12,8],[5,6]].forEach(p=>ctx.lineTo(...p)); ctx.fill(); }
  else if(e.type==='beetle'){
    legs(3,15,step,'#0c1322',2.4); ball(11,0,7,7,'#5a6f99','#0f1830'); ball(-2,0,14,11.5,'#6fd0b0','#0e3b46'); line(-15,0,9,0,1.5,'#062027'); oval(-5,-5,6,2.5,'#fff6',-0.2);
    for(const s of [-1,1]){ circle(14,s*3.5,2.2,'#fff'); circle(15,s*3.5,1.2,'#000'); line(16,s*2,22,s*5,2,'#0f1830'); }
  } else {
    const flap=Math.sin(G.time*55+e.id)*0.35;
    for(const s of [-1,1]) oval(-2,s*10,5,10,'#e8f6ffb0',s*(0.5+flap));
    ball(-7,0,9,6.5,'#ffe45c','#b87700'); for(const x of [-10,-5]) line(x,-5.5,x,5.5,2.6,'#2b1b00'); line(-15,0,-20,0,2,'#2b1b00'); ball(3,0,5,4.5,'#6b4a12','#241500'); ball(9,0,4.5,4.5,'#ffe45c','#b87700');
    for(const s of [-1,1]){ circle(11,s*2.5,1.6,'#000'); line(11,s*3,16,s*6,1,'#2b1b00'); }
  }
  ctx.restore();
  if(e.slowT>0){ ring(e.x,e.y-fly,E.r+3,'#8fd8ffaa'); circle(e.x+Math.sin(G.time*8+e.id)*E.r,e.y-fly+E.r*0.6,2,'#bfeaff'); }
  if(e.hp<e.max) health(e.x,e.y-fly-E.r-9,E.r*2.4,e.hp/e.max);
}

// ---------- effects ----------
function spray(s){
  const f=Math.min(1,1-s.life/0.5);
  ctx.globalAlpha=1-f*0.6; circle(s.x,s.y,s.r*f,'#8fd8ff40'); ring(s.x,s.y,s.r*f,'#e6f8ff',1.5);
  for(let j=0;j<10;j++) for(let k=0;k<4;k++){ const d=s.r*Math.max(0,f-k*0.09), a=j*TAU/10+d/60; circle(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d-Math.sin(f*Math.PI)*8,3.5-k*0.7,'#d9f4ff'); }
  ctx.globalAlpha=1;
}
function pebble(s){
  const f=Math.min(1,1-s.life/0.3), fly=Math.min(1,f/0.65), at=p=>[s.x+(s.tx-s.x)*p,s.y+(s.ty-s.y)*p-Math.sin(p*Math.PI)*16];
  if(fly<1){ line(...at(Math.max(0,fly-0.25)),...at(fly),3.5,'#fff9'); ball(...at(fly),5,5,'#ccc','#333'); }
  else { const b=(f-0.65)/0.35; ctx.globalAlpha=1-b; for(let j=0;j<6;j++){ const a=j*TAU/6; line(s.tx+Math.cos(a)*(4+b*8),s.ty+Math.sin(a)*(4+b*8),s.tx+Math.cos(a)*(9+b*12),s.ty+Math.sin(a)*(9+b*12),3,'#ffe45c'); } ctx.globalAlpha=1; }
}
function splat(p){
  const f=1-p.life/0.8, R=seeded(p.id*31+7);
  ctx.globalAlpha=1-f; for(let j=0;j<7;j++){ const a=R()*TAU,d=R()*18*Math.min(1,f*3); circle(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d,2+R()*4,'#9bd636'); }
  text('+'+p.gold,p.x,p.y-12-f*20,13,'#ffe45c'); ctx.globalAlpha=1;
}

let bg=null, bgLevel=-1;
function drawGame(context,G,sel){
  ctx=context; const L=LEVELS[G.level];
  if(bgLevel!==G.level){ bg=paintBackground(L,G.level); bgLevel=G.level; }
  ctx.setTransform(2,0,0,2,0,0);
  ctx.drawImage(bg,0,0,400,660); picnic();
  L.spots.forEach(([x,y],i)=>{ if(!towerAt(G,i)) plot(x,y); if(sel===i){ ring(x,y,23,'#fff',3); if(!towerAt(G,i)) ring(x,y,80,'#ffffff55'); } });
  const sprites=[...G.towers.map(t=>[t.y,()=>drawTower(t,G)]),...G.soldiers.filter(s=>s.dead<=0).map(s=>[s.y,()=>soldier(s,G)]),...G.enemies.map(e=>[ENEMIES[e.type].flying?999:e.y,()=>bug(e,G)])];
  sprites.sort((a,b)=>a[0]-b[0]).forEach(s=>s[1]());
  const t=sel===null?null:towerAt(G,sel); if(t){ const r=TOWERS[t.type].range[t.lvl]; circle(t.x,t.y,r,'#ffffff18'); ring(t.x,t.y,r,'#ffffffaa'); }
  G.shots.forEach(s=>(s.splash?spray:pebble)(s)); G.fx.forEach(splat);
  if(G.wave===0 && !G.over){ text(L.name,200,26,18); text(L.tip,200,47,12,'#ffe9a8'); }
  if(G.over){
    ctx.fillStyle='#000b'; ctx.fillRect(0,0,400,660);
    text(G.over==='won'?'Picnic saved!':'The bugs got lunch',200,270,30);
    if(G.over==='won') text('★'.repeat(stars(G))+'☆'.repeat(3-stars(G)),200,330,48,'#ffd23f');
  }
}
