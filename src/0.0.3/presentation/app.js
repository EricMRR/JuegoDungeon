// Formularios, teclado, diálogos, temporizador y coordinación de los adaptadores.
(() => {
    'use strict';
    const core = globalThis.WorldCore;
    const $ = id => document.getElementById(id);
    let state = { formatVersion: 1, currentMap: null, maps: [] };
    let repository = null;
    let timer = null;
    let editorDirty = false;
    let extraSignature = '';
    function renderExtraTemplates(map) {
      const extras=globalThis.StoryCore.listExtraTemplates();
      const signature=JSON.stringify([map?.id,extras,map?.simulation.storyTemplates.map(template=>template.id)]);
      if (signature!==extraSignature) {
        const selected=$('extra-template').value;
        $('extra-template').replaceChildren();
        for (const extra of extras) {
          const loaded=map?.simulation.storyTemplates.some(template=>template.id===extra.id);
          $('extra-template').add(new Option(`${extra.name}${loaded?' · disponible':''}`,extra.id));
        }
        if (!extras.length) $('extra-template').add(new Option('Sin plantillas extra',''));
        $('extra-template').value=extras.some(extra=>extra.id===selected)?selected:(extras[0]?.id ?? '');
        extraSignature=signature;
      }
      const selected=extras.find(extra=>extra.id===$('extra-template').value);
      const loaded=map?.simulation.storyTemplates.some(template=>template.id===selected?.id);
      $('extra-template').disabled=!map || !extras.length;
      $('load-extra-template').disabled=!map || !selected || Boolean(loaded);
      $('extra-template-status').textContent=!map?'Genera o carga un terreno para añadir plantillas.':loaded?'Ya está disponible en Agregar NPC. Puedes crear varias instancias de esta plantilla.':selected?.description ?? 'No hay plantillas extra disponibles.';
    }
    $('extra-template').addEventListener('change',()=>renderExtraTemplates(state.currentMap));
    $('load-extra-template').addEventListener('click',()=>{
      stopSimulation();
      try {
        const next=core.loadExtraTemplate(state.currentMap,$('extra-template').value);
        state.currentMap=next;
        if (!storiesEditorDirty) syncStoriesEditor();
        if (!editorDirty) syncEditor(); render();
        if (persist()) message('Plantilla cargada. Ya puedes elegirla en Agregar NPC.');
      } catch (error) { message(`No se pudo cargar la plantilla. ${error.message}`,true); }
    });
    let creationSignature = '';
    let creationMapId = null;
    function renderNpcCreation(map) {
      const templates = map?.simulation.storyTemplates ?? [];
      const signature = JSON.stringify([map?.id, templates.map(template => [template.id,template.name])]);
      if (signature !== creationSignature) {
        const selected = $('new-npc-template').value;
        const sameMap = creationMapId === map?.id;
        $('new-npc-template').replaceChildren(new Option('Sin plantilla: itinerario propio', ''));
        for (const template of templates) $('new-npc-template').add(new Option(template.name, template.id));
        $('new-npc-template').value = sameMap && (selected === '' || templates.some(template => template.id === selected)) ? selected : (templates[0]?.id ?? '');
        creationSignature = signature; creationMapId = map?.id;
      }
      $('new-npc-template').disabled = $('new-npc-name').disabled = !map;
      const template = templates.find(template => template.id === $('new-npc-template').value);
      $('new-npc-description').textContent = template ? `${template.name} · Estados: ${template.states.length ? template.states.map(state => state.name).join(', ') : 'sin estados; conserva un itinerario propio'}.` : 'El NPC tendrá un itinerario propio, sin historia compartida.';
    }

    let storyOptionsSignature = '';
    let profileSelection = '';
    let profileDirty = false;
    let storiesEditorDirty = false;
    const dialogueSignatures = new Map();
    let shownConversation = '';
    let conversationWasOpen = false;
    function acceptDialogueResult(result) {
      state.currentMap = result.world; profileDirty = false;
      if (!editorDirty) syncEditor();
      render();
      if (persist()) message(result.entry ? 'Diálogo guardado. La conversación continúa.' : 'Conversación terminada. El NPC retomará su rutina.');
    }
    function renderDialogueActions(containerId,map,npc,userId,activeEntry,activeRef) {
      const signature = JSON.stringify([map?.id,npc?.id,userId,activeRef,activeEntry?.choices,activeEntry?.next]);
      const container = $(containerId);
      if (dialogueSignatures.get(containerId) !== signature) {
        container.replaceChildren();
        if (activeRef) {
          const options = activeEntry?.choices.length ? activeEntry.choices : [{id:null,text:activeEntry?.next ? 'Continuar' : 'Terminar'}];
          const npcId = npc.id, entryId = activeRef.entryId;
          for (const option of options) {
            const button = document.createElement('button');
            button.type = 'button'; button.textContent = option.text;
            button.addEventListener('click', () => {
              try {
                const result = option.id === null ? core.continueDialogue(state.currentMap,npcId,userId,entryId) : core.chooseDialogue(state.currentMap,npcId,userId,entryId,option.id);
                acceptDialogueResult(result);
              } catch (error) { message(error.message,true); }
            });
            container.append(button);
          }
        }
        dialogueSignatures.set(containerId,signature);
      }
      const user = map ? globalThis.EntityCore.resolve(map.simulation,{type:'user',id:userId}) : null;
      const adjacent = npc && user && Math.abs(npc.position.x-user.position.x)+Math.abs(npc.position.y-user.position.y) === 1;
      for (const button of container.children) button.disabled = !npc?.enabled || !adjacent || !npc.runtime.interactionPaused || npc.objective?.type !== 'user' || npc.objective.id !== userId;
    }
    function exitConversation() {
      const userId = state.currentMap?.simulation.player?.id;
      const active = core.getDialogue(state.currentMap,userId);
      if (!active) return;
      try {
        acceptDialogueResult({world:core.endDialogue(state.currentMap,active.npc.id,userId,active.relation.activeDialogue.entryId),entry:null});
      } catch (error) { message(error.message,true); }
    }
    function renderConversation(map) {
      const userId = map?.simulation.player?.id, active = core.getDialogue(map,userId);
      const open = Boolean(active);
      $('conversation-panel').hidden = !open;
      const target = core.interactionTarget(map,userId,$('objective-npc').value);
      $('interact').disabled = !target;
      $('interaction-hint').textContent = active ? `Conversando con ${active.npc.name}.` : target ? `E o espacio · Hablar con ${target.name}` : 'Acércate a un NPC para conversar (arriba, abajo, izquierda o derecha).';
      if (!active) {
        shownConversation = '';
        if (conversationWasOpen) $('viewport').focus();
        conversationWasOpen = false;
        return;
      }
      $('conversation-speaker').textContent = active.npc.name;
      $('conversation-text').textContent = active.entry?.text ?? 'No tengo nada más que decir por ahora.';
      renderDialogueActions('conversation-actions',map,active.npc,userId,active.entry,active.relation.activeDialogue);
      const hasChoices = Boolean(active.entry?.choices.length);
      const unavailable = [...$('conversation-actions').children].every(button => button.disabled);
      $('conversation-exit').hidden = !hasChoices && !unavailable;
      const signature = JSON.stringify([map.id,active.npc.id,userId,active.relation.activeDialogue.entryId]);
      if (shownConversation !== signature) {
        const first = [...$('conversation-actions').children].find(button => !button.disabled);
        (first ?? $('conversation-exit')).focus();
        shownConversation = signature;
      }
      conversationWasOpen = true;
    }
    function playerInteract() {
      const userId = state.currentMap?.simulation.player?.id;
      const active = core.getDialogue(state.currentMap,userId);
      if (active) { renderConversation(state.currentMap); return; }
      const target = core.interactionTarget(state.currentMap,userId,$('objective-npc').value);
      if (!target) { message('Acércate a un NPC para conversar.'); return; }
      try { acceptDialogueResult(core.talk(state.currentMap,target.id,userId)); }
      catch (error) { message(error.message,true); }
    }
    $('interact').addEventListener('click',playerInteract);
    $('conversation-exit').addEventListener('click',exitConversation);
    function syncStoriesEditor() {
      $('stories-json').value = JSON.stringify(state.currentMap?.simulation.storyTemplates ?? [], null, 2);
      storiesEditorDirty = false;
    }
    function renderStory(map) {
      const simulation = map?.simulation;
      const npc = simulation?.npcs.find(npc => npc.id === $('objective-npc').value);
      const templates = simulation?.storyTemplates ?? [];
      const users = simulation ? [...(simulation.player ? [simulation.player] : []), ...simulation.users] : [];
      const signature = JSON.stringify([map?.id, templates.map(template => [template.id, template.name]), users.map(user => [user.id, user.name])]);
      if (signature !== storyOptionsSignature) {
        const selectedUser = $('story-user').value, selectedTemplate = $('story-template').value;
        $('story-user').replaceChildren();
        for (const user of users) $('story-user').add(new Option(`${user.name} (${user.id})`, user.id));
        if (!users.length) $('story-user').add(new Option('Sin usuarios', ''));
        $('story-user').value = users.some(user => user.id === selectedUser) ? selectedUser : (simulation?.player?.id ?? users[0]?.id ?? '');
        $('story-template').replaceChildren(new Option('Sin historia', ''));
        for (const template of templates) $('story-template').add(new Option(template.name, template.id));
        $('story-template').value = templates.some(template => template.id === selectedTemplate) ? selectedTemplate : '';
        storyOptionsSignature = signature;
      }
      const userId = $('story-user').value;
      const relation = npc?.relations.find(relation => relation.userId === userId);
      const selection = JSON.stringify([map?.id, npc?.id, userId]);
      if (selection !== profileSelection) { profileSelection = selection; profileDirty = false; }
      if (!profileDirty) {
        $('story-template').value = npc?.storyId ?? '';
        $('npc-happiness').value = npc?.stats.happiness ?? 20;
        $('user-affinity').value = relation?.affinity ?? 0;
      }
      $('story-npc-name').textContent = npc ? `${npc.name} · ${npc.storyId ?? 'sin historia'}` : 'Selecciona o agrega un NPC.';
      const activeTemplate = templates.find(template => template.id === npc?.storyId);
      const activeState = npc?.runtime.storyState?.templateId === activeTemplate?.id ? activeTemplate?.states.find(state => state.id === npc?.runtime.storyState?.stateId) : null;
      $('narrative-state').textContent = npc ? `Estado narrativo: ${activeState?.name ?? (activeTemplate?.states.length ? 'sin estado activo o pendiente del siguiente tick' : 'itinerario propio')}${npc.runtime.storyState?.userId ? ` · usuario: ${npc.runtime.storyState.userId}` : ''}${npc.runtime.interactionPaused ? ' · pausado por interacción' : ''}` : 'Estado narrativo: sin NPC.';
      $('narrative-route').textContent = npc ? `Ruta activa: ${npc.itinerary.length ? npc.itinerary.map(action => action.type === 'moveTo' ? `(${action.target.x}, ${action.target.y})` : `esperar ${action.ticks} ticks`).join(' → ') : 'sin desplazamiento'}.` : '';
      for (const id of ['story-user', 'story-template', 'npc-happiness', 'user-affinity', 'apply-profile']) $(id).disabled = !npc || !relation;
      $('stories-json').disabled = $('apply-stories').disabled = !map;
      const user = users.find(user => user.id === userId);
      const adjacent = npc && user && Math.abs(npc.position.x - user.position.x) + Math.abs(npc.position.y - user.position.y) === 1;
      const otherObjective = npc?.objective && (npc.objective.type !== 'user' || npc.objective.id !== userId);
      $('talk').disabled = !npc || !user || !npc.enabled || !adjacent || Boolean(otherObjective);
      $('story-proximity').textContent = npc && user ? (adjacent ? 'Estás junto al NPC. Pulsa E, espacio o Hablar para conversar. Elige una respuesta o usa Continuar/Terminar. Terminar libera su objetivo y permite retomar la rutina.' : 'Acércate a una celda junto al NPC para conversar.') : 'Necesitas un NPC y un usuario para conversar.';
      const entries = npc ? globalThis.StoryCore.eligibleEntries(templates, npc, userId, simulation) : [];
      $('story-available').textContent = `Diálogos habilitados: ${entries.length ? entries.map(entry => entry.id).join(', ') : 'ninguno'}. Se elige la mayor prioridad; en empate, el primero del arreglo.`;
      const last = relation?.lastDialogue;
      const lastEntry = last ? templates.find(template => template.id === last.storyId)?.story.find(entry => entry.id === last.entryId) : null;
      $('dialogue-output').textContent = lastEntry ? globalThis.StoryCore.renderText(lastEntry.text,npc,user) : (last ? 'El diálogo guardado ya no está en las plantillas actuales.' : 'Todavía no has conversado con este NPC como este usuario.');
      $('dialogue-speaker').textContent = lastEntry ? npc.name : '';
      const active = relation?.activeDialogue;
      const activeEntry = active?.storyId === npc?.storyId ? globalThis.StoryCore.resolveEntry(activeTemplate?.story.find(entry => entry.id === active.entryId),npc,user) : null;
      renderDialogueActions('dialogue-choices',map,npc,userId,activeEntry,active);
      $('story-history').textContent = relation ? `Afinidad con ${userId}: ${relation.affinity} · Felicidad del NPC: ${npc.stats.happiness} · Entradas vistas con este NPC: ${relation.seenEntries.length}` : 'Cada usuario conserva su propia relación e historial.';
    }
    $('story-user').addEventListener('change', () => { stopSimulation(); profileDirty = false; renderStory(state.currentMap); });
    for (const id of ['story-template', 'npc-happiness', 'user-affinity']) {
      $(id).addEventListener('input', () => { stopSimulation(); profileDirty = true; });
      $(id).addEventListener('change', () => { stopSimulation(); profileDirty = true; });
    }
    $('profile-form').addEventListener('submit', event => {
      event.preventDefault(); stopSimulation();
      try {
        state.currentMap = core.updateNpcProfile(state.currentMap, $('objective-npc').value, {
          storyId: $('story-template').value || null,
          stats: { happiness: Number($('npc-happiness').value) },
          relationship: { userId: $('story-user').value, affinity: Number($('user-affinity').value) }
        });
        profileDirty = false;
        if (!editorDirty) syncEditor();
        render();
        if (persist()) message('Estadísticas y relación guardadas. Los triggers ya usan estos valores.');
      } catch (error) { message(`No se pudo actualizar el perfil. ${error.message}`, true); }
    });
    $('talk').addEventListener('click', () => {
      try {
        const result = core.talk(state.currentMap, $('objective-npc').value, $('story-user').value);
        acceptDialogueResult(result);
      } catch (error) { message(error.message, true); }
    });
    $('stories-json').addEventListener('input', () => { storiesEditorDirty = true; });
    $('stories-json').addEventListener('focus', () => { stopSimulation(); if (!storiesEditorDirty) syncStoriesEditor(); });
    $('apply-stories').addEventListener('click', () => {
      stopSimulation();
      try {
        const text = $('stories-json').value;
        if (text.length > 1_000_000) throw new Error('Las plantillas exceden el límite de 1 MB.');
        state.currentMap = core.replaceStoryTemplates(state.currentMap, JSON.parse(text));
        syncStoriesEditor(); render();
        if (persist()) message('Plantillas guardadas. La historia compartida se actualizó para todas sus instancias.');
      } catch (error) { message(`No se pudieron aplicar las historias. ${error.message}`, true); }
    });

    let objectiveOptionsSignature = '';
    function renderObjectives(map) {
      const npcs = map?.simulation.npcs ?? [];
      const signature = JSON.stringify(npcs.map(npc => [npc.id, npc.name]));
      if (signature !== objectiveOptionsSignature) {
        const selected = $('objective-npc').value;
        $('objective-npc').replaceChildren();
        if (!npcs.length) $('objective-npc').add(new Option('Sin NPC', ''));
        for (const npc of npcs) $('objective-npc').add(new Option(npc.name, npc.id));
        $('objective-npc').value = npcs.some(npc => npc.id === selected) ? selected : (npcs[0]?.id ?? '');
        objectiveOptionsSignature = signature;
      }
      const npc = npcs.find(npc => npc.id === $('objective-npc').value);
      $('objective-npc').disabled = !npcs.length;
      $('objective-player').disabled = !npc || !map?.simulation.player;
      $('objective-clear').disabled = !npc || npc.objective === null;
      $('objective-status').textContent = npc ? `Objetivo: ${npc.objective ? `${npc.objective.type}:${npc.objective.id}` : 'null'} · ${npc.runtime.interactionPaused ? 'En interacción: itinerario pausado hasta liberar el objetivo.' : `Estado: ${npc.runtime.status}`}` : 'Agrega un NPC para probar la interacción.';
    }
    function changeObjective(objective) {
      try {
        state.currentMap = core.setNpcObjective(state.currentMap, $('objective-npc').value, objective);
        if (!editorDirty) syncEditor();
        render();
        if (persist()) message(objective === null ? 'Objetivo liberado. El NPC retomará su itinerario en el siguiente tick.' : 'Objetivo asignado. El NPC buscará al jugador e iniciará la conversación al llegar a su lado.');
      } catch (error) { message(error.message, true); }
    }
    $('objective-npc').addEventListener('change', () => { renderObjectives(state.currentMap); renderStory(state.currentMap); });
    $('objective-player').addEventListener('click', () => {
      if (state.currentMap?.simulation.player) changeObjective({ type: 'user', id: state.currentMap.simulation.player.id });
    });
    $('objective-clear').addEventListener('click', () => changeObjective(null));

    const message = (text, error = false) => { $('status').textContent = text; $('status').classList.toggle('error', error); };
    const identifier = () => globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    function persist() {
      if (!repository) { message('El guardado del navegador no está disponible. Exporta el terreno como JSON para conservarlo.', true); return false; }
      try { repository.save(state); return true; }
      catch { message('No se pudo guardar: el almacenamiento está bloqueado o lleno. Exporta el terreno como JSON.', true); return false; }
    }
    function render() {
      const map = state.currentMap;
      $('empty').hidden = Boolean(map) && $('view').value !== 'none';
      $('empty').textContent = map ? 'Representación oculta. La simulación continúa si está iniciada.' : 'El mundo comienza aquí.';
      for (const id of ['run', 'step', 'step-hour', 'add-npc', 'apply-npcs', 'npc-json']) $(id).disabled = !map;
      const player = map?.simulation.player;
      const clock = map ? globalThis.StoryCore.clockAt(map.simulation) : {day:1,hour:8,minute:0};
      $('world-clock').textContent = `Día ${clock.day} · ${String(clock.hour).padStart(2,'0')}:${String(clock.minute).padStart(2,'0')}`;
      $('map-places').textContent = map ? map.simulation.objects.map(object => `${object.name} · (${object.position.x}, ${object.position.y})`).join('\n') || 'Este terreno no tiene lugares declarados.' : 'El generador ubicará los lugares al crear el terreno.';
      $('player-position').textContent = player ? `Jugador · x: ${player.position.x}, y: ${player.position.y}` : 'Sin jugador: genera o carga un terreno con suelo libre.';
      const inConversation = Boolean(core.getDialogue(map,player?.id));
      for (const direction of ['north', 'south', 'west', 'east']) $(`player-${direction}`).disabled = !player || inConversation;
      $('tick-label').textContent = `Tick ${map?.simulation.tick ?? 0} · ${map?.simulation.npcs.length ?? 0} NPC`;
      $('npc-state').textContent = JSON.stringify(map?.simulation.npcs ?? [], null, 2);
      renderObjectives(map);
      renderStory(map);
      renderNpcCreation(map);
      renderExtraTemplates(map);
      renderConversation(map);
      $('save').disabled = $('export').disabled = !map;
      globalThis.MapRenderer.renderMap(map);
    }
    function renderSaved(selected = $('saved-maps').value) {
      $('saved-maps').replaceChildren(new Option(state.maps.length ? 'Selecciona un terreno' : 'Sin terrenos guardados', ''));
      for (const map of state.maps) $('saved-maps').add(new Option(`${map.name} · ${map.width} × ${map.height}`, map.id));
      $('saved-maps').value = state.maps.some(map => map.id === selected) ? selected : '';
      $('load').disabled = !$('saved-maps').value;
    }
    function activate(map) {
      stopSimulation();
      state.currentMap = core.activateInteractions(core.validateMap(map));
      $('name').value = map.name; $('seed').value = map.seed;
      $('width').value = map.width; $('height').value = map.height;
      profileDirty = false; profileSelection = '';
      syncStoriesEditor(); syncEditor(); render();
    }
    function stopSimulation() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      $('run').textContent = 'Iniciar';
    }
    function syncEditor() {
      $('npc-json').value = JSON.stringify(state.currentMap?.simulation.npcs ?? [], null, 2);
      editorDirty = false;
    }
    function processTick() {
      if (!state.currentMap) return;
      state.currentMap = core.advanceTick(state.currentMap);
      persist();
      try { render(); }
      catch { message('La simulación continúa, pero no se pudo actualizar la representación.', true); }
    }
    function movePlayer(direction) {
      if (!state.currentMap || core.getDialogue(state.currentMap,state.currentMap.simulation.player?.id)) return;
      try {
        const result = core.movePlayer(state.currentMap, direction);
        if (!result.moved) {
          const reasons = { terrain: 'Hay una pared o el límite del mapa.', npc: 'Un NPC ocupa esa celda.', user: 'Un usuario ocupa esa celda.', 'no-player': 'No hay jugador en este terreno.' };
          message(reasons[result.reason] ?? 'No puedes avanzar.');
          return;
        }
        state.currentMap = result.world;
        const saved = persist();
        try { render(); }
        catch { message('El jugador se movió, pero no se pudo actualizar la representación.', true); return; }
        if (saved) message(`Jugador en x: ${result.world.simulation.player.position.x}, y: ${result.world.simulation.player.position.y}. Posición guardada.`);
      } catch (error) { message(error.message, true); }
    }
    const movementKeys = new Map([['ArrowUp', 'north'], ['ArrowDown', 'south'], ['ArrowLeft', 'west'], ['ArrowRight', 'east'], ['w', 'north'], ['s', 'south'], ['a', 'west'], ['d', 'east']]);
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || !state.currentMap?.simulation.player) return;
      const target = event.target, key = event.key?.toLowerCase();
      const active = core.getDialogue(state.currentMap,state.currentMap.simulation.player.id);
      if (active) {
        if (event.key === 'Escape') { event.preventDefault(); if (!event.repeat) exitConversation(); return; }
        if (event.key === 'Tab') {
          const buttons = [...$('conversation-actions').children].filter(button => !button.disabled);
          if (!$('conversation-exit').hidden) buttons.push($('conversation-exit'));
          if (buttons.length) {
            const index = buttons.indexOf(document.activeElement);
            const next = event.shiftKey ? (index <= 0 ? buttons.length-1 : index-1) : (index+1) % buttons.length;
            event.preventDefault(); buttons[next].focus();
          }
          return;
        }
        if (key === 'e' || event.key === ' ') {
          if (event.repeat) { event.preventDefault(); return; }
          if (event.key === ' ' && target?.closest?.('button')) return; // Native keyboard activation.
          event.preventDefault();
          if (!active.entry?.choices.length) [...$('conversation-actions').children].find(button => !button.disabled)?.click();
          return;
        }
        if (movementKeys.has(event.key) || movementKeys.has(key)) event.preventDefault();
        return;
      }
      if (target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      if (key === 'e' || event.key === ' ') {
        if (event.key === ' ' && target?.closest?.('button, a, [role="button"]')) return;
        event.preventDefault(); if (!event.repeat) playerInteract(); return;
      }
      const direction = movementKeys.get(event.key) ?? movementKeys.get(key);
      if (!direction) return;
      event.preventDefault(); movePlayer(direction);
    });
    for (const direction of ['north', 'south', 'west', 'east']) {
      $(`player-${direction}`).addEventListener('click', () => { movePlayer(direction); $('viewport').focus(); });
    }
    $('step').addEventListener('click', () => {
      stopSimulation();
      try { processTick(); } catch (error) { message(error.message, true); }
    });
    $('run').addEventListener('click', () => {
      if (timer !== null) { stopSimulation(); return; }
      if (!state.currentMap) return;
      timer = setInterval(() => {
        try { processTick(); }
        catch (error) { stopSimulation(); message(error.message, true); }
      }, 500);
      $('run').textContent = 'Pausar';
    });
    $('show-npcs').addEventListener('change', render);
    $('npc-json').addEventListener('input', () => { editorDirty = true; });
    $('npc-json').addEventListener('focus', () => { stopSimulation(); if (!editorDirty) syncEditor(); });
    $('apply-npcs').addEventListener('click', () => {
      stopSimulation();
      try {
        const text = $('npc-json').value;
        if (text.length > 1_000_000) throw new Error('El arreglo JSON es demasiado grande.');
        const candidate = core.replaceNpcs(state.currentMap, JSON.parse(text));
        state.currentMap = candidate;
        syncEditor(); render();
        if (persist()) message('Arreglo NPC aplicado y guardado. Se procesará a partir del siguiente tick.');
      } catch (error) { message(`No se pudo aplicar el arreglo NPC. ${error.message}`, true); }
    });
    $('add-npc').addEventListener('click', () => {
      stopSimulation();
      try {
        const name = $('new-npc-name').value.trim() || `NPC ${state.currentMap.simulation.npcs.length + 1}`;
        const id = identifier();
        state.currentMap = core.createNpcFromTemplate(state.currentMap, {id, name, storyId: $('new-npc-template').value || null});
        $('new-npc-name').value = '';
        renderObjectives(state.currentMap); $('objective-npc').value = id;
        syncEditor(); render();
        if (persist()) message(`${name} agregado con la plantilla elegida. Pulsa Iniciar o Avanzar un tick.`);
      } catch (error) { message(error.message, true); }
    });
    $('step-hour').addEventListener('click', () => {
      stopSimulation();
      try {
        let next = state.currentMap;
        const ticks = Math.ceil(60 / next.simulation.clock.minutesPerTick);
        for (let i=0;i<ticks;i++) next = core.advanceTick(next);
        state.currentMap = next;
        if (!editorDirty) syncEditor();
        render(); if (persist()) message(`${ticks} ticks procesados. Todos los NPC siguieron su rutina.`);
      } catch (error) { message(error.message,true); }
    });
    $('new-npc-template').addEventListener('change', () => renderNpcCreation(state.currentMap));

    $('random-seed').addEventListener('click', () => { $('seed').value = identifier(); });
    $('generate-form').addEventListener('submit', event => {
      event.preventDefault();
      try {
        const seed = $('seed').value.trim() || identifier();
        activate(core.generateMap({ id: identifier(), name: $('name').value.trim(), seed, width: Number($('width').value), height: Number($('height').value), createdAt: new Date().toISOString() }));
        if (persist()) message('Terreno generado. Mapa activo guardado automáticamente; usa Guardar terreno para añadirlo a la lista.');
      } catch (error) { message(error.message, true); }
    });
    $('save').addEventListener('click', () => {
      try {
        const map = core.validateMap({ ...state.currentMap, name: $('name').value.trim() });
        const maps = state.maps.filter(saved => saved.id !== map.id);
        if (maps.length >= 50) throw new Error('Se alcanzó el límite de 50 terrenos guardados. Exporta los mapas para conservar una copia.');
        const candidate = { ...state, currentMap: map, maps: [...maps, map] };
        if (!repository) throw new Error('El guardado no está disponible. Exporta el terreno como JSON.');
        repository.save(candidate);
        state = candidate; render(); renderSaved(map.id);
        message(`«${map.name}» guardado. Puedes cargarlo desde la lista.`);
      } catch (error) { message(`No se pudo guardar. ${error.message}`, true); }
    });
    $('saved-maps').addEventListener('change', () => { $('load').disabled = !$('saved-maps').value; });
    $('load').addEventListener('click', () => {
      const map = state.maps.find(saved => saved.id === $('saved-maps').value);
      if (!map) return;
      activate(map);
      if (persist()) message(`«${map.name}» cargado desde sus datos guardados.`);
    });
    $('view').addEventListener('change', render);
    $('export').addEventListener('click', () => {
      try {
        const map = state.currentMap;
        const url = URL.createObjectURL(new Blob([core.serializeMap(map)], { type: 'application/json' }));
        const link = document.createElement('a'); link.href = url; link.download = `terreno-${map.id.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
        document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        message('Exportación solicitada. El JSON contiene el terreno, el jugador, los NPC, sus historias, estadísticas, relaciones y progreso.');
      } catch (error) { message(error.message, true); }
    });
    $('import').addEventListener('click', () => $('file').click());
    $('file').addEventListener('change', async () => {
      const file = $('file').files[0];
      if (!file) return;
      try {
        if (file.size > 2_000_000) throw new Error('El archivo excede el límite de 2 MB.');
        const map = core.deserializeMap(await file.text());
        // Import as a separate map, even when the source ID already exists locally.
        activate({ ...map, id: identifier() });
        if (persist()) message(`«${map.name}» importado. Usa Guardar terreno para añadirlo a la lista.`);
      } catch (error) { message(`No se pudo importar. ${error.message}`, true); }
      finally { $('file').value = ''; }
    });
    message('Listo para crear el primer terreno.');
    try {
      const candidate = new globalThis.TerrainPersistence.TerrainRepository(globalThis.localStorage);
      const restored = candidate.load();
      repository = candidate; state = restored;
      if (state.currentMap) { activate(state.currentMap); persist(); message('Último terreno restaurado desde el guardado local.'); }
    } catch {
      // Do not overwrite an unreadable or incompatible existing save.
      message('No se pudo leer el guardado local. Se ha conservado intacto. Puedes generar o importar y exportar JSON; el guardado local está desactivado en esta sesión.', true);
    }
    renderSaved(); render();
    // Controls become available only after all handlers and the initial view are ready.
    for (const id of ['generate', 'random-seed', 'import', 'view']) $(id).disabled = false;
  })();
