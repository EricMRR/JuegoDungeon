// node tests/npc-interaction.test.cjs — all interactions run without DOM or rendering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8'),ctx=vm.createContext({});
for(const match of html.matchAll(/<script id="([^"]+)">([\s\S]*?)<\/script>/g))if(match[1]!=='terrain-ui')vm.runInContext(match[2],ctx);
const W=ctx.WorldCore,plain=x=>JSON.parse(JSON.stringify(x));
const terrain={formatVersion:1,id:'map',name:'Interaction',seed:'test',generator:'manual',createdAt:'2026-12-01T00:00:00Z',width:24,height:18,tiles:Array(24*18).fill('rock')};
for(let y=1;y<17;y++)for(let x=1;x<23;x++)terrain.tiles[y*24+x]='floor';
const story={id:'test-dialogue',name:'Test',story:[
 {id:'hello',trigger:{},text:'Primera línea.',next:'question',once:true},
 {id:'question',entryPoint:false,trigger:{},text:'¿Me ayudas?',choices:[{id:'yes',text:'Sí.',effects:{stats:{happiness:4},relationship:{affinity:3}},next:'thanks'},{id:'no',text:'Ahora no.',effects:{},next:null}]},
 {id:'thanks',entryPoint:false,trigger:{},text:'Gracias.',autoClose:true},
 {id:'again',trigger:{},text:'Hasta luego.',autoClose:true,priority:-10}
],states:[]};
const base=W.validateMap({...terrain,simulation:{formatVersion:1,tick:0,npcs:[],player:{id:'player',name:'P',position:{x:2,y:4}},storyTemplates:[story]}});
const add=(w,id,p,extra={})=>W.addNpc(w,{id,name:id,position:p,storyId:'test-dialogue',itinerary:[{type:'wait',ticks:5}],runtime:{actionIndex:0,waitTicks:2,status:'waiting'},...extra});
const get=(w,id)=>w.simulation.npcs.find(n=>n.id===id);
let world=add(base,'seeker',{x:8,y:4});
// An obstacle requires the seeker to find a real path around a wall.
const tiles=[...world.tiles];for(let y=1;y<7;y++)tiles[y*24+5]='rock';world=W.validateMap({...world,tiles});
world=add(world,'busy',{x:15,y:12},{storyId:null,itinerary:[{type:'moveTo',target:{x:20,y:12}}],runtime:{actionIndex:0,waitTicks:0,status:'ready'}});
world=W.setNpcObjective(world,'seeker',{type:'user',id:'player'});
const initial=W.serializeMap(world);let moved=0;
for(let i=0;i<40 && !W.getDialogue(world,'player');i++){
 const before=get(world,'seeker').position;world=W.advanceTick(world);const after=get(world,'seeker').position;
 assert(Math.abs(after.x-before.x)+Math.abs(after.y-before.y)<=1);if(after.x!==before.x||after.y!==before.y)moved++;
 assert.equal(get(world,'seeker').runtime.waitTicks,2,'pursuit preserves a partial wait');
}
assert(moved>5,'path actually detours around the wall');
assert.equal(W.getDialogue(world,'player').entry.id,'hello');assert.equal(get(world,'seeker').runtime.interactionPaused,true);
assert.equal(Math.abs(get(world,'seeker').position.x-2)+Math.abs(get(world,'seeker').position.y-4),1);
assert.deepEqual(plain(get(world,'busy').position),{x:20,y:12},'other NPCs continue while the seeker interacts');
assert.equal(W.getDialogue(W.deserializeMap(initial),'player'),null);
const pending=W.serializeMap(world);world=W.deserializeMap(pending);
assert.equal(W.getDialogue(world,'player').entry.id,'hello','a line with no decisions also persists');
assert.equal(W.serializeMap(W.talk(world,'seeker','player').world),W.serializeMap(world),'repeated talk resumes without re-recording');
world=W.continueDialogue(world,'seeker','player','hello').world;
assert.equal(W.getDialogue(world,'player').entry.id,'question');assert.throws(()=>W.continueDialogue(world,'seeker','player','hello'));
assert.throws(()=>W.continueDialogue(world,'seeker','player','question'),'a decision cannot be skipped');
world=W.chooseDialogue(world,'seeker','player','question','yes').world;
assert.equal(W.getDialogue(world,'player').entry.id,'thanks');assert.equal(get(world,'seeker').stats.happiness,24);
assert.equal(W.getDialogue(world,'player').relation.affinity,3);assert.throws(()=>W.chooseDialogue(world,'seeker','player','question','yes'));
world=W.advanceTick(world);assert.equal(W.getDialogue(world,'player').entry.id,'thanks','legacy autoClose waits for acknowledgement');
assert.equal(get(world,'seeker').runtime.waitTicks,2);
world=W.deserializeMap(W.serializeMap(world));world=W.continueDialogue(world,'seeker','player','thanks').world;
assert.equal(W.getDialogue(world,'player'),null);assert.equal(get(world,'seeker').objective,null);
world=W.advanceTick(world);assert.equal(get(world,'seeker').runtime.waitTicks,3,'resume the original itinerary');
assert.throws(()=>W.continueDialogue(world,'seeker','player','thanks'));
// A user can initiate a conversation without waiting for any tick.
let manual=add(base,'neighbor',{x:3,y:4});
assert.equal(W.getDialogue(manual,'player'),null);assert.equal(W.interactionTarget(manual,'player').id,'neighbor');
manual=W.talk(manual,'neighbor','player').world;assert.equal(manual.simulation.tick,0);
manual=W.endDialogue(manual,'neighbor','player','hello');assert.equal(get(manual,'neighbor').objective,null);
// A player's movement into range activates the NPC's objective immediately, even paused.
let approach=add(base,'neighbor',{x:4,y:4},{objective:{type:'user',id:'player'}});
const step=W.movePlayer(approach,'east');assert.equal(step.moved,true);assert.equal(step.world.simulation.tick,0);assert.equal(W.getDialogue(step.world,'player').entry.id,'hello');
// Neighbors with no matching story still have an explicit, dismissible conversation.
let silent=add(base,'quiet',{x:3,y:4},{storyId:null});silent=W.talk(silent,'quiet','player').world;
assert.equal(W.getDialogue(silent,'player').entry,null);assert.equal(W.getDialogue(W.deserializeMap(W.serializeMap(silent)),'player').relation.activeDialogue.entryId,null);
silent=W.continueDialogue(silent,'quiet','player',null).world;assert.equal(get(silent,'quiet').objective,null);
// Only the addressed user owns this conversation. A remote user's scene is independent.
let remote=W.validateMap({...base,simulation:{...base.simulation,users:[{id:'guest',position:{x:9,y:10}}]}});
remote=add(remote,'guest-seeker',{x:10,y:10});remote=W.setNpcObjective(remote,'guest-seeker',{type:'user',id:'guest'});
assert.equal(W.getDialogue(remote,'guest').entry.id,'hello');assert.equal(W.getDialogue(remote,'player'),null);
assert.throws(()=>W.continueDialogue(remote,'guest-seeker','player','hello'));
// Two encounters wait their turn; a new NPC never replaces an active dialogue.
let queue=add(base,'first',{x:3,y:4},{objective:{type:'user',id:'player'}});queue=add(queue,'second',{x:2,y:3},{objective:{type:'user',id:'player'}});
queue=W.advanceTick(queue);assert.equal(W.getDialogue(queue,'player').npc.id,'first');assert.equal(get(queue,'second').runtime.interactionPaused,true);
assert.throws(()=>W.talk(queue,'second','player'));
queue=W.endDialogue(queue,'first','player','hello');queue=W.advanceTick(queue);assert.equal(W.getDialogue(queue,'player').npc.id,'second');
// Blocked pursuit retries without consuming its original wait action.
let blocked=add(base,'blocked',{x:8,y:4},{objective:{type:'user',id:'player'}});
const wall=[...blocked.tiles];for(let y=0;y<18;y++)wall[y*24+5]='rock';blocked=W.validateMap({...blocked,tiles:wall});blocked=W.advanceTick(blocked);
assert.deepEqual(plain(get(blocked,'blocked').position),{x:8,y:4});assert.equal(get(blocked,'blocked').runtime.status,'blocked');assert.equal(get(blocked,'blocked').runtime.waitTicks,2);
// Invalid sequential destinations are rejected before a template can replace valid data.
assert.throws(()=>W.replaceStoryTemplates(base,[{...story,story:[{id:'bad',trigger:{},text:'x',next:'missing'}]}]));
assert.throws(()=>W.replaceStoryTemplates(base,[{...story,story:[{id:'bad',trigger:{},text:'x',next:'bad',choices:[{id:'x',text:'x',effects:{},next:null}]}]}]));
console.log('Interacciones sin vista: búsqueda con obstáculos, activación automática/manual, turnos, líneas Continuar/Terminar, respuestas, persistencia, usuarios aislados, silencio y reanudación del itinerario: correcto.');
