// Find in a preview: `/` or cmd-f, then Enter or n / p (N). One file for both
// mods: scripts/herdr_chat_layout.sh copies it (and match.js) into herdr-preview's
// `preview` and into herdr-nvim.
import { div } from "gpui-kit";
import { h_flex, v_flex, Input, InputState, ScrollHandle } from "gpui-base";
import { settings, theme } from "herdr";
import { matches } from "./match.js";

const MARGIN = 60; // kept above and below a match, like vim's scrolloff
const PAINTED = 400; // matches painted at once, around the current one

export class Find {
  // `web`, for a page this mod doesn't draw: called with {q, step} instead.
  constructor(cx, web = null) {
    this.web = web;
    this.handle = cx.focus_handle();
    this.scroll = ScrollHandle.new();
    this.input = InputState.new({ placeholder: "Find" });
    this.input.on("focus", () => { this.typing = true; });
    this.input.on("blur", () => { this.typing = false; });
    this.input.on("change", (_e, cx) => { this.query = this.input.value(); this.look(this.from); cx.notify(); });
    this.input.on("submit", (_e, cx) => { if (this.count) this.handle.focus(); cx.notify(); });
    this.parts = [];
    this.reset();
  }

  // Another page: no search.
  reset() {
    this.open = false;
    this.query = "";
    this.hits = [];
    this.at = -1;
    this.goal = this.anchor = null;
  }

  // How many matches; the web page tells its own (`found`).
  get count() { return this.found ? this.found.count : this.hits.length; }

  start(cx) {
    this.open = true;
    // About where the page is scrolled to, as a share of its text: the first match is from there on.
    const room = this.scroll.content_size().height;
    this.from = this.at >= 0 ? this.hits[this.at] : room ? this.scroll.offset().y / room : 0;
    this.input.focus();
    this.input.set_selected_range({ start: 0, end: this.input.value().length });
    this.query = this.input.value();
    if (this.query) this.look(this.from);
    cx.notify();
  }

  stop(cx) {
    this.reset();
    this.found = null;
    this.web?.({ q: "", step: 0 });
    this.handle.focus();
    cx.notify();
  }

  // The matches of the query, the current one the first from `from` on.
  look(from = 0) {
    if (this.isWeb) return this.web({ q: this.query, step: 0 });
    this.found = null;
    this.hits = matches(this.parts, this.query);
    if (typeof from === "number") {
      let left = from * this.parts.reduce((n, p) => n + (p?.length ?? 0), 0);
      const part = this.parts.findIndex((p) => (left -= p?.length ?? 0) < 0);
      from = { part, start: part < 0 ? 0 : left + this.parts[part].length };
    }
    const next = this.hits.findIndex((h) => h.part > from.part || (h.part === from.part && h.start >= from.start));
    this.at = this.hits.length ? Math.max(0, next) : -1;
    this.reveal();
  }

  step(by) {
    if (!this.open || !this.query) return;
    if (this.isWeb) return this.web({ q: this.query, step: by });
    if (!this.hits.length) return;
    this.at = (this.at + by + this.hits.length) % this.hits.length;
    this.reveal();
  }

  // A text view can't say where a piece of its text is: the page up to the
  // match is drawn once, unseen, and its height is where the match ends.
  reveal() {
    const hit = this.hits[this.at];
    this.goal = hit ? { ...hit, rev: (this.rev = (this.rev ?? 0) + 1) } : null;
  }

  // A key on the page (or one the field left). True: it was ours.
  key(e, cx) {
    const typing = !this.handle.is_focused(); // keys come from the field, or from the page itself
    const k = e.key_char?.trim() && !e.modifiers.platform && !e.modifiers.control && !e.modifiers.alt ? e.key_char : e.keystroke;
    if (k === "cmd-f" || (!typing && k === "/")) this.start(cx);
    else if (!this.open) return false;
    else if (k === "escape") this.stop(cx);
    else if (typing) return false;
    else if (k === "n" || k === "enter") this.step(1);
    else if (k === "p" || k === "N" || k === "shift-enter") this.step(-1);
    else return false;
    cx.stop_propagation();
    cx.notify();
    return true;
  }

  bar(t) {
    const at = this.found ? this.found.at : this.at;
    const says = !this.query ? "" : this.count ? `${at + 1} of ${this.count}` : "No match";
    return h_flex().flex_1().min_w(0).items_center().gap(8).text_size(12)
      .child(Input.new(this.input).flex_1().min_w(60).h(22).px(8).rounded(5).border_1().border_color(this.typing ? t.accent : t.input).bg(t.background).text_color(t.foreground))
      .child(div().flex_none().text_color(this.query && !this.count ? t.blocked : t.dim).child(says));
  }

  // The page: `parts` (Markdown strings, or functions drawing something else),
  // each string drawn by `draw(id, md)`, in one scroll area with the matches painted.
  page(parts, draw, id, { px, py }) {
    const text = parts.map((p) => (typeof p === "string" ? p : null));
    if (text.length !== this.parts.length || text.some((p, i) => p !== this.parts[i])) {
      this.parts = text;
      if (this.open && this.query) this.look(this.hits[this.at] ?? 0); // the file changed
    }
    const t = theme(), first = Math.max(0, this.at - PAINTED / 2);
    const painted = this.open ? this.hits.slice(first, first + PAINTED) : [];
    const paint = (view, i) => {
      for (const h of painted) if (h.part === i && h !== this.hits[this.at]) view = view.highlight_range(h.start, h.end, t.ansi3 + "55");
      const h = this.open ? this.hits[this.at] : null;
      return h?.part === i ? view.highlight_range(h.start, h.end, t.accent + "60") : view;
    };
    const page = () => v_flex().w_full().px(px).py(py);
    const goal = this.open ? this.goal : null;
    return div().id(`${id}-scroll`).relative().size_full().overflow_y_scrollbar().track_scroll(this.scroll)
      .child(page().children(parts.map((p, i) => (typeof p === "string" ? paint(draw(`${id}-${i}`, p), i) : p()))))
      .child(div().absolute().left(0).w(1).top(this.anchor?.top ?? 0).h(this.anchor?.height ?? 1))
      .when(Boolean(goal), (el) => el.child(page().id(`${id}-measure-${goal.rev}`).absolute().top(0).left(0).opacity(0)
        .on_size_change((size, cx) => {
          // Its first size is an empty one: long text is read in the background.
          if (this.goal?.rev !== goal.rev || size.height / (settings().zoom || 1) <= 2 * py + 1) return;
          this.goal = null;
          const y = size.height / (settings().zoom || 1) - py;
          const top = Math.max(0, y - MARGIN);
          this.anchor = { top, height: Math.max(1, Math.min(MARGIN * 1.7, this.scroll.content_size().height - top)) };
          this.scroll.scroll_to_item(1);
          cx.notify();
        })
        .children(parts.slice(0, goal.part + 1).map((p, i) => (typeof p !== "string" ? p()
          : draw(`${id}-measure-${goal.rev}-${i}`, i === goal.part ? p.slice(0, goal.end) : p))))));
  }
}
