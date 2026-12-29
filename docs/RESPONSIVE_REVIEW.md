# Hourbit — Responsive Design Review

**Review date:** 29 December 2026  
**Repository:** `Nitrajsinh-Solanki/hourbit`  
**Branch reviewed:** `master`  
**Application:** Next.js App Router / React / TypeScript / Tailwind CSS  
**Scope:** All identified application pages except quiz-player pages. Admin question-management pages are included because they are administrative CRUD screens, not the quiz-taking experience.

## 1. Executive summary

Hourbit has a good responsive foundation. The code already includes mobile navigation drawers, responsive card grids, mobile transaction cards, adaptive admin list layouts, small-screen dialog behavior, safe-area padding, reduced-motion support, and dedicated overflow containers for wide tables.

The most important improvements identified in the source review are:

1. **Dashboard + Hourbit AI at 1024–1279px:** the desktop layout reserves space for both the sidebar and the AI panel at the 1024px breakpoint. With the default 240px sidebar and 416px AI reservation, a 1024px viewport leaves only 368px for the main shell; after 32px left and right page padding, the usable page content is about **304px**. This is too narrow for many dashboard views. Change the AI-panel behavior at compact desktop widths.
2. **Authentication pages:** the auth layout already contains a navigation bar and footer, while its child pages set `min-h-screen`. This makes each auth page demand at least one full viewport *in addition to* the surrounding layout, creating avoidable vertical scrolling and excess empty space. The login page also has an additional nested full-screen loading wrapper.
3. **Admin detail and edit views on narrow phones:** some compact metrics and form rows retain two- or three-column grids at every width. These are candidates for stacking or a smaller-screen grid at 320–360px.
4. **Very narrow phone verification:** the dashboard header uses non-shrinking groups; test it at 320px and in landscape, and tighten gaps or hide secondary text only if actual overflow is observed.

**Overall assessment:** responsive patterns are generally well considered, but the code should be refined and then validated in real browser viewports. No P0/P1 issue was established from this source inspection.

## 2. Scope and review limitations

### Pages included

**Public pages**
- `/` — homepage
- `/leave-time-calculator`
- `/work-hours-tracker`
- `/typing-speed-test`
- `/expense-tracker`
- `/online-diary`
- `/todo-list`
- `/about`
- `/privacy-policy`
- `/terms`
- `/contact`

**Authentication pages**
- `/auth/login`
- `/auth/register`
- `/auth/forgot-password`
- `/auth/reset-password`
- `/auth/verify-account`
- `/auth/verify`

**Dashboard pages and tools**
- `/dashboard` — dashboard entry/redirect
- `/dashboard/today`
- `/dashboard/date-wise`
- `/dashboard/analysis`
- `/dashboard/diary`
- `/dashboard/expenses`
- `/dashboard/profile` — includes Basic Info, Insights, Security, and Sessions tabs
- `/dashboard/todo`
- `/dashboard/typing`
- `/dashboard/typing/history`
- `/dashboard/ai` — legacy route that opens the AI panel and redirects to Today
- `/dashboard/holiday` — placeholder/redirect route

**Admin pages**
- `/admin`
- `/admin/users`
- `/admin/users/[id]`
- `/admin/categories`
- `/admin/subcategories`
- `/admin/levels`
- `/admin/questions`
- `/admin/questions/bulk-upload`
- `/admin/xp-rewards`
- `/admin/leaderboard` — placeholder page
- `/admin/management` — placeholder page
- `/admin/profile`

### Explicitly excluded

- `/brain-quiz`
- `/dashboard/quiz`
- `/dashboard/quiz/[categoryId]`
- `/dashboard/quiz/[categoryId]/[subcategoryId]`
- `/dashboard/quiz/[categoryId]/[subcategoryId]/[levelId]`
- Quiz-playing UI/components such as the guest quiz experience.

