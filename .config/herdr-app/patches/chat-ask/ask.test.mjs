// node ask.test.mjs. The screens are Claude Code 2.1.354's.
import assert from "node:assert";
import { answerAsk, askKeys, parseAsk } from "./ask.js";
const fruit = (o = {}) => { const m = (n) => (o.at === n ? "❯" : " "), b = (n) => (o.on?.includes(n) ? "✔" : " "); return `
❯ Q1: 1. an older message
────────────
  Ask  Colour ✔   Fruit   Submit

  Pick any fruits?
  ${m(0)} 1. [${b(0)}] Apple
           Crunchy.
  ${m(1)} 2. [${b(1)}] Pear
           2. soft
  ${m(2)} 3. [${b(2)}] ${o.text ?? "Type something else"}
  ${m(3)}    Next

  ↑/↓ to navigate · ←/→ to switch · space to toggle · esc to cancel`; };
let a = parseAsk(fruit({ at: 0, on: [1] }));
assert.equal(a.question, "Pick any fruits?");
assert.deepEqual(a.tabs, [{ name: "Colour", done: true }, { name: "Fruit", done: false }]);
assert.deepEqual(a.rows.map((r) => [r.kind, r.label, r.desc, r.checked]), [["box", "Apple", "Crunchy.", false], ["box", "Pear", "2. soft", true], ["text", "", "", false], ["go", "Next", undefined, undefined]]);
assert.deepEqual(askKeys(a, { do: "row", n: 1 }), ["down", "space"]);
assert.deepEqual(askKeys(a, { do: "row", n: 3 }), ["down", "down", "down", "enter"]);
assert.deepEqual(askKeys(a, { do: "row", n: 1, want: true }), []); // ticked already
assert.deepEqual(askKeys(a, { do: "row", n: 1, want: false }), ["down", "space"]);
assert.equal(parseAsk(fruit({ at: 0 }).replace("  Pick", "  │ Pick")).question, "Pick any fruits?");
assert.equal(askKeys(a, { do: "row", n: 2 }), null); // the bug: never a key into the text row
a = parseAsk(fruit({ at: 3, on: [2], text: "kiwi" })); // the cursor on Next
assert.equal(a.selected, 3);
assert.deepEqual(askKeys(a, { do: "clear" }), ["up", ...Array(4).fill("backspace")]);
assert.deepEqual(askKeys(a, { do: "cancel" }), ["up", "up", "up", "esc"]);
assert.equal(parseAsk(fruit({ at: 2, on: [2], text: "" })).rows[2].label, ""); // a lone space typed
a = parseAsk("  Ask  Colour ✔   Fruit   Submit\n  Pick one?\n    1. Red\n       Warm.\n  ❯ 2. Blue ✔\n    3. Type something else\n  ↑/↓ to navigate · enter to select");
assert.deepEqual(a.rows.map((r) => [r.kind, r.label, r.checked]), [["pick", "Red", undefined], ["pick", "Blue", true], ["text", "", undefined]]);
a = parseAsk("  Ask  Colour ✔   Fruit ✔   Submit\n  Colour:  Red\n  Fruit:   Pear\n  ❯ 1. Submit answers\n    2. Cancel\n  ↑/↓ to navigate · enter to select");
assert.equal(a.review, true); assert.equal(a.question, "Colour:  Red\n\nFruit:   Pear");
assert.deepEqual(parseAsk("  Ask · Fruit\n  Any?\n  ❯ 1. [ ] A\n    2. [ ] Type something else\n       Submit\n  ↑/↓ to navigate").tabs, [{ name: "Fruit", done: false }]);
assert.equal(parseAsk("  Do you want to proceed?\n  ❯ 1. Yes\n    2. No\n  Esc to cancel"), null); // permissions keep the old card
assert.equal(parseAsk(fruit({ at: 0 }) + "\n⏺ Answered\n  more\n  and more"), null); // scrolled away
// Another question by now, or the cursor not on the text row: nothing is typed.
const sent = [], io = (s) => ({ read: async () => s, keys: async (k) => sent.push(k), send: async (x) => sent.push(x), sleep: async () => {} });
await answerAsk(io(fruit({ at: 0 }).replace("fruits", "cars")), parseAsk(fruit({ at: 0 })), { do: "row", n: 0 });
assert.deepEqual(sent, []);
await answerAsk(io(fruit({ at: 0 })), parseAsk(fruit({ at: 0 })), { do: "text", text: "x" });
assert.deepEqual(sent, [["down", "down"]]);
console.log("ok");
