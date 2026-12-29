// Which child of the layout's conversation-view stack should show. Pure.
// state: {tab, view, focus, saved: Map(tab -> page id), pending: {child, until}}
// now: {tab, view (active child), ownerTab, ownerPane (of the shown chat, or
// null), focus (focused pane), has(page id), time}
// Returns the child to select, or null.
const WAIT_MS = 1000;

export function follow(state, now) {
  const inChat = now.view !== "main";
  const mine = inChat && now.ownerTab === now.tab;
  const go = (child) => {
    state.pending = { child, until: now.time + WAIT_MS };
    return child;
  };
  const last = { view: state.view, focus: state.focus };
  const switched = state.tab !== now.tab;
  Object.assign(state, { tab: now.tab, view: now.view, focus: now.focus });
  if (switched) {
    state.pending = null;
    if (mine) return null;
    const saved = state.saved.get(now.tab);
    const want = saved && now.has(saved) ? saved : "main";
    return want === now.view ? null : go(want);
  }
  if (state.pending) {
    if (now.view !== state.pending.child && now.time < state.pending.until) return null;
    state.pending = null;
  }
  // The chat's terminal is gone, or it belongs to another tab.
  if (inChat && !mine) return go("main");
  // Another pane took the focus (nvim, a diff, a split): the chat covers it.
  if (mine && last.view === now.view && now.focus && now.focus !== last.focus && now.focus !== now.ownerPane) {
    state.saved.delete(now.tab);
    return go("main");
  }
  if (mine) state.saved.set(now.tab, now.view);
  else state.saved.delete(now.tab);
  return null;
}