The admin `/admin/questions` and `/admin/questions/bulk-upload` screens remain in scope because they manage quiz content; they are not quiz-player pages.

### Method

This is a **repository/source-code responsive review** of the page routes, shared layouts, global CSS, and representative page/component styles. The review looked for layout breakpoints, fixed dimensions, grid definitions, flex shrink behavior, horizontal overflow, mobile navigation, dialogs, sticky/fixed elements, safe-area handling, and narrow-screen form density.

**Live visual/device testing was not completed.** The public Vercel site returned an HTTP 429 Vercel Security Checkpoint when fetched during this review, so the rendered pages could not be inspected in a browser or device emulator. The findings below are therefore either code-confirmed layout calculations or source-level risks to verify, not claims that screenshots were taken on every device.

## 3. Findings and recommended fixes

| ID | Priority | Area | Finding | Recommended solution |
|---|---|---|---|---|
| RSP-01 | **P2** | Dashboard + AI panel | At widths from 1024px, the dashboard reserves `416px` for the AI panel while retaining the desktop sidebar. With a 240px sidebar at 1024px, only 368px remains for the main shell; 32px page gutters on both sides reduce the content width to roughly 304px. Tables, filters, charts, and cards can become cramped. | Reserve right-side layout space only when there is enough width (for example, 1280px or 1366px and above). At 1024–1279px, display AI as an overlay/drawer over the app, or use a narrower panel and responsive main-shell offset. Verify with both expanded and collapsed sidebars. |
| RSP-02 | **P2** | Auth pages | Child auth pages use `min-h-screen` inside an `AuthLayout` that already has a sticky 64px navbar, a growing main area, and a footer. This creates a full-screen child plus surrounding layout and can cause unnecessary vertical scrolling. The login page repeats a full-screen wrapper in its session-check state. | Let `AuthLayout` own the viewport height (`min-h-dvh`/flex column). Make the auth page content fill the available main area rather than adding another full `100vh`; use `flex-1`, `min-h-0`, and a centered inner wrapper. For long forms, allow natural document scrolling. |
| RSP-03 | **P3** | Auth forms | Several auth cards keep `p-8` on narrow phones. With a 320px viewport and 16px outer gutters, a 420px-max card has only about 224px of inner width after 32px card padding on each side. This is usable but unnecessarily tight for long email addresses, password controls, and validation messages. | Use a smaller base card padding such as `p-5 sm:p-8` (or `p-4 sm:p-6 lg:p-8`) consistently across login, forgot/reset, and verification forms. Keep the register card's existing responsive padding pattern. Check long validation text and password visibility controls at 320px. |
| RSP-04 | **P3** | Admin user detail | The user-detail wallet balance panel uses `grid-cols-3` even at mobile widths. Each tile becomes narrow on a 320px phone, while the values use a 20px monospace font and labels such as “Online Balance”. | Use `grid-cols-1 min-[360px]:grid-cols-3` or `grid-cols-2` at the smallest widths, then three columns once there is sufficient room. Add `min-w-0` and `overflow-wrap:anywhere` to currency values and labels. Keep the separate summary grid's existing 2-column mobile behavior. |
| RSP-05 | **P3** | Admin category/subcategory dialogs | “Display Order” and “Status” fields use a fixed two-column grid even on the smallest screens. At 320px, the modal's inner width can leave narrow controls and cramped labels. | Change the field row to `grid-cols-1 sm:grid-cols-2` or use a breakpoint based on the actual dialog width. Keep the one-column behavior when the dialog is presented as a full-width mobile sheet. |
| RSP-06 | **P3 / verify** | Dashboard header | The header's left and right groups both use non-shrinking sizing (`shrink-0`/`min-w-fit`). The page label is hidden below 640px and the AI label is hidden below 640px, which helps, but the combined logo, menu, theme control, and profile controls should still be checked at 320px and in landscape. | Measure the header at 320px and 360px. If it overflows, reduce the `gap-3` values and horizontal padding, give the center/label area `min-w-0`, or hide only secondary labels. Do not hide essential account/theme/navigation controls without a tested alternative. |
| RSP-07 | **P3 / verify** | Auth decorative background | Auth pages position a 700px-wide glow element at the viewport center. It is non-interactive and blurred, but a transformed fixed decoration this wide should be checked for horizontal scrollable overflow on mobile browsers. | If `document.documentElement.scrollWidth` exceeds the viewport, clip the decoration within a viewport-width wrapper or make its width responsive (for example, `width: min(700px, 100vw)`). Avoid globally hiding genuine content overflow as a workaround. |
| RSP-08 | **P3 / UX** | Public info and dashboard tables | Some tables intentionally use minimum widths (`34rem` on public info pages and `560px` in analysis) within horizontal scroll containers. This avoids crushing columns but mobile users may not immediately realise the table can be scrolled. | Retain the local `overflow-x-auto` wrappers. Add a subtle “Scroll horizontally to see all columns” hint on narrow screens and keep keyboard focus/scroll access available. Do not force the whole page to overflow horizontally. |

