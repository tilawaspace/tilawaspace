package com.tilawaspace.app.data

import kotlinx.datetime.Clock
import kotlin.time.Duration.Companion.minutes

/**
 * Sample content shown by the real screens when the app is opened with a "demo|…" launch route
 * (store screenshots only — never enabled for normal use). Text follows the app language.
 */
object Demo {
    var on = false

    private val ar get() = AppState.lang.value == "ar"
    private fun s(a: String, e: String) = if (ar) a else e
    private fun ago(min: Int) = (Clock.System.now() - min.minutes).toString()
    private fun audio(surah: Int, ayah: Int) =
        "https://everyayah.com/data/Alafasy_128kbps/${surah.toString().padStart(3, '0')}${ayah.toString().padStart(3, '0')}.mp3"

    private fun user(id: String, ar: String, en: String, teacher: Boolean = false, verified: Boolean = false) =
        UserSummary(id = id, username = id, displayName = s(ar, en), isTeacher = teacher, isVerified = verified)

    private val abdo get() = user("abdulrahman", "عبدالرحمن محمود", "Abdulrahman Mahmoud")
    private val sheikh get() = user("sh_yusuf", "الشيخ يوسف الحسيني", "Sheikh Yusuf Al-Husseini", teacher = true, verified = true)
    private val maryam get() = user("maryam_q", "مريم عبدالله", "Maryam Abdullah", teacher = true, verified = true)
    private val omar get() = user("omar_k", "عمر خالد", "Omar Khaled")
    private val fatima get() = user("fatima_z", "فاطمة الزهراء", "Fatima Alzahraa")
    private val hassan get() = user("hassan_ali", "حسن علي", "Hassan Ali")

    fun posts(): List<Post> = listOf(
        Post(
            id = "d1", author = abdo, type = "RECITATION", mediaKind = "AUDIO", mediaUrl = audio(55, 1),
            surahNumber = 55, ayahFrom = 1, ayahTo = 13, evaluationEnabled = true,
            content = s("أول تسجيل لي لسورة الرحمن بعد شهرين من دروس التجويد 🤍 أرجو ملاحظاتكم على المدود والغنّة.",
                "My first recording of Surah Ar-Rahman after two months of tajweed lessons 🤍 I'd love your feedback on the madd and ghunnah."),
            likeCount = 248, commentCount = 36, evaluationCount = 14, likedByMe = true, createdAt = ago(42),
        ),
        Post(
            id = "d2", author = sheikh, type = "TEXT",
            content = s("فائدة تجويدية: الإخفاء الحقيقي يكون عند خمسة عشر حرفًا، وصفته أن تنطق النون الساكنة بين الإظهار والإدغام مع بقاء الغنّة بمقدار حركتين.",
                "Tajweed tip: true ikhfa happens before fifteen letters — pronounce the sakin noon between clear and merged, keeping the ghunnah for two counts."),
            likeCount = 512, commentCount = 48, createdAt = ago(150),
        ),
        Post(
            id = "d3", author = fatima, type = "RECITATION", mediaKind = "AUDIO", mediaUrl = audio(36, 1),
            surahNumber = 36, ayahFrom = 1, ayahTo = 12, evaluationEnabled = true,
            content = s("تلاوة من سورة يس برواية حفص عن عاصم.", "A recitation from Surah Ya-Sin (Hafs from Asim)."),
            likeCount = 187, commentCount = 22, evaluationCount = 9, createdAt = ago(320),
        ),
        Post(
            id = "d4", author = omar, type = "ACHIEVEMENT", mediaKind = "AUDIO", mediaUrl = audio(67, 1),
            surahNumber = 67, ayahFrom = 1, ayahTo = 5, evaluationEnabled = true,
            content = s("الحمد لله أتممت حفظ سورة الملك اليوم 🎉", "Alhamdulillah, I finished memorizing Surah Al-Mulk today 🎉"),
            likeCount = 301, commentCount = 57, evaluationCount = 11, createdAt = ago(600),
        ),
    )

    fun post(id: String) = posts().firstOrNull { it.id == id } ?: posts().first()

