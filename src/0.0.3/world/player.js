// Posiciones y comandos de movimiento del jugador; sin teclado ni creación inicial.
(() => {
  'use strict';
const directions = Object.freeze({ north: { x: 0, y: -1 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 }, east: { x: 1, y: 0 } });
const samePosition = (a, b) => a.x === b.x && a.y === b.y;
function validatePlayer(value, map, npcs) {
  if (value === undefined) throw new Error('Inicializa primero el jugador de esta partida.');
  if (value === null) return null;
  if (value.id !== 'player' || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 80 || !globalThis.NpcCore.isFloor(map, value.position)) throw new Error('El jugador necesita una posición transitable y un nombre válido.');
  if (npcs.some(npc => samePosition(npc.position, value.position))) throw new Error('El jugador y los NPC no pueden ocupar la misma celda.');
  return { id: 'player', name: value.name.trim(), position: { x: value.position.x, y: value.position.y } };
}
function move(map, simulation, direction) {
  const delta = Object.hasOwn(directions, direction) ? directions[direction] : null;
  if (!delta) throw new Error('Dirección inválida. Usa north, south, west o east.');
  const player = simulation.player;
  if (!player) return { simulation, moved: false, reason: 'no-player' };
  const target = { x: player.position.x + delta.x, y: player.position.y + delta.y };
  if (!globalThis.NpcCore.isFloor(map, target)) return { simulation, moved: false, reason: 'terrain' };
  if (simulation.npcs.some(npc => samePosition(npc.position, target))) return { simulation, moved: false, reason: 'npc' };
  if ((simulation.users ?? []).some(user => samePosition(user.position, target))) return { simulation, moved: false, reason: 'user' };
  return { simulation: { ...simulation, player: { ...player, position: target } }, moved: true, reason: null };
}
  globalThis.PlayerCore=Object.freeze({validatePlayer,move});
})();
