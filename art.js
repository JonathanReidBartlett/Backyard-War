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
// Each level has its own silhouette: wood and plastic, then metal, then war machine.
function poly(pts,fill,stroke){ ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); if(stroke){ ctx.lineWidth=1.2; ctx.strokeStyle=stroke; ctx.stroke(); } }
function base(t,G){
  const x=t.x,y=t.y; oval(x+3,y+11,23+t.lvl*2,12,'#0005');
  if(t.lvl===0){ ball(x,y+6,20,13,'#c7955a','#6b4522'); oval(x,y+4,14,8,'#0002'); }
  else if(t.lvl===1){ ball(x,y+7,22,14,'#d6d6cf','#5c5c57'); for(let j=0;j<9;j++){ const a=j*TAU/9; ball(x+Math.cos(a)*18,y+6+Math.sin(a)*11,5.5,4,'#d9c79a','#7d6a42'); } }
  else {
    ball(x,y+7,25,16,'#7b818c','#1f232b'); ring(x,y+4,19,'#ffd23f',2);
    for(let j=0;j<8;j++){ const a=j*TAU/8+0.2, px=x+Math.cos(a)*23, py=y+7+Math.sin(a)*14; poly([[px-3,py+1],[px+Math.cos(a)*6,py-7+Math.sin(a)*3],[px+3,py+1]],'#e8edf2','#2a2f38'); }
    ctx.globalAlpha=0.25+0.15*Math.sin(G.time*4); ring(x,y+6,27,'#ff7a3c',3); ctx.globalAlpha=1;
  }
}
function slingshot(t,x,y){
  const L=t.lvl, a=t.aim??-Math.PI/2, kick=Math.max(0,t.cd/TOWERS.sling.rate[L]-0.7)*22;
  ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.translate(-kick,0);
  const fork=(w,col,reach,spread)=>{ line(-11,0,3,0,w+1,col); line(3,0,reach,-spread,w,col); line(3,0,reach,spread,w,col); };
  if(L===0){ fork(7,'#5b3513',14,10); fork(3,'#a86a2c',14,10); line(14,-10,6+kick,0,2,'#d9a066'); line(14,10,6+kick,0,2,'#d9a066'); ball(6+kick,0,3.5,3.5,'#ccc','#555'); }
  else if(L===1){
    fork(8,'#2f3a46',17,13); fork(4,'#9fb2c4',17,13); for(const s of [-1,1]){ circle(17,s*13,3.5,'#e0463c'); line(17,s*13,4+kick,0,3,'#e0463c'); }
    line(-6,-4,-6,4,3,'#c9a227'); ball(4+kick,0,5,5,'#f1f5f9','#46525e');
  } else {
    rect(-18,-5,30,10,'#1b1e25',3); rect(-15,-2.5,24,5,'#c9a227',2);
    for(const s of [-1,1]){
      poly([[2,s*3],[12,s*20],[23,s*17],[16,s*14],[14,s*5]],'#3a404c','#ffd23f');
      poly([[12,s*20],[14,s*27],[17,s*19]],'#e8edf2','#2a2f38');
      line(20,s*17,0+kick,0,2.5,'#ff5a3c'); line(13,s*11,0+kick,0,2,'#ff5a3c');
    }
    for(const s of [-5,0,5]){ circle(2+kick,s,4.5,'#ff8a2a88'); ball(2+kick,s,3,3,'#fff2a8','#d9480f'); }
  }
  ctx.restore();
}
function sprinkler(t,x,y,G){
  const L=t.lvl, spin=G.time*(t.cd>0?6+L*3:0.8);
  const head=(cy,n,len,arm,tip,dir=1,barbs=false)=>{
    for(let j=0;j<n;j++){ const b=spin*dir+j*TAU/n, ex=x+Math.cos(b)*len, ey=cy+Math.sin(b)*len*0.6; line(x,cy,ex,ey,4+L,arm);
      if(barbs){ const dx=Math.cos(b), dy=Math.sin(b)*0.6; poly([[ex-dy*4,ey+dx*4],[ex+dx*9,ey+dy*9],[ex+dy*4,ey-dx*4]],'#e8edf2','#2a2f38'); }
      else ball(ex,ey,3.5+L,3.5+L,'#fff',tip); }
  };
  if(L===0){ rect(x-3,y-3,6,12,'#3f8f4a',2); head(y-4,2,14,'#57b15f','#2f7d38'); ball(x,y-5,5,5,'#b9f0bf','#2f7d38'); }
  else if(L===1){
    rect(x-6,y-12,12,22,'#8a6a1f',3); rect(x-4,y-12,4,22,'#d9b44a',2); rect(x-8,y+2,16,4,'#6b5013',2);
    head(y-14,4,18,'#c9a227','#2f86c9'); ball(x,y-16,7,7,'#fff1b0','#8a6a1f');
  } else {
    for(const s of [-1,1]){ rect(x+s*15-5,y-10,10,20,'#123a5e',5); rect(x+s*15-3,y-8,3,15,'#5fc4ff',2); line(x+s*15,y-8,x,y-4,3,'#39424e'); }
    rect(x-8,y-22,16,32,'#39424e',4); rect(x-5,y-22,5,32,'#aab6c4',2); ring(x,y-2,5,'#ffd23f',2); line(x,y-2,x+Math.cos(spin/3)*4,y-2+Math.sin(spin/3)*4,1.5,'#fff');
    head(y-13,4,19,'#6b7684','#123a5e',-1); head(y-26,6,17,'#c5ced8','#123a5e',1,true);
    ctx.globalAlpha=0.5; circle(x,y-28,11,'#5fd8ff'); ctx.globalAlpha=1; ball(x,y-28,7,7,'#fff','#1479c9');
  }
}
function flag(x,y,h,color,G,skull){ line(x,y,x,y-h,2,'#3a2a1a'); const w=Math.sin(G.time*5)*2; poly([[x+1,y-h],[x+16,y-h+4+w],[x+1,y-h+10]],color); if(skull) circle(x+6,y-h+4+w*0.4,2,'#fff'); }
function barracks(t,x,y,G){
  const L=t.lvl;
  if(L===0){ poly([[x-17,y+9],[x,y-13],[x+17,y+9]],'#7b9c46','#34491c'); poly([[x-5,y+9],[x,y-2],[x+5,y+9]],'#22301a'); flag(x,y-12,12,'#d6453f',G); }
  else if(L===1){
    rect(x-16,y-12,32,22,'#5d6b45',4); rect(x-18,y-16,36,7,'#86995e',3); rect(x-5,y-1,10,11,'#1d2612',2);
    for(const s of [-11,11]) rect(x+s-3,y-6,6,3,'#111',1);
    for(let j=-2;j<=2;j++) ball(x+j*8,y+11,5,3.5,'#d9c79a','#7d6a42');
    flag(x+8,y-16,16,'#d6453f',G);
  } else {
    rect(x-15,y-16,30,27,'#444b57',2); rect(x-15,y-16,30,4,'#ffd23f',1);
    for(const s of [-1,1]){ rect(x+s*17-6,y-24,12,35,'#2f3540',2); for(const k of [-5,0,5]) rect(x+s*17+k-1.5,y-28,3,5,'#2f3540'); poly([[x+s*17-6,y-28],[x+s*17,y-40],[x+s*17+6,y-28]],'#a8231c','#ffd23f'); rect(x+s*17-1.5,y-17,3,7,'#ffb13c'); }
    poly([[x-7,y+11],[x-7,y],[x,y-6],[x+7,y],[x+7,y+11]],'#15181e','#ffd23f'); for(const k of [-3,0,3]) line(x+k,y-1,x+k,y+10,1,'#8a93a0');
    line(x-5,y-22,x-19,y-25,5,'#15181e'); line(x+5,y-22,x+19,y-25,5,'#15181e');
    flag(x,y-16,24,'#1b1e25',G,true);
  }
}
function drawTower(t,G){
  base(t,G);
  const x=t.x,y=t.y-4;
  if(t.type==='sling') slingshot(t,x,y-t.lvl*2); else if(t.type==='sprinkler') sprinkler(t,x,y,G); else barracks(t,x,y,G);
}
function soldier(s,G){
  const foe=G.enemies.find(e=>e.id===s.foe), t=G.towers.find(t=>t.id===s.tower), L=t.lvl, a=foe?Math.atan2(foe.y-s.y,foe.x-s.x):-Math.PI/2;
  const jab=foe&&s.cd>TOWERS.soldiers.rate[L]-0.2?8:0, x=s.x,y=s.y, cx=Math.cos(a), cy=Math.sin(a);
  const [light,dark,helm]=[['#a6dc5c','#3f7a1f','#35611c'],['#b9c98a','#4d5c2c','#8d9aa6'],['#7b8494','#1c2029','#ffd23f']][L];
  oval(x+2,y+8,8+L,3.5,'#0004');
  line(x-3,y+2,x-4,y+8,3.5,dark); line(x+3,y+2,x+4,y+8,3.5,dark);
  if(L===2) poly([[x-6,y-5],[x-10,y+7],[x,y+3]],'#a8231c');
  ball(x,y,5.5+L*0.7,6.5+L*0.5,light,dark); ball(x,y-8,4.5,4.5,'#f0d2a8','#9a6b3f'); oval(x,y-11,6+L*0.5,3.6,helm);
  if(L===2) poly([[x-2,y-13],[x,y-20],[x+2,y-13]],'#e0463c');
  const reach=9+L*3+jab, tx=x+cx*reach, ty=y+cy*reach;
  line(x,y,tx,ty,2+L*0.5,L===2?'#c9a227':'#3a2a1a');
  poly([[tx+cx*(5+L*2),ty+cy*(5+L*2)],[tx-cy*(2+L),ty+cx*(2+L)],[tx+cy*(2+L),ty-cx*(2+L)]],'#f1f5f9','#39424e');
  if(L>0){ const sx=x-cy*6, sy=y+cx*3+1; ball(sx,sy,4+L,5+L,L===2?'#ff6a55':'#dbe4ec',L===2?'#6d1410':'#5d6b77'); circle(sx,sy,1.5,'#ffd23f'); }
  health(x,y-19-L*3,14+L*2,s.hp/s.max);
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
  const n=8+(s.lvl||0)*4;
  for(let j=0;j<n;j++) for(let k=0;k<4;k++){ const d=s.r*Math.max(0,f-k*0.09), a=j*TAU/n+d/60; circle(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d-Math.sin(f*Math.PI)*8,3.5-k*0.7,'#d9f4ff'); }
  ctx.globalAlpha=1;
}
function pebble(s){
  const f=Math.min(1,1-s.life/0.3), fly=Math.min(1,f/0.65), at=p=>[s.x+(s.tx-s.x)*p,s.y+(s.ty-s.y)*p-Math.sin(p*Math.PI)*16];
  const L=s.lvl||0;
  if(fly<1){ line(...at(Math.max(0,fly-0.25-L*0.08)),...at(fly),3.5+L*1.5,['#fff9','#cfe6ffcc','#ff8a2acc'][L]); ball(...at(fly),4+L,4+L,['#ccc','#f1f5f9','#fff2a8'][L],['#444','#46525e','#d9480f'][L]); }
  else { const b=(f-0.65)/0.35; ctx.globalAlpha=1-b; for(let j=0;j<6;j++){ const a=j*TAU/6; line(s.tx+Math.cos(a)*(4+b*8),s.ty+Math.sin(a)*(4+b*8),s.tx+Math.cos(a)*(9+b*12),s.ty+Math.sin(a)*(9+b*12),3+L,['#ffe45c','#dff1ff','#ff8a2a'][L]); } ctx.globalAlpha=1; }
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
