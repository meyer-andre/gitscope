// Static build only. No accounts, network API, or cross-device identifiers.
import snapshot from "../../shared/portfolio.json" with { type: "json" };
import { buildProject, filterProjects } from "../../server/lib/project-service.js";
import { localizeProjectResponse } from "../../server/lib/project-localizer.js";
import { defaultLocale, localeStorageKey } from "../i18n/locales.js";

const key = "gitscope.portfolio.watchlist.v1";
const catalog = snapshot.projects.map((item) => buildProject(item)).filter(Boolean);
const byId = new Map(catalog.map((item) => [item.id, item]));
const freshness = {
  source: "github",
  status: "snapshot",
  last_collected_at: snapshot.collectedAt,
};
const stats = {
  repositories_total: catalog.length,
  stars_total: catalog.reduce((total, item) => total + item.stars_count, 0),
  language_total: new Set(catalog.map((item) => item.language).filter(Boolean)).size,
  average_score: Math.round(catalog.reduce((s, item) => s + item.metrics.score, 0) / catalog.length),
  freshness,
};

let memory = new Set();
let storageAvailable = true;
function readSaved() {
  if (!storageAvailable) return memory;
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(ids)) memory = new Set(ids.filter((id) => byId.has(id)));
  } catch {
    // Storage may be disabled in private browsing.
  }
  return memory;
}

function localize(payload) {
  let locale = defaultLocale;
  try {
    locale = localStorage.getItem(localeStorageKey) || locale;
  } catch {
    // Fall back to the default language when storage is disabled.
  }
  return localizeProjectResponse(payload, locale);
}

export function fetchProjects(filters = {}) {
  const saved = readSaved();
  return localize(filterProjects(
    catalog.map((item) => ({ ...item, saved: saved.has(item.id) })),
    { ...filters, watchlist_only: String(filters.watchlist_only) },
    freshness
  ));
}

export function fetchProject(id) {
  if (!byId.has(id)) throw new Error("Unknown repository");
  return localize({ ...byId.get(id), saved: readSaved().has(id), freshness });
}

export function fetchStats() {
  return { ...stats, watchlist_total: readSaved().size };
}

export function fetchWatchlist() {
  return { project_ids: [...readSaved()] };
}

function toggle(id, save) {
  if (!byId.has(id)) throw new Error("Unknown repository");
  const ids = readSaved();
  if (save) ids.add(id);
  else ids.delete(id);
  const project_ids = [...ids];
  try {
    localStorage.setItem(key, JSON.stringify(project_ids));
  } catch {
    storageAvailable = false; // Keep this session usable even if storage is full.
  }
  return { project_ids };
}

export const addWatchlistItem = (id) => toggle(id, true);
export const removeWatchlistItem = (id) => toggle(id, false);
