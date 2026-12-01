// node tests/cafe-ui.test.cjs — UI commands with a minimal DOM adapter.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index-0.0.2.html'),'utf8');
function start(data=new Map(), blocked=false) {
  const elements=new Map();
  function element(id) {
    return {id,value:'',disabled:false,hidden:false,textContent:'',files:[],options:[],children:[],events:{},classList:{toggle(){}},
      addEventListener(name,fn){this.events[name]=fn;},setAttribute(){},replaceChildren(...options){this.options=options;this.children=[...options];this.value='';},add(option){this.options.push(option);},
      focus(){},append(...children){this.children.push(...children);},click(){return this.events.click?.({preventDefault(){}});},remove(){},checked:false,getContext(){return {fillRect(){},set fillStyle(value){}};}};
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
 assert.equal(vera.objective,null);assert.equal(r('dialogue-choices').children.length,0);assert.match(r('dialogue-output').textContent,/sitio propio/);
 await reloaded.fire('talk');assert.equal(r('dialogue-choices').children.length,0);assert.match(r('dialogue-output').textContent,/Nos vemos mañana/);
 console.log('Café UI: coordenadas y creación persistente, marcha sin vista, reloj, decisiones y efectos, rechazo de doble clic, foco estable, recarga de escena y fin de interacción: correcto.');
})().catch(error=>{console.error(error);process.exitCode=1;});
