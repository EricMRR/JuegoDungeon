// node tests/architecture-v003.test.cjs — boundaries, parity and cross-version persistence.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function load(version){
 const entry=path.join(root,`index-${version}.html`),html=fs.readFileSync(entry,'utf8'),ctx=vm.createContext({});
 const files=[];
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  const src=m[1].match(/\bsrc="([^"]+)"/)?.[1],id=m[1].match(/\bid="([^"]+)"/)?.[1];
  if(id==='terrain-ui'||src?.includes('/presentation/'))continue;
  const file=src?path.resolve(root,src):`${entry}#${id}`,code=src?fs.readFileSync(file,'utf8'):m[2];
  vm.runInContext(code,ctx,{filename:file});if(src)files.push({src,code});
 }
 return {ctx,html,files,W:ctx.WorldCore};
}
const before=load('0.0.2'),after=load('0.0.3'),A=before.W,B=after.W,plain=x=>JSON.parse(JSON.stringify(x));
assert(!/<style\b|\bstyle=/.test(after.html));assert(!/<script\b[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/.test(after.html.replace(/<script\b[^>]*src="[^"]+"[^>]*><\/script>/g,'')));
assert.match(after.html,/<title>Juego — 0\.0\.3<\/title>/);
for(const file of after.files)assert(!/\bdocument\.|\bwindow\.|\blocalStorage\b|\bsetInterval\(/.test(file.code),`${file.src} is headless`);
for(const file of after.files.filter(f=>f.src.includes('/simulation/')))assert(!/WorldInitialization|TerrainGeneration|NpcFactory|ExtraPreparation/.test(file.code),`${file.src} cannot initialize a game`);
for(const file of after.files.filter(f=>f.src.includes('/stories/templates/')))assert(!/\bfunction\b|=>/.test(file.code),'templates contain data, not executors');
assert.deepEqual(plain(after.ctx.StoryCore.validateTemplates()),plain(before.ctx.StoryCore.validateTemplates()));
assert.deepEqual(plain(after.ctx.StoryCore.listExtraTemplates()),plain(before.ctx.StoryCore.listExtraTemplates()));
for(const extra of before.ctx.StoryCore.listExtraTemplates())assert.deepEqual(plain(after.ctx.StoryCore.getExtraDefinition(extra.id)),plain(before.ctx.StoryCore.getExtraDefinition(extra.id)));
const options={id:'parity',name:'Paridad',seed:'split-game',width:24,height:18,createdAt:'2026-12-01T00:00:00Z'};
let a=A.generateMap(options),b=B.generateMap(options);
const equal=label=>assert.equal(B.serializeMap(b),A.serializeMap(a),label);
equal('initial generation is identical');
for(const id of ['barista-lumbre','encuadernador-cartas']){a=A.loadExtraTemplate(a,id);b=B.loadExtraTemplate(b,id);equal('extra '+id);}
for(const [id,name,storyId] of [['v','Vera','barista-lumbre'],['e','Elías','encuadernador-cartas'],['g','Guardián','guardian-del-umbral']]){
 a=A.createNpcFromTemplate(a,{id,name,storyId});b=B.createNpcFromTemplate(b,{id,name,storyId});equal('create '+name);
}
for(let i=0;i<100;i++){
 a=A.advanceTick(a);b=B.advanceTick(b);equal('tick '+i);
 if(i%9===0){for(const direction of ['east','south','west','north']){a=A.movePlayer(a,direction).world;b=B.movePlayer(b,direction).world;equal('move '+direction);}}
}
assert.equal(B.serializeMap(B.deserializeMap(A.serializeMap(a))),A.serializeMap(a),'0.0.2 save loads in 0.0.3');
assert.equal(A.serializeMap(A.deserializeMap(B.serializeMap(b))),B.serializeMap(b),'0.0.3 retains the data contract');
// A current NPC/editor command without mapPoints still receives initialization defaults.
const legacy=plain(a);delete legacy.simulation.contentVersion;
for(const npc of legacy.simulation.npcs)if(npc.storyId==='guardian-del-umbral')delete npc.mapPoints;
a=A.validateMap(legacy);b=B.validateMap(legacy);equal('legacy migration and missing route points');
// Raw terrain (before players, templates and landmarks existed) also initializes identically.
const raw=plain(before.ctx.TerrainCore.generateMap(options));a=A.validateMap(raw);b=B.validateMap(raw);equal('terrain-only saves migrate');
// All generation APIs are disabled here. Advancing an existing game must still work.
const blocked=()=>{throw new Error('Generation called during tick');};
a=A.generateMap(options);b=B.generateMap(options);
a=A.createNpcFromTemplate(a,{id:'live',name:'Live',storyId:'cartografa'});b=B.createNpcFromTemplate(b,{id:'live',name:'Live',storyId:'cartografa'});
const originals=Object.fromEntries(['TerrainGeneration','WorldInitialization','NpcFactory','ExtraPreparation'].map(key=>[key,after.ctx[key]]));
for(const key of Object.keys(originals))after.ctx[key]=Object.freeze(Object.fromEntries(Object.keys(after.ctx[key]).map(name=>[name,blocked])));
for(let i=0;i<25;i++){a=A.advanceTick(a);b=B.advanceTick(b);assert.deepEqual(plain(b),plain(a),'tick remains independent of all generation entry points');}
// Renderers can switch views without mutating a world, scheduling a tick or creating a place.
const elements=new Map();const element=id=>({id,value:id==='view'?'tiles':'',checked:true,hidden:false,textContent:'',setAttribute(){},getContext(){return {fillRect(){},set fillStyle(v){}};}});
after.ctx.document={getElementById:id=>{if(!elements.has(id))elements.set(id,element(id));return elements.get(id);}};
vm.runInContext(fs.readFileSync(path.join(root,'src/0.0.3/presentation/map-renderer.js'),'utf8'),after.ctx);
const snapshot=JSON.stringify(b);
for(const view of ['tiles','text','none']){after.ctx.document.getElementById('view').value=view;after.ctx.MapRenderer.renderMap(b);assert.equal(JSON.stringify(b),snapshot);}
for(const [key,value] of Object.entries(originals))after.ctx[key]=value;
for(let i=0;i<25;i++){
 const opts={...options,seed:'split-'+i,width:i%2?24:64,height:i%2?18:40};
 assert.equal(A.serializeMap(A.generateMap(opts)),B.serializeMap(after.ctx.WorldCore.generateMap(opts)));
}
console.log('0.0.3: archivos sin lógica inline, plantillas individuales, dominio sin DOM, tick sin generación, paridad con 0.0.2, guardados cruzados, migración y renderizado sin mutaciones: correcto.');
