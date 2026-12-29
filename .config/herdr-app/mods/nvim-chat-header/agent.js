import { terminals } from "herdr";

// Same test as chat-tabs' isAgent.
export function isAgent(p) {
  const term = p?.terminal && terminals().find((x) => x.address === p.terminal);
  if (!term) return false;
  const argv0 = term.argv?.[0]?.split("/").pop() ?? "";
  return /claude|codex|\b(agy|antigravity)\b/.test(`${term.report?.app ?? ""} ${term.foreground?.name ?? ""} ${term.program?.key ?? ""} ${argv0}`.toLowerCase());
}
