import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");

test("compact desktop AI opens as a drawer without squeezing the dashboard content", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /@media \(min-width: 1024px\)[\s\S]*?left: auto;[\s\S]*?width: min\(400px, calc\(100vw - \$\{desktopLeft \+ 24\}px\)\);/);
  assert.match(source, /@media \(min-width: 1440px\)[\s\S]*?\.hb-main-shell--assistant\s*\{\s*margin-right: 416px;/);
  assert.match(source, /@media \(min-width: 1440px\)[\s\S]*?\.hb-ai-panel\s*\{\s*left: auto;/);
});

test("auth pages use the shared viewport shell instead of nested full-screen heights", () => {
  const layout = read("app/auth/layout.tsx");
  assert.match(layout, /min-h-dvh flex flex-col/);
  assert.match(layout, /<main className="grow flex flex-col">/);

  for (const path of [
    "app/auth/login/page.tsx",
    "app/auth/register/page.tsx",
    "app/auth/forgot-password/page.tsx",
    "app/auth/reset-password/page.tsx",
    "app/auth/verify/page.tsx",
    "app/auth/verify-account/page.tsx",
  ]) {
    const page = read(path);
    assert.doesNotMatch(page, /min-h-screen/);
    assert.doesNotMatch(page, /paddingTop: "calc/);
    assert.match(page, /relative flex-1 flex flex-col/);
  }
});

test("auth cards and decorative glows are constrained for narrow phones", () => {
  for (const path of [
    "app/auth/login/page.tsx",
    "app/auth/register/page.tsx",
    "app/auth/forgot-password/page.tsx",
    "app/auth/reset-password/page.tsx",
    "app/auth/verify/page.tsx",
    "app/auth/verify-account/page.tsx",
  ]) {
    const page = read(path);
    assert.doesNotMatch(page, /\sw-\[700px\]/);
    assert.match(page, /w-full max-w-\[700px\]/);
    if (path !== "app/auth/register/page.tsx") {
      assert.match(page, /p-5 sm:p-8/);
    }
  }
});

test("admin wallet balances stack on small screens and allow long values to wrap", () => {
  const source = read("app/admin/users/[id]/page.tsx");
  assert.match(source, /grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3/);
  assert.match(source, /min-w-0 break-words text-\[10px\] font-bold uppercase/);
  assert.match(source, /text-base sm:text-\[20px\] break-words \[overflow-wrap:anywhere\]/);
});

test("category and subcategory edit fields stack on phone-sized dialogs", () => {
  for (const path of ["app/admin/categories/page.tsx", "app/admin/subcategories/page.tsx"]) {
    assert.match(read(path), /grid grid-cols-1 sm:grid-cols-2 gap-4/);
  }
});

test("dashboard header groups can relinquish excess width on compact phones", () => {
  const source = read("app/dashboard/layout.tsx");
  assert.match(source, /className="flex min-w-0 shrink items-center gap-1\.5 sm:gap-3"/);
  assert.match(source, /className="flex min-w-0 shrink-0 items-center gap-1\.5 sm:gap-3 ml-auto"/);
  assert.doesNotMatch(source, /className="flex items-center gap-3 shrink-0 min-w-fit"/);
});

test("wide public and analysis tables announce and support their own horizontal scrolling", () => {
  const publicPage = read("app/(public)/[slug]/page.tsx");
  const analysisPage = read("app/dashboard/analysis/page.tsx");
  for (const source of [publicPage, analysisPage]) {
    assert.match(source, /role="region"/);
    assert.match(source, /tabIndex=\{0\}/);
    assert.match(source, /Swipe horizontally to see all columns\./);
    assert.match(source, /overflow-x-auto/);
  }
});
