# Adhan recordings

Played by the website (`/adhan/{id}.mp3`) and downloaded by the app for offline use.

| File | Voice |
|---|---|
| `makkah.mp3` | أذان الحرم المكي |
| `madinah.mp3` | أذان المسجد النبوي |
| `turkish.mp3` | أذان تركي |
| `fajr.mp3` | أذان الفجر («الصلاة خير من النوم») — used automatically at Fajr |

Source: [rehanhaider/adhan](https://github.com/rehanhaider/adhan) (`media/`), published there under the
MIT License (Copyright (c) 2021 justgoodin). Re-encoded to 96 kbps mono MP3, metadata removed.

To add a voice: put `{id}.mp3` here and add the id to `ADHAN_VOICES` (web, `src/components/Adhan.tsx`)
and `Adhan.voices` (app, `data/Adhan.kt`).
