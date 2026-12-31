#!/usr/bin/env python3
"""Sync upcoming ML / NLP / SP / CV conference deadlines from aideadlines.org.

aideadlines.org server-renders every conference and filters by subject in the
browser, so this script downloads the page, keeps conferences tagged ML, NLP,
SP or CV (minus the CCF C-class ones), and writes the upcoming deadlines to
_data/deadlines.json for Jekyll.
"""

from __future__ import annotations

import html
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

SOURCE_URL = "http://aideadlines.org/?sub=ML,NLP,SP,CV"
SUBJECT_ORDER = ["ML", "NLP", "SP", "CV"]
SUBJECTS = set(SUBJECT_ORDER)
OUTPUT = Path(__file__).resolve().parent.parent / "_data" / "deadlines.json"
USER_AGENT = "gpengzhi.github.io-deadline-sync/1.0"

CONF_RE = re.compile(
    r'<div id="(?P<id>[^"]+)" class="ConfItem(?P<cls>[^"]*)">(?P<body>.*?)<hr>',
    re.S,
)
DEADLINE_RE = re.compile(
    r'var timezone = "(?P<tz>[^"]+)"\s*;\s*'
    r'var confDate = moment\.tz\("(?P<dt>[^"]+)", timezone\);(?:(?!var timezone =).)*?'
    r"\$\('#(?P<id>[A-Za-z0-9_]+) \.timer'\)",
    re.S,
)
TZ_RE = re.compile(
    r"UTC(?:(?P<sign>[+-])(?P<hours>\d{1,2})(?::?(?P<minutes>\d{2}))?)?"
)
# aideadlines.org mostly uses fixed UTC offsets, but some entries use
# abbreviations (e.g. MICCAI lists "PT"). Map the common ones to IANA zones so
# zoneinfo can apply the right daylight-saving offset for the deadline date.
TZ_ABBREVIATIONS = {
    "AoE": "Etc/GMT+12",
    "PT": "America/Los_Angeles",
    "MT": "America/Denver",
    "CT": "America/Chicago",
    "ET": "America/New_York",
}


def conference_key(name: str) -> str:
    """Normalize a CCF abbreviation or an aideadlines.org id/title ("ECML-PKDD", "acl25_2")."""
    key = re.sub(r"(?:_\d+)+$", "", name.strip().lower())  # round suffix
    return re.sub(r"[^a-z0-9]", "", key)


# CCF C-class conferences are not shown on the page. The list is the CCF
# recommended-conference directory, 7th edition (2026-03-31); refresh the file
# when CCF publishes a new edition.
CCF_C_FILE = Path(__file__).resolve().with_name("ccf_c_conferences.txt")
CCF_C = frozenset(
    conference_key(line)
    for line in CCF_C_FILE.read_text(encoding="utf-8").splitlines()
    if line.strip() and not line.lstrip().startswith("#")
)


# Keys that differ from the abbreviations in the list: aideadlines.org lists 3DV
# as "c3dv2025", and the CASA conference now calls itself CASA-XR.
CCF_C_ALIASES = {"c3dv": "3dv", "casaxr": "casa"}


def is_ccf_c(*names: str) -> bool:
    """True if any of the names (an aideadlines.org id and/or title) is a CCF C conference."""
    for name in names:
        key = conference_key(name)
        # Trailing digits are normally a year ("icann2027", "aaai25"), but one
        # abbreviation in the list ends in digits ("IFIP WG 11.9"), so try the
        # name as is and without a 2- or 4-digit year.
        candidates = [key]
        if key[-2:].isdigit():
            candidates.append(key[:-2])
        if key[-4:].isdigit():
            candidates.append(key[:-4])
        for candidate in candidates:
            if candidate in CCF_C or CCF_C_ALIASES.get(candidate, "") in CCF_C:
                return True
    return False


