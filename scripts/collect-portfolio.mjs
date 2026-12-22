// Refresh the public portfolio snapshot without credentials, .env, or a database.
import { writeFile } from "node:fs/promises";

// Three disjoint star bands capture popular, smaller inactive, and widely forked projects.
// This is a curated cross-section, not a representative sample of GitHub as a whole.
const searches = [
  { topic: "ai", stars: ">500", sort: "stars", order: "desc", limit: 75 },
  { topic: "llm", stars: "20..120", sort: "updated", order: "asc", limit: 65 },
  { topic: "llm", stars: "150..500", sort: "forks", order: "desc", limit: 50 },
];
const repositories = new Map();
for (const { topic, stars, sort, order, limit } of searches) {
  const url = new URL("https://api.github.com/search/repositories");
  url.search = new URLSearchParams({
    q: `topic:${topic} stars:${stars} archived:false fork:false is:public`,
    sort,
    order,
    per_page: String(limit),
  });
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "GitScope-Portfolio" },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GitHub search for ${topic} failed (HTTP ${response.status})`);
  const { items, incomplete_results } = await response.json();
  if (incomplete_results || !items?.length) throw new Error(`Incomplete GitHub results for ${topic}`);
  for (const repo of items) {
    if (repo.private === false && !repo.archived && !repo.fork) repositories.set(repo.id, repo);
  }
}

const collectedAt = new Date();
const projects = Array.from(repositories.values(), (repo) => {
  const ageMs = collectedAt.getTime() - Date.parse(repo.updated_at);
  const counts = [repo.stargazers_count, repo.forks_count, repo.open_issues_count];
  if (!Number.isSafeInteger(repo.id) || !repo.name || !repo.owner?.login ||
      !Number.isFinite(ageMs) || !counts.every((n) => Number.isInteger(n) && n >= 0)) {
    throw new Error("Invalid public repository metadata");
  }
  return {
    id: String(repo.id),
    githubId: repo.id,
    name: repo.name,
    owner: repo.owner.login,
    description: repo.description ?? "",
    language: repo.language ?? "",
    topics: (repo.topics ?? []).slice().sort(),
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    issues: repo.open_issues_count,
    updatedAt: repo.updated_at,
    updatedDaysAgo: Math.max(0, Math.floor(ageMs / 86400000)),
    starGrowth30d: null,
    signals: [],
    commercialSignals: [],
    risks: [],
  };
}).sort((a, b) => b.stars - a.stars || a.githubId - b.githubId);

if (projects.length < 100) throw new Error("Too few public repositories to replace the snapshot");
const output = new URL("../shared/portfolio.json", import.meta.url);
await writeFile(output, JSON.stringify({ collectedAt, projects }, null, 2) + "\n");
console.log(`Saved ${projects.length} public repositories at ${collectedAt.toISOString()}`);
