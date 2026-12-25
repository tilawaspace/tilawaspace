# Adhan recordings

Played by the website (`/adhan/{id}.mp3`) and downloaded by the app for offline use.
Every voice has its Fajr adhan by the **same muezzin** (`{id}-fajr.mp3`, with "الصلاة خير من النوم"),
so the voice heard at Fajr is the one the member chose.

| Voice | Regular | Fajr | Source recordings (Kiwifu/adhan-mp3) |
|---|---|---|---|
| مشاري راشد العفاسي | `alafasy.mp3` | `alafasy-fajr.mp3` | Mishary Rashid Alafasy 2 – Kuwait / 4 – Fajr Kuwait |
| عبد الباسط عبد الصمد | `abdulbasit.mp3` | `abdulbasit-fajr.mp3` | Abdulbasit Abdusamad 3 – Egypt / Adhan Fajr Cairo Egypt |
| أذان المسجد النبوي | `nabawi.mp3` | `nabawi-fajr.mp3` | Adhan Al Haram Al Madani 2 / Adhan Fajr Al Haram Al Madani |
| نصر الدين طوبار | `toubar.mp3` | `toubar-fajr.mp3` | Nasreddine Toubar / Fajr Adhan by Nasreddine Toubar |
| إبراهيم جبر أبو رحيق | `raheq.mp3` | `raheq-fajr.mp3` | Ibraheem Jabr Abu Raheq / – Fajr |
| أحمد الطرابلسي | `trablsi.mp3` | `trablsi-fajr.mp3` | Ahmd At-Trablsy 1 / – Fajr Kuwait |
| أحمد نواف المجلد | `mejlad.mp3` | `mejlad-fajr.mp3` | Ahmad Nawaf Al Mejlad 1 / 2 – Fajr |
| أذان الكويت | `kuwait.mp3` | `kuwait-fajr.mp3` | Adhan Kuwait / Adhan Fajr Kuwait 1 |

Each pair was checked with a speaker-verification model (voice similarity of the regular and Fajr
recordings well above that of different muezzins) before being offered.

Processing (same for every file): silence trimmed at both ends, rumble removed (high-pass 70 Hz),
loudness evened to −16 LUFS (EBU R128, peaks ≤ −1.5 dBTP), mono 44.1 kHz 96 kbps MP3, metadata removed.
The Alafasy recordings have one stereo channel phase-inverted, so only the left channel is used.

Source: [Kiwifu/adhan-mp3](https://github.com/Kiwifu/adhan-mp3) ("free for Islamic apps, prayer-time
software, and personal use").

The app ships `alafasy` / `alafasy-fajr` inside the APK (`res/raw/adhan_default.ogg`,
`adhan_fajr_default.ogg`) so the adhan plays even before anything is downloaded.

Older files (`makkah`, `madinah`, `egypt`, `egypt-fajr`, `mishary`, `mishary-fajr`, `turkish`, `fajr`)
stay here only for app versions before 1.1.1, which still link to them.

To add a voice: put `{id}.mp3` and `{id}-fajr.mp3` (same muezzin) here and add it to `ADHAN_VOICES`
(web, `src/components/Adhan.tsx`) and `Adhan.voices` (app, `data/Adhan.kt`).
