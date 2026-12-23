# TASK: Apply the "Indigo Focus" theme to the entire Hour Bit website (light + dark)

You are a senior front-end engineer. You will refactor the colours, buttons, dialogs and other UI primitives of an existing Next.js project so the WHOLE website looks consistent and works in BOTH light and dark mode.

## 0. Project context
- Project: Hour Bit, a productivity workspace (https://hourbit-web.vercel.app).
- Stack: Next.js (App Router), React, TypeScript, Tailwind CSS, MongoDB/Mongoose. Auth uses a JWT cookie. Email is sent with Nodemailer.
- Tools inside the product: Work Hours Tracker (clock-in, breaks, attendance history, holidays), Leave-Time Calculator (PUBLIC, no login), Brain Quiz (categories, levels, hints, XP, results), Personal Diary (entries, headings, moods, search), Typing Speed Test (WPM, accuracy, saved results), Expense Tracker (money in/out, categories, summaries), Daily To-Do List (today/tomorrow, completed, history), Hourbit AI chat (/dashboard/ai).
- Problem: colours are inconsistent across pages (different blues, greys, hardcoded hex, scattered `dark:` classes). Buttons such as Cancel/Clock out are sometimes invisible. There is no single theme.
- Goal: ONE theme called Indigo Focus, driven only by CSS variables, used by every page and component, with a light/dark toggle.

## 1. ABSOLUTE RULES (never break these)
1. DO NOT change business logic, API routes, database models, auth, routing, file/folder names, or text content. Only change styling, class names, and the small UI components listed below.
2. DO NOT install new UI libraries unless one is already in package.json. Reuse what exists.
3. After the token setup, NO raw colours may remain in components. Forbidden: hex codes (`#fff`, `#4f46e5`), `rgb()/hsl()`, and Tailwind palette classes such as `bg-white`, `bg-black`, `bg-gray-*`, `bg-slate-*`, `bg-blue-*`, `bg-indigo-*`, `text-white`, `text-black`, `text-gray-*`, `border-gray-*`, `bg-red-*`, `bg-green-*`, `bg-yellow-*`. Only the semantic token classes in section 3 are allowed.
4. DO NOT scatter `dark:` variants in components. Dark mode is handled ONLY by the variables changing under the `.dark` class. (Exception: none, unless a third-party widget forces it.)
5. Work in small steps. After EVERY phase run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Fix errors before continuing. Then print: files changed, what you did, anything you were unsure about.
6. If something is unclear, leave a `// TODO(theme): ...` comment and mention it in your report. Do not invent features.
7. Keep every interactive element keyboard accessible with a visible focus ring.

## 2. PHASE 1: Audit (read only, change nothing)
1. Open `package.json` and note the Tailwind version (v3 or v4). This decides how tokens are wired in Phase 2.
2. List the whole `app/` folder tree and every component folder. Write the full list of routes/pages you found (landing, public calculator, auth pages, dashboard and each tool, AI page, error/loading/not-found, any static pages).
3. Run these searches and save the number of matches per file:
   - `grep -rnE "#[0-9a-fA-F]{3,8}\b" app components`
   - `grep -rnE "(bg|text|border|ring|from|to|via|divide|placeholder|fill|stroke)-(white|black|gray|slate|zinc|neutral|stone|red|green|blue|indigo|purple|violet|yellow|amber|orange|emerald|teal|sky|cyan|pink|rose)(-[0-9]+)?" app components`
   - `grep -rn "dark:" app components`
   - `grep -rnE "window\.(alert|confirm|prompt)\(" app components`
   - `grep -rniE "localStorage.*theme|prefers-color-scheme" app components`
4. Find existing shared UI: Button, Modal/Dialog, Input, Card, Badge, Navbar, Sidebar, Toast, Spinner. Note where each lives and who uses it. If none exist, you will create them in Phase 3.
5. Report the findings, then continue.

## 3. PHASE 2: Design tokens (single source of truth)

### 3.1 Put this in `app/globals.css` (replace old colour variables)
```css
:root {
  color-scheme: light;
  --background:#F8F9FC; --surface:#FFFFFF;
  --border:#E3E6EF;     --border-strong:#5B6078;
  --foreground:#14162B; --muted:#5B6078;
  --primary:#4F46E5;    --primary-hover:#4338CA; --on-primary:#FFFFFF;
  --soft:#EEF0FF;       --soft-foreground:#3730A3;
  --success:#15803D;    --success-soft:#E3F6E9;
  --danger:#DC2626;     --danger-hover:#B91C1C; --danger-soft:#FDECEC; --danger-text:#B91C1C; --on-danger:#FFFFFF;
  --warning-soft:#FEF3C7; --warning-text:#92400E;
  --ring:#4F46E5;
}
.dark {
  color-scheme: dark;
  --background:#0E1020; --surface:#171A2E;
  --border:#2A2E4A;     --border-strong:#9AA0C0;
  --foreground:#ECEEFB; --muted:#9AA0C0;
  --primary:#818CF8;    --primary-hover:#A5B4FC; --on-primary:#0E1020;
  --soft:#222654;       --soft-foreground:#C7CCFF;
  --success:#4ADE80;   --success-soft:#12301F;
  --danger:#F87171;     --danger-hover:#FCA5A5; --danger-soft:#3A1618; --danger-text:#FCA5A5; --on-danger:#2A0A0A;
  --warning-soft:#3A2D0C; --warning-text:#FBBF24;
  --ring:#818CF8;
}
body { background:var(--background); color:var(--foreground); }
::selection { background:var(--soft); color:var(--soft-foreground); }
```

### 3.2 Wire tokens into Tailwind (use the version you found in Phase 1)
- Tailwind v4: add to `globals.css`
```css
@custom-variant dark (&:where(.dark, .dark *));
@theme inline {
  --color-background:var(--background); --color-surface:var(--surface);
  --color-border:var(--border); --color-border-strong:var(--border-strong);
  --color-foreground:var(--foreground); --color-muted:var(--muted);
  --color-primary:var(--primary); --color-primary-hover:var(--primary-hover); --color-on-primary:var(--on-primary);
  --color-soft:var(--soft); --color-soft-foreground:var(--soft-foreground);
  --color-success:var(--success); --color-success-soft:var(--success-soft);
  --color-danger:var(--danger); --color-danger-hover:var(--danger-hover); --color-danger-soft:var(--danger-soft);
  --color-danger-text:var(--danger-text); --color-on-danger:var(--on-danger);
  --color-warning-soft:var(--warning-soft); --color-warning-text:var(--warning-text);
  --color-ring:var(--ring);
}
```
- Tailwind v3: in `tailwind.config`, set `darkMode: "class"` and add the same names under `theme.extend.colors` as `"var(--name)"`.

### 3.3 The ONLY allowed colour classes after this phase
`bg-background  bg-surface  bg-soft  bg-primary  bg-primary-hover  bg-success-soft  bg-danger  bg-danger-soft  bg-warning-soft`
`text-foreground  text-muted  text-on-primary  text-soft-foreground  text-success  text-danger-text  text-on-danger  text-warning-text`
`border-border  border-border-strong  border-primary  border-danger  border-success  ring-ring`
(Opacity helpers like `bg-black/50` are allowed ONLY for the dialog overlay.)

### 3.4 Light/dark toggle with no flash
1. In `app/layout.tsx`, add `suppressHydrationWarning` on `<html>` and put this inline script in `<head>` BEFORE the body renders:
```html
<script>
try{var t=localStorage.getItem("hourbit-theme");
var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.classList.toggle("dark",d);}catch(e){}
</script>
```
2. Create `components/ThemeToggle.tsx` (client component). It reads/writes `localStorage["hourbit-theme"]` (`"light"` or `"dark"`), toggles the `dark` class on `<html>`, shows a sun/moon icon, and has `aria-label="Toggle theme"`. Style it as an icon-only Outline button. Put it in the public navbar AND the dashboard top bar.
3. Add `<meta name="theme-color" content="#4F46E5">` in layout metadata.

Run the checks, report, then continue.

## 4. PHASE 3: Shared components (build once, reuse everywhere)
Create or refactor these in `components/ui/`. Every page MUST use them instead of hand-written button/dialog markup. All use only token classes.

### 4.1 Button (`Button.tsx`)
Props: `variant`, `size`, `loading`, `iconOnly`, `fullWidth`, plus normal button props.
Base: `inline-flex items-center justify-center gap-2 font-medium rounded-[10px] border-[1.5px] border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed`. Sizes: sm h-[30px] px-3 text-[13px]; md h-[38px] px-4 text-sm (default); lg h-[46px] px-[22px] text-[15px]; iconOnly = square width equal to height.

| variant | classes |
|---|---|
| primary | `bg-primary text-on-primary border-primary hover:bg-primary-hover hover:border-primary-hover` |
| secondary | `bg-soft text-soft-foreground border-primary` |
| outline (USE FOR CANCEL) | `bg-surface text-foreground border-border-strong hover:bg-soft hover:border-primary` |
| ghost | `bg-transparent text-foreground hover:bg-soft` (toolbars/low priority ONLY, never for Cancel) |
| danger | `bg-danger text-on-danger border-danger hover:bg-danger-hover hover:border-danger-hover` |
| danger-soft | `bg-danger-soft text-danger-text border-danger` |
| success-soft | `bg-success-soft text-success border-success` |
| link | `text-primary underline h-auto p-0 border-0` |

Disabled style (all variants): `bg-soft text-muted border-dashed border-border-strong` (clearly disabled, still readable). Prefer `aria-disabled` plus a tooltip/reason over fully disabled when possible. Loading: show a spinner icon, keep width, set `aria-busy`.
Rule: at most ONE `primary` (or `danger`) button per screen or dialog. Cancel is always `outline` and sits LEFT of the main action.

### 4.2 Dialog (`Dialog.tsx`)
- Use the existing dialog library if the project has one. Otherwise build with the native `<dialog>` element or a portal.
- Overlay: `bg-black/50` (dark mode: `dark:bg-black/60` is the only allowed `dark:` use). Panel: `bg-surface border border-border rounded-[14px] p-[18px] max-w-md w-[calc(100%-2rem)]`, soft shadow.
- Layout: optional round icon (36px, `bg-soft text-soft-foreground`; for destructive use `bg-danger-soft text-danger-text`; for success `bg-success-soft text-success`), title (16px, font-medium, text-foreground), one short description (13px, text-muted), content, footer.
- Footer: `flex justify-end gap-2`, Cancel (outline) on the left, main action on the right.
- Accessibility: `role="dialog"` `aria-modal="true"` `aria-labelledby`, focus trap, Esc closes, click on overlay closes (except while loading), focus returns to the trigger.
- Provide ready variants: `ConfirmDialog` (neutral), `DestructiveDialog` (red Delete button, safe button labelled "Keep it" or "Cancel"), `FormDialog` (inputs inside), `SuccessDialog` (single Continue button, centred).
- REPLACE every `window.alert/confirm/prompt` found in Phase 1 with these dialogs or with toasts.

### 4.3 Other primitives
- Input / Textarea / Select: `h-[38px] bg-surface text-foreground border-[1.5px] border-border-strong rounded-[10px] px-3 placeholder:text-muted focus-visible:outline-2 focus-visible:outline-ring`. Error state: `border-danger` + message in `text-danger-text`. Always pair with a `<label>`.
- Card: `bg-surface border border-border rounded-xl p-4` (no heavy shadows).
- Badge (rounded-full px-2.5 py-0.5 text-xs font-medium): neutral/info `bg-soft text-soft-foreground`, success `bg-success-soft text-success`, warning `bg-warning-soft text-warning-text`, danger `bg-danger-soft text-danger-text`.
- Alert/Banner (rounded-[10px] px-3 py-2.5 text-[13px] with icon): same four colour pairs as Badge.
- Toast: if a toast library exists (react-hot-toast, sonner, etc.) style it with `bg-surface text-foreground border border-border`, with a coloured icon for success/error. If none exists, use inline Alert banners instead of creating a new library.
- Tabs / segmented control: container `bg-soft rounded-[10px] p-1`, active tab `bg-surface text-foreground`, inactive `text-muted hover:text-foreground`.
- Table: header `bg-soft text-muted text-xs`, rows `border-b border-border`, row hover `hover:bg-soft`.
- Progress bar: track `bg-soft`, fill `bg-primary`, completed `bg-success`, warning `bg-warning-text`.
- Skeleton/loading: `bg-soft animate-pulse`.
- Links: `text-primary hover:underline`. Icons inherit `currentColor`.

Run the checks, report, then continue.

## 5. PHASE 4: Apply to every page (one page at a time)
For EACH page below: (a) replace all raw colours with tokens, (b) replace all hand-written buttons/modals/inputs with the shared components, (c) apply the page rules, (d) check it visually in light AND dark mode. Report after each page. If a route below does not exist, skip it. If you find routes not listed, treat them with the same rules.

General page rules: page background `bg-background`; content cards `bg-surface border-border`; headings `text-foreground`; secondary text `text-muted`; ONE primary action per view; headings and body text keep their current sizes; every empty state gets an icon in `bg-soft`, a short message, and a primary or outline button.

1. Global layout, navbar, footer (public). Navbar `bg-surface border-b border-border`; logo and active link `text-primary`; "Login" = outline, "Get started" = primary; ThemeToggle on the right; mobile menu uses the same tokens. Footer `bg-surface border-t border-border`, links `text-muted hover:text-foreground`.
2. Landing/home page. Hero on `bg-background`; main CTA primary (large), second CTA outline. Feature cards (one per tool) are Cards with a `bg-soft text-soft-foreground` icon square. All icons use the SAME accent; NO per-tool colours. Section alternation: `bg-background` and `bg-surface`.
3. Leave-Time Calculator (public, `/leave-time-calculator`). Inputs per rules above; "Calculate" = primary; "Reset" = outline. Result panel = Card with `bg-soft` top area showing the finish time large in `text-soft-foreground`. Warnings (e.g. insufficient hours) = warning Alert. Add a soft call to action "Track hours automatically" (outline button to signup).
4. Auth pages (signup, login, OTP/verify email, forgot/reset password). Centred Card on `bg-background`, max-w-md. Submit = primary, full width. Secondary links = link variant. Field errors = `text-danger-text`; server errors = danger Alert; success (e.g. "Email sent") = success Alert. OTP boxes = Input style with `text-center`.
5. Dashboard shell (sidebar + top bar). Sidebar `bg-surface border-r border-border`; nav item default `text-muted hover:bg-soft hover:text-foreground`; ACTIVE item `bg-soft text-soft-foreground font-medium`. Top bar `bg-surface border-b border-border` with ThemeToggle and user menu (menu = Card style with `shadow-md`). Mobile drawer uses the same tokens.
6. Dashboard home/overview. Tool cards in a grid (Card + soft icon square + one line + outline "Open" button). Stat tiles: `bg-soft` label muted, value foreground. Use Badge for statuses.
7. Work Hours Tracker. "Clock in" = primary; "Clock out" and "Start/End break" = outline until a dialog confirms; the ConfirmDialog "Clock out now?" has Cancel (outline) + Clock out (primary). Daily progress bar: primary → success when the target is met; warning Alert "You are X min short today". Attendance history table with Badges (Present = success, Short = warning, Absent = danger, Holiday = neutral soft). Delete entry uses DestructiveDialog. Holiday add form uses FormDialog.
8. Brain Quiz. Category/level cards = Card; selected = `border-primary bg-soft`. Answer options: default `bg-surface border-border-strong`, hover `bg-soft`, selected `border-primary bg-soft`, correct `bg-success-soft border-success text-success`, incorrect `bg-danger-soft border-danger text-danger-text`. Hint button = secondary; Next/Submit = primary; XP gain shown in a soft Badge. Results = SuccessDialog or result Card with Review (outline) and Continue (primary).
9. Personal Diary. Entry list = bordered rows; selected row `bg-soft`. Editor in Card; Save = primary; Delete = danger via DestructiveDialog. Mood chips = outline pills; selected mood `bg-soft border-primary text-soft-foreground` (NO different colour per mood). Search input uses Input style. Date headings `text-muted`.
10. Typing Speed Test. Text area Card on `bg-surface`; untyped chars `text-muted`; correct chars `text-foreground`; wrong chars `text-danger-text bg-danger-soft`; current char `bg-soft` with a `border-b-2 border-primary` underline. Stats (WPM, accuracy, time) as `bg-soft` tiles. Start/Restart = primary; Saved results = table.
11. Expense Tracker. Money in = `text-success`, expense = `text-danger-text` (with +/- sign and an icon, not colour alone). "Add expense/income" = primary opening a FormDialog. Category chips = Badge neutral. Summary tiles `bg-soft`. If charts exist, use `primary` for the main series and `muted` for others; remove random chart colours.
12. Daily To-Do List. Checkbox accent = `accent-primary` (or token-styled custom checkbox). Completed task text = `text-muted line-through`. Add task = primary; Today/Tomorrow = segmented tabs; delete = ghost icon button with DestructiveDialog only for bulk/history delete. Overdue = danger Badge.
13. Hourbit AI chat (`/dashboard/ai`). Page `bg-background`; user bubble `bg-primary text-on-primary`; assistant bubble `bg-surface border border-border text-foreground`; composer = Card with Input + primary icon-only Send button; suggestion chips = outline pills; loading dots `bg-muted`; errors = danger Alert. Code blocks `bg-soft text-soft-foreground`.
14. Profile/Settings (if present), About/Contact/Privacy/Terms (if present), 404, error boundary, loading skeletons. Same tokens; error/404 pages get an icon in `bg-soft` and a primary "Go home" button.

## 6. PHASE 5: Non-UI places that also contain colours
- Nodemailer HTML emails: CSS variables do NOT work in email. Use the LIGHT palette as hardcoded inline hex values (button bg #4F46E5, text #FFFFFF, body bg #F8F9FC, card #FFFFFF, text #14162B, muted #5B6078). This is the only place hex is allowed.
- Favicon / PWA manifest / OG image: `theme_color` and `background_color` use #4F46E5 and #F8F9FC.
- Third-party widgets (charts, date pickers, toasts): override their colours with the CSS variables (`var(--primary)` etc.).
- `scrollbar`, `<input type=checkbox/radio>`, `<progress>`: set `accent-color: var(--primary)`.

## 7. PHASE 6: Final verification (must all pass)
1. Re-run the Phase 1 grep commands. Results must be: zero hex codes outside the places allowed in Phase 5 and `globals.css`; zero banned palette classes; zero `dark:` (except the overlay); zero `window.alert/confirm/prompt`.
2. `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all pass.
3. Manual checklist, for EVERY page in BOTH themes:
   - Text is readable (body text vs background contrast is at least 4.5:1).
   - Every button is visible: primary filled indigo, Cancel has a visible border, disabled looks clearly disabled.
   - Only one primary button per screen/dialog.
   - Dialogs: overlay visible, Cancel left, main action right, Esc closes, focus is trapped.
   - Keyboard Tab shows a focus ring on every control.
   - Success/warning/error colours are used ONLY for status.
   - No white flash when reloading in dark mode.
   - Mobile width (375px) has no horizontal scroll.
4. Output a final report: table of page → status (done/skipped/TODO), list of every file changed, and every `TODO(theme)` left behind.

Start with Phase 1 now. Do not skip ahead.
