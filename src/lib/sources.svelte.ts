// Installed JS sources and the source index, shared across screens. Novel and manga plugins
// both live here; screens pick one kind (Browse → Novels / Browse → Manga).
import { api, errorText, type IndexEntry, type InstalledSource, type SourceInfo } from "./api";
import { toast } from "./components/Toasts.svelte";

export type SourceKind = "novel" | "manga";

/** Semver-ish compare: is `a` newer than `b`? */
export function newer(a: string, b: string): boolean {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

class SourcesStore {
  installed = $state<InstalledSource[]>([]);
  loaded = $state(false);
  /** Novel index + Kizuna's JS manga index (each entry says its kind); null until loaded. */
  index = $state<IndexEntry[] | null>(null);
  indexError = $state<string | null>(null);
  /** Plugin ids with an install/update/remove running. */
  busy = $state<Record<string, boolean>>({});
  private indexLoading = false;

  get valid(): SourceInfo[] {
    return this.installed.filter((s): s is InstalledSource & SourceInfo => !!s.id) as SourceInfo[];
  }

  byId(id: string): SourceInfo | undefined {
    return this.valid.find((s) => s.id === id);
  }

  ofKind(kind: SourceKind): SourceInfo[] {
    return this.valid.filter((s) => (s.kind ?? "novel") === kind);
  }

  indexOfKind(kind: SourceKind): IndexEntry[] {
    return (this.index ?? []).filter((e) => (e.kind ?? "novel") === kind);
  }

  installedVersion(pluginId: string): string | undefined {
    return this.valid.find((s) => s.pluginId === pluginId)?.version;
  }

  /** Index entries of a kind with a newer version than the installed one. */
  updates(kind: SourceKind): IndexEntry[] {
    return this.indexOfKind(kind).filter((e) => {
      const v = this.installedVersion(e.id);
      return v !== undefined && newer(e.version, v);
    });
  }

  async refresh() {
    this.installed = await api.sourcesInstalled();
    this.loaded = true;
  }

  /** Loads the index once (again after an error, via `retry`). */
  async loadIndex(retry = false) {
    if (this.indexLoading || (this.index !== null && !retry) || (this.indexError !== null && !retry)) return;
    this.indexLoading = true;
    this.indexError = null;
    try {
      this.index = await api.sourcesIndex();
    } catch (e) {
      this.indexError = errorText(e);
    } finally {
      this.indexLoading = false;
    }
  }

  async install(entry: IndexEntry) {
    this.busy[entry.id] = true;
    try {
      const info = await api.sourceInstall(entry);
      await this.refresh();
      toast(`Installed ${info.name} ${info.version}`);
    } catch (e) {
      toast(`Couldn't install ${entry.name}: ${errorText(e)}`, undefined, 8000);
    } finally {
      this.busy[entry.id] = false;
    }
  }

  async uninstall(pluginId: string, name: string) {
    const src = this.valid.find((s) => s.pluginId === pluginId);
    if (!src) return;
    this.busy[pluginId] = true;
    try {
      await api.sourceUninstall(src.id);
      await this.refresh();
      toast(`Removed ${name}`);
    } catch (e) {
      toast(errorText(e));
    } finally {
      this.busy[pluginId] = false;
    }
  }
}

export const sources = new SourcesStore();
