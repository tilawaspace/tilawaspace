"""Builds public/kids/stories.json (read by the website and the app) from the story files here.

Run: python3 apps/web/scripts/stories/build.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from prophets import PROPHETS  # noqa: E402
from more import SEERAH, HADITH, MANNERS  # noqa: E402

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

out = os.path.join(os.path.dirname(__file__), "..", "..", "public", "kids", "stories.json")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8") as f:
    json.dump({"version": 1, "categories": CATEGORIES, "stories": stories}, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(stories)} stories, {sum(len(s['pages']) for s in stories)} pages -> {os.path.normpath(out)}")
