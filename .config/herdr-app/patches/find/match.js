// What the find bar looks for in a Markdown text. Pure: match.test.mjs runs it.

const blank = (s) => s.replace(/[^\n]/g, "\0");
// Inline code stays; what the page doesn't show goes: pictures, link targets, tags.
const UNSEEN = /(`+)(?:(?!\1)[^])*?\1|<!--[^]*?-->|!\[[^\]\n]*\]\([^)\n]*\)|\]\([^)\n]*\)|^ {0,3}\[[^\]\n]+\]:.*$|<\/?[a-zA-Z][\w-]*(?:\s[^>\n]*)?\/?>/gm;
const FENCED = /^( {0,3})(`{3,}|~{3,})([^\n]*)\n([^]*?)(?:^ {0,3}\2[`~]*[ \t]*$|(?![^]))/gm;

// `md` with everything the page doesn't show blanked, every offset kept.
export function visible(md) {
  const inline = (s) => s.replace(UNSEEN, (all, ticks) => (ticks ? all : blank(all)));
  let out = "", at = 0;
  for (const m of md.matchAll(FENCED)) {
    const code = m.index + m[0].indexOf("\n") + 1, end = m.index + m[0].length;
    out += inline(md.slice(at, m.index)) + blank(md.slice(m.index, code)) + m[4] + blank(md.slice(code + m[4].length, end));
    at = end;
  }
  return out + inline(md.slice(at));
}

// The query as vim's ignorecase + smartcase reads it; a space also matches a line's end.
export function pattern(query) {
  const words = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(words, /\p{Lu}/u.test(query) ? "gu" : "giu");
}

// Every match in `parts` (Markdown strings; anything else is a picture): {part, start, end}.
export function matches(parts, query) {
  if (!query.trim()) return [];
  const re = pattern(query);
  return parts.flatMap((md, part) => (typeof md !== "string" ? []
    : [...visible(md).matchAll(re)].map((m) => ({ part, start: m.index, end: m.index + m[0].length }))));
}