### Priority meanings

- **P0:** release-blocking, unusable or severe data-loss/accessibility issue.
- **P1:** high-impact defect affecting a major user journey or a broad set of users.
- **P2:** important responsive defect or layout degradation that should be addressed before calling the interface fully responsive.
- **P3:** polish, usability, or narrow-viewport risk that should be addressed as part of the responsive cleanup.

## 4. Page-by-page assessment

### Public site

| Page / component | Source-level assessment | Notes |
|---|---|---|
| Homepage `/` | **Good** | Hero changes from stacked to a two-column desktop layout; cards use 1/2/4 columns at responsive breakpoints; CTA and steps adapt to smaller widths. No obvious fixed-width content block was found. |
| Public information pages | **Good, with table note** | Main article is max-width constrained with responsive gutters and headings. Wide comparison tables are deliberately scrollable inside their own container. See RSP-08. |
| Leave-time calculator | **Good** | Form/result grids stack on mobile and expand at `sm`; result typography scales down/up with breakpoints; action area changes from column to row. |
| Work-hours tracker public page | **Good pattern** | Uses the shared public-page article layout and calculator/feature components. Confirm the rendered tool controls at narrow widths during browser QA. |
| Typing speed test public page | **Good pattern** | Uses the shared public-page layout and a fluid guest typing component; verify the typing surface with the mobile keyboard visible. |
| Expense tracker public page | **Good pattern** | Uses shared responsive info layout. Any tables within the generic public page remain inside the horizontal-scroll wrapper. |
| Online diary public page | **Good pattern** | Uses shared responsive article layout; account-based diary UI is reviewed separately below. |
| To-do public page | **Good pattern** | Uses shared responsive article layout; interactive to-do UI is reviewed separately below. |
| About, privacy policy, terms, contact | **Good** | Shared article template uses a constrained width, responsive gutters, readable headings, and wrapped bullet/section content. |
| Public quiz landing page | **Excluded** | Intentionally not reviewed. |

### Authentication

| Page | Source-level assessment | Notes |
|---|---|---|
| Login | **Needs adjustment** | Full-screen nested wrapper and fixed desktop-sized decorative glow; see RSP-02, RSP-03, and RSP-07. |
| Register | **Mostly good** | Card width is capped and padding responds at `sm`; company/target-hours fields stack on mobile. Still affected by nested `min-h-screen`; see RSP-02. |
| Forgot password | **Needs adjustment** | Same nested viewport-height pattern; multi-step progress and form card should be checked at 320px; see RSP-02 and RSP-03. |
| Reset password | **Needs adjustment** | Same auth shell height/padding pattern; verify success and form states at mobile widths. |
| Verify account | **Needs adjustment** | Same auth shell height/padding pattern; check OTP input grouping and error states on mobile. |
| Verify | **Needs browser confirmation** | Source route exists; verify both its success and failure/loading states as part of the auth test sweep. |

