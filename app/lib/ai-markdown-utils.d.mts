export type InlineToken = {
  type: "text" | "code" | "strong" | "delete" | "emphasis" | "link";
  text: string;
  href?: string;
};

export type MarkdownBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: number; text: string }
  | { type: "quote"; text: string }
  | { type: "rule" }
  | { type: "code"; language: string; code: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; alignments: string[]; rows: string[][] };

export function parseMarkdown(value: string): MarkdownBlock[];
export function parseInline(value: string): InlineToken[];
