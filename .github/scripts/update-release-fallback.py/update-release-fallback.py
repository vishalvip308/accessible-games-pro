#!/usr/bin/env python3
"""Refresh the no-network release labels in index.html from a GitHub release."""
import datetime as dt
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path

repo = os.environ.get("GITHUB_REPOSITORY", "vishalvip308/accessible-games-pro")
event_path = os.environ["GITHUB_EVENT_PATH"]
event = json.loads(Path(event_path).read_text(encoding="utf-8"))
tag = event.get("release", {}).get("tag_name")
if not tag:
    raise SystemExit("release event did not include a tag")
url = f"https://api.github.com/repos/{repo}/releases/tags/{urllib.parse.quote(tag, safe='')}"
request = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
with urllib.request.urlopen(request, timeout=20) as response:
    release = json.load(response)
apk = next((asset for asset in release.get("assets", []) if asset.get("name", "").lower().endswith(".apk")), None)
if not apk or not apk.get("browser_download_url") or not apk.get("size"):
    raise SystemExit("published release has no usable APK asset")
version = release["tag_name"].removeprefix("v")
published = dt.datetime.fromisoformat(release["published_at"].replace("Z", "+00:00")).astimezone(dt.timezone.utc)
date = f"{published.day} {published.strftime('%B %Y')}"
size = f"{apk['size'] / 1_000_000:.1f} MB"
path = Path("index.html")
html = path.read_text(encoding="utf-8")

def replace_inner(element_id, value, content):
    pattern = rf'(<[^>]+\bid="{re.escape(element_id)}"[^>]*>).*?(</[^>]+>)'
    updated, count = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), content, count=1, flags=re.S)
    if count != 1:
        raise SystemExit(f"expected exactly one #{element_id} fallback label, found {count}")
    return updated

html = replace_inner("version-text", f"Version {version}", html)
html = replace_inner("release-version", version, html)
html = replace_inner("release-date", date, html)
html = replace_inner("release-size", size, html)
for element_id in ("download-btn", "download-btn-2"):
    pattern = rf'(<a\b[^>]*\bid="{re.escape(element_id)}"[^>]*\bhref=")[^"]*(")'
    html, count = re.subn(pattern, lambda m: m.group(1) + apk["browser_download_url"] + m.group(2), html, count=1)
    if count != 1:
        raise SystemExit(f"expected exactly one #{element_id} download link, found {count}")
path.write_text(html, encoding="utf-8")
print(f"Updated static release fallback to {version}: {date}, {size}")
