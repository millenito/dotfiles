#!/usr/bin/env bash
# Herdr app: the "chat" layout (main-copy + herdr-chat-plus's Chat view).
# Run after installing or updating herdr-chat-plus or herdr-nvim: they
# overwrite the layout, and the two mods below hold copies of their files.
set -euo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)/.config/herdr-app"
app="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

# herdr-chat-plus bug: the New chat popup has no terminal yet, and crashes
# reading its report. Does nothing once it's fixed upstream.
perl -pi -e 's/null : term\.report\?\.msg/null : term?.report?.msg/' "$app/mods/chat/main.js"
# The side chat's cmd-; only worked with the keyboard in the chat: a command
# (`chat.side`, bound in keys.json) instead of the mod's own binding.
perl -pi -e 's/^.*keystroke: .*action: "chat_side_toggle".*\n//' "$app/mods/chat/main.js"
grep -q 'c === "side"' "$app/mods/chat/main.js" ||
    perl -pi -e 's/^(\s*)(if \(c === "search"\) this\.openSearch\(cx\);\n)/$1$2$1if (c === "side") { this.side.open = !this.side.open; (this.side.open ? this.sideInput : this.input).focus(); }\n/' "$app/mods/chat/main.js"
grep -q 'c === "side"' "$app/mods/chat/main.js" || echo "warning: herdr-chat-plus changed: cmd-; (side chat) not patched" >&2

# Claude's questions (AskUserQuestion) get their own card, patches/chat-ask:
# the general one mixes up checkboxes, the free-text row and Next.
cp "$src"/patches/chat-ask/{ask,ask-view}.js "$app/mods/chat/"
grep -q 'ask-view.js' "$app/mods/chat/main.js" || perl -pi -e '
    s/^(import \{ parsePrompt, .*from "\.\/prompt\.js";\n)/$1import { askBox, askText } from ".\/ask-view.js";\n/;
    s/^(  promptBox\(title, t\) \{\n)/$1    const ask = askBox(this, t, { fsz, box });\n    if (ask) return ask;\n/;
    s/^(  submitCustomPrompt\(text, cx\) \{\n)/$1    if (askText(this, text, cx)) return;\n/' "$app/mods/chat/main.js"
[ "$(grep -cE 'ask-view\.js|= askBox\(this|askText\(this' "$app/mods/chat/main.js")" = 3 ] || echo "warning: herdr-chat-plus changed: the question card is not (fully) patched in" >&2

for m in nvim-chat-header chat-follow; do
    mkdir -p "$stage/$m/chat"
    cp "$src/mods/$m"/*.js* "$stage/$m/"
    cp "$src/mods/nvim-chat-header/agent.js" "$stage/$m/"
    cp "$app"/mods/chat/{presentation,backstage,identity}.js "$stage/$m/chat/"
done
mkdir "$stage/nvim-chat-header/base"
cp "$app/mods/herdr-nvim-header/main.js" "$stage/nvim-chat-header/base/"
cp -R "$app/mods/herdr-nvim-header/gen" "$stage/nvim-chat-header/base/"

for m in nvim-chat-header chat-follow; do herdr-app check "$stage/$m"; done
for m in nvim-chat-header chat-follow; do
    rm -rf "${app:?}/mods/$m"
    cp -R "$stage/$m" "$app/mods/$m"
done
cp "$src/layouts/chat.json" "$app/layouts/chat.json"
echo "chat layout installed"
