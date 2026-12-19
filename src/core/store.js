import { SAMPLE_URL, STORAGE_KEY } from "../constants.js";
import { blankWeek, sanitize, serialize } from "./schema.js";

export const state = { title: "", settings: null, events: [] };

export function setState(next) {
  state.title = next.title;
  state.settings = next.settings;
  state.events = next.events;
  return state;
}

export function snapshot() {
  return structuredClone(state);
}

let sampleRaw = null;

export async function loadSample() {
  if (!sampleRaw) {
    const res = await fetch(SAMPLE_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    sampleRaw = await res.json();
  }
  return sanitize(structuredClone(sampleRaw));
}

const UNREADABLE_PREFIX = STORAGE_KEY + ".unreadable.";

let loadProblem = null;
let savingBlocked = false;

function preserveUnreadable(raw) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(UNREADABLE_PREFIX) && localStorage.getItem(key) === raw)
        return key;
    }
    const key = UNREADABLE_PREFIX + new Date().toISOString();
    localStorage.setItem(key, raw);
    return key;
  } catch (e) {
    console.warn("Couldn't keep a copy of the unreadable schedule:", e);
    return null;
  }
}

export function getLoadProblem() {
  return loadProblem;
}

let edited = false;
let onPendingWeek = null;

export function setPendingWeekHandler(fn) {
  onPendingWeek = fn;
}

export function initStore() {
  let week;
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    console.warn("Couldn't access saved data:", e);
  }
  if (raw) {
    try {
      week = sanitize(JSON.parse(raw));
    } catch (e) {
      const backupKey = preserveUnreadable(raw);
      savingBlocked = !backupKey;
      loadProblem = { error: e, backupKey };
      console.warn(
        backupKey
          ? `Couldn't read the saved schedule; kept a copy under "${backupKey}":`
          : "Couldn't read the saved schedule, and couldn't back it up; saving is off:",
        e,
      );
    }
  }
  if (!week) {
    setState(blankWeek());
    loadSample()
      .then((sample) => {
        if (edited) return;
        setState(sample);
        onPendingWeek?.();
      })
      .catch((e) => console.warn("Couldn't load the sample week:", e));
    return state;
  }
  return setState(week);
}

const SAVE_DELAY = 250;

let saveT = null;
let saveFailed = false;
let onSaveError = null;

export function setSaveErrorHandler(fn) {
  onSaveError = fn;
}

function writeNow() {
  saveT = null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize(state)));
    saveFailed = false;
  } catch (e) {
    console.warn("Couldn't save the schedule:", e);
    if (!saveFailed) {
      saveFailed = true;
      onSaveError?.(e);
    }
  }
}

export function save() {
  edited = true;
  if (savingBlocked) return;
  clearTimeout(saveT);
  saveT = setTimeout(writeNow, SAVE_DELAY);
}

export function flush() {
  if (saveT === null) return;
  clearTimeout(saveT);
  writeNow();
}

window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flush();
});
