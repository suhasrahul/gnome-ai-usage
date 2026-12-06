<p align="center">
  <img src="assets/banner.svg" alt="AI Usage: your AI token usage per model, right in the GNOME top bar" width="100%">
</p>

<p align="center">
  <a href="https://github.com/suhasrahul/gnome-ai-usage/releases/latest"><img src="https://img.shields.io/github/v/release/suhasrahul/gnome-ai-usage?style=for-the-badge&labelColor=1e1e2e&color=cba6f7&label=release" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/GNOME-48%20%E2%80%93%2051-89b4fa?style=for-the-badge&labelColor=1e1e2e&logo=gnome&logoColor=cdd6f4" alt="GNOME 48 to 51">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--2.0--or--later-a6e3a1?style=for-the-badge&labelColor=1e1e2e" alt="GPL-2.0-or-later"></a>
  <img src="https://img.shields.io/badge/network-none-f5c2e7?style=for-the-badge&labelColor=1e1e2e" alt="No network access">
</p>

<p align="center">
  A sparkle and today's token count in your top bar. Click it for usage per model,<br>
  read straight from Claude Code's local logs. No API key, nothing leaves your machine.
</p>

&nbsp;

<table>
<tr>
<td width="55%" valign="top">

### ✦ What you get

- **Today's tokens** live in the top bar, refreshed every minute
- **Per-model breakdown** for Today, 7 days, Month and All time
- **Input, output and cache** tokens for every model, with share bars
- **Fast refreshes**: parsed logs are cached, so only new lines are read
- **Private**: it reads `~/.claude/projects` and nothing else

### ✦ Requirements

- GNOME Shell **48, 49, 50 or 51**
- **Python 3** (already on Fedora, Ubuntu and most desktops)
- [Claude Code](https://claude.com/claude-code) on the same machine

</td>
<td width="45%" align="center">
  <img src="assets/preview.svg" alt="The AI Usage popup" width="340"><br>
  <sub>The popup (sample numbers)</sub>
</td>
</tr>
</table>

## ✦ Install

**From source**

```bash
git clone https://github.com/suhasrahul/gnome-ai-usage.git
cd gnome-ai-usage
bash install.sh
```

**From a release**: download `ai-usage@suhasrahul.github.io.shell-extension.zip` from [Releases](https://github.com/suhasrahul/gnome-ai-usage/releases/latest), then:

```bash
gnome-extensions install ai-usage@suhasrahul.github.io.shell-extension.zip
```

Then **log out and back in** (GNOME loads new extensions at login) and turn it on in the Extensions app if needed.

| Command | Action |
|---|---|
| `bash install.sh` | Install for your user and enable it |
| `bash install.sh --pack` | Only build the zip into `dist/` |
| `bash install.sh --uninstall` | Remove it and its cache |
| `python3 ai-usage.py` | Print the same numbers as JSON |

## ✦ How it counts

- Claude Code logs each reply, often on several lines, and resumed sessions can repeat earlier replies, so every reply is counted **once**, by message id and request id.
- Parsed log files are cached in `~/.cache/ai-usage/` by size and modification time.
- *Cache read* tokens are earlier conversation re-sent from cache on each reply. They are usually most of the total, and they're billed far cheaper than new input.

## ✦ Theme

The popup is styled in [Catppuccin](https://catppuccin.com) **Mocha** with Mauve as the accent. To change colors, edit `stylesheet.css`.

&nbsp;

<p align="center">
  <img src="https://img.shields.io/badge/made%20for-GNOME-cba6f7?style=flat-square&labelColor=1e1e2e" alt="">
  <br>
  <sub>Copyright © 2026 Suhas Rahul Sachidanandan · <a href="LICENSE">GPL-2.0-or-later</a></sub>
</p>
