package com.tilawaspace.app.data

import com.tilawaspace.app.AudioPlayer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/** One audio player for the whole app, so a recitation never plays over another. */
val sharedAudio: AudioPlayer by lazy { AudioPlayer() }

/** Same reciters and audio sources as the website (apps/web/src/lib/quran.ts). */
/**
 * [everyayah]/[islamic]: the per-ayah sources. A reciter published as whole-surah recordings has [server]
 * instead: our server cuts each ayah from them (api/v1/quran/audio/{server}/{surah}/{ayah}.mp3);
 * [missing] surahs he didn't record play in the first reciter's voice.
 */
data class Reciter(
    val id: String, val ar: String, val en: String, val everyayah: String, val islamic: String,
    val server: String = "", val missing: Set<Int> = emptySet(),
    /** His recording of each surah's first ayah already opens with the basmala: no separate basmala before it. */
    val basmalaInFirst: Boolean = false,
)

val RECITERS = listOf(
    Reciter("alafasy", "مشاري راشد العفاسي", "Mishary Rashid Alafasy", "Alafasy_128kbps", "128/ar.alafasy"),
    Reciter("husary", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "Husary_128kbps", "128/ar.husary"),
    Reciter("husary_muallim", "الحصري (المصحف المعلّم)", "Al-Husary (teaching)", "Husary_Muallim_128kbps", "128/ar.husary"),
    Reciter("husary_mujawwad", "الحصري (مجوّد)", "Al-Husary (Mujawwad)", "Husary_128kbps_Mujawwad", ""),
    Reciter("minshawi", "محمد صديق المنشاوي", "Mohamed Siddiq Al-Minshawi", "Minshawy_Murattal_128kbps", "128/ar.minshawi"),
    Reciter("minshawi_mujawwad", "المنشاوي (مجوّد)", "Al-Minshawi (Mujawwad)", "Minshawy_Mujawwad_192kbps", ""),
    Reciter("abdulbasit", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "Abdul_Basit_Murattal_192kbps", "192/ar.abdulbasitmurattal"),
    Reciter("abdulbasit_mujawwad", "عبد الباسط (مجوّد)", "Abdul Basit (Mujawwad)", "Abdul_Basit_Mujawwad_128kbps", ""),
    Reciter("maher", "ماهر المعيقلي", "Maher Al-Muaiqly", "MaherAlMuaiqly128kbps", "128/ar.mahermuaiqly"),
    Reciter("sudais", "عبد الرحمن السديس", "Abdul Rahman Al-Sudais", "Abdurrahmaan_As-Sudais_192kbps", "192/ar.abdurrahmaansudais"),
    Reciter("shuraim", "سعود الشريم", "Saud Al-Shuraim", "Saood_ash-Shuraym_128kbps", ""),
    Reciter("ghamdi", "سعد الغامدي", "Saad Al-Ghamdi", "Ghamadi_40kbps", ""),
    Reciter("shatri", "أبو بكر الشاطري", "Abu Bakr Al-Shatri", "Abu_Bakr_Ash-Shaatree_128kbps", ""),
    Reciter("ajamy", "أحمد بن علي العجمي", "Ahmed Al-Ajmy", "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net", "", basmalaInFirst = true),
    Reciter("hudhaify", "علي الحذيفي", "Ali Al-Hudhaify", "Hudhaify_128kbps", ""),
    Reciter("dussary", "ياسر الدوسري", "Yasser Al-Dosari", "Yasser_Ad-Dussary_128kbps", ""),
    Reciter("qatami", "ناصر القطامي", "Nasser Al-Qatami", "Nasser_Alqatami_128kbps", ""),
    Reciter("budair", "صلاح البدير", "Salah Al-Budair", "Salah_Al_Budair_128kbps", ""),
    Reciter("basfar", "عبد الله بصفر", "Abdullah Basfar", "Abdullah_Basfar_192kbps", ""),
    Reciter("juhany", "عبد الله عواد الجهني", "Abdullah Al-Juhany", "Abdullaah_3awwaad_Al-Juhaynee_128kbps", ""),
    Reciter("matroud", "عبد الله المطرود", "Abdullah Al-Matroud", "Abdullah_Matroud_128kbps", ""),
    Reciter("qahtani", "خالد القحطاني", "Khalid Al-Qahtani", "Khaalid_Abdullaah_al-Qahtaanee_192kbps", ""),
    Reciter("ayyoub", "محمد أيوب", "Muhammad Ayyub", "Muhammad_Ayyoub_128kbps", ""),
    Reciter("jibreel", "محمد جبريل", "Muhammad Jibreel", "Muhammad_Jibreel_128kbps", ""),
    Reciter("tablawi", "محمد محمود الطبلاوي", "Mohammad Al-Tablawi", "Mohammad_al_Tablaway_128kbps", ""),
    Reciter("banna", "محمود علي البنا", "Mahmoud Ali Al-Banna", "mahmoud_ali_al_banna_32kbps", ""),
    Reciter("neana", "أحمد نعينع", "Ahmed Neana", "Ahmed_Neana_128kbps", ""),
    Reciter("suesy", "علي حجاج السويسي", "Ali Hajjaj Al-Suesy", "Ali_Hajjaj_AlSuesy_128kbps", ""),
    Reciter("ali_jaber", "علي جابر", "Ali Jaber", "Ali_Jaber_64kbps", ""),
    Reciter("abbad", "فارس عباد", "Fares Abbad", "Fares_Abbad_64kbps", ""),
    Reciter("rifai", "هاني الرفاعي", "Hani Ar-Rifai", "Hani_Rifai_192kbps", ""),
    Reciter("nabil_rifai", "نبيل الرفاعي", "Nabil Ar-Rifai", "Nabil_Rifa3i_48kbps", ""),
    Reciter("akhdar", "إبراهيم الأخضر", "Ibrahim Al-Akhdar", "Ibrahim_Akhdar_32kbps", ""),
    Reciter("qasim", "محسن القاسم", "Muhsin Al-Qasim", "Muhsin_Al_Qasim_192kbps", ""),
    Reciter("bukhatir", "صلاح بو خاطر", "Salah Bukhatir", "Salaah_AbdulRahman_Bukhatir_128kbps", ""),
    Reciter("abdulkareem", "محمد عبد الكريم", "Muhammad Abdul Kareem", "Muhammad_AbdulKareem_128kbps", ""),
    Reciter("akram", "أكرم العلاقمي", "Akram Al-Alaqimy", "Akram_AlAlaqimy_128kbps", ""),
    Reciter("tunaiji", "خليفة الطنيجي", "Khalifa Al-Tunaiji", "khalefa_al_tunaiji_64kbps", ""),
    Reciter("salamah", "ياسر سلامة", "Yaser Salamah", "Yaser_Salamah_128kbps", ""),
    Reciter("sahl", "سهل ياسين", "Sahl Yassin", "Sahl_Yassin_128kbps", ""),
    Reciter("alili", "عزيز عليلي", "Aziz Alili", "aziz_alili_128kbps", ""),
    Reciter("mansoori", "كريم منصوري", "Karim Mansoori", "Karim_Mansoori_40kbps", ""),
    Reciter("warsh_dosary", "إبراهيم الدوسري (ورش)", "Ibrahim Al-Dosary (Warsh)", "warsh/warsh_ibrahim_aldosary_128kbps", ""),
    Reciter("warsh_jazaery", "ياسين الجزائري (ورش)", "Yassin Al-Jazaery (Warsh)", "warsh/warsh_yassin_al_jazaery_64kbps", ""),
    Reciter("warsh_abdulbasit", "عبد الباسط (ورش)", "Abdul Basit (Warsh)", "warsh/warsh_Abdul_Basit_128kbps", ""),
    Reciter("parhizgar", "شهريار پرهيزگار", "Shahriar Parhizgar", "Parhizgar_48kbps", ""),
)

