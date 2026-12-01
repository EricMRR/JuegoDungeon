// node tests/cafe-story.test.cjs — no browser, dependencies or real-time timers.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8');
const ctx=vm.createContext({});
for(const match of html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g))if(match[1]!=='terrain-ui')vm.runInContext(match[2],ctx);
const W=ctx.WorldCore,S=ctx.StoryCore,plain=x=>JSON.parse(JSON.stringify(x));
const C={NPC_ID:'vera',STORY_ID:'barista-lumbre'};
const terrain={formatVersion:1,id:'map',name:'Café',seed:'test',generator:'manual',createdAt:'2026-12-01T00:00:00Z',width:24,height:18,tiles:Array(24*18).fill('rock')};
for(let y=1;y<17;y++)for(let x=1;x<23;x++)terrain.tiles[y*24+x]='floor';
const generated=W.loadExtraTemplate(W.validateMap(terrain),'barista-lumbre'),cafe={x:6,y:4};
const empty=W.validateMap({...generated,simulation:{...generated.simulation,objects:[{id:'cafe-lumbre',name:'Café Lumbre',kind:'cafe',position:cafe},{id:'despensa-lumbre',name:'Despensa',kind:'storage',position:{x:7,y:4}}]}}),baseline=W.serializeMap(empty);
let world=W.createNpcFromTemplate(empty,{id:C.NPC_ID,name:'Vera',storyId:C.STORY_ID});
const npc=w=>w.simulation.npcs.find(n=>n.id===C.NPC_ID),rel=(w,id='player')=>npc(w).relations.find(r=>r.userId===id);
const near=(w,userId='player')=>W.validateMap({...w,simulation:{...w.simulation,player:{...w.simulation.player,position:userId==='player'?{x:5,y:4}:{x:1,y:1}},users:userId==='player'?[]:[{id:userId,name:userId,position:{x:5,y:4}}],npcs:w.simulation.npcs.map(n=>n.id===C.NPC_ID?{...n,position:cafe}:n)}});
const speak=(w,id='player')=>W.talk(w,C.NPC_ID,id);
const pick=(w,entry,choice,id='player')=>W.chooseDialogue(w,C.NPC_ID,id,entry,choice);
assert.equal(W.serializeMap(empty),baseline,'creating an instance must not mutate its input');
assert.deepEqual(plain(npc(world).mapPoints.cafe),cafe);
assert.equal(npc(world).stats.happiness,55);assert.equal(rel(world).affinity,5);
assert.equal(npc(world).runtime.storyState.stateId,'trabajando');
assert.equal(W.serializeMap(W.deserializeMap(W.serializeMap(world))),W.serializeMap(world));
// It walks to work through real logical ticks; no renderer is loaded.
for(let i=0;i<30 && JSON.stringify(npc(world).position)!==JSON.stringify(cafe);i++)world=W.advanceTick(world);
assert.deepEqual(plain(npc(world).position),cafe);
const arrived=near(world);
let result=speak(arrived);world=result.world;
assert.equal(result.entry.id,'primera-taza');assert.equal(npc(world).runtime.interactionPaused,true);
assert.equal(result.entry.choices.length,3);
const activeBefore=W.serializeMap(world);
result=pick(world,'primera-taza','sin-prisa');world=result.world;
assert.equal(result.entry.id,'turno');assert.equal(npc(world).stats.happiness,59);assert.equal(rel(world).affinity,9);
assert.equal(rel(world).decisions.length,1);assert.throws(()=>pick(world,'primera-taza','sin-prisa'));
assert.equal(speak(world).entry.id,'turno','talk resumes choices instead of selecting another root');
assert.equal(rel(W.deserializeMap(activeBefore)).activeDialogue.entryId,'primera-taza');
// Pending choices, effects, history and clock survive both JSON and repository saves.
world=W.deserializeMap(W.serializeMap(world));
const data=new Map(),repository=new ctx.TerrainPersistence.TerrainRepository({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
repository.save({formatVersion:1,currentMap:world,maps:[world]});world=repository.load().currentMap;
assert.equal(rel(world).activeDialogue.entryId,'turno');assert.equal(rel(world).decisions[0].choiceId,'sin-prisa');
world=W.validateMap({...world,simulation:{...world.simulation,tick:47}}); // 15:50
world=W.advanceTick(world);assert.equal(S.clockAt(world.simulation).hour,16);
assert.deepEqual(plain(npc(world).position),cafe,'a scene defers the schedule change');
result=pick(world,'turno','escuchar');world=result.world;
assert.equal(result.entry.id,'sueno');assert.equal(rel(world).affinity,15);assert.equal(npc(world).stats.happiness,65);
assert.equal(rel(world).activeDialogue.entryId,'sueno');
world=W.continueDialogue(world,C.NPC_ID,'player','sueno').world;
assert.equal(rel(world).activeDialogue,null);assert.equal(npc(world).objective,null);assert.equal(npc(world).runtime.interactionPaused,false);
assert.throws(()=>pick(world,'turno','escuchar'));
world=W.advanceTick(world);assert.equal(npc(world).runtime.storyState.stateId,'en-casa');
for(let i=0;i<20;i++)world=W.advanceTick(world);
assert.deepEqual(plain(npc(world).position),plain(npc(world).mapPoints.home));
// Exact clock boundaries: it starts at 08:00, stops at 16:00, repeats every day.
world=W.validateMap({...world,simulation:{...world.simulation,tick:143}}); // day 2, 07:50
world=W.advanceTick(world);assert.deepEqual(plain(S.clockAt(world.simulation)),{day:2,hour:8,minute:0});
assert.equal(npc(world).runtime.storyState.stateId,'ilusionada');
assert(npc(world).itinerary.some(a=>a.type==='moveTo' && a.target.x===npc(world).mapPoints.despensa.x && a.target.y===npc(world).mapPoints.despensa.y));
world=near(world);assert.equal(speak(world).entry.id,'otra-manana');
// One service scene per NPC/user/day; fallback does not farm relationship points.
let sameDay=pick(pick(speak(arrived).world,'primera-taza','sin-prisa').world,'turno','escuchar').world;
sameDay=W.continueDialogue(sameDay,C.NPC_ID,'player','sueno').world;
result=speak(sameDay);assert.equal(result.entry.id,'ocupada');
result.world=W.continueDialogue(result.world,C.NPC_ID,'player','ocupada').world;
assert.equal(rel(result.world).affinity,15);assert.equal(npc(result.world).objective,null);
assert.equal(npc(W.advanceTick(sameDay)).runtime.storyState.stateId,'ilusionada');
// Impolite choices affect both relationship and shared mood, changing its work state.
let rude=pick(pick(speak(arrived).world,'primera-taza','rapido').world,'limites','exigir').world;
assert.equal(npc(rude).stats.happiness,35);assert.equal(rel(rude).affinity,0);
rude=W.continueDialogue(rude,C.NPC_ID,'player','distancia').world;
rude=W.advanceTick(rude);assert.equal(npc(rude).runtime.storyState.stateId,'agotada');assert(npc(rude).itinerary.some(a=>a.type==='wait' && a.ticks===8));
// Personal questions branch separately, with a chance to respect a boundary.
let privateScene=pick(speak(arrived).world,'primera-taza','libreta').world;
assert.equal(rel(privateScene).activeDialogue.entryId,'libreta');
privateScene=pick(privateScene,'libreta','respetar').world;assert.equal(rel(privateScene).affinity,12);assert.equal(npc(privateScene).stats.happiness,55);
// Other users have separate affinity, decisions and once/daily histories; mood is shared.
let multi=near(sameDay,'guest');result=speak(multi,'guest');assert.equal(result.entry.id,'primera-taza');
assert.throws(()=>pick(result.world,'primera-taza','sin-prisa','player'));
multi=pick(result.world,'primera-taza','rapido','guest').world;
assert.equal(rel(multi,'player').affinity,15);assert.equal(rel(multi,'player').decisions.length,2);
assert.equal(rel(multi,'guest').affinity,0);assert.equal(npc(multi).stats.happiness,55);
assert.throws(()=>pick(W.validateMap({...multi,simulation:{...multi.simulation,users:[{id:'guest',position:{x:20,y:15}}]}}),'limites','exigir','guest'));
// Manual release cancels choices; switching a class or editing its graph also releases them.
assert.equal(rel(W.setNpcObjective(multi,C.NPC_ID,null),'guest').activeDialogue,null);
assert.equal(npc(W.setNpcObjective(multi,C.NPC_ID,null)).runtime.interactionPaused,false);
const changed=W.updateNpcProfile(multi,C.NPC_ID,{storyId:'cartografa'});assert.equal(npc(changed).objective,null);assert.equal(rel(changed,'guest').activeDialogue,null);
const edited=W.replaceStoryTemplates(multi,multi.simulation.storyTemplates.map(t=>t.id===C.STORY_ID?{...t,story:t.story.map(e=>({...e,text:e.text+'!'}))}:t));
assert.equal(rel(edited,'guest').activeDialogue,null);assert.equal(npc(edited).objective,null);
// A second instance resolves the café binding, while keeping its own home/stats/history.
const second=W.createNpcFromTemplate(sameDay,{id:'barista-2',name:'Alma',storyId:C.STORY_ID});
assert.notDeepEqual(plain(second.simulation.npcs[1].mapPoints.cafe),plain(npc(sameDay).mapPoints.cafe));assert.equal(second.simulation.npcs[1].stats.happiness,55);assert.equal(second.simulation.npcs[1].relations[0].affinity,5);assert.equal(second.simulation.npcs[1].relations[0].decisions.length,0);
// Reject malformed story graphs/effects/triggers/configuration before changing a world.
const badTemplate=mutate=>{const t=plain(empty.simulation.storyTemplates.find(template=>template.id===C.STORY_ID));mutate(t);return empty.simulation.storyTemplates.map(template=>template.id===C.STORY_ID?t:template);};
for(const mutate of [t=>t.story[0].choices[0].next='missing',t=>t.story[0].choices[0].effects.stats.happiness=101,t=>t.story[0].choices.push(t.story[0].choices[0]),t=>t.story[0].trigger.clock.hour.max=24,t=>t.story[0].trigger.location.radius=-1])assert.throws(()=>W.replaceStoryTemplates(empty,badTemplate(mutate)));
for(const clock of [{startMinute:1440,minutesPerTick:10},{startMinute:0,minutesPerTick:0},{startMinute:0,minutesPerTick:1.5}])assert.throws(()=>W.validateMap({...empty,simulation:{...empty.simulation,clock}}));
// Random maps already contain their café before any character is created.
for(let i=0;i<30;i++){
 const map=W.generateMap({id:'seed-'+i,name:'test',seed:'cafe-'+i,width:24,height:18,createdAt:terrain.createdAt});
 const place=map.simulation.objects.find(object=>object.kind==='cafe');
 assert.equal(map.simulation.npcs.length,0);
 assert.equal(map.tiles[place.position.y*map.width+place.position.x],'floor');
 assert.deepEqual(plain(W.deserializeMap(W.serializeMap(map)).simulation.objects),plain(map.simulation.objects));
}
console.log('Café sin representación: coordenada y horario diario, ramas y efectos, rutinas por ánimo/relación, decisiones aisladas por usuario, pausa/reanudación, persistencia, límites diarios, validación y 30 mapas aleatorios: correcto.');
