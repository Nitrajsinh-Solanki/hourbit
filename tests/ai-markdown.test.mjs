import test from "node:test";
import assert from "node:assert/strict";
import { parseInline, parseMarkdown } from "../app/lib/ai-markdown-utils.mjs";

test("parses a compact Markdown table with alignment and uneven rows", () => {
  const blocks = parseMarkdown("| Category | Amount |\n|:---|---:|\n| Food | 2500 |\n| Travel |\n");
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, "table");
  assert.deepEqual(blocks[0].headers, ["Category", "Amount"]);
  assert.deepEqual(blocks[0].alignments, ["left", "right"]);
  assert.deepEqual(blocks[0].rows, [["Food", "2500"], ["Travel", ""]]);
});

test("parses prose, headings, lists, quotes, rules and fenced code", () => {
  const fence = String.fromCharCode(96, 96, 96);
  const blocks = parseMarkdown("# Summary\nA **clear** answer.\n\n- First\n- Second\n\n> Note\n\n---\n\n" + fence + "js\nconst answer = 42;\n" + fence);
  assert.deepEqual(blocks.map((block) => block.type), ["heading", "paragraph", "list", "quote", "rule", "code"]);
  assert.equal(blocks[5].language, "js");
  assert.equal(blocks[5].code, "const answer = 42;");
});

test("supports escaped pipe characters in cells", () => {
  const blocks = parseMarkdown("| Expression |\n|---|\n| a\\|b |");
  assert.equal(blocks[0].rows[0][0], "a|b");
});

test("parses inline emphasis, code and safe links while keeping unsafe links as text", () => {
  const tick = String.fromCharCode(96);
  const tokens = parseInline("**strong** " + tick + "code" + tick + " [safe](https://example.com) [bad](javascript:alert(1))");
  const links = tokens.filter((token) => token.type === "link");
  const plainText = tokens.filter((token) => token.type === "text").map((token) => token.text).join("");
  assert.equal(links.length, 1);
  assert.equal(links[0].href, "https://example.com");
  assert.match(plainText, /\[bad\]\(javascript:alert\(1\)\)/);
});
