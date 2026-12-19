# Playwright + TypeScript test automation portfolio

[![Playwright Tests](https://github.com/fcalvino/playwright-portfolio-framework/actions/workflows/playwright.yml/badge.svg?branch=main)](https://github.com/fcalvino/playwright-portfolio-framework/actions/workflows/playwright.yml?query=branch%3Amain)

## What this repo shows

- **Page Object Model and fixtures:** pages and test setup live in one place, so specs read like the user's steps.
- **Typed API client:** one small client for restful-booker, with tests that create and clean up their own data.
- **CI with sharding and combined reports:** 4 parallel shards whose results merge into a single HTML report.
- **Written standards for agents:** `CLAUDE.md` plus lint rules let an AI agent add tests without breaking the conventions.
- **Honest measurements:** real CI timings, including that sharding did not speed up a suite this small.

A small, opinionated test framework that runs against **public practice sites only**:

| Layer | Target | Tests |
|-------|--------|-------|
| E2E (web) | [saucedemo.com](https://www.saucedemo.com) | 20: login (positive and negative), cart, checkout, 1 visual snapshot |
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

## Visual tests

`tests/e2e/visual.spec.ts` compares the saucedemo login page with a baseline image using `toHaveScreenshot`.

- Baselines live in `tests/e2e/visual.spec.ts-snapshots/` and are **Linux-only** (`*-e2e-linux.png`), generated on the same `ubuntu-latest` image CI uses, because fonts and anti-aliasing differ between operating systems.
- On macOS/Windows the visual test is skipped locally (not failed). CI is the source of truth.
- A small tolerance (`maxDiffPixelRatio: 0.01`) is set in `playwright.config.ts`.

**Update the baselines** after an intentional UI change:
1. Actions -> *Update visual snapshots* -> *Run workflow* (set `ref` to your branch).
2. Download the `visual-snapshots` artifact from the run and review the images.
3. Copy them into `tests/e2e/visual.spec.ts-snapshots/` and commit.

Or with Docker, using the image that matches the installed Playwright version:
```bash
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble \
  sh -c "npm ci && npx playwright test tests/e2e/visual.spec.ts --project=e2e --update-snapshots"
```
(The Docker route was not exercised for this repo; the workflow is the verified path.)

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

Measured on GitHub Actions (`ubuntu-latest`, 2026-12-19), 29 tests (before the visual test was added). Wall-clock is the run's `createdAt` to `updatedAt`, so it includes runner queue time; per-job durations are `startedAt` to `completedAt`. Lint/typecheck run as a separate parallel job and are not part of any shard.

| Run | Trigger | Shards | Wall-clock | Test job(s) | Merge | Result |
|-----|---------|--------|-----------:|-------------|------:|--------|
| 1 | dispatch | 1 | 97 s | 52 s | 9 s | pass |
| 2 | dispatch | 4 | 84 s | 26 / 29 / 34 / 46 s (slowest 46 s) | 14 s | pass |
| 3 | dispatch | 1 | 64 s | 30 s | 10 s | pass |
| 4 | dispatch | 4 | 102 s | 33 / 45 / 29 / 26 s (slowest 45 s) | 11 s | pass |
| 5 | push to `main` | 4 | 95 s | 34 / 36 / 40 / 50 s (slowest 50 s) | 9 s | pass |

| Config | Runs | Wall-clock (range) | Wall-clock (mean) | Slowest test job (range) |
|--------|-----:|--------------------|------------------:|--------------------------|
| 1 shard | 2 | 64-97 s | 81 s | 30-52 s |
| 4 shards | 3 | 84-102 s | 94 s | 45-50 s |

**Reading:** at this suite size (29 tests, about 4.5 s of test time unsharded on a laptop) sharding gave **no measurable speedup**; the 4-shard runs were, if anything, slightly slower. Each job spends most of its time on checkout, `npm ci` and the Chromium install, and the 4-shard workflow also waits on the merge job plus the slowest of four runners. With only 2-3 runs per configuration and run-to-run variance (the two 1-shard runs differ by 33 s) the difference between configurations is within noise; the honest conclusion is "sharding does not pay off yet". It starts to pay off when test time per shard dominates the fixed setup cost, i.e. a much larger suite. The workflow keeps sharding because the structure (blob reports, merge, artifact) is the point of the portfolio and scales as tests are added.

To reproduce: Actions -> *Playwright Tests* -> *Run workflow* with `shard_total` = 1 or 4, or `gh workflow run playwright.yml -f shard_total=1`, then
`gh run view <id> --json createdAt,updatedAt,jobs`. Manual runs are never cancelled by other runs.

**Local reference (one machine, `CI=1` mode with 2 workers, shards run one after another) - indicative only, not CI**

| Config | Tests | Time |
|--------|-------|------|
| Unsharded | 29 | 12.5 s |
| Shard 1/4 | 8 | 3.7 s |
| Shard 2/4 | 7 | 3.1 s |
| Shard 3/4 | 7 | 4.9 s |
| Shard 4/4 | 7 | 4.4 s |

In parallel on separate machines the wall-clock is bounded by the slowest shard (4.9 s here) plus per-shard setup, which these local runs do not include.
