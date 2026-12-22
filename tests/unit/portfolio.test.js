import { afterEach, expect, test, vi } from "vitest";
import snapshot from "../../shared/portfolio.json";
import * as demo from "../../src/lib/portfolio-api.js";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

test("the public snapshot uses real IDs and timestamps without inventing history", () => {
  const stats = demo.fetchStats();
  expect(stats.freshness.last_collected_at).toBe(snapshot.collectedAt);
  expect(stats.repositories_total).toBeGreaterThan(0);
  expect(stats.repositories_total).toBe(demo.fetchProjects().total);
  for (const item of demo.fetchProjects({ sort: "recent" }).items) {
    const source = snapshot.projects.find((p) => p.id === item.id);
    expect(item.github_id).toBe(source.githubId);
    expect(item.updated_at_github).toBe(source.updatedAt);
    expect(item.growth_7d).toBeNull();
    expect(item.growth_30d).toBeNull();
    expect(item.readme_excerpt).toBe("");
  }
});

test("search, language filters and pagination all run without a backend", () => {
  const first = demo.fetchProjects({ page_size: 1, sort: "stars" }).items[0];
  const second = demo.fetchProjects({ page: 2, page_size: 1, sort: "stars" }).items[0];
  expect(first.id).not.toBe(second.id);
  expect(first.stars_count).toBeGreaterThanOrEqual(second.stars_count);
  expect(demo.fetchProjects({ search: first.repo_name }).items.map((p) => p.id)).toContain(first.id);
  const lang = demo.fetchProjects().available_filters.languages[0];
  const matches = demo.fetchProjects({ language: [lang] }).items;
  expect(matches.length).toBeGreaterThan(0);
  expect(matches.every((p) => p.language === lang)).toBe(true);
});

test("watchlist survives reload, is private to one browser and can be cleared", async () => {
  const store = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) });
  const { id } = demo.fetchProjects().items[0];
  demo.addWatchlistItem(id);
  vi.resetModules();
  const next = await import("../../src/lib/portfolio-api.js");
  expect(next.fetchProject(id).saved).toBe(true);
  expect(next.fetchProjects({ watchlist_only: true }).items.map((p) => p.id)).toEqual([id]);
  next.removeWatchlistItem(id);
  expect(next.fetchWatchlist().project_ids).toEqual([]);
  expect(next.fetchStats().watchlist_total).toBe(0);
});
