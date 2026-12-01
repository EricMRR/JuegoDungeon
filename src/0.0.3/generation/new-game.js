// Entrada de una partida: generación, importación y migración de guardados anteriores.
(() => {
  'use strict';
const terrain=globalThis.TerrainCore;
function createPlayer(map,npcs) {

        const occupied = new Set(npcs.map(npc => npc.position.y * map.width + npc.position.x));
        const index = map.tiles.findIndex((tile, i) => tile === 'floor' && !occupied.has(i));
        return index < 0 ? null : { id: 'player', name: 'Jugador', position: { x: index % map.width, y: Math.floor(index / map.width) } };
}
function initializeWorld(value) {
  const map=terrain.validateMap(value);
  const simulation=value.simulation===undefined?{formatVersion:1,tick:0,npcs:[]}:value.simulation;
  if(!simulation||simulation.formatVersion!==1||!Number.isSafeInteger(simulation.tick)||simulation.tick<0)throw new Error('Estado de simulación no compatible.');
  if(simulation.contentVersion!==undefined&&simulation.contentVersion!==1)throw new Error('Versión de contenido no compatible.');
  const upgrading=simulation.contentVersion===undefined;
  let npcs=globalThis.NpcCore.validateNpcs(simulation.npcs,map);
  npcs=npcs.map((npc,index)=>simulation.npcs[index].mapPoints===undefined?{...npc,mapPoints:globalThis.NpcFactory.defaultPoints(map,npc.position,npc.itinerary)}:npc);
  const users=globalThis.EntityCore.validateEntities(simulation.users,map,'user');
  const player=simulation.player===undefined?createPlayer(map,[...npcs,...users]):globalThis.PlayerCore.validatePlayer(simulation.player,map,[...npcs,...users]);
  let objects=globalThis.EntityCore.validateEntities(simulation.objects,map,'object');
  const knownUsers=[...(player?[player]:[]),...users];
  if(upgrading)objects=globalThis.TerrainGeneration.populatePlaces(map,objects,[...knownUsers,...npcs]);
  const storyTemplates=upgrading?globalThis.StoryCore.upgradeTemplates(simulation.storyTemplates):globalThis.StoryCore.validateTemplates(simulation.storyTemplates);
  return globalThis.WorldState.validateWorld({...map,simulation:{...simulation,npcs,player,users,objects,storyTemplates,contentVersion:1}});
}
function generateMap(options) {return initializeWorld(globalThis.TerrainGeneration.generateMap(options));}
function deserializeMap(text) {
  if(typeof text!=='string'||text.length>2_000_000)throw new Error('El archivo excede el límite de 2 MB.');
  let value;try{value=JSON.parse(text);}catch{throw new Error('El archivo no contiene JSON válido.');}return initializeWorld(value);
}
  globalThis.WorldInitialization=Object.freeze({initializeWorld,generateMap,deserializeMap});
})();
