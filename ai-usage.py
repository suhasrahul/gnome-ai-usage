#!/usr/bin/env python3
"""Sum AI token usage per model from Claude Code's local logs and print it as JSON.

Claude Code writes every reply to ~/.claude/projects/<project>/<session>.jsonl with its model and token usage.
A reply is often logged on several lines (once per content block), and resumed sessions can repeat earlier
replies in a new file, so replies are counted once by message id + request id.

Parsed files are cached in ~/.cache/ai-usage/ by size and modification time, so a refresh only reads new data.
"""
import datetime as dt
import json
import os
import sys
from pathlib import Path

LOG_DIRS = [Path.home() / ".claude" / "projects"]
CACHE = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "ai-usage" / "files.json"
CACHE_VERSION = 1
FIELDS = ("input", "output", "cache_write", "cache_read")


def parse_file(path):
    """Return {reply_key: [utc_timestamp, model, input, output, cache_write, cache_read]} for one log file."""
    replies = {}
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            if '"usage"' not in line:
                continue
            try:
                entry = json.loads(line)
            except ValueError:
                continue
            msg = entry.get("message")
            if not isinstance(msg, dict) or not isinstance(msg.get("usage"), dict):
                continue
            model = msg.get("model") or "unknown"
            if model.startswith("<"):  # "<synthetic>" placeholder replies cost nothing
                continue
            u = msg["usage"]
            key = f'{msg.get("id")}|{entry.get("requestId")}'
            replies[key] = [
                entry.get("timestamp", ""),
                model,
                u.get("input_tokens", 0) or 0,
                u.get("output_tokens", 0) or 0,
                u.get("cache_creation_input_tokens", 0) or 0,
                u.get("cache_read_input_tokens", 0) or 0,
            ]
    return replies


def load_cache():
    try:
        data = json.loads(CACHE.read_text())
        if data.get("version") == CACHE_VERSION:
            return data["files"]
    except (OSError, ValueError, KeyError):
        pass
    return {}


def save_cache(files):
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps({"version": CACHE_VERSION, "files": files}))
    tmp.replace(CACHE)


def collect():
    cached = load_cache()
    files = {}
    for root in LOG_DIRS:
        if not root.is_dir():
            continue
        for path in root.rglob("*.jsonl"):
            try:
                st = path.stat()
            except OSError:
                continue
            sig = [st.st_size, st.st_mtime_ns]
            old = cached.get(str(path))
            if old and old["sig"] == sig:
                files[str(path)] = old
            else:
                try:
                    files[str(path)] = {"sig": sig, "replies": parse_file(path)}
                except OSError:
                    continue
    save_cache(files)

    replies = {}
    for f in files.values():
        replies.update(f["replies"])
    return replies


def pretty_model(model):
    """claude-opus-5-5 -> Opus 5.5, claude-haiku-5-5-20261001 -> Haiku 5.5; anything else unchanged."""
    parts = model.split("-")
    if len(parts) >= 3 and parts[0] == "claude":
        family = parts[1].capitalize()
        version = [p for p in parts[2:] if p.isdigit() and len(p) <= 2]
        return f'{family} {".".join(version)}'.strip()
    return model


def summarize(replies):
    now = dt.datetime.now().astimezone()
    today = now.date()
    starts = {
        "today": today,
        "week": today - dt.timedelta(days=6),
        "month": today.replace(day=1),
        "all": dt.date.min,
    }
    periods = {name: {"total": dict.fromkeys(FIELDS, 0), "replies": 0, "models": {}} for name in starts}

    for ts, model, *counts in replies.values():
        try:
            day = dt.datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone().date()
        except ValueError:
            continue
        name = pretty_model(model)
        for period, start in starts.items():
            if day < start:
                continue
            p = periods[period]
            m = p["models"].setdefault(name, dict.fromkeys(FIELDS, 0) | {"replies": 0})
            for field, value in zip(FIELDS, counts):
                m[field] += value
                p["total"][field] += value
            m["replies"] += 1
            p["replies"] += 1

    for p in periods.values():
        for d in [p["total"], *p["models"].values()]:
            d["tokens"] = sum(d[f] for f in FIELDS)
        p["models"] = dict(sorted(p["models"].items(), key=lambda kv: -kv[1]["tokens"]))
    return {"updated": now.isoformat(timespec="seconds"), "periods": periods}


if __name__ == "__main__":
    json.dump(summarize(collect()), sys.stdout, indent=None if "--compact" in sys.argv else 2)
    print()
