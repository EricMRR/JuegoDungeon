// Catálogo de contenido; no conoce el mapa ni ejecuta historias.
(() => {
  'use strict';
const definitions=[];
const clone=value=>JSON.parse(JSON.stringify(value));
function register(definition) {
  if (!definition?.template?.id || definitions.some(item=>item.template.id===definition.template.id)) throw new Error('Plantilla de catálogo duplicada o sin id.');
  definitions.push(clone(definition));
}
  globalThis.StoryCatalog=Object.freeze({register, defaults:()=>clone(definitions.filter(item=>item.kind==='default').map(item=>item.template)), extras:()=>clone(definitions.filter(item=>item.kind==='extra').map(({kind,...item})=>item))});
})();
