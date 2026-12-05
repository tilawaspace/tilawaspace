package com.tilawaspace.app.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf

val LocalLang = staticCompositionLocalOf { "ar" }

/** One text in Arabic and English. */
class Str(val ar: String, val en: String) {
    fun get(lang: String) = if (lang == "ar") ar else en
}

@Composable
fun t(s: Str): String = s.get(LocalLang.current)

@Composable
fun isAr() = LocalLang.current == "ar"

object T {
    val appName = Str("مجتمع تلاوة", "TilawaSpace")
    val home = Str("الرئيسية", "Home")
    val notifications = Str("الإشعارات", "Notifications")
    val newPost = Str("نشر", "Post")
    val profile = Str("حسابي", "Profile")
    val more = Str("المزيد", "More")
    val forYou = Str("الجميع", "For you")
    val following = Str("من أتابعهم", "Following")
    val emptyFeed = Str("لا توجد منشورات بعد", "No posts yet")
    val loadError = Str("تعذّر التحميل. اسحب للتحديث.", "Couldn't load. Pull to refresh.")
    val retry = Str("إعادة المحاولة", "Try again")
    val like = Str("إعجاب", "Like")
    val comments = Str("التعليقات", "Comments")
    val writeComment = Str("اكتب تعليقًا…", "Write a comment…")
    val send = Str("إرسال", "Send")
    val share = Str("مشاركة", "Share")
    val save = Str("حفظ", "Save")
    val saved = Str("محفوظ", "Saved")
    val noComments = Str("لا توجد تعليقات بعد", "No comments yet")
    val composeHint = Str("شارك تلاوة أو إنجازًا أو خاطرة…", "Share a recitation, an achievement or a thought…")
    val publish = Str("نشر", "Publish")
    val published = Str("تم النشر", "Published")
    val visibility = Str("من يمكنه المشاهدة", "Who can see it")
    val visPublic = Str("الجميع", "Everyone")
    val visFollowers = Str("المتابعون", "Followers")
    val visPrivate = Str("أنا فقط", "Only me")
    val login = Str("تسجيل الدخول", "Sign in")
    val register = Str("إنشاء حساب", "Create account")
    val loginField = Str("البريد الإلكتروني أو اسم المستخدم", "Email or username")
    val password = Str("كلمة المرور", "Password")
    val displayName = Str("الاسم الظاهر", "Display name")
    val username = Str("اسم المستخدم", "Username")
    val email = Str("البريد الإلكتروني", "Email")
    val noAccount = Str("ليس لديك حساب؟", "No account yet?")
    val haveAccount = Str("لديك حساب بالفعل؟", "Already have an account?")
    val forgot = Str("نسيت كلمة المرور؟", "Forgot your password?")
    val agree = Str("أوافق على شروط الاستخدام وسياسة الخصوصية", "I agree to the Terms and the Privacy Policy")
    val verifyTitle = Str("تأكيد البريد الإلكتروني", "Verify your email")
    val verifyText = Str("أرسلنا رمزًا إلى بريدك. أدخله لتفعيل حسابك.", "We sent a code to your email. Enter it to activate your account.")
    val code = Str("الرمز", "Code")
    val verify = Str("تأكيد", "Verify")
    val resend = Str("إعادة إرسال الرمز", "Send the code again")
    val codeSent = Str("أُرسل رمز جديد", "A new code was sent")
    val welcomeTitle = Str("أهلًا بك في مجتمع أهل القرآن", "Welcome to the community of the people of the Quran")
    val welcomeText = Str("شارك تلاوتك، واحصل على ملاحظات بنّاءة، وابحث عن معلم موثوق.", "Share your recitation, get kind feedback and find a trusted teacher.")
    val signInToContinue = Str("سجّل الدخول للمتابعة", "Sign in to continue")
    val followers = Str("المتابعون", "Followers")
    val followingCount = Str("يتابع", "Following")
    val posts = Str("المنشورات", "Posts")
    val follow = Str("متابعة", "Follow")
    val unfollow = Str("إلغاء المتابعة", "Unfollow")
    val teacher = Str("معلم", "Teacher")
    val institution = Str("مؤسسة", "Institution")
    val markAllRead = Str("تحديد الكل كمقروء", "Mark all as read")
    val noNotifications = Str("لا توجد إشعارات بعد", "No notifications yet")
    val delete = Str("حذف", "Delete")
    val settings = Str("الإعدادات", "Settings")
    val language = Str("اللغة", "Language")
    val theme = Str("المظهر", "Appearance")
    val themeSystem = Str("تلقائي", "Automatic")
    val themeLight = Str("فاتح", "Light")
    val themeDark = Str("داكن", "Dark")
    val logout = Str("تسجيل الخروج", "Sign out")
    val openWebsite = Str("فتح الموقع", "Open the website")
    val accountSettings = Str("إعدادات الحساب على الموقع", "Account settings on the website")
    val privacy = Str("سياسة الخصوصية", "Privacy Policy")
    val terms = Str("شروط الاستخدام", "Terms of use")
    val version = Str("الإصدار", "Version")
    val back = Str("رجوع", "Back")
    val ayah = Str("الآية", "Ayah")
    val ayahs = Str("الآيات", "Ayahs")
    val surah = Str("سورة", "Surah")
    val play = Str("تشغيل", "Play")
    val pause = Str("إيقاف", "Pause")
    val evaluate = Str("قيّم", "Evaluate")
    // Phase 2
    val quran = Str("المصحف", "Quran")
    val prayer = Str("الصلاة", "Prayer")
    val searchSurah = Str("ابحث عن سورة", "Search for a surah")
    val continueReading = Str("متابعة القراءة", "Continue reading")
    val reciter = Str("القارئ", "Reciter")
    val ayahCount = Str("آية", "ayahs")
    val playSurah = Str("استمع للسورة", "Listen to the surah")
    val audioFailed = Str("تعذّر تشغيل الصوت. تحقق من الاتصال.", "Couldn't play the audio. Check your connection.")
    val fontSize = Str("حجم الخط", "Text size")
    val prayerTimes = Str("مواقيت الصلاة", "Prayer times")
    val nextPrayer = Str("الصلاة القادمة", "Next prayer")
    val remaining = Str("متبقٍ", "in")
    val chooseCity = Str("اختر المدينة", "Choose a city")
    val useMyLocation = Str("استخدم موقعي", "Use my location")
    val myLocation = Str("موقعي الحالي", "My location")
    val locationFailed = Str("تعذّر تحديد موقعك. اختر مدينتك من القائمة.", "Couldn't get your location. Pick your city from the list.")
    val setPlace = Str("حدّد مدينتك لعرض مواقيت الصلاة", "Set your city to see prayer times")
    val adhanAlerts = Str("تنبيه الأذان", "Adhan alerts")
    val adhanAlertsHint = Str("تنبيه عند دخول وقت كل صلاة حتى لو كان التطبيق مغلقًا", "An alert at each prayer time, even when the app is closed")
    val alertsScheduled = Str("تم ضبط التنبيهات", "Alerts set")
    val madhab = Str("حساب العصر", "Asr calculation")
    val shafi = Str("الجمهور", "Standard")
    val hanafi = Str("الحنفي", "Hanafi")
    val qibla = Str("اتجاه القبلة", "Qibla direction")
    val qiblaHint = Str("ضع الهاتف بشكل مسطح وأبعده عن المعادن، ثم أدره حتى يشير السهم إلى الكعبة.", "Hold the phone flat, away from metal, and turn until the arrow points to the Kaaba.")
    val noCompass = Str("لا يوجد حساس بوصلة في هذا الجهاز. اتجاه القبلة من الشمال:", "This device has no compass. The Qibla from north is:")
    val facingQibla = Str("أنت تواجه القبلة", "You're facing the Qibla")
    val fromNorth = Str("من الشمال", "from north")
    val search = Str("بحث", "Search")
    val cancel = Str("إلغاء", "Cancel")
    val attachPhoto = Str("صورة", "Photo")
    val attachAudio = Str("ملف صوتي", "Audio file")
    val record = Str("تسجيل", "Record")
    val stop = Str("إيقاف", "Stop")
    val recording = Str("جارٍ التسجيل…", "Recording…")
    val micDenied = Str("اسمح بالوصول إلى الميكروفون من إعدادات الهاتف لتسجيل تلاوتك.", "Allow microphone access in your phone's settings to record.")
    val remove = Str("إزالة", "Remove")
    val uploading = Str("جارٍ الرفع…", "Uploading…")
    val selectSurah = Str("اختر السورة", "Choose the surah")
    val fromAyah = Str("من آية", "From ayah")
    val toAyah = Str("إلى آية", "To ayah")
    val enableEvaluation = Str("السماح بتقييم التلاوة", "Allow evaluations")
    val recitationNeedsAudio = Str("التلاوة تحتاج تسجيلًا أو ملفًا صوتيًا، واختيار السورة.", "A recitation needs a recording or audio file, and the surah.")
    val recordedAudio = Str("تسجيل صوتي", "Voice recording")
}