### Signed-in dashboard

| Page / component | Source-level assessment | Notes |
|---|---|---|
| Dashboard layout, navigation, footer | **Good foundation; verify smallest header** | Mobile sidebar is an overlay drawer; desktop sidebar appears at `lg`; footer accounts for the mobile safe area; main page container has responsive gutters. Header risk is RSP-06. |
| Hourbit AI panel | **Needs adjustment at compact desktop** | Mobile panel uses a full-screen layout, which is appropriate. Desktop reserves a fixed 416px main-shell offset at the 1024px breakpoint; see RSP-01. |
| Today / work-hours | **Good pattern** | Responsive rows, flexible summary sections, and a constrained clock interaction. Verify the fixed 200px clock graphic and 340px time control inside 320px content. |
| Date-wise | **Good pattern** | Calendar uses a seven-column grid; modal controls scale and use mobile-friendly spacing. Check modal height with landscape and the on-screen keyboard. |
| Analysis | **Good, with table note** | Summary cards and week controls wrap; detailed table has an internal horizontal-scroll container. See RSP-08. |
| Diary | **Good pattern** | Main editor is max-width constrained; controls hide nonessential labels at small widths; calendar stays in a seven-column layout; content areas use `min-w-0`. Verify editor toolbar wrapping and dropdown placement. |
| Expenses | **Good** | Has specific phone breakpoints, mobile transaction cards, a scrollable wallet-card strip, a two-column filter layout, responsive page actions, and bottom-sheet dialogs. The strip scroll is intentional; verify its scroll affordance. |
| Profile | **Good** | Profile header, overview grids, and subpanels respond to breakpoints. Tabs are placed in an internal horizontal-scroll container. Verify long session/IP labels and security dialogs. |
| To-do | **Good** | Task rows use `min-w-0`, wrapping and truncation; add-task row flexes on small screens; fixed toast uses viewport-relative width. |
| Typing practice | **Good** | Metrics are two columns on mobile, controls wrap, typing surface explicitly supports tap-to-focus, and result dialog becomes a bottom sheet. Test with keyboard open and in landscape. |
| Typing history | **Good** | Summary cards use two columns on mobile and chart/record sections become one column until larger breakpoints. |
| `/dashboard/ai`, `/dashboard/holiday` | **No standalone screen to assess** | AI is a legacy redirect that opens the assistant panel; holiday is a placeholder/redirect route. Test the actual destination rather than expecting a separate page layout. |
| Quiz routes | **Excluded** | Not reviewed. |

### Admin area

| Page / component | Source-level assessment | Notes |
|---|---|---|
| Admin shared layout | **Good foundation** | Mobile drawer, desktop fixed sidebar, responsive content padding, and footer labels that collapse on small screens. Verify at 320px and tablet landscape. |
| Admin dashboard | **Good pattern** | Main cards use responsive 1/2/3/4-column grids; filter/search rows are designed to wrap. |
| User list | **Good, test filters** | Cards use truncation and `min-w-0`; filter bar wraps. Test the four-state selector and device-status filter on 320px. |
| User detail | **Needs narrow-screen polish** | The wallet summary uses three fixed columns on all widths; see RSP-04. Other summary metrics already use two columns on mobile. |
| Categories | **Good list adaptation; modal polish** | Mobile cards replace the desktop table below `xl`; status tabs scroll horizontally. The edit modal's order/status fields are fixed two columns; see RSP-05. |
| Subcategories | **Good list adaptation; modal polish** | Mobile cards replace the desktop table below `xl`; edit modal shares the fixed two-column field row; see RSP-05. |
| Levels | **Good list adaptation** | Mobile cards replace the desktop table below `xl`; form and overview grids change at `sm`. Compact three-column statistics in cards should be checked at 320px. |
| Questions management | **Good list adaptation** | Admin CRUD screen (not quiz-taking) has mobile cards and desktop table; filter groups wrap. Test multiple filter groups at 320px to ensure they do not force page width. |
| Questions bulk upload | **Good pattern** | Upload/configuration forms progressively expand from one column to two/three/four columns at `sm`; sticky progress/status strip should be checked with the mobile header. |
| XP & Rewards | **Good list adaptation** | Mobile cards and desktop table switch at `xl`; form filters and stat grids are responsive. Check the three-column compact card stats at 320px. |
| Admin profile | **Good pattern** | Profile sections use constrained widths and responsive tab labels. Verify security/session forms and dialogs at 320px. |
| Leaderboard, management | **Placeholder** | Route files contain placeholder-level content; no full responsive page layout is currently present to evaluate. Reassess when implemented. |

