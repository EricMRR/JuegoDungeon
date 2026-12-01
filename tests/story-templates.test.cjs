// node tests/story-templates.test.cjs — maps own places; templates create independent instances.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8'),ctx=vm.createContext({});
for(const match of html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g))if(match[1]!=='terrain-ui')vm.runInContext(match[2],ctx);
const W=ctx.WorldCore,S=ctx.StoryCore,plain=x=>JSON.parse(JSON.stringify(x)),STORY='barista-lumbre';
const options={id:'world',name:'Plantillas',seed:'class-test',width:24,height:18,createdAt:'2026-12-01T00:00:00Z'};
const initial=W.generateMap(options);assert(!initial.simulation.storyTemplates.some(t=>t.id===STORY));
const base=W.loadExtraTemplate(initial,STORY),template=base.simulation.storyTemplates.find(t=>t.id===STORY);
assert(template);assert.equal(ctx.CafeCore,undefined,'there is no special scenario controller');
assert.equal(base.simulation.npcs.length,0,'places do not require a specific character');
assert.equal(base.simulation.objects.filter(o=>o.kind==='cafe').length,1);
assert.deepEqual(plain(W.generateMap(options).simulation.objects),plain(base.simulation.objects),'places use the map seed');
assert(!JSON.stringify(template).includes('Vera'),'the shared content is independent of the instance name');
const create=(w,id,name,storyId=STORY)=>W.createNpcFromTemplate(w,{id,name,storyId});
const get=(w,id)=>w.simulation.npcs.find(n=>n.id===id);
let world=create(create(base,'first','Vera'),'second','Susana');
assert.equal(get(world,'first').storyId,get(world,'second').storyId);
assert.notDeepEqual(plain(get(world,'first').position),plain(get(world,'second').position));
assert.notDeepEqual(plain(get(world,'first').mapPoints.home),plain(get(world,'second').mapPoints.home));
assert.notDeepEqual(plain(get(world,'first').mapPoints.cafe),plain(get(world,'second').mapPoints.cafe));
assert.equal(Object.hasOwn(get(world,'second'),'story'),false,'instances reference rather than copy the class');
assert.deepEqual(plain(world.simulation.objects),plain(base.simulation.objects),'creating instances never prepares the map');
const templateBefore=JSON.stringify(world.simulation.storyTemplates);
for(let i=0;i<15;i++)world=W.advanceTick(world);
for(const id of ['first','second'])assert.deepEqual(plain(get(world,id).position),plain(get(world,id).mapPoints.cafe));
// Use a reachable adjacent cell to inspect the same class through two different users/instances.
function approach(w,id){
 const target=get(w,id),others=w.simulation.npcs.filter(n=>n.id!==id);
 const occupied=new Set(others.map(n=>`${n.position.x}:${n.position.y}`));
 const p=[{x:target.position.x+1,y:target.position.y},{x:target.position.x-1,y:target.position.y},{x:target.position.x,y:target.position.y+1},{x:target.position.x,y:target.position.y-1}].find(p=>ctx.NpcCore.isFloor(w,p)&&!occupied.has(`${p.x}:${p.y}`));
 assert(p);return W.validateMap({...w,simulation:{...w.simulation,player:{...w.simulation.player,position:p}}});
}
world=approach(world,'second');let result=W.talk(world,'second','player');world=result.world;
assert.match(result.entry.text,/Soy Susana/);assert.doesNotMatch(result.entry.text,/Vera|\{\{/);
assert.match(W.getDialogue(world,'player').entry.text,/Soy Susana/);
world=W.chooseDialogue(world,'second','player','primera-taza','sin-prisa').world;
assert.equal(get(world,'second').stats.happiness,59);assert.equal(get(world,'second').relations[0].affinity,9);
assert.equal(get(world,'first').stats.happiness,55);assert.equal(get(world,'first').relations[0].affinity,5);
assert.equal(get(world,'first').relations[0].seenEntries.length,0);
world=W.chooseDialogue(world,'second','player','turno','escuchar').world;
world=W.continueDialogue(world,'second','player','sueno').world;
world=approach(world,'first');result=W.talk(world,'first','player');world=result.world;
assert.equal(result.entry.id,'primera-taza');assert.match(result.entry.text,/Soy Vera/);
assert.equal(JSON.stringify(world.simulation.storyTemplates),templateBefore,'choices cannot modify the shared class');
world=W.endDialogue(world,'first','player','primera-taza');
world=create(world,'third','Vera');assert.equal(get(world,'third').name,'Vera');assert.notEqual(get(world,'third').id,get(world,'first').id);
assert.equal(get(world,'third').relations[0].seenEntries.length,0,'equal names still refer to independent instances');
// A wholly different story is just another JSON template in the same registry.
const custom={id:'estudiosa',name:'Estudiosa',initialStats:{happiness:70},initialAffinity:12,story:[{id:'saludo',trigger:{},text:'Soy {{npc.name}}. Hola, {{user.name}}.',choices:[{id:'leer',text:'Leer con {{npc.name}}',next:null,effects:{relationship:{affinity:1}}}]}],states:[{id:'leyendo',name:'Leyendo en casa',trigger:{},route:[{point:'home',waitTicks:20}],objective:null}]};
world=W.replaceStoryTemplates(world,[...world.simulation.storyTemplates,custom]);world=create(world,'reader','Elia','estudiosa');
assert.equal(get(world,'reader').runtime.storyState.stateId,'leyendo');assert.equal(get(world,'reader').stats.happiness,70);assert.equal(get(world,'reader').relations[0].affinity,12);
assert.equal(get(world,'first').storyId,STORY);
world=approach(world,'reader');result=W.talk(world,'reader','player');world=result.world;
assert.match(result.entry.text,/Soy Elia\. Hola, Jugador/);assert.equal(result.entry.choices[0].text,'Leer con Elia');
assert.equal(W.getDialogue(world,'player').entry.choices[0].text,'Leer con Elia');
world=W.chooseDialogue(world,'reader','player','saludo','leer').world;
assert.equal(get(world,'reader').relations[0].affinity,13);assert.equal(get(world,'second').relations[0].affinity,15);
const saved=W.serializeMap(world);assert.equal(W.serializeMap(W.deserializeMap(saved)),saved);
// Old maps upgrade once; old café coordinates, class references, actors and waits survive.
const legacy=plain(base);delete legacy.simulation.contentVersion;
legacy.simulation.storyTemplates=legacy.simulation.storyTemplates.filter(t=>t.id!==STORY);
legacy.simulation.objects=[];
const upgrade=W.validateMap(legacy);assert(!upgrade.simulation.storyTemplates.some(t=>t.id===STORY),'optional classes are loaded explicitly');assert(upgrade.simulation.objects.some(o=>o.kind==='cafe'));
assert.deepEqual(plain(upgrade.tiles),legacy.tiles);assert.equal(W.serializeMap(W.validateMap(upgrade)),W.serializeMap(upgrade));
let old=plain(W.loadExtraTemplate(W.generateMap({...options,seed:'old-content'}),STORY));
old=plain(create(old,'vera-lumbre','Vera'));
const classBefore=old.simulation.storyTemplates.find(t=>t.id===STORY);
classBefore.name='Vera · Café Lumbre';classBefore.mapBindings={cafe:'cafe-lumbre',despensa:'despensa-lumbre'};delete classBefore.spawnPoint;
for(const entry of classBefore.story)entry.text=entry.text.replaceAll('{{npc.name}}','Vera');
old.simulation.tick=7;delete old.simulation.contentVersion;
const oldPlaces=plain(old.simulation.objects),oldNpc=plain(old.simulation.npcs[0]);
const migrated=W.validateMap(old);
assert.deepEqual(plain(migrated.simulation.objects),oldPlaces);assert.deepEqual(plain(migrated.simulation.npcs[0]),oldNpc);assert.equal(migrated.simulation.tick,7);
assert.equal(migrated.simulation.storyTemplates.find(t=>t.id===STORY).name,'Barista del Café Lumbre');
assert.match(migrated.simulation.storyTemplates.find(t=>t.id===STORY).story[0].text,/\{\{npc.name\}\}/);
assert.equal(W.serializeMap(W.validateMap(migrated)),W.serializeMap(migrated),'upgrade is idempotent');
const withoutClass=W.replaceStoryTemplates(base,base.simulation.storyTemplates.filter(t=>t.id!==STORY));assert(!W.validateMap(withoutClass).simulation.storyTemplates.some(t=>t.id===STORY),'explicit registry edits remain authoritative');
// Importing an authored map keeps its café at the exact saved coordinate.
const authored=plain(base);authored.simulation.objects[0].name='Café del autor';const authoredRoundtrip=W.deserializeMap(W.serializeMap(authored));
assert.equal(authoredRoundtrip.simulation.objects[0].name,'Café del autor');assert.deepEqual(plain(authoredRoundtrip.simulation.objects[0].position),authored.simulation.objects[0].position);
for(const binding of [{objectId:'cafe-lumbre',radius:-1},{objectId:'cafe-lumbre',radius:2,minRadius:3},{objectId:'missing',radius:2}]){
 const bad={...custom,id:'bad-bind',mapBindings:{home:binding},spawnPoint:'home'};
 assert.throws(()=>create(W.replaceStoryTemplates(base,[...base.simulation.storyTemplates,bad]),'bad','Bad','bad-bind'));
}
const placeCoordinates=new Set();
for(let i=0;i<120;i++){
 let map=W.loadExtraTemplate(W.generateMap({...options,id:'map-'+i,seed:'twins-'+i}),STORY);
 const cafe=map.simulation.objects.find(o=>o.kind==='cafe');placeCoordinates.add(`${cafe.position.x}:${cafe.position.y}`);
 assert.equal(map.tiles[cafe.position.y*map.width+cafe.position.x],'floor');
 map=create(create(map,'a','Vera'),'b','Susana');for(let t=0;t<15;t++)map=W.advanceTick(map);
 assert.deepEqual(plain(get(map,'a').position),plain(get(map,'a').mapPoints.cafe),'first worker reaches its own station');
 assert.deepEqual(plain(get(map,'b').position),plain(get(map,'b').mapPoints.cafe),'second worker reaches its own station');
 assert.deepEqual(plain(W.deserializeMap(W.serializeMap(map)).simulation.objects),plain(map.simulation.objects));
}
assert(placeCoordinates.size>10,'different seeds distribute café positions across the terrain');
console.log('Plantillas reutilizables: café del generador, Vera/Susana y nombres repetidos independientes, otra clase JSON sin cambios del motor, nombres contextuales, migración y dos trabajadoras en 120 mapas: correcto.');
