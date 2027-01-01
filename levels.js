// All stage content is data: add stages here without touching game.js.
const TOWERS = {
  sling:    { name:'Slingshot', cost:[70,60,90],  dmg:[12,22,38], range:[95,108,122], rate:[0.8,0.7,0.6], air:true },
  sprinkler:{ name:'Sprinkler', cost:[90,70,100], dmg:[3,6,10],   range:[70,80,90],   rate:[0.9,0.85,0.8], air:true, slow:[0.35,0.45,0.55], splash:true },
  soldiers: { name:'Toy Soldiers', cost:[80,70,100], dmg:[4,7,12], range:[70,75,80], rate:[0.8,0.75,0.7], hp:[60,100,160], air:false }
};
const ENEMIES = {
  ant:    { hp:40,  speed:38, gold:6,  armor:0, bite:5,  r:8 },
  beetle: { hp:150, speed:24, gold:14, armor:4, bite:12, r:12 },
  wasp:   { hp:55,  speed:52, gold:9,  armor:0, bite:0,  r:9, flying:true }
};
const LEVELS = [{
  name:'Lawn 1: The Picnic', gold:220, lives:15,
  path:[[-20,90],[300,90],[300,240],[90,240],[90,400],[310,400],[310,540],[200,540],[200,660]],
  spots:[[110,145],[230,145],[355,170],[190,190],[140,320],[250,290],[40,330],[250,455],[355,470],[150,585]],
  // each wave: [enemy, count, seconds between, start delay]
  waves:[
    [['ant',8,1.1,0]],
    [['ant',12,0.9,0]],
    [['ant',8,1.0,0],['wasp',4,1.4,4]],
    [['beetle',4,2.5,0],['ant',10,0.7,3]],
    [['wasp',10,0.9,0],['ant',10,0.8,2]],
    [['beetle',8,1.8,0],['wasp',6,1.2,5]],
    [['ant',30,0.4,0],['beetle',5,2.2,4]],
    [['beetle',12,1.4,0],['wasp',14,0.8,3],['ant',20,0.5,8]]
  ]
}];
