// Preparación explícita de contenido opcional; nunca se ejecuta por tick.
(() => {
  'use strict';
const {validateWorld}=globalThis.WorldState;
const terrain={...globalThis.TerrainCore,...globalThis.TerrainGeneration};
const nearbyPoints=(...args)=>globalThis.NpcFactory.nearbyPoints(...args);
    function loadExtraTemplate(world, selection) {
      const valid=validateWorld(world);
      const definition=typeof selection==='string' ? globalThis.StoryCore.getExtraDefinition(selection) : globalThis.StoryCore.validateExtraDefinition(selection);
      const template=definition.template;
      if (valid.simulation.storyTemplates.some(item=>item.id===template.id)) return valid;
      if (valid.simulation.storyTemplates.length>=20) throw new Error('Se alcanzó el límite de 20 plantillas disponibles.');
      const candidate={...valid,tiles:[...valid.tiles],simulation:{...valid.simulation,objects:valid.simulation.objects.map(object=>({...object,position:{...object.position}}))}};
      const inside=p=>Number.isInteger(p.x) && Number.isInteger(p.y) && p.x>=0 && p.y>=0 && p.x<candidate.width && p.y<candidate.height;
      const actors=[...(candidate.simulation.player?[candidate.simulation.player]:[]),...candidate.simulation.users,...candidate.simulation.npcs];
      definition.preparation.forEach((step,index)=>{
        if (step.type==='placeObject') {
          if (candidate.simulation.objects.some(object=>object.id===step.id)) return;
          let position=step.position;
          if (position==='randomFloor') {
            const start=actors[0]?.position;
            const first=candidate.tiles.findIndex(tile=>tile===terrain.TILE.FLOOR);
            if (!start && first<0) throw new Error('No hay suelo para preparar la plantilla.');
            const origin=start ?? {x:first%candidate.width,y:Math.floor(first/candidate.width)};
            const reserved=new Set([...actors,...candidate.simulation.objects].map(entity=>entity.position.y*candidate.width+entity.position.x));
            const points=nearbyPoints(candidate,origin,candidate.width*candidate.height).filter(p=>!reserved.has(p.y*candidate.width+p.x));
            if (!points.length) throw new Error('No queda suelo libre para preparar la plantilla.');
            const random=terrain.seededRandom(`${candidate.seed}:extra:${template.id}:${index}`);
            position=points[Math.floor(random()*points.length)];
          }
          if (!inside(position)) throw new Error('La preparación ubica un objeto fuera del mapa.');
          candidate.simulation.objects.push({id:step.id,name:step.name,kind:step.kind,position:{x:position.x,y:position.y}});
        } else {
          let position=step.position;
          if (position.objectId) {
            const object=candidate.simulation.objects.find(object=>object.id===position.objectId);
            if (!object) throw new Error(`Falta el objeto ${position.objectId} para preparar el terreno.`);
            position={x:object.position.x+position.offset.x,y:object.position.y+position.offset.y};
          }
          if (!inside(position)) throw new Error('La preparación modifica una celda fuera del mapa.');
          candidate.tiles[position.y*candidate.width+position.x]=step.tile;
        }
      });
      candidate.simulation.storyTemplates=[...candidate.simulation.storyTemplates,template];
      return validateWorld(candidate);
    }
  globalThis.ExtraPreparation=Object.freeze({loadExtraTemplate});
})();
