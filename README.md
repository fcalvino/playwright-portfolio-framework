# Playwright + TypeScript test automation portfolio

A small, opinionated test framework that runs against **public practice sites only**:

| Layer | Target | Tests |
|-------|--------|-------|
| E2E (web) | [saucedemo.com](https://www.saucedemo.com) | 19: login (positive and negative), cart, checkout |
| API | [restful-booker](https://restful-booker.herokuapp.com) | 10: CRUD, schema validation, auth failures, 404 |

No real companies or private data. Credentials are the demo values published by those sites.

## Architecture

```
pages/            Page Object Model (LoginPage, InventoryPage, CartPage, CheckoutPage)
fixtures/         index.ts (E2E fixtures), api.ts (API fixtures: client, token, createdBooking)
clients/          Typed restful-booker client (no assertions)
tests/e2e/        login / cart / checkout specs
tests/api/        booking CRUD + authorization specs
test-data/        users, products, booking builder
.github/workflows/playwright.yml   4-shard CI + merged report
CLAUDE.md         Repo standards so an agent can add tests without breaking the rules
```

Two Playwright projects (`e2e`, `api`) share one config: `playwright.config.ts`.

## Run locally

Requires Node 20.19+, 22.13+ or 24+ (ESLint 10 `engines`); developed on Node 26.

```bash
npm ci
npx playwright install chromium
npm test              # everything
npm run test:e2e
npm run test:api
npm run report        # open the HTML report
npm run lint && npm run typecheck
```

## Run in CI

`.github/workflows/playwright.yml` runs on push to `main`, pull requests and manual dispatch.

Prerequisite: the workflow file must be on the repository's default branch (`main`) for the *Run workflow* button to appear and for pushes to trigger it.

0. `static-checks` runs lint and typecheck in parallel with the test shards.
1. `plan` decides the shard count (4 by default).
2. `test` is a matrix of shards (`--shard=i/4`, `fail-fast: false`); each uploads `blob-report-<i>`.
3. `merge-reports` downloads all blobs, runs `playwright merge-reports --reporter html` and uploads the `playwright-report` artifact.

To measure the baseline without sharding: Actions -> *Playwright Tests* -> *Run workflow* -> `shard_total = 1`.

## Technical decisions

- **No fixed waits.** `waitForTimeout`, `networkidle` and `force: true` are lint errors (`eslint-plugin-playwright`); synchronization is web-first assertions.
- **Locators by role/placeholder/text.** `data-test` (via `getByTestId`) is the documented last resort, used where saucedemo exposes no accessible name: error banner, cart link/badge, inventory items, sort control and the price summary labels.
- **`fullyParallel: true`.** Sharding then balances by test rather than by file, so shards stay even.
- **Retries only in CI**, `trace: 'on-first-retry'`. Locally a flaky test fails loudly.
- **Reporters:** HTML locally; `blob` + `github` in CI so shard results can be merged into one report.
- **E2E login via UI fixture** (`loggedInInventory`). Login is fast and a `storageState` setup project would re-run on every shard.
- **API isolation.** The public restful-booker instance is shared and reset periodically, so each test creates a uniquely named booking and deletes it; no assertion depends on global state. The admin token is a worker-scoped fixture.
- **Documented API quirks are asserted as-is:** DELETE returns 201, bad `/auth` credentials return 200 with `{ reason }`, missing token returns 403. Malformed-body 500s are deliberately not locked in.
- **Pinned dependencies** (exact versions + lockfile) for reproducible CI.

## CI timings: with vs. without sharding

> These must come from real GitHub Actions runs. Fill the CI table after pushing the repo; nothing in it has been measured yet.

**CI (GitHub Actions, `ubuntu-latest`) - to be completed**

| Run | Shards | Wall-clock (workflow) | Slowest shard | Notes |
|-----|--------|-----------------------|---------------|-------|
| 1 | 1 | _pending_ | n/a | dispatch with `shard_total=1` |
| 2 | 4 | _pending_ | _pending_ | default |
| 3 | 1 | _pending_ | n/a | repeat to see variance |
| 4 | 4 | _pending_ | _pending_ | repeat to see variance |

How to fill it: run both variants a few times, then read durations from the run page, or with
`gh run list --workflow "Playwright Tests" --json databaseId,displayTitle,startedAt,updatedAt` and `gh run view <id> --json jobs`.
Manual runs are never cancelled by other runs. Wall-clock for 4 shards = `plan` + slowest `test` shard + `merge-reports` (lint/typecheck run alongside, not inside, the shards). Expect fixed overhead (checkout, `npm ci`, browser install) in every shard to limit the speedup on a suite this small.

**Local reference (one machine, `CI=1` mode with 2 workers, shards run one after another) - indicative only, not CI**

| Config | Tests | Time |
|--------|-------|------|
| Unsharded | 29 | 12.5 s |
| Shard 1/4 | 8 | 3.7 s |
| Shard 2/4 | 7 | 3.1 s |
| Shard 3/4 | 7 | 4.9 s |
| Shard 4/4 | 7 | 4.4 s |

In parallel on separate machines the wall-clock is bounded by the slowest shard (4.9 s here) plus per-shard setup, which these local runs do not include.
