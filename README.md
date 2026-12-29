# GitScope

[Explore the public demo](https://gitscope.codes/) · [Demo source](https://github.com/meyer-andre/gitscope/tree/feat/portfolio-demo) · [Full application](https://github.com/meyer-andre/gitscope/tree/main)

[![CI](https://github.com/meyer-andre/gitscope/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/meyer-andre/gitscope/actions/workflows/ci.yml)
[![CodeQL](https://github.com/meyer-andre/gitscope/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/meyer-andre/gitscope/actions/workflows/codeql.yml)

Which open-source AI projects are worth a closer look? GitScope uses GitHub repository data to compare popularity, recent activity and the evidence behind each project's ranking.

**Try it in the demo.** Filter by Python, compare two repositories with different star counts and open their details. Look at the last update and the reasons behind each score. Save a favorite, then switch to the watchlist to find it again. The interface supports English, Portuguese and Spanish.

## What the demo shows

The December 22, 2026 snapshot contains **190 public repositories**. GitHub reported 17 distinct primary languages. Python accounts for 80 repositories, TypeScript for 28 and Jupyter Notebook for 22. Another 17 repositories have no recorded primary language.

The [collection script](https://github.com/meyer-andre/gitscope/blob/feat/portfolio-demo/scripts/collect-portfolio.mjs) selects projects tagged `ai` or `llm` across three star ranges. It excludes forks and archived repositories and deduplicates by GitHub ID. The sample deliberately includes both large and lesser-known projects, so its language counts describe this collection only.

| Feature | [Public demo](https://gitscope.codes/) | Full application |
| --- | --- | --- |
| Data | A dated JSON snapshot bundled with the site | GitHub API data stored in PostgreSQL |
| Refresh | Manual collection and rebuild | Scheduled synchronization every six hours in the Render configuration |
| Favorites | Stored in this browser, without signing in | Private watchlist linked to an account |
| Access | Static site | Express API with email sign-in codes |
| History | One observation per project | Daily snapshots support growth comparisons |

Clearing site data removes local favorites. See the [demo guide](https://github.com/meyer-andre/gitscope/blob/feat/portfolio-demo/docs/PORTFOLIO.md) for the build and refresh procedure.

## How the ranking works

The [scoring logic](server/lib/repo-analyzer.js) uses four weighted signals. The weights are explicit design choices. The score helps prioritize a manual review, and a high score alone says little about code quality or future adoption.

| Signal | Weight | Inputs |
| --- | ---: | --- |
| Traction | 30% | Stars and 30-day growth when available |
| Activity | 25% | Days since the last update and open issue count |
| Clarity | 20% | Classification confidence and supporting reasons |
| Commercial potential | 25% | Commercial signals, classification confidence and growth |

The demo has no historical star counts, so growth contributes no bonus. For example, a project can have many stars and still score poorly on activity if its last update was months ago.

## Architecture

```mermaid
flowchart LR
  GitHub[GitHub API] --> Sync[Scheduled collection]
  Sync --> Analyze[Validate, classify and score]
  Analyze --> DB[(PostgreSQL)]
  UI[React client] --> API[Express API]
  API --> Cache[Read cache]
  Cache --> DB
  API --> Email[Resend]
```

The full application serves searches from its cache and database. If GitHub is temporarily unavailable, users can browse previously collected records. The static demo reuses the analysis and filtering logic in the browser.

## Local development

Choose one setup. Both use Node.js 24 and npm. Run each command from the repository root after cloning.

### Static demo

The demo needs no database, account or API credentials.

```bash
git clone --branch feat/portfolio-demo --single-branch https://github.com/meyer-andre/gitscope.git gitscope-demo
cd gitscope-demo
npm ci --include=dev
npm run build:portfolio
npm run preview
```

Open the local URL printed by Vite. This build reads the committed snapshot and leaves it unchanged.

### Full application

Install Docker with Docker Compose for PostgreSQL 16. The React client uses Vite, and the Node.js API uses Express, Zod and the PostgreSQL driver `pg`.

```bash
git clone https://github.com/meyer-andre/gitscope.git
cd gitscope
npm ci
cp .env.example .env
docker compose up -d
```

Use the local database settings in `.env.example`. Set `AUTH_SECRET` in `.env` to a unique random value and `APP_ORIGIN` to `http://localhost:5173`. Keep credentials out of version control. Once PostgreSQL is ready, load the sample data and start the API.

```bash
npm run db:migrate
npm run db:seed:sample
npm run dev:api
```

In another terminal, run `npm run dev` from the same directory and open [localhost:5173](http://localhost:5173). Vite forwards API requests to port 3001. In local development, when email delivery is unconfigured, sign-in codes appear in the API terminal.

### GitHub synchronization

The sample data works without a GitHub token. To collect fresh data for the full application, set `GITHUB_TOKEN` in your local environment. Preview the collection with a dry run before writing to PostgreSQL.

```bash
npm run sync:github:ai-broad -- --dry-run
npm run sync:github:ai-broad
```

Repeated imports update existing repository records and daily snapshots. The collector validates API responses and handles rate limits and retries.

## Quality checks

```bash
npm test
npm run build
```

The Vitest suite covers data mapping, repeat imports, filtering, authentication, watchlists, quotas and localization. Tests use mocked GitHub responses. On the demo branch, also run `npm run build:portfolio` to verify the static build.

## Deployment

The [Render Blueprint](render.yaml) provisions paid resources for the full application, including a web service, a PostgreSQL database and a scheduled job. Configure production credentials through the hosting provider. For the static demo, deploy only the `dist/` directory produced by `npm run build:portfolio`.

[Operations](docs/OPERATIONS.md) · [Launch checklist](docs/LAUNCH_CHECKLIST.md) · [Security baseline](docs/SECURITY_BASELINE.md) · [Privacy](PRIVACY.md)

## Contributing and license

Read the [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md). GitScope is available under the [MIT License](LICENSE).
