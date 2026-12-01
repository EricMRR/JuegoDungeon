// Movimiento, búsqueda, colisiones, esperas e interacción por tick.
(() => {
  'use strict';
const {isFloor}=globalThis.NpcCore;
const key=position=>position.y+':'+position.x;
    function nextStep(map, start, target, occupied, adjacent = false) {
      if (!adjacent && occupied.has(key(target))) return null;
      const startIndex = start.y * map.width + start.x;
      const parents = new Int32Array(map.width * map.height).fill(-1);
      const queue = [startIndex]; parents[startIndex] = startIndex;
      let goal = -1;
      for (let cursor = 0; cursor < queue.length; cursor++) {
        const index = queue[cursor], x = index % map.width, y = Math.floor(index / map.width);
        if (adjacent ? Math.abs(x-target.x)+Math.abs(y-target.y) === 1 : x === target.x && y === target.y) { goal=index; break; }
        for (const position of [{x:x+1,y},{x,y:y+1},{x:x-1,y},{x,y:y-1}]) {
          if (!isFloor(map,position) || occupied.has(key(position))) continue;
          const next = position.y * map.width + position.x;
          if (parents[next] !== -1) continue;
          parents[next] = index; queue.push(next);
        }
      }
      if (goal === -1) return null;
      let step = goal;
      while (parents[step] !== startIndex && step !== startIndex) step = parents[step];
      return {x:step % map.width,y:Math.floor(step / map.width)};
    }
    function complete(npc) {
      npc.runtime.actionIndex++;
      npc.runtime.waitTicks = 0;
      if (npc.runtime.actionIndex >= npc.itinerary.length) {
        if (npc.loop) { npc.runtime.actionIndex = 0; npc.runtime.status = 'ready'; }
        else npc.runtime.status = 'finished';
      } else npc.runtime.status = 'ready';
    }
    // Action executors live in code. JSON only declares data; it never contains executable code.
    const handlers = Object.freeze({
      wait(npc, action) {
        npc.runtime.status = 'waiting';
        if (++npc.runtime.waitTicks >= action.ticks) complete(npc);
      },
      moveTo(npc, action, map, occupied) {
        if (key(npc.position) === key(action.target)) { complete(npc); return; }
        const step = nextStep(map, npc.position, action.target, occupied);
        if (!step) { npc.runtime.status = 'blocked'; return; }
        npc.position = step; npc.runtime.status = 'moving';
        if (key(step) === key(action.target)) complete(npc);
      }
    });
    function advance(map, simulation) {
      if (!Number.isSafeInteger(simulation.tick) || simulation.tick >= Number.MAX_SAFE_INTEGER) throw new Error('El contador de ticks alcanzó su límite.');
      const npcs = simulation.npcs.map(npc => ({ ...npc, position: { ...npc.position }, runtime: { ...npc.runtime } }));
      const occupied = new Set(npcs.map(npc => key(npc.position)));
      if (simulation.player) occupied.add(key(simulation.player.position));
      for (const user of simulation.users ?? []) occupied.add(key(user.position));
      const current = { ...simulation, npcs };
      function checkInteraction(npc) {
        if (npc.objective === null) { npc.runtime.interactionPaused = false; return; }
        const target = globalThis.EntityCore.resolve(current, npc.objective);
        const adjacent = target && Math.abs(target.position.x - npc.position.x) + Math.abs(target.position.y - npc.position.y) === 1;
        if (npc.runtime.interactionPaused || adjacent) {
          npc.runtime.interactionPaused = true;
          npc.runtime.status = 'interacting';
        }
      }
      // Check all starting positions before anyone moves, so encounters are order independent.
      for (const npc of npcs) if (npc.enabled) checkInteraction(npc);
      // Stable array order determines priority when two NPC request the same cell.
      for (const npc of npcs) {
        if (!npc.enabled) { npc.runtime.status = 'disabled'; continue; }
        if (npc.runtime.interactionPaused) { npc.runtime.status = 'interacting'; continue; }
        const soughtUser = npc.objective?.type === 'user' ? globalThis.EntityCore.resolve(current,npc.objective) : null;
        if (soughtUser) {
          occupied.delete(key(npc.position));
          const step = nextStep(map,npc.position,soughtUser.position,occupied,true);
          if (step) { npc.position=step; npc.runtime.status='moving'; }
          else npc.runtime.status='blocked';
          occupied.add(key(npc.position));
          continue; // Preserve itinerary and partially completed waits while seeking a user.
        }
        if (!npc.itinerary.length) { npc.runtime.status = 'idle'; continue; }
        const action = npc.itinerary[npc.runtime.actionIndex];
        if (!action) { npc.runtime.status = 'finished'; continue; }
        occupied.delete(key(npc.position));
        handlers[action.type](npc, action, map, occupied);
        occupied.add(key(npc.position));
      }
      // Also latch encounters created by movement during this tick.
      for (const npc of npcs) if (npc.enabled) checkInteraction(npc);
      return { ...simulation, formatVersion: 1, tick: simulation.tick + 1, npcs };
    }
  globalThis.NpcTickCore=Object.freeze({advance});
})();
