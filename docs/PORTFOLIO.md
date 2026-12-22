# Public GitScope demo

This branch builds a static edition of the dashboard with a dated selection of public GitHub repositories. It needs no credentials, login, database or running API. Favorites are stored in this browser only. Clearing site data removes them.

Use Node.js 24 and run `npm ci --include=dev`, `npm test` and `npm run build:portfolio`. Serve only `dist/` on Render as a Static Site. The regular build remains separate and requires its own backend. The production Blueprint creates paid resources and is not used by this demo.

The committed snapshot in `shared/portfolio.json` is refreshed manually with `npm run collect:portfolio`. Review the changes, rerun the tests and build, then deploy this branch. A normal build never contacts the GitHub API.

The collector selects public repositories across three star ranges, using the ai and llm topics. It deliberately mixes large, small and less recently updated projects. This selection does not estimate the whole GitHub population. The original scoring rules use the metadata available at collection time. No star history or README is inferred. Historical growth contributes no bonus. The three supported languages are Portuguese, English and Spanish.
