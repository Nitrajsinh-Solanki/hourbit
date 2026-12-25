"use client";

import { Fragment, type CSSProperties, type ElementType, type ReactNode } from "react";
import { parseInline, parseMarkdown, type MarkdownBlock } from "@/app/lib/ai-markdown-utils.mjs";

function renderInline(value: string, keyPrefix: string): ReactNode {
  return parseInline(value).map((token, index) => {
    const key = keyPrefix + "-" + index;
    if (token.type === "strong") return <strong key={key} className="font-semibold">{renderInline(token.text, key)}</strong>;
    if (token.type === "emphasis") return <em key={key}>{renderInline(token.text, key)}</em>;
    if (token.type === "delete") return <del key={key}>{renderInline(token.text, key)}</del>;
    if (token.type === "code") return <code key={key} className="rounded-md px-1.5 py-0.5 font-mono text-[0.9em]" style={{ background: "var(--soft)", color: "var(--soft-foreground)" }}>{token.text}</code>;
    if (token.type === "link") {
      const href = token.href || "#";
      const external = /^https?:\/\//i.test(href);
      return <a key={key} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="font-medium underline underline-offset-2" style={{ color: "var(--primary)" }}>{renderInline(token.text, key)}</a>;
    }
    return token.text.split("\n").map((part, partIndex) => (
      <Fragment key={key + "-" + partIndex}>
        {part}
        {partIndex < token.text.split("\n").length - 1 ? <br /> : null}
      </Fragment>
    ));
  });
}

function renderBlock(block: MarkdownBlock, index: number): ReactNode {
  const key = "block-" + index;
  if (block.type === "heading") {
    const Heading = ("h" + Math.min(block.level, 4)) as ElementType;
    const headingClass = block.level <= 2 ? "mt-4 text-base font-semibold" : "mt-3 text-sm font-semibold";
    return <Heading key={key} className={headingClass} style={{ color: "var(--foreground)" }}>{renderInline(block.text, key)}</Heading>;
  }
  if (block.type === "paragraph") {
    return <p key={key} className="whitespace-pre-wrap text-sm leading-7" style={{ color: "var(--foreground)" }}>{renderInline(block.text, key)}</p>;
  }
  if (block.type === "list") {
    const List = block.ordered ? "ol" : "ul";
    return (
      <List key={key} className={(block.ordered ? "list-decimal" : "list-disc") + " my-2 space-y-1 pl-6 text-sm leading-7"} style={{ color: "var(--foreground)" }}>
        {block.items.map((item, itemIndex) => <li key={key + "-item-" + itemIndex}>{renderInline(item, key + "-item-" + itemIndex)}</li>)}
      </List>
    );
  }
  if (block.type === "quote") {
    return <blockquote key={key} className="my-3 border-l-2 pl-4 text-sm leading-7" style={{ borderColor: "var(--primary)", color: "var(--muted)" }}>{renderInline(block.text, key)}</blockquote>;
  }
  if (block.type === "rule") {
    return <hr key={key} className="my-4" style={{ borderColor: "var(--border)" }} />;
  }
  if (block.type === "code") {
    return (
      <div key={key} className="my-3 max-w-full overflow-hidden rounded-xl border" style={{ borderColor: "var(--border)", background: "var(--background)" }}>
        {block.language ? <div className="border-b px-3 py-1.5 text-[10px] font-medium uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>{block.language}</div> : null}
        <pre className="max-w-full overflow-x-auto p-3 text-xs leading-6 sm:text-sm"><code className="font-mono" style={{ color: "var(--foreground)" }}>{block.code}</code></pre>
      </div>
    );
  }
  if (block.type === "table") {
    return (
      <div key={key} className="my-3 max-w-full overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border)" }}>
        <table className="w-full min-w-[320px] border-collapse text-left text-xs sm:text-sm">
          <thead style={{ background: "var(--soft)" }}>
            <tr>
              {block.headers.map((header, cellIndex) => (
                <th key={key + "-head-" + cellIndex} scope="col" className="whitespace-nowrap px-3 py-2.5 font-semibold" style={{ color: "var(--foreground)", textAlign: (block.alignments[cellIndex] || "left") as CSSProperties["textAlign"] }}>
                  {renderInline(header, key + "-head-" + cellIndex)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={key + "-row-" + rowIndex} style={{ background: rowIndex % 2 === 1 ? "color-mix(in srgb, var(--soft) 45%, transparent)" : "transparent" }}>
                {block.headers.map((_, cellIndex) => (
                  <td key={key + "-cell-" + rowIndex + "-" + cellIndex} className="border-t px-3 py-2.5 align-top" style={{ borderColor: "var(--border)", color: "var(--foreground)", textAlign: (block.alignments[cellIndex] || "left") as CSSProperties["textAlign"] }}>
                    {renderInline(row[cellIndex] || "", key + "-cell-" + rowIndex + "-" + cellIndex)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

export default function MarkdownMessage({ content }: { content: string }) {
  const blocks = parseMarkdown(content);
  return <div className="min-w-0 space-y-2 break-words">{blocks.map(renderBlock)}</div>;
}
