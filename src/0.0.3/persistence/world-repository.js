// Adaptador de almacenamiento: conserva juego.terrain.v1 y el JSON existente.
(() => {
    'use strict';
    const STORAGE_KEY = 'juego.terrain.v1';
    const validateMap = globalThis.WorldCore.validateMap;
    function validateState(state) {
      if (!state || state.formatVersion !== 1 || !Array.isArray(state.maps) || state.maps.length > 50) throw new Error('El archivo de guardado tiene un formato no compatible.');
      const maps = state.maps.map(validateMap);
      if (new Set(maps.map(map => map.id)).size !== maps.length) throw new Error('El guardado contiene identificadores duplicados.');
      return { formatVersion: 1, currentMap: state.currentMap === null ? null : validateMap(state.currentMap), maps };
    }
    class TerrainRepository {
      constructor(storage) { this.storage = storage; }
      load() {
        const text = this.storage.getItem(STORAGE_KEY);
        return text === null ? { formatVersion: 1, currentMap: null, maps: [] } : validateState(JSON.parse(text));
      }
      save(state) {
        const valid = validateState(state);
        this.storage.setItem(STORAGE_KEY, JSON.stringify(valid));
      }
    }
    globalThis.TerrainPersistence = Object.freeze({ TerrainRepository, STORAGE_KEY });
  })();
