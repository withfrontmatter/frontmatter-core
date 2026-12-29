export type FrontmatterSplit = {
  fmRaw: string | null;
  body: string;
};

/**
 * Split a leading `---` frontmatter block from a document.
 *
 * A leading UTF-8 BOM is ignored, and the block only ends at a line that
 * consists of `---`, so `---` inside a value is kept as content.
 */
export function splitFrontmatter(input: string): FrontmatterSplit {
  const src = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;

  const open = /^---[^\S\r\n]*(\r?\n|$)/.exec(src);
  if (!open) return { fmRaw: null, body: src };

  const rest = src.slice(open[0].length);
  const close = /(?:^|\r?\n)---[^\S\r\n]*(?:\r?\n|$)/.exec(rest);
  if (!close) return { fmRaw: null, body: src };

  const fmRaw = rest.slice(0, close.index);
  const body = rest.slice(close.index + close[0].length);
  return { fmRaw, body };
}
