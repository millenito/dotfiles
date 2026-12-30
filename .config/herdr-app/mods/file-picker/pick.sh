#!/bin/sh
# The file picker's terminal (main.js starts it in the folder to search):
#   pick.sh <Herdr's home> <herdr-nvim --ctx JSON> <fzf colors>
# Enter opens the file in the tab's nvim, ctrl-o a .md or .html in the Preview panel.
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
export HERDR_APP_HOME="$1" # the window that asked, for herdr-preview
unset FZF_DEFAULT_OPTS_FILE
export FZF_DEFAULT_OPTS='' SHELL=/bin/sh # not the shell's own fzf setup (-1, --height, binds)
export FZF_DEFAULT_COMMAND='fd --type f --type l --hidden --exclude .git --exclude .DS_Store --strip-cwd-prefix'

out=$(fzf --scheme=path --layout=reverse --info=inline-right --no-multi --color="$3" \
    --preview='bat --color=always --style=numbers --theme=ansi --line-range=:500 -- {}' \
    --preview-window='right,55%,border-left,<60(down,50%,border-top)' \
    --bind='ctrl-d:preview-half-page-down,ctrl-u:preview-half-page-up' \
    --bind='ctrl-o:transform:case {} in *.md|*.markdown|*.html|*.htm) echo "print(panel)+accept";; *) echo "change-header(The Preview panel shows only .md and .html files)";; esac' \
    --bind='focus:change-header()')
code=$?
case $code in 1|130) exit 0;; esac # nothing matched, or Esc

file="$PWD/${out#panel
}"
if [ $code != 0 ]; then
    printf '\nfzf failed (code %s). Press Enter to close.' "$code"
    read -r _
    exit
fi

# In the background: this terminal ends now, and the popup closes with it.
(
    trap '' HUP
    case $out in
        panel*) error=$(herdr-preview "$file" 2>&1 >/dev/null) ;;
        *) error=$("$1/mods/herdr-nvim/bin/herdr-nvim" open --ctx "$2" "$file" 2>&1 >/dev/null) ;;
    esac || osascript -e 'on run a' -e 'display notification (item 1 of a) with title "Could not open the file"' -e 'end run' "$error"
) </dev/null >/dev/null 2>&1 &
