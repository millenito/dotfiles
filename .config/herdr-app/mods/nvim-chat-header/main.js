// herdr-nvim's pane header plus a Chat button on agent panes: herdr-chat-plus's
// own header (chat-pane) would replace it. `base` and `chat` are copies of the
// installed mods, made by scripts/herdr_chat_layout.sh.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { notify, panes, props, theme } from "herdr";
import Header from "./base/main.js";
import { isAgent } from "./agent.js";
import { openChat } from "./chat/presentation.js";

export default class ChatHeader extends Header {
  render(cx) {
    const head = super.render(cx);
    const p = panes().find((x) => x.pane === props()?.pane);
    if (!isAgent(p)) return head;
    const t = theme();
    return h_flex().size_full()
      .child(div().flex_1().min_w(0).h_full().child(head))
      .child(h_flex().flex_none().h_full().pl(4).pr(8).items_center().bg(p.program_background ?? t.background)
        .child(div().id(`open-chat-${p.pane}`).px(8).h(20).flex().items_center().rounded(5)
          .border_1().border_color(t.border).text_size(11.5).font_medium().text_color(t.foreground)
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => {
            cx.stop_propagation();
            cx.spawn(async () => {
              try { await openChat({ pane: p.pane, tab: p.tab, terminal: p.terminal }); }
              catch (e) { notify({ title: "Couldn't open the chat", body: String(e?.message ?? e), level: "error" }); }
            });
          })
          .child("Chat")));
  }
}
