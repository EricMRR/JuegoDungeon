// Comandos narrativos e interacción con usuarios; reutilizables en consola.
(() => {
  'use strict';
const {validateWorld,replaceNpcs,closeDialogue}=globalThis.WorldState;
    function setNpcObjective(world, npcId, objective) {
      const valid = validateWorld(world);
      if (!valid.simulation.npcs.some(npc => npc.id === npcId)) throw new Error('NPC no encontrado.');
      return activateInteractions(replaceNpcs(valid, valid.simulation.npcs.map(npc => npc.id === npcId ? { ...npc, objective, relations:npc.relations.map(relation => ({...relation,activeDialogue:null})) } : npc)));
    }

    function replaceStoryTemplates(world, storyTemplates) {
      const previous = validateWorld(world);
      const edited = globalThis.StoryCore.validateTemplates(storyTemplates);
      const changedStories = new Set(edited.filter(template => JSON.stringify(template.story) !== JSON.stringify(previous.simulation.storyTemplates.find(old => old.id === template.id)?.story)).map(template => template.id));
      const npcs = previous.simulation.npcs.map(npc => changedStories.has(npc.storyId) && npc.relations.some(relation => relation.activeDialogue) ? closeDialogue(npc) : npc);
      const next = validateWorld({ ...previous, simulation: { ...previous.simulation, npcs, storyTemplates:edited } });
      const changed = new Set(next.simulation.storyTemplates.filter(template => JSON.stringify(template.states) !== JSON.stringify(previous.simulation.storyTemplates.find(old => old.id === template.id)?.states)).map(template => template.id));
      return replaceNpcs(next, next.simulation.npcs.map(npc => changed.has(npc.storyId) ? { ...npc, runtime: { ...npc.runtime, storyState:null } } : npc));
    }

    function conversation(world, npcId, userId) {
      const npc = world.simulation.npcs.find(npc => npc.id === npcId);
      const user = globalThis.EntityCore.resolve(world.simulation,{type:'user',id:userId});
      if (!npc || !user || !npc.enabled) throw new Error('NPC o usuario no disponible para conversar.');
      if (Math.abs(npc.position.x-user.position.x)+Math.abs(npc.position.y-user.position.y) !== 1) throw new Error('Debes estar en una celda junto al NPC para hablar.');
      if (npc.objective !== null && (npc.objective.type !== 'user' || npc.objective.id !== userId)) throw new Error('El NPC tiene otro objetivo. Libéralo antes de iniciar esta conversación.');
      return npc;
    }

    function getDialogue(world, userId) {
      if (!world) return null;
      for (const npc of world.simulation.npcs) {
        const relation = npc.relations.find(relation => relation.userId === userId && relation.activeDialogue);
        if (!relation) continue;
        const active = relation.activeDialogue;
        const entry = world.simulation.storyTemplates.find(template => template.id === active.storyId)?.story.find(entry => entry.id === active.entryId) ?? null;
        return {npc,relation,entry:globalThis.StoryCore.resolveEntry(entry,npc,globalThis.EntityCore.resolve(world.simulation,{type:'user',id:userId}))};
      }
      return null;
    }

    function interactionTarget(world,userId,preferredNpcId = null) {
      if (!world) return null;
      const user = globalThis.EntityCore.resolve(world.simulation,{type:'user',id:userId});
      if (!user) return null;
      const active = getDialogue(world,userId);
      if (active) return active.npc;
      return world.simulation.npcs.filter(npc => npc.enabled && Math.abs(npc.position.x-user.position.x)+Math.abs(npc.position.y-user.position.y) === 1 && (npc.objective === null || (npc.objective.type === 'user' && npc.objective.id === userId)))
        .sort((a,b) => Number(b.objective !== null)-Number(a.objective !== null) || Number(b.id === preferredNpcId)-Number(a.id === preferredNpcId) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))[0] ?? null;
    }

    function talk(world, npcId, userId) {
      const valid = validateWorld(world), npc = conversation(valid,npcId,userId);
      const existing = getDialogue(valid,userId);
      if (existing && existing.npc.id !== npcId) throw new Error('Termina primero la conversación actual.');
      if (existing) return {world:valid,entry:existing.entry};
      const entry = globalThis.StoryCore.eligibleEntries(valid.simulation.storyTemplates,npc,userId,valid.simulation)[0] ?? null;
      const speaking = {...npc,objective:{type:'user',id:userId},runtime:{...npc.runtime,interactionPaused:true,status:'interacting'}};
      const updated = entry ? globalThis.StoryCore.recordDialogue(speaking,userId,entry,valid.simulation.tick) : {...speaking,relations:speaking.relations.map(relation => relation.userId === userId ? {...relation,activeDialogue:{storyId:npc.storyId,entryId:null}} : relation)};
      return {world:replaceNpcs(valid,valid.simulation.npcs.map(item => item.id === npcId ? updated : item)),entry:globalThis.StoryCore.resolveEntry(entry,updated,globalThis.EntityCore.resolve(valid.simulation,{type:'user',id:userId}))};
    }

    function activateInteractions(world) {
      let current = validateWorld(world);
      for (const npc of current.simulation.npcs) {
        if (!npc.enabled || npc.objective?.type !== 'user' || getDialogue(current,npc.objective.id)) continue;
        const user = globalThis.EntityCore.resolve(current.simulation,npc.objective);
        if (user && Math.abs(npc.position.x-user.position.x)+Math.abs(npc.position.y-user.position.y) === 1) current = talk(current,npc.id,user.id).world;
      }
      return current;
    }

    function endDialogue(world,npcId,userId,entryId) {
      const valid = validateWorld(world), active = getDialogue(valid,userId);
      if (!active || active.npc.id !== npcId || active.relation.activeDialogue.entryId !== entryId) throw new Error('Esta conversación ya no está activa.');
      return replaceNpcs(valid,valid.simulation.npcs.map(npc => npc.id === npcId ? closeDialogue(npc) : npc));
    }

    function continueDialogue(world,npcId,userId,entryId) {
      const valid = validateWorld(world), npc = conversation(valid,npcId,userId), active = getDialogue(valid,userId);
      if (!active || active.npc.id !== npcId || active.relation.activeDialogue.entryId !== entryId) throw new Error('Este diálogo ya no está activo.');
      if (active.entry?.choices.length) throw new Error('Debes elegir una de las respuestas.');
      const next = active.entry?.next ? valid.simulation.storyTemplates.find(template => template.id === npc.storyId).story.find(entry => entry.id === active.entry.next) : null;
      const updated = next ? globalThis.StoryCore.recordDialogue(npc,userId,next,valid.simulation.tick) : closeDialogue(npc);
      return {world:replaceNpcs(valid,valid.simulation.npcs.map(item => item.id === npcId ? updated : item)),entry:globalThis.StoryCore.resolveEntry(next,updated,globalThis.EntityCore.resolve(valid.simulation,{type:'user',id:userId}))};
    }

    function chooseDialogue(world, npcId, userId, entryId, choiceId) {
      const valid = validateWorld(world), npc = conversation(valid,npcId,userId);
      const relation = npc.relations.find(relation => relation.userId === userId), active = relation?.activeDialogue;
      if (getDialogue(valid,userId)?.npc.id !== npcId) throw new Error('Termina primero la conversación actual.');
      if (!npc.runtime.interactionPaused || npc.objective?.id !== userId || active?.storyId !== npc.storyId || active?.entryId !== entryId) throw new Error('Esta decisión ya no está activa.');
      const template = valid.simulation.storyTemplates.find(template => template.id === npc.storyId);
      const entry = template?.story.find(entry => entry.id === entryId), choice = entry?.choices.find(choice => choice.id === choiceId);
      if (!choice) throw new Error('Decisión no encontrada.');
      const next = choice.next === null ? null : template.story.find(entry => entry.id === choice.next);
      const clamp = value => Math.max(0,Math.min(100,value));
      const stats = {...npc.stats};
      for (const [key,delta] of Object.entries(choice.effects.stats ?? {})) Object.defineProperty(stats,key,{value:clamp((Object.hasOwn(stats,key) ? stats[key] : 0)+delta),enumerable:true,configurable:true});
      let updated = {...npc,stats,relations:npc.relations.map(item => item.userId === userId ? {...item,affinity:clamp(item.affinity+(choice.effects.relationship?.affinity ?? 0)),decisions:[...(item.decisions ?? []),{storyId:npc.storyId,entryId,choiceId,tick:valid.simulation.tick}].slice(-2000)} : item)};
      if (next) updated = globalThis.StoryCore.recordDialogue(updated,userId,next,valid.simulation.tick);
      if (!next) updated = closeDialogue(updated);
      return {world:replaceNpcs(valid,valid.simulation.npcs.map(item => item.id === npcId ? updated : item)),entry:globalThis.StoryCore.resolveEntry(next,updated,globalThis.EntityCore.resolve(valid.simulation,{type:'user',id:userId}))};
    }

    function movePlayer(world, direction) {
      const valid = validateWorld(world);
      const result = globalThis.PlayerCore.move(valid, valid.simulation, direction);
      return { world: activateInteractions({ ...valid, simulation: result.simulation }), moved: result.moved, reason: result.reason };
    }
  globalThis.InteractionCore=Object.freeze({setNpcObjective,replaceStoryTemplates,conversation,getDialogue,interactionTarget,talk,activateInteractions,endDialogue,continueDialogue,chooseDialogue,movePlayer});
})();
