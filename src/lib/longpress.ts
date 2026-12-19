// Long-press for touch screens (the Android app's way into selection mode). Mouse input is left
// alone: desktop keeps Ctrl/Shift+click. The click that follows a long-press is swallowed so the
// row's link doesn't open.
import type { Action } from "svelte/action";

const HOLD_MS = 450;
const MOVE_TOLERANCE = 10;

export const longpress: Action<HTMLElement, () => void> = (node, handler) => {
  let fire = handler;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let start = { x: 0, y: 0 };
  let fired = false;
  let touch = false;

  const cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  const down = (e: PointerEvent) => {
    touch = e.pointerType !== "mouse";
    if (!touch) return;
    fired = false;
    start = { x: e.clientX, y: e.clientY };
    cancel();
    timer = setTimeout(() => {
      timer = null;
      fired = true;
      fire();
    }, HOLD_MS);
  };
  const move = (e: PointerEvent) => {
    if (timer && Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOLERANCE) cancel();
  };
  const click = (e: MouseEvent) => {
    if (!fired) return;
    fired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // iOS shows its own link preview/menu on a long hold; the hold is ours here. Android fires
  // contextmenu at its own touch-and-hold delay (a system setting, often shorter than HOLD_MS) and
  // cancels the pointer first, so the timer never ran and the text got selected instead: treat
  // that contextmenu as the long-press.
  const contextmenu = (e: Event) => {
    if (fired || timer) e.preventDefault();
    if (touch && !fired) {
      e.preventDefault();
      cancel();
      fired = true;
      fire();
    }
  };
  const selectstart = (e: Event) => {
    if (touch) e.preventDefault();
  };

  node.style.setProperty("-webkit-touch-callout", "none");
  node.style.setProperty("-webkit-user-select", "none");
  node.style.setProperty("user-select", "none");
  node.addEventListener("selectstart", selectstart);
  node.addEventListener("pointerdown", down);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", cancel);
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("click", click, true);
  node.addEventListener("contextmenu", contextmenu);
  return {
    update(h) {
      fire = h;
    },
    destroy() {
      cancel();
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", cancel);
      node.removeEventListener("pointercancel", cancel);
      node.removeEventListener("click", click, true);
      node.removeEventListener("contextmenu", contextmenu);
      node.removeEventListener("selectstart", selectstart);
    },
  };
};
