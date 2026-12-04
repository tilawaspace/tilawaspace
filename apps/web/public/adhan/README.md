# Adhan recordings

Played by the website (`/adhan/{id}.mp3`) and downloaded by the app for offline use.
At Fajr the Fajr recording always plays ("الصلاة خير من النوم"): the voice's own `{id}-fajr.mp3`
when it has one, otherwise the general `fajr.mp3`.

| Voice | Regular | Fajr |
|---|---|---|
| أذان الحرم المكي | `makkah.mp3` | `fajr.mp3` |
| أذان المسجد النبوي | `madinah.mp3` | `fajr.mp3` |
| أذان مصري — عبد الباسط عبد الصمد | `egypt.mp3` | `egypt-fajr.mp3` |
| مشاري راشد العفاسي | `mishary.mp3` | `mishary-fajr.mp3` |
| أذان تركي | `turkish.mp3` | `fajr.mp3` |

Sources (re-encoded to 96 kbps mono MP3, metadata removed):
- `makkah`, `madinah`, `turkish`, `fajr` — [rehanhaider/adhan](https://github.com/rehanhaider/adhan) `media/`, MIT License (Copyright (c) 2021 justgoodin).
- `egypt`, `egypt-fajr`, `mishary`, `mishary-fajr` — [Kiwifu/adhan-mp3](https://github.com/Kiwifu/adhan-mp3)
  ("free for Islamic apps, prayer-time software, and personal use"): Abdulbasit Abdusamad 3 – Egypt,
  Abdulbasit Abdusamad 7 – Fajr Egypt, Mishary Rashid Alafasy 1 – Kuwait, Mishary Rashid Alafasy 3 – Fajr Kuwait.

To add a voice: put `{id}.mp3` (and optionally `{id}-fajr.mp3`) here and add it to `ADHAN_VOICES`
(web, `src/components/Adhan.tsx`) and `Adhan.voices` (app, `data/Adhan.kt`).
