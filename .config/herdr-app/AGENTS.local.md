# Notes on this setup

Tracked in `~/dotfiles/.config/herdr-app/` (`$DOT` below) and linked here.
That repo is public: no work names, paths or secrets in it.

## Where to edit
- `keys.json`, `settings.json`, `layouts/main-copy.json`, `mods/tui-keys`
  and `mods/file-picker` (cmd-p) are links into `$DOT`. Edit them there, then `touch -h` the link here to reload.
- `layouts/millenito.json` is the layout in use. It is a copy: edit it in `$DOT`,
  then run `~/dotfiles/scripts/herdr_chat_layout.sh`.
- Built by that script, so edits here are lost: `sheet-tabs-preview` (from Herdr's
  `sheet-tabs`), `help-all` (from `help`), `side-lists` (from `sheet-side`: the
  Spaces and Agents lists with keys), `nvim-chat-header`, `chat-follow`.
- `redline-tab` is built by `~/dotfiles/scripts/herdr_redline_tab.sh`.

## Other people's mods, patched
An update removes the patches. Change the installed mod and its source together:
- `chat`, `chat-pane`, `chat-tabs` (herdr-chat-plus), `preview`: edits in the
  layout script; the question card is in `$DOT/patches/chat-ask/`.
- `preview` too: `$DOT/patches/preview.patch` (find, focus). Its apps in
  `~/Applications` are rebuilt with `patches/preview-web.patch` (find in `.html`)
  and `patches/preview-links.patch` (`.md` links). `.md` files opened outside Herdr
  go to `md_fallback` in `~/.config/herdr-preview/settings.json` (Zed).
- Find in both previews is `$DOT/patches/find/`, copied into `preview` and
  `herdr-nvim`. Test: `node match.test.mjs`.
- `artifacts`: the layout script and `$DOT/patches/artifacts/`. Its Claude hooks
  are left out on purpose.
- `herdr-nvim`: `$DOT/patches/herdr-nvim.patch`. The running code is in
  `gen/<hash>/`; its `main.js` names the folder.
- `gitview`, `gitview-diff`, `gitview-keys`: `$DOT/patches/gitview.patch`.
  The script does not apply it:
  `cd ~/.config/herdr-app/mods && patch -p1 < ~/dotfiles/.config/herdr-app/patches/gitview.patch`
- `redline` has no license: patch locally only, never republish it.

After updating Herdr, herdr-chat-plus, herdr-nvim, herdr-preview or
herdr-artifacts, run the layout script and read its warnings. After updating
Redline, run the Redline script. After updating gitview, apply its patch and
check that cmd-g still opens the sidebar and cmd-shift-g the tab.

## Watch out
- Switching layouts stops `tui-keys` (ctrl-hjkl, the TUI prefix). Start it again:
  `herdr-app do mod.open --name tui-keys`.
- A new key for a mod's command needs a plain name in `NAMES` in
  `$DOT/patches/help-all/search.js`, for the all-keys popup (cmd-/). Then run
  the layout script.

## How I like it
- I work in the TUI. The Chat view is for reading old chats and screenshots.
- The Files and Gitview sidebars open alone; nvim or the diff shows only for a
  file I choose.
- New panels should match my font, size and theme, not bring their own.