    fun comments(): List<Comment> = listOf(
        Comment("c1", sheikh, s("ما شاء الله، أداء جميل ومخارج واضحة. انتبه لمدّ «الرَّحْمَٰنُ» فهو طبيعي بحركتين، وأحسنت في الغنّة.",
            "Masha'Allah, a beautiful recitation with clear makharij. Keep the madd in “Ar-Rahman” natural at two counts — great ghunnah."), createdAt = ago(30)),
        Comment("c2", maryam, s("صوت خاشع، بارك الله فيك. جرّب الوقف على «عَلَّمَ ٱلْقُرْءَانَ» ثم الابتداء بما بعدها.",
            "A moving voice, may Allah bless you. Try pausing at “ʿallama-l-Qur'an” and starting again after it."), createdAt = ago(25)),
        Comment("c3", hassan, s("تقدّم رائع مقارنة بتسجيلك السابق 👏", "Great progress since your last recording 👏"), createdAt = ago(18)),
        Comment("c4", fatima, s("جزاك الله خيرًا، استمتعت بالاستماع 🤍", "JazakAllahu khayran, I loved listening 🤍"), createdAt = ago(9)),
    )

    fun evaluations(): Evaluations = Evaluations(
        evaluations = listOf(
            Evaluation("e1", sheikh, 5, 4, 5, 5, 5, 5, s("مخارج ممتازة، وأحكام النون الساكنة مضبوطة.", "Excellent makharij; noon sakinah rules are spot on."), isTeacherReview = true),
            Evaluation("e2", maryam, 5, 5, 4, 4, 5, 5, s("أداء متقن، يحتاج فقط إلى ضبط زمن المدّ المتصل.", "Very polished; just keep the connected madd timing steady."), isTeacherReview = true),
            Evaluation("e3", omar, 4, 4, 4, 5, 5, 4, s("ما شاء الله تبارك الله", "Masha'Allah, beautiful")),
        ),
        summary = EvalSummaries(
            teachers = EvalSummary(count = 6, pronunciation = 4.9, tajweed = 4.7, makharij = 4.8, fluency = 4.6, memorization = 5.0, overall = 4.8),
            community = EvalSummary(count = 8, pronunciation = 4.6, tajweed = 4.5, makharij = 4.4, fluency = 4.7, memorization = 4.8, overall = 4.6),
        ),
    )

    fun teachers(): List<TeacherCard> {
        fun tc(id: String, a: String, e: String, ha: String, he: String, city: String, cityEn: String, spec: List<String>, modes: List<String>, free: Boolean, min: Int?, max: Int?, avg: Double, n: Int) =
            TeacherCard(
                id = id, username = id, displayName = s(a, e), isVerified = true, city = s(city, cityEn),
                teacherProfile = TeacherProfile(headline = s(ha, he), specializations = spec, teachingModes = modes, isFree = free, priceMin = min, priceMax = max, currency = if (free) null else s("ج.م", "EGP"), isVerified = true),
                rating = Rating(avg, n),
            )
        return listOf(
            tc("sh_yusuf", "الشيخ يوسف الحسيني", "Sheikh Yusuf Al-Husseini", "مُجاز بالقراءات العشر — خبرة ١٥ عامًا", "Ijazah in the ten qira'at — 15 years of teaching", "القاهرة", "Cairo", listOf("IJAZAH", "TAJWEED"), listOf("ONLINE", "IN_PERSON"), false, 150, 300, 4.9, 128),
            tc("maryam_q", "أ. مريم عبدالله", "Ms. Maryam Abdullah", "معلمة تحفيظ وتجويد للنساء والأطفال", "Memorization and tajweed for women and children", "الإسكندرية", "Alexandria", listOf("HIFZ", "CHILDREN"), listOf("ONLINE"), false, 100, 200, 4.8, 96),
            tc("ahmed_n", "الشيخ أحمد النجار", "Sheikh Ahmed El-Naggar", "حلقات تحفيظ مجانية بعد الفجر", "Free memorization circles after Fajr", "الجيزة", "Giza", listOf("HIFZ", "BEGINNERS"), listOf("CENTER", "ONLINE"), true, null, null, 4.9, 211),
            tc("khadija_s", "أ. خديجة سالم", "Ms. Khadija Salem", "تأسيس القاعدة النورانية للمبتدئين", "Nooraniyah foundations for beginners", "المنصورة", "Mansoura", listOf("BEGINNERS", "TAJWEED"), listOf("ONLINE", "HOME_VISIT"), false, 80, 150, 4.7, 64),
            tc("mahmoud_r", "الشيخ محمود رمضان", "Sheikh Mahmoud Ramadan", "إجازة برواية حفص — تصحيح التلاوة", "Ijazah in Hafs — recitation correction", "طنطا", "Tanta", listOf("RECITATION", "IJAZAH"), listOf("ONLINE"), false, 120, 250, 4.8, 77),
        )
    }
}