private val cumulative: IntArray by lazy {
    IntArray(SURAHS.size + 1).also { c -> SURAHS.forEachIndexed { i, s -> c[i + 1] = c[i] + s.ayahs } }
}

/** Candidate audio URLs for one ayah, best source first. */
fun ayahAudio(r: Reciter, surah: Int, ayah: Int): List<String> {
    fun pad(n: Int) = n.toString().padStart(3, '0')
    if (r.server.isNotBlank()) {
        return if (surah in r.missing) ayahAudio(RECITERS[0], surah, ayah)
        else listOf("$SITE/api/v1/quran/audio/${r.server}/$surah/$ayah.mp3")
    }
    return listOfNotNull(
        "https://everyayah.com/data/${r.everyayah}/${pad(surah)}${pad(ayah)}.mp3",
        r.islamic.takeIf { it.isNotBlank() }?.let { "https://cdn.islamic.network/quran/audio/$it/${cumulative[surah - 1] + ayah}.mp3" },
    )
}

/** Surah texts are cached for the session. */
object QuranText {
    private val cache = mutableMapOf<Int, SurahText>()
    private val lock = Mutex()
    suspend fun get(n: Int): SurahText = lock.withLock { cache[n] } ?: load(n).also { t -> lock.withLock { cache[n] = t } }

