import { update } from "../actions.js";
import { doExport, importFromFile } from "../export/file.js";
import { state } from "../core/store.js";
import { todayIdx } from "../core/time.js";
import { $ } from "./dom.js";
import { newAt } from "./editor.js";

function initTitle() {
  $("titleIn").addEventListener("input", () => {
    update(
      (s) => {
        s.title = $("titleIn").value;
      },
      { redraw: false },
    );
  });
  $("titleIn").addEventListener("blur", () => {
    if (state.title.trim()) return;
    update((s) => {
      s.title = "My week";
    });
  });
}

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

function softly(apply) {
  if (reduceMotion.matches) {
    apply();
    return;
  }
  if (document.startViewTransition) {
    document.startViewTransition(apply);
    return;
  }
  apply();
  const board = $("board");
  board.classList.remove("swap");
  board.getBoundingClientRect();
  board.classList.add("swap");
}

function setLayout(changes) {
  const S = state.settings;
  if (Object.entries(changes).every(([k, v]) => S[k] === v)) return;
  softly(() => update((s) => Object.assign(s.settings, changes)));
}

function initView() {
  $("addBtn").addEventListener("click", () => {
    const S = state.settings;
    newAt(
      S.view === "day" ? S.focusDay : todayIdx(),
      Math.max(S.startHour * 60, 9 * 60),
    );
  });
  $("vWeek").addEventListener("click", () => setLayout({ view: "week" }));
  $("vDay").addEventListener("click", () => setLayout({ view: "day" }));
  $("daytabs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    setLayout({ focusDay: +b.dataset.d });
  });
  $("board").addEventListener("animationend", (e) => {
    if (e.target.parentElement === e.currentTarget)
      e.currentTarget.classList.remove("swap");
  });
}

function initExportMenu() {
  const menu = $("exportMenu");
  const btn = $("exportBtn");
  const items = () => [...menu.querySelectorAll('[role="menuitem"]')];

  function openMenu(at = 0) {
    menu.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    const list = items();
    if (list.length) list[(at + list.length) % list.length].focus();
  }

  function closeMenu({ focusTrigger = false } = {}) {
    menu.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    if (focusTrigger) btn.focus();
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (menu.classList.contains("open")) closeMenu();
    else openMenu(0);
  });

  btn.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    openMenu(e.key === "ArrowDown" ? 0 : -1);
  });

  menu.addEventListener("keydown", (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    let next = null;
    if (e.key === "ArrowDown") next = (i + 1) % list.length;
    else if (e.key === "ArrowUp") next = (i - 1 + list.length) % list.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    else if (e.key === "Tab") {
      closeMenu();
      btn.focus();
      return;
    }
    if (next == null) return;
    e.preventDefault();
    list[next].focus();
  });

  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    closeMenu({ focusTrigger: true });
    doExport(b.dataset.x).catch((err) => console.error("Export failed:", err));
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".menu-wrap")) closeMenu();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open"))
      closeMenu({ focusTrigger: true });
  });
}

function initImport() {
  $("importBtn").addEventListener("click", () => $("fileIn").click());
  $("fileIn").addEventListener("change", async () => {
    const f = $("fileIn").files[0];
    $("fileIn").value = "";
    if (f) await importFromFile(f);
  });
}

export function initToolbar() {
  initTitle();
  initView();
  initExportMenu();
  initImport();
}
