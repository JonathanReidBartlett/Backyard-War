// Balance and map checks: node test.js
const fs=require('fs');
const src=['levels.js','game.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n').replace(/if \(typeof module.*\n?$/,'');
const api=new Function(src+'return {LEVELS,TOWERS,pathPoint,newGame,build,upgrade,callWave,step,towerAt}')();
// A simple scripted player: mixes towers, fills 6 spots, upgrades, then fills the rest.
function play(i,mode){
  const g=api.newGame(i), mix=mode==='slings'?['sling']:['sling','soldiers','sling','sprinkler','sling','soldiers'];
  for(let n=0;n<60000 && !g.over;n++){
    if(mode!=='none' && n%10===0){
      const built=g.towers.length, next=g.towers.filter(t=>t.lvl<2).sort((a,b)=>a.lvl-b.lvl||a.id-b.id)[0];
      if(built<6 || (built<api.LEVELS[i].spots.length && (!next||next.lvl>0))) api.build(g,built,mix[built%mix.length]);
      else if(next) api.upgrade(g,next.spot);
    }
    if(!g.queue.length && !g.enemies.length) api.callWave(g);
    api.step(g,0.05);
  }
  return {over:g.over,wave:g.wave,lives:g.lives};
}
module.exports={api,play};
if(require.main===module){
  api.LEVELS.forEach((L,i)=>{
    const m=play(i,'mixed'), s=play(i,'slings'), n=play(i,'none');
    console.log(L.name.padEnd(18),'tough',L.tough,'| mixed',m.over,m.lives,'| slings only',s.over,s.lives,'| no towers',n.over);
    if(m.over!=='won'||n.over!=='lost') process.exitCode=1;
    L.spots.forEach(([x,y],k)=>{ for(const [type,T] of Object.entries(api.TOWERS)){ let c=0,p; for(let d=0;(p=api.pathPoint(L.path,d));d++) if(Math.hypot(p.x-x,p.y-y)<=T.range[0]) c++; if(c<60){ console.log('DEAD SPOT',L.name,k,type,c); process.exitCode=1; } } });
  });
}
