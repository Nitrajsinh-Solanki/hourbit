# Hourbit test strategy

Hourbit runs its automated regression suite with Node's built-in test runner. The `test` script discovers every `tests/*.test.mjs` file, so new regression files are included without a separate test manifest.

## Commands

Run the full suite and quality checks from the repository root:

```sh
npm ci
npm test
npm run lint
npm run typecheck
npm run build
```

GitHub Actions runs the test, lint, typecheck, and build checks on Node.js 22 for pull requests targeting `master`.

## Coverage layers

| Layer | What it checks | Current approach |
| --- | --- | --- |
| Pure unit tests | Calendar/date conversions, expense calculations, AI parsing and utility behavior | Node tests import the real `app/lib/*.mjs` modules |
| Regression contracts | UI and route behavior that has previously regressed | Tests inspect targeted source files and assert the expected contract |
| API security inventory | Protected feature namespaces and admin endpoints continue to call their shared authorization guards | `tests/api-security-regression.test.mjs` discovers route files dynamically |
| Static quality gates | Type safety, lint regressions and production compilation | Existing CI jobs |

The domain boundary suite includes leap years, impossible dates, India timezone day/month rollovers, midnight/noon/23:59 conversions, invalid wall-clock input, malformed transaction rows, rounding, output caps, and completed-month projections.

The API security suite checks that the personal-data namespaces (`ai`, `diary`, `expenses`, `quiz`, `todo`, `typing`, and `work`) retain `requireAuth`, admin routes retain `requireAdmin`, account-only auth endpoints remain protected, and authentication/rate-limit safeguards stay present in login and OTP/password-recovery flows.

## Important limitation

Source-contract tests are not a substitute for sending HTTP requests to a running Next.js server. They do not prove MongoDB transaction behavior, cookie handling in a real browser, concurrent requests, database isolation, or end-to-end user journeys.

Those behaviors should be exercised with a dedicated disposable test database and an isolated test configuration before introducing API integration and browser end-to-end suites. Production credentials or real user data must never be used in tests. The current CI workflow supplies placeholder secrets and does not connect to a production database.

## Adding a test

- Prefer importing a pure utility and asserting observable inputs/outputs over copying its implementation into a test.
- For source-contract checks, assert a user-visible or security-critical contract and explain the regression it prevents.
- Keep test fixtures deterministic; use explicit ISO dates and explicit timezones instead of the machine's local timezone.
- Do not make tests depend on real email delivery, external AI providers, production services, or personal accounts.
- Add new `*.test.mjs` files under `tests/`; `npm test` discovers them automatically.
