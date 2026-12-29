// What herdr-chat-plus's tab bar (chat-tabs) did beyond drawing tabs, for a
// layout with Herdr's own tab bar: each tab keeps its Chat or TUI view, and
// the chat gives way when another pane takes the focus. An empty floating block.
// `chat-follow.toggle` (keys.json): the focused agent pane between Chat and TUI.
import { View, div } from "gpui-kit";
import { checking, layout, nextCommand, notify, panes, run, spaces } from "herdr";
import { activePage, findNode, openChat, pageMeta, presentationPane, showTerminal } from "./chat/presentation.js";
import { isAgent } from "./agent.js";
import { follow } from "./follow.js";

export default class ChatFollow extends View {
  init(_props, cx) {
    this.state = { saved: new Map() };
    if (checking()) return;
    cx.spawn(async () => {
      for (;;) {
        if ((await nextCommand()) !== "toggle") continue;
        try { await this.toggle(); }
        catch (e) { notify({ title: "Couldn't switch view", body: String(e?.message ?? e), level: "error" }); }
      }
    });
  }

  async toggle() {
    const tree = layout(), all = panes();
    if ((findNode(tree, "conversation-view")?.active ?? "main") !== "main")
      return showTerminal(presentationPane(pageMeta(activePage(tree)) ?? {}, all));
    const p = all.find((x) => x.focused);
    if (isAgent(p)) await openChat({ pane: p.pane, tab: p.tab, terminal: p.terminal });
  }

  render() {
    if (checking()) return div();
    const tree = layout(), all = panes();
    const view = findNode(tree, "conversation-view");
    const tab = spaces().find((s) => s.active)?.tabs.find((t) => t.active)?.id;
    if (!view || !tab) return div();
    const owner = presentationPane(pageMeta(activePage(tree)) ?? {}, all);
    const child = follow(this.state, {
      tab, view: view.active ?? "main", ownerTab: owner?.tab ?? null, ownerPane: owner?.pane ?? null,
      focus: all.find((p) => p.focused)?.pane ?? null,
      has: (id) => presentationPane(pageMeta(findNode(tree, id)) ?? {}, all)?.tab === tab,
      time: Date.now(),
    });
    if (child) run("layout.select", { stack: "conversation-view", child });
    return div();
  }
}
