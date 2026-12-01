// Esquema de NPC, objetivos y progreso guardado; no ejecuta el tick.
(() => {
  'use strict';
const isFloor = (map, position) => Boolean(position) && Number.isInteger(position.x) && Number.isInteger(position.y) && position.x >= 0 && position.y >= 0 && position.x < map.width && position.y < map.height && map.tiles[position.y * map.width + position.x] === 'floor';
const key = position => position.y + ':' + position.x;
const statuses = new Set(['ready', 'moving', 'waiting', 'blocked', 'finished', 'idle', 'disabled', 'interacting']);
function validateObjective(value, npcId) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value) || !['npc', 'user', 'object'].includes(value.type) || typeof value.id !== 'string' || !value.id.trim() || value.id.length > 128 || (value.type === 'npc' && value.id === npcId)) throw new Error(`objective inválido para ${npcId}: usa null o {type: "npc" | "user" | "object", id: "..."}.`);
  return { type: value.type, id: value.id };
}
function validateNpcs(definitions, map) {
  if (!Array.isArray(definitions) || definitions.length > 100) throw new Error('npcs debe ser un arreglo de hasta 100 NPC.');
  const ids = new Set(), positions = new Set();
  return definitions.map(npc => {
    if (!npc || typeof npc.id !== 'string' || !npc.id.trim() || npc.id.length > 128 || ids.has(npc.id)) throw new Error('Cada NPC necesita un id único de 1 a 128 caracteres.');
    ids.add(npc.id);
    if (typeof npc.name !== 'string' || !npc.name.trim() || npc.name.length > 80) throw new Error(`Nombre inválido para ${npc.id}.`);
    if (!isFloor(map, npc.position) || positions.has(key(npc.position))) throw new Error(`La posición de ${npc.id} debe estar en suelo libre y dentro del mapa.`);
    positions.add(key(npc.position));
    const objective = validateObjective(npc.objective, npc.id);
    const enabled = npc.enabled ?? true, loop = npc.loop ?? true;
    if (typeof enabled !== 'boolean' || typeof loop !== 'boolean') throw new Error(`enabled y loop deben ser booleanos (${npc.id}).`);
    if (!Array.isArray(npc.itinerary) || npc.itinerary.length > 100) throw new Error(`itinerary debe ser un arreglo de hasta 100 acciones (${npc.id}).`);
    const itinerary = npc.itinerary.map(action => {
      if (action?.type === 'moveTo' && isFloor(map, action.target)) return { type: 'moveTo', target: { x: action.target.x, y: action.target.y } };
      if (action?.type === 'wait' && Number.isSafeInteger(action.ticks) && action.ticks >= 1 && action.ticks <= 1_000_000) return { type: 'wait', ticks: action.ticks };
      throw new Error(`Acción inválida en ${npc.id}: usa moveTo con target transitable o wait con ticks entre 1 y 1000000.`);
    });
    const runtime = npc.runtime === undefined ? { actionIndex: 0, waitTicks: 0, status: 'ready' } : npc.runtime;
    if (!runtime || !Number.isInteger(runtime.actionIndex) || runtime.actionIndex < 0 || runtime.actionIndex > itinerary.length || (loop && itinerary.length > 0 && runtime.actionIndex === itinerary.length) || !Number.isSafeInteger(runtime.waitTicks) || runtime.waitTicks < 0 || !statuses.has(runtime.status)) throw new Error(`Progreso inválido para ${npc.id}.`);
    const paused = runtime.interactionPaused === undefined ? runtime.status === 'interacting' : runtime.interactionPaused;
    if (typeof paused !== 'boolean') throw new Error(`Indicador de interacción inválido para ${npc.id}.`);
    const interactionPaused = objective !== null && paused;
    const status = !interactionPaused && runtime.status === 'interacting' ? 'ready' : runtime.status;
    const action = itinerary[runtime.actionIndex];
    if (runtime.waitTicks !== 0 && (action?.type !== 'wait' || runtime.waitTicks >= action.ticks)) throw new Error(`Contador de espera inválido para ${npc.id}.`);
    const mapPoints = globalThis.BehaviorCore.validatePoints(npc.mapPoints ?? {}, map, npc);
    const storyState = globalThis.BehaviorCore.validateRuntime(runtime.storyState);
    return { ...globalThis.StoryCore.validateProfile(npc), mapPoints, id: npc.id, name: npc.name.trim(), enabled, position: { x: npc.position.x, y: npc.position.y }, objective, loop, itinerary, runtime: { actionIndex: runtime.actionIndex, waitTicks: runtime.waitTicks, status, interactionPaused, storyState } };
  });
}
  globalThis.NpcCore=Object.freeze({isFloor,validateObjective,validateNpcs});
})();
