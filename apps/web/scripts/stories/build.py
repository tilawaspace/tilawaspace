"""Builds the stories (text from prophets.py / more.py, pictures from arts.py) into .src.json;
render.mjs then draws every picture and writes public/kids/books.json and public/kids/stories/*.webp.

Run: python3 apps/web/scripts/stories/build.py && node apps/web/scripts/stories/render.mjs
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from prophets import PROPHETS  # noqa: E402
from more import SEERAH, HADITH, MANNERS  # noqa: E402
from arts import ART  # noqa: E402

CATEGORIES = [
    {"id": "prophets", "ar": "قصص الأنبياء", "en": "Stories of the prophets", "icon": "🌟"},
    {"id": "seerah", "ar": "من سيرة النبي ﷺ", "en": "From the Prophet's life ﷺ", "icon": "🕌"},
    {"id": "hadith", "ar": "قصص من الحديث الشريف", "en": "Stories from the hadith", "icon": "📜"},
    {"id": "manners", "ar": "أخلاق المسلم الصغير", "en": "Manners of a young Muslim", "icon": "💚"},
]

stories = PROPHETS + SEERAH + HADITH + MANNERS
ids = [s["id"] for s in stories]
assert len(ids) == len(set(ids)), "duplicate story id"
for s in stories:
    assert s["cat"] in {c["id"] for c in CATEGORIES}, s["id"]
    assert s["pages"] and all(p["ar"] and p["en"] and p["scene"] for p in s["pages"]), s["id"]

# Each page gets its illustration (and the story its cover) from arts.py; render.mjs draws them.
for s in stories:
    a = ART[s["id"]]
    assert len(a["pages"]) == len(s["pages"]), f'{s["id"]}: {len(a["pages"])} pictures for {len(s["pages"])} pages'
    s["coverArt"] = a["cover"]
    for p, art in zip(s["pages"], a["pages"]):
        p["art"] = art
        p.pop("scene", None)
    s["questions"] = [{"ar": q[0], "en": q[1]} for q in a["q"]]
    s.pop("cover", None)

out = os.path.join(os.path.dirname(__file__), ".src.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump({"version": 2, "categories": CATEGORIES, "stories": stories}, f, ensure_ascii=False)
print(f"{len(stories)} stories, {sum(len(s['pages']) for s in stories)} pages -> {os.path.normpath(out)}; now: node render.mjs")
