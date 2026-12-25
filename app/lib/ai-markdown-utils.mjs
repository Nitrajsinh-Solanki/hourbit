const CODE_FENCE = String.fromCharCode(96, 96, 96);

function splitTableRow(line) {
  let value = line.trim();
  if (value.startsWith("|")) value = value.slice(1);
  if (value.endsWith("|") && !value.endsWith("\\|")) value = value.slice(0, -1);
  const cells = [];
  let current = "";
  let escaped = false;
  for (const character of value) {
    if (character === "|" && !escaped) {
      cells.push(current.trim().replace(/\\\|/g, "|"));
      current = "";
      continue;
    }
    current += character;
    if (character === "\\" && !escaped) escaped = true;
    else escaped = false;
  }
  cells.push(current.trim().replace(/\\\|/g, "|"));
  return cells;
}

function isTableSeparator(line) {
  if (typeof line !== "string" || !line.includes("|")) return false;
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isTableStart(lines, index) {
  return Boolean(lines[index]?.includes("|") && isTableSeparator(lines[index + 1] || ""));
}

function listMatch(line) {
  return line.match(/^\s*((?:[-*+])|(?:\d+[.)]))\s+(.+)$/);
}

function isBlockStart(lines, index) {
  const line = lines[index] || "";
  return line.startsWith(CODE_FENCE)
    || /^#{1,6}\s+/.test(line)
    || /^>\s?/.test(line)
    || /^(\s*[-*_]){3,}\s*$/.test(line)
    || Boolean(listMatch(line))
    || isTableStart(lines, index);
}

export function parseMarkdown(value) {
  const lines = String(value ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith(CODE_FENCE)) {
      const language = line.slice(3).trim().split(/\s+/)[0] || "";
      index += 1;
      const code = [];
      while (index < lines.length && !lines[index].startsWith(CODE_FENCE)) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: "code", language, code: code.join("\n") });
      continue;
    }

    if (isTableStart(lines, index)) {
      const headers = splitTableRow(lines[index]);
      const separators = splitTableRow(lines[index + 1]);
      const alignments = separators.map((cell) => cell.startsWith(":") && cell.endsWith(":")
        ? "center"
        : cell.endsWith(":") ? "right" : "left");
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].trim() && lines[index].includes("|")) {
        const row = splitTableRow(lines[index]);
        rows.push(headers.map((_, cellIndex) => row[cellIndex] ?? ""));
        index += 1;
      }
      blocks.push({ type: "table", headers, alignments, rows });
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2].trim() });
      index += 1;
      continue;
    }

    if (/^(\s*[-*_]){3,}\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "quote", text: quote.join("\n") });
      continue;
    }

    const firstListItem = listMatch(line);
    if (firstListItem) {
      const ordered = /^\d/.test(firstListItem[1]);
      const items = [];
      while (index < lines.length) {
        const match = listMatch(lines[index]);
        if (!match || /^\d/.test(match[1]) !== ordered) break;
        items.push(match[2].trim());
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines, index)) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

export function parseInline(value) {
  const text = String(value ?? "");
  const pattern = /(\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|[\x60]([^\x60]+)[\x60]|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*]+)\*|_([^_]+)_)/g;
  const tokens = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) tokens.push({ type: "text", text: text.slice(lastIndex, match.index) });
    if (match[1] && match[2]) {
      const href = match[3];
      const safe = /^(?:https?:\/\/|mailto:|\/(?!\/))/i.test(href);
      tokens.push(safe
        ? { type: "link", text: match[2], href }
        : { type: "text", text: match[0] });
    } else if (match[4]) tokens.push({ type: "code", text: match[4] });
    else if (match[5] || match[6]) tokens.push({ type: "strong", text: match[5] || match[6] });
    else if (match[7]) tokens.push({ type: "delete", text: match[7] });
    else if (match[8] || match[9]) tokens.push({ type: "emphasis", text: match[8] || match[9] });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) tokens.push({ type: "text", text: text.slice(lastIndex) });
  return tokens;
}
