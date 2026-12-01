// Esquema y validación del terreno; sin generación ni representación.
(() => {
  'use strict';
const FORMAT_VERSION=1;
const TILE=Object.freeze({ROCK:'rock',FLOOR:'floor'});
    function validateMap(value) {
      const fail = message => { throw new Error(message); };
      if (!value || value.formatVersion !== FORMAT_VERSION) fail('Formato de mapa no compatible (se requiere versión 1).');
      const { id, name, seed, width, height, tiles, createdAt, generator } = value;
      if (typeof id !== 'string' || !id.trim() || id.length > 128) fail('Identificador de mapa inválido.');
      if (typeof name !== 'string' || !name.trim() || name.length > 80) fail('El nombre debe tener entre 1 y 80 caracteres.');
      if (typeof seed !== 'string' || seed.length > 128) fail('Semilla inválida.');
      if (!Number.isInteger(width) || width < 24 || width > 120 || !Number.isInteger(height) || height < 18 || height > 80) fail('Dimensiones válidas: ancho 24–120 y alto 18–80.');
      if (!Array.isArray(tiles) || tiles.length !== width * height || !tiles.every(tile => tile === TILE.ROCK || tile === TILE.FLOOR)) fail('Las celdas deben ser rock o floor y coincidir con las dimensiones.');
      if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) fail('Fecha de creación inválida.');
      if (typeof generator !== 'string' || !generator.length || generator.length > 80) fail('Generador inválido.');
      // Return only domain fields; never persist presentation-specific or unknown fields.
      return { formatVersion: FORMAT_VERSION, id, name: name.trim(), seed, generator, createdAt, width, height, tiles: [...tiles] };
    }
const serializeMap=map=>JSON.stringify(validateMap(map),null,2);
const deserializeMap=text=>{if(typeof text!=='string'||text.length>2_000_000)throw new Error('El archivo excede el límite de 2 MB.');let value;try{value=JSON.parse(text);}catch{throw new Error('El archivo no contiene JSON válido.');}return validateMap(value);};
  globalThis.TerrainCore=Object.freeze({FORMAT_VERSION,TILE,validateMap,serializeMap,deserializeMap});
})();
