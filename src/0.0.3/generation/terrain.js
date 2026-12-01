// Generación inicial determinista de suelo, salas, pasillos y lugares.
(() => {
  'use strict';
const {TILE,FORMAT_VERSION,validateMap}=globalThis.TerrainCore;
    const PLACE_CATALOG = Object.freeze([
      {id:'cafe-lumbre',name:'Café Lumbre',kind:'cafe'},
      {id:'despensa-lumbre',name:'Despensa de Lumbre',kind:'storage',near:'cafe-lumbre'}
    ]);
    function seededRandom(seed) {
      let state = 2166136261;
      for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619) >>> 0;
      return () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }

    function generateMap({ id, name, seed, width, height, createdAt }) {
      // Validate bounds before allocating the terrain.
      if (!Number.isInteger(width) || width < 24 || width > 120 || !Number.isInteger(height) || height < 18 || height > 80) throw new Error('Dimensiones válidas: ancho 24–120 y alto 18–80.');
      if (typeof seed !== 'string' || seed.length > 128) throw new Error('Semilla inválida.');
      const random = seededRandom(seed);
      const integer = (min, max) => min + Math.floor(random() * (max - min + 1));
      const tiles = Array(width * height).fill(TILE.ROCK);
      const rooms = [];
      const carve = (x, y) => { tiles[y * width + x] = TILE.FLOOR; };
      const target = Math.max(4, Math.floor(width * height / 110));
      for (let attempt = 0; attempt < target * 40 && rooms.length < target; attempt++) {
        const room = { w: integer(4, 10), h: integer(4, 8) };
        room.x = integer(1, width - room.w - 1);
        room.y = integer(1, height - room.h - 1);
        if (rooms.some(r => room.x <= r.x + r.w && room.x + room.w >= r.x && room.y <= r.y + r.h && room.y + room.h >= r.y)) continue;
        for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) carve(x, y);
        room.cx = room.x + Math.floor(room.w / 2);
        room.cy = room.y + Math.floor(room.h / 2);
        const previous = rooms.at(-1);
        if (previous) {
          let x = previous.cx, y = previous.cy;
          const horizontal = () => { while (x !== room.cx) { x += Math.sign(room.cx - x); carve(x, y); } };
          const vertical = () => { while (y !== room.cy) { y += Math.sign(room.cy - y); carve(x, y); } };
          if (random() < 0.5) { horizontal(); vertical(); } else { vertical(); horizontal(); }
        }
        rooms.push(room);
      }
      return validateMap({ formatVersion: FORMAT_VERSION, id, name, seed, generator: 'rooms-v1', createdAt, width, height, tiles });
    }

    function populatePlaces(map, existing = [], actors = []) {
      const places = existing.map(object => ({...object,position:{...object.position}}));
      const floor = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height && map.tiles[p.y*map.width+p.x] === TILE.FLOOR;
      const index = map.tiles.findIndex(tile => tile === TILE.FLOOR);
      if (index < 0) return places;
      const start = actors.find(actor => floor(actor.position))?.position ?? {x:index%map.width,y:Math.floor(index/map.width)};
      const queue=[{...start}],seen=new Set([start.y*map.width+start.x]);
      for (let i=0;i<queue.length;i++) {
        const p=queue[i];
        for (const next of [{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}]) {
          const key=next.y*map.width+next.x;
          if (!floor(next) || seen.has(key)) continue;
          seen.add(key);queue.push(next);
        }
      }
      const reserved = new Set([start,...actors.map(actor => actor.position),...places.map(object => object.position)].map(p => p.y*map.width+p.x));
      const random = seededRandom(`${map.seed}:places-v1`);
      for (const definition of PLACE_CATALOG) {
        const old=places.find(object => object.id === definition.id);
        if (old) { if (old.kind === undefined || old.kind === 'generic') old.kind=definition.kind; continue; }
        let candidates=queue.filter(p => !reserved.has(p.y*map.width+p.x));
        const near=places.find(object => object.id === definition.near);
        if (near) {
          const distance=p => Math.abs(p.x-near.position.x)+Math.abs(p.y-near.position.y);
          const neighbors=candidates.filter(p => distance(p)<=2);
          candidates=neighbors.length ? neighbors : candidates.sort((a,b)=>distance(a)-distance(b)).slice(0,1);
        }
        if (!candidates.length) continue;
        const position=candidates[Math.floor(random()*candidates.length)];
        places.push({id:definition.id,name:definition.name,position:{...position},kind:definition.kind});
        reserved.add(position.y*map.width+position.x);
      }
      return places;
    }
  globalThis.TerrainGeneration=Object.freeze({seededRandom,generateMap,populatePlaces});
})();
