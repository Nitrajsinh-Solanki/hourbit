import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";

const root = process.cwd();
const appDir = join(root, "app");

function collectTsx(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...collectTsx(path));
    else if (entry.isFile() && entry.name.endsWith(".tsx")) files.push(path);
  }
  return files;
}

test("Indigo Focus design tokens cover both color schemes", () => {
  const css = readFileSync(join(appDir, "globals.css"), "utf8");
  const required = [
    "--background", "--surface", "--border", "--border-strong",
    "--foreground", "--muted", "--primary", "--primary-hover",
    "--on-primary", "--soft", "--soft-foreground", "--success",
    "--success-soft", "--danger", "--danger-soft", "--danger-text",
    "--warning-soft", "--warning-text", "--ring", "--overlay",
  ];
  for (const token of required) {
    assert.match(css, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(css, /:root\s*\{/);
  assert.match(css, /\.dark\s*\{/);
  assert.match(css, /@custom-variant dark/);
  assert.match(css, /@theme inline/);
});

test("the initial theme is applied before first paint and shares one storage key", () => {
  const layout = readFileSync(join(appDir, "layout.tsx"), "utf8");
  const toggle = readFileSync(join(appDir, "components", "ThemeToggle.tsx"), "utf8");
  assert.match(layout, /suppressHydrationWarning/);
  assert.match(layout, /localStorage\.getItem\("hourbit-theme"\)/);
  assert.match(toggle, /localStorage\.setItem\("hourbit-theme"/);
  assert.match(toggle, /classList\.toggle\("dark"/);
  assert.match(toggle, /useSyncExternalStore/);

  const shells = [
    "components/Navbar.tsx",
    "auth/layout.tsx",
    "dashboard/layout.tsx",
    "admin/layout.tsx",
  ];
  for (const shell of shells) {
    const source = readFileSync(join(appDir, shell), "utf8");
    assert.match(source, /ThemeToggle/);
  }
});

test("shared UI primitives exist and use semantic theme classes", () => {
  const ui = join(appDir, "components", "ui");
  const button = readFileSync(join(ui, "Button.tsx"), "utf8");
  const dialog = readFileSync(join(ui, "Dialog.tsx"), "utf8");
  const input = readFileSync(join(ui, "Input.tsx"), "utf8");
  assert.match(button, /bg-primary/);
  assert.match(button, /text-on-primary/);
  assert.match(button, /focus-visible:outline-ring/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /role="alertdialog"/);
  assert.match(input, /border-border-strong/);
  assert.match(input, /text-foreground/);
});

test("application pages do not use native browser confirmation or palette utility colors", () => {
  const files = collectTsx(appDir);
  const allowRawInk = new Set([
    "dashboard/diary/page.tsx",
    "(public)/[slug]/opengraph-image.tsx",
    "layout.tsx",
    "components/DiaryExportButton.tsx",
    "opengraph-image.tsx",
  ]);
  const allowRawColorFunctions = new Set([
    "(public)/[slug]/opengraph-image.tsx",
    "components/DiaryExportButton.tsx",
  ]);
  const palette = /(?:bg|text|border|ring|from|to|via|divide|placeholder|fill|stroke)-(?:white|black|gray|slate|zinc|neutral|stone|red|green|blue|indigo|purple|violet|yellow|amber|orange|emerald|teal|sky|cyan|pink|rose)(?:-\d+)?(?:\/\d+)?/g;
  const rawHex = /#[0-9a-fA-F]{3,8}\b/g;
  const rawColorFunctions = /\b(?:rgba?|hsla?)\s*\(/gi;
  const nativeDialogs = /window\.(?:alert|confirm|prompt)\s*\(/g;
  const violations = [];

  for (const file of files) {
    const relativePath = relative(appDir, file).replaceAll("\\", "/");
    const source = readFileSync(file, "utf8");
    if (nativeDialogs.test(source)) violations.push(relativePath + ": native browser dialog");
    nativeDialogs.lastIndex = 0;

    const paletteMatches = [...source.matchAll(palette)]
      .map((match) => match[0])
      .filter((value) => value !== "bg-black/50" && value !== "bg-black/60");
    if (paletteMatches.length) violations.push(relativePath + ": " + [...new Set(paletteMatches)].join(", "));

    const arbitraryThemeUtilities = [...source.matchAll(/(?:bg|text|border|ring|placeholder|from|to|via|divide|fill|stroke)-\[[^\]]*var\(--/g)];
    if (arbitraryThemeUtilities.length) {
      violations.push(relativePath + ": arbitrary CSS-variable utility classes");
    }

    const darkPaletteVariants = [...source.matchAll(/dark:(?:[a-z]+:)*(?:bg|text|border|ring|shadow|fill|stroke)-[^\s"']+/g)]
      .map((match) => match[0])
      .filter((value) => value !== "dark:backdrop:bg-black/60");
    if (darkPaletteVariants.length) {
      violations.push(relativePath + ": scattered dark theme variants " + [...new Set(darkPaletteVariants)].join(", "));
    }

    if (!allowRawInk.has(relativePath) && rawHex.test(source)) {
      violations.push(relativePath + ": raw hex color");
    }
    rawHex.lastIndex = 0;

    if (!allowRawColorFunctions.has(relativePath) && rawColorFunctions.test(source)) {
      violations.push(relativePath + ": raw rgb/hsl color function");
    }
    rawColorFunctions.lastIndex = 0;
  }

  assert.deepEqual(violations, []);
});


test("every app screen uses Indigo Focus semantic tokens directly", () => {
  const files = collectTsx(appDir);
  const legacyTokens = /var\(--(?:bg|surface2|surface3|border2|text|text2|text3|text4|accent|accent2|green|amber)\)/g;
  const violations = [];

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    if (legacyTokens.test(source)) {
      violations.push(relative(appDir, file).replaceAll("\\", "/"));
    }
    legacyTokens.lastIndex = 0;
  }

  const css = readFileSync(join(appDir, "globals.css"), "utf8");
  assert.deepEqual(violations, []);
  assert.doesNotMatch(css, /--(?:bg|surface2|surface3|border2|text|text2|text3|text4|accent2|accent|green|amber)\s*:/);
  assert.doesNotMatch(css, /--danger\s*:\s*var\(--danger-text\)/);
  assert.match(css, /caret-color:\s*var\(--primary\)/);
  assert.match(css, /select option\s*\{[^}]*background:\s*var\(--surface\)/s);
});


test("shared dialogs stay within the viewport and keep long content and actions usable", () => {
  const dialog = readFileSync(join(appDir, "components", "ui", "Dialog.tsx"), "utf8");
  const css = readFileSync(join(appDir, "globals.css"), "utf8");
  assert.match(dialog, /hb-dialog-header/);
  assert.match(dialog, /hb-dialog-body mt-4 min-h-0 min-w-0 flex-1/);
  assert.match(dialog, /hb-dialog-footer mt-5 flex flex-wrap/);
  assert.match(css, /\.hb-dialog\s*\{[^}]*max-height:calc\(100dvh - 2rem\)[^}]*overflow:hidden/s);
  assert.match(css, /\.hb-dialog-body\s*\{[^}]*overflow-y:auto/s);
  assert.match(css, /\.hb-dialog-footer\s*\{[^}]*flex-wrap:wrap/s);
  assert.match(css, /@media \(max-width:640px\)/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /@media \(max-width:380px\)/);
});

test("expense dialogs use the same constrained scroll layout", () => {
  const page = readFileSync(join(appDir, "dashboard", "expenses", "page.tsx"), "utf8");
  assert.match(page, /dialog\.exp-modal\s*\{[^}]*display:\s*flex/s);
  assert.match(page, /dialog\.exp-modal > \.hb-dialog-body\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(page, /max-height: calc\(100dvh - env\(safe-area-inset-top/);
});
