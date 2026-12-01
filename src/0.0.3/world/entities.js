// Validación y referencias de usuarios, objetos y NPC.
(() => {
    'use strict';
    function validateEntities(value, map, kind) {
      const list = value === undefined ? [] : value;
      if (!Array.isArray(list) || list.length > (kind === 'user' ? 100 : 500)) throw new Error(`Arreglo de entidades ${kind} inválido.`);
      const ids = new Set();
      return list.map(entity => {
        if (!entity || typeof entity.id !== 'string' || !entity.id.trim() || entity.id.length > 128 || ids.has(entity.id)) throw new Error(`Identificador ${kind} inválido o duplicado.`);
        ids.add(entity.id);
        const name = entity.name === undefined ? entity.id : entity.name;
        if (typeof name !== 'string' || !name.trim() || name.length > 128) throw new Error(`Nombre ${kind} inválido.`);
        const p = entity.position;
        if (!p || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.y < 0 || p.x >= map.width || p.y >= map.height || map.tiles[p.y * map.width + p.x] !== 'floor') throw new Error(`Posición ${kind} inválida.`);
        const objectKind = entity.kind === undefined ? 'generic' : entity.kind;
        if (kind === 'object' && (typeof objectKind !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(objectKind))) throw new Error('Tipo de lugar inválido.');
        return { id: entity.id, name: name.trim(), position: { x: p.x, y: p.y }, ...(kind === 'object' ? {kind:objectKind} : {}) };
      });
    }
    function resolve(simulation, reference) {
      if (!reference) return null;
      if (reference.type === 'npc') return simulation.npcs.find(npc => npc.id === reference.id) ?? null;
      if (reference.type === 'object') return (simulation.objects ?? []).find(object => object.id === reference.id) ?? null;
      if (reference.type === 'user') return simulation.player?.id === reference.id ? simulation.player : (simulation.users ?? []).find(user => user.id === reference.id) ?? null;
      return null;
    }
    globalThis.EntityCore = Object.freeze({ validateEntities, resolve });
  })();
