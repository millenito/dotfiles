// node search.test.mjs
import assert from "node:assert";
import { matches, nameOf, searchable } from "./search.js";
const rows = {
  cmdE: searchable(["cmd-e"], "Files sidebar: open / close"), cmdShiftE: searchable(["cmd-shift-e"], "Files sidebar: go to it"),
  cmdJ: searchable(["⌘J"], "hide this pane"), l: searchable(["l", "⏎", "→"], "open in nvim"), L: searchable(["L"], "history"),
  stage: searchable(["s"], "stage"), ctrlH: searchable(["ctrl-h"], "Go left"), q: searchable(["q", "Esc"], "back to nvim"),
  minus: searchable(["cmd--"], "app zoom out"), plus: searchable(["cmd-+"], "app zoom in"), tab: searchable(["ctrl-shift-tab"], "tab prev"),
  help: searchable(["cmd-shift-/"], "all keybinds"), quest: searchable(["?"], "all keys"),
};
const find = (q) => Object.keys(rows).filter((k) => matches(rows[k], q)).join(" ");
const is = (q, want) => assert.equal(find(q), want, `"${q}"`);
is("e", "cmdE cmdShiftE");
for (const q of ["cmd e", "command+e", "cmd-e", "⌘e", "⌘E", "Command E", "e cmd"]) is(q, "cmdE cmdShiftE");
for (const q of ["cmd shift e", "command+shift+e", "cmd-shift-e", "⌘⇧E", "shift e"]) is(q, "cmdShiftE");
is("cmd", "cmdE cmdShiftE cmdJ minus plus help"); is("command", find("cmd"));
is("shift", "cmdShiftE L tab help"); is("ctrl", "ctrlH tab"); is("control", "ctrlH tab"); is("comm", find("cmd"));
is("l", "l L"); is("L", "L"); is("enter", "l"); is("return", "l"); is("esc", "q"); is("escape", "q");
is("-", "minus"); is("+", "plus"); is("cmd -", "minus"); is("?", "quest"); is("/", "help");
is("stage", "stage"); is("sidebar", "cmdE cmdShiftE"); is("cmd sidebar", "cmdE cmdShiftE"); is("nvim l", "l"); is("option", "");
is("cmd-", find("cmd")); is("cmd+", find("cmd")); is("zoom out", "minus"); is("  ", Object.keys(rows).join(" "));
const cmd = searchable(["herdr-preview <file or URL>"], "run in a terminal herdr-preview <file or URL> Show it in the Preview panel");
for (const q of ["preview", "herdr-preview", "terminal"]) assert(matches(cmd, q), q);
assert(!matches(cmd, "e") && !matches(cmd, "cmd"));
assert.equal(nameOf("mod.open:gitview-tab"), "Gitview in its own tab"); assert.equal(nameOf("tab.new"), null);
console.log("ok");
