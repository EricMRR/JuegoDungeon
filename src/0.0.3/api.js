// API pública compatible; las implementaciones viven en sus respectivas capas.
(() => {
  'use strict';
globalThis.NpcCore=Object.freeze({...globalThis.NpcCore,...globalThis.NpcTickCore});
globalThis.BehaviorCore=Object.freeze({...globalThis.BehaviorCore,defaultPoints:globalThis.NpcFactory.defaultPoints});
globalThis.TerrainCore=Object.freeze({...globalThis.TerrainCore,...globalThis.TerrainGeneration});
const state=globalThis.WorldState,init=globalThis.WorldInitialization;
const normalize=world=>init.initializeWorld(world);
globalThis.WorldCore=Object.freeze({
 TILE:globalThis.TerrainCore.TILE,validateMap:normalize,generateMap:init.generateMap,deserializeMap:init.deserializeMap,
 serializeMap:world=>JSON.stringify(normalize(world),null,2),
 replaceNpcs:(world,npcs)=>normalize({...world,simulation:{...world.simulation,npcs}}),addNpc:(world,npc)=>normalize({...world,simulation:{...world.simulation,npcs:[...world.simulation.npcs,npc]}}),
 updateNpcProfile:(world,id,changes)=>state.updateNpcProfile(normalize(world),id,changes),
 createNpcFromTemplate:(world,definition)=>globalThis.NpcFactory.createNpcFromTemplate(normalize(world),definition),
 loadExtraTemplate:(world,selection)=>globalThis.ExtraPreparation.loadExtraTemplate(normalize(world),selection),
 ...globalThis.InteractionCore,advanceTick:globalThis.WorldTick.advanceTick
});
  
})();
