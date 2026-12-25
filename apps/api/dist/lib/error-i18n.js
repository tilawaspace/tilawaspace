/**
 * Error messages in the reader's language. Handlers keep throwing English messages; this
 * middleware rewrites `error.message` (and validation issues) of every JSON error answer
 * to Arabic when the client asked for Arabic — header `X-Lang: ar`, or an Arabic
 * Accept-Language. The web and the app always send `X-Lang` with their interface language.
 */
const AR = {
    // General
    "Authentication required": "سجّل الدخول أولًا للمتابعة.",
    "You do not have permission to do this": "ليست لديك صلاحية للقيام بهذا.",
    "Resource not found": "العنصر غير موجود أو حُذف.",
    "Already exists": "هذا موجود بالفعل.",
    "Internal server error": "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.",
    "Invalid input": "تحقق من البيانات المُدخلة.",
    "Bad request": "الطلب غير صالح. حاول مرة أخرى.",
    "Request too large": "حجم الطلب كبير جدًا.",
    "Too many requests, please try again later.": "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.",
    "Too many uploads. Please try again later.": "رفعت ملفات كثيرة في وقت قصير. حاول بعد قليل.",
    "You are sending messages too quickly. Please slow down.": "ترسل الرسائل بسرعة كبيرة. تمهّل قليلًا.",
    "Please verify your email address first": "أكّد بريدك الإلكتروني أولًا.",
    "This account has been suspended": "هذا الحساب موقوف.",
    // Auth & account
    "Invalid credentials": "بيانات الدخول غير صحيحة.",
    "Wrong password": "كلمة المرور غير صحيحة.",
    "Current password is incorrect": "كلمة المرور الحالية غير صحيحة.",
    "Password must be at least 8 characters": "كلمة المرور يجب ألا تقل عن 8 أحرف.",
    "Username is taken": "اسم المستخدم مستخدم بالفعل.",
    "Username may contain letters, digits, _ and . only": "اسم المستخدم يقبل الحروف الإنجليزية والأرقام و _ و . فقط.",
    "An account already exists for this email address": "يوجد حساب بهذا البريد الإلكتروني بالفعل.",
    "Temporary or disposable email addresses can't be used. Please use your real email address.": "لا يمكن استخدام بريد مؤقت. استخدم بريدك الحقيقي.",
    "Incorrect code": "الرمز غير صحيح.",
    "Enter the 6-digit code": "أدخل الرمز المكوّن من 6 أرقام.",
    "The code has expired. Request a new one.": "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.",
    "Too many attempts. Request a new code.": "محاولات كثيرة. اطلب رمزًا جديدًا.",
    "Your account is already verified": "حسابك مؤكَّد بالفعل.",
    "Cannot verify a suspended account": "لا يمكن توثيق حساب موقوف.",
    "Google sign-in could not be verified. Please try again.": "تعذّر التحقق من الدخول بـ Google. حاول مرة أخرى.",
    "Your Google sign-in expired. Please continue with Google again.": "انتهت جلسة Google. تابع بـ Google مرة أخرى.",
    "This Google account is already registered. Sign in instead.": "حساب Google هذا مسجّل بالفعل. سجّل الدخول بدلًا من ذلك.",
    "This Google account is linked to another TilawaSpace account": "حساب Google هذا مربوط بحساب آخر على تلاوة سبيس.",
    "This email is already registered. Sign in with your password, then link Google from Settings.": "هذا البريد مسجّل بالفعل. سجّل الدخول بكلمة المرور ثم اربط Google من الإعدادات.",
    "Set a password first so you can still sign in after unlinking Google": "أنشئ كلمة مرور أولًا حتى تستطيع الدخول بعد فك ربط Google.",
    "No account uses this email. Check it, or create a new account.": "لا يوجد حساب بهذا البريد الإلكتروني. تأكد منه أو أنشئ حسابًا جديدًا.",
    "Type your username to confirm": "اكتب اسم المستخدم للتأكيد.",
    "You are the only admin. Make another member an admin before deleting this account.": "أنت المشرف الوحيد. اجعل عضوًا آخر مشرفًا قبل حذف الحساب.",
    // Kids
    "Wrong PIN": "الرقم السري غير صحيح.",
    "No PIN set": "لم يُعيَّن رقم سري بعد.",
    "PIN must be 4–6 digits": "الرقم السري من 4 إلى 6 أرقام.",
    "The PIN must be 4 digits": "الرقم السري 4 أرقام.",
    "Enter the current PIN (or your account password)": "أدخل الرقم السري الحالي (أو كلمة مرور حسابك).",
    "Enter the current PIN (or confirm with Google)": "أدخل الرقم السري الحالي (أو أكّد بحساب Google).",
    "Too many wrong attempts. Try again in 15 minutes, or sign in again with your password.": "محاولات خاطئة كثيرة. حاول بعد 15 دقيقة أو سجّل الدخول من جديد.",
    "Enter the child's first name": "اكتب اسم الطفل.",
    "Enter a valid age": "أدخل عمرًا صحيحًا.",
    "Choose an existing child or add a new one": "اختر طفلًا موجودًا أو أضف طفلًا جديدًا.",
    "This child is already linked with this teacher": "هذا الطفل مرتبط بهذا المعلم بالفعل.",
    // Social
    "Cannot follow this user": "لا يمكن متابعة هذا المستخدم.",
    "You cannot follow yourself": "لا يمكنك متابعة نفسك.",
    "You cannot block yourself": "لا يمكنك حظر نفسك.",
    "You cannot report yourself": "لا يمكنك الإبلاغ عن نفسك.",
    "You can only see your own followers and following": "يمكنك رؤية متابعيك ومن تتابعهم فقط.",
    "You can only delete your own messages": "يمكنك حذف رسائلك فقط.",
    "A message needs text or an attachment": "اكتب رسالة أو أرفق ملفًا.",
    "Message is too short": "الرسالة قصيرة جدًا.",
    "A post needs text or media": "اكتب نصًا أو أضف وسائط للمنشور.",
    "A recitation needs an audio or video file": "التلاوة تحتاج ملفًا صوتيًا أو فيديو.",
    "Select the surah you recited": "اختر السورة التي تلوتها.",
    "Ayah is outside the recited range": "الآية خارج نطاق التلاوة.",
    "Media must be a file you uploaded": "يجب أن تكون الوسائط ملفًا رفعته أنت.",
    "mediaKind is required with mediaUrl": "نوع الملف مطلوب.",
    "Parent comment not found on this post": "التعليق الأصلي غير موجود.",
    "Links must start with https://": "الروابط يجب أن تبدأ بـ https://",
    "Add at least one username": "أضف اسم مستخدم واحدًا على الأقل.",
    "Please give a reason": "اكتب السبب من فضلك.",
    "Please explain the reason for rejection": "اكتب سبب الرفض من فضلك.",
    "This report has already been handled": "تمت معالجة هذا البلاغ بالفعل.",
    // Uploads
    "No file uploaded (field name: file)": "لم يُرفع أي ملف.",
    "Unsupported file type. Upload audio, video or an image (JPG, PNG, WEBP, GIF).": "نوع الملف غير مدعوم. ارفع صوتًا أو فيديو أو صورة (JPG, PNG, WEBP, GIF).",
    "This file's content is not a supported audio, video or image format.": "محتوى الملف ليس صوتًا أو فيديو أو صورة مدعومة.",
    // Reviews & evaluations
    "Evaluations are not enabled for this post": "التقييم غير مفعّل لهذا المنشور.",
    "You cannot evaluate your own recitation": "لا يمكنك تقييم تلاوتك.",
    "Only teachers or verified members can review recitations": "تقييم التلاوات للمعلمين والأعضاء الموثَّقين فقط.",
    "Only teachers and institutions can be reviewed": "التقييم متاح للمعلمين والمؤسسات فقط.",
    "You cannot review yourself": "لا يمكنك تقييم نفسك.",
    "New accounts can leave reviews after 24 hours": "يمكن للحسابات الجديدة التقييم بعد 24 ساعة.",
    "You have already rated this review": "قيّمت هذه المراجعة بالفعل.",
    "You cannot request a review from yourself": "لا يمكنك طلب مراجعة من نفسك.",
    "You cannot review your own request": "لا يمكنك مراجعة طلبك.",
    "You cannot continue this review": "لا يمكنك متابعة هذه المراجعة.",
    "This reviewer does not offer that service": "هذا المراجع لا يقدّم هذه الخدمة.",
    "This reviewer is not available right now": "هذا المراجع غير متاح الآن.",
    "This reviewer is fully booked at the moment. Please try later or choose another reviewer.": "هذا المراجع مشغول بالكامل حاليًا. حاول لاحقًا أو اختر مراجعًا آخر.",
    "This reviewer only reviews brothers' recitations": "هذا المراجع يراجع تلاوات الإخوة فقط.",
    "This reviewer only reviews sisters' recitations": "هذه المراجِعة تراجع تلاوات الأخوات فقط.",
    "You already have an open request with this reviewer": "لديك طلب مفتوح مع هذا المراجع بالفعل.",
    "You have reached your limit of open reviews. Complete some first or raise your limit.": "وصلت للحد الأقصى من المراجعات المفتوحة. أنهِ بعضها أو ارفع الحد.",
    "Choose at least one service before becoming available": "اختر خدمة واحدة على الأقل قبل أن تصبح متاحًا.",
    "Explain what to improve in the new recording": "اشرح ما يجب تحسينه في التسجيل الجديد.",
    "Write feedback or record an audio comment": "اكتب ملاحظاتك أو سجّل تعليقًا صوتيًا.",
    "That post is not this recording": "هذا المنشور ليس هذا التسجيل.",
    "Please describe yourself in at least 20 characters": "اكتب نبذة عنك لا تقل عن 20 حرفًا.",
    "You already have a request under review": "لديك طلب قيد المراجعة بالفعل.",
    "This request has already been reviewed": "تمت مراجعة هذا الطلب بالفعل.",
    "Only pending requests can be declined": "يمكن رفض الطلبات المعلّقة فقط.",
    "Institution accounts must request institution verification": "حسابات المؤسسات تطلب توثيق المؤسسة.",
    "Only institution accounts can request institution verification": "توثيق المؤسسة متاح لحسابات المؤسسات فقط.",
    "Only institutional accounts have an institution profile": "ملف المؤسسة متاح لحسابات المؤسسات فقط.",
    "Only teachers and institutions can publish opportunities": "نشر الفرص للمعلمين والمؤسسات فقط.",
    "priceMax must be ≥ priceMin": "أعلى سعر يجب أن يكون أكبر من أو يساوي أقل سعر.",
    // Workspace
    "Create your teacher profile first": "أنشئ ملف المعلم أولًا.",
    "Upgrade to a teacher profile to use the workspace": "حوّل حسابك إلى معلم لاستخدام مساحة العمل.",
    "You cannot add yourself as a student": "لا يمكنك إضافة نفسك كطالب.",
    "This member is already your student or has a pending invitation": "هذا العضو طالبك بالفعل أو لديه دعوة معلّقة.",
    "Invite either the student's own account or their parent, not both": "ادعُ حساب الطالب أو ولي أمره، وليس الاثنين.",
    "Invite a personal (parent) account": "ادعُ حسابًا شخصيًا (ولي أمر).",
    "You cannot invite yourself as the parent": "لا يمكنك دعوة نفسك كولي أمر.",
    "The student cannot be their own parent": "لا يمكن أن يكون الطالب ولي أمر نفسه.",
    "A parent is already following this student. Remove them first.": "يوجد ولي أمر يتابع هذا الطالب. أزله أولًا.",
    "A member must accept the invitation themselves": "يجب أن يقبل العضو الدعوة بنفسه.",
    "Only active students can be selected": "يمكن اختيار الطلاب النشطين فقط.",
    "This student is no longer active": "هذا الطالب لم يعد نشطًا.",
    "Unknown student in attendance": "طالب غير معروف في الحضور.",
    "studentName is required for an offline student": "اكتب اسم الطالب.",
    "Assign a lesson to a group or a student, not both": "أسند الدرس لمجموعة أو لطالب، وليس الاثنين.",
    "Score cannot exceed total": "الدرجة لا يمكن أن تتجاوز الدرجة الكلية.",
    "No members match this audience": "لا يوجد أعضاء مطابقون لهذا الجمهور.",
    // Competitions
    "Choose at least one surah": "اختر سورة واحدة على الأقل.",
    "Choose at least one juz'": "اختر جزءًا واحدًا على الأقل.",
    "Add the city of the competition": "أضف مدينة المسابقة.",
    "Add the place of the competition": "أضف مكان المسابقة.",
    "All places are taken": "اكتمل العدد.",
    "Each person can appear once": "يظهر كل شخص مرة واحدة فقط.",
    "Edit the competition itself": "عدّل المسابقة نفسها.",
    "Only followers of the organizer can join": "المشاركة متاحة لمتابعي المنظّم فقط.",
    "Only participants can be removed": "يمكن إزالة المشاركين فقط.",
    "Only the organizer can do this": "هذا متاح للمنظّم فقط.",
    "Results can be published once the competition has started": "تُنشر النتائج بعد بدء المسابقة.",
    "The competition has already started": "بدأت المسابقة بالفعل.",
    "This competition has already started": "بدأت هذه المسابقة بالفعل.",
    "The competition must start at least an hour from now": "يجب أن تبدأ المسابقة بعد ساعة على الأقل من الآن.",
    "The join deadline has already passed": "انتهى موعد التسجيل.",
    "The join deadline has passed": "انتهى موعد التسجيل.",
    "The join deadline must be before the competition starts": "موعد التسجيل يجب أن يكون قبل بدء المسابقة.",
    "The limit is below the number of approved participants": "الحد أقل من عدد المشاركين المقبولين.",
    "The minimum age is above the maximum age": "أقل عمر أكبر من أعلى عمر.",
    "The new date has already passed": "التاريخ الجديد مضى بالفعل.",
    "The organizer did not accept your participation": "لم يقبل المنظّم مشاركتك.",
    "This competition can no longer be edited": "لم يعد بالإمكان تعديل هذه المسابقة.",
    "This competition is already closed": "هذه المسابقة مغلقة بالفعل.",
    "This competition is closed": "هذه المسابقة مغلقة.",
    "This competition was cancelled": "أُلغيت هذه المسابقة.",
    "This person withdrew": "انسحب هذا الشخص.",
    "Winners must be approved participants": "الفائزون يجب أن يكونوا من المشاركين المقبولين.",
    "You are already taking part": "أنت مشارك بالفعل.",
    "You are not taking part": "أنت غير مشارك.",
    "You can't join this competition": "لا يمكنك الانضمام لهذه المسابقة.",
    "You organize this competition": "أنت منظّم هذه المسابقة.",
    "Your request is waiting for the organizer": "طلبك بانتظار موافقة المنظّم.",
    "Schedule at most 90 days ahead": "الجدولة حتى 90 يومًا كحد أقصى.",
    "Only scheduled campaigns can be cancelled": "يمكن إلغاء الحملات المجدولة فقط.",
    "Fill both the English title and body, or neither": "املأ العنوان والنص بالإنجليزية معًا أو اتركهما فارغين.",
    // Admin
    "Only admins can change roles": "تغيير الأدوار للمشرفين فقط.",
    "The platform must keep at least one admin": "يجب أن يبقى مشرف واحد على الأقل.",
    "Unban the account before giving it a staff role": "ارفع الحظر عن الحساب قبل منحه دورًا إداريًا.",
    "You cannot change your own role": "لا يمكنك تغيير دورك.",
    "You cannot moderate an account with an equal or higher role": "لا يمكنك إدارة حساب بدور مساوٍ أو أعلى.",
    "You cannot perform this action on your own account": "لا يمكنك تنفيذ هذا على حسابك.",
    // Downloads
    "Reload the page and try again.": "أعد تحميل الصفحة وحاول مرة أخرى.",
    "Please wait for the countdown.": "انتظر انتهاء العدّ التنازلي.",
    "reCAPTCHA check failed.": "فشل التحقق من reCAPTCHA. حاول مرة أخرى.",
    "The app is not available right now.": "التطبيق غير متاح حاليًا.",
};
const NOUN_AR = {
    Adhan: "الأذان", Certificate: "الشهادة", Child: "الطفل", City: "المدينة", Comment: "التعليق", Competition: "المسابقة",
    Content: "المحتوى", Conversation: "المحادثة", Country: "الدولة", Device: "الجهاز", Enrollment: "التسجيل", Group: "المجموعة",
    Invitation: "الدعوة", Lesson: "الدرس", Member: "العضو", Message: "الرسالة", Opportunity: "الفرصة", Participant: "المشارك",
    Post: "المنشور", Report: "البلاغ", "Reported item": "العنصر المُبلَّغ عنه", Request: "الطلب", Resource: "العنصر",
    Reviewer: "المراجع", Student: "الطالب", Surah: "السورة", User: "المستخدم", "Verification request": "طلب التوثيق",
};
const PATTERNS = [
    [/^Route \S+ \S+ not found$/, () => "الصفحة المطلوبة غير موجودة."],
    [/^(.+) not found$/, (m) => `${NOUN_AR[m[1]] ?? "العنصر"} غير موجود أو حُذف.`],
    [/^Please wait (\d+) seconds before requesting a new code$/, (m) => `انتظر ${m[1]} ثانية قبل طلب رمز جديد.`],
    [/^File too large\. Maximum for (\w+) is (\d+) MB\.$/, (m) => `الملف كبير جدًا. الحد الأقصى ${m[2]} ميجابايت.`],
    [/^You can add up to (\d+) children$/, (m) => `يمكنك إضافة ${m[1]} أطفال كحد أقصى.`],
    [/^You can have up to (\d+) open requests at a time$/, (m) => `يمكنك فتح ${m[1]} طلبات كحد أقصى في نفس الوقت.`],
    [/^You can keep up to (\d+) recordings\. Delete one first\.$/, (m) => `يمكنك الاحتفاظ بـ ${m[1]} تسجيلات كحد أقصى. احذف واحدًا أولًا.`],
    [/^A recording can be redone at most (\d+) times/, (m) => `يمكن إعادة التسجيل ${m[1]} مرات كحد أقصى — أرسل ملاحظاتك.`],
    [/^This competition is for ages /, () => "هذه المسابقة لفئة عمرية أخرى."],
    [/^This request is \w+ — the action is no longer possible$/, () => "لم يعد هذا الإجراء ممكنًا لهذا الطلب."],
    [/^Expected .+ media$/, () => "نوع الملف غير مناسب."],
    [/^Missing: (.+)$/, () => "بعض الحقول المطلوبة فارغة."],
    [/^Upload failed/, () => "فشل رفع الملف. حاول مرة أخرى."],
];
/** Default zod issue messages → Arabic by issue code. */
function zodIssueAr(issue) {
    const own = AR[issue.message];
    if (own)
        return own;
    switch (issue.code) {
        case "too_small": return "القيمة المُدخلة قصيرة أو صغيرة جدًا.";
        case "too_big": return "القيمة المُدخلة طويلة أو كبيرة جدًا.";
        case "invalid_format":
        case "invalid_string": return issue.format === "email" ? "البريد الإلكتروني غير صحيح." : issue.format === "url" ? "الرابط غير صحيح." : "الصيغة غير صحيحة.";
        case "invalid_type": return "حقل مطلوب ناقص أو غير صحيح.";
        case "invalid_value":
        case "invalid_enum_value": return "اختر قيمة من القائمة.";
        case "invalid_date": return "التاريخ غير صحيح.";
        default: return translate(issue.message);
    }
}
export function translate(message) {
    const exact = AR[message];
    if (exact)
        return exact;
    for (const [re, fn] of PATTERNS) {
        const m = message.match(re);
        if (m)
            return fn(m);
    }
    return message;
}
export function wantsArabic(req) {
    const x = String(req.headers["x-lang"] ?? "").toLowerCase();
    if (x)
        return x.startsWith("ar");
    const al = String(req.headers["accept-language"] ?? "").toLowerCase();
    return al.startsWith("ar");
}
export const localizeErrors = (req, res, next) => {
    if (!wantsArabic(req))
        return next();
    const json = res.json.bind(res);
    res.json = (body) => {
        const b = body;
        if (res.statusCode >= 400 && b && typeof b === "object" && b.error && typeof b.error.message === "string") {
            const issues = b.error.issues?.map((i) => ({ ...i, message: zodIssueAr(i) }));
            const message = issues?.length ? [...new Set(issues.map((i) => i.message))].join(" · ") : translate(b.error.message);
            return json({ ...b, error: { ...b.error, message, ...(issues ? { issues } : {}) } });
        }
        return json(body);
    };
    next();
};
//# sourceMappingURL=error-i18n.js.map