<script lang="ts">
  // iPhone/iPad: a new release is out. Updating happens in SideStore, so this explains the steps
  // and opens SideStore (sidestore:// is SideStore's own link scheme).
  import { openUrl } from "@tauri-apps/plugin-opener";
  import Dialog from "./Dialog.svelte";
  import Icon from "./Icon.svelte";
  import { toast } from "./Toasts.svelte";
  import { iosUpdate } from "$lib/iosUpdate.svelte";
  import { renderReleaseNotes } from "$lib/releaseNotes";

  const rel = $derived(iosUpdate.available);
  const notes = $derived(rel?.notes ? renderReleaseNotes(rel.notes) : "");
  const released = $derived.by(() => {
    const d = rel?.date ? new Date(rel.date) : null;
    return d && !isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "";
  });

  async function openSideStore() {
    try {
      await openUrl("sidestore://");
    } catch {
      toast("Couldn't open SideStore. Open it from your Home Screen.");
    }
  }
</script>

{#if rel}
  <Dialog bind:open={iosUpdate.dialogOpen} title="Update available" width={520}>
    <div class="hero">
      <div class="badge"><Icon name="download" size={22} /></div>
      <div>
        <p class="title-medium ver">Kizuna {rel.version}</p>
        <p class="body-small muted">You have {rel.currentVersion}{released ? ` · released ${released}` : ""}</p>
      </div>
    </div>

    <p class="label-large section">How to update</p>
    <ol class="steps body-medium">
      <li>Open <b>LocalDevVPN</b> and tap <b>Connect</b>.</li>
      <li>Open <b>SideStore</b> and go to <b>My Apps</b>.</li>
      <li>Tap <b>Update</b> next to Kizuna and wait a few seconds.</li>
    </ol>
    <p class="body-small note">
      Don't delete Kizuna to update it: deleting removes your library and downloads, updating keeps them.
      You can turn LocalDevVPN off again afterwards.
    </p>

    {#if notes}
      <p class="label-large section">What's new</p>
      <!-- renderReleaseNotes escapes all text before adding its own tags -->
      <div class="notes">{@html notes}</div>
    {/if}

    {#snippet actions()}
      <button class="btn text" onclick={() => iosUpdate.later()}>Later</button>
      <button class="btn" onclick={openSideStore}>Open SideStore</button>
    {/snippet}
  </Dialog>
{/if}

<style>
  .hero { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
  .badge {
    flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%;
    background: var(--primary-container); color: var(--on-primary-container);
  }
  .ver { margin: 0; color: var(--on-surface); }
  .muted { margin: 2px 0 0; color: var(--on-surface-variant); }
  .section { margin: 0 0 8px; color: var(--on-surface); }
  .steps { margin: 0 0 8px; padding-left: 22px; color: var(--on-surface); }
  .steps li { margin: 4px 0; }
  .note { margin: 0 0 16px; color: var(--on-surface-variant); }
  .notes {
    max-height: min(36vh, 320px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 4px 16px 12px;
    border-radius: var(--radius-m);
    background: var(--surface-container);
    color: var(--on-surface-variant);
  }
  .notes :global(h3) { margin: 12px 0 4px; font-size: 14px; color: var(--on-surface); }
  .notes :global(ul) { margin: 4px 0; padding-left: 18px; }
  .notes :global(p) { margin: 6px 0; }
</style>
