const fs=require('fs');
const src=fs.readFileSync(__dirname+'/levels.js','utf8')+fs.readFileSync(__dirname+'/game.js','utf8').replace(/if \(typeof module.*\n?$/,'');
const api=new Function(src+'return {newGame,build,upgrade,callWave,step,stars,towerAt}')();
function play(plan){
  const g=api.newGame(0); let i=0;
  for(let n=0;n<40000 && !g.over;n++){
    while(i<plan.length){ const [a,s,t]=plan[i]; if(a==='b'?api.build(g,s,t):api.upgrade(g,s)) i++; else break; }
    if(!g.queue.length && !g.enemies.length) api.callWave(g);
    api.step(g,0.05);
  }
  return `${g.over} wave ${g.wave} lives ${g.lives}`;
}
const b=(s,t)=>['b',s,t], u=s=>['u',s];
console.log('no towers :',play([]));
console.log('lazy      :',play([b(4,'sling'),b(5,'sling')]));
console.log('slings    :',play([4,5,0,1,3,7,2,8,9,6].map(s=>b(s,'sling')).concat([4,5,3,7,1,4,5,3,7,1].map(u))));
console.log('mixed     :',play([b(4,'sling'),b(5,'soldiers'),b(3,'sprinkler'),b(7,'sling'),b(1,'sling'),u(4),u(7),b(8,'soldiers'),u(1),b(2,'sling'),u(4),u(5),u(3),u(7),b(9,'sling'),b(0,'sprinkler'),u(1),u(2),u(9),u(8)]));
// every tower must reach the path from every build spot
const cov=new Function(src+'return {LEVELS,TOWERS,pathPoint}')();
for (const L of cov.LEVELS) L.spots.forEach(([x,y],i)=>{ for (const [k,T] of Object.entries(cov.TOWERS)){
  let n=0,p; for(let d=0;p=cov.pathPoint(L.path,d);d++) if(Math.hypot(p.x-x,p.y-y)<=T.range[0]) n++;
  if (n<60){ console.log('DEAD SPOT',L.name,i,k,n); process.exitCode=1; }
}});
console.log('spot coverage checked');
