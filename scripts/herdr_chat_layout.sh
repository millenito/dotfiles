#!/usr/bin/env bash
# Herdr app: the "millenito" layout (main-copy + herdr-chat-plus's Chat view and
# herdr-preview's and herdr-artifacts' panels). Run after installing or updating
# herdr-chat-plus, herdr-nvim, herdr-preview, herdr-artifacts or Herdr itself:
# they overwrite the layout or the patches, and the mods below hold copies of
# their files.
set -euo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)/.config/herdr-app"
app="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

# herdr-chat-plus only shows its Chat view in a layout named "chat".
for m in chat chat-pane chat-tabs; do
    perl -pi -e 's/shared\("layout"\) === "chat"/shared("layout") === "millenito"/' "$app/mods/$m/presentation.js"
    grep -q '=== "millenito"' "$app/mods/$m/presentation.js" || echo "warning: herdr-chat-plus changed: $m does not know the millenito layout" >&2
done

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

# herdr-nvim's Files sidebar opens the tree only; a chosen file opens nvim.
gen="$app/mods/herdr-nvim/$(sed -n 's#^export \* from "\./\(gen/[^/]*\)/main\.js";#\1#p' "$app/mods/herdr-nvim/main.js")"
if ! patch -R -p2 -s -f --dry-run -d "$gen" <"$src/patches/herdr-nvim.patch" >/dev/null 2>&1; then
    if patch -p2 -s -f --dry-run -d "$gen" <"$src/patches/herdr-nvim.patch" >/dev/null 2>&1; then
        patch -p2 -s -d "$gen" <"$src/patches/herdr-nvim.patch"
    else
        echo "warning: herdr-nvim changed: its Files sidebar still opens nvim by itself" >&2
    fi
fi
# Its preview, and herdr-preview's below, find text with the same code.
cp "$src"/patches/find/{find,match}.js "$gen/"

