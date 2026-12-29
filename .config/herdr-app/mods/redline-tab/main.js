// cmd-shift-f: Redline's requests panel in a tab of its own instead of a popup, for the repo the
// key was pressed in. From another tab it jumps to that tab; from inside it closes it and goes
// back. scripts/herdr_redline_tab.sh puts Redline's own files beside this one.
import { View, div } from "gpui-kit";
import { closeOverlay, focused, nextCommand, notify, panes, props, run, setShared, shared, spaces } from "herdr";
import { Launcher } from "./launcher.js";
import { repoAt, msg } from "./lib.js";

const KEY = "redline-tab"; // shared: space -> { cwd, on, back }: what its tab shows, where Esc goes

const tabsOf = (space) => new Set((spaces().find((s) => s.id === space)?.tabs ?? []).map((t) => t.id));
const ownTab = (space) => {
  const ids = tabsOf(space);
  return panes().find((p) => p.mod === "redline-tab" && ids.has(p.tab))?.tab ?? null;
};
const remember = (space, what) => setShared(KEY, { ...shared(KEY), [space]: what });

// Closes the space's Redline tab; back to the tab the key was pressed in if it was in front.
function leave(space) {
  const own = ownTab(space), back = shared(KEY)?.[space]?.back;
  if (!own) return;
  const front = focused()?.tab === own;
  run("tab.close", { id: own, confirmed: true });
  if (front && tabsOf(space).has(back)) run("tab.select", { id: back });
}

// The focused terminal's folder and machine, as Redline's popup picks them.
function here(f) {
  const space = spaces().find((s) => s.id === f.space);
  const inTab = panes().filter((p) => p.tab === f.tab && p.cwd);
  const cwd = f.cwd ?? inTab.find((p) => p.focused)?.cwd ?? inTab[0]?.cwd ?? space?.folder;
  return cwd ? { cwd, on: space?.machine ?? null } : null;
}

function toggle() {
  const f = focused();
  if (!f) return notify({ title: "Redline", body: "Open a space first.", level: "warning" });
  const own = ownTab(f.space);
  if (own && own === f.tab) return leave(f.space);
  const at = here(f);
  if (!at) return notify({ title: "Redline", body: "Focus a terminal inside a git repository first.", level: "warning" });
  const shown = shared(KEY)?.[f.space];
  remember(f.space, { ...at, back: f.tab });
  if (own && shown?.cwd === at.cwd && shown?.on === at.on) return run("tab.select", { id: own });
  run("tab.new", { name: "redline", space: f.space, mod: "redline-tab", props: { at, space: f.space } });
  if (own) run("tab.close", { id: own, confirmed: true }); // it shows another folder
}

// Redline's panel, told its folder: in its own tab no terminal has the keyboard.
class TabLauncher extends Launcher {
  load(cx) {
    if (this.repo) return super.load(cx);
    const { cwd, on } = props().at;
    cx.spawn(async (cx) => {
      try { this.repo = await repoAt(cwd, on); super.load(cx); } catch (e) { this.status = msg(e); }
      cx.notify();
    });
  }
  // A job's log opens in front of this tab, which stays for the next one.
  openLog(job, cx) { this.stay = true; try { super.openLog(job, cx); } finally { this.stay = false; } }
  close() { if (!this.stay) leave(props().space); } // Esc, or a review tab just opened
}

export default class RedlineTab extends View {
  init(_props, cx) {
    const p = props() ?? {};
    if (!p.at) {
      try { toggle(); } finally { if (p.overlay) closeOverlay(p.overlay); }
      return;
    }
    this.handle = cx.focus_handle();
    this.panel = new TabLauncher(this, cx);
    cx.spawn(async () => { for (;;) { if ((await nextCommand()) === "focus" && !this.panel.typing) this.panel.input.focus(); } });
  }

  render(cx) { return this.panel ? this.panel.render(cx) : div(); }
}
