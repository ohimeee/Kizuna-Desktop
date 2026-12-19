<script lang="ts">
  import Icon from "./Icon.svelte";
  let { url, size = 40 }: { url: string | null | undefined; size?: number } = $props();
  // Plugins often point at the site's favicon.ico, which iOS's WebKit can't always decode (and
  // some sites refuse to serve it to apps). Second try: the same PNG favicon service the source
  // index uses; then the globe.
  let attempt = $state(0);
  $effect(() => {
    void url;
    attempt = 0;
  });
  function fallback(u: string): string | null {
    if (u.includes("google.com/s2/favicons")) return null;
    try {
      const host = new URL(u).hostname;
      return host ? `https://www.google.com/s2/favicons?sz=64&domain=${host}` : null;
    } catch {
      return null;
    }
  }
  const src = $derived(!url ? null : attempt === 0 ? url : attempt === 1 ? fallback(url) : null);
</script>

<span class="src-icon" style:width="{size}px" style:height="{size}px">
  {#if src}
    <img {src} alt="" onerror={() => attempt++} />
  {:else}
    <Icon name="public" size={size * 0.6} />
  {/if}
</span>

<style>
  .src-icon {
    display: grid;
    place-items: center;
    flex: none;
    border-radius: var(--radius-s);
    overflow: hidden;
    background: var(--surface-container-high);
    color: var(--on-surface-variant);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
</style>
