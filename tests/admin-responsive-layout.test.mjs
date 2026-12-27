import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");

test("admin shell uses a mobile drawer and reserves sidebar space only on desktop", () => {
  const layout = read("app/admin/layout.tsx");
  const css = read("app/globals.css");

  assert.match(layout, /className="fixed inset-0 z-30 lg:hidden"/);
  assert.match(layout, /h-\[100dvh\].*lg:hidden/);
  assert.match(layout, /className="hidden lg:flex fixed top-0 left-0 h-\[100dvh\]/);
  assert.match(layout, /className="admin-main transition-all/);
  assert.match(layout, /className="admin-footer fixed bottom-0/);
  assert.doesNotMatch(layout, /marginLeft:\s*`\$\{sidebarWidth\}px`/);

  assert.match(css, /\.admin-main\s*\{[^}]*margin-left:\s*0/);
  assert.match(css, /@media\s*\(min-width:\s*1024px\)\s*\{\s*\.admin-main\s*\{\s*width:\s*calc\(100% - var\(--admin-sidebar-width\)\);\s*margin-left:\s*var\(--admin-sidebar-width\)/);
  assert.match(css, /\.admin-footer\s*\{[^}]*left:\s*0/);
  assert.match(css, /\.admin-content\s*\{[^}]*min-width:\s*0/);
});

test("dense admin management tables wait until wide desktop while cards cover phones and tablets", () => {
  const pages = [
    "app/admin/categories/page.tsx",
    "app/admin/subcategories/page.tsx",
    "app/admin/levels/page.tsx",
    "app/admin/questions/page.tsx",
    "app/admin/xp-rewards/page.tsx",
  ];

  for (const path of pages) {
    const source = read(path);
    assert.match(source, /xl:hidden/, `${path} should show compact cards below xl`);
    assert.match(source, /hidden xl:block/, `${path} should defer wide tables until xl`);
    assert.doesNotMatch(source, /md:hidden|hidden md:block/, `${path} should not switch tables at md`);
  }

  assert.match(read("app/admin/questions/page.tsx"), /grid-cols-2 sm:grid-cols-4/);
});
