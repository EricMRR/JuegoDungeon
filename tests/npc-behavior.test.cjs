const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8');
const ctx=vm.createContext({});
for(const id of ['terrain-core','entities-core','story-core','behavior-core','npc-core','player-core','world-core','terrain-persistence'])vm.runInContext(html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`))[1],ctx);
const W=ctx.WorldCore,plain=x=>JSON.parse(JSON.stringify(x));
const terrain={formatVersion:1,id:'map',name:'test',seed:'test',generator:'manual',createdAt:'2026-12-01T00:00:00Z',width:24,height:18,tiles:Array(24*18).fill('rock')};
for(let y=1;y<17;y++)for(let x=1;x<23;x++)terrain.tiles[y*24+x]='floor';
const empty=W.validateMap(terrain),create=(world,id,storyId='guardian-del-umbral')=>W.createNpcFromTemplate(world,{id,name:id,storyId});
let world=create(empty,'guard');const guard=world.simulation.npcs[0];
assert.equal(guard.runtime.storyState.stateId,'patrullando');assert.equal(guard.itinerary.length,4);assert.equal(guard.objective,null);
assert.deepEqual(plain(guard.mapPoints.home),plain(guard.position));
world=create(world,'mapper','cartografa');assert.equal(world.simulation.npcs[1].runtime.storyState.stateId,'explorando');assert.equal(world.simulation.npcs[1].storyId,'cartografa');
assert.notDeepEqual(plain(world.simulation.npcs[0].mapPoints.home),plain(world.simulation.npcs[1].mapPoints.home));assert.equal(empty.simulation.npcs.length,0);
const custom={id:'test-routes',name:'Prueba',story:[],states:[{id:'walk',name:'Caminar',trigger:{},priority:0,route:[{x:2,y:1,waitTicks:3},{x:4,y:1}],loop:false,objective:null}]};
const customBase=W.replaceStoryTemplates(empty,[...empty.simulation.storyTemplates,custom]);
let walk=create(customBase,'walker','test-routes');walk=W.advanceTick(walk);assert.equal(walk.simulation.npcs[0].runtime.actionIndex,1);
walk=W.advanceTick(walk);assert.equal(walk.simulation.npcs[0].runtime.waitTicks,1);
walk=W.advanceTick(walk);assert.equal(walk.simulation.npcs[0].runtime.waitTicks,2);
const saved=W.serializeMap(walk);assert.equal(W.serializeMap(W.advanceTick(W.deserializeMap(saved))),W.serializeMap(W.advanceTick(walk)));
walk=W.advanceTick(walk);assert.equal(walk.simulation.npcs[0].runtime.actionIndex,2);
walk=W.advanceTick(walk);assert.deepEqual(plain(walk.simulation.npcs[0].position),{x:3,y:1});
walk=W.advanceTick(walk);assert.equal(walk.simulation.npcs[0].runtime.status,'finished');
const finalPosition=plain(walk.simulation.npcs[0].position);walk=W.advanceTick(walk);assert.deepEqual(plain(walk.simulation.npcs[0].position),finalPosition);
// Per-NPC stats select a narrative state; shared class data is never mutated.
let mood=create(empty,'mood');mood=W.updateNpcProfile(mood,'mood',{stats:{happiness:10}});mood=W.advanceTick(mood);
assert.equal(mood.simulation.npcs[0].runtime.storyState.stateId,'descansando');assert.equal(mood.simulation.npcs[0].objective,null);
mood=W.updateNpcProfile(mood,'mood',{stats:{happiness:21},relationship:{userId:'player',affinity:13}});mood=W.advanceTick(mood);
assert.equal(mood.simulation.npcs[0].runtime.storyState.stateId,'amistoso');assert.deepEqual(plain(mood.simulation.npcs[0].objective),{type:'user',id:'player'});assert.equal(mood.simulation.npcs[0].runtime.interactionPaused,true);
// A narrative transition cannot break the interaction latch.
mood=W.updateNpcProfile(mood,'mood',{stats:{happiness:10}});mood=W.advanceTick(mood);assert.equal(mood.simulation.npcs[0].runtime.storyState.stateId,'amistoso');assert.equal(mood.simulation.npcs[0].runtime.interactionPaused,true);
mood=W.setNpcObjective(mood,'mood',null);mood=W.advanceTick(mood);assert.equal(mood.simulation.npcs[0].runtime.storyState.stateId,'descansando');assert.equal(mood.simulation.npcs[0].runtime.interactionPaused,false);
// Clearing a state's objective does not immediately reassign it on every tick.
let friendly=create(empty,'friend');friendly=W.updateNpcProfile(friendly,'friend',{relationship:{userId:'player',affinity:13}});friendly=W.advanceTick(friendly);
friendly=W.setNpcObjective(friendly,'friend',null);friendly=W.advanceTick(friendly);assert.equal(friendly.simulation.npcs[0].objective,null);assert.equal(friendly.simulation.npcs[0].runtime.interactionPaused,false);assert.equal(friendly.simulation.npcs[0].runtime.actionIndex,1);
// Resolve a qualifying remote user rather than hardcoding the local player.
let multi=create(empty,'multi');multi=W.validateMap({...multi,simulation:{...multi.simulation,users:[{id:'guest-b',position:{x:3,y:2}},{id:'guest-a',position:{x:1,y:2}}]}});
for(const userId of ['guest-a','guest-b'])multi=W.updateNpcProfile(multi,'multi',{relationship:{userId,affinity:12}});
multi=W.advanceTick(multi);assert.equal(multi.simulation.npcs[0].objective.id,'guest-a');
// Finish the automatically initiated scene before changing its target user.
multi=W.endDialogue(multi,'multi','guest-a',W.getDialogue(multi,'guest-a').relation.activeDialogue.entryId);
let filtered=W.replaceStoryTemplates(multi,multi.simulation.storyTemplates.map(template=>template.id==='guardian-del-umbral'?{...template,states:template.states.map(state=>state.id==='amistoso'?{...state,userId:'guest-b'}:state)}:template));
filtered=W.advanceTick(filtered);assert.equal(filtered.simulation.npcs[0].objective.id,'guest-b');
// Routes are validated against the assigned map and instance bindings before committing data.
for(const route of [[{point:'missing'}],[{x:0,y:0}],[{x:120,y:1}],[{point:'home',waitTicks:-1}]]) {
 const bad={...custom,states:[{...custom.states[0],route}]};
 assert.throws(()=>create(W.replaceStoryTemplates(empty,[...empty.simulation.storyTemplates,bad]),'bad','test-routes'));
}
const disconnected=plain(terrain);for(let y=0;y<18;y++)disconnected.tiles[y*24+5]='rock';
const impossible={...custom,states:[{...custom.states[0],route:[{x:6,y:1}]}]};
assert.throws(()=>create(W.replaceStoryTemplates(W.validateMap(disconnected),[...empty.simulation.storyTemplates,impossible]),'bad','test-routes'));
assert.throws(()=>W.replaceStoryTemplates(empty,[{...custom,states:[custom.states[0],custom.states[0]]}]));
assert.throws(()=>W.replaceStoryTemplates(empty,[{...custom,states:[{...custom.states[0],objective:{type:'object',id:'$user'}}]}]));
// No matching state is idle; state-less templates retain a manual itinerary.
const gated={...custom,states:[{...custom.states[0],trigger:{stats:{happiness:{min:80,max:100}}}}]};
const idle=create(W.replaceStoryTemplates(empty,[...empty.simulation.storyTemplates,gated]),'idle','test-routes');assert.equal(idle.simulation.npcs[0].runtime.storyState.stateId,null);assert.equal(idle.simulation.npcs[0].itinerary.length,0);
const manual=create(W.replaceStoryTemplates(empty,[...empty.simulation.storyTemplates,{id:'manual',name:'Manual',story:[]}]),'manual','manual');assert.equal(manual.simulation.npcs[0].runtime.storyState,null);assert.ok(manual.simulation.npcs[0].itinerary.length);
// Editing dialogue alone retains route progress; editing states invalidates only affected instances.
let edit=create(customBase,'edit','test-routes');edit=W.advanceTick(W.advanceTick(edit));
const before=edit.simulation.npcs[0].runtime.waitTicks;
edit=W.replaceStoryTemplates(edit,edit.simulation.storyTemplates.map(template=>template.id==='test-routes'?{...template,story:[{id:'line',trigger:{},text:'Cambio de diálogo.'}]}:template));
assert.equal(edit.simulation.npcs[0].runtime.waitTicks,before);assert.equal(edit.simulation.npcs[0].runtime.storyState.stateId,'walk');
edit=W.replaceStoryTemplates(edit,edit.simulation.storyTemplates.map(template=>template.id==='test-routes'?{...template,states:[{...template.states[0],route:[{point:'patrol'}]}]}:template));assert.equal(edit.simulation.npcs[0].runtime.storyState,null);edit=W.advanceTick(edit);assert.equal(edit.simulation.npcs[0].runtime.storyState.stateId,'walk');
// A legacy sample registry gains states and a second choice while keeping authored dialogue.
const legacy=plain(empty);legacy.simulation.storyTemplates=[{id:'guardian-del-umbral',name:'Mi guardián',story:[{id:'custom-line',trigger:{},text:'Texto propio.'}]}];
const migrated=W.validateMap(legacy);assert.equal(migrated.simulation.storyTemplates[0].story[0].text,'Texto propio.');assert.equal(migrated.simulation.storyTemplates.length,2);assert.equal(migrated.simulation.storyTemplates[0].states.length,3);
console.log('Estados sin navegador: elección de plantilla, rutas por instancia y coordenadas, esperas sin reinicios, transiciones, interacción retenida, usuario dinámico, rutas incompatibles, edición, migración y persistencia: correcto.');
