import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");
test("work-hours save button remains readable in both themes when disabled", () => {
  const source = read("app/dashboard/today/page.tsx");
  assert.match(source, /disabled=\{saving \|\| !isDirty\}/);
  assert.match(source, /background: isDirty && !saving \? "var\(--primary\)" : "var\(--soft\)"/);
  assert.match(source, /color: isDirty && !saving \? "var\(--on-primary\)" : "var\(--muted\)"/);
  assert.match(source, /borderColor: isDirty && !saving \? "var\(--primary\)" : "var\(--border\)"/);
  assert.doesNotMatch(source, /background: isDirty \? "var\(--primary\)" : "var\(--border-strong\)"/);
});
test("dashboard navigation stays layered below the navbar and above the footer", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /className="fixed top-0 left-0 right-0 z-\[60\]"/);
  assert.match(source, /className=\{`fixed left-0 z-50 flex flex-col lg:hidden/);
  assert.match(source, /bottom: FOOTER_HEIGHT/);
  assert.match(source, /onToggleCollapse=\{undefined\}\s+allowReorder=\{true\}/);
  assert.match(source, /onToggleCollapse=\{onToggleCollapse\}\s+allowReorder\b/);
  assert.match(source, /draggable=\{allowReorder && !collapsed\}/);
  assert.match(source, /flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain/);
});
test("mobile drawer preserves the navbar and compact footer", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /className="fixed inset-x-0 z-40 lg:hidden"/);
  assert.match(source, /bottom: "calc\(50px \+ env\(safe-area-inset-bottom, 0px\)\)"/);
  assert.match(source, /className=\{`fixed left-0 z-50 flex flex-col lg:hidden/);
  assert.match(source, /height: calc\(50px \+ env\(safe-area-inset-bottom, 0px\)\) !important/);
  assert.match(source, /className="fixed top-0 left-0 right-0 z-\[60\]"/);
});
test("global AI is mounted in the dashboard shell rather than a full-page AI route", () => {
  const layout = read("app/dashboard/layout.tsx");
  const assistant = read("app/dashboard/ai/GlobalAiAssistant.tsx");
  const legacyRoute = read("app/dashboard/ai/page.tsx");
  assert.match(layout, /import GlobalAiAssistant from "\.\/ai\/GlobalAiAssistant"/);
  assert.match(layout, /<GlobalAiAssistant[\s\S]*isOpen=\{aiPanelState === "open"\}/);
  assert.match(layout, /data-state=\{aiPanelState\}/);
  assert.match(layout, /aria-hidden=\{aiPanelState !== "open"\}/);
  assert.match(layout, /onAssistantToggle=\{\(\) => setAiPanelState/);
  assert.match(layout, /window\.setTimeout\(\(\) => setAiPanelState\("open"\), 0\)/);
  assert.match(assistant, /aria-label="Message Hourbit AI"/);
  assert.match(legacyRoute, /return null/);
});


test("global AI uses a full-height drawer and supports an expanded full-screen view", () => {
  const layout = read("app/dashboard/layout.tsx");
  const assistant = read("app/dashboard/ai/GlobalAiAssistant.tsx");
  assert.match(layout, /\.hb-ai-panel\s*\{[\s\S]*?inset: 0;[\s\S]*?height: 100dvh;/);
  assert.match(layout, /\.hb-ai-panel--expanded\s*\{[\s\S]*?width: 100vw;[\s\S]*?height: 100dvh;/);
  assert.match(layout, /aiExpanded \? " hb-ai-panel--expanded" : ""/);
  assert.match(layout, /onToggleExpand=\{\(\) => setAiExpanded/);
  assert.match(assistant, /aria-label=\{isExpanded \? "Exit full view" : "Expand Hourbit AI"\}/);
  assert.match(assistant, /className="hidden sm:inline-flex h-9 w-9/);
});

test("mobile AI header keeps only the close control and requested helper copy is removed", () => {
  const assistant = read("app/dashboard/ai/GlobalAiAssistant.tsx");
  assert.match(assistant, /aria-label="Close Hourbit AI"/);
  assert.doesNotMatch(assistant, /Voice messages send automatically after a 2-second pause/);
  assert.doesNotMatch(assistant, /Enter to send · Shift \+ Enter for a new line/);
});
