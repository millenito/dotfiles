// node follow.test.mjs
import assert from "node:assert";
import { follow } from "./follow.js";
const st = () => ({ saved: new Map() });
const at = (o) => ({ tab: "A", view: "main", ownerTab: null, ownerPane: null, focus: "a1", has: () => true, time: 0, ...o });
const chatA = { view: "chatA", ownerTab: "A", ownerPane: "a1" };
let s = st();
assert.equal(follow(s, at()), null);
assert.equal(follow(s, at(chatA)), null); // opened a chat
assert.equal(follow(s, at({ ...chatA, tab: "B", focus: "b1" })), "main"); // other tab: its terminal
assert.equal(follow(s, at({ ...chatA, tab: "B", focus: "b1", time: 10 })), null); // on its way
assert.equal(follow(s, at({ tab: "B", focus: "b1", time: 20 })), null);
assert.equal(follow(s, at({ time: 30 })), "chatA"); // back: the chat again
assert.equal(follow(s, at({ time: 40 })), null); // pending doesn't forget it
assert.equal(follow(s, at({ ...chatA, time: 50 })), null);
assert.equal(follow(s, at({ ...chatA, focus: "nvim", time: 60 })), "main"); // nvim opened
assert.equal(follow(s, at({ focus: "nvim", time: 70 })), null);
assert.equal(s.saved.size, 0);
s = st(); follow(s, at({ focus: "nvim" }));
assert.equal(follow(s, at({ ...chatA, focus: "nvim" })), null); // opened from an unfocused pane's header
assert.equal(follow(s, at({ ...chatA })), null); // focus moves to its own terminal
assert.equal(follow(s, at({ view: "chatA" })), "main"); // its terminal ended
s = st(); follow(s, at(chatA)); follow(s, at(chatA)); follow(s, at({ tab: "B" }));
assert.equal(follow(s, at({ has: () => false })), null); // saved page is gone
console.log("ok");