    /** From the device when downloaded (or read before), otherwise from the site — then kept for offline reading. */
    private suspend fun load(n: Int): SurahText {
        Offline.localText(n)?.let { return it }
        val raw = AppState.api.surahTextRaw(n)
        runCatching { com.tilawaspace.app.LocalFiles.write(Offline.textName(n), raw.encodeToByteArray()) }
        return json.decodeFromString(SurahText.serializer(), raw)
    }
}

/** Where the reader is: [basmala] = the basmala recited before ayah 1. */
data class AyahRef(val surah: Int, val ayah: Int, val basmala: Boolean = false)

/**
 * Plays a surah ayah by ayah (continues to the next ayah by itself, keeps playing in the background),
 * with the website's fallback audio source when the first one fails.
 */
object QuranPlayer {
    private val _current = MutableStateFlow<AyahRef?>(null)
    val current: StateFlow<AyahRef?> = _current
    private val _playing = MutableStateFlow(false)
    val playing: StateFlow<Boolean> = _playing
    private val _failed = MutableStateFlow(false)
    val failed: StateFlow<Boolean> = _failed
    /** It failed because the ayah isn't on the phone and there's no internet (not a server problem). */
    private val _offlineMissing = MutableStateFlow(false)
    val offlineMissing: StateFlow<Boolean> = _offlineMissing
    /** Offline: another reciter whose recording of this surah is on the phone (offered instead). */
    private val _offlineAlternative = MutableStateFlow<Reciter?>(null)
    val offlineAlternative: StateFlow<Reciter?> = _offlineAlternative
    /** The audio URL of the ayah being recited (to tell Quran audio from post audio). */
    var url: String? = null
        private set

    /** Repeat: "off", "ayah" (the current ayah again and again) or "surah" (from the start when it ends). Same as the website. */
    private val _repeat = MutableStateFlow(AppState.pref("quranRepeat")?.takeIf { it in listOf("off", "ayah", "surah") } ?: "off")
    val repeat: StateFlow<String> = _repeat
    fun cycleRepeat() {
        val next = when (_repeat.value) { "off" -> "ayah"; "ayah" -> "surah"; else -> "off" }
        _repeat.value = next; AppState.setPref("quranRepeat", next)
        _current.value?.let { prepareNext(it) }
    }

    val reciter: Reciter get() = RECITERS.firstOrNull { it.id == AppState.pref("reciter") } ?: RECITERS[0]

    fun setReciter(id: String) {
        AppState.setPref("reciter", id)
        val c = _current.value
        if (c != null && _playing.value) start(c)
    }

