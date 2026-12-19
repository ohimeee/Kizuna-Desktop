// Android keeps the app running after Back or Home, for days at times, so a screen can come back
// showing what it loaded long ago (a background library update ran meanwhile, or the day changed).
import { onMount } from "svelte";
import { isAndroid } from "./platform";

/** Runs `refresh` each time the app comes back to the front while this component is mounted. */
export function onReturn(refresh: () => unknown) {
  if (!isAndroid) return;
  onMount(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void Promise.resolve(refresh()).catch((e) => console.warn("refresh on return", e));
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  });
}
