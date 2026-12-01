// Espejo de solo lectura: observa almacenamiento y cámara; no escribe ni ejecuta simulación.
(() => {
  'use strict';
  const $=id=>document.getElementById(id),key=globalThis.TerrainPersistence.STORAGE_KEY;
  let repository=null,world=null,renderer=null,lastRaw,queued=false,drag=null,npcOptions='';
  const setStatus=(text,error=false)=>{$('sync-status').textContent=text;$('sync-status').classList.toggle('error',error);};
  function renderLabels(transform){
    const container=$('scene-labels');container.replaceChildren();
    if(!$('show-names').checked||!world)return;
    const rect=$('scene').getBoundingClientRect();
    const actors=[...(world.simulation.player?[{...world.simulation.player,isPlayer:true}]:[]),...world.simulation.users,...($('show-npcs').checked?world.simulation.npcs:[])];
    for(const actor of actors){
      const position=globalThis.WorldCamera3D.project(actor.position,transform,rect.width,rect.height);if(!position)continue;
      const label=document.createElement('span');label.className='actor-label'+(actor.isPlayer?' player':'')+(actor.id===$('selected-npc').value?' selected':'');label.textContent=actor.name;label.style.left=position.x+'px';label.style.top=position.y+'px';container.append(label);
    }
  }
  function draw(){
    queued=false;if(!world)return;
    try {
      if(!renderer)renderer=new globalThis.WorldRenderer3D($('scene'));
      const transform=renderer.draw(world,{showNpcs:$('show-npcs').checked,pixelRatio:globalThis.devicePixelRatio||1});
      $('gpu-error').hidden=true;renderLabels(transform);
    } catch(error){$('gpu-error').textContent=error.message;$('gpu-error').hidden=false;$('scene-labels').replaceChildren();}
  }
  function scheduleDraw(){if(queued||!world)return;queued=true;(globalThis.requestAnimationFrame??(fn=>setTimeout(fn,0)))(draw);}
  function renderInspector(){
    const npc=world?.simulation.npcs.find(npc=>npc.id===$('selected-npc').value);
    $('focus-npc').disabled=!npc;
    if(!npc){$('npc-summary').textContent='Sin personaje seleccionado.';return;}
    const template=world.simulation.storyTemplates.find(t=>t.id===npc.storyId);
    const state=npc.runtime.storyState?.templateId===template?.id?template?.states.find(s=>s.id===npc.runtime.storyState.stateId):null;
    $('npc-summary').textContent=[npc.name,`Posición: (${npc.position.x}, ${npc.position.y})`,`Plantilla: ${template?.name??'Sin historia'}`,`Estado: ${state?.name??npc.runtime.status}`,npc.runtime.interactionPaused?'En conversación':'',...Object.entries(npc.stats).map(([name,value])=>`${name}: ${value}`),...npc.relations.map(relation=>`Afinidad con ${relation.userId}: ${relation.affinity}`)].filter(Boolean).join('\n');
  }
  function renderMetadata(){
    const present=Boolean(world);$('scene').hidden=!present;$('empty-scene').hidden=present;
    for(const id of ['frame-world','zoom-in','zoom-out','rotate-left','rotate-right'])$(id).disabled=!present;
    $('focus-player').disabled=!world?.simulation.player;
    const signature=JSON.stringify([world?.id,world?.simulation.npcs.map(n=>[n.id,n.name])]);
    if(signature!==npcOptions){
      const selected=$('selected-npc').value;$('selected-npc').replaceChildren();
      for(const npc of world?.simulation.npcs??[])$('selected-npc').add(new Option(npc.name,npc.id));
      if(!world?.simulation.npcs.length)$('selected-npc').add(new Option('Sin NPC',''));
      $('selected-npc').value=world?.simulation.npcs.some(n=>n.id===selected)?selected:(world?.simulation.npcs[0]?.id??'');
      npcOptions=signature;
    }
    if(!world){$('world-name').textContent='Sin mundo activo';$('world-meta').textContent='Abre la vista superior y genera o carga una partida.';$('world-clock').textContent='—';$('tick-label').textContent='Sin ticks recibidos.';$('places').textContent='Sin lugares.';$('templates').textContent='Sin plantillas.';$('scene-labels').replaceChildren();$('gpu-error').hidden=true;renderInspector();return;}
    const clock=globalThis.ClockCore.clockAt(world.simulation);
    $('world-name').textContent=world.name;$('world-meta').textContent=`${world.width} × ${world.height} · ${world.simulation.npcs.length} NPC · Semilla: ${world.seed}`;
    $('world-clock').textContent=`Día ${clock.day} · ${String(clock.hour).padStart(2,'0')}:${String(clock.minute).padStart(2,'0')}`;$('tick-label').textContent=`Tick ${world.simulation.tick}`;
    $('places').textContent=world.simulation.objects.map(o=>`${o.name} · (${o.position.x}, ${o.position.y})`).join('\n')||'Sin lugares.';
    $('templates').textContent=world.simulation.storyTemplates.map(t=>`${t.name} · ${t.story.length} entradas`).join('\n')||'Sin plantillas.';
    renderInspector();scheduleDraw();
  }
  function readSnapshot(force=false){
    try {
      if(!repository)repository=new globalThis.TerrainPersistence.TerrainRepository(globalThis.localStorage);
      const raw=globalThis.localStorage.getItem(key);if(!force&&raw===lastRaw)return;
      const state=repository.load();world=state.currentMap;lastRaw=raw;renderMetadata();
      setStatus(world?'Sincronizado con el mundo guardado. Esperando cambios de la vista superior.':'No hay partida activa guardada.');
    }catch(error){setStatus(`No se pudo leer el guardado. ${world?'Se conserva el último estado visible. ':''}${error.message}`,true);}
  }
  function changeCamera(action){if(!world)return;if(!renderer){draw();if(!renderer)return;}action(renderer);scheduleDraw();}
  $('frame-world').addEventListener('click',()=>changeCamera(r=>r.frame(world)));
  $('focus-player').addEventListener('click',()=>changeCamera(r=>{if(world.simulation.player)r.focus(world.simulation.player.position);}));
  $('focus-npc').addEventListener('click',()=>changeCamera(r=>{const npc=world.simulation.npcs.find(n=>n.id===$('selected-npc').value);if(npc)r.focus(npc.position);}));
  $('zoom-in').addEventListener('click',()=>changeCamera(r=>globalThis.WorldCamera3D.zoom(r.camera,-180)));
  $('zoom-out').addEventListener('click',()=>changeCamera(r=>globalThis.WorldCamera3D.zoom(r.camera,180)));
  $('rotate-left').addEventListener('click',()=>changeCamera(r=>globalThis.WorldCamera3D.orbit(r.camera,-90,0)));
  $('rotate-right').addEventListener('click',()=>changeCamera(r=>globalThis.WorldCamera3D.orbit(r.camera,90,0)));
  $('selected-npc').addEventListener('change',()=>{renderInspector();scheduleDraw();});
  for(const id of ['show-npcs','show-names'])$(id).addEventListener('change',scheduleDraw);
  $('refresh').addEventListener('click',()=>readSnapshot(true));
  $('scene').addEventListener('pointerdown',event=>{if(event.button!==0&&event.button!==2)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,pan:event.shiftKey||event.button===2};$('scene').setPointerCapture(event.pointerId);event.preventDefault();});
  $('scene').addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;drag.x=event.clientX;drag.y=event.clientY;changeCamera(r=>(drag.pan?globalThis.WorldCamera3D.pan:globalThis.WorldCamera3D.orbit)(r.camera,dx,dy));});
  const release=event=>{if(drag?.id===event.pointerId)drag=null;};
  $('scene').addEventListener('pointerup',release);$('scene').addEventListener('pointercancel',release);$('scene').addEventListener('lostpointercapture',release);
  $('scene').addEventListener('contextmenu',event=>event.preventDefault());
  $('scene').addEventListener('wheel',event=>{event.preventDefault();changeCamera(r=>globalThis.WorldCamera3D.zoom(r.camera,event.deltaY));},{passive:false});
  globalThis.addEventListener('storage',event=>{if(event.key===key||event.key===null)readSnapshot();});
  globalThis.addEventListener('focus',()=>readSnapshot(true));globalThis.addEventListener('resize',scheduleDraw);
  globalThis.addEventListener('pagehide',event=>{if(!event.persisted&&renderer){renderer.dispose();renderer=null;}});
  globalThis.addEventListener('pageshow',()=>readSnapshot(true));
  renderMetadata();readSnapshot(true);
})();