    /** Surahs other than Al-Fatihah and At-Tawbah begin with the basmala (unless the reciter's ayah 1 holds it). */
    private fun opensWithBasmala(surah: Int, ayah: Int) = ayah == 1 && surah != 1 && surah != 9 && !reciter.basmalaInFirst

    /** Start from [ref]. */
    fun play(surah: Int, ayah: Int) {
        start(AyahRef(surah, ayah, basmala = opensWithBasmala(surah, ayah)))
    }

    /**
     * Recite [ref]. Each ayah is looked up for the chosen reciter: the file on the phone when downloaded,
     * otherwise streamed (two sources). Offline and not downloaded: stop with a clear message instead of
     * playing anything else (not even the basmala, which is shared with other downloaded surahs).
     */
    private fun start(ref: AyahRef, source: Int = 0) {
        _current.value = ref
        _failed.value = false
        _offlineMissing.value = false
        _offlineAlternative.value = null
        val r = reciter
        val local = if (ref.basmala) Offline.localAudio(r, 1, 1) else Offline.localAudio(r, ref.surah, ref.ayah)
        val online = com.tilawaspace.app.Network.online.value
        if (!online && (local == null || (ref.basmala && Offline.localAudio(r, ref.surah, 1) == null))) {
            missing(ref); return
        }
        val urls = listOfNotNull(local) + (if (online) (if (ref.basmala) ayahAudio(r, 1, 1) else ayahAudio(r, ref.surah, ref.ayah)) else emptyList())
        val u = urls.getOrNull(source) ?: run {
            if (!com.tilawaspace.app.Network.online.value) missing(ref) else { sharedAudio.release(); _playing.value = false; _failed.value = true }
            return
        }
        url = u
        _playing.value = true
        MediaInfo.quran(ref.surah, if (ref.basmala) 0 else ref.ayah, reciter)
        if (!ref.basmala) AppState.setPref("lastRead", "${ref.surah}:${ref.ayah}")
        sharedAudio.play(u) { ok ->
            if (_current.value != ref || url != u) return@play
            if (!ok) { start(ref, source + 1); return@play }
            // The next ayah was prepared while this one played and has already started (no gap): just follow it.
            upcoming(ref)?.let { start(it) } ?: run {
                _playing.value = false
                // Reset to the beginning of the surah so progress shows 0, not stuck at the end.
                _current.value = AyahRef(ref.surah, 1, basmala = opensWithBasmala(ref.surah, 1))
                sharedAudio.seekTo(0)
            }
        }
        prepareNext(ref)
    }

    /** What plays after [r]: the same ayah (repeat ayah), the next one, or the surah from the start (repeat surah). */
    private fun upcoming(r: AyahRef): AyahRef? = when {
        _repeat.value == "ayah" && !r.basmala -> r
        else -> next(r) ?: if (_repeat.value == "surah") AyahRef(r.surah, 1, basmala = opensWithBasmala(r.surah, 1)) else null
    }

    /** The first source [start] would use for [r] (the file on the phone, else the stream when online). */
    private fun firstUrl(r: AyahRef): String? {
        val rec = reciter
        val local = if (r.basmala) Offline.localAudio(rec, 1, 1) else Offline.localAudio(rec, r.surah, r.ayah)
        if (local != null) return local
        if (!com.tilawaspace.app.Network.online.value) return null
        return (if (r.basmala) ayahAudio(rec, 1, 1) else ayahAudio(rec, r.surah, r.ayah)).firstOrNull()
    }

    /** Prepare the following ayah now, so it starts the instant this one ends (gapless recitation). */
    private fun prepareNext(r: AyahRef) { sharedAudio.setNext(upcoming(r)?.let { firstUrl(it) }) }

    /** Jump within the surah: to ayah [ayah], at [fraction] of it when it is the one playing. */
    fun seekInSurah(ayah: Int, fraction: Float) {
        val c = _current.value ?: return
        val max = SURAHS.getOrNull(c.surah - 1)?.ayahs ?: return
        val a = ayah.coerceIn(1, max)
        if (a == c.ayah && !c.basmala && sharedAudio.durationMs() > 0) {
            sharedAudio.seekTo((sharedAudio.durationMs() * fraction.coerceIn(0f, 0.98f)).toLong())
        } else start(AyahRef(c.surah, a))
    }

