// node tests/cafe-ui.test.cjs — UI commands with a minimal DOM adapter.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8');
function start(data=new Map(), blocked=false) {
  const elements=new Map();
  function element(id) {
    return {id,value:'',disabled:false,hidden:false,textContent:'',files:[],options:[],children:[],events:{},classList:{toggle(){}},
      addEventListener(name,fn){this.events[name]=fn;},setAttribute(){},replaceChildren(...options){this.options=options;this.children=[...options];this.value='';},add(option){this.options.push(option);},
      focus(){document.activeElement=this;},append(...children){this.children.push(...children);},click(){return this.events.click?.({preventDefault(){}});},remove(){},checked:false,getContext(){return {fillRect(){},set fillStyle(value){}};}};
  }
  for(const match of html.matchAll(/\bid="([^"]+)"/g)) elements.set(match[1],element(match[1]));
  for(const match of html.matchAll(/<(?:input|select|button)\b([^>]*)>/g)) { const id = match[1].match(/\bid="([^"]+)"/); if (id && /\bdisabled\b/.test(match[1])) elements.get(id[1]).disabled = true; }
  for(const [id,value] of [['width','64'],['height','40'],['name','Terreno 01'],['view','tiles']]) elements.get(id).value=value;
  const storage={getItem:key=>{if(blocked)throw Error('blocked');return data.get(key)??null;},setItem:(key,value)=>{if(blocked)throw Error('blocked');data.set(key,value);}};
  const documentEvents={};
  const document={addEventListener:(event,handler)=>documentEvents[event]=handler,getElementById:id=>elements.get(id),createElement:()=>element('link'),body:element('body')};
  const timers=new Map();let timerId=0;
  const context=vm.createContext({document,localStorage:storage,setInterval:fn=>{timers.set(++timerId,fn);return timerId;},clearInterval:id=>timers.delete(id),Option:class {constructor(text,value){this.text=text;this.value=value;}},Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout:fn=>fn()});
  for(const match of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))vm.runInContext(match[1],context);
  const fire=async(id,event='click')=>elements.get(id).events[event]({preventDefault(){}});
  return {context,elements,fire,data,timers,documentEvents,state:()=>JSON.parse(data.get('juego.terrain.v1'))};
}
(async()=>{
 const ui=start(),e=id=>ui.elements.get(id),getNpc=()=>ui.state().currentMap.simulation.npcs.find(n=>n.id==='vera-lumbre');
 assert.equal(e('setup-cafe').disabled,true);
 await ui.fire('generate-form','submit');
 assert.equal(e('setup-cafe').disabled,false);
 // Invalid custom coordinates leave the world untouched.
 const initial=ui.state().currentMap;e('cafe-x').value='0';await ui.fire('setup-cafe');
 assert.match(e('status').textContent,/ambas coordenadas/);assert.deepEqual(ui.state().currentMap,initial);
 e('cafe-y').value='0';await ui.fire('setup-cafe');assert.match(e('status').textContent,/suelo libre/);assert.deepEqual(ui.state().currentMap,initial);
 e('cafe-x').value=e('cafe-y').value='';await ui.fire('setup-cafe');
 const scene=ui.state().currentMap,place=scene.simulation.objects.find(o=>o.id==='cafe-lumbre');
 assert.equal(scene.simulation.npcs.length,1);assert.equal(e('objective-npc').value,'vera-lumbre');
 assert.equal(e('setup-cafe').disabled,true);assert.equal(e('cafe-x').disabled,true);
 assert.match(e('cafe-status').textContent,new RegExp(`\\(${place.position.x}, ${place.position.y}\\)`));
 // Hidden representation still advances her autonomous trip to work.
 e('view').value='none';await ui.fire('view','change');
 for(let i=0;i<25 && JSON.stringify(getNpc().position)!==JSON.stringify(place.position);i++)await ui.fire('step');
 assert.deepEqual(getNpc().position,place.position);assert.notEqual(e('world-clock').textContent,'Día 1 · 08:00');
 const tick=ui.state().currentMap.simulation.tick;await ui.fire('step-hour');assert.equal(ui.state().currentMap.simulation.tick,tick+6);
 // Move the local user to an adjacent unoccupied cell as a test fixture, then import via UI.
 const neighbors=[{x:place.position.x+1,y:place.position.y},{x:place.position.x-1,y:place.position.y},{x:place.position.x,y:place.position.y+1},{x:place.position.x,y:place.position.y-1}];
 const close=neighbors.find(p=>scene.tiles[p.y*scene.width+p.x]==='floor');assert(close);
 const fixture=ui.state().currentMap;fixture.simulation.player.position=close;
 e('file').files=[{size:JSON.stringify(fixture).length,text:async()=>JSON.stringify(fixture)}];await ui.fire('file','change');
 e('objective-npc').value='vera-lumbre';await ui.fire('objective-npc','change');
 assert.equal(e('talk').disabled,false);await ui.fire('talk');
 assert.equal(e('dialogue-speaker').textContent,'Vera');assert.match(e('dialogue-output').textContent,/delantal verde/);
 assert.equal(e('dialogue-choices').children.length,3);
 const oldButton=e('dialogue-choices').children[0];assert.equal(oldButton.disabled,false);await oldButton.click();
 assert.match(e('dialogue-output').textContent,/afloja los hombros/);assert.equal(e('dialogue-choices').children.length,2);
 assert.equal(getNpc().stats.happiness,59);assert.equal(getNpc().relations[0].affinity,9);
 const beforeDuplicate=ui.state().currentMap;await oldButton.click();assert.match(e('status').textContent,/ya no está activa/);assert.deepEqual(ui.state().currentMap,beforeDuplicate);
 // A tick redraw keeps the same choice buttons, so focus and handlers survive.
 const pendingButton=e('dialogue-choices').children[0];await ui.fire('step');assert.equal(e('dialogue-choices').children[0],pendingButton);
 const reloaded=start(ui.data),r=id=>reloaded.elements.get(id);
 assert.equal(reloaded.timers.size,0);assert.equal(r('dialogue-choices').children.length,2);
 assert.equal(r('cafe-x').value,place.position.x);assert.match(r('dialogue-output').textContent,/afloja los hombros/);
 await r('dialogue-choices').children[0].click();
 const vera=reloaded.state().currentMap.simulation.npcs[0];
 assert.equal(vera.stats.happiness,65);assert.equal(vera.relations[0].affinity,15);assert.equal(vera.relations[0].decisions.length,2);
 assert.notEqual(vera.objective,null);assert.equal(r('dialogue-choices').children[0].textContent,'Terminar');
 await r('dialogue-choices').children[0].click();assert.equal(reloaded.state().currentMap.simulation.npcs[0].objective,null);assert.equal(r('dialogue-choices').children.length,0);assert.match(r('dialogue-output').textContent,/sitio propio/);
 await reloaded.fire('talk');assert.equal(r('dialogue-choices').children[0].textContent,'Terminar');assert.match(r('dialogue-output').textContent,/Nos vemos mañana/);
 // A dedicated scene exercises gameplay keys and automatic encounters independently of the inspector.
 const keyboardTerrain={formatVersion:1,id:'keyboard',name:'Keys',seed:'keys',generator:'manual',createdAt:'2026-12-01T00:00:00Z',width:24,height:18,tiles:Array(24*18).fill('rock')};
 for(let y=1;y<17;y++)for(let x=1;x<23;x++)keyboardTerrain.tiles[y*24+x]='floor';
 const keyStory={id:'keys',name:'Keys',story:[{id:'intro',trigger:{},text:'Hola, viajero.',next:'ask'},{id:'ask',entryPoint:false,trigger:{},text:'¿Quieres escuchar?',choices:[{id:'yes',text:'Sí, cuéntame.',effects:{relationship:{affinity:4}},next:'end'},{id:'no',text:'Ahora no.',effects:{},next:null}]},{id:'end',entryPoint:false,trigger:{},text:'Gracias por escuchar.',autoClose:true}],states:[]};
 const keyWorld=ui.context.WorldCore.validateMap({...keyboardTerrain,simulation:{formatVersion:1,tick:0,player:{id:'player',name:'P',position:{x:2,y:2}},npcs:[{id:'background',name:'Ocupado',storyId:null,position:{x:13,y:10},itinerary:[{type:'moveTo',target:{x:20,y:10}}]},{id:'greeter',name:'Saludador',storyId:'keys',position:{x:3,y:2},itinerary:[]}],storyTemplates:[keyStory]}});
 const startWorld=world=>start(new Map([['juego.terrain.v1',JSON.stringify({formatVersion:1,currentMap:world,maps:[]})]]));
 const keys=startWorld(keyWorld),ke=id=>keys.elements.get(id);
 const press=(client,key,options={})=>{let prevented=false;const event={key,target:{closest:()=>null},preventDefault(){prevented=true;},...options};client.documentEvents.keydown(event);return prevented;};
 assert.equal(ke('objective-npc').value,'background','inspector selection is unrelated to gameplay');
 assert.equal(ke('conversation-panel').hidden,true);
 assert.match(ke('interaction-hint').textContent,/Saludador/);
 const inputTarget={closest:selector=>selector.includes('input')?{}:null};
 press(keys,'e',{target:inputTarget});assert.equal(ke('conversation-panel').hidden,true);
 assert.equal(press(keys,' ',{target:{closest:selector=>selector.includes('button')?{}:null}}),false,'space on a native button remains native');
 press(keys,'e',{repeat:true});press(keys,'e',{ctrlKey:true});assert.equal(ke('conversation-panel').hidden,true);
 assert.equal(press(keys,'E'),true);assert.equal(ke('conversation-panel').hidden,false);assert.equal(ke('conversation-speaker').textContent,'Saludador');
 assert.equal(ke('conversation-actions').children[0].textContent,'Continuar');
 const still=keys.state().currentMap.simulation.player.position;press(keys,'ArrowDown');await keys.fire('player-south');assert.deepEqual(keys.state().currentMap.simulation.player.position,still);
 const lineButton=ke('conversation-actions').children[0];press(keys,'e',{repeat:true});assert.equal(ke('conversation-actions').children[0],lineButton);
 assert.equal(press(keys,' '),true);assert.equal(ke('conversation-actions').children.length,2);
 const choices=ke('conversation-actions').children;
 press(keys,'e');assert.equal(ke('conversation-actions').children[0],choices[0],'E does not pick a branch');
 const firstFocused=keys.context.document.activeElement;assert.equal(firstFocused,choices[0]);
 press(keys,'Tab');assert.equal(keys.context.document.activeElement,choices[1]);press(keys,'Tab',{shiftKey:true});assert.equal(keys.context.document.activeElement,choices[0]);
 ke('view').value='none';await keys.fire('view','change');await keys.fire('step');
 assert.equal(ke('conversation-actions').children[0],choices[0]);assert.equal(keys.context.document.activeElement,choices[0]);
 assert.equal(keys.state().currentMap.simulation.npcs[0].position.x,14,'other NPCs keep moving with the overlay open and no map representation');
 await choices[0].click();assert.equal(ke('conversation-actions').children[0].textContent,'Terminar');assert.equal(ke('conversation-panel').hidden,false);
 const restoredKeys=start(keys.data),rk=id=>restoredKeys.elements.get(id);
 assert.equal(rk('conversation-speaker').textContent,'Saludador');assert.match(rk('conversation-text').textContent,/Gracias/);assert.equal(rk('conversation-actions').children[0].textContent,'Terminar');
 press(restoredKeys,'e');assert.equal(rk('conversation-panel').hidden,true);assert.equal(restoredKeys.context.document.activeElement,rk('viewport'));
 // Space can initiate too, and Escape explicitly releases a conversation with choices.
 press(restoredKeys,' ');assert.equal(rk('conversation-panel').hidden,false);press(restoredKeys,'e');
 assert.equal(rk('conversation-actions').children.length,2);press(restoredKeys,'Escape');assert.equal(rk('conversation-panel').hidden,true);
 assert.equal(restoredKeys.state().currentMap.simulation.npcs[1].objective,null);
 // Automatic arrival opens the correct NPC without clicking Talk or choosing it in the inspector.
 const seeking=JSON.parse(JSON.stringify(keyWorld));seeking.simulation.npcs[1].position={x:6,y:2};seeking.simulation.npcs[1].objective={type:'user',id:'player'};
 const auto=startWorld(seeking);assert.equal(auto.elements.get('conversation-panel').hidden,true);
 for(let i=0;i<5 && auto.elements.get('conversation-panel').hidden;i++)await auto.fire('step');
 assert.equal(auto.elements.get('conversation-panel').hidden,false);assert.equal(auto.elements.get('conversation-speaker').textContent,'Saludador');assert.equal(auto.elements.get('objective-npc').value,'background');
 console.log('Interacción UI: E/espacio, controles nativos y edición, llegada automática, diálogo sobre el juego, navegación con Tab, pulsación repetida, Continuar/Terminar, Escape, recarga, foco estable y mundo en marcha: correcto.');
 console.log('Café UI: coordenadas y creación persistente, marcha sin vista, reloj, decisiones y efectos, rechazo de doble clic, foco estable, recarga de escena y fin de interacción: correcto.');
})().catch(error=>{console.error(error);process.exitCode=1;});
