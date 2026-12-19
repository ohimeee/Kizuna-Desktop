// iOS-style swipe back: a touch that starts at the left edge and moves right drags the page
// with the finger; letting go past a third of the width (or with a quick flick) goes back.
// Touch only (mouse and pen are left alone); off on the tab roots, which have nothing to go back to.
import type { Action } from "svelte/action";

const EDGE = 24; // px from the left edge where a swipe may start
const COMMIT_FRACTION = 0.33;
const FLICK_SPEED = 0.5; // px/ms

export type SwipeBackOptions = { enabled: boolean; onBack: () => void };

export const swipeBack: Action<HTMLElement, SwipeBackOptions> = (node, initial) => {
  let opts = initial;
  let startX = 0;
  let startY = 0;
  let startT = 0;
  let tracking = false;
  let dragging = false;
  let dx = 0;

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const setX = (x: number, animate: boolean) => {
    node.style.transition = animate && !reduceMotion() ? "transform 220ms cubic-bezier(0.2, 0, 0, 1)" : "none";
    node.style.transform = x ? `translateX(${x}px)` : "";
    node.style.boxShadow = x ? "-8px 0 24px rgb(0 0 0 / 0.18)" : "";
  };

  const start = (e: TouchEvent) => {
    if (!opts.enabled || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX > EDGE) return;
    tracking = true;
    dragging = false;
    dx = 0;
    startX = t.clientX;
    startY = t.clientY;
    startT = performance.now();
  };

  const move = (e: TouchEvent) => {
    if (!tracking) return;
    const t = e.touches[0];
    const mx = t.clientX - startX;
    const my = t.clientY - startY;
    if (!dragging) {
      // Decide once the finger has moved a little: mostly horizontal and rightward = ours.
      if (Math.hypot(mx, my) < 8) return;
      if (mx <= 0 || Math.abs(my) > Math.abs(mx)) {
        tracking = false;
        return;
      }
      dragging = true;
    }
    e.preventDefault(); // keep the page from scrolling while we drag it
    dx = Math.max(0, mx);
    setX(dx, false);
  };

  const end = () => {
    if (!tracking) return;
    tracking = false;
    if (!dragging) return;
    const speed = dx / Math.max(1, performance.now() - startT);
    const width = node.clientWidth || window.innerWidth;
    if (dx > width * COMMIT_FRACTION || speed > FLICK_SPEED) {
      setX(width, true);
      setTimeout(() => {
        opts.onBack();
        // The next page renders in place; snap back without animating.
        requestAnimationFrame(() => setX(0, false));
      }, reduceMotion() ? 0 : 200);
    } else {
      setX(0, true);
    }
  };

  node.addEventListener("touchstart", start, { passive: true });
  node.addEventListener("touchmove", move, { passive: false });
  node.addEventListener("touchend", end);
  node.addEventListener("touchcancel", end);
  return {
    update(o) {
      opts = o;
    },
    destroy() {
      node.removeEventListener("touchstart", start);
      node.removeEventListener("touchmove", move);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", end);
    },
  };
};
