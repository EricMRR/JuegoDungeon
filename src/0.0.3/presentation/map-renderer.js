// Canvas y vista de texto: adaptadores que solo leen el mundo.
(() => {
  'use strict';
const $=id=>document.getElementById(id);
function renderMap(map,options={}) {
const core=globalThis.TerrainCore,player=map?.simulation.player,cafes=map?.simulation.objects.filter(object=>object.kind==='cafe') ?? [];
      $('map').hidden = !map || $('view').value !== 'tiles';
      $('text-map').hidden = !map || $('view').value !== 'text';
      if (!map) return;
      $('map-title').textContent = map.name;
      const floor = map.tiles.filter(tile => tile === core.TILE.FLOOR).length;
      $('map-meta').textContent = `${map.width} × ${map.height} · ${floor} celdas transitables · Semilla: ${map.seed || '(sin semilla)'}`;
      if ($('view').value === 'none') return;
      const visibleNpcs = $('show-npcs').checked ? map.simulation.npcs : [];
      if ($('view').value === 'text') {
        const symbols = map.tiles.map(tile => tile === core.TILE.FLOOR ? '.' : '#');
        for (const cafe of cafes) symbols[cafe.position.y * map.width + cafe.position.x] = 'C';
        for (const npc of visibleNpcs) symbols[npc.position.y * map.width + npc.position.x] = 'N';
        if (player) symbols[player.position.y * map.width + player.position.x] = '@';
        const rows = [];
        for (let y = 0; y < map.height; y++) rows.push(symbols.slice(y * map.width, (y + 1) * map.width).join(''));
        $('text-map').textContent = rows.join('\n');
      } else {
        const canvas = $('map');
        const size = 10;
        canvas.width = map.width * size; canvas.height = map.height * size;
        const context = canvas.getContext('2d');
        if (!context) { $('view').value = 'text'; renderMap(map,options); return; }
        map.tiles.forEach((tile, index) => {
          context.fillStyle = tile === core.TILE.FLOOR ? '#a4bca7' : '#263342';
          context.fillRect(index % map.width * size, Math.floor(index / map.width) * size, size - 1, size - 1);
        });
        for (const cafe of cafes) {
          context.fillStyle = '#c99062';
          context.fillRect(cafe.position.x * size, cafe.position.y * size, size - 1, size - 1);
        }
        context.fillStyle = '#f3bd75';
        for (const npc of visibleNpcs) {
          context.fillStyle = npc.runtime.interactionPaused ? '#c5a3ff' : '#f3bd75';
          context.fillRect(npc.position.x * size + 2, npc.position.y * size + 2, size - 4, size - 4);
        }
        if (player) {
          context.fillStyle = '#70c9ff';
          context.fillRect(player.position.x * size + 1, player.position.y * size + 1, size - 2, size - 2);
        }
        canvas.setAttribute('aria-label', `${map.name}, ${map.width} por ${map.height} celdas, ${floor} transitables.${player ? ` Jugador en ${player.position.x}, ${player.position.y}.` : ''} Vista de texto disponible.`);
      }

}
  globalThis.MapRenderer=Object.freeze({renderMap});
})();
