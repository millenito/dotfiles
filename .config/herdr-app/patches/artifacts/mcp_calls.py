"""herdr-artifacts only reads Claude's built-in Artifact tool. `native` rewrites
a transcript block from the artifacts MCP server (JSON results) into that tool's
words, so the scanner's own parser reads both. Self-check: python3 mcp_calls.py"""
import json
import re

NAME = re.compile(r"mcp__[\w-]*[Aa]rtifacts__(\w+)$")
ACTION = {"publish_files": "publish", "publish_version": "publish", "edit_version": "publish",
          "create_from_type": "publish", "read_artifact": "read", "get_artifact": "read", "list_artifacts": "list"}
URL = re.compile(r"https://claude\.ai/(?:code/)?artifact/[A-Za-z0-9_-]+")


def native(block):
    if not isinstance(block, dict):
        return block
    if block.get("type") == "tool_use":
        m = NAME.match(str(block.get("name")))
        if not m or m.group(1) not in ACTION:
            return block
        old = block.get("input") if isinstance(block.get("input"), dict) else {}
        new = {"action": ACTION[m.group(1)], "url": str(old.get("slug") or ""), "title": old.get("title")}
        for f in old.get("files") or []:
            if isinstance(f, dict) and f.get("as") == "index.html":
                new["file_path"] = f.get("path")
        return {**block, "name": "Artifact", "input": new}
    if block.get("type") == "tool_result" and isinstance(block.get("content"), list):
        for part in block["content"]:
            text = part.get("text") if isinstance(part, dict) else None
            if isinstance(text, str) and text.startswith("{"):
                try:
                    out = said(json.loads(text))
                except ValueError:
                    continue
                if out:
                    return {**block, "content": out}
    return block


def said(d):
    """One JSON result as the built-in tool's text, or "" if it isn't one."""
    rows = [r for r in d.get("artifacts") or [] if isinstance(r, dict)] if isinstance(d.get("artifacts"), list) else []
    if rows:
        return "\n".join(row(r, r.get("published_at")) for r in rows if URL.match(str(r.get("url"))))
    url, version = str(d.get("url") or ""), str(d.get("version") or "")
    if not URL.match(url) or not version:
        return ""
    n = f"Version {d['seq']}, " if isinstance(d.get("seq"), int) else ""
    # The scanner takes a publish's time from "version id X", a read's from "(version X)".
    return f"Updated the Artifact at {url} ({n}version id {version}) (version {version})\n{row(d, '')}"


def row(d, day):
    title = " ".join(re.sub(r"</?untrusted-document-[^>]*>", "", str(d.get("title") or "")).split())
    return f"- (mcp) {title} — {d['url']}" + (f" — updated {day[:10]}" if day else "") if title else ""


if __name__ == "__main__":
    use = native({"type": "tool_use", "id": "1", "name": "mcp__claude-artifacts__edit_version", "input": {"slug": "abc", "edits": []}})
    assert (use["name"], use["input"]["action"]) == ("Artifact", "publish")
    other = {"type": "tool_use", "name": "mcp__claude-artifacts__guide", "input": {}}
    assert native(other) is other
    u = "https://claude.ai/artifact/Ab1"
    res = lambda d: native({"type": "tool_result", "content": [{"type": "text", "text": "note"}, {"type": "text", "text": json.dumps(d)}]})["content"]
    assert res({"url": u, "version": "1798567902-86ef", "seq": 2, "title": "A <b>\n page"}) == (
        f"Updated the Artifact at {u} (Version 2, version id 1798567902-86ef) (version 1798567902-86ef)\n- (mcp) A <b> page — {u}")
    assert res({"artifacts": [{"url": u, "title": "T", "published_at": "2026-12-02T04:58:06Z"}]}) == f"- (mcp) T — {u} — updated 2026-12-02"
    assert isinstance(res({"error": "conflict"}), list) and isinstance(res({"artifacts": [{"url": "x"}]}), list)
    plain = {"type": "tool_result", "content": "Published x at " + u}
    assert native(plain) is plain
    print("ok")
