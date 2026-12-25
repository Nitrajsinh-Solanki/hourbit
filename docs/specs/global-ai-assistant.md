# Global Hourbit AI assistant — verification spec

## Product behavior

1. Hourbit AI is not a workspace destination in the left sidebar.
2. The navbar shows an **Ask AI** action on desktop and a clearly labelled Sparkles action on narrow screens.
3. Opening the assistant displays a right-side panel on desktop and a bottom sheet on mobile.
4. The assistant component stays mounted while closed, minimized, or while the user changes dashboard routes. The current conversation, input draft, in-flight response, and voice state must not reset during navigation.
5. Desktop navigation remains usable while the assistant is open. At wide desktop widths the page reserves space for the panel; at narrower widths the panel overlays the content without covering the navbar or sidebar controls.
6. Mobile navigation stays accessible above the assistant sheet. Selecting a sidebar destination closes the mobile navigation drawer but leaves the assistant open.
7. The panel supports **Minimize**, **Close**, and **New chat**. Minimized mode shows a restore launcher; restoring it returns to the same conversation. Close hides the panel without clearing the conversation.
8. Existing `/dashboard/ai` bookmarks open the global assistant and return the user to the normal dashboard route.
9. Panel, controls, messages, borders, and focus rings use Hourbit theme variables so both light and dark themes stay consistent.
10. The fixed footer remains visible and does not cover the panel input; safe-area insets are respected on mobile.
11. The existing message API, markdown rendering, daily task/expense context, voice recognition, voice auto-send, spoken replies, and error messages continue to work unchanged.

## Automated checks

Run:

- `npm test` — verifies assistant state transitions.
- `npm run typecheck` — checks the dashboard layout, new assistant component, and state reducer types.
- `npm run lint` — catches React/Next accessibility and code-quality regressions.
- `npm run build` — verifies the production Next.js build.

## Manual acceptance checklist

- [ ] At 1440px and wider, open AI; confirm the work page reflows and the assistant sits to the right of the content.
- [ ] At 1024–1439px, open AI; confirm the panel is usable and the navbar/sidebar remain clickable.
- [ ] At 390px and 320px, open AI; confirm the sheet fits above the footer and the navbar hamburger remains usable.
- [ ] Start a conversation, navigate to Daily to-do, Expense tracker, Work analysis, and Profile; confirm the same conversation remains visible.
- [ ] Minimize, restore, close, and reopen; confirm only **New chat** clears the conversation.
- [ ] Repeat in light and dark themes; check surface, text, borders, message bubbles, and focus states.
- [ ] Verify typing, Enter-to-send, Shift+Enter, voice input, voice auto-send cancellation, and Read aloud.
- [ ] Open `/dashboard/ai` directly; confirm it launches the persistent assistant and redirects to the dashboard.
- [ ] Confirm logout/auth redirects and the mobile drawer/footer still behave normally.

Manual browser and physical-device checks are release acceptance items; automated build/tests do not replace them.
