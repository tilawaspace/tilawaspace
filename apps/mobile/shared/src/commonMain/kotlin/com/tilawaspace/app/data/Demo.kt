package com.tilawaspace.app.data

import kotlinx.datetime.Clock
import kotlin.time.Duration.Companion.minutes

/**
 * Sample content shown by the real screens when the app is opened with a "demo|…" launch route
 * (store screenshots only — never enabled for normal use). Text follows the app language.
 */
object Demo {
    var on = false
    /** Store screenshots: what kids mode opens first — "stories:<book>:<page>" or "listen:<surah>". Used once. */
    var kidsOpen: String? = null

    private val ar get() = AppState.lang.value == "ar"
    private fun s(a: String, e: String) = if (ar) a else e
    private fun ago(min: Int) = (Clock.System.now() - min.minutes).toString()
    private fun ahead(min: Int) = (Clock.System.now() + min.minutes).toString()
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
            id = "dc1", author = sheikh, type = "COMPETITION",
            content = s("مسابقة حفظ جزء عمّ", "Juz' Amma memorization competition"),
            likeCount = 96, commentCount = 14, createdAt = ago(20),
            competition = Competition(
                id = "c-demo", postId = "dc1", creatorId = "sh_yusuf",
                title = s("مسابقة حفظ جزء عمّ", "Juz' Amma memorization competition"),
                description = s("مسابقة لحفظ جزء عمّ كاملًا مع أحكام التجويد، للكبار والصغار. التقييم على الحفظ والتجويد وحسن الأداء.",
                    "Memorize the whole of Juz' Amma with tajweed — for adults and children. Judged on memorization, tajweed and delivery."),
                scope = "JUZ", juz = listOf(30), mode = "BOTH", location = s("مسجد النور — 12 شارع التحرير", "An-Nour Mosque — 12 Tahrir St"), city = s("القاهرة", "Cairo"), country = s("مصر", "Egypt"), hasOnlineLink = true,
                startsAt = ahead(10 * 24 * 60), joinDeadline = ahead(7 * 24 * 60), maxParticipants = 50, approvedCount = 32,
                joinPolicy = "APPROVAL", prizes = s("المركز الأول: مصحف مذهّب وشهادة تقدير", "1st place: a gilded mushaf and a certificate"),
                phase = "OPEN",
            ),
        ),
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

    // ── Recitation review (تسميع) ──
    fun reviewers(): List<Reviewer> {
        fun r(id: String, a: String, e: String, city: String, cityEn: String, services: List<String>, done: Int, rating: Double, n: Int) =
            Reviewer(ReviewerUser(id, id, s(a, e), isTeacher = true, isVerified = true, city = s(city, cityEn)), services, completed = done, rating = rating, ratingCount = n)
        return listOf(
            r("sh_yusuf", "الشيخ يوسف الحسيني", "Sheikh Yusuf Al-Husseini", "القاهرة", "Cairo", listOf("HIFZ_TEST", "CORRECTION"), 342, 4.9, 128),
            r("maryam_q", "أ. مريم عبدالله", "Ms. Maryam Abdullah", "الإسكندرية", "Alexandria", listOf("REVISION", "CORRECTION"), 215, 4.8, 96),
            r("ahmed_n", "الشيخ أحمد النجار", "Sheikh Ahmed El-Naggar", "الجيزة", "Giza", listOf("HIFZ_TEST", "REVISION"), 498, 4.9, 211),
            r("khadija_s", "أ. خديجة سالم", "Ms. Khadija Salem", "المنصورة", "Mansoura", listOf("CORRECTION"), 120, 4.7, 64),
        )
    }

    // ── Teacher / center workspace ──
    private fun inDays(d: Int, h: Int) = (Clock.System.now() + (d * 24 * 60 + h * 60).minutes).toString()
    fun dashboard(): Dashboard = Dashboard(
        students = StudentCounts(total = 38, active = 34, pending = 4), groups = 3,
        attendanceThisMonth = AttendanceStats(total = 120, rate = 94),
        upcomingLessons = listOf(
            Lesson("l1", s("حلقة حفظ جزء عمّ", "Juz' Amma memorization circle"), startsAt = inDays(0, 3), durationMin = 60, group = NamedRef("g1", s("مجموعة الفجر", "Fajr group"))),
            Lesson("l2", s("تصحيح تلاوة — سورة الملك", "Recitation correction — Al-Mulk"), startsAt = inDays(1, 2), durationMin = 45, enrollment = StudentRef("e1", s("يوسف أحمد", "Yusuf Ahmed"))),
            Lesson("l3", s("مراجعة أحكام النون الساكنة", "Noon sakinah rules review"), startsAt = inDays(2, 5), durationMin = 60, group = NamedRef("g2", s("مجموعة الأطفال", "Kids group"))),
        ),
        recentAssessments = listOf(
            Assessment("a1", date = ago(60 * 20).take(10), memorization = 9, recitation = 9, tajweed = 8, enrollment = StudentRef("e1", s("يوسف أحمد", "Yusuf Ahmed"))),
            Assessment("a2", date = ago(60 * 26).take(10), memorization = 10, recitation = 9, tajweed = 9, enrollment = StudentRef("e2", s("مريم خالد", "Maryam Khaled"))),
            Assessment("a3", date = ago(60 * 48).take(10), memorization = 8, recitation = 8, tajweed = 9, enrollment = StudentRef("e3", s("عمر حسن", "Omar Hassan"))),
        ),
    )
    fun studentsOfMonth(): List<StudentOfMonth> {
        val now = Clock.System.now().toString()
        return listOf(StudentOfMonth("s1", now.take(7), s("أتمّ حفظ جزء عمّ بإتقان", "Memorized Juz' Amma with excellence"), StudentRef("e2", s("مريم خالد", "Maryam Khaled"))))
    }
    fun students(): List<Enrollment> = listOf(
        Enrollment("e1", s("يوسف أحمد", "Yusuf Ahmed"), group = NamedRef("g1", s("مجموعة الفجر", "Fajr group"))),
        Enrollment("e2", s("مريم خالد", "Maryam Khaled"), group = NamedRef("g2", s("مجموعة الأطفال", "Kids group"))),
        Enrollment("e3", s("عمر حسن", "Omar Hassan"), group = NamedRef("g1", s("مجموعة الفجر", "Fajr group"))),
    )

    // ── Parents: children ──
    fun children(): List<Child> = listOf(
        Child("k1", s("آدم", "Adam"), age = 8, gender = "MALE", avatar = "rocket", activeTeachers = 1,
            rewards = Rewards(totalStars = 186, streak = 9, gamesPlayed = 42, memorized = 14, badges = listOf(KidBadge("FIRST_GAME", true), KidBadge("STREAK_7", true), KidBadge("SURAH_10", true)))),
        Child("k2", s("نور", "Nour"), age = 6, gender = "FEMALE", avatar = "flower", activeTeachers = 1,
            rewards = Rewards(totalStars = 124, streak = 5, gamesPlayed = 30, memorized = 9, badges = listOf(KidBadge("FIRST_GAME", true), KidBadge("STREAK_3", true)))),
    )
}

