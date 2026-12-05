# AI Usage for GNOME

A GNOME Shell extension that shows how many AI tokens you used today, right in the top bar. Click it for usage per model over Today, 7 days, Month or All time, with input, output and cache tokens.

It reads Claude Code's local logs (`~/.claude/projects`), so it needs no API key, makes no network requests and sends nothing anywhere.

## Requirements

- GNOME Shell 51
- Python 3 (preinstalled on Fedora, Ubuntu and most desktops)
- [Claude Code](https://claude.com/claude-code) on the same machine; usage shows up once it has written logs

## Install

```bash
git clone https://github.com/suhasrahul/gnome-ai-usage.git
cd gnome-ai-usage
bash install.sh
```

Then log out and back in: GNOME loads new extensions at login.

Or download `ai-usage@suhasrahul.github.io.shell-extension.zip` from [Releases](https://github.com/suhasrahul/gnome-ai-usage/releases) and run:

```bash
gnome-extensions install ai-usage@suhasrahul.github.io.shell-extension.zip
```

then log out and back in and turn it on in the Extensions app.

To remove it: `bash install.sh --uninstall`.

## How it counts

- Claude Code logs each reply, often on several lines, and resumed sessions can repeat earlier replies, so each reply is counted once by its message id and request id.
- It refreshes every minute and whenever you open the menu. Parsed logs are cached in `~/.cache/ai-usage/`, so a refresh only reads new data.
- *Cache read* tokens are earlier conversation re-sent from cache on each reply. They are usually most of the total and are billed far cheaper than new input.
- To see the same numbers as JSON: `python3 ai-usage.py`

The popup uses the Catppuccin Mocha palette.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).
