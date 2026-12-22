# Hourbit — Repository Code Review

**Review baseline:** `master` at `682a7034aff05e2e3a661ee6842cf23f2fa941ba`  
**Fix branch:** `fix/hourbit-review-hardening`  
**Review date:** 2026-12-23  
**Scope:** Repository tree, Next.js API routes, authentication helpers, MongoDB models, finance/expense flows, quiz and typing flows, date utilities, tests and deployment configuration.

## Executive summary

The review identified security and data-integrity weaknesses in OTP generation/reset, rate-limit concurrency, admin authorization consistency, quiz submission validation, wallet mutations, legacy API authorization and typing-result ingestion. Fixes for the items marked **Fixed in this branch** have been committed to the review branch, not to `master`.

This is a source review, not a certification that the whole application is production-safe. A complete dependency-backed build, typecheck, lint run, integration tests and manual workflow verification are still required.

## Priority 0 — Critical

No remaining P0 finding is being declared resolved solely from source inspection. The password-reset route now enforces a one-time, expiring server-side verification proof and consumes it atomically.

## Priority 1 — High

| ID | Area | Finding / impact | Status |
|---|---|---|---|
| H-01 | Password reset | A previously verified reset proof could be replayed by concurrent reset requests; expired proof handling also needed a strict time bound. | **Fixed in this branch:** conditional atomic update consumes the proof once, checks OTP expiry, rejects future/expired verification timestamps, and increments a token version so previously issued sessions are revoked after password reset or password change. |
| H-02 | OTP generation | OTPs were generated with `Math.random()`, which is not a cryptographically secure random source. | **Fixed in this branch:** OTP generation uses Node's cryptographic `randomInt` for registration verification, password recovery and authenticated password-change OTPs. |
| H-03 | Rate limiting | First-window creation used an upsert that could overwrite a concurrent request's counter with `count: 1`, allowing bursts to bypass limits. | **Fixed in this branch:** expired-window reset and unique-key first creation are handled separately; duplicate-key races retry against the active counter. |
| H-04 | Admin authorization | Several admin routes duplicated JWT-role-only guards, which did not consistently re-check current account status, device bans or role changes made after token issuance. | **Fixed in this branch:** admin route guards use the shared `requireAdmin` authorization path, including bulk deletion and admin session management; the shared guard now refreshes the role from the database so stale JWT role claims cannot preserve admin access after demotion. |
| H-05 | Quiz submissions | The submit endpoint accepted loosely shaped payloads and trusted the client `hintUsed` flag, allowing hint/review state to be spoofed. | **Fixed in this branch:** request shape, question IDs, answer types/lengths and time values are validated; hint usage and penalty are derived only from server-stored session state. |
| H-06 | Wallet consistency | Editing/deleting a transaction updated wallet and transaction documents separately; invalid payment methods and concurrent requests could corrupt balances. Single and batch deletion could clamp a negative balance to zero and hide a deficit; transaction date checks also needed to use the Asia/Kolkata calendar rather than the server timezone. | **Fixed in this branch:** single edit/delete and batch delete use MongoDB transactions, validate methods/amounts/dates, compare calendar dates in Asia/Kolkata, and reject changes that would make a balance negative. |
| H-07 | Admin bulk deletion | User deletion previously ran the parent delete and best-effort child cleanup in parallel, swallowed cleanup failures, and omitted several user-owned collections. This could leave private orphaned records. | **Fixed in this branch:** deletes related work, diary, finance, typing, todo and quiz records plus the user inside one MongoDB transaction; caps each request at 100 users. |

## Priority 2 — Medium

| ID | Area | Finding / impact | Status |
|---|---|---|---|
| M-01 | Typing results | The result endpoint verified the JWT directly, bypassing the shared account suspension and device-ban checks; numeric fields were insufficiently constrained. | **Fixed in this branch:** uses `requireAuth` and validates timer, mode, WPM, accuracy, errors and character counts. |
| M-02 | Protected API consistency | Several feature routes previously verified JWTs directly, bypassing current account/device status checks. | **Mostly fixed in this branch:** admin, diary, todo, typing, work, current-user and session endpoints now use the shared guard. Auth profile and password-change handlers retain their own equivalent checks and should be consolidated in a follow-up pass. |
| M-03 | OTP storage | OTP values were stored as plaintext in the user document, so a database read compromise could expose valid codes. | **Fixed in this branch:** new OTPs are stored as HMAC-SHA256 digests (using `OTP_SECRET`, falling back to `JWT_SECRET`); verification uses constant-time comparison and accepts legacy plaintext codes during rollout. |
| M-04 | Financial workflow coverage | The single-transaction and batch-delete paths were hardened, but add-money/add-expense, clear-history, imports/exports and all UI workflows still need end-to-end concurrency and reconciliation tests. | **Partially addressed / verification required.** |
| M-05 | Quiz lifecycle | Submission has stronger validation, but the full start/hint/submit/retry/unlock lifecycle still needs concurrency tests to prove attempt counts and XP can never be awarded twice across racing requests. | **Open — test and lifecycle audit required.** |
| M-06 | Error handling | Some routes still need a consistent malformed-body response and bounded input validation. | **Open — full API pass required.** |

## Priority 3 — Low / maintainability

| ID | Area | Finding / impact | Status |
|---|---|---|---|
| L-01 | Tests | Existing unit tests do not provide enough coverage for auth races, wallet reconciliation, quiz replay and date/timezone boundary behavior. | **Open — add integration/regression suites.** |
| L-02 | CI | The repository review found no GitHub Actions workflow that guarantees build, typecheck, lint and tests on every PR. | **Open — add required CI checks.** |
| L-03 | Observability | Security-sensitive failures and financial reconciliation failures need structured, redacted logs and monitoring. | **Open — operational improvement.** |

## Files changed on the fix branch

- `app/api/auth/forgot-password/route.ts`
- `app/api/auth/change-password/route.ts`
- `app/api/auth/login/route.ts`
- `app/api/auth/profile/route.ts`
- `app/api/auth/send-otp/route.ts`
- `app/api/auth/reset-password/route.ts`
- `app/lib/rateLimiter.ts`
- `app/lib/authGuard.ts`
- `app/lib/otp.ts`
- `app/models/User.ts`
- `app/api/admin/**/route.ts` (routes with duplicated local admin guards)
- `app/api/quiz/submit/route.ts`
- `app/api/expenses/transactions/[id]/route.ts`
- `app/api/expenses/transactions/batch-delete/route.ts`
- `app/api/typing/result/route.ts`
- `app/api/typing/{analysis,history,stats,timers}/route.ts`
- `app/api/diary/**/route.ts`
- `app/api/todo/**/route.ts`
- `app/api/work/**/route.ts`
- `app/api/auth/me/route.ts`
- `app/api/auth/profile/sessions/route.ts`

## Verification status

- Source-level review and targeted edits: completed for the findings above.
- Dependency-backed `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`: **not yet verified**; the available environment cannot clone/install the repository dependencies.
- Database-backed integration tests (MongoDB transactions, concurrent OTP reset, rate-limit races, wallet reconciliation): **not yet run**.
- Vercel preview: **blocked before build** because the team exceeded its 100 API-deployments-per-day limit (Vercel returned HTTP 402 and a 24-hour retry window). The PR's Vercel check failure is a deployment quota failure, not a compiler result.
- Production deployment: **not changed**.
- `master`: **not changed**.

## Merge gate

Do not merge this branch until the preview deployment builds successfully, all available automated checks pass, the remaining open findings are either fixed or explicitly accepted, and the financial/authentication regression tests have passed.
