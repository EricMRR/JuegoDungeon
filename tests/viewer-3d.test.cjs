// node tests/viewer-3d.test.cjs — an observer cannot run or save the simulation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),entry=fs.readFileSync(path.join(root,'index-3d-0.0.3.html'),'utf8');
const sources=[...entry.matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
function mockGl(){
 const calls={uploads:0,draws:0};let id=0;
 const gl={calls,VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,DYNAMIC_DRAW:7,COLOR_BUFFER_BIT:8,DEPTH_BUFFER_BIT:16,DEPTH_TEST:17,FLOAT:18,TRIANGLES:19,
 createShader:()=>++id,shaderSource(){},compileShader(){},getShaderParameter:()=>true,createProgram:()=>++id,attachShader(){},linkProgram(){},deleteShader(){},getProgramParameter:()=>true,getAttribLocation:()=>++id,getUniformLocation:()=>++id,createBuffer:()=>++id,bindBuffer(){},bufferData(type,data){assert(data.length%6===0);calls.uploads++;},viewport(){},clearColor(){},clear(){},enable(){},useProgram(){},uniformMatrix4fv(loc,transpose,data){assert.equal(data.length,16);assert([...data].every(Number.isFinite));},enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays(type,start,count){assert(count>0);calls.draws++;},deleteBuffer(){},deleteProgram(){}};
 return gl;
}
function start(initial,webgl=true){
 const storage=new Map();if(initial!==undefined)storage.set('juego.terrain.v1',typeof initial==='string'?initial:JSON.stringify(initial));
 let writes=0,gl=mockGl();const elements=new Map(),events=new Map(),frames=[];
 function element(id){return {id,value:'',textContent:'',hidden:false,disabled:false,checked:id==='show-npcs'||id==='show-names',children:[],options:[],events:{},style:{},classList:{toggle(){}},addEventListener(n,f){this.events[n]=f;},replaceChildren(...children){this.children=children;this.options=children;},add(option){this.options.push(option);},append(child){this.children.push(child);},getBoundingClientRect(){return {width:900,height:600};},getContext(){return webgl?gl:null;},setPointerCapture(){}};}
 for(const m of entry.matchAll(/\bid="([^"]+)"/g))elements.set(m[1],element(m[1]));
 const context=vm.createContext({Float32Array,document:{getElementById:id=>elements.get(id),createElement:()=>element('label')},localStorage:{getItem:k=>storage.get(k)??null,setItem(){writes++;throw Error('Observer wrote storage');},removeItem(){writes++;throw Error('Observer removed storage');}},Option:class{constructor(text,value){this.text=text;this.value=value;}},addEventListener:(name,fn)=>events.set(name,fn),requestAnimationFrame:fn=>frames.push(fn),devicePixelRatio:1});
 for(const src of sources)vm.runInContext(fs.readFileSync(path.join(root,src),'utf8'),context,{filename:src});
 function flush(){while(frames.length)frames.shift()();}
 const fire=(id,event='click',details={})=>elements.get(id).events[event]?.({preventDefault(){},...details});
 return {context,elements,storage,events,flush,fire,gl,writes:()=>writes};
}
const empty=start();empty.flush();assert.equal(empty.elements.get('scene').hidden,true);assert.equal(empty.writes(),0);
const W=empty.context.WorldCore;
let world=W.loadExtraTemplate(W.generateMap({id:'3d',name:'Mundo espejo',seed:'mirror',width:24,height:18,createdAt:'2026-12-01T00:00:00Z'}),'barista-lumbre');
world=W.createNpcFromTemplate(world,{id:'vera',name:'Vera',storyId:'barista-lumbre'});
const state={formatVersion:1,currentMap:world,maps:[world]},before=JSON.stringify(state),viewer=start(state);viewer.flush();
assert.equal(viewer.elements.get('world-name').textContent,'Mundo espejo');assert.equal(viewer.elements.get('tick-label').textContent,'Tick 0');assert.match(viewer.elements.get('templates').textContent,/Barista/);assert.match(viewer.elements.get('npc-summary').textContent,/Vera/);
assert.equal(viewer.writes(),0);assert.equal(viewer.storage.get('juego.terrain.v1'),before);assert(viewer.gl.calls.draws>=2);
const scene=viewer.context.WorldScene3D,vertices=scene.terrain(world),actors=scene.actors(world);
assert.doesNotThrow(()=>scene.terrain({...world,simulation:{...world.simulation,objects:[{id:'odd',name:'Otro',kind:'constructor',position:world.simulation.player.position}]}}));
assert(vertices.length>0&&vertices.length%6===0);assert([...vertices].every(Number.isFinite));assert.equal(actors.length,2*4*36*6,'one player and one NPC use the same actor shape');
assert.equal(scene.actors(world,{showNpcs:false}).length,4*36*6);assert.equal(JSON.stringify(state),before,'geometry cannot mutate the world');
const camera=viewer.context.WorldCamera3D.create(world),matrix=viewer.context.WorldCamera3D.matrix(camera,1.5);assert([...matrix].every(Number.isFinite));assert(viewer.context.WorldCamera3D.project({x:world.width/2,y:world.height/2},matrix,900,600));
const oldCamera=JSON.stringify(camera);viewer.context.WorldCamera3D.orbit(camera,50,10000);viewer.context.WorldCamera3D.zoom(camera,-100000);assert(camera.pitch<=1.48&&camera.distance>=3);assert.notEqual(JSON.stringify(camera),oldCamera);
for(const id of ['frame-world','focus-player','focus-npc','zoom-in','zoom-out','rotate-left','rotate-right'])viewer.fire(id);viewer.flush();assert.equal(viewer.storage.get('juego.terrain.v1'),before);
const uploadCount=viewer.gl.calls.uploads;viewer.fire('rotate-left');viewer.flush();assert.equal(viewer.gl.calls.uploads,uploadCount,'moving a camera reuses GPU geometry');
// The only source of a new tick is the superior view writing a new snapshot.
const advanced=W.advanceTick(world);viewer.storage.set('juego.terrain.v1',JSON.stringify({...state,currentMap:advanced}));viewer.events.get('storage')({key:'juego.terrain.v1'});viewer.flush();assert.equal(viewer.elements.get('tick-label').textContent,'Tick 1');assert.equal(viewer.writes(),0);
viewer.context.WorldCore={advanceTick(){throw Error('Observer ran a tick');}};
viewer.fire('zoom-in');viewer.fire('refresh');viewer.flush();assert.equal(viewer.writes(),0);
// A corrupt save cannot destroy the last good scene or write a replacement.
viewer.storage.set('juego.terrain.v1','invalid');viewer.events.get('storage')({key:'juego.terrain.v1'});assert.match(viewer.elements.get('sync-status').textContent,/último estado/);assert.equal(viewer.elements.get('world-name').textContent,'Mundo espejo');assert.equal(viewer.storage.get('juego.terrain.v1'),'invalid');
viewer.storage.delete('juego.terrain.v1');viewer.events.get('storage')({key:null});assert.equal(viewer.elements.get('scene').hidden,true);
const unavailable=start(state,false);unavailable.flush();assert.equal(unavailable.elements.get('gpu-error').hidden,false);assert.match(unavailable.elements.get('gpu-error').textContent,/WebGL/);assert.equal(unavailable.writes(),0);
for(const file of ['scene.js','camera.js','renderer.js','app.js']){
 const code=fs.readFileSync(path.join(root,'src/0.0.3/presentation/3d',file),'utf8');assert(!/\.advanceTick\(|\.save\(|\.setItem\(|\.removeItem\(/.test(code),`${file} is read-only`);
}
console.log('Espejo 3D: geometría y cámara puras, GPU reutilizada, mundo/plantillas del storage, sincronización externa, cero escrituras/ticks y errores sin destruir datos: correcto.');
