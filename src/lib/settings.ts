import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readJson, updateJson } from "./data-dir";
import { DEFAULT_SETTINGS, type Settings, type SettingsGroup } from "./settings-shared";

export const SETTINGS_TAG = "settings";
const FILE = "settings.json";
type Stored = Partial<{ [K in SettingsGroup]: Partial<Settings[K]> }>;

/** Keep only stored fields whose type matches the default, so a bad file can't break pages. */
function merge<T extends object>(base: T, over: unknown): T {
  if (!over || typeof over !== "object") return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, def] of Object.entries(base)) {
    const v = (over as Record<string, unknown>)[k];
    if (v === undefined) continue;
    if (Array.isArray(def) ? Array.isArray(v) : typeof v === typeof def) out[k] = v;
  }
  return out as T;
}

/** Current website settings (defaults + admin overrides). Cached; admin saves refresh it. */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("days");
  const stored = (await readJson<Stored>(FILE)) ?? {};
  return {
    contact: merge(DEFAULT_SETTINGS.contact, stored.contact),
    home: merge(DEFAULT_SETTINGS.home, stored.home),
    sections: merge(DEFAULT_SETTINGS.sections, stored.sections),
    site: merge(DEFAULT_SETTINGS.site, stored.site),
  };
}

/** Uncached read for the admin panel. */
export async function readSettingsFresh(): Promise<{ settings: Settings; customized: Record<SettingsGroup, boolean> }> {
  const stored = (await readJson<Stored>(FILE)) ?? {};
  return {
    settings: {
      contact: merge(DEFAULT_SETTINGS.contact, stored.contact),
      home: merge(DEFAULT_SETTINGS.home, stored.home),
      sections: merge(DEFAULT_SETTINGS.sections, stored.sections),
      site: merge(DEFAULT_SETTINGS.site, stored.site),
    },
    customized: { contact: !!stored.contact, home: !!stored.home, sections: !!stored.sections, site: !!stored.site },
  };
}

export function saveSettingsGroup<K extends SettingsGroup>(group: K, value: Settings[K] | null) {
  return updateJson<Stored, void>(FILE, () => ({}), (data) => {
    if (value === null) delete data[group];
    else data[group] = value;
  });
}