# herdr-artifacts (github.com/jmoyers/herdr-artifacts, its artifacts/ folder copied
# to mods/artifacts; its Claude hooks are not needed) misses artifacts made through
# the MCP server: patches/artifacts rewrites those calls for its scanner.
if [ -f "$app/mods/artifacts/artifacts.py" ]; then
    cp "$src/patches/artifacts/mcp_calls.py" "$app/mods/artifacts/"
    grep -q 'mcp_calls' "$app/mods/artifacts/artifacts.py" || perl -pi -e '
        s/^(from datetime import datetime\n)/$1\nsys.path.append(os.path.dirname(os.path.abspath(__file__)))\nfrom mcp_calls import native\n/;
        s/^((?:PARSER|DATES)_VERSION = )(\d+)$/$1"$2-mcp"/;
        s/for block in message\["content"\]:/for block in map(native, message["content"]):/;
        s/^(\s*)(action = inp\.get\("action"\) or "publish"\n)/$1$2$1if "- (mcp) " in text and action != "list":\n$1    for m in LIST_ROW_RE.finditer(text):\n$1        self.learn_title(m.group(2), m.group(1), "server")\n/' "$app/mods/artifacts/artifacts.py"
    [ "$(grep -cE 'import native|-mcp"$|map\(native|\(mcp\) ' "$app/mods/artifacts/artifacts.py")" = 6 ] || echo "warning: herdr-artifacts changed: MCP artifacts are not (fully) patched in" >&2
    # A click opens the artifact in the Preview panel instead of the browser.
    cp "$src/patches/artifacts/open-artifact.js" "$app/mods/artifacts/"
    grep -q 'open-artifact' "$app/mods/artifacts/main.js" || perl -pi -e '
        s/^(import .* from "herdr";\n)/$1import { openArtifact } from ".\/open-artifact.js";\n/;
        s/if \(r\) cx\.open_url\(r\.url\);/if (r) r.kind === "artifact" ? cx.spawn((cx) => openArtifact(r.item, cx)) : cx.open_url(r.url);/;
        s/if \(first\) cx\.open_url\(first\.url\);/if (first) cx.spawn((cx) => openArtifact(first, cx));/;
        s/\(_e, cx\) => cx\.open_url\(a\.url\)/(e, cx) => cx.spawn((cx) => openArtifact(a, cx, e))/;
        s/\(_e, cx\) => cx\.open_url\(r\.url\)/(e, cx) => r.kind === "artifact" ? cx.spawn((cx) => openArtifact(r.item, cx, e)) : cx.open_url(r.url)/' "$app/mods/artifacts/main.js"
    [ "$(grep -c 'openArtifact' "$app/mods/artifacts/main.js")" = 5 ] || echo "warning: herdr-artifacts changed: clicks are not (fully) patched to open the Preview panel" >&2
else
    echo "warning: herdr-artifacts is not installed: the Artifacts panel will not work" >&2
fi

# herdr-preview's and herdr-artifacts' panels in this layout: a copy of Herdr's tab
# bar with their buttons (`sheet-tabs-preview.artifacts` in keys.json is a click on
# Artifacts), and the preview's web view moved in by the sheet's right margin.
mkdir "$stage/sheet-tabs-preview"
cp "$app"/mods/sheet-tabs/*.{js,json,svg} "$stage/sheet-tabs-preview/"
rm -f "$stage/sheet-tabs-preview/jsconfig.json"
perl -pi -e '
    s/(from "herdr";)$/$1\nimport { nextCommand } from "herdr";/;
    s/^(\s*)(this\.edges = \{ left: \[\], right: \[\] \};\n)/$1$2$1cx.spawn(async (cx) => { for (;;) if ((await nextCommand()) === "artifacts") this.toggleArtifacts(cx); });\n/ if !$cmd && /^    this\.edges = \{ left: \[\]/ && ++$cmd;
    s/^(  choosePanel\(space, value, cx\) \{\n)/  toggleArtifacts(cx) {\n    const root = layout();\n    this.choosePanel(spaces().find(s => s.active), shownPanel(findNode(root, "panel"), findNode(root, "panel-body")) === "artifacts" ? null : "artifacts", cx);\n  }\n\n$1/;
    s/^(\s*)const enabled = (shared\("workspace\.panels"\) \?\? \["files", "changes"\]);\n/$1const preview = findNode(root, "preview-panel"), artifacts = findNode(root, "artifacts");\n$1const enabled = [...($2), ...(artifacts ? ["artifacts"] : [])];\n/;
    s/(\? 86 : 0\));/$1 + (artifacts ? 92 : 0) + (preview ? 88 : 0);/;
    s/(panel === "changes"\)\.length \* 32);/$1 + (artifacts ? 32 : 0) + (preview ? 32 : 0);/;
    s/const on = (panel && .* === id);/const on = id === "preview" ? !preview.hidden : $1;/;
    s/=> (this\.choosePanel\(space, on \? null : id, cx\))\)/=> id === "preview" ? run("layout.toggle", { id: "preview-panel" }) : $1)/;
    s/^(\s*)(\.when\(panelIcons && enabled\.includes\("changes"\).*\n)/$1$2$1.when(panelIcons && Boolean(artifacts), el => el.child(panelButton("artifacts", "Artifacts", "mods\/artifacts\/artifact.svg")))\n$1.when(panelIcons && Boolean(preview), el => el.child(panelButton("preview", "Preview", "mods\/preview-tabs\/preview.svg")))\n/' "$stage/sheet-tabs-preview/main.js"
[ "$(grep -cE 'const preview = |\(preview \? |=== "preview" \?|panelButton\("(preview|artifacts)"|\["artifacts"\]|import \{ nextCommand|=== "artifacts"' "$stage/sheet-tabs-preview/main.js")" = 11 ] || echo "warning: Herdr's tab bar changed: the Artifacts and Preview buttons are not (fully) patched in" >&2
if [ -f "$app/mods/preview/main.js" ]; then
    perl -pi -e '
        s/right: padH \+ \(files/right: padH + (findNode(root, "sheet-right-margin")?.size?.px ?? 0) + (files/;
        s/\(body\?\.gap \?\? 0\)/(body?.gap ?? findNode(root, "sheet")?.divider?.width ?? 0)/' "$app/mods/preview/main.js"
    grep -q 'sheet-right-margin.*"sheet")' "$app/mods/preview/main.js" || echo "warning: herdr-preview changed: its web view will be a few pixels off" >&2
    # Find (/ and cmd-f), and ctrl-hjkl into the panel.
    cp "$src"/patches/find/{find,match}.js "$app/mods/preview/"
    if ! patch -R -p1 -s -f --dry-run -d "$app/mods/preview" <"$src/patches/preview.patch" >/dev/null 2>&1; then
        if patch -p1 -s -f --dry-run -d "$app/mods/preview" <"$src/patches/preview.patch" >/dev/null 2>&1; then
            patch -p1 -s -d "$app/mods/preview" <"$src/patches/preview.patch"
        else
            echo "warning: herdr-preview changed: no find in the Preview panel" >&2
        fi
    fi
    # Its two apps, built again once with our patches: find in .html pages (Web), and
    # .md links that open in the panel when Logitech's mouse software is in front (Links).
    web="$HOME/Applications/Herdr Preview Web.app" links="$HOME/Applications/Herdr Preview Links.app"
    if [ -d "$web" ] && [ -d "$links" ] && ! { grep -aq herdrFind "$web/Contents/MacOS/HerdrPreviewWeb" && grep -aq com.logi.pluginservice "$links/Contents/MacOS/HerdrPreviewLinks"; }; then
        cp -R "$HOME/.local/share/herdr-preview/native" "$stage/native"
        if patch -p1 -s -f -d "$stage/native/web" <"$src/patches/preview-web.patch" && patch -p1 -s -f -d "$stage/native/links" <"$src/patches/preview-links.patch" && "$stage/native/build.sh" "$stage/apps" >/dev/null; then
            pkill -x HerdrPreviewWeb || true # the preview mod starts the new one
            rm -rf "$web" "$links"
            mv "$stage/apps/"*.app "$HOME/Applications/"
            /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$web" "$links"
        else
            echo "warning: herdr-preview's apps changed: no find in .html pages, and .md links may open outside Herdr" >&2
        fi
    fi
else
    echo "warning: herdr-preview is not installed: the Preview panel will not work" >&2
fi

# The all-keys popup (cmd-/, cmd-shift-/): a copy of Herdr's help with our names,
# the sidebars' own keys (herdr-nvim.patch and gitview.patch save them) and a
# search that knows keys. Its search has a test: node search.test.mjs.
mkdir "$stage/help-all"
cp "$app/mods/help/main.js" "$src"/patches/help-all/{mod.json,search.js} "$stage/help-all/"
if ! patch -p1 -s -f -d "$stage/help-all" <"$src/patches/help-all/main.patch"; then
    echo "warning: Herdr's help changed: cmd-/ keeps the last working popup" >&2
    rm -rf "$stage/help-all"
fi

# The sidebar's Spaces and Agents lists with a keyboard (ctrl-hjkl): Herdr's
# sheet-side under our main.js. Only the lists: its other parts can't take keys.
mkdir "$stage/side-lists"
cp "$app"/mods/sheet-side/{agents,menus,sidebar,spaces}.js "$stage/side-lists/"
cp "$app/mods/sheet-side/main.js" "$stage/side-lists/side.js"
cp "$src"/mods/side-lists/{main.js,mod.json} "$stage/side-lists/"
perl -pi -e '
    s/\.children\(spaceRows\)/.children(this.track(spaceRows))/;
    s/(\.mode\("hover"\))(\.children\()(this\.agents\.rows\(t, narrow\))\)/$1.track_scroll(this.scroll)$2this.track($3))/' "$stage/side-lists/side.js"
[ "$(grep -c 'this\.track(' "$stage/side-lists/side.js")" = 2 ] || echo "warning: Herdr's sidebar changed: the Spaces and Agents lists may not scroll to the cursor" >&2

for m in nvim-chat-header chat-follow; do
    mkdir -p "$stage/$m/chat"
    cp "$src/mods/$m"/*.js* "$stage/$m/"
    cp "$src/mods/nvim-chat-header/agent.js" "$stage/$m/"
    cp "$app"/mods/chat/{presentation,backstage,identity}.js "$stage/$m/chat/"
done
mkdir "$stage/nvim-chat-header/base"
cp "$app/mods/herdr-nvim-header/main.js" "$stage/nvim-chat-header/base/"
cp -R "$app/mods/herdr-nvim-header/gen" "$stage/nvim-chat-header/base/"

for m in nvim-chat-header chat-follow sheet-tabs-preview help-all side-lists; do [ ! -d "$stage/$m" ] || herdr-app check "$stage/$m"; done
for m in nvim-chat-header chat-follow sheet-tabs-preview help-all side-lists; do
    [ -d "$stage/$m" ] || continue
    rm -rf "${app:?}/mods/$m"
    cp -R "$stage/$m" "$app/mods/$m"
done
cp "$src/layouts/millenito.json" "$app/layouts/millenito.json"
# herdr-chat-plus's own layout, back after its updates (it keeps a backup).
if [ -e "$app/layouts/chat.json" ]; then
    if herdr-app status | grep -q '"layout": "chat"'; then
        herdr-app do layout.switch --name millenito >/dev/null
        sleep 1
        herdr-app do mod.open --name tui-keys >/dev/null # stops on a layout switch
    fi
    rm "$app/layouts/chat.json"
fi
echo "millenito layout installed"
