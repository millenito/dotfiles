// A click on an artifact shows it in the Preview panel: the local file it was made
// from if that still exists, else its claude.ai page (sign in once in the panel).
// ⌘-click, or a layout without the panel, opens the browser as before.
import { exec, layout } from "herdr";

const has = (node, id) => node?.id === id || (node?.children ?? []).some((c) => has(c, id));

export async function openArtifact(a, cx, event) {
  if (event?.modifiers?.platform || !has(layout(), "preview-panel")) return cx.open_url(a.url);
  const local = /\.(html?|md)$/i.test(a.file_path ?? "") ? [a.file_path] : [];
  for (const target of [...local, a.url]) {
    const r = await exec("herdr-preview", [target]).catch(() => null); // fails if the file is gone
    if (r?.code === 0) return;
  }
  cx.open_url(a.url);
}