## 5. Responsive strengths already present

- **Mobile navigation:** both dashboard and admin use off-canvas navigation drawers below the desktop breakpoint.
- **Adaptive admin tables:** categories, subcategories, levels, questions, and XP/reward lists provide mobile card layouts rather than squeezing every desktop table column into a phone.
- **Intentional table scrolling:** analysis and public comparison tables scroll inside local wrappers instead of widening the whole document.
- **Mobile expense UX:** transaction rows become cards; filters and page actions reflow; dialogs become bottom sheets; wallet summaries have compact mobile styles.
- **Dialog ergonomics:** shared dialogs use viewport-height limits and mobile bottom-sheet behavior; the root CSS includes dynamic viewport height and touch scrolling.
- **Safe areas:** fixed mobile dashboard/admin footers account for bottom safe-area insets.
- **Long text protection:** several components use `min-w-0`, `truncate`, `break-words`, or `overflow-wrap` to protect flex/grid layouts.
- **Motion accessibility:** global CSS respects `prefers-reduced-motion`.

## 6. Device and viewport QA matrix

Run every applicable page at these CSS viewport sizes. These are target test cases, not devices that were physically tested during this source review.

| Target | Viewport | Main purpose |
|---|---:|---|
| Small phone | 320 × 568 | Minimum-width stress test; navigation, card padding, forms, buttons, and horizontal overflow |
| Standard phone | 360 × 800 | Common Android-sized layout; test portrait and landscape |
| Large phone | 390 × 844 | Longer titles, card grids, bottom sheets, and fixed footer spacing |
| Tablet portrait | 768 × 1024 | Tablet navigation transition, two-column forms, chart widths |
| Compact desktop / tablet landscape | 1024 × 768 | `lg` sidebar transition and AI panel width interaction |
| Laptop | 1280 × 800 | Full dashboard with sidebar and AI panel open |
| Desktop | 1440 × 900 | Main content max-width and admin table presentation |
| Wide desktop | 1920 × 1080 | Centered content, chart widths, and excess whitespace |

For each viewport, check both light and dark themes, portrait and landscape orientation where relevant, keyboard-visible states for forms, and short viewport heights. On iOS/Safari, check browser chrome expansion/collapse and safe-area insets. On Android/Chrome, check virtual keyboard resizing and bottom-sheet controls.

### Required browser checks

1. **No accidental page-wide horizontal overflow**
   ```js
   document.documentElement.scrollWidth <= window.innerWidth
   ```
   If false, inspect the first overflowing element. Do not hide the problem with a global `overflow-x: hidden` unless the overflowing element is purely decorative and intentionally clipped.
