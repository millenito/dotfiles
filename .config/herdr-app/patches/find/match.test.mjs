import assert from "node:assert";
import { matches, visible } from "./match.js";
const text = (md, q) => matches([md], q).map((m) => md.slice(m.start, m.end));
const md = "# Foo bar\n\nA [foo](http://foo.com) and `<foo>` ![foo](foo.png) <b class=\"foo\">x</b>\n\n```foo\nfoo(1)\n```\n[foo]: http://foo\nfoo\nbar\n";
assert.equal(visible(md).length, md.length);
assert.deepEqual(text(md, "foo"), ["Foo", "foo", "foo", "foo", "foo"]); // title, link text, inline code, code, last
assert.deepEqual(text(md, "Foo"), ["Foo"]); // a capital: exact case
assert.deepEqual(text(md, "foo bar"), ["Foo bar", "foo\nbar"]);
assert.deepEqual(text("a.b axb (x", "a.b"), ["a.b"]);
assert.deepEqual(text("a (x", "(x"), ["(x"]);
assert.deepEqual(text("``` js\nopen fence foo", "foo"), ["foo"]);
assert.deepEqual(text("abc", "  "), []);
assert.deepEqual(matches(["foo", null, "a foo"], "foo"), [{ part: 0, start: 0, end: 3 }, { part: 2, start: 2, end: 5 }]);
console.log("ok");
