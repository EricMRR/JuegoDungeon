// Condiciones, perfiles, validación y progreso narrativo; sin contenido concreto ni DOM.
(() => {
  'use strict';
const DEFAULT_STORY_ID='guardian-del-umbral';
const defaults=globalThis.StoryCatalog.defaults(),extraCatalog=globalThis.StoryCatalog.extras();
const {validateClock,clockAt}=globalThis.ClockCore;
    const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
    const score = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
    const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    function validateRange(value) {
      if (!record(value) || Object.keys(value).some(key => !['min', 'max'].includes(key)) || !score(value.min) || !score(value.max) || value.min > value.max) throw new Error('Cada rango debe tener min y max entre 0 y 100, con min <= max.');
      return { min: value.min, max: value.max };
    }
    function validateTrigger(value) {
      if (!record(value) || Object.keys(value).some(key => !['stats', 'relationship', 'clock', 'location'].includes(key))) throw new Error('trigger admite stats, relationship, clock y location; todas sus condiciones deben cumplirse.');
      const trigger = {};
      for (const group of ['stats', 'relationship']) {
        if (value[group] === undefined) continue;
        if (!record(value[group]) || Object.keys(value[group]).length > 20) throw new Error(`Condiciones ${group} inválidas.`);
        trigger[group] = {};
        for (const [key, range] of Object.entries(value[group])) {
          if (!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(key) || (group === 'relationship' && key !== 'affinity')) throw new Error(`Condición desconocida: ${group}.${key}.`);
          trigger[group][key] = validateRange(range);
        }
      }
      if (value.clock !== undefined) {
        const hour = value.clock?.hour;
        if (!record(value.clock) || Object.keys(value.clock).some(key => key !== 'hour') || !record(hour) || Object.keys(hour).some(key => !['min','max'].includes(key)) || !Number.isInteger(hour.min) || !Number.isInteger(hour.max) || hour.min < 0 || hour.max > 23 || hour.min > hour.max) throw new Error('clock.hour requiere min y max entre 0 y 23.');
        trigger.clock = {hour:{min:hour.min,max:hour.max}};
      }
      if (value.location !== undefined) {
        const location = value.location;
        if (!record(location) || Object.keys(location).some(key => !['id','radius'].includes(key)) || !validId(location.id) || !Number.isInteger(location.radius) || location.radius < 0 || location.radius > 20) throw new Error('location requiere id de objeto y radius 0–20.');
        trigger.location = {id:location.id,radius:location.radius};
      }
      return trigger;
    }
    function validateChoices(value = []) {
      if (!Array.isArray(value) || value.length > 8) throw new Error('choices admite hasta 8 decisiones.');
      const ids = new Set();
      return value.map(choice => {
        if (!choice || !validId(choice.id) || ids.has(choice.id) || typeof choice.text !== 'string' || !choice.text.trim() || choice.text.length > 500 || (choice.next !== null && !validId(choice.next))) throw new Error('Decisión inválida: id único, text y next (id o null).');
        ids.add(choice.id);
        const effects = choice.effects ?? {};
        if (!record(effects) || Object.keys(effects).some(key => !['stats','relationship'].includes(key))) throw new Error('Efectos de decisión inválidos.');
        const result = {};
        for (const group of ['stats','relationship']) {
          if (effects[group] === undefined) continue;
          if (!record(effects[group]) || Object.keys(effects[group]).length > 20) throw new Error('Demasiados efectos.');
          result[group] = {};
          for (const [key,delta] of Object.entries(effects[group])) {
            if (!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(key) || (group === 'relationship' && key !== 'affinity') || typeof delta !== 'number' || !Number.isFinite(delta) || delta < -100 || delta > 100) throw new Error('Cada efecto debe ser una variación entre -100 y 100.');
            Object.defineProperty(result[group], key, {value:delta,enumerable:true});
          }
        }
        return {id:choice.id,text:choice.text.trim(),next:choice.next,effects:result};
      });
    }
    function validateTemplates(value) {
      let templates = value === undefined ? defaults : value;
      // Upgrade only the known pre-states sample registry, preserving every authored dialogue.
      if (Array.isArray(value) && value.length < 20 && value.some(template => template?.id === DEFAULT_STORY_ID && template.states === undefined) && !value.some(template => template?.id === 'cartografa')) templates = [...value, defaults.find(template => template.id === 'cartografa')];
      if (!Array.isArray(templates) || templates.length > 20) throw new Error('storyTemplates debe ser un arreglo de hasta 20 plantillas.');
      const ids = new Set();
      return templates.map(template => {
        if (!template || !validId(template.id) || ids.has(template.id) || typeof template.name !== 'string' || !template.name.trim() || template.name.length > 80 || !Array.isArray(template.story) || template.story.length > 100) throw new Error('Plantilla de historia inválida: necesita id único, name y un arreglo story de hasta 100 entradas.');
        ids.add(template.id);
        const entryIds = new Set();
        const story = template.story.map(entry => {
          if (!entry || !validId(entry.id) || entryIds.has(entry.id) || typeof entry.text !== 'string' || !entry.text.trim() || entry.text.length > 4000) throw new Error(`Diálogo inválido o duplicado en ${template.id}.`);
          entryIds.add(entry.id);
          const priority = entry.priority === undefined ? 0 : entry.priority, once = entry.once === undefined ? false : entry.once;
          if (!Number.isInteger(priority) || priority < -1000 || priority > 1000 || typeof once !== 'boolean') throw new Error(`priority u once inválidos en ${entry.id}.`);
          const entryPoint = entry.entryPoint ?? true, autoClose = entry.autoClose ?? false, oncePerDay = entry.oncePerDay ?? false;
          const cooldownGroup = entry.cooldownGroup ?? null;
          if ([entryPoint,autoClose,oncePerDay].some(value => typeof value !== 'boolean') || (cooldownGroup !== null && !validId(cooldownGroup))) throw new Error('Propiedades de escena inválidas.');
          const choices = validateChoices(entry.choices);
          if (autoClose && choices.length) throw new Error('Una escena con decisiones no puede cerrarse automáticamente.');
          const next = entry.next === undefined ? null : entry.next;
          if (next !== null && !validId(next)) throw new Error('next debe ser el id de otro diálogo o null.');
          if (choices.length && next !== null) throw new Error('Un diálogo con choices debe declarar next en cada decisión.');
          return { id: entry.id, priority, once, entryPoint, autoClose, oncePerDay, cooldownGroup, choices, next, trigger: validateTrigger(entry.trigger), text: entry.text.trim() };
        });
        const states = globalThis.BehaviorCore.validateStates(template.states === undefined ? [...defaults,...extraCatalog.map(extra=>extra.template)].find(sample => sample.id === template.id)?.states : template.states);
        for (const entry of story) if (entry.next !== null && !entryIds.has(entry.next)) throw new Error(`Destino ${entry.next} inexistente en ${template.id}.`);
        for (const entry of story) for (const choice of entry.choices) if (choice.next !== null && !entryIds.has(choice.next)) throw new Error(`Destino ${choice.next} inexistente en ${template.id}.`);
        const mapBindings = template.mapBindings ?? {};
        if (!record(mapBindings) || Object.keys(mapBindings).length > 50) throw new Error('mapBindings inválido.');
        const bindings = {};
        for (const [point,binding] of Object.entries(mapBindings)) {
          if (!validId(point)) throw new Error('Nombre de punto inválido.');
          if (typeof binding === 'string') {
            if (!validId(binding)) throw new Error('Identificador de lugar inválido.');
            Object.defineProperty(bindings,point,{value:binding,enumerable:true});
          } else {
            const radius=binding?.radius, minRadius=binding?.minRadius ?? 0;
            if (!record(binding) || Object.keys(binding).some(key => !['objectId','radius','minRadius'].includes(key)) || !validId(binding.objectId) || !Number.isInteger(radius) || radius<0 || radius>20 || !Number.isInteger(minRadius) || minRadius<0 || minRadius>radius) throw new Error('Un punto próximo necesita objectId, radius 0–20 y minRadius opcional.');
            Object.defineProperty(bindings,point,{value:{objectId:binding.objectId,radius,minRadius},enumerable:true});
          }
        }
        const spawnPoint = template.spawnPoint ?? null;
        if (spawnPoint !== null && (!validId(spawnPoint) || (!['home','patrol'].includes(spawnPoint) && !Object.hasOwn(bindings,spawnPoint)))) throw new Error('spawnPoint debe nombrar un punto de la instancia.');
        const initialStats = validateProfile({id:template.id,stats:template.initialStats}).stats;
        const initialAffinity = template.initialAffinity === undefined ? 0 : template.initialAffinity;
        if (!score(initialAffinity)) throw new Error('initialAffinity debe estar entre 0 y 100.');
        return { id: template.id, name: template.name.trim(), story, states, mapBindings:bindings, initialStats, initialAffinity, spawnPoint };
      });
    }
    function validateExtraDefinition(value) {
      if (!record(value) || !record(value.template)) throw new Error('La plantilla extra debe incluir template.');
      const template=validateTemplates([value.template])[0];
      const name=value.name ?? template.name, description=value.description ?? '';
      if (typeof name !== 'string' || !name.trim() || name.length>80 || typeof description !== 'string' || description.length>500) throw new Error('Nombre o descripción de plantilla extra inválidos.');
      const steps=value.preparation ?? [];
      if (!Array.isArray(steps) || steps.length>50) throw new Error('preparation admite hasta 50 pasos.');
      const point=p=>record(p) && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x>=0 && p.y>=0 && p.x<120 && p.y<80;
      const preparation=steps.map(step=>{
        if (!record(step)) throw new Error('Paso de preparación inválido.');
        if (step.type==='placeObject') {
          if (!validId(step.id) || typeof step.name !== 'string' || !step.name.trim() || step.name.length>128 || typeof step.kind !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(step.kind) || (step.position!=='randomFloor' && !point(step.position))) throw new Error('placeObject necesita id, name, kind y position (coordenada o randomFloor).');
          return {type:step.type,id:step.id,name:step.name.trim(),kind:step.kind,position:step.position==='randomFloor'?'randomFloor':{x:step.position.x,y:step.position.y}};
        }
        if (step.type==='setTile') {
          const relative=record(step.position) && validId(step.position.objectId);
          const offset=step.position?.offset ?? {x:0,y:0};
          if (!['rock','floor'].includes(step.tile) || (!relative && !point(step.position)) || (relative && (!point({x:Math.abs(offset.x),y:Math.abs(offset.y)})))) throw new Error('setTile necesita tile y position (coordenada o referencia objectId con offset).');
          return {type:step.type,tile:step.tile,position:relative?{objectId:step.position.objectId,offset:{x:offset.x,y:offset.y}}:{x:step.position.x,y:step.position.y}};
        }
        throw new Error(`Preparación desconocida: ${step.type}.`);
      });
      return {name:name.trim(),description,template,preparation};
    }
    function listExtraTemplates() {
      return extraCatalog.map(extra=>({id:extra.template.id,name:extra.name,description:extra.description}));
    }
    function getExtraDefinition(id) {
      const definition=extraCatalog.find(extra=>extra.template.id===id);
      if (!definition) throw new Error('Plantilla extra no encontrada.');
      return validateExtraDefinition(definition);
    }
    function upgradeTemplates(value) {
      let templates=validateTemplates(value);
      // Upgrade the previous built-in example while keeping authored lines and every instance's progress.
      templates=templates.map(template => {
        if (template.id !== 'barista-lumbre' || template.name !== 'Vera · Café Lumbre') return template;
        const current=extraCatalog.find(item => item.template.id === template.id).template;
        return {...template,name:current.name,mapBindings:current.mapBindings,spawnPoint:current.spawnPoint,
          story:template.story.map(entry => ({...entry,text:entry.text.replace(/\bVera\b/g,'{{npc.name}}'),trigger:entry.trigger.location?.id === 'cafe-lumbre' ? {...entry.trigger,location:{...entry.trigger.location,radius:2}} : entry.trigger}))};
      });
      return validateTemplates(templates);
    }
    function renderText(text,npc,user) {
      return text.replace(/\{\{(npc|user)\.name\}\}/g,(_,kind) => kind === 'npc' ? npc.name : (user?.name ?? 'visitante'));
    }
    function resolveEntry(entry,npc,user) {
      return entry ? {...entry,text:renderText(entry.text,npc,user),choices:entry.choices.map(choice => ({...choice,text:renderText(choice.text,npc,user)}))} : null;
    }
    function validateProfile(npc) {
      const storyId = npc.storyId === undefined ? DEFAULT_STORY_ID : npc.storyId;
      if (storyId !== null && !validId(storyId)) throw new Error(`storyId inválido para ${npc.id}.`);
      const givenStats = npc.stats === undefined ? {} : npc.stats;
      if (!record(givenStats) || Object.keys(givenStats).length > 20) throw new Error(`stats inválidas para ${npc.id}.`);
      const stats = { happiness: 20 };
      for (const [key, value] of Object.entries(givenStats)) {
        if (!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(key) || !score(value)) throw new Error(`La estadística ${key} de ${npc.id} debe estar entre 0 y 100.`);
        Object.defineProperty(stats, key, { value, enumerable: true, configurable: true, writable: true });
      }
      if (Object.keys(stats).length > 20) throw new Error(`Demasiadas estadísticas para ${npc.id}.`);
      const relations = npc.relations === undefined ? [] : npc.relations;
      if (!Array.isArray(relations) || relations.length > 500) throw new Error(`relations debe ser un arreglo de hasta 500 usuarios (${npc.id}).`);
      const userIds = new Set();
      return { storyId, stats, relations: relations.map(relation => {
        if (!relation || typeof relation.userId !== 'string' || !relation.userId.trim() || relation.userId.length > 128 || userIds.has(relation.userId) || !score(relation.affinity)) throw new Error(`Relación inválida o repetida para ${npc.id}.`);
        userIds.add(relation.userId);
        const seen = relation.seenEntries === undefined ? [] : relation.seenEntries;
        if (!Array.isArray(seen) || seen.length > 2000) throw new Error('Historial de historia inválido.');
        const keys = new Set();
        const seenEntries = seen.map(item => {
          if (!item || !validId(item.storyId) || !validId(item.entryId) || keys.has(`${item.storyId}:${item.entryId}`)) throw new Error('Entrada de historial inválida o duplicada.');
          keys.add(`${item.storyId}:${item.entryId}`);
          const lastTick = item.lastTick ?? null;
          if (lastTick !== null && (!Number.isSafeInteger(lastTick) || lastTick < 0)) throw new Error('Tick de historial inválido.');
          return { storyId: item.storyId, entryId: item.entryId, lastTick };
        });
        const last = relation.lastDialogue === undefined ? null : relation.lastDialogue;
        if (last !== null && (!last || !validId(last.storyId) || !validId(last.entryId) || !Number.isSafeInteger(last.tick) || last.tick < 0)) throw new Error('Último diálogo inválido.');
        const active = relation.activeDialogue ?? null;
        if (active !== null && (!record(active) || (active.storyId !== null && !validId(active.storyId)) || (active.entryId !== null && !validId(active.entryId)))) throw new Error('Escena activa inválida.');
        const decisions = relation.decisions ?? [];
        if (!Array.isArray(decisions) || decisions.length > 2000 || decisions.some(item => !item || !validId(item.storyId) || !validId(item.entryId) || !validId(item.choiceId) || !Number.isSafeInteger(item.tick) || item.tick < 0)) throw new Error('Historial de decisiones inválido.');
        return { userId: relation.userId, affinity: relation.affinity, seenEntries, lastDialogue: last === null ? null : { storyId: last.storyId, entryId: last.entryId, tick: last.tick }, activeDialogue:active === null ? null : {storyId:active.storyId,entryId:active.entryId}, decisions:decisions.map(item => ({storyId:item.storyId,entryId:item.entryId,choiceId:item.choiceId,tick:item.tick})) };
      }) };
    }
    function ensureRelation(npc, userId) {
      if (npc.relations.some(relation => relation.userId === userId)) return npc;
      if (npc.relations.length >= 500) throw new Error('El NPC alcanzó el límite de relaciones guardadas.');
      return { ...npc, relations: [...npc.relations, { userId, affinity: 0, seenEntries: [], lastDialogue: null }] };
    }
    function matches(entry, npc, relation, simulation) {
      if (entry.trigger.clock) {
        if (!simulation) return false;
        const hour = clockAt(simulation).hour, range = entry.trigger.clock.hour;
        if (hour < range.min || hour > range.max) return false;
      }
      if (entry.trigger.location) {
        const location = entry.trigger.location, object = simulation?.objects.find(object => object.id === location.id);
        if (!object || Math.abs(object.position.x - npc.position.x) + Math.abs(object.position.y - npc.position.y) > location.radius) return false;
      }
      for (const group of ['stats','relationship']) {
        const ranges = entry.trigger[group] ?? {};
        const values = group === 'stats' ? npc.stats : relation;
        for (const [key, range] of Object.entries(ranges)) {
          const value = values && Object.hasOwn(values, key) ? values[key] : undefined;
          if (!score(value) || value < range.min || value > range.max) return false;
        }
      }
      return true;
    }
    function eligibleEntries(templates, npc, userId, simulation) {
      if (!npc) return [];
      const template = templates.find(template => template.id === npc.storyId);
      const relation = npc.relations.find(relation => relation.userId === userId);
      if (!template || !relation) return [];
      return template.story.map((entry, order) => ({ entry, order })).filter(({entry}) => {
        if (!entry.entryPoint || !matches(entry,npc,relation,simulation)) return false;
        if (entry.once && relation.seenEntries.some(item => item.storyId === template.id && item.entryId === entry.id)) return false;
        if (entry.oncePerDay) {
          if (!simulation) return false;
          const day = clockAt(simulation).day;
          if (relation.seenEntries.some(item => item.storyId === template.id && item.lastTick !== null && item.lastTick !== undefined && clockAt(simulation,item.lastTick).day === day && (item.entryId === entry.id || (entry.cooldownGroup !== null && template.story.find(other => other.id === item.entryId)?.cooldownGroup === entry.cooldownGroup)))) return false;
        }
        return true;
      }).sort((a, b) => b.entry.priority - a.entry.priority || a.order - b.order).map(item => item.entry);
    }
    function recordDialogue(npc, userId, entry, tick) {
      return { ...npc, relations: npc.relations.map(relation => {
        if (relation.userId !== userId) return relation;
        const seen = relation.seenEntries.some(item => item.storyId === npc.storyId && item.entryId === entry.id);
        if (!seen && relation.seenEntries.length >= 2000) throw new Error('El historial de este usuario alcanzó su límite.');
        const ref = {storyId:npc.storyId,entryId:entry.id,lastTick:tick};
        return { ...relation, seenEntries: seen ? relation.seenEntries.map(item => item.storyId === npc.storyId && item.entryId === entry.id ? ref : item) : [...relation.seenEntries,ref], lastDialogue: { storyId: npc.storyId, entryId: entry.id, tick }, activeDialogue:{storyId:npc.storyId,entryId:entry.id} };
      }) };
    }
  globalThis.StoryCore = Object.freeze({ DEFAULT_STORY_ID, validateTemplates, validateProfile, ensureRelation, eligibleEntries, recordDialogue, validateTrigger, matches, validateClock, clockAt, upgradeTemplates, renderText, resolveEntry, listExtraTemplates, getExtraDefinition, validateExtraDefinition });
})();
