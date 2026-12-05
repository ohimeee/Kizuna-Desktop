<script lang="ts">
  // Browse → Manga: Sources (installed manga sources) and Extensions (install/update). Two kinds
  // of source live here: Kizuna's own JS manga sources (from Kizuna's manga index, run by the app
  // itself, no engine needed) and Mihon extensions (community repos, run by the manga engine).
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { errorText } from "$lib/api";
  import Icon from "$lib/components/Icon.svelte";
  import SourceIcon from "$lib/components/SourceIcon.svelte";
  import { toast } from "$lib/components/Toasts.svelte";
  import { mangaApi, newerVersion, type CachedSource, type InstalledExtension, type MangaEngineStatus, type RepoExtension } from "$lib/manga";
  import { settings } from "$lib/settings.svelte";
  import { newer, sources as jsSources } from "$lib/sources.svelte";
  import { isSameRepo, repoCandidates } from "$lib/repoLink";
  import { openUrl } from "@tauri-apps/plugin-opener";

  let { filter = "" }: { filter?: string } = $props();

  let tab = $state<"sources" | "extensions">("sources");
  let status = $state<MangaEngineStatus | null>(null);
  let cached = $state<Record<string, CachedSource>>({});
  let installed = $state<InstalledExtension[] | null>(null);
  let available = $state<RepoExtension[] | null>(null);
  let repoErrors = $state<string[]>([]);
  let loading = $state(false);
  let busy = $state<Record<string, boolean>>({});
  let newRepo = $state("");

  onMount(async () => {
    status = await mangaApi.status();
    cached = await mangaApi.sourcesCached();
  });

  $effect(() => {
    if (tab === "extensions" && status?.installed && installed === null && !loading) loadExtensions();
  });
  // The JS manga index (also gives the updates badge, so it's loaded on the Sources tab too).
  $effect(() => {
    untrack(() => jsSources.loadIndex());
  });

  async function loadExtensions() {
    loading = true;
    try {
      const [inst, repo] = await Promise.all([
        mangaApi.extensions(),
        settings.values.mangaRepos.length ? mangaApi.repoList(settings.values.mangaRepos) : Promise.resolve({ extensions: [], errors: [] }),
      ]);
      installed = inst;
      available = repo.extensions;
      repoErrors = repo.errors;
      cached = await mangaApi.sourcesCached();
    } catch (e) {
      toast(errorText(e), undefined, 8000);
      installed = [];
      available = [];
    } finally {
      loading = false;
    }
  }

  // Smart paste: accept a repo's index link, its folder, its GitHub page or an "Add to Mihon"
  // link, try each likely URL, and add the first that really lists extensions.
  let adding = $state(false);
  let addMsg = $state<{ ok: boolean; text: string } | null>(null);
  let showGuide = $state(false);

  async function addRepo(e: Event) {
    e.preventDefault();
    if (adding) return;
    const candidates = repoCandidates(newRepo);
    if (!candidates.length) {
      addMsg = { ok: false, text: "That doesn't look like a link. Copy the repo's link from its website or GitHub page and paste it here." };
      return;
    }
    if (isSameRepo(newRepo, settings.values.mangaRepos)) {
      addMsg = { ok: false, text: "You've already added this repo." };
      return;
    }
    adding = true;
    addMsg = null;
    try {
      let lastError = "";
      for (const c of candidates) {
        const res = await mangaApi.repoList([c]).catch((err) => ({ extensions: [], errors: [errorText(err)] }));
        if (res.extensions.length) {
          settings.set("mangaRepos", [...settings.values.mangaRepos, c]);
          addMsg = { ok: true, text: `Added. ${res.extensions.length} extension${res.extensions.length === 1 ? "" : "s"} found: install the ones for the sites you read below.` };
          newRepo = "";
          installed = null; // reload
          return;
        }
        lastError = res.errors[0] ?? lastError;
      }
      addMsg = {
        ok: false,
        text: /dns|connect|timed? ?out|network|offline/i.test(lastError)
          ? "Couldn't reach that link. Check your internet connection and try again."
          : "That link didn't lead to an extension repo. Make sure you copied the repo's link (it often ends in index.min.json), not the address of a manga site.",
      };
    } finally {
      adding = false;
    }
  }

  function removeRepo(url: string) {
    settings.set("mangaRepos", settings.values.mangaRepos.filter((r) => r !== url));
    installed = null;
  }

  async function install(e: RepoExtension) {
    busy[e.pkg] = true;
    try {
      const ext = await mangaApi.install(e);
      toast(`Installed ${ext.name} ${ext.versionName}`);
      await loadExtensions();
    } catch (err) {
      toast(`Couldn't install ${e.name}: ${errorText(err)}`, undefined, 9000);
    } finally {
      busy[e.pkg] = false;
    }
  }

  async function uninstall(pkg: string, name: string) {
    busy[pkg] = true;
    try {
      await mangaApi.uninstall(pkg);
      toast(`Removed ${name}`);
      await loadExtensions();
    } catch (err) {
      toast(errorText(err));
    } finally {
      busy[pkg] = false;
    }
  }

  const q = $derived(filter.trim().toLowerCase());
  const byName = (a: { name: string; lang: string }, b: { name: string; lang: string }) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true }) || a.lang.localeCompare(b.lang);
  /** Every installed manga source, JS plugins and Mihon extension sources together, A-Z. */
  const sources = $derived(
    [
      ...jsSources.ofKind("manga").map((s) => ({
        href: `/browse/${s.id}`, name: s.name, lang: s.lang, icon: s.iconUrl, supportsLatest: s.supportsLatest,
      })),
      ...Object.entries(cached).map(([id, s]) => ({
        href: `/browse/manga/${id}`, name: s.name, lang: s.lang, supportsLatest: s.supportsLatest,
        icon: s.baseUrl ? `https://www.google.com/s2/favicons?sz=64&domain=${new URL(s.baseUrl).hostname}` : null,
      })),
    ]
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .sort(byName),
  );
  const engineOff = $derived(!!status && !status.installed);

  // Kizuna's JS manga sources. 18+ ones follow "Show 18+", but stay listed once installed so
  // they can still be updated or removed.
  const jsIndex = $derived(
    jsSources
      .indexOfKind("manga")
      .filter((e) => (!q || e.name.toLowerCase().includes(q)) && (settings.values.mangaShowNsfw || !e.nsfw || jsSources.installedVersion(e.id) !== undefined))
      .sort(byName),
  );
  const jsUpdates = $derived(jsSources.updates("manga"));
  const installedByPkg = $derived(new Map((installed ?? []).map((e) => [e.pkgName, e])));
  const shownAvailable = $derived(
    (available ?? [])
      .filter((e) => settings.values.mangaShowNsfw || !e.nsfw)
      .filter((e) => !q || e.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  const updates = $derived(
    (available ?? []).filter((e) => {
      const i = installedByPkg.get(e.pkg);
      return i && newerVersion(e.version, i.versionName);
    }),
  );
  const updateCount = $derived(updates.length + jsUpdates.length);
  const cleanName = (n: string) => n.replace(/^Tachiyomi:\s*/, "");
</script>

<div class="tabs">
  <button class:on={tab === "sources"} onclick={() => (tab = "sources")}>Sources</button>
  <button class:on={tab === "extensions"} onclick={() => (tab = "extensions")}>
    Extensions {#if updateCount}<span class="badge">{updateCount}</span>{/if}
  </button>
</div>

<div class="scroll">
  {#if tab === "sources"}
    {#if sources.length === 0}
      <div class="empty">
        <div class="face">(・o・;)</div>
        <div class="body-large">No manga sources yet</div>
        <button class="btn tonal" onclick={() => (tab = "extensions")}><Icon name="extension" size={18} />Get sources</button>
      </div>
    {:else}
      <ul class="list">
        {#each sources as s (s.href)}
          <li>
            <a class="row" href={s.href}>
              <SourceIcon url={s.icon} />
              <div class="text">
                <div class="body-large">{s.name}</div>
                <div class="body-small muted">{s.lang.toUpperCase()}</div>
              </div>
              <div class="actions">
                <button class="btn text" onclick={(e) => { e.preventDefault(); e.stopPropagation(); goto(`${s.href}?tab=popular`); }}>Popular</button>
                {#if s.supportsLatest}
                  <button class="btn text" onclick={(e) => { e.preventDefault(); e.stopPropagation(); goto(`${s.href}?tab=latest`); }}>Latest</button>
                {/if}
              </div>
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  {:else}
    <h2 class="section label-large">
      Kizuna sources
      <label class="nsfw-toggle body-small"><input type="checkbox" checked={settings.values.mangaShowNsfw}
        onchange={(ev) => settings.set("mangaShowNsfw", (ev.target as HTMLInputElement).checked)} /> Show 18+</label>
    </h2>
    <p class="body-small muted pad">Made for Kizuna and run by the app itself: no repo or manga engine needed.</p>
    {#if jsSources.indexError}
      <p class="body-small err pad">Couldn't load Kizuna's manga sources: {jsSources.indexError}
        <button class="btn text small inline" onclick={() => jsSources.loadIndex(true)}>Retry</button></p>
    {:else if jsSources.index === null}
      <div class="empty small"><div class="spinner"></div></div>
    {:else}
      <ul class="list">
        {#each jsIndex as e (e.id)}
          {@const v = jsSources.installedVersion(e.id)}
          {@const hasUpdate = v !== undefined && newer(e.version, v)}
          <li class="row">
            <SourceIcon url={e.iconUrl} />
            <div class="text">
              <div class="body-large">{e.name} {#if e.nsfw}<span class="nsfw label-small">18+</span>{/if}</div>
              <div class="body-small muted">{e.lang.toUpperCase()} · {v ? (hasUpdate ? `${v} → ${e.version}` : v) : e.version}</div>
            </div>
            {#if jsSources.busy[e.id]}<div class="spinner tiny"></div>
            {:else if v === undefined}
              <button class="btn tonal" onclick={() => jsSources.install(e)}><Icon name="download" size={18} />Install</button>
            {:else}
              {#if hasUpdate}<button class="btn" onclick={() => jsSources.install(e)}>Update</button>{/if}
              <button class="icon-btn" title="Uninstall" onclick={() => jsSources.uninstall(e.id, e.name)}><Icon name="delete" /></button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    <h2 class="section label-large">Mihon extensions</h2>
    {#if engineOff}
      <div class="engine-off">
        <Icon name="info" size={18} />
        <div class="body-small">Mihon extensions add many more sites from community repos. They need the manga engine, a one-time download: turn it on in More → Manga.</div>
        <a class="btn tonal" href="/more">Open More</a>
      </div>
    {:else}
    <section class="repos">
      <div class="repos-head">
        <h2 class="label-large">Extension repos</h2>
        {#if settings.values.mangaRepos.length}
          <button class="btn text small" onclick={() => (showGuide = !showGuide)}>{showGuide ? "Hide help" : "How does this work?"}</button>
        {/if}
      </div>

      {#if !settings.values.mangaRepos.length || showGuide}
        <div class="guide">
          <p class="body-medium lead">Manga in Kizuna comes from <b>extensions</b>: small add-ons, one per manga site. Extensions are shared in <b>repos</b>, lists made by the community. Kizuna doesn't come with any, so you add the ones you trust.</p>
          <ol class="steps body-medium">
            <li><span class="num">1</span><div><b>Find a repo.</b> Repos are made for Mihon, the manga app for Android, and Kizuna uses the same ones. Each has a website or GitHub page with its link; the community or friends you read with can point you to one. New to this? <button class="link" onclick={() => openUrl("https://mihon.app/docs/guides/getting-started#adding-sources")}>Mihon's getting-started guide</button> explains how repos work.</div></li>
            <li><span class="num">2</span><div><b>Copy its link and paste it below.</b> The repo's link, its GitHub page or its "Add to Mihon" link all work. Kizuna checks it before adding it.</div></li>
            <li><span class="num">3</span><div><b>Install an extension</b> for each site you read from the list that appears, then find it under <b>Sources</b>.</div></li>
          </ol>
          <p class="body-small warn"><Icon name="info" size={16} /> Only add repos you trust: an extension runs inside the app and could contain malware. Repos and extensions are made by other people, not by Kizuna.</p>
          <p class="body-small muted">Already use Mihon or Kizuna on your phone? Use the same repo links (Mihon: More → Settings → Browse → Extension repos), or import your phone backup from More → Library.</p>
        </div>
      {/if}

      {#each settings.values.mangaRepos as r}
        <div class="repo-row body-small"><Icon name="folder" size={18} /><span class="url">{r}</span>
          <button class="icon-btn" title="Remove repo" onclick={() => removeRepo(r)}><Icon name="delete" size={18} /></button></div>
      {/each}
      <form class="add" onsubmit={addRepo}>
        <input class="text-field" placeholder="Paste a repo link" bind:value={newRepo} oninput={() => (addMsg = null)} disabled={adding} />
        <button class="btn tonal" type="submit" disabled={adding || !newRepo.trim()}>
          {#if adding}<Icon name="refresh" size={18} class="spin" />Checking…{:else}<Icon name="add" size={18} />Add{/if}
        </button>
      </form>
      {#if addMsg}<p class="body-small add-msg" class:ok={addMsg.ok} class:err={!addMsg.ok}>{addMsg.text}</p>{/if}
      {#each repoErrors as err}<p class="body-small err">{err}</p>{/each}
    </section>

    {#if loading}
      <div class="empty small"><div class="spinner"></div><div class="body-small">Starting the manga engine…</div></div>
    {:else}
      {#if installed?.length}
        <h2 class="section label-large">Installed</h2>
        <ul class="list">
          {#each installed as e (e.pkgName)}
            {@const repoEntry = (available ?? []).find((a) => a.pkg === e.pkgName)}
            {@const hasUpdate = repoEntry && newerVersion(repoEntry.version, e.versionName)}
            <li class="row">
              <SourceIcon url={repoEntry?.iconUrl} />
              <div class="text">
                <div class="body-large">{cleanName(e.name)} {#if e.nsfw}<span class="nsfw label-small">18+</span>{/if}</div>
                <div class="body-small muted">{e.lang.toUpperCase()} · {e.versionName}{hasUpdate ? ` → ${repoEntry?.version}` : ""} · {e.sources.length} source{e.sources.length === 1 ? "" : "s"}</div>
              </div>
              {#if busy[e.pkgName]}<div class="spinner tiny"></div>
              {:else}
                {#if hasUpdate && repoEntry}<button class="btn" onclick={() => install(repoEntry)}>Update</button>{/if}
                <button class="icon-btn" title="Uninstall" onclick={() => uninstall(e.pkgName, cleanName(e.name))}><Icon name="delete" /></button>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}

      <h2 class="section label-large">
        Available
        <label class="nsfw-toggle body-small"><input type="checkbox" checked={settings.values.mangaShowNsfw}
          onchange={(ev) => settings.set("mangaShowNsfw", (ev.target as HTMLInputElement).checked)} /> Show 18+</label>
      </h2>
      {#if !settings.values.mangaRepos.length}
        <p class="body-small muted pad">Add a repo above to see extensions.</p>
      {/if}
      <ul class="list">
        {#each shownAvailable.filter((e) => !installedByPkg.has(e.pkg)) as e (e.pkg)}
          <li class="row">
            <SourceIcon url={e.iconUrl} />
            <div class="text">
              <div class="body-large">{cleanName(e.name)} {#if e.nsfw}<span class="nsfw label-small">18+</span>{/if}</div>
              <div class="body-small muted">{e.lang.toUpperCase()} · {e.version}</div>
            </div>
            {#if busy[e.pkg]}<div class="spinner tiny"></div>
            {:else}<button class="btn tonal" onclick={() => install(e)}><Icon name="download" size={18} />Install</button>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {/if}
  {/if}
</div>

<style>
  .tabs { display: flex; gap: 8px; padding: 0 24px; border-bottom: 1px solid var(--outline-variant); flex: none; }
  .tabs button { display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 16px; border: none; background: none; color: var(--on-surface-variant); font-weight: 500; border-bottom: 3px solid transparent; }
  .tabs button.on { color: var(--primary); border-bottom-color: var(--primary); }
  .list { list-style: none; margin: 0; padding: 8px 12px; }
  .row { display: flex; align-items: center; gap: 16px; padding: 10px 12px; border-radius: var(--radius-m); }
  a.row:hover { background: color-mix(in srgb, var(--on-surface) 6%, transparent); }
  .text { flex: 1; min-width: 0; }
  .actions { display: flex; flex: none; gap: 4px; }
  .actions .btn { flex: none; width: auto; }
  .repos { margin: 16px 24px 0; padding: 16px; border-radius: var(--radius-l); background: var(--surface-container-low); }
  .repos h2 { margin: 0 0 4px; }
  .repos p { margin: 0 0 8px; }
  .repo-row { display: flex; align-items: center; gap: 8px; color: var(--on-surface); }
  .repos-head { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 8px; margin-bottom: 4px; }
  .repos-head h2 { margin: 0; }
  .btn.small { padding: 4px 10px; min-height: 0; margin-left: auto; }
  .guide { margin: 8px 0 14px; padding: 16px 18px; border-radius: var(--radius-m); background: var(--surface-container); }
  .guide b { color: var(--on-surface); font-weight: 600; }
  .guide .lead { margin: 0 0 12px; color: var(--on-surface-variant); line-height: 1.5; }
  .steps { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 10px; color: var(--on-surface-variant); line-height: 1.5; }
  .steps li { display: flex; gap: 12px; align-items: flex-start; }
  .num {
    flex: none; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%;
    background: var(--primary-container); color: var(--on-primary-container); font-weight: 700; font-size: 0.8rem;
  }
  .guide p.muted { margin: 0; }
  .guide .warn { display: flex; gap: 8px; align-items: flex-start; margin: 0 0 10px; color: var(--on-surface-variant); }
  .guide .warn :global(.icon) { flex: none; margin-top: 1px; color: var(--primary); }
  .link { border: none; background: none; padding: 0; font: inherit; color: var(--primary); text-decoration: underline; cursor: pointer; }
  .add-msg { margin: 8px 0 0; }
  .add-msg.ok { color: var(--primary); }
  .url { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .add { display: flex; gap: 8px; margin-top: 8px; }
  .add .text-field { flex: 1; }
  .err { color: var(--error); word-break: break-word; }
  .section { display: flex; align-items: center; gap: 16px; margin: 20px 24px 0; color: var(--primary); }
  .nsfw-toggle { display: flex; align-items: center; gap: 6px; color: var(--on-surface-variant); font-weight: 400; }
  .nsfw { padding: 1px 6px; border-radius: 4px; background: var(--error-container); color: var(--on-error-container); vertical-align: 2px; }
  .pad { padding: 0 24px; }
  .empty.small { height: auto; padding: 24px; }
  .engine-off { display: flex; align-items: center; gap: 12px; margin: 12px 24px 0; padding: 12px 16px; border-radius: var(--radius-m); background: var(--surface-container-low); color: var(--on-surface-variant); }
  .engine-off :global(.icon) { flex: none; color: var(--primary); }
  .engine-off .body-small { flex: 1; }
  .engine-off .btn { flex: none; width: auto; }
  .pad + .list { padding-top: 0; }
  .btn.inline { margin-left: 4px; }
  .spinner.tiny { width: 24px; height: 24px; border-width: 3px; margin: 0 16px; }
</style>
