// The sidebar's Spaces and Agents lists, with a keyboard: `pane.go` (ctrl-hjkl)
// reaches them. The lists are Herdr's: scripts/herdr_chat_layout.sh copies its
// `sheet-side` here, with main.js as side.js.
import { div } from "gpui-kit";
import { ScrollHandle } from "gpui-base";
import { agents, checking, layout, nextCommand, run, setShared, shared, spaces, terminals, theme } from "herdr";
import SheetSide from "./side.js";
import { DEFAULT_SIDEBAR_WIDTH, SIDEBAR, expanded, findNode, toggleSidebar } from "./sidebar.js";

// Shown in the all-keys popup too: patches/help-all/search.js.
const KEYS = {
  j: "down", down: "down", k: "up", up: "up", g: "first", G: "last", "shift-g": "last",
  l: "open", enter: "open", right: "open", q: "leave", escape: "leave", z: "idle", "=": "idle", "?": "help",
  a: "add", r: "rename", d: "close",
};

export default class SideLists extends SheetSide {
  init(props, cx) {
    super.init(props, cx);
    this.handle = cx.focus_handle();
    this.scroll ??= ScrollHandle.new();
    this.order = []; // the rows as drawn: {id, open}
    if (this.spaces) {
      const open = ({ w }) => () => w.active ? this.leave() : run("space.select", { id: w.id });
      this.wrap(this.spaces, "row", (r) => [r.w.id, open(r)]);
      this.wrap(this.spaces, "compact", (r) => [r.w.id, open(r)]);
    }
    if (this.agents) {
      this.wrap(this.agents, "row", (_t, a) => [a.address, () => run("pane.focus", { pane: a.pane })]);
      this.wrap(this.agents, "subRow", (_t, _parent, { terminal: k }, _shown, listed) =>
        [k.address, () => run(listed.has(k.address) ? "pane.focus" : "terminal.peek", { terminal: k.address })]);
    }
    cx.spawn(async (cx) => {
      for (;;) if ((await nextCommand()) === "focus") this.arrive(cx);
    });
    // Losing the keyboard is no event: redraw without the border.
    cx.timer.every(150, (cx) => { this.tell(); if (this.drawnFocused && !this.handle.is_focused()) cx.notify(); });
    this.tell();
  }

  // Note each row as the list draws it, and outline the one under the cursor.
  wrap(list, method, of) {
    const draw = list[method].bind(list);
    list[method] = (...args) => {
      const [id, open] = of(...args), el = draw(...args), entry = { id, open, el };
      this.order.push(entry);
      if (!this.drawnFocused || id !== this.cursor) return el;
      return entry.el = el.relative().child(div().absolute().inset_0().rounded(7).border(1).border_color(theme().accent));
    };
  }

  // For tui-keys: Herdr still calls the pane behind focused, and a vim there
  // would get the ctrl-hjkl that leave this list. The layout's name, so a value
  // left behind by a layout switch counts for nothing in the next one.
  tell() {
    const key = `side-lists.${this.part}`, value = this.handle.is_focused() ? shared("layout") : null;
    if (!checking() && (shared(key) ?? null) !== value) setShared(key, value);
  }

  arrive(cx) {
    // The folded rail has no names to choose by.
    if (!expanded(findNode(layout(), SIDEBAR.id)?.size?.px ?? DEFAULT_SIDEBAR_WIDTH)) toggleSidebar();
    if (!this.asking) this.cursor = (this.spaces ? spaces().find((s) => s.active)?.id : agents().find((a) => a.focused)?.address) ?? null;
    this.asking = false;
    this.handle.focus();
    this.tell();
    cx.notify();
  }

  leave() { run("pane.go", { direction: "right" }); }

  key(e, cx) {
    const m = e.modifiers ?? {};
    if (m.platform || m.control || m.alt) return;
    const action = KEYS[e.key_char?.trim() ? e.key_char : e.keystroke];
    if (!action) return;
    cx.stop_propagation();
    const last = this.order.length - 1, at = this.order.findIndex((r) => r.id === this.cursor);
    if (action === "open") return this.order[at]?.open();
    if (action === "leave") return this.leave();
    if (action === "help") return run("mod.open", { name: "help-all" });
    if (action === "add" || action === "rename" || action === "close") {
      if (!this.spaces) return;
      if (action === "add") return run("space.new");
      if (at < 0) return;
      this.asking = true; // the dialog gives the keyboard back: stay on this row
      return run(`space.${action}`, { id: this.cursor });
    }
    if (action === "idle") {
      if (!this.agents) return;
      this.agents.idleOpen = !this.agents.idleOpen;
      localStorage.setItem("idle.open", String(this.agents.idleOpen));
    } else {
      const to = { down: at + 1, up: at - 1, first: 0, last }[action];
      this.cursor = this.order[Math.max(0, Math.min(last, to))]?.id ?? null;
      this.reveal = true;
    }
    cx.notify();
  }

  // side.js draws the list's children through this, to scroll to the cursor's.
  track(rows) {
    // A row that is gone (a closed space, a folded group): the one in its place.
    const now = this.order.findIndex((r) => r.id === this.cursor);
    if (now >= 0) this.at = now;
    else if (this.drawnFocused && this.order.length) {
      this.cursor = this.order[Math.min(this.at ?? 0, this.order.length - 1)].id;
      this.again = true;
    }
    const el = this.order.find((r) => r.id === this.cursor)?.el, at = rows.indexOf(el);
    if (this.reveal && at >= 0) this.scroll.scroll_to_item(at);
    this.reveal = false;
    return rows;
  }

  render(cx) {
    this.order = [];
    this.drawnFocused = this.handle.is_focused();
    const list = super.render(cx);
    if (this.again) { this.again = false; cx.timer.after(0, (cx) => cx.notify()); }
    return div().id("side-lists").size_full().track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx))
      .border(1).border_color(this.drawnFocused ? theme().accent : theme().chrome).child(list);
  }
}
