// Game rules only: no DOM, so it runs in the browser and in tests.
function newGame(i){
  const L = LEVELS[i];
  return { v:2, fx:[], level:i, gold:L.gold, lives:L.lives, wave:0, towers:[], enemies:[], soldiers:[], shots:[], queue:[], time:0, cool:0, over:null, nextId:1 };
}
function pathPoint(path, d){
  for (let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i], len=Math.hypot(bx-ax,by-ay);
    if (d<=len) return {x:ax+(bx-ax)*d/len, y:ay+(by-ay)*d/len};
    d-=len;
  }
  return null;
}
function nearestOnPath(path, x, y){
  let best=null;
  for (let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i], dx=bx-ax, dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    const p={x:ax+dx*t,y:ay+dy*t};
    if (!best || Math.hypot(p.x-x,p.y-y)<Math.hypot(best.x-x,best.y-y)) best=p;
  }
  return best;
}
function towerAt(g,s){ return g.towers.find(t=>t.spot===s); }
function build(g,spot,type){
  const cost=TOWERS[type].cost[0];
  if (g.over || towerAt(g,spot) || g.gold<cost) return false;
  const [x,y]=LEVELS[g.level].spots[spot], t={id:g.nextId++,spot,type,x,y,lvl:0,cd:0,spent:cost};
  g.gold-=cost; g.towers.push(t);
  if (type==='soldiers'){
    const p=nearestOnPath(LEVELS[g.level].path,x,y);
    [[-11,-6],[11,-6],[0,9]].forEach(([ox,oy])=>g.soldiers.push({tower:t.id,x:p.x+ox,y:p.y+oy,hp:TOWERS.soldiers.hp[0],max:TOWERS.soldiers.hp[0],cd:0,dead:0,foe:null}));
  }
  return true;
}
function upgrade(g,spot){
  const t=towerAt(g,spot); if (!t || g.over || t.lvl>=2) return false;
  const cost=TOWERS[t.type].cost[t.lvl+1]; if (g.gold<cost) return false;
  g.gold-=cost; t.spent+=cost; t.lvl++;
  g.soldiers.filter(s=>s.tower===t.id).forEach(s=>{ s.max=TOWERS.soldiers.hp[t.lvl]; s.hp=s.max; });
  return true;
}
function sell(g,spot){
  const t=towerAt(g,spot); if (!t || g.over) return false;
  g.gold+=Math.floor(t.spent*0.6);
  g.towers=g.towers.filter(x=>x!==t); g.soldiers=g.soldiers.filter(s=>s.tower!==t.id);
  return true;
}
function callWave(g){
  const L=LEVELS[g.level];
  if (g.over || g.queue.length || g.wave>=L.waves.length) return false;
  if (g.wave>0 && g.enemies.length) g.gold+=15; // early-call bonus
  L.waves[g.wave].forEach(([type,n,gap,delay])=>{ for(let k=0;k<n;k++) g.queue.push({type,at:g.time+delay+k*gap}); });
  g.queue.sort((a,b)=>a.at-b.at); g.wave++;
  return true;
}
function hurt(e,dmg){ e.hp-=Math.max(1,dmg*(e.slowT>0?1.4:1)-ENEMIES[e.type].armor); } // wet bugs take 40% more
function step(g,dt){
  if (g.over) return;
  const L=LEVELS[g.level]; g.time+=dt;
  while (g.queue.length && g.queue[0].at<=g.time){
    const {type}=g.queue.shift(), p=pathPoint(L.path,0), hp=ENEMIES[type].hp*L.hp*(1+L.tough*(g.wave-1)); // enemies toughen each wave
    g.enemies.push({id:g.nextId++,type,hp,max:hp,d:0,x:p.x,y:p.y,slow:0,slowT:0,cd:0,blocked:false});
  }
  // the queen lays new ants as she walks
  for (const q of g.enemies.filter(e=>ENEMIES[e.type].spawns)){
    q.lay=(q.lay??4)-dt;
    if (q.lay<=0){ q.lay=4; const hp=ENEMIES.ant.hp*L.hp*(1+L.tough*(g.wave-1)), d=Math.max(0,q.d-20), p=pathPoint(L.path,d);
      g.enemies.push({id:g.nextId++,type:'ant',hp,max:hp,d,x:p.x,y:p.y,slow:0,slowT:0,cd:0,blocked:false}); }
  }
  const byId=new Map(g.enemies.map(e=>[e.id,e])), held=new Set();
  for (const s of g.soldiers){
    if (s.dead>0){ s.dead-=dt; if (s.dead<=0) s.hp=s.max; continue; }
    const t=g.towers.find(t=>t.id===s.tower);
    let e=byId.get(s.foe);
    if (!e || e.hp<=0){
      const free=g.enemies.filter(e=>e.hp>0 && !ENEMIES[e.type].flying && Math.hypot(e.x-s.x,e.y-s.y)<26);
      e=free.find(e=>!held.has(e.id)) || free[0]; s.foe=e?e.id:null;
    }
    if (!e){ s.hp=Math.min(s.max,s.hp+8*dt); continue; }
    held.add(e.id); s.cd-=dt;
    if (s.cd<=0){ hurt(e,TOWERS.soldiers.dmg[t.lvl]); s.cd=TOWERS.soldiers.rate[t.lvl]; }
  }
  for (const e of g.enemies){
    const E=ENEMIES[e.type];
    e.slowT-=dt; e.blocked=held.has(e.id);
    if (e.blocked){
      e.cd-=dt;
      if (e.cd<=0){
        const s=g.soldiers.find(s=>s.foe===e.id && s.dead<=0);
        if (s){ s.hp-=E.bite; if (s.hp<=0){ s.dead=8; s.foe=null; } }
        e.cd=1;
      }
    } else {
      e.d+=E.speed*(e.slowT>0?1-e.slow:1)*dt;
      const p=pathPoint(L.path,e.d);
      if (p){ if (p.x!==e.x||p.y!==e.y) e.ang=Math.atan2(p.y-e.y,p.x-e.x); e.x=p.x; e.y=p.y; } else { e.leaked=true; g.lives-=E.cost||1; }
    }
  }
  for (const t of g.towers){
    if (t.type==='soldiers') continue;
    const T=TOWERS[t.type]; t.cd-=dt;
    if (t.cd>0) continue;
    const inRange=g.enemies.filter(e=>e.hp>0 && !e.leaked && Math.hypot(e.x-t.x,e.y-t.y)<=T.range[t.lvl]);
    if (!inRange.length) continue;
    t.cd=T.rate[t.lvl];
    if (T.splash){
      inRange.forEach(e=>{ hurt(e,T.dmg[t.lvl]+ENEMIES[e.type].armor); e.slow=T.slow[t.lvl]; e.slowT=1.2; });
      g.shots.push({splash:true,lvl:t.lvl,x:t.x,y:t.y,r:T.range[t.lvl],life:0.5});
    } else {
      const e=inRange.reduce((a,b)=>b.d>a.d?b:a); // furthest along the path
      hurt(e,T.dmg[t.lvl]); t.aim=Math.atan2(e.y-t.y,e.x-t.x); g.shots.push({lvl:t.lvl,x:t.x,y:t.y,tx:e.x,ty:ENEMIES[e.type].flying?e.y-10:e.y,life:0.3});
    }
  }
  g.shots.forEach(s=>s.life-=dt); g.shots=g.shots.filter(s=>s.life>0);
  g.fx.forEach(p=>p.life-=dt); g.fx=g.fx.filter(p=>p.life>0);
  g.enemies=g.enemies.filter(e=>{ if (e.hp<=0){ const gold=ENEMIES[e.type].gold; g.gold+=gold; g.fx.push({id:e.id,x:e.x,y:e.y,gold,life:0.8}); return false; } return !e.leaked; });
  if (g.lives<=0){ g.lives=0; g.over='lost'; }
  else if (g.wave===L.waves.length && !g.queue.length && !g.enemies.length) g.over='won';
}
function stars(g){ const f=g.lives/LEVELS[g.level].lives; return f>=0.9?3:f>=0.5?2:1; }
if (typeof module!=='undefined') module.exports={newGame,build,upgrade,sell,callWave,step,stars,towerAt};
