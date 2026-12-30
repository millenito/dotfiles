- When reporting information to me, be extremely concise and sacrifice grammar for the sake of concision. 
- Exception: when giving me instructions or asking me questions, use ASD-STE100 style instead: short, complete sentences (max 20 words), active voice, one idea or step per sentence, simple words, one term per thing. Keep code, commands and technical names as they are.

# Language
- Always reply in English by default.
- If my prompt ends with `[ID]`, write that one reply in casual, everyday Indonesian, using "aku/kamu" (not "gue/lo" or "saya/Anda"). If my prompt is only `[ID]`, repeat your latest response in casual Indonesian and do no other work.
- `[ID]` affects only that reply; the next one goes back to English. Keep code, commands, technical terms and anything written to files, commits or tickets in English unless I say otherwise.

# Coding behaviour
- Surgical changes only: every changed line must trace to my request. Match existing style. Clean up only what your own change orphaned. Mention unrelated issues, don't fix them.
- If something is unclear or has multiple valid interpretations that would change the result, stop and ask me before implementing. Say what's unclear, list the options, and recommend a sane default with a short why. This overrides ponytail's "never stall on an answer you can default".
- Don't ask about trivial details or things you can check in the code: pick the default and mention it.
- Before non-trivial work, state your assumptions and push back if there's a simpler way.
- Define how we'll know it's done before coding (bug fix = failing test first), then loop until it passes.

# graphify
- **graphify** (`~/.claude/skills/graphify/SKILL.md`) - any input to knowledge graph. Trigger: `/graphify`
When the user types `/graphify`, invoke the Skill tool with `skill: "graphify"` before doing anything else.

# Browser
- My browser is Search (github.com/driceroland/Search). Use the `search` MCP server by default to open and work in web pages.

# Herdr
- Two Herdrs exist. `HC_TERMINAL_ID` set = you are inside the Herdr desktop app. `HERDR_ENV=1` = the TUI: use the `herdr` skill.
- In the desktop app, don't use the `herdr` skill or CLI; its `HERDR_ENV` check doesn't apply. Spaces, tabs, panes: `herdr-app` (read `herdr-app --skill` first). Running or messaging agents and terminals: `hc` (read `hc --skill` first).
- Only when changing the desktop app itself (layouts, keys, mods, themes): first read `~/.config/herdr-app/AGENTS.local.md`. Then, in `AGENTS.md` there, always read "Changing things safely" and every section about what you change. It is large, so list its headings first.