def strip_tags(text: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", text))


def clean(text: str) -> str:
    text = strip_tags(text).replace("\u200b", "").replace("\ufeff", "")
    return re.sub(r"\s+", " ", text).strip()


def safe_http_url(url: str) -> str:
    url = html.unescape(url).strip()
    return url if url.startswith(("http://", "https://")) else ""


def parse_deadline_utc(dt: str, tz: str) -> datetime:
    local = datetime.strptime(dt, "%Y-%m-%d %H:%M:%S")
    tz = tz.strip()
    match = TZ_RE.fullmatch(tz)
    if match:
        offset = timedelta(0)
        if match.group("sign"):
            offset = timedelta(
                hours=int(match.group("hours")), minutes=int(match.group("minutes") or 0)
            )
            if match.group("sign") == "-":
                offset = -offset
        return (local - offset).replace(tzinfo=timezone.utc)
    zone_name = TZ_ABBREVIATIONS.get(tz, tz)
    try:
        zone = ZoneInfo(zone_name)
    except (ValueError, ZoneInfoNotFoundError) as exc:
        raise ValueError(f"Unsupported timezone: {tz!r}") from exc
    return local.replace(tzinfo=zone).astimezone(timezone.utc)


def fetch(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        return response.read().decode(charset, errors="replace")


def parse_conferences(page: str) -> dict[str, dict]:
    items: dict[str, dict] = {}
    for match in CONF_RE.finditer(page):
        conf_id = match.group("id")
        body = match.group("body")
        title = re.search(r'class="conf-title">\s*<a[^>]*>(.*?)</a>', body, re.S)
        if is_ccf_c(conf_id, strip_tags(title.group(1)) if title else ""):
            continue
        subjects = sorted(set(re.findall(r"([A-Z]+)-conf", match.group("cls"))) & SUBJECTS)
        if not subjects:
            continue
        description = re.search(r'<div class="desc">(.*?)</div>', body, re.S)
        conf_date = re.search(r'<span class="conf-date">(.*?)</span>', body, re.S)
        website = re.search(r'title="Conference Website" href="([^"]+)"', body)
        detail = re.search(r'class="conf-title">\s*<a[^>]*href="([^"]+)"', body)
        items[conf_id] = {
            "id": conf_id,
            "title": clean(title.group(1)) if title else conf_id,
            "description": clean(description.group(1)) if description else "",
            "conference_date": clean(conf_date.group(1)) if conf_date else "",
            "subjects": subjects,
            "website": safe_http_url(website.group(1)) if website else "",
            "detail_url": (
                safe_http_url(
                    urllib.parse.urljoin(
                        "http://aideadlines.org/", html.unescape(detail.group(1))
                    )
                )
                if detail
                else ""
            ),
        }
    return items


def main() -> int:
    page = fetch(SOURCE_URL)
    items = parse_conferences(page)
    if len(items) < 50:
        raise SystemExit(
            f"Only parsed {len(items)} ML/NLP/SP/CV conferences; "
            "aideadlines.org markup may have changed."
        )

    parsed_deadlines = 0
    for match in DEADLINE_RE.finditer(page):
        item = items.get(match.group("id"))
        if item is None:
            continue
        try:
            utc = parse_deadline_utc(match.group("dt"), match.group("tz"))
        except ValueError as exc:
            print(f"Skipping {item['id']}: {exc}")
            continue
        item["deadline_utc"] = utc
        parsed_deadlines += 1
    if parsed_deadlines == 0:
        raise SystemExit("No deadlines parsed; aideadlines.org markup may have changed.")

    now = datetime.now(timezone.utc)
    upcoming = []
    for item in items.values():
        deadline = item.get("deadline_utc")
        if deadline is None or deadline < now:
            continue
        upcoming.append(
            {
                "id": item["id"],
                "title": item["title"],
                "description": item["description"],
                "conference_date": item["conference_date"],
                "subjects": item["subjects"],
                "website": item["website"],
                "detail_url": item["detail_url"],
                "deadline_utc": deadline.strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
        )
    upcoming.sort(key=lambda entry: entry["deadline_utc"])
    if not upcoming:
        raise SystemExit("No upcoming deadlines found; refusing to overwrite data.")

    previous = None
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            previous = None
    if (
        previous
        and previous.get("source") == SOURCE_URL
        and previous.get("subjects") == SUBJECT_ORDER
        and previous.get("deadlines") == upcoming
    ):
        print(f"No changes ({len(upcoming)} upcoming deadlines).")
        return 0

    payload = {
        "source": SOURCE_URL,
        "subjects": SUBJECT_ORDER,
        "updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "deadlines": upcoming,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(upcoming)} upcoming deadlines to {OUTPUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
