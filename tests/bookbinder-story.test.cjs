// node tests/bookbinder-story.test.cjs — a second novel uses the existing engine unchanged.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8'),ctx=vm.createContext({});
for(const match of html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g))if(match[1]!=='terrain-ui')vm.runInContext(match[2],ctx);
const W=ctx.WorldCore,S=ctx.StoryCore,plain=x=>JSON.parse(JSON.stringify(x)),BOOK='encuadernador-cartas';
const options={id:'novels',name:'Dos historias',seed:'letters-test',width:24,height:18,createdAt:'2026-12-01T00:00:00Z'};
const base=W.loadExtraTemplate(W.generateMap(options),'barista-lumbre'),original=W.serializeMap(base);
let world=W.loadExtraTemplate(base,BOOK);
assert.equal(W.serializeMap(base),original);
assert.equal(world.simulation.npcs.length,0,'loading never creates a named character');
const archive=world.simulation.objects.find(object=>object.id==='archivo-postal');assert(archive);assert.equal(archive.kind,'archive');
assert.deepEqual(plain(world.tiles),plain(base.tiles));
assert.deepEqual(plain(world.simulation.objects.filter(o=>o.id!=='archivo-postal')),plain(base.simulation.objects));
assert.equal(W.serializeMap(W.loadExtraTemplate(world,BOOK)),W.serializeMap(world));
assert.deepEqual(plain(W.loadExtraTemplate(W.loadExtraTemplate(W.generateMap(options),BOOK),'barista-lumbre').simulation.objects),plain(world.simulation.objects));
world=W.createNpcFromTemplate(world,{id:'vera',name:'Vera',storyId:'barista-lumbre'});
world=W.createNpcFromTemplate(world,{id:'elias',name:'Elías',storyId:BOOK});
const get=(w,id='elias')=>w.simulation.npcs.find(n=>n.id===id),rel=w=>get(w).relations.find(r=>r.userId==='player');
const templateBefore=JSON.stringify(world.simulation.storyTemplates),baristaBefore=plain(get(world,'vera'));
// A readable fixture at the archive; all commands still validate floor, ownership and adjacency.
function atArchive(w,tick,id='elias'){
 const target=get(w,id),object=w.simulation.objects.find(o=>o.id==='archivo-postal');
 const cell=[object.position,target.mapPoints.taller,target.mapPoints.patio].find(p=>!w.simulation.npcs.some(n=>n.id!==id&&n.position.x===p.x&&n.position.y===p.y));assert(cell);
 const neighbors=[{x:cell.x+1,y:cell.y},{x:cell.x-1,y:cell.y},{x:cell.x,y:cell.y+1},{x:cell.x,y:cell.y-1}];
 const user=neighbors.find(p=>ctx.NpcCore.isFloor(w,p)&&!w.simulation.npcs.some(n=>n.id!==id&&n.position.x===p.x&&n.position.y===p.y));assert(user);
 return W.validateMap({...w,simulation:{...w.simulation,tick,player:{...w.simulation.player,position:user},npcs:w.simulation.npcs.map(n=>n.id===id?{...n,position:cell}:n)}});
}
const talk=w=>W.talk(w,'elias','player'),pick=(w,entry,choice)=>W.chooseDialogue(w,'elias','player',entry,choice).world;
const next=(w,entry)=>W.continueDialogue(w,'elias','player',entry).world;
const start=atArchive(world,6); // Day 1, 09:00.
let result=talk(start);world=result.world;assert.equal(result.entry.id,'primera-caja');assert.match(result.entry.text,/Elías/);assert(!result.entry.text.includes('{{'));
world=pick(world,'primera-caja','ordenar');assert.equal(S.clockAt(world.simulation).hour,9);world=pick(world,'silla','esperar');
assert.equal(get(world).stats.resolve,30);assert.equal(rel(world).affinity,10);assert.equal(get(world).stats.happiness,55);
world=next(world,'confianza');assert.equal(W.getDialogue(world,'player'),null);
assert.deepEqual(plain(get(world,'vera')),baristaBefore,'another novel cannot modify the barista profile, state or history');
assert.equal(talk(world).entry.id,'ocupado','one substantial encounter per user per day');
// A second day unlocks the investigation. Continue handles the linear clue reveal.
world=atArchive(world,150);result=talk(world);assert.equal(result.entry.id,'segunda-carta');world=result.world;
world=pick(world,'segunda-carta','cotejar');assert.equal(W.getDialogue(world,'player').entry.id,'registro');
world=W.deserializeMap(W.serializeMap(world));world=next(world,'registro');assert.equal(W.getDialogue(world,'player').entry.id,'respuesta');
world=pick(world,'respuesta','presente');world=next(world,'carta-lista');
assert.equal(get(world).stats.resolve,55);assert.equal(rel(world).affinity,20);assert.equal(get(world).stats.happiness,66);
const ready=atArchive(world,204); // Day 2, 18:00.
result=talk(ready);assert.equal(result.entry.id,'junto-al-buzon');
let romance=pick(result.world,'junto-al-buzon','romance');assert.match(W.getDialogue(romance,'player').entry.text,/ofrece la mano/);
romance=next(romance,'final-romance');assert.equal(get(romance).stats.resolve,85);assert.equal(rel(romance).affinity,25);
assert.equal(talk(romance).entry.id,'despues-de-la-carta');
const friend=next(pick(result.world,'junto-al-buzon','amistad'),'final-amistad');
const peaceful=W.advanceTick(friend);assert.equal(get(peaceful).runtime.storyState.stateId,'en-paz');assert.equal(get(peaceful).objective,null);assert.equal(get(friend).stats.resolve,85);assert.equal(rel(friend).affinity,25);
assert.equal(rel(friend).decisions.at(-1).choiceId,'amistad');assert.equal(rel(romance).decisions.at(-1).choiceId,'romance');
assert.equal(JSON.stringify(friend.simulation.storyTemplates),templateBefore,'branches never rewrite the template');
// Intrusion makes him withdraw; considerate visits can recover the relationship later.
let hurt=pick(pick(talk(start).world,'primera-caja','abrir'),'limite','insistir');hurt=next(hurt,'distancia');
assert.equal(get(hurt).stats.happiness,24);hurt=W.advanceTick(hurt);assert.equal(get(hurt).runtime.storyState.stateId,'necesita-aire');
hurt=atArchive(hurt,150);result=talk(hurt);assert.equal(result.entry.id,'volver-a-intentarlo');hurt=pick(result.world,'volver-a-intentarlo','espacio');hurt=next(hurt,'respiro');
assert.equal(get(hurt).stats.happiness,36);hurt=W.advanceTick(hurt);assert.equal(get(hurt).runtime.storyState.stateId,'restaurando');
// Hiding the second letter is reversible through later visits, rather than permanently losing its scene.
let evasive=atArchive(next(pick(pick(talk(start).world,'primera-caja','ordenar'),'silla','esperar'),'confianza'),150);
evasive=next(pick(talk(evasive).world,'segunda-carta','ocultar'),'cajon');assert.equal(get(evasive).stats.resolve,20);
for(const tick of [294,438]){evasive=atArchive(evasive,tick);result=talk(evasive);assert.equal(result.entry.id,'trabajar-juntos');evasive=next(pick(result.world,'trabajar-juntos','ayudar'),'tarde-tranquila');}
evasive=atArchive(evasive,582);assert.equal(talk(evasive).entry.id,'segunda-carta','the investigation can be retried after regaining trust');
// The evening state seeks its qualifying user, then resumes its patio route after the invitation.
let seeking=W.validateMap({...ready,simulation:{...ready.simulation,tick:203,npcs:ready.simulation.npcs.map(n=>n.id==='elias'?{...n,position:n.mapPoints.home,runtime:{...n.runtime,storyState:null}}:n)}});
seeking=W.advanceTick(seeking);assert.equal(get(seeking).runtime.storyState.stateId,'buscando-testigo');assert.equal(get(seeking).objective.id,'player');
for(let i=0;i<15&&!W.getDialogue(seeking,'player');i++)seeking=W.advanceTick(seeking);
assert(W.getDialogue(seeking,'player'));assert.equal(W.getDialogue(seeking,'player').npc.id,'elias');
const current=W.getDialogue(seeking,'player');seeking=W.endDialogue(seeking,'elias','player',current.relation.activeDialogue.entryId);
assert.equal(get(seeking).objective,null);
// The exact same class creates another independent character, with a name resolved at runtime.
let duplicate=W.createNpcFromTemplate(friend,{id:'tomas',name:'Tomás',storyId:BOOK});assert.equal(get(duplicate,'tomas').stats.resolve,20);assert.equal(get(duplicate,'tomas').relations[0].affinity,0);
let asTomas=atArchive(duplicate,150,'tomas'),tomas=W.talk(asTomas,'tomas','player');assert.equal(tomas.entry.id,'primera-caja');assert.match(tomas.entry.text,/Tomás/);assert(!tomas.entry.text.includes('Elías'));
assert.equal(get(tomas.world).stats.resolve,85);assert.equal(get(tomas.world,'vera').stats.happiness,55);
const saved=W.serializeMap(tomas.world);assert.equal(W.serializeMap(W.deserializeMap(saved)),saved);
// Load order must coexist with live actors and preserve every prior instance's saved state.
for(const order of [['barista-lumbre',BOOK],[BOOK,'barista-lumbre']]){
 let map=W.generateMap(options);map=W.loadExtraTemplate(map,order[0]);map=W.createNpcFromTemplate(map,{id:'first',name:'Primero',storyId:order[0]});
 const first=plain(get(map,'first'));map=W.loadExtraTemplate(map,order[1]);assert.deepEqual(plain(get(map,'first')),first);
 map=W.createNpcFromTemplate(map,{id:'second',name:'Segundo',storyId:order[1]});
 assert.equal(map.simulation.npcs.length,2);for(let i=0;i<20;i++)map=W.advanceTick(map);
 assert.equal(new Set(map.simulation.npcs.map(n=>`${n.position.x}:${n.position.y}`)).size,2);
}
// Both kinds of daily life remain live on independently generated terrains.
for(let i=0;i<80;i++){
 let map=W.loadExtraTemplate(W.loadExtraTemplate(W.generateMap({...options,id:'mixed-'+i,seed:'mixed-'+i}),'barista-lumbre'),BOOK);
 map=W.createNpcFromTemplate(map,{id:'v',name:'Vera',storyId:'barista-lumbre'});
 map=W.createNpcFromTemplate(map,{id:'e',name:'Elías',storyId:BOOK});
 for(let t=0;t<20;t++)map=W.advanceTick(map);
 assert.equal(map.simulation.npcs.length,2);
 assert.equal(get(map,'v').runtime.storyState.stateId,'trabajando');assert.equal(get(map,'e').runtime.storyState.stateId,'restaurando');
 assert(map.simulation.npcs.every(n=>n.runtime.status!=='blocked'));
 assert.equal(new Set(map.simulation.npcs.map(n=>`${n.position.x}:${n.position.y}`)).size,2);
 const saved=W.serializeMap(map);assert.equal(W.serializeMap(W.deserializeMap(saved)),saved);
}
console.log('Cartas sin destino: carga de datos, archivo aleatorio, amistad/romance, decisiones reversibles, horarios, búsqueda del usuario, persistencia, instancias separadas y convivencia con Barista en ambos órdenes y 80 mapas mixtos: correcto.');
