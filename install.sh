#!/usr/bin/env bash
# Install, pack or remove the AI Usage GNOME Shell extension.
#   bash install.sh             install for this user and enable it (takes effect at next login)
#   bash install.sh --pack      only build dist/ai-usage@suhasrahul.github.io.shell-extension.zip
#   bash install.sh --uninstall remove it
set -euo pipefail

UUID=ai-usage@suhasrahul.github.io
DIR=$(cd "$(dirname "$0")" && pwd)
ZIP="$DIR/dist/$UUID.shell-extension.zip"

need() { command -v "$1" >/dev/null || { echo "Missing '$1': $2" >&2; exit 1; }; }
need gnome-extensions "install GNOME Shell (gnome-extensions ships with it)"

pack() {
  mkdir -p "$DIR/dist"
  gnome-extensions pack "$DIR" --force --out-dir="$DIR/dist" \
    --extra-source=ai-usage.py --extra-source=sparkle-symbolic.svg --extra-source=LICENSE
  echo "Packed $ZIP"
}

case "${1:-}" in
  --pack)
    pack
    ;;
  --uninstall)
    gnome-extensions disable "$UUID" 2>/dev/null || true
    gnome-extensions uninstall "$UUID" 2>/dev/null || rm -rf "${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"
    rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/ai-usage"
    echo "Removed. Log out and back in to clear it from the top bar."
    ;;
  "")
    need python3 "install Python 3 (sudo dnf install python3 / sudo apt install python3)"
    pack
    target="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"
    [[ -L $target ]] && rm "$target"   # a dev symlink: replace the link, never delete through it
    gnome-extensions install --force "$ZIP"
    # 'gnome-extensions enable' only knows extensions the running shell has loaded, so add it to the list directly.
    enabled=$(gsettings get org.gnome.shell enabled-extensions)
    if [[ $enabled != *"$UUID"* ]]; then
      enabled=$(python3 -I -c 'import ast,sys; l=ast.literal_eval(sys.argv[1].replace("@as ","")); l.append(sys.argv[2]); print(l)' "$enabled" "$UUID")
      gsettings set org.gnome.shell enabled-extensions "$enabled"
    fi
    echo "Installed and enabled. Log out and back in to see it in the top bar."
    ;;
  *)
    echo "Usage: bash install.sh [--pack | --uninstall]" >&2
    exit 2
    ;;
esac
