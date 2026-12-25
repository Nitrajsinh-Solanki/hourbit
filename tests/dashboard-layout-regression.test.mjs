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

test("dashboard sidebars stay below the fixed header and above the footer", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /className="fixed top-0 left-0 right-0 z-\[60\]"/);
  assert.ok(source.includes('bottom: isAiPage ? "env(safe-area-inset-bottom, 0px)" : "calc(50px + env(safe-area-inset-bottom, 0px))"'));
  assert.ok(source.includes("bottom: isAiPage ? 0 : FOOTER_HEIGHT"));
  assert.match(source, /allowReorder=\{false\}/);
  assert.match(source, /allowReorder\s*$/m);
  assert.match(source, /flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain/);
  assert.match(source, /!collapsed && allowReorder/);
});

test("mobile drawer preserves the navbar and footer while open", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /className="fixed inset-x-0 z-40 lg:hidden"/);
  assert.ok(source.includes('bottom: isAiPage ? "env(safe-area-inset-bottom, 0px)" : "calc(50px + env(safe-area-inset-bottom, 0px))"'));
  assert.ok(source.includes("fixed left-0 z-50 flex flex-col lg:hidden"));
  assert.match(source, /height: calc\(50px \+ env\(safe-area-inset-bottom, 0px\)\) !important/);
});


test("Hourbit AI uses the full viewport and hides only its dashboard footer", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.ok(source.includes('const isAiPage = usePathname() === "/dashboard/ai"'));
  assert.ok(source.includes("hb-main-shell--ai"));
  assert.ok(source.includes("height: 100dvh"));
  assert.ok(source.includes('{!isAiPage && <DashFooter sidebarCollapsed={sidebarCollapsed} />}'));
});
