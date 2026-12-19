// Haptic feedback on phones (Tauri haptics plugin, iOS/Android only). No-ops on desktop and in
// the browser preview; failures are ignored since haptics are never essential.
import { isMobile } from "./platform";

type Impact = "light" | "medium" | "heavy" | "soft" | "rigid";

const plugin = isMobile ? import("@tauri-apps/plugin-haptics").catch(() => null) : Promise.resolve(null);

export function impact(style: Impact = "light") {
  plugin.then((p) => p?.impactFeedback(style)).catch(() => {});
}

/** The tick for changing a selection (long-press select, toggles). */
export function selection() {
  plugin.then((p) => p?.selectionFeedback()).catch(() => {});
}
