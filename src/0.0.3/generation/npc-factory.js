// Instancias desde plantillas: aparición, casa y puestos por mapa.
(() => {
  'use strict';
const terrain=globalThis.TerrainCore,npcCore=globalThis.NpcCore;
const {validateWorld,addNpc,replaceNpcs}=globalThis.WorldState;
const component=(...args)=>globalThis.BehaviorCore.component(...args);
    function defaultPoints(map, position, itinerary = [], occupied = new Set()) {
      const originalTarget = itinerary.find(action => action.type === 'moveTo' && (action.target.x !== position.x || action.target.y !== position.y))?.target;
      const reachable = component(map, position);
      const oldTargetReachable = originalTarget && reachable.some(p => p.x === originalTarget.x && p.y === originalTarget.y);
      const farthest = (oldTargetReachable ? originalTarget : null) ?? reachable.filter(p => !occupied.has(p.y * map.width + p.x)).at(-1) ?? position;
      return { home: { ...position }, patrol: { ...farthest } };
    }
    function nearbyPoints(map,start,maxDistance,blocked = new Set()) {
      const queue=[{...start,distance:0}],seen=new Set([start.y*map.width+start.x]);
      for (let i=0;i<queue.length;i++) {
        const p=queue[i]; if (p.distance>=maxDistance) continue;
        for (const next of [{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}]) {
          const key=next.y*map.width+next.x;
          if (!npcCore.isFloor(map,next) || seen.has(key) || blocked.has(key)) continue;
          seen.add(key);queue.push({...next,distance:p.distance+1});
        }
      }
      return queue;
    }
    function createNpcFromTemplate(world, {id, name, storyId}) {
      const valid = validateWorld(world);
      if (valid.simulation.npcs.length >= 100) throw new Error('Se alcanzó el límite de 100 NPC.');
      if (storyId !== null && !valid.simulation.storyTemplates.some(template => template.id === storyId)) throw new Error('Selecciona una plantilla de historia válida.');
      const actors = [...valid.simulation.npcs, ...valid.simulation.users, ...(valid.simulation.player ? [valid.simulation.player] : [])];
      const occupied = new Set(actors.map(actor => actor.position.y * valid.width + actor.position.x));
      const reserved = new Set([...occupied,...valid.simulation.npcs.flatMap(npc => Object.values(npc.mapPoints).map(p=>p.y*valid.width+p.x))]);
      let index = valid.tiles.findIndex((tile,i) => tile === terrain.TILE.FLOOR && !reserved.has(i));
      if (index<0) index=valid.tiles.findIndex((tile,i) => tile === terrain.TILE.FLOOR && !occupied.has(i));
      if (index < 0) throw new Error('No hay suelo libre para otro NPC.');
      let position = {x:index%valid.width,y:Math.floor(index/valid.width)};
      const template=valid.simulation.storyTemplates.find(template=>template.id===storyId);
      const routingBlocks=new Set([...occupied,...valid.simulation.npcs.flatMap(npc=>{
        const bindings=valid.simulation.storyTemplates.find(template=>template.id===npc.storyId)?.mapBindings ?? {};
        return Object.entries(npc.mapPoints).filter(([point])=>typeof bindings[point] === 'object').map(([,p])=>p.y*valid.width+p.x);
      })]);
      const bound={};
      const bindings=Object.entries(template?.mapBindings ?? {}).sort((a,b)=>Number(b[0]===template?.spawnPoint)-Number(a[0]===template?.spawnPoint));
      for (const [point,binding] of bindings) {
        const objectId=typeof binding === 'string' ? binding : binding.objectId;
        const object=valid.simulation.objects.find(object=>object.id===objectId);
        if (!object) throw new Error(`Falta el lugar ${objectId} en este terreno.`);
        let target=object.position;
        if (typeof binding !== 'string') {
          let candidates=nearbyPoints(valid,object.position,binding.radius).filter(p=>p.distance>=binding.minRadius && !reserved.has(p.y*valid.width+p.x));
          const origin=bound[template.spawnPoint];
          if (origin) {
            const distances=new Map(nearbyPoints(valid,origin,valid.width*valid.height,routingBlocks).map(p=>[p.y*valid.width+p.x,p.distance]));
            candidates=candidates.filter(p=>distances.has(p.y*valid.width+p.x)).sort((a,b)=>a.distance-b.distance || distances.get(a.y*valid.width+a.x)-distances.get(b.y*valid.width+b.x));
          }
          target=candidates[0];
          if (!target) throw new Error(`No queda suelo libre para ${point} cerca de ${object.name}.`);
          reserved.add(target.y*valid.width+target.x);
        }
        Object.defineProperty(bound,point,{value:{x:target.x,y:target.y},enumerable:true});
      }
      if (template?.spawnPoint && Object.hasOwn(bound,template.spawnPoint)) position=bound[template.spawnPoint];
      if (occupied.has(position.y*valid.width+position.x)) throw new Error('El punto de aparición de la plantilla está ocupado.');
      const mapPoints={...defaultPoints(valid,position,[],occupied),...bound};
      if (template?.spawnPoint) {
        position=mapPoints[template.spawnPoint];
        if (occupied.has(position.y*valid.width+position.x)) throw new Error('El punto de aparición de la plantilla está ocupado.');
      }
      const itinerary=[{type:'moveTo',target:mapPoints.patrol},{type:'wait',ticks:3},{type:'moveTo',target:mapPoints.home},{type:'wait',ticks:2}];
      const relations=[...(valid.simulation.player?[valid.simulation.player]:[]),...valid.simulation.users].map(user=>({userId:user.id,affinity:template?.initialAffinity ?? 0}));
      const created=addNpc(valid,{id,name,position,storyId,mapPoints,itinerary,stats:template?.initialStats,relations,objective:null,enabled:true,loop:true});
      return globalThis.InteractionCore.activateInteractions(replaceNpcs(created,created.simulation.npcs.map(npc=>npc.id===id?globalThis.BehaviorCore.applyToNpc(created.simulation,npc,created.simulation.storyTemplates.find(template=>template.id===npc.storyId)):npc)));
    }
  globalThis.NpcFactory=Object.freeze({defaultPoints,nearbyPoints,createNpcFromTemplate});
})();
