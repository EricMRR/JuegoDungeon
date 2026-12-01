// Estado canónico del mundo; no genera terreno, lugares, actores o ticks.
(() => {
  'use strict';
const terrain=globalThis.TerrainCore,npcCore=globalThis.NpcCore;
    function validateWorld(value) {
      const map = terrain.validateMap(value);
      const simulation = value.simulation === undefined ? { formatVersion: 1, tick: 0, npcs: [] } : value.simulation;
      if (!simulation || simulation.formatVersion !== 1 || !Number.isSafeInteger(simulation.tick) || simulation.tick < 0) throw new Error('Estado de simulación no compatible.');
      let npcs = npcCore.validateNpcs(simulation.npcs, map);
      if (simulation.contentVersion !== 1) throw new Error('Versión de contenido no compatible.');
      const storyTemplates = globalThis.StoryCore.validateTemplates(simulation.storyTemplates);
      const clock = globalThis.StoryCore.validateClock(simulation.clock);
      const users = globalThis.EntityCore.validateEntities(simulation.users, map, 'user');
      let objects = globalThis.EntityCore.validateEntities(simulation.objects, map, 'object');
      const positions = new Set(npcs.map(npc => `${npc.position.x}:${npc.position.y}`));
      for (const user of users) {
        const key = `${user.position.x}:${user.position.y}`;
        if (positions.has(key)) throw new Error('Los usuarios y NPC deben ocupar celdas diferentes.');
        positions.add(key);
      }
      const player = globalThis.PlayerCore.validatePlayer(simulation.player, map, [...npcs, ...users]);
      if (player && users.some(user => user.id === player.id)) throw new Error('Identificador de usuario local duplicado.');
      const knownUsers = [...(player ? [player] : []), ...users];
      npcs = npcs.map(npc => {
        if (npc.storyId !== null && !storyTemplates.some(template => template.id === npc.storyId)) throw new Error(`La plantilla ${npc.storyId} de ${npc.id} no existe.`);
        for (const user of knownUsers) npc = globalThis.StoryCore.ensureRelation(npc, user.id);
        for (const relation of npc.relations) {
          const active = relation.activeDialogue;
          if (active && (active.storyId !== npc.storyId || (active.entryId !== null && !storyTemplates.find(template => template.id === active.storyId)?.story.some(entry => entry.id === active.entryId)) || !npc.runtime.interactionPaused || npc.objective?.type !== 'user' || npc.objective.id !== relation.userId)) throw new Error(`Escena activa incompatible con ${npc.name}.`);
        }
        return npc;
      });
      globalThis.BehaviorCore.validateBindings(map, npcs, storyTemplates);
      return { ...map, simulation: { formatVersion: 1, tick: simulation.tick, npcs, player, users, objects, storyTemplates, clock, contentVersion:1 } };
    }
    function replaceNpcs(world, npcs) {
      return validateWorld({ ...world, simulation: { ...world.simulation, npcs } });
    }

    function addNpc(world, npc) { return replaceNpcs(world, [...world.simulation.npcs, npc]); }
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

    function updateNpcProfile(world, npcId, changes) {
      const valid = validateWorld(world);
      if (!changes || typeof changes !== 'object' || Array.isArray(changes) || (changes.stats !== undefined && (!changes.stats || typeof changes.stats !== 'object' || Array.isArray(changes.stats))) || (changes.relationship !== undefined && (!changes.relationship || typeof changes.relationship !== 'object' || Array.isArray(changes.relationship) || typeof changes.relationship.userId !== 'string'))) throw new Error('Cambios de perfil inválidos.');
      if (!valid.simulation.npcs.some(npc => npc.id === npcId)) throw new Error('NPC no encontrado.');
      const userId = changes.relationship?.userId;
      if (userId !== undefined && !globalThis.EntityCore.resolve(valid.simulation, { type: 'user', id: userId })) throw new Error('Usuario de la relación no encontrado.');
      const npcs = valid.simulation.npcs.map(npc => {
        if (npc.id !== npcId) return npc;
        const related = userId === undefined ? npc : globalThis.StoryCore.ensureRelation(npc, userId);
        const base = Object.hasOwn(changes,'storyId') && changes.storyId !== related.storyId && related.relations.some(relation => relation.activeDialogue) ? closeDialogue(related) : related;
        return { ...base,
          storyId: Object.hasOwn(changes, 'storyId') ? changes.storyId : related.storyId,
          stats: changes.stats === undefined ? base.stats : { ...base.stats, ...changes.stats },
          relations: userId === undefined ? base.relations : base.relations.map(relation => relation.userId === userId ? { ...relation, affinity: changes.relationship.affinity } : relation)
        };
      });
      return replaceNpcs(valid, npcs);
    }

    function closeDialogue(npc) {
      return {...npc,objective:null,runtime:{...npc.runtime,interactionPaused:false,status:'ready'},relations:npc.relations.map(relation => ({...relation,activeDialogue:null}))};
    }
  globalThis.WorldState=Object.freeze({validateWorld,replaceNpcs,addNpc,updateNpcProfile,closeDialogue});
})();
