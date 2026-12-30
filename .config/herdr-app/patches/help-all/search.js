// The all-keys popup's data: plain names for our own shortcuts, and the search
// over keys and names. Pure: search.test.mjs runs it.

// Commands in keys.json that aren't Herdr's own.
const NAMES = {
  "mod.open:file-picker": "Find a file, with a preview",
  "mod.open:herdr-nvim": "Files sidebar: open / close",
  "herdr-nvim.reveal": "Files sidebar: go to it, on nvim's file",
  "herdr-nvim.pane": "Show / hide the pane beside the sidebar",
  "herdr-nvim.pick": "Open a file from the agent's output",
  "mod.open:gitview-sidebar": "Gitview sidebar: open / close",
  "mod.open:gitview-tab": "Gitview in its own tab",
  "mod.open:redline-tab": "Redline: pull / merge requests in a tab",
  "mod.open:chat": "New chat",
  "chat-follow.toggle": "Switch between Chat and TUI",
  "chat.side": "Side chat",
  "sheet-tabs-preview.artifacts": "Artifacts panel: open / close",
  "layout.toggle:preview-panel": "Preview panel: open / close",
  "mod.open:help-all": "All keybinds (this list)",
  "tui-keys.prefix": "TUI prefix, then a TUI key",
  "tui-keys.left": "Go left (vim splits, panes, then the spaces and agents lists)",
  "tui-keys.down": "Go down (vim splits, then panes)",
  "tui-keys.up": "Go up (vim splits, then panes)",
  "tui-keys.right": "Go right (vim splits, then panes)",
};
export const nameOf = (action) => NAMES[action] ?? null;

// Not keys, but good to find here.
export const COMMANDS = [{ title: "run in a terminal", keys: [
  { caps: ["herdr-preview <file or URL>"], label: "Show it in the Preview panel" },
  { caps: ["mdp <file>"], label: "The same: a shorter herdr-preview" },
] }, { title: "spaces and agents lists (ctrl-h from the left pane)", keys: [
  { caps: ["j", "k", "↓", "↑"], label: "Move" },
  { caps: ["g", "G"], label: "First / last" },
  { caps: ["l", "⏎", "→"], label: "Go to the space or agent" },
  { caps: ["a"], label: "Spaces: new" },
  { caps: ["r"], label: "Spaces: rename" },
  { caps: ["d"], label: "Spaces: close (asks first)" },
  { caps: ["z", "="], label: "Agents: show / hide the idle ones" },
  { caps: ["q", "Esc"], label: "Back to the panes" },
  { caps: ["?"], label: "All keybinds" },
] }, { title: "previews: the panel, and nvim's (ctrl-l or a click first)", keys: [
  { caps: ["/", "⌘F"], label: "Find in the page" },
  { caps: ["⏎", "n"], label: "Next match" },
  { caps: ["p", "N", "⇧⏎"], label: "Previous match" },
  { caps: ["Esc"], label: "Stop finding; again: back to the panes" },
] }];

const MODS = {
  cmd: ["cmd", "command", "super", "win", "platform"], ctrl: ["ctrl", "control"],
  alt: ["alt", "option", "opt"], shift: ["shift"], fn: ["fn", "function"],
};
const SYMBOLS = { "⌘": "cmd", "⌃": "ctrl", "⌥": "alt", "⇧": "shift" };
// Other ways to say a key: symbol or word -> its name.
const KEYS = {
  "⏎": "enter", return: "enter", esc: "escape", "⌫": "backspace", "⇥": "tab", "␣": "space",
  "←": "left", "→": "right", "↑": "up", "↓": "down", pgup: "pageup", pgdn: "pagedown", del: "delete",
};
const modOf = (word) => Object.keys(MODS).find((m) => MODS[m].includes(word));
const keyName = (word) => KEYS[word.toLowerCase()] ?? (word.length === 1 ? word : word.toLowerCase());

// "cmd-shift-e", "⌘J", "L", "Esc" -> {mods, key}; a capital letter is shift.
function stroke(text) {
  const mods = new Set();
  let rest = text;
  while (rest.length > 1 && SYMBOLS[rest[0]]) { mods.add(SYMBOLS[rest[0]]); rest = rest.slice(1); }
  for (let at; (at = rest.indexOf("-")) > 0 && modOf(rest.slice(0, at).toLowerCase()) && rest.length > at + 1; rest = rest.slice(at + 1)) mods.add(modOf(rest.slice(0, at).toLowerCase()));
  const key = keyName(rest);
  if (/^[A-Z]$/.test(key)) { if (!mods.size) mods.add("shift"); return { mods, key: key.toLowerCase() }; }
  return { mods, key };
}

// `keys`: every way the row's keys are written, each one stroke.
export const searchable = (keys, text) => ({ strokes: keys.filter(Boolean).map(stroke), text: text.toLowerCase() });

// The query's words: "command+shift+e", "cmd e", "cmd-e" and "⌘⇧E" are the same.
function words(query) {
  return query.trim().split(/\s+/).flatMap((w) => {
    const spelled = w.replace(/[⌘⌃⌥⇧]/g, (c) => `${SYMBOLS[c]}+`);
    return spelled.length === 1 ? [spelled] : spelled.split(/(?<=[^+-])[+-]/).filter(Boolean);
  });
}

// Every word must match. One character is a key ("e", "?"; "L" only with
// shift); a modifier's name is that modifier, on the same key; a longer word is
// a key's name (enter, tab), the start of a modifier's, or part of the text.
export function matches(row, query) {
  const list = words(query);
  if (!list.length) return true;
  const mods = [], keys = [], loose = [];
  for (const w of list) {
    const mod = modOf(w.toLowerCase());
    if (mod) mods.push(mod);
    else if (w.length === 1) keys.push(w);
    else loose.push(w.toLowerCase());
  }
  const one = (s, k) => s.key === keyName(k).toLowerCase() && (!/^[A-Z]$/.test(k) || mods.length > 0 || s.mods.has("shift"));
  const fits = (s) => mods.every((m) => s.mods.has(m)) && keys.every((k) => one(s, k))
    && loose.every((w) => row.text.includes(w) || s.key === keyName(w) || [...s.mods].some((m) => MODS[m].some((n) => n.startsWith(w))));
  return row.strokes.some(fits) || (!mods.length && !keys.length && loose.every((w) => row.text.includes(w)));
}
