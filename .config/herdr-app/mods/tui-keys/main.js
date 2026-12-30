// Keybinds from the Herdr TUI that keys.json can't express: the alt+space
// prefix, ctrl+h/j/k/l across vim splits and panes, last pane, resize mode.
// An invisible kept window (role "daemon") listens for keys.json commands.
// If it is ever gone: herdr-app do mod.open --name tui-keys
import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, checking, closeOverlay, focused, nextCommand, openOverlay, panes, props, run, setWindowTitle, shared, spaces, theme } from "herdr";
import { KEYS, RESIZE, chord, isVim } from "./keymap.js";

const GO = { left: "ctrl-h", down: "ctrl-j", up: "ctrl-k", right: "ctrl-l" };

export default class TuiKeys extends View {
  init(_props, cx) {
    this.role = props()?.role;
    if (checking()) return;
    if (this.role === "daemon") {
      cx.spawn(async () => {
        for (;;) this.command(await nextCommand());
      });
    } else if (this.role === "prefix") {
      this.handle = cx.focus_handle();
      this.handle.focus();
    } else {
      openOverlay({ mod: "tui-keys", kind: "window", frame: "none", key: "tui-keys", keep: true, width: 1, height: 1, at: { x: 0, y: 0 }, props: { role: "daemon" } });
      cx.timer.after(1, () => closeOverlay(props().overlay));
    }
  }

  // --- daemon ---
  command(name) {
    if (name === "prefix") {
      if (this.popup) closeOverlay(this.popup);
      this.popup = openOverlay({ mod: "tui-keys", kind: "popup", at: "top", offset: 40, width: 260, height: 40, props: { role: "prefix", last: this.previous ?? null } });
    } else if (GO[name]) {
      const pane = panes().find((p) => p.focused);
      // The sidebar's lists (mods/side-lists) and the Preview panel say when they hold the keyboard.
      const inPanel = ["side-lists.spaces", "side-lists.agents", "preview.keyboard"].some((key) => shared(key) === shared("layout"));
      if (!inPanel && pane?.terminal && isVim(pane.program?.key)) run("terminal.send_key", { keys: GO[name], terminal: pane.terminal });
      else run("pane.go", { direction: name });
    }
  }

  track() {
    const pane = focused()?.pane;
    if (pane && pane !== this.current) {
      this.previous = this.current;
      this.current = pane;
    }
    const space = spaces().find((s) => s.active);
    const tab = space?.tabs.find((t) => t.active);
    const title = space ? `${space.name}: ${tab?.name ?? ""}` : null;
    if (title !== this.title) setWindowTitle((this.title = title));
  }

  // --- prefix popup ---
  key(e, cx) {
    cx.stop_propagation();
    const k = chord(e);
    if (this.resizing) {
      if (RESIZE[k]) run("pane.resize", { direction: RESIZE[k] });
      else if (k === "escape" || k === "enter") closeOverlay(props().overlay);
      return;
    }
    const action = KEYS[k];
    if (action === "resize") {
      this.resizing = true;
      cx.notify();
      return;
    }
    closeOverlay(props().overlay);
    if (Array.isArray(action)) run(action[0], action[1] ?? {});
    else if (action === "last-pane") {
      const last = props().last;
      if (panes().some((p) => p.pane === last)) run("pane.focus", { pane: last });
    } else if (action === "attention") {
      const a = agents().find((a) => a.status === "blocked") ?? agents().find((a) => a.status === "done");
      if (a) run("agent.focus", { terminal: a.address });
    } else if (action === "worktree") {
      const space = spaces().find((s) => s.active);
      if (space) openOverlay({ mod: "worktree", kind: "dialog", width: 460, height: 280, props: { space: space.id, folder: focused()?.cwd ?? undefined, action: "new" } });
    }
  }

  render() {
    if (this.role === "daemon") {
      this.track();
      return div().size(1);
    }
    if (this.role !== "prefix") return div();
    const t = theme();
    return h_flex().id("tui-prefix").track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx))
      .size_full().px(14).items_center().bg(t.popover).text_size(13).text_color(t.foreground)
      .child(this.resizing ? "RESIZE  h j k l, Esc to finish" : "PREFIX  Esc to cancel");
  }
}
