// Geometría de presentación: (x,y) del mundo se representa en el plano (x,z).
(() => {
  'use strict';
  const COLORS=Object.freeze({floor:[.55,.66,.60],rock:[.18,.24,.31],player:[.22,.67,1],npc:[.96,.65,.30],interacting:[.72,.48,1],disabled:[.42,.46,.50],user:[.28,.84,.79],cafe:[.73,.40,.20],archive:[.53,.42,.77],storage:[.47,.34,.22],object:[.78,.71,.35]});
  const faces=[
    {normal:[0,1,0],corners:[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]]},
    {normal:[0,-1,0],corners:[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]]},
    {normal:[1,0,0],corners:[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]},
    {normal:[-1,0,0],corners:[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]]},
    {normal:[0,0,1],corners:[[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,1]]},
    {normal:[0,0,-1],corners:[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]}
  ];
  function box(out,x,y,z,width,height,depth,color){
    for(const face of faces){
      const light=.65+Math.max(0,face.normal[0]*.25+face.normal[1]*.65+face.normal[2]*.35)*.35;
      for(const index of [0,1,2,0,2,3]){
        const v=face.corners[index];out.push(x+v[0]*width/2,y+v[1]*height/2,z+v[2]*depth/2,...color.map(c=>c*light));
      }
    }
  }
  function terrain(world){
    const vertices=[];
    world.tiles.forEach((tile,i)=>{
      const x=i%world.width+.5,z=Math.floor(i/world.width)+.5;
      if(tile==='rock')box(vertices,x,.55,z,.99,1.1,.99,COLORS.rock);
      else box(vertices,x,-.05,z,.98,.1,.98,COLORS.floor);
    });
    for(const object of world.simulation.objects){
      const color=Object.hasOwn(COLORS,object.kind)?COLORS[object.kind]:COLORS.object,x=object.position.x+.5,z=object.position.y+.5;
      box(vertices,x,.10,z,.72,.20,.72,color);
      box(vertices,x,.26,z,.30,.14,.30,color.map(c=>Math.min(1,c+.15)));
    }
    return new Float32Array(vertices);
  }
  function actors(world,{showNpcs=true}={}){
    const vertices=[],list=[];
    if(world.simulation.player)list.push({...world.simulation.player,color:COLORS.player});
    for(const user of world.simulation.users)list.push({...user,color:COLORS.user});
    if(showNpcs)for(const npc of world.simulation.npcs)list.push({...npc,color:!npc.enabled?COLORS.disabled:npc.runtime.interactionPaused?COLORS.interacting:COLORS.npc});
    for(const actor of list){
      const x=actor.position.x+.5,z=actor.position.y+.5;
      box(vertices,x,.52,z,.42,.65,.32,actor.color);
      box(vertices,x,.99,z,.30,.30,.30,[.88,.73,.59]);
      box(vertices,x-.12,.10,z,.16,.20,.25,actor.color);
      box(vertices,x+.12,.10,z,.16,.20,.25,actor.color);
    }
    return new Float32Array(vertices);
  }
  globalThis.WorldScene3D=Object.freeze({terrain,actors,COLORS});
})();