    private fun missing(ref: AyahRef) {
        sharedAudio.release()
        url = null
        _playing.value = false; _failed.value = true; _offlineMissing.value = true
        _offlineAlternative.value = RECITERS.firstOrNull { it.id != reciter.id && Offline.surahDownloaded(it, ref.surah) }
    }

    /** Switch to [r] (e.g. the reciter downloaded for offline) and carry on from the current ayah. */
    fun useReciter(r: Reciter) {
        AppState.setPref("reciter", r.id)
        _current.value?.let { start(it) }
    }

    /** The internet is back: carry on with the ayah that couldn't be played offline. */
    fun onReconnect() {
        val c = _current.value ?: return
        if (_failed.value && _offlineMissing.value) start(c)
    }

    private fun next(r: AyahRef): AyahRef? = when {
        r.basmala -> AyahRef(r.surah, 1)
        r.ayah < (SURAHS.getOrNull(r.surah - 1)?.ayahs ?: 0) -> AyahRef(r.surah, r.ayah + 1)
        else -> null
    }

    /** Play/pause; resuming the same ayah continues where it paused. */
    fun toggle() {
        val c = _current.value ?: return
        if (_playing.value && sharedAudio.playingUrl.value == url) pause() else start(c)
    }

    fun pause() { sharedAudio.pause(); _playing.value = false }

    fun skip(by: Int) {
        val c = _current.value ?: return
        val max = SURAHS.getOrNull(c.surah - 1)?.ayahs ?: return
        val a = (if (c.basmala) 0 else c.ayah) + by
        if (a in 1..max) start(AyahRef(c.surah, a))
    }

    fun stop() { sharedAudio.release(); _playing.value = false; _failed.value = false; _offlineMissing.value = false; _current.value = null; url = null; MediaInfo.clear() }

    /** Another audio (e.g. a post) took over the player. */
    fun syncWith(playingUrl: String?) {
        if (_playing.value && playingUrl != null && playingUrl != url) _playing.value = false
    }

    /** A post's audio is about to play: the recitation stops being "playing" at once (no ayah follows). */
    fun yieldTo(otherUrl: String) {
        if (otherUrl == url) return
        _playing.value = false
        sharedAudio.setNext(null)
    }

    fun lastRead(): Pair<Int, Int>? = AppState.pref("lastRead")?.split(":")?.let { p ->
        val s = p.getOrNull(0)?.toIntOrNull(); val a = p.getOrNull(1)?.toIntOrNull()
        if (s != null && a != null && s in 1..114) s to a else null
    }
}


/**
 * Post / message audio that is playing: its title, and which audio players are on screen right now.
 * When the playing one scrolls away, a mini player sticks above the bottom tabs (like the Quran player).
 */
object NowPlaying {
    private val _title = MutableStateFlow("")
    val title: StateFlow<String> = _title
    private val _visible = MutableStateFlow<Map<String, Int>>(emptyMap())
    val visible: StateFlow<Map<String, Int>> = _visible

    fun started(url: String, title: String) { _title.value = title; QuranPlayer.yieldTo(url); MediaInfo.post(title) }
    fun shown(url: String) { _visible.value = _visible.value + (url to ((_visible.value[url] ?: 0) + 1)) }
    fun hidden(url: String) {
        val n = (_visible.value[url] ?: 1) - 1
        _visible.value = if (n > 0) _visible.value + (url to n) else _visible.value - url
    }
}


/**
 * What the system media notification / lock screen shows (surah · ayah · reciter, or the post audio),
 * and the actions its buttons run.
 */
object MediaInfo {
    data class Info(val title: String, val subtitle: String, val quran: Boolean)

    private val _info = MutableStateFlow<Info?>(null)
    val info: StateFlow<Info?> = _info

