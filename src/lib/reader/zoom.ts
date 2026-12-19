// Touch zoom math for the manga reader (pure, so it can be unit-tested).
//
// Paged mode transforms the page with `translate(x, y) scale(s)` around the element's centre,
// so a point at offset p from the centre is drawn at centre + (x, y) + s * p.

export interface View {
  s: number;
  x: number;
  y: number;
}

export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Zooms to scale `s` keeping the screen point `f` (offset from the element's untransformed
 * centre) over the same spot of the page.
 */
export function zoomAt(v: View, s: number, f: { x: number; y: number }): View {
  const k = s / v.s;
  return { s, x: f.x - k * (f.x - v.x), y: f.y - k * (f.y - v.y) };
}

/** Keeps a zoomed page covering the viewport: no panning past its edges, centred when smaller. */
export function clampPan(v: View, content: { w: number; h: number }, viewport: { w: number; h: number }): View {
  const mx = Math.max(0, (content.w * v.s - viewport.w) / 2);
  const my = Math.max(0, (content.h * v.s - viewport.h) / 2);
  return { s: v.s, x: clamp(v.x, -mx, mx) || 0, y: clamp(v.y, -my, my) || 0 }; // || 0: no -0
}

/**
 * Webtoon: after the strip's layout grows by factor `k`, the scroll position that keeps the
 * content under the viewport point (mx, my) in place.
 */
export function scrollAfterZoom(left: number, top: number, mx: number, my: number, k: number) {
  return { left: Math.max(0, (left + mx) * k - mx), top: Math.max(0, (top + my) * k - my) };
}

/** Whether a horizontal drag of `dx` px at `speed` px/ms should turn the page. */
export function swipeCommits(dx: number, speed: number, width: number): boolean {
  return Math.abs(dx) > width * 0.25 || (Math.abs(speed) > 0.45 && Math.abs(dx) > 30);
}
