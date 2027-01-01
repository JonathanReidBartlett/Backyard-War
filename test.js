// Balance and map checks: node test.js
const fs=require('fs');
const src=['levels.js','game.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n').replace(/if \(typeof module.*\n?$/,'');
const api=new Function(src+'return {LEVELS,TOWERS,pathPoint,newGame,build,upgrade,callWave,step,towerAt}')();
// Scripted players. Each plan is a build mix, how many towers before upgrading, and where to start.
const MIXES=[['sling','soldiers','sling','sprinkler','sling','soldiers'],['sling','sling','sprinkler','soldiers'],['soldiers','sling','sprinkler','sling','sling'],['sling']];
function run(i,decide){
  const g=api.newGame(i);
  for(let n=0;n<60000 && !g.over;n++){
    if(n%10===0) decide(g);
    if(!g.queue.length && !g.enemies.length) api.callWave(g);
    api.step(g,0.05);
  }
  return {over:g.over,wave:g.wave,lives:g.lives};
}
function plan(i,mix,wide){
  const N=api.LEVELS[i].spots.length;
  return run(i,g=>{
    const built=g.towers.length, next=g.towers.filter(t=>t.lvl<2).sort((a,b)=>a.lvl-b.lvl||a.id-b.id)[0];
    if(built<wide || (built<N && (!next||next.lvl>0))) api.build(g,built,mix[built%mix.length]);
    else if(next) api.upgrade(g,next.spot);
  });
}
const score=r=>r.over==='won'?100+r.lives:r.wave;
// the strongest of all the plans stands in for a good player
function best(i){ let top=null; for(const mix of MIXES) for(const wide of [3,4,6,8,10]){ const r=plan(i,mix,wide); if(!top||score(r)>score(top)) top=r; } return top; }
// one tower, fully upgraded, on the best spot for it: this must never win
function solo(i,type){ let top=null; api.LEVELS[i].spots.forEach((_,s)=>{ const r=run(i,g=>g.towers.length?api.upgrade(g,s):api.build(g,s,type)); if(!top||score(r)>score(top)) top=r; }); return top; }
module.exports={api,plan,best,solo};
if(require.main===module){
  api.LEVELS.forEach((L,i)=>{
    const b=best(i), solos=Object.keys(api.TOWERS).map(t=>[t,solo(i,t)]);
    console.log(L.name.padEnd(18),'hp',L.hp,'| best plan',b.over,'lives',b.lives,'| solo:',solos.map(([t,r])=>`${t} ${r.over} wave ${r.wave}`).join(', '));
    if(b.over!=='won'||solos.some(([,r])=>r.over==='won')||run(i,()=>{}).over!=='lost') process.exitCode=1;
    L.spots.forEach(([x,y],k)=>{ for(const [type,T] of Object.entries(api.TOWERS)){ let c=0,p; for(let d=0;(p=api.pathPoint(L.path,d));d++) if(Math.hypot(p.x-x,p.y-y)<=T.range[0]) c++; if(c<60){ console.log('DEAD SPOT',L.name,k,type,c); process.exitCode=1; } } });
  });
}
