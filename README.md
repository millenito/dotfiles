```text
           _ _ _            _ _        _           _       _    __ _ _
 _ __ ___ (_) | | ___ _ __ (_) |_ ___ ( )___    __| | ___ | |_ / _(_) | ___  ___
| '_ ` _ \| | | |/ _ \ '_ \| | __/ _ \|// __|  / _` |/ _ \| __| |_| | |/ _ \/ __|
| | | | | | | | |  __/ | | | | || (_) | \__ \ | (_| | (_) | |_|  _| | |  __/\__ \
|_| |_| |_|_|_|_|\___|_| |_|_|\__\___/  |___/  \__,_|\___/ \__|_| |_|_|\___||___/
```

<div align="center">

*Nito's personal configs and device settings, built around vim keybindings everywhere.*

</div>

> 🗄️ **Legacy** = Old configs for things i used to use daily, kept for reference, not used anymore.

## 🖥️ Current setup

| | Journey | Now |
|---|---------|-----|
| **OS** | ~~Ubuntu~~ → ~~Arch~~ → ~~Manjaro~~ | **macOS** |
| **Window manager** | ~~i3wm~~ → ~~bspwm~~ → ~~yabai~~ | **macOS default** + Raycast window management |
| **Launcher** | ~~rofi~~ | **Raycast** |
| **Shell** | — | **zsh** |
| **Terminal** | ~~URxvt~~ → [~~st~~](https://github.com/millenito/st) → ~~iTerm2~~ | **Ghostty** |
| **Multiplexer** | ~~tmux~~ | **herdr** |
| **Editor** | ~~vim~~ → ~~VS Code~~ → ~~IntelliJ~~ | **Zed**, **Neovim** |
| **Keyboard** | ~~Anne Pro 2 (QMK)~~ | **Lofree Flow Lite (Karabiner)** |
| **Mouse** | ~~Logitech M650L~~ | **ProtoArc EM03 NL** |

## 📦 Install

```sh
git clone git@github.com:millenito/dotfiles.git ~/dotfiles
cd ~/dotfiles
./autoinstall.sh
```

`autoinstall.sh` detects the package manager (`brew` → macOS, `apt` → Debian/Ubuntu, otherwise `pacman` → Arch), then symlinks configs into `~` and `~/.config`. Most sections ask `(Y/N)` before installing or linking. Existing files are backed up to `~/original-dotfiles/`.

> Run it from the repo root — it links using `$(pwd)`.

**Installed by the script:** zsh, herdr (plus its Claude Code / Codex integrations), Claude Code, Ghostty (macOS install; config linked everywhere), vim/nvim, tmux, bspwm/sxhkd, st, rofi, compton, polybar, mpv, ranger, zathura, sxiv, transmission, plus CLI tools (ripgrep, fd, bat, fzf, lsd, tldr, translate-shell, …).

**macOS only:** Karabiner-Elements, LinearMouse, iTerm2 prefs (loaded from `.config/iterm2`), Raycast (imports `raycast/raycast.rayconfig`; needs the export passphrase).

**Not handled by the script** — symlink yourself:

```sh
for d in yabai skhd alacritty qutebrowser lvim; do
  ln -sfn ~/dotfiles/.config/$d ~/.config/
done
```

## 🗂️ What's here

| Area | Current | 🗄️ Legacy |
|------|---------|-----------|
| Shell | `.zshrc`, `.zshenv`, `.profile` (zsh + zgen, vi mode) | `.bashrc` |
| Terminal / multiplexer | `.config/ghostty`, `.config/herdr`, `.config/herdr-app` (desktop app; after editing `keys.json` or `settings.json` here, `touch -h` its link in `~/.config/herdr-app` to reload) | `.config/iterm2`, `.config/alacritty`, `.config/termite`, `.tmux.conf` |
| Editors | `.config/zed`, `.config/nvim`, `.ideavimrc` (JetBrains) | `.vimrc`, `.config/lvim`, `.config/oni` |
| AI agents | `.claude/` — `CLAUDE.md`, status line, `/dino` mod, starter `settings.json` | |
| macOS input / launcher | `.config/karabiner`, `.config/linearmouse`, `.config/trackballpad`, `raycast/` | `.config/yabai`, `.config/skhd` |
| Linux desktop | | `.i3`, `.config/bspwm`, `.config/sxhkd`, `.config/polybar`, `.config/rofi`, `.config/dunst`, `.Xresources`, `.xinitrc` |
| Apps | | `mpv`, `ranger`, `zathura`, `sxiv`, `qutebrowser`, `transmission-daemon`, … under `.config/` |
| Keyboard firmware | | `millenito-annepro2-qmk{,-macos}/` — Anne Pro 2 QMK keymaps |
| Browser | `vimium-options.json` — import in Vimium settings | |
| Scripts | `scripts/` — symlinked to `~/scripts` | |

## ⌨️ Keyboard & mouse mappings (macOS) — current

Karabiner-Elements, profile **Internal Keyboard** (`.config/karabiner/karabiner.json`). Hyper = `⌃⌥⌘`: holding or tapping Right `⌘` gives Hyper, and Raycast window-management hotkeys are bound to Hyper + key (settings in `raycast/raycast.rayconfig`).

### MacBook built-in keyboard

| Key | Tap | Hold / combo |
|-----|-----|--------------|
| `Caps Lock` | `Esc` | `Ctrl` |
| `Space` | space | nav layer like QMK permissive hold (150 ms), see the `Space` rows below; made by `.config/karabiner/space-layer.js`, based on the idea in [karabiner.ts-greg-mods](https://github.com/gregorias/karabiner.ts-greg-mods) |
| `Right ⌘` | Hyper stays on until `Esc`, `Caps Lock` or another tap | Hyper → Raycast window management |
| `Right Shift` | `Right Shift`; left click on the Lofree | Hyper |
| `Space` + `H` `J` `K` `L` | | ← ↓ ↑ → |
| `Space` + `W` / `B` | | word forward / back (`⌥→` / `⌥←`) |
| `Space` + `A` / `E` | | line start / end (`⌘←` / `⌘→`) |
| `Space` + `U` / `D` | | Page Up / Page Down |
| `Space` + `1`…`0` `-` `=` | | `F1`…`F12` |
| `.` + `/` | | game mode on / off (hold both 250 ms): a plain keyboard, without layers, Hyper or any other key rule |
| Wheel press (Lofree only) | play / pause instead of mute | |
| `Page Up` / `Page Down` (Lofree only) | small scroll | scroll up / down; the direction relies on LinearMouse reversing the scroll |
| Arrow keys (Lofree only) | arrow key | move the pointer; with `⌘` `⌥` `⌃` `⇧` they stay arrow keys |

Disabled rules still in the file: Left Ctrl → Hyper, Tab-hold → `⌃⌘`, both Shifts → Caps Lock.

### 🪟 Raycast window management

`✦` = Hyper (hold or tap Right `⌘`).

| Hotkey | Action |
|--------|--------|
| `✦ H` / `✦ L` | Left half / Right half |
| `✦ K` | Almost maximize |
| `✦ J` | Reasonable size |
| `✦ C` | Center |
| `✦ F` | Toggle fullscreen |
| `✦ M` / `⇧ ✦ M` | Minimize / Maximize |
| `✦ =` / `✦ -` | Make larger / smaller |
| `✦ U` / `✦ P` | Move left / right |
| `✦ O` / `✦ I` | Move top / bottom |
| `✦ ⌫` | Restore |
| `⇧ ✦ H` / `⇧ ✦ L` | Move to previous / next Space |
| `⇧ ✦ J` / `⇧ ✦ K` | Move to previous / next display |
| `⇧ ⌘ W` | Switch windows |

`H` `J` `K` `L` handle sizing; `U` `I` `O` `P` (the row above) move the window; adding `⇧` sends it to another Space or display.

### 🖱️ ProtoArc EM03 mouse

| Input | Action |
|-------|--------|
| Middle tap | middle click |
| Middle hold + move | scroll (2.5× speed, momentum) |
| Right tap | right click |
| Right hold + wheel | horizontal scroll |
| Right hold + move up / down | Mission Control / App Exposé (`⌃↑` / `⌃↓`) |
| Right hold + move left / right | back / forward |
| Button 4 hold + move left / right | switch desktops, following the ball in trackpad direction: move left → desktop right (TrackballPad) |
| Button 4 hold + move up / down | Mission Control / App Exposé (TrackballPad) |
| Button 5 tap | last app (`⌘Tab`) |
| Button 5 hold + move left / right, then release | pick an app in the `⌘Tab` switcher, then open it |
| `⌘` + scroll | pinch zoom (LinearMouse) |

Right/middle click only fire on taps under 250 ms. Rows without an app name are Karabiner.

[TrackballPad](https://github.com/r7780120-art/TrackballPad) gives button 4 its smooth gestures. `autoinstall.sh` doesn't install it: build it with its `build.sh`, move the app to `/Applications`, and allow it under Privacy & Security → Device Control and Data Access (Accessibility before macOS 27). Its config is `.config/trackballpad`; link the folder before first launch:

```sh
ln -sfn ~/dotfiles/.config/trackballpad ~/Library/Application\ Support/TrackballPad
```

Karabiner sends button 4 as button **6**, because LinearMouse would turn a real button 4 into "back" before TrackballPad sees it. Picking a TrackballPad preset replaces these bindings. If a desktop switch gets stuck halfway, pause TrackballPad with `⌃⌘=` and run `killall Dock`.

LinearMouse (`.config/linearmouse`) tunes the Karabiner virtual pointing device, where the ProtoArc's input arrives once Karabiner grabs it: pointer speed/acceleration, reversed scrolling, `⌘` + scroll → pinch zoom, and universal back/forward so the right-hold left/right gesture works in Safari. Focus-follows-mouse is on for every device (hold `⌃` to pause).

## 🗄️ Anne Pro 2 mappings (QMK) — legacy, unused

Firmware in `millenito-annepro2-qmk/` (Linux) and `millenito-annepro2-qmk-macos/`. Five layers; the LEDs change color to show the active one.

<details>
<summary><b>Show all layers</b> (base, FN1, FN2, mouse, game)</summary>


### Base layer — dual-role keys

| Key position | Tap | Hold |
|--------------|-----|------|
| `Caps Lock` | `Esc` | `Ctrl` |
| Bottom-left `Ctrl` | `Caps Lock` | `Ctrl` |
| `Space` | space | **FN1** layer |
| `Right Shift` | ↑ | `Shift` (macOS: Hyper) |
| `FN1` | ← | **FN1** layer |
| `FN2` | ↓ | **FN2** layer |
| Right `Ctrl` | → | `Ctrl` |
| Right `Alt` | toggle **Mouse** layer (tap-toggle) | Mouse layer while held |

The four right-hand bottom keys double as arrow keys (`↑` on Right Shift, `← ↓ →` below it).

### FN1 — hold Space (🟢 green)

| Keys | Output |
|------|--------|
| `1`…`0` `-` `=` | `F1`…`F12` |
| `Backspace` | `Delete` |
| `H` `J` `K` `L` | ← ↓ ↑ → (vim) |
| `A` / `E` | Home / End (emacs) |
| `B` / `F` / `N` / `P` | ← / → / ↓ / ↑ (emacs) |
| `;` / `'` | Page Down / Page Up |
| `[` / `]` | Home / End |
| `U` / `I` / `O` | Volume down / up / mute |
| `\` | Print Screen |
| `.` / `/` | Insert / Delete |

### FN2 — hold the `FN2` key

| Keys | Output |
|------|--------|
| `1`…`4` | Bluetooth profile 1–4 |
| `8` / `9` | LEDs off / on |
| `0` / `-` | LED brightness / animation speed |
| `W` `A` `S` `D` | ↑ ← ↓ → |
| `;` / `'` | Page Up / Page Down |
| `[` / `]` | Home / End |
| `P` | Print Screen |
| `.` / `/` | Insert / Delete |

### Mouse — tap Right `Alt` (🟡 yellow)

| Keys | Output |
|------|--------|
| `H` `J` `K` `L` | move pointer ← ↓ ↑ → |
| `Y` `U` `I` `O` | scroll wheel (direction reversed in the macOS build) |
| `Space` | left click |
| `;` / `Enter` | right click |
| `N` / `M` / `,` | middle click / back / forward |
| `S` / `D` / `F` | pointer speed: fast / medium / slow |

### Game — press `.` + `/` together to toggle (🔵 blue)

Space becomes a plain space (no FN1 on hold), bottom-left becomes plain `Ctrl`, the key next to it becomes FN1, and Right `Alt` becomes `⌘`/Win.

Caps Lock on → 🔴 red.

**macOS build differences:** Left `⌘` and Left `Alt` swap places to match the Mac layout, Right Shift holds Hyper instead of Shift, and the mouse-layer scroll direction is reversed.

</details>

## 📝 Notes

- `.claude/settings.json` is a starter copy: the script copies it only if `~/.claude/settings.json` is missing. The live file isn't linked, because it can hold credentials and work details. Never commit it here.
- Claude Code skills aren't in this repo. Reinstall them with:
  ```sh
  npx skills add github/awesome-copilot --skill git-commit -g
  npx skills add google-gemini/gemini-cli --skill code-reviewer -g
  npx skills add pbakaus/impeccable --skill impeccable -g
  npx skills add vercel-labs/skills --skill find-skills -g
  ```
- Option key: herdr `alt+…` bindings need the terminal to send Option as Alt (Ghostty `macos-option-as-alt`, iTerm2 "Left Option = Esc+").
- After install on Linux, reboot or restart Xorg.
