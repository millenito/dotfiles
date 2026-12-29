// Claude Code's AskUserQuestion screen, read and answered row by row.
// herdr-chat-plus reads it with its general menu parser (prompt.js), which
// takes the free-text row for a checkbox and glues "Next" to it.
//
//     Ask  Colour ✔   Fruit   Submit        (one question: "Ask · Fruit")
//     Pick any fruits?
//     ❯ 1. [ ] Apple
//              Crunchy.
//       2. [ ] Type something else           <- keys type into it
//          Next                              <- a row of its own; or Submit
//     ↑/↓ to navigate · space to toggle · esc to cancel

const HEADER = /^\s*Ask(?: · |\s{2,})\S/;
const HINT = /↑\/↓ to navigate/;
const ROW = /^\s*(❯)?\s*(\d+)\.\s+(?:\[([ ✔✓xX])\](?:\s|$))?\s*(.*)$/;
const GO = /^\s*(❯)?\s+(Next|Submit)\s*$/;

// {tabs: [{name, done}], question, review, multi, selected, rows: [{kind, label,
// desc, checked}]} or null. kind: "box" a checkbox, "pick" a choice, "text" the
// free-text row (label: what's typed, or ""), "go" Next or Submit.
export function parseAsk(screen) {
  const lines = (screen ?? "").split("\n");
  const end = lines.findLastIndex((l) => HINT.test(l));
  const top = lines.slice(0, Math.max(end, 0)).findLastIndex((l) => HEADER.test(l));
  // Below the hint there's at most a line or two: else it's old scrollback.
  if (top < 0 || lines.slice(end + 1).filter((l) => l.trim()).length > 2) return null;
  const rows = [], asked = [];
  let selected = -1;
  for (const l of lines.slice(top + 1, end)) {
    if (!l.trim()) continue;
    const go = rows.at(-1)?.kind === "box" && GO.exec(l);
    const m = !go && ROW.exec(l);
    if (go) {
      if (go[1]) selected = rows.length;
      rows.push({ kind: "go", label: go[2] });
    } else if (m && Number(m[2]) === rows.length + 1) {
      if (m[1]) selected = rows.length;
      const box = m[3] !== undefined;
      // A choice made earlier ends in ✔ when you come back to its question.
      const done = !box && /\s[✔✓]$/.test(m[4]);
      rows.push({ kind: box ? "box" : "pick", label: done ? m[4].slice(0, -1).trim() : m[4].trim(), desc: "",
        ...(box ? { checked: m[3] !== " " } : done ? { checked: true } : {}) });
    } else if (rows.length) {
      const r = rows.at(-1);
      if (r.kind === "go") return null;
      r.desc = `${r.desc ?? ""} ${l.trim()}`.trim();
    } else asked.push(l.trim().replace(/^[│┃▌▎▏|]\s*/, "")); // a long question has a bar beside it
  }
  if (rows.length < 2 || selected < 0) return null;
  const multi = rows.some((r) => r.kind === "box");
  if (multi && rows.at(-1).kind !== "go") return null;
  const review = rows[0].label === "Submit answers";
  const text = multi ? rows.at(-2) : rows.findLast((r) => /^Type something/.test(r.label));
  if (text && !review) {
    // A long answer wraps: the rest of it was read as a description.
    const typed = /^Type something/.test(text.label) && !text.checked ? "" : `${text.label} ${text.desc}`.trim();
    Object.assign(text, { kind: "text", label: typed, desc: "" });
  }
  const names = lines[top].trim().replace(/^Ask(?: · |\s+)/, "").split(/\s{2,}/);
  const tabs = names.filter((n) => n !== "Submit").map((n) => ({ name: n.replace(/\s*[✔✓]$/, ""), done: /[✔✓]$/.test(n) }));
  return { tabs, question: asked.join(review ? "\n\n" : " "), review, multi, selected, rows };
}

const move = (from, to) => Array(Math.abs(to - from)).fill(to > from ? "down" : "up");

// The keys for one action on the screen as it is now, or null when it doesn't
// fit: {do: "row", n, want} makes a box ticked or not (no `want`: the other way),
// takes a choice or goes on; {do: "text"} goes
// to the empty free-text row; {do: "clear"} empties it; {do: "back"}, {do: "cancel"}.
export function askKeys(ask, action) {
  const text = ask.rows.findIndex((r) => r.kind === "text");
  if (action.do === "row") {
    const r = ask.rows[action.n];
    if (!r || r.kind === "text") return null;
    if (r.kind === "box" && action.want === r.checked) return [];
    return [...move(ask.selected, action.n), r.kind === "box" ? "space" : "enter"];
  }
  // On the free-text row ← and Esc belong to the text: leave it first.
  if (action.do === "back") return [...move(ask.selected, 0), "left"];
  if (action.do === "cancel") return [...move(ask.selected, 0), "esc"];
  if (text < 0) return null;
  const wipe = Array(ask.rows[text].label.length).fill("backspace");
  return [...move(ask.selected, text), ...wipe];
}

// Does `action` on the question `seen` and returns the screen after it. The
// screen is read again first, so a click counts from where the terminal is
// now. io: {read(), keys(list), send(text) (forced), sleep(ms)}.
export async function answerAsk(io, seen, action) {
  const before = await io.read();
  const now = parseAsk(before);
  if (!now || now.question !== seen.question || now.rows.length !== seen.rows.length) return before;
  const keys = askKeys(now, action);
  if (!keys || (!keys.length && action.do !== "text")) return before;
  if (keys.length) await io.keys(keys);
  if (action.do === "text") {
    // Forced past Herdr's "it's asking something" check: only onto the text row.
    await io.sleep(150);
    const there = parseAsk(await io.read());
    if (there?.question !== seen.question || there.rows[there.selected].kind !== "text") return io.read();
    await io.send(action.text);
  }
  let after = before;
  for (let i = 0; i < 12; i++) {
    await io.sleep(100);
    const next = await io.read();
    if (next !== before && next === after) break; // changed, and settled
    after = next;
  }
  return after;
}
