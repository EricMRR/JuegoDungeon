// Selección de estado narrativo y compilación de rutas; no inicializa el mundo.
(() => {
  'use strict';
const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const point = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0 && p.x < 120 && p.y < 80;
function validateStates(value) {
  const states = value === undefined ? [] : value;
  if (!Array.isArray(states) || states.length > 20) throw new Error('states debe ser un arreglo de hasta 20 estados.');
  const ids = new Set();
  return states.map(state => {
    if (!state || !validId(state.id) || ids.has(state.id) || typeof state.name !== 'string' || !state.name.trim() || state.name.length > 80 || !Array.isArray(state.route) || state.route.length > 50) throw new Error('Estado inválido: necesita id único, name, trigger y route (hasta 50 puntos).');
    ids.add(state.id);
    const priority = state.priority === undefined ? 0 : state.priority, loop = state.loop === undefined ? true : state.loop;
    if (!Number.isInteger(priority) || priority < -1000 || priority > 1000 || typeof loop !== 'boolean') throw new Error(`priority o loop inválidos en ${state.id}.`);
    const route = state.route.map(stop => {
      const named = stop && Object.hasOwn(stop, 'point');
      if (!stop || typeof stop !== 'object' || Array.isArray(stop) || (named ? !validId(stop.point) || Object.hasOwn(stop, 'x') || Object.hasOwn(stop, 'y') : !point(stop))) throw new Error(`Punto de ruta inválido en ${state.id}. Usa {point:"home"} o {x,y}.`);
      const waitTicks = stop.waitTicks === undefined ? 0 : stop.waitTicks;
      if (!Number.isSafeInteger(waitTicks) || waitTicks < 0 || waitTicks > 1_000_000) throw new Error(`waitTicks inválido en ${state.id}.`);
      return named ? { point: stop.point, waitTicks } : { x: stop.x, y: stop.y, waitTicks };
    });
    const objective = globalThis.NpcCore.validateObjective(state.objective, null);
    if (objective?.id === '$user' && objective.type !== 'user') throw new Error('$user solo se puede usar con type user.');
    const userId = state.userId === undefined ? null : state.userId;
    if (userId !== null && (typeof userId !== 'string' || !userId.trim() || userId.length > 128)) throw new Error(`userId inválido en ${state.id}.`);
    return { id: state.id, name: state.name.trim(), priority, trigger: globalThis.StoryCore.validateTrigger(state.trigger), userId, route, loop, objective };
  });
}
function component(map, start) {
  const queue = [start], seen = new Set([start.y * map.width + start.x]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const p = queue[cursor];
    for (const next of [{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y},{x:p.x,y:p.y-1}]) {
      const index = next.y * map.width + next.x;
      if (!globalThis.NpcCore.isFloor(map, next) || seen.has(index)) continue;
      seen.add(index); queue.push(next);
    }
  }
  return queue;
}
function validatePoints(value, map, npc) {
  const points = value;
  if (!points || typeof points !== 'object' || Array.isArray(points) || Object.keys(points).length > 50) throw new Error(`mapPoints inválido para ${npc.id}.`);
  const result = {};
  for (const [name, position] of Object.entries(points)) {
    if (!validId(name) || !globalThis.NpcCore.isFloor(map, position)) throw new Error(`Punto ${name} inválido para ${npc.id}.`);
    Object.defineProperty(result, name, { value: { x: position.x, y: position.y }, enumerable: true });
  }
  return result;
}
function validateRuntime(value) {
  if (value === undefined || value === null) return null;
  if (!value || !validId(value.templateId) || (value.stateId !== null && !validId(value.stateId)) || (value.userId !== null && (typeof value.userId !== 'string' || !value.userId.trim() || value.userId.length > 128))) throw new Error('Estado narrativo guardado inválido.');
  return { templateId: value.templateId, stateId: value.stateId, userId: value.userId };
}
function resolvePoint(npc, stop) {
  const p = stop.point === undefined ? stop : (Object.hasOwn(npc.mapPoints, stop.point) ? npc.mapPoints[stop.point] : null);
  if (!p) throw new Error(`Falta mapPoints.${stop.point} en ${npc.name}.`);
  return { x: p.x, y: p.y };
}
function validateBindings(map, npcs, templates) {
  const labels = new Int32Array(map.width * map.height);
  let label = 0;
  for (const npc of npcs) {
    const states = templates.find(template => template.id === npc.storyId)?.states ?? [];
    if (!states.length) continue;
    const index = npc.position.y * map.width + npc.position.x;
    if (!labels[index]) {
      label++;
      for (const p of component(map, npc.position)) labels[p.y * map.width + p.x] = label;
    }
    const group = labels[index];
    for (const state of states) {
      if (state.objective?.type === 'npc' && state.objective.id === npc.id) throw new Error(`El estado ${state.id} no puede fijar al propio NPC como objetivo.`);
      for (const stop of state.route) {
        const target = resolvePoint(npc, stop);
        if (!globalThis.NpcCore.isFloor(map, target) || labels[target.y * map.width + target.x] !== group) throw new Error(`Ruta de ${state.id} incompatible con el mapa para ${npc.name}: (${target.x}, ${target.y}) no es suelo alcanzable.`);
      }
    }
  }
}
function selectState(simulation, npc, template) {
  const users = [...(simulation.player ? [simulation.player] : []), ...simulation.users];
  const distance = user => Math.abs(user.position.x - npc.position.x) + Math.abs(user.position.y - npc.position.y);
  users.sort((a,b) => Number(npc.objective?.type === 'user' && npc.objective.id === b.id) - Number(npc.objective?.type === 'user' && npc.objective.id === a.id) || distance(a) - distance(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const eligible = [];
  template.states.forEach((state, order) => {
    const needsUser = Object.keys(state.trigger.relationship ?? {}).length > 0 || state.objective?.id === '$user' || state.userId !== null;
    if (needsUser) {
      const user = users.find(user => (state.userId === null || state.userId === user.id) && globalThis.StoryCore.matches(state, npc, npc.relations.find(relation => relation.userId === user.id), simulation));
      if (user) eligible.push({ state, order, userId: user.id });
    } else if (globalThis.StoryCore.matches(state, npc, null, simulation)) eligible.push({ state, order, userId: null });
  });
  eligible.sort((a,b) => b.state.priority - a.state.priority || a.order - b.order);
  return eligible[0] ?? null;
}
function applyToNpc(simulation, npc, template) {
  if (!npc.enabled || npc.runtime.interactionPaused) return npc;
  if (!template?.states.length) return npc.runtime.storyState === null ? npc : { ...npc, runtime: { ...npc.runtime, storyState: null } };
  const selected = selectState(simulation, npc, template);
  const next = { templateId: template.id, stateId: selected?.state.id ?? null, userId: selected?.userId ?? null };
  const current = npc.runtime.storyState;
  if (current?.templateId === next.templateId && current.stateId === next.stateId) {
    if (current.userId === next.userId) return npc;
    // A different matching user does not restart an otherwise identical route.
    if (selected?.state.objective?.id !== '$user') return { ...npc, runtime: { ...npc.runtime, storyState:next } };
  }
  const state = selected?.state;
  const itinerary = (state?.route ?? []).flatMap(stop => {
    const move = { type: 'moveTo', target: resolvePoint(npc, stop) };
    return stop.waitTicks ? [move, { type: 'wait', ticks: stop.waitTicks }] : [move];
  });
  const objective = state?.objective ? { ...state.objective, id: state.objective.id === '$user' ? selected.userId : state.objective.id } : null;
  return { ...npc, itinerary, loop: state?.loop ?? false, objective, runtime: { ...npc.runtime, actionIndex: 0, waitTicks: 0, status: itinerary.length ? 'ready' : 'idle', interactionPaused: false, storyState: next } };
}
function apply(simulation) {
  return { ...simulation, npcs: simulation.npcs.map(npc => applyToNpc(simulation, npc, simulation.storyTemplates.find(template => template.id === npc.storyId))) };
}
  globalThis.BehaviorCore=Object.freeze({validateStates,component,validatePoints,validateRuntime,validateBindings,apply,applyToNpc});
})();
