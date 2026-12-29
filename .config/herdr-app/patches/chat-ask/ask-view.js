// The card for Claude Code's questions (ask.js), in place of herdr-chat-plus's
// promptBox. `chat` is its Chat view: scripts/herdr_chat_layout.sh hooks this in.
import { div } from "gpui-kit";
import { h_flex, v_flex, Input } from "gpui-base";
import { hc, notify } from "herdr";
import { answerAsk, parseAsk } from "./ask.js";

const current = (chat) => (chat.panel ? null : parseAsk(chat.screen));

// Boxes as clicked, shown until the terminal has caught up: {question, on: {row: bool}, waiting}.
const marks = (chat, ask) => (chat.askMarks?.question === ask.question ? chat.askMarks : null);

// One action at a time, in the order clicked: each counts from the screen the
// one before left. The click's own cx ends with the click: only the task's is used later.
function act(chat, ask, action, cx) {
  const term = chat.term;
  const shown = (chat.askMarks = marks(chat, ask) ?? { question: ask.question, on: {}, waiting: 0 });
  shown.waiting++;
  if (action.want !== undefined) shown.on[action.n] = action.want;
  cx.notify();
  cx.spawn(async (cx) => {
    const io = {
      read: async () => (await hc(["read", term, "--lines", "40"])).stdout.replace(/\s+$/, ""),
      keys: (list) => hc(["keys", term, ...list]),
      // Typed as keys when they can: `hc send` waits seconds for a turn that
      // doesn't start here. Keys lowercase a bare "B" and refuse "#" or "ö".
      send: (text) => hc(/^[\w ,./;'=[\]\\`-]*$/.test(text) && !text.includes("_")
        ? ["keys", term, "--", ...[...text].map((c) => (c === " " ? "space" : /[A-Z]/.test(c) ? `shift+${c.toLowerCase()}` : c)), "enter"]
        : ["send", "--force", term, text]),
      sleep: (ms) => cx.sleep(ms),
    };
    const before = chat.askQueue;
    let done;
    chat.askQueue = new Promise((r) => { done = r; });
    try {
      await before;
      chat.screenSeq++; // a read already under way is older than this
      const screen = await answerAsk(io, ask, action);
      if (chat.term !== term) return;
      chat.screenSeq++;
      chat.screen = parseAsk(screen) ? screen : null;
      if (!chat.screen) chat.idleAsk = null;
      chat.syncAsking?.();
    } catch (e) {
      notify({ title: "Couldn't answer the question", body: String(e?.message ?? e), level: "error" });
    } finally {
      done();
      if (--shown.waiting === 0 && chat.askMarks === shown) chat.askMarks = null;
      cx.notify();
    }
  });
}

// Enter in the free-text field. Whether it was a question of Claude's.
export function askText(chat, text, cx) {
  const ask = current(chat);
  if (!ask?.rows.some((r) => r.kind === "text")) return false;
  act(chat, ask, { do: "text", text }, cx);
  return true;
}

export function askBox(chat, t, { fsz, box }) {
  const ask = current(chat);
  if (!ask) return null;
  const on = marks(chat, ask)?.on ?? {};
  for (const n of Object.keys(on)) if (ask.rows[n]?.kind === "box") ask.rows[n].checked = on[n];
  const go = ask.rows.findIndex((r) => r.kind === "go");
  const text = ask.rows.find((r) => r.kind === "text");
  const button = (id, label, action) => chat.button(`ask-${id}`, label, (_e, cx) => act(chat, ask, action, cx), t);

  const row = (r, n) => h_flex().id(`ask-row-${n}`).w_full().min_w(0).px(12).py(8).gap(10).items_start().rounded(8).cursor_pointer()
    .border_1().border_color(r.checked ? t.accent : t.border).bg(r.checked ? t.selected : t.surface)
    .hover((s) => s.bg(t.hover))
    .on_click((_e, cx) => act(chat, ask, { do: "row", n, ...(r.kind === "box" ? { want: !r.checked } : {}) }, cx))
    .child(div().flex_none().w(box(16)).text_size(fsz(12.5)).text_color(r.checked ? t.accent : t.dim)
      .child(r.kind === "box" ? (r.checked ? "☑" : "☐") : r.checked ? "✓" : String(n + 1)))
    .child(v_flex().flex_1().min_w(0).gap(2)
      .child(div().w_full().text_size(fsz(12.5)).font_medium().text_color(t.foreground).child(r.label))
      .when(Boolean(r.desc), (el) => el.child(div().w_full().text_size(fsz(11.5)).text_color(t.muted).child(r.desc))));

  // Built like the rows, not with chat.button: clicks on that one's Next didn't arrive.
  const wide = (id, label, action, primary) => h_flex().id(`ask-row-${id}`).flex_1().min_w(0).px(12).py(8).items_center().justify_center()
    .rounded(8).cursor_pointer().border_1().border_color(primary ? t.accent : t.border).bg(primary ? t.selected : t.surface)
    .hover((el) => el.bg(t.hover))
    .on_click((_e, cx) => act(chat, ask, action, cx))
    .child(div().text_size(fsz(12.5)).font_medium().text_color(t.foreground).child(label));

  const typed = () => h_flex().w_full().min_w(0).gap(8).px(12).py(8).items_center().rounded(8).border_1().border_color(t.accent).bg(t.selected)
    .child(div().flex_none().w(box(16)).text_size(fsz(12.5)).text_color(t.accent).child(ask.multi ? "☑" : "✓"))
    .child(div().flex_1().min_w(0).text_size(fsz(12.5)).text_color(t.foreground).child(text.label))
    .child(button("clear", "Remove", { do: "clear" }));

  const field = () => h_flex().w_full().gap(6).items_center()
    .child(div().flex_1().min_w(0).child(Input.new(chat.promptInput).text_size(fsz(12.5))))
    .child(chat.button("ask-send", ask.multi ? "Add" : "Send", (_e, cx) => {
      const value = chat.promptInput.value().trim();
      if (!value) return;
      chat.promptInput.set_value("");
      act(chat, ask, { do: "text", text: value }, cx);
    }, t));

  return v_flex().w_full().min_w(0).p(12).gap(10).rounded(10).border_1().border_color(t.accent).bg(t.background)
    .child(h_flex().gap(8).items_center()
      .child(h_flex().flex_1().min_w(0).gap(6).flex_wrap().items_center().children(ask.tabs.map((tab) =>
        div().px(7).py(2).rounded(5).bg(t.raised).text_size(fsz(11)).text_color(tab.done ? t.accent : t.muted)
          .child(tab.done ? `${tab.name} ✓` : tab.name))))
      .child(chat.button("go-term2", "Show terminal", (_e, cx) => chat.showTerminal(cx), t)))
    .child(chat.promptQuestion("ask-question", ask.question, t))
    .child(v_flex().w_full().min_w(0).gap(6)
      .children(ask.rows.flatMap((r, n) => (r.kind === "box" || r.kind === "pick" ? [row(r, n)] : [])))
      .when(Boolean(text), (el) => el.child(text.label ? typed() : field())))
    .child(h_flex().w_full().gap(6).items_center()
      .when(go >= 0, (el) => el.child(wide("go", ask.rows[go]?.label ?? "", { do: "row", n: go }, true)))
      .when(ask.tabs.length > 1, (el) => el.child(wide("back", "Back", { do: "back" })))
      .child(wide("cancel", "Cancel", { do: "cancel" })));
}