private val postTypes = mapOf(
    "TEXT" to Str("منشور", "Post"), "RECITATION" to Str("تلاوة", "Recitation"), "AUDIO" to Str("صوت", "Audio"),
    "VIDEO" to Str("فيديو", "Video"), "IMAGE" to Str("صورة", "Image"), "ACHIEVEMENT" to Str("إنجاز", "Achievement"),
    "ANNOUNCEMENT" to Str("إعلان", "Announcement"), "TEACHING_AD" to Str("دروس", "Lessons"), "COMPETITION" to Str("مسابقة", "Competition"),
)

@Composable
fun postTypeName(type: String) = postTypes[type]?.let { t(it) } ?: type

private val notifTexts = mapOf(
    "LIKE" to Str("أعجبه منشورك", "liked your post"),
    "COMMENT" to Str("علّق على منشورك", "commented on your post"),
    "REPLY" to Str("ردّ على تعليقك", "replied to your comment"),
    "FOLLOW" to Str("بدأ متابعتك", "started following you"),
    "EVALUATION" to Str("قيّم تلاوتك", "evaluated your recitation"),
    "REVIEW" to Str("كتب تقييمًا لك", "wrote a review of you"),
    "REVIEW_REQUESTED" to Str("طلب منك مراجعة تلاوته", "asked you to review their recitation"),
    "REVIEW_ACCEPTED" to Str("قبل طلب المراجعة — أرسل تسجيلك", "accepted your review request — send your recording"),
    "REVIEW_DECLINED" to Str("اعتذر عن طلب المراجعة", "declined your review request"),
    "REVIEW_CANCELLED" to Str("ألغى طلب المراجعة", "cancelled the review request"),
    "REVIEW_SUBMITTED" to Str("أرسل تسجيل التلاوة للمراجعة", "sent their recording for review"),
    "REVIEW_COMPLETED" to Str("أرسل ملاحظاته على تلاوتك", "sent feedback on your recitation"),
    "REVIEW_RESUBMIT" to Str("طلب إعادة التسجيل", "asked for a new recording"),
    "REVIEW_RATED" to Str("قيّم مراجعتك", "rated your review"),
    "INVITATION" to Str("دعاك لتكون طالبًا لديه", "invited you to be their student"),
    "INVITATION_ACCEPTED" to Str("قبل دعوتك", "accepted your invitation"),
    "INVITATION_DECLINED" to Str("اعتذر عن دعوتك", "declined your invitation"),
    "ASSESSMENT" to Str("أضاف تقييمًا جديدًا", "added a new assessment"),
    "LESSON_SCHEDULED" to Str("جدول درسًا جديدًا", "scheduled a new lesson"),
    "LESSON_UPDATED" to Str("غيّر موعد درس", "changed a lesson time"),
    "LESSON_CANCELLED" to Str("ألغى درسًا", "cancelled a lesson"),
    "LESSON_REMINDER" to Str("يذكّرك بالدرس القادم", "reminds you of the next lesson"),
    "COMPETITION_REQUEST" to Str("طلب الانضمام إلى مسابقتك", "asked to join your competition"),
    "COMPETITION_JOINED" to Str("انضم إلى مسابقتك", "joined your competition"),
    "COMPETITION_APPROVED" to Str("قبل انضمامك إلى المسابقة", "accepted you into the competition"),
    "COMPETITION_DECLINED" to Str("اعتذر عن قبول طلبك في المسابقة", "declined your competition request"),
    "COMPETITION_REMOVED" to Str("أزالك من المسابقة", "removed you from the competition"),
    "COMPETITION_UPDATED" to Str("غيّر موعد أو مكان المسابقة", "changed the competition date or place"),
    "COMPETITION_CANCELLED" to Str("ألغى المسابقة", "cancelled the competition"),
    "COMPETITION_REMINDER" to Str("تذكير: المسابقة تقترب، استعد جيدًا", "Reminder: the competition is coming up — get ready"),
    "COMPETITION_RESULTS" to Str("أعلن نتائج المسابقة", "published the competition results"),
    "COMPETITION_WON" to Str("مبارك! أنت من الفائزين في المسابقة 🏆", "Congratulations! You are among the competition winners 🏆"),
    "ABSENCE" to Str("سجّل غيابًا عن درس", "marked an absence"),
    "GUARDIAN_INVITATION" to Str("يدعوك لمتابعة تقدم طفلك", "invites you to follow your child's progress"),
    "GUARDIAN_LINKED" to Str("ربط حساب ولي الأمر", "linked as the parent"),
    "GUARDIAN_DECLINED" to Str("رفض ولي الأمر الدعوة", "parent declined the invitation"),
    "GUARDIAN_UNLINKED" to Str("أوقف ولي الأمر المتابعة", "parent stopped following"),
)

@Composable
fun notificationText(type: String) = notifTexts[type]?.let { t(it) } ?: t(Str("لديك إشعار جديد", "You have a new notification"))
