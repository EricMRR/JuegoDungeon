// Reloj lógico calculado a partir de ticks; no lee la hora real.
(() => {
  'use strict';
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
    function validateClock(value = {startMinute:480, minutesPerTick:10}) {
      if (!record(value) || !Number.isInteger(value.startMinute) || value.startMinute < 0 || value.startMinute > 1439 || !Number.isInteger(value.minutesPerTick) || value.minutesPerTick < 1 || value.minutesPerTick > 60) throw new Error('Reloj inválido: startMinute 0–1439 y minutesPerTick 1–60.');
      return {startMinute:value.startMinute, minutesPerTick:value.minutesPerTick};
    }

    function clockAt(simulation, tick = simulation.tick) {
      const clock = validateClock(simulation.clock);
      const total = BigInt(clock.startMinute) + BigInt(tick) * BigInt(clock.minutesPerTick);
      const minute = Number(total % 1440n);
      return {day:Number(total / 1440n) + 1, hour:Math.floor(minute / 60), minute:minute % 60};
    }
  globalThis.ClockCore=Object.freeze({validateClock,clockAt});
})();