2. **No clipped controls:** every primary action, input, date selector, dropdown, and dialog close button stays visible and reachable.
3. **Touch targets:** aim for approximately 44 × 44 CSS pixels for key interactive controls; check hamburger, icon-only buttons, pagination, tabs, and row actions.
4. **Dialogs:** open every modal and bottom sheet; scroll its contents to the end; confirm the close/save actions remain reachable above the virtual keyboard and safe-area inset.
5. **Fixed/sticky elements:** check header, sidebar overlay, floating AI launcher, footer, and sticky bulk-upload status strip do not cover the page action or focused input.
6. **Long content:** test long email addresses, user names, category names, currency balances, diary headings, task text, and validation/error messages.
7. **Tables and charts:** verify local horizontal scrolling works with touch and keyboard, and table controls remain usable without document-level horizontal overflow.
8. **Navigation:** open and close each mobile drawer; confirm tapping a link closes it; confirm resizing to desktop closes the mobile drawer.
9. **Accessibility:** keyboard focus remains visible; zoom to 200%; check reduced-motion preference; verify icon-only controls have accessible names.

## 7. Suggested implementation order

1. **Fix RSP-01 first:** change the AI-panel responsive strategy at compact desktop widths and retest the Today, Analysis, Expenses, Diary, and Typing pages with the panel open.
2. **Fix RSP-02 and RSP-03:** remove nested full-screen sizing from auth page bodies and normalize mobile card padding.
3. **Fix RSP-04 and RSP-05:** adjust user-detail balance cards and category/subcategory modal field grids at narrow widths.
4. **Run the 320px/360px checks for RSP-06/RSP-07:** only change the dashboard header or decorative glow if the browser test demonstrates overflow.
5. **Polish RSP-08:** add a small horizontal-scroll hint to wide data tables, preserving the existing local scroll wrapper.
6. **Complete the full QA matrix:** record pass/fail per route, viewport, and theme; include screenshots for any failure and add regression tests for fixed issues.

## 8. Final verdict

Hourbit is **largely responsive by design**, and several important pages already have thoughtful mobile-specific layouts. The most meaningful code-level issue is the narrow dashboard content area when the AI panel is open at the 1024px breakpoint. Authentication pages also have avoidable viewport-height stacking, while a few admin forms/cards can be more comfortable on 320px phones.

Treat this report as a prioritized engineering review, not a device-certification result: complete the browser QA matrix before declaring the app fully verified across phones, tablets, laptops, and wide desktops.


## 9. Implementation acceptance checklist

Use this checklist when the responsive fixes are implemented. Keep an item unchecked until its behavior has been verified in a browser at the viewport sizes listed in Section 6.

- [ ] **RSP-01 — Compact desktop AI layout:** at 1024px and 1280px, opening Hourbit AI does not compress the main content into an unusable column; verify with both sidebar states and with the AI panel expanded.
- [ ] **RSP-02 — Authentication page height:** auth screens do not stack a full viewport beneath the navbar; short screens scroll naturally and long forms remain reachable.
- [ ] **RSP-03 — Authentication card padding:** login, registration, forgot/reset password, and verification cards remain comfortable at 320px and 360px.
- [ ] **RSP-04 — Admin user wallet cards:** balance tiles and large currency values remain readable without clipping or forced page overflow.
- [ ] **RSP-05 — Admin edit dialogs:** category and subcategory order/status controls stack when the dialog is narrow; labels and select values remain visible.
- [ ] **RSP-06 — Dashboard header:** logo, menu, AI action, theme, and profile remain visible and operable at 320px, 360px, and mobile landscape.
- [ ] **RSP-07 — Auth decorative glow:** decorative background effects do not increase document scroll width on mobile.
- [ ] **RSP-08 — Wide tables:** horizontal scrolling is confined to the table wrapper, has a discoverable affordance, and is usable with touch and keyboard.

### Release sign-off

- [ ] All in-scope public, authentication, dashboard, and admin routes have been checked at the applicable viewports.
- [ ] The full review has been repeated in light and dark themes.
- [ ] Keyboard-visible form states and short landscape viewports have been tested.
- [ ] No unexplained page-wide horizontal overflow remains.
- [ ] Screenshots and any remaining known limitations are attached to the implementation PR.
- [ ] Quiz-player routes remain out of scope for this review.
