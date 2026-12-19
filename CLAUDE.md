# Repo standards (read before adding or editing tests)

Playwright + TypeScript. Targets only public practice sites:
- Web: https://www.saucedemo.com (project `e2e`)
- API: https://restful-booker.herokuapp.com (project `api`)

Never add real companies, real people or private data. Credentials in `test-data/` are the sites' published demo values.

## Layout (where things go)
- `pages/` Page Objects. One class per page. Locators are `readonly` fields built in the constructor; methods are user actions. Methods that assert are named `expectXxx` (the lint rule counts them as assertions).
- `fixtures/index.ts` E2E fixtures (page objects, `loggedInInventory`). `fixtures/api.ts` API fixtures (`bookingApi`, `createdBooking`, worker-scoped `token`).
- `clients/` Typed API wrappers. No assertions inside clients.
- `tests/e2e/*.spec.ts`, `tests/api/*.spec.ts` Specs. Import `test`/`expect` from `fixtures`, never from `@playwright/test` (except in `playwright.config.ts`).
- `test-data/` Static data and builders. No data inline in specs when it is reused.

## Rules (marked [lint] = enforced by `npm run lint`; the rest are enforced by review)
1. [lint] No `waitForTimeout`, `networkidle`, `page.pause`, `{ force: true }`, `.only`. Wait with web-first assertions (`await expect(locator).toBeVisible()`).
2. [lint for raw locators] Locator priority: `getByRole` -> `getByLabel` -> `getByPlaceholder` -> `getByText` -> `getByTestId` (configured as `data-test`) as last resort. No CSS/XPath selectors (`page.locator()` is a lint error). Specs must import from `fixtures` (lint-enforced). For repeated elements, scope: `items.filter({ hasText }).getByRole(...)`.
3. Assert on the page, not on values you already read: use `expect(locator).toHaveText(...)`, not `expect(await locator.textContent())`. Only exception: arithmetic across several labels, after waiting web-first (see `CheckoutPage.amount`).
4. Every test is independent and runs in parallel (`fullyParallel`). No shared state, no ordering. Never depend on another test.
5. API tests create their own data with `buildBooking()` (unique `firstname`) or the `createdBooking` fixture, and clean up. Never assert on list sizes or IDs you did not create: the public instance is shared.
6. Assert API response shape (types, nested fields), not only the status code.
7. restful-booker quirks are asserted as-is and commented: DELETE -> 201, bad `/auth` credentials -> 200 `{reason}`, missing token -> 403. Do not add tests that lock in its 500s on malformed bodies.
8. Do not use `performance_glitch_user` or other deliberately slow behavior to justify longer timeouts. Do not raise timeouts to hide flakiness.
9. Retries exist only in CI (config). A test that needs a retry locally is broken; fix it.

## Adding a test
- New E2E: add/extend a page object in `pages/`, expose it in `fixtures/index.ts`, write the spec in `tests/e2e/`.
- New API: add a method to `clients/BookingClient.ts` if needed, write the spec in `tests/api/`.
- Keep totals inside the targets: 15-20 E2E, 8-10 API (check with `npx playwright test --list --project=e2e|api`).

## Definition of done (run all; show the output)
```bash
npm run lint
npm run typecheck
npx playwright test --repeat-each=2   # no flaky tests against the live sites
```
Commit small, one concern per commit, imperative message (`feat(e2e): ...`, `fix: ...`, `ci: ...`, `docs: ...`).

## Commands
- `npm test` all; `npm run test:e2e`; `npm run test:api`; `npm run report` opens the last HTML report.
- Locally: HTML reporter, no retries. With `CI=1`: blob + github reporters, 2 retries, 2 workers.
