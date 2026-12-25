import test from "node:test";
import assert from "node:assert/strict";
import { reduceAiPanelState } from "../app/lib/ai-panel-state.mjs";

test("navbar toggle opens a closed assistant", () => {
  assert.equal(reduceAiPanelState("closed", "toggle"), "open");
});

test("navbar toggle closes an open assistant", () => {
  assert.equal(reduceAiPanelState("open", "toggle"), "closed");
});

test("navbar toggle restores a minimized assistant", () => {
  assert.equal(reduceAiPanelState("minimized", "toggle"), "open");
});

test("minimize only changes an open assistant", () => {
  assert.equal(reduceAiPanelState("open", "minimize"), "minimized");
  assert.equal(reduceAiPanelState("closed", "minimize"), "closed");
  assert.equal(reduceAiPanelState("minimized", "minimize"), "minimized");
});

test("close always returns the assistant to the closed state", () => {
  for (const state of ["closed", "open", "minimized"]) {
    assert.equal(reduceAiPanelState(state, "close"), "closed");
  }
});

test("explicit open is idempotent", () => {
  assert.equal(reduceAiPanelState("closed", "open"), "open");
  assert.equal(reduceAiPanelState("open", "open"), "open");
  assert.equal(reduceAiPanelState("minimized", "open"), "open");
});