    private val ar get() = AppState.lang.value == "ar"

    fun quran(surah: Int, ayah: Int, reciter: Reciter) {
        val s = SURAHS.getOrNull(surah - 1)
        val name = if (ar) "سورة ${s?.nameAr ?: surah}" else "Surah ${s?.nameTranslit ?: surah}"
        val a = if (ayah == 0) (if (ar) "البسملة" else "Basmala") else if (ar) "الآية $ayah" else "Ayah $ayah"
        _info.value = Info("$name · $a", if (ar) reciter.ar else reciter.en, quran = true)
    }

    fun post(title: String) {
        _info.value = Info(title.ifBlank { if (ar) "تلاوة" else "Recitation" }, if (ar) "مجتمع تلاوة" else "TilawaSpace", quran = false)
    }

    fun kids(surah: Int, voiceName: String) {
        val s = SURAHS.getOrNull(surah - 1)
        val name = if (ar) "المصحف المعلّم · سورة ${s?.nameAr ?: "$surah"}" else "Teaching Mushaf · ${s?.nameTranslit ?: "Surah $surah"}"
        _info.value = Info(name, voiceName, quran = false)
    }

    fun clear() { _info.value = null }

    fun toggle() {
        KidsQuran.state.value?.let { s -> if (s.playing) KidsQuran.pause() else KidsQuran.resume(); return }
        if (_info.value?.quran == true) { QuranPlayer.toggle(); return }
        val u = sharedAudio.loadedUrl.value ?: return
        if (sharedAudio.playingUrl.value != null) sharedAudio.pause() else sharedAudio.play(u)
    }

    fun play() {
        KidsQuran.state.value?.let { s -> if (!s.playing) KidsQuran.resume(); return }
        if (sharedAudio.playingUrl.value == null) toggle()
    }
    fun pause() {
        KidsQuran.state.value?.let { s -> if (s.playing) KidsQuran.pause(); return }
        if (sharedAudio.playingUrl.value != null) toggle()
    }
    fun next() { if (_info.value?.quran == true) QuranPlayer.skip(1) }
    fun previous() { if (_info.value?.quran == true) QuranPlayer.skip(-1) }

    fun stop() {
        KidsQuran.state.value?.let { KidsQuran.stop(); return }
        if (_info.value?.quran == true) QuranPlayer.stop() else sharedAudio.release()
        clear()
    }
}

/**
 * Under each ayah, optionally: the English meaning (Saheeh International, tanzil.net) and Tafsir al-Muyassar
 * (King Fahd Complex). Static files on the site (/quran/en/<n>.json, /quran/tafsir/<n>.json), kept on the
 * phone after the first read so they work offline too.
 */
object QuranExtras {
    @kotlinx.serialization.Serializable
    private data class File(val source: String = "", val ayahs: List<String> = emptyList())
    private val cache = mutableMapOf<String, List<String>>()
    private val lock = Mutex()

    /** [kind] = "en" or "tafsir". */
    suspend fun get(kind: String, n: Int): List<String> {
        val key = "$kind/$n"
        lock.withLock { cache[key] }?.let { return it }
        val name = "quran/extra-$kind-$n.json"
        val raw = runCatching { com.tilawaspace.app.LocalFiles.read(name)?.decodeToString() }.getOrNull()
            ?: AppState.api.siteText("quran/$kind/$n.json").also { r -> runCatching { com.tilawaspace.app.LocalFiles.write(name, r.encodeToByteArray()) } }
        val list = json.decodeFromString(File.serializer(), raw).ayahs
        lock.withLock { cache[key] = list }
        return list
    }

    var showEn: Boolean
        get() = AppState.pref("quran.en")?.let { it == "1" } ?: (AppState.lang.value == "en")
        set(v) = AppState.setPref("quran.en", if (v) "1" else "0")
    var showTafsir: Boolean
        get() = AppState.pref("quran.tafsir") == "1"
        set(v) = AppState.setPref("quran.tafsir", if (v) "1" else "0")
}
