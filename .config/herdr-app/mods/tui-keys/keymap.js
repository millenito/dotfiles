// Keys after the prefix (alt+space), migrated from ~/.config/herdr/config.toml
// plus the TUI defaults that file left alone. Value: [command, args] or a
// name main.js handles itself.
export const KEYS = {
  s: ["pane.split", { direction: "down" }],
  v: ["pane.split", { direction: "right" }],
  x: ["pane.close"],
  t: ["tab.new"],
  r: ["tab.rename"],
  w: ["tab.close"],
  "<": ["tab.move", { by: -1 }],
  ">": ["tab.move", { by: 1 }],
  "shift-t": ["space.new"],
  "shift-r": ["space.rename"],
  "shift-w": ["space.close"],
  g: ["mod.open", { name: "picker" }],
  space: ["mod.open", { name: "picker" }],
  tab: ["space.next"],
  "shift-tab": ["space.prev"],
  ";": "last-pane",
  n: ["agent.next"],
  p: ["agent.prev"],
  "shift-z": "resize",
  "shift-f12": ["app.settings"],
  // TUI defaults
  h: ["pane.go", { direction: "left" }],
  j: ["pane.go", { direction: "down" }],
  k: ["pane.go", { direction: "up" }],
  l: ["pane.go", { direction: "right" }],
  z: ["pane.zoom"],
  b: ["layout.toggle", { id: "sidebar" }],
  q: ["app.quit"],
  o: "attention",
  "shift-p": ["pane.rename"],
  "shift-g": "worktree",
  "?": ["app.help"],
};
for (let i = 1; i <= 9; i++) KEYS[i] = ["tab.select", { index: i }];

export const RESIZE = { h: "left", j: "down", k: "up", l: "right", left: "left", down: "down", up: "up", right: "right" };

const SHIFTED = { ",": "<", ".": ">", "/": "?" };

// "s", "shift-t", "<": punctuation by the character it types, the rest by key.
export function chord(e) {
  const m = e.modifiers ?? {};
  if (m.control || m.alt || m.platform) return e.keystroke;
  if (e.key_char && /^[^\w\s]$/.test(e.key_char)) return e.key_char;
  if (m.shift && SHIFTED[e.key]) return SHIFTED[e.key];
  return (m.shift && !/^[^\w\s]$/.test(e.key) ? "shift-" : "") + e.key.toLowerCase();
}

// Same matcher as vim-herdr-navigation.
export const isVim = (name) => /^g?(view|l?n?vim?x?)(diff)?$/.test((name ?? "").toLowerCase());
