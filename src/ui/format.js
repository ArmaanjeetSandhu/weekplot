import { formatHour, formatMinutes } from "../core/time.js";
import { state } from "../core/store.js";

export const fmt = (m) => formatMinutes(m, state.settings.h24);
export const fmtHour = (h) => formatHour(h, state.settings.h24);

export const rangeOf = (s, e, { prevDay = false, nextDay = e > 1440 } = {}) =>
  (prevDay ? fmt(s) + " previous day" : fmt(s)) +
  " – " +
  fmt(e) +
  (nextDay ? " next day" : "");

export const range = (ev) => rangeOf(ev.start, ev.end);

export const segRange = (it) =>
  rangeOf(it.ev.start, it.ev.end, {
    prevDay: it.contIn,
    nextDay: it.contOut,
  });

export const midnightLabel = () =>
  state.settings.h24 ? "24:00" : "12 am (midnight)";
