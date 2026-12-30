// cmd-p (`mod.open:file-picker`): find a file under the focused pane's folder, with
// a preview. fzf runs in a hidden core terminal (pick.sh), shown in a dialog under
// a title bar: this mod with props {bar}. herdr-nvim's cmd-o (pick.js) works the same.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { appHome, checking, closeOverlay, focused, hc, home, notify, openOverlay, props, spaces, theme } from "herdr";

let shown = null; // the open picker's terminal: cmd-p again closes it

// fzf takes no alpha: "#rrggbbaa" as it looks on `under`.
function opaque(color, under) {
  const [r, g, b, a = 255] = color.slice(1).match(/../g).map((h) => parseInt(h, 16));
  const base = under.slice(1).match(/../g).map((h) => parseInt(h, 16));
  return "#" + [r, g, b].map((c, i) => Math.round((c * a + base[i] * (255 - a)) / 255).toString(16).padStart(2, "0")).join("");
}

async function open(launcher) {
  const old = shown;
  shown = null;
  // Asked of the core: terminals() may still list one that just ended.
  if (old && JSON.parse((await hc(["ls", "--json"])).stdout).terminals.some((t) => t.address === old)) {
    await hc(["kill", old]);
    return;
  }
  const at = focused(), space = spaces().find((s) => s.id === at?.space);
  if (!at?.tab || !space) throw new Error("Open a tab first.");
  if (space.machine) throw new Error("It works only on this computer, not in a remote space.");
  const cwd = at.cwd ?? space.folder;
  const t = theme();
  const colors = Object.entries({
    fg: t.foreground, bg: t.background, hl: t.accent, "fg+": t.foreground, "bg+": t.selected, "hl+": t.accent, gutter: t.background,
    info: t.dim, border: t.border, prompt: t.accent, pointer: t.accent, header: t.dim, query: t.foreground,
  }).map(([k, v]) => `${k}:${opaque(v, t.background)}`).join(",");
  const ctx = JSON.stringify({ space: at.space, tab: at.tab, terminal: at.terminal, pane: at.pane });
  const out = await hc(["run", "--bg", "--rm", "--json", "--no-parent", "--cwd", cwd, "--",
    "/bin/sh", `${appHome()}/mods/file-picker/pick.sh`, appHome(), ctx, colors]);
  if (out.code !== 0) throw new Error(out.stderr || out.stdout);
  shown = JSON.parse(out.stdout).address;
  closeOverlay(launcher); // before: closing it later takes the keyboard from the dialog
  openOverlay({ kind: "dialog", modal: true, width: 0.8, height: 0.75, layout: { type: "column", children: [
    { type: "block", size: { px: 38 }, content: { mod: "file-picker", props: { bar: cwd.replace(home(), "~") } } },
    { type: "block", content: { terminal: shown } },
  ] } });
}

// As herdr-nvim's cmd-o draws them.
const keycap = (t, k) => div().flex_none().min_w(18).h(18).px(5).flex().items_center().justify_center()
  .rounded(4).border_1().border_color(t.border).bg(t.raised).text_size(11).text_color(t.foreground).child(k);
const hint = (t, key, label) => h_flex().flex_none().gap(5).items_center()
  .child(keycap(t, key)).child(div().flex_none().text_size(11.5).text_color(t.dim).child(label));

export default class FilePicker extends View {
  init(_props, cx) {
    if (checking() || props()?.bar) return;
    const { overlay } = props();
    cx.spawn(async () => {
      try {
        await open(overlay);
      } catch (e) {
        notify({ title: "File picker", body: String(e.message ?? e), level: "warning" });
      } finally {
        closeOverlay(overlay);
      }
    });
  }

  render() {
    const { bar } = props() ?? {};
    if (!bar) return div();
    const t = theme();
    return h_flex().size_full().px(14).gap(14).items_center().bg(t.chrome).border_b(1).border_color(t.border).text_size(12.5)
      .child(div().flex_none().text_color(t.foreground).font_semibold().child("Find a file"))
      .child(div().flex_1().min_w(0).truncate().text_color(t.dim).child(bar))
      .child(hint(t, "⏎", "open in nvim"))
      .child(hint(t, "^O", "preview panel (.md, .html)"))
      .child(hint(t, "^D ^U", "scroll"))
      .child(hint(t, "esc", "close"));
  }
}
