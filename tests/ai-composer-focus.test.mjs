import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
const source = readFileSync(join(process.cwd(), "app/dashboard/ai/GlobalAiAssistant.tsx"), "utf8");
test("global AI composer has an accessible label and neutral focus treatment", () => {
  const composer = source.match(/<textarea[\s\S]*?aria-label="Message Hourbit AI"[\s\S]*?className="([^"]+)"/);
  assert.ok(composer, "global AI message textarea should exist");
  assert.match(composer[1], /focus-visible:outline-none/);
  assert.match(composer[1], /focus-visible:ring-0/);
  assert.match(composer[1], /focus-visible:bg-soft/);
});
