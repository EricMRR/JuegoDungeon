// Un tick del mundo existente: estados, actores, reloj y encuentros.
(() => {
  'use strict';
const {validateWorld}=globalThis.WorldState;
const npcCore=globalThis.NpcTickCore;
const activateInteractions=(...args)=>globalThis.InteractionCore.activateInteractions(...args);
    function advanceTick(world) {
      const valid = validateWorld(world);
      if (valid.simulation.tick === Number.MAX_SAFE_INTEGER) throw new Error('Se alcanzó el límite de ticks.');
      const controlled = globalThis.BehaviorCore.apply({...valid.simulation,tick:valid.simulation.tick+1});
      return activateInteractions({ ...valid, simulation: npcCore.advance(valid, {...controlled,tick:valid.simulation.tick}) });
    }
  globalThis.WorldTick=Object.freeze({advanceTick});
})();
