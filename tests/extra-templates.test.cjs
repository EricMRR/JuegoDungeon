// node tests/extra-templates.test.cjs — optional content uses the same generic loader.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8'),ctx=vm.createContext({});
for(const match of html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g))if(match[1]!=='terrain-ui')vm.runInContext(match[2],ctx);
const W=ctx.WorldCore,S=ctx.StoryCore,plain=x=>JSON.parse(JSON.stringify(x));
const base=W.generateMap({id:'extras',name:'Extras',seed:'extra-test',width:24,height:18,createdAt:'2026-12-01T00:00:00Z'});
const original=W.serializeMap(base),metadata=S.listExtraTemplates();
assert(metadata.some(extra=>extra.id==='barista-lumbre' && extra.name==='Barista'));
assert(!base.simulation.storyTemplates.some(template=>template.id==='barista-lumbre'));
const loaded=W.loadExtraTemplate(base,'barista-lumbre');
assert.equal(W.serializeMap(base),original,'loading is pure');
assert.equal(loaded.simulation.storyTemplates.length,base.simulation.storyTemplates.length+1);
assert.deepEqual(plain(loaded.simulation.npcs),plain(base.simulation.npcs));
assert.deepEqual(plain(loaded.tiles),plain(base.tiles));assert.deepEqual(plain(loaded.simulation.objects),plain(base.simulation.objects));
assert.deepEqual(plain(loaded.simulation.player),plain(base.simulation.player));assert.equal(loaded.simulation.tick,base.simulation.tick);
assert.equal(W.serializeMap(W.loadExtraTemplate(loaded,'barista-lumbre')),W.serializeMap(loaded),'load twice is a no-op');
assert.equal(W.serializeMap(W.loadExtraTemplate(W.deserializeMap(W.serializeMap(loaded)),'barista-lumbre')),W.serializeMap(loaded));
const authored=W.replaceStoryTemplates(loaded,loaded.simulation.storyTemplates.map(template=>template.id==='barista-lumbre'?{...template,name:'Mi barista',story:template.story.map(entry=>({...entry,text:entry.text+' Texto propio.'}))}:template));
assert.equal(W.serializeMap(W.loadExtraTemplate(authored,'barista-lumbre')),W.serializeMap(authored),'loading never overwrites an authored or already active class');
const definition=S.getExtraDefinition('barista-lumbre');definition.template.story[0].text='Cambio local';assert.notEqual(S.getExtraDefinition('barista-lumbre').template.story[0].text,'Cambio local');
assert.throws(()=>W.loadExtraTemplate(base,'unknown'));assert.throws(()=>W.createNpcFromTemplate(base,{id:'x',name:'x',storyId:'barista-lumbre'}));
// A different extra can prepare random map data and modify terrain using only declarative steps.
let carve=null;
for(let y=1;y<base.height-1 && !carve;y++)for(let x=1;x<base.width-1;x++){
 if(base.tiles[y*base.width+x]!=='rock')continue;
 if([{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}].some(p=>base.tiles[p.y*base.width+p.x]==='floor')){carve={x,y};break;}
}
assert(carve);
const extra={name:'Ejemplo preparado',template:{id:'prepared-example',name:'Ejemplo',spawnPoint:'home',mapBindings:{home:{objectId:'meeting',radius:3,minRadius:1},meeting:'meeting'},story:[{id:'intro',trigger:{},text:'Soy {{npc.name}}.'}],states:[{id:'meeting',name:'En el encuentro',trigger:{},route:[{point:'meeting',waitTicks:2}],objective:null}]},preparation:[
 {type:'placeObject',id:'meeting',name:'Encuentro',kind:'meeting',position:'randomFloor'},
 {type:'setTile',position:carve,tile:'floor'},
 {type:'setTile',position:{objectId:'meeting',offset:{x:0,y:0}},tile:'floor'}
]};
const prepared=W.loadExtraTemplate(base,extra),point=prepared.simulation.objects.find(object=>object.id==='meeting');
assert(point);assert.equal(base.tiles[carve.y*base.width+carve.x],'rock');assert.equal(prepared.tiles[carve.y*base.width+carve.x],'floor');
assert(!base.simulation.objects.some(object=>object.id==='meeting'));assert.equal(prepared.simulation.npcs.length,0);
assert.equal(W.serializeMap(W.loadExtraTemplate(base,extra)),W.serializeMap(prepared),'random preparation is deterministic for this map');
assert.equal(W.serializeMap(W.loadExtraTemplate(prepared,extra)),W.serializeMap(prepared),'preparation runs only on the first load');
let actor=W.createNpcFromTemplate(prepared,{id:'generic',name:'Persona',storyId:'prepared-example'});
assert.deepEqual(plain(actor.simulation.npcs[0].mapPoints.meeting),plain(point.position));
assert.equal(actor.simulation.npcs[0].runtime.storyState.stateId,'meeting');
const input=W.serializeMap(base);
for(const preparation of [
 [{type:'unknown'}],
 [{type:'setTile',position:{objectId:'absent'},tile:'floor'}],
 [{type:'setTile',position:{x:119,y:79},tile:'floor'}],
 [{type:'placeObject',id:'bad',name:'Bad',kind:'meeting',position:{x:119,y:79}}],
 [{type:'placeObject',id:'temporary',name:'Temporary',kind:'meeting',position:'randomFloor'},{type:'setTile',position:base.simulation.player.position,tile:'rock'}]
]){
 assert.throws(()=>W.loadExtraTemplate(base,{...extra,preparation}));assert.equal(W.serializeMap(base),input,'failed preparation cannot partially modify the map');
}
const full=W.replaceStoryTemplates(base,Array.from({length:20},(_,i)=>({id:'t-'+i,name:'T'+i,story:[]})));
assert.throws(()=>W.loadExtraTemplate(full,extra));assert.equal(full.simulation.objects.length,base.simulation.objects.length);
console.log('Plantillas extra: catálogo y registro separados, carga de Barista sin crear NPC ni alterar el mapa, duplicados y recarga, preparación genérica aleatoria, cambios de terreno y reversión completa al fallar: correcto.');
