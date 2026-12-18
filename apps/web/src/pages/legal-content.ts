/**
 * Privacy Policy & Terms of Use content (Arabic + English).
 * NOTE: drafted as a starting point for a non-profit community platform — have it reviewed
 * by a qualified lawyer for the jurisdictions you operate in before the public launch.
 */
export interface LegalSection { h: string; p: string[] }
export interface LegalDoc { title: string; intro: string; sections: LegalSection[] }

export const LAST_UPDATED = "2026-12-18";

export const TERMS: Record<"ar" | "en", LegalDoc> = {
  ar: {
    title: "شروط الاستخدام",
    intro:
      "مرحبًا بك في مجتمع تلاوة (TilawaSpace). باستخدامك للمنصة فإنك توافق على هذه الشروط. يُرجى قراءتها بعناية، وإن لم توافق عليها فلا تستخدم المنصة.",
    sections: [
      {
        h: "١. طبيعة المنصة",
        p: [
          "مجتمع تلاوة منصة مجتمعية تهدف إلى خدمة أهل القرآن: مشاركة التلاوات والتعلّم والتعليم والتواصل.",
          "لا تبيع المنصة بيانات المستخدمين، ولا تأخذ أي عمولة على التعاملات بين الأعضاء. قد تُضاف مستقبلًا مزايا أو خدمات اختيارية مدفوعة، وسيُعلن عنها بوضوح مع شروطها قبل تفعيلها، ولن يُحصَّل أي مبلغ دون موافقتك.",
        ],
      },
      {
        h: "٢. إخلاء المسؤولية عن الأموال والمدفوعات والتبرعات",
        p: [
          "المنصة ليست طرفًا في أي تعامل مالي بين المستخدمين، ولا تستقبل أو تحوّل أو تحتفظ بأي أموال، ولا توفّر أي وسيلة دفع.",
          "أي اتفاق على دروس مدفوعة أو أجور تعليم أو اشتراكات في حلقات أو دورات يتم مباشرة بين الطالب (أو ولي أمره) والمعلم أو المؤسسة، وعلى مسؤوليتهم الكاملة. المنصة غير مسؤولة عن أي تحويلات مالية أو مدفوعات أو استرداد أو خلافات تنشأ عنها.",
          "المنصة غير مسؤولة عن أي منشورات أو رسائل تطلب تبرعات أو مساعدات مالية أو تدعو إليها، ولا تتحقق منها ولا تضمن صحتها أو جهة صرفها. يُرجى تحرّي الدقة والتثبّت التام قبل إرسال أي مبلغ لأي جهة، والتعامل فقط مع الجهات الرسمية الموثوقة.",
          "إن اشتبهت في احتيال أو طلب مالي مريب فلا تتجاوب معه، وأبلغ عنه فورًا من زر «إبلاغ» أو من صفحة «تواصل معنا».",
        ],
      },
      {
        h: "٣. الحساب",
        p: [
          "يجب أن تكون المعلومات التي تقدمها صحيحة، وأن تؤكد بريدك الإلكتروني، وأن تحافظ على سرية كلمة المرور. أنت مسؤول عن كل ما يتم من خلال حسابك.",
          "إذا كان عمرك أقل من ١٣ سنة (أو السن القانوني في بلدك) فلا يجوز لك التسجيل إلا بإشراف وموافقة ولي الأمر.",
        ],
      },
      {
        h: "٤. المحتوى وقواعد المجتمع",
        p: [
          "يجب أن يكون المحتوى بنّاءً ومتعلقًا بالقرآن الكريم وتعلّمه وتعليمه فقط. أي محتوى غير مناسب سيتم حذفه وحظر الحساب.",
          "يُمنع: الإساءة أو التنمّر أو السخرية من المبتدئين، والمحتوى غير اللائق، ونشر نص قرآني محرّف أو معلومات خاطئة عمدًا، والرسائل المزعجة والإعلانات التجارية، وانتحال الشخصية، والحسابات المزيفة، والتقييمات أو المراجعات المزيفة، وأي محتوى يعرّض الأطفال للخطر.",
          "التقييمات على التلاوات يجب أن تكون نصيحة صادقة ولطيفة، لا منافسة أو تجريحًا.",
          "تحتفظ المنصة بحق إخفاء أي محتوى أو إيقاف أي حساب يخالف هذه القواعد دون إشعار مسبق.",
        ],
      },
      {
        h: "٥. المعلمون والمؤسسات",
        p: [
          "المعلمون والمؤسسات على المنصة مستقلّون تمامًا، وهم وحدهم المسؤولون عن خدماتهم ومعلوماتهم وأسعارهم وسلوكهم.",
          "علامة «موثّق» تعني أن المنصة راجعت بعض المعلومات المقدمة، ولا تعني ضمانًا لجودة التعليم أو اعتمادًا شرعيًا. ننصح أولياء الأمور بالتثبّت بأنفسهم، وبالإشراف على تواصل أبنائهم.",
          "الشهادات التي تصدر عبر المنصة صادرة عن المعلم أو المؤسسة المذكورة فيها، والمنصة توفّر البنية التقنية فقط ولا تعتمد المؤهلات الشرعية بشكل مستقل.",
        ],
      },
      {
        h: "٦. ملكية المحتوى",
        p: [
          "تبقى ملكية ما تنشره لك، وتمنح المنصة إذنًا غير حصري ومجاني لعرضه وتخزينه ضمن الخدمة. لا تنشر إلا ما تملك حق نشره.",
          "روابط قراءة المصحف تنقلك إلى مصادر خارجية موثوقة، والمنصة غير مسؤولة عن محتوى المواقع الخارجية.",
        ],
      },
      {
        h: "٧. حدود المسؤولية",
        p: [
          "تُقدَّم المنصة «كما هي» دون أي ضمانات. لا تتحمل المنصة ولا القائمون عليها مسؤولية أي ضرر مباشر أو غير مباشر ينتج عن استخدام المنصة، أو عن تعاملات المستخدمين فيما بينهم، أو عن محتوى ينشره المستخدمون.",
        ],
      },
      {
        h: "٨. التعديلات والتواصل",
        p: [
          "قد نحدّث هذه الشروط من وقت لآخر، ويعني استمرارك في استخدام المنصة موافقتك على النسخة المحدّثة.",
          "لأي استفسار تواصل معنا من صفحة «تواصل معنا».",
        ],
      },
    ],
  },
  en: {
    title: "Terms of Use",
    intro:
      "Welcome to TilawaSpace. By using the platform you agree to these terms. Please read them carefully; if you do not agree, please do not use the platform.",
    sections: [
      {
        h: "1. What TilawaSpace is",
        p: [
          "TilawaSpace is a community platform serving the people of the Quran: sharing recitations, learning, teaching and connecting.",
          "TilawaSpace does not sell user data and takes no commission on dealings between members. Optional paid features or services may be added in the future; they will be clearly announced with their terms before they go live, and you will never be charged without your consent.",
        ],
      },
      {
        h: "2. Disclaimer: money, payments and donations",
        p: [
          "TilawaSpace is not a party to any financial dealing between users. It does not receive, transfer or hold any money and provides no payment method.",
          "Any agreement on paid lessons, tuition fees or course subscriptions is made directly between the student (or parent) and the teacher or institution, entirely at their own responsibility. The platform is not responsible for any money transfers, payments, refunds or disputes arising from them.",
          "The platform is not responsible for any posts or messages requesting or promoting donations or financial help; it does not verify them or guarantee their authenticity or how funds are used. Please verify carefully before sending money to anyone, and deal only with official, trusted organisations.",
          "If you suspect fraud or a suspicious request for money, do not respond — report it immediately using the “Report” button or the Contact us page.",
        ],
      },
      {
        h: "3. Your account",
        p: [
          "The information you provide must be accurate, you must verify your email, and you must keep your password secret. You are responsible for all activity on your account.",
          "If you are under 13 (or the minimum age in your country) you may only use the platform with the supervision and consent of a parent or guardian.",
        ],
      },
      {
        h: "4. Content and community rules",
        p: [
          "Content must be constructive and relate only to the Holy Quran and its learning and teaching. Any inappropriate content will be removed and the account banned.",
          "Not allowed: abuse, bullying or mocking beginners; inappropriate content; deliberately altered Quran text or misinformation; spam and commercial advertising; impersonation; fake accounts; fake ratings or reviews; and anything that puts children at risk.",
          "Recitation evaluations must be sincere, gentle advice — not competition or hurtful criticism.",
          "We may hide content or suspend accounts that break these rules without prior notice.",
        ],
      },
      {
        h: "5. Teachers and institutions",
        p: [
          "Teachers and institutions on the platform are fully independent and solely responsible for their services, information, prices and conduct.",
          "A “Verified” badge means we reviewed some of the information provided; it is not a guarantee of teaching quality or a religious accreditation. Parents should make their own checks and supervise their children's communication.",
          "Certificates issued through the platform are issued by the teacher or institution named on them. TilawaSpace provides the technical infrastructure only and does not independently certify religious qualifications.",
        ],
      },
      {
        h: "6. Ownership of content",
        p: [
          "You keep ownership of what you post and grant TilawaSpace a free, non-exclusive permission to display and store it as part of the service. Only post content you have the right to share.",
          "Links for reading the mushaf take you to trusted external sources; we are not responsible for the content of external websites.",
        ],
      },
      {
        h: "7. Limitation of liability",
        p: [
          "The platform is provided “as is”, without warranties of any kind. TilawaSpace and its volunteers are not liable for any direct or indirect damage resulting from use of the platform, from dealings between users, or from content posted by users.",
        ],
      },
      {
        h: "8. Changes and contact",
        p: [
          "We may update these terms from time to time; continuing to use the platform means you accept the updated version.",
          "For any question, please reach us through the Contact us page.",
        ],
      },
    ],
  },
};

/** The privacy policy in Arabic, English and Simplified Chinese (AppGallery: the Chinese mainland). */
export const PRIVACY: Record<"ar" | "en" | "zh", LegalDoc> = {
  ar: {
    title: "سياسة الخصوصية",
    intro:
      "خصوصيتك أمانة. توضّح هذه السياسة البيانات التي نجمعها وكيف نستخدمها. باختصار: نجمع أقل قدر ممكن، ولا نبيع بياناتك، ولا نعرض إعلانات، ولا نتتبعك لأغراض تسويقية.",
    sections: [
      {
        h: "مَن نحن",
        p: [
          "هذه سياسة الخصوصية الخاصة بتطبيق وموقع «مجتمع تلاوة» (TilawaSpace) — tilawaspace.com.",
          "نحن «مجتمع تلاوة» (TilawaSpace)، والمسؤول عن معالجة بياناتك هو TilawaSpace. اسم المطوّر المسجَّل في متاجر التطبيقات: Mahmoud Waked Elsayed Ahmed (جمهورية مصر العربية).",
          "للتواصل بشأن خصوصيتك أو لطلب نسخة من بياناتك أو حذفها: صفحة «تواصل معنا» على tilawaspace.com/contact، أو من داخل التطبيق.",
        ],
      },
      {
        h: "١. البيانات التي نجمعها",
        p: [
          "بيانات الحساب: الاسم الظاهر، اسم المستخدم، البريد الإلكتروني، كلمة المرور (مشفّرة ولا يمكننا قراءتها)، ونوع الحساب.",
          "بيانات الملف الشخصي التي تختار إضافتها: الصورة، النبذة، الدولة/المنطقة والمدينة، اللغات، الجنس، ومعلومات التواصل والتدريس.",
          "المحتوى: التلاوات والمنشورات والتعليقات والتقييمات والمراجعات والملفات التي ترفعها.",
          "سجلات مساحة المعلم: بيانات الطلاب والحضور والتقييمات والتقدّم والشهادات التي يسجّلها المعلم.",
          "بيانات تقنية محدودة لازمة لتشغيل الخدمة وحمايتها (مثل سجلات الخادم المؤقتة)، ورسائل «تواصل معنا».",
          "إحصاءات زيارات مجهولة الهوية: نحسب عدد الزوار يوميًا عبر رمز مشفّر يتغير كل يوم ولا يمكن عكسه، دون ملفات تعريف ارتباط ودون تخزين عنوان IP.",
          "تحليلات الاستخدام (Google Analytics لـ Firebase): نقيس الصفحات المزارة والأحداث العامة (مثل إنشاء منشور أو إكمال لعبة) لتحسين المنصة. نربطها برقم داخلي لحسابك فقط، ولا نرسل اسمك أو بريدك أو محتوى رسائلك.",
          "تسجيل الدخول بـ Google (اختياري): نستلم من Google اسمك وبريدك الإلكتروني وتأكيد صحته فقط، ولا نصل إلى أي بيانات أخرى في حسابك.",
          "الإشعارات الفورية (اختيارية): عند تفعيلها نحفظ معرّف جهازك الذي تصدره Firebase Cloud Messaging (أو Huawei Push Kit) لإرسال الإشعارات إليه، ويُحذف عند إيقافها أو تسجيل الخروج.",
        ],
      },
      {
        h: "٢. كيف نستخدم البيانات",
        p: [
          "لتشغيل المنصة وعرض المحتوى، وإرسال الإشعارات ورموز التحقق، ومكافحة الإساءة والاحتيال والرسائل المزعجة، والرد على رسائلك، وتحسين الخدمة.",
          "لا نستخدم بياناتك للإعلانات، ولا نبيعها ولا نؤجرها لأي جهة.",
        ],
      },
      {
        h: "٣. ما الذي يراه الآخرون",
        p: [
          "ملفك العام ومنشوراتك العامة مرئية للجميع. يمكنك جعل حسابك خاصًا أو قصر منشوراتك على المتابعين.",
          "بريدك الإلكتروني لا يظهر لأحد. معلومات التواصل لا تظهر إلا إذا فعّلت خيار إظهارها.",
          "ملاحظات المعلم الخاصة عن الطالب لا تظهر إلا للمعلم. التقارير الشهرية تظهر للطالب المرتبط بحسابه ولمعلمه فقط.",
        ],
      },
      {
        h: "٤. الأطفال",
        p: [
          "إذا كان المستخدم دون ١٣ سنة فيجب أن يكون التسجيل والاستخدام بإشراف ولي الأمر وموافقته. يمكن لولي الأمر طلب حذف بيانات طفله في أي وقت من صفحة «تواصل معنا».",
          "قسم «أطفالي»: الطفل ملف يديره ولي الأمر من حسابه، بلا حساب مستقل ولا ملف عام ولا رسائل. نخزّن الاسم الأول وسنة الميلاد (اختياريًا) ونتائج الألعاب وقائمة السور فقط، ويراها ولي الأمر وحده. يمكنه حذف ملف الطفل وبياناته في أي وقت من صفحة الطفل.",
        ],
      },
      {
        h: "٥. مشاركة البيانات",
        p: [
          "لا نشارك بياناتك إلا مع مزوّدي الخدمة الضروريين لتشغيل المنصة (مثل الاستضافة وإرسال البريد)، وبالقدر اللازم فقط، أو إذا ألزمنا القانون بذلك.",
        ],
      },
      {
        h: "٦. الحماية والاحتفاظ والحذف",
        p: [
          "نستخدم اتصالًا مشفّرًا وتشفيرًا لكلمات المرور وصلاحيات صارمة للوصول إلى بيانات الطلاب. يتم فحص كل ملف مرفوع للتأكد من نوعه الحقيقي، ولا يمكن إرفاق ملف إلا بواسطة صاحبه.",
          "نحتفظ ببياناتك ما دام حسابك قائمًا. يمكنك طلب نسخة من بياناتك أو حذف حسابك وبياناتك عبر صفحة «تواصل معنا».",
        ],
      },
      {
        h: "٧. ملفات تعريف الارتباط والتخزين المحلي",
        p: [
          "نستخدم التخزين المحلي في متصفحك لحفظ تسجيل الدخول وتفضيلاتك (مثل اللغة والمدينة). تستخدم Google Analytics لـ Firebase ملفات تعريف ارتباط ومعرّفات تحليلية لقياس الاستخدام فقط، ولا نستخدم أي ملفات تتبع إعلانية ولا نشارك البيانات لأغراض إعلانية. يمكنك حظر ملفات تعريف الارتباط التحليلية من إعدادات متصفحك، ويستمر الموقع في العمل بشكل طبيعي.",
        ],
      },
      {
        h: "٨. التعديلات والتواصل",
        p: ["قد نحدّث هذه السياسة، وسننشر النسخة المحدّثة هنا. لأي استفسار عن خصوصيتك تواصل معنا من صفحة «تواصل معنا»."],
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    intro:
      "Your privacy is a trust (amanah). This policy explains what data we collect and how we use it. In short: we collect as little as possible, we never sell your data, we show no ads and we do not track you for marketing.",
    sections: [
      {
        h: "Who we are",
        p: [
          "This is the privacy policy of the TilawaSpace app and website (مجتمع تلاوة) — tilawaspace.com.",
          "We are TilawaSpace, and TilawaSpace is responsible for your data. Developer name as registered in the app stores: Mahmoud Waked Elsayed Ahmed (Egypt).",
          "To ask about your privacy, or to get a copy of your data or have it deleted: the Contact us page at tilawaspace.com/contact, or inside the app.",
        ],
      },
      {
        h: "1. Data we collect",
        p: [
          "Account data: display name, username, email, password (hashed — we cannot read it) and account type.",
          "Profile data you choose to add: photo, bio, country/region and city, languages, gender, and contact and teaching details.",
          "Content: recitations, posts, comments, evaluations, reviews and the files you upload.",
          "Teacher workspace records: student details, attendance, assessments, progress and certificates entered by a teacher.",
          "Limited technical data needed to run and protect the service (such as temporary server logs), and Contact us messages.",
          "Anonymous visit statistics: we count daily visitors using a one-way hashed token that changes every day — no cookies, and IP addresses are not stored.",
          "Usage analytics (Google Analytics for Firebase): we measure page views and general events (such as creating a post or finishing a game) to improve the platform. They are linked only to an internal account number — never your name, email or message content.",
          "Sign in with Google (optional): we receive only your name, email address and whether Google verified it. We cannot access anything else in your Google account.",
          "Push notifications (optional): when you turn them on we store your device's token issued by Firebase Cloud Messaging (or Huawei Push Kit) to deliver notifications. It is deleted when you turn them off or sign out.",
        ],
      },
      {
        h: "2. How we use data",
        p: [
          "To operate the platform and show content, send notifications and verification codes, fight abuse, fraud and spam, answer your messages, and improve the service.",
          "We never use your data for advertising, and we never sell or rent it to anyone.",
        ],
      },
      {
        h: "3. What others can see",
        p: [
          "Your public profile and public posts are visible to everyone. You can make your account private or limit posts to followers.",
          "Your email address is never shown. Contact details are shown only if you turn that option on.",
          "A teacher's private notes about a student are visible to that teacher only. Monthly reports are visible only to the linked student and their teacher.",
        ],
      },
      {
        h: "4. Children",
        p: [
          "Users under 13 must register and use the platform with a parent's or guardian's supervision and consent. A parent may ask us to delete their child's data at any time via the Contact us page.",
          "“My children”: a child is a profile managed from the parent's account — no separate login, public profile or messages. We store only a first name, optional birth year, game results and the surah checklist, visible to the parent alone, who can delete the child's profile and data at any time from the child's page.",
        ],
      },
      {
        h: "5. Sharing",
        p: [
          "We share data only with service providers needed to run the platform (such as hosting and email delivery), only as much as necessary, or when required by law.",
        ],
      },
      {
        h: "6. Security, retention and deletion",
        p: [
          "We use encrypted connections, password hashing and strict access controls on student records. Every uploaded file is checked for its real type, and files can only be attached by the person who uploaded them.",
          "We keep your data while your account exists. You can request a copy of your data or deletion of your account and data via the Contact us page.",
        ],
      },
      {
        h: "7. Cookies and local storage",
        p: [
          "We use your browser's local storage to keep you signed in and remember preferences (such as language and city). Google Analytics for Firebase uses cookies and analytics identifiers solely to measure usage; we use no advertising trackers and share no data for advertising. You can block analytics cookies in your browser settings and the site keeps working normally.",
        ],
      },
      {
        h: "8. Changes and contact",
        p: ["We may update this policy and will publish the updated version here. For any privacy question, reach us via the Contact us page."],
      },
    ],
  },
  zh: {
    title: "隐私政策",
    intro:
      "本隐私政策适用于「TilawaSpace（مجتمع تلاوة）」应用及网站 tilawaspace.com。您的隐私对我们非常重要。简而言之：我们只收集必要的最少数据，绝不出售您的数据，不展示广告，也不会为营销目的追踪您。",
    sections: [
      {
        h: "我们是谁",
        p: [
          "应用名称：TilawaSpace（مجتمع تلاوة）。网站：tilawaspace.com。",
          "我们是 TilawaSpace（مجتمع تلاوة），由 TilawaSpace 负责处理您的个人信息。应用商店注册的开发者名称：Mahmoud Waked Elsayed Ahmed（埃及）。",
          "如对隐私有任何疑问，或需获取、更正、删除您的个人信息，请通过 tilawaspace.com/contact 的「联系我们」页面或在应用内与我们联系。",
        ],
      },
      {
        h: "1. 我们收集的信息",
        p: [
          "账户信息：显示名称、用户名、电子邮箱、密码（经哈希加密，我们无法读取）以及账户类型。",
          "您选择填写的个人资料：头像、简介、国家/地区和城市、语言、性别，以及联系方式和教学信息。",
          "内容：您上传的诵读音频、帖子、评论、评价、审阅及文件。",
          "教师工作区记录：教师录入的学生信息、出勤、评估、进度和证书。",
          "运行和保护服务所需的有限技术数据（如临时服务器日志），以及「联系我们」的留言。",
          "匿名访问统计：我们使用每天更换、不可逆的哈希标识统计每日访问量，不使用 Cookie，也不存储 IP 地址。",
          "使用分析（Firebase 的 Google Analytics）：我们统计页面浏览和一般事件（如发布帖子、完成游戏）以改进服务，仅关联内部账户编号，绝不包含您的姓名、邮箱或消息内容。",
          "Google 登录（可选）：我们仅接收您的姓名、邮箱及其是否已验证，无法访问您 Google 账户中的其他信息。",
          "推送通知（可选）：开启后，我们会保存 Firebase Cloud Messaging（或华为 Push Kit）为您的设备生成的令牌，用于发送通知；关闭通知或退出登录后即删除。",
        ],
      },
      {
        h: "2. 我们如何使用信息",
        p: [
          "用于运行平台和展示内容、发送通知和验证码、防范滥用、欺诈和垃圾信息、回复您的消息以及改进服务。",
          "我们绝不将您的数据用于广告，也绝不出售或出租给任何人。",
        ],
      },
      {
        h: "3. 他人可以看到的内容",
        p: [
          "您的公开资料和公开帖子对所有人可见。您可以将账户设为私密，或将帖子仅限关注者可见。",
          "您的电子邮箱不会向任何人显示。联系方式仅在您开启相应选项后才会显示。",
          "教师对学生的私人备注仅该教师可见；月度报告仅关联的学生本人及其教师可见。",
        ],
      },
      {
        h: "4. 儿童",
        p: [
          "未满 13 岁的用户须在父母或监护人的监督和同意下注册和使用。父母可随时通过「联系我们」要求删除其子女的数据。",
          "「我的孩子」：孩子资料由家长在自己的账户中管理，没有独立登录、公开资料或消息功能。我们仅保存名字、可选的出生年份、游戏成绩和章节清单，仅家长可见，家长可随时在孩子页面删除其资料和数据。",
        ],
      },
      {
        h: "5. 信息共享",
        p: [
          "我们仅在运行平台所必需的范围内与服务提供商（如服务器托管和邮件发送）共享数据，或在法律要求时共享。",
        ],
      },
      {
        h: "6. 安全、保存与删除",
        p: [
          "我们使用加密连接、密码哈希以及对学生记录的严格访问控制。每个上传的文件都会核验其真实类型，且只能由上传者本人附加。",
          "账户存续期间我们会保存您的数据。您可随时在应用或网站的「设置 → 安全 → 删除账户」中删除账户及其全部数据，或通过「联系我们」申请获取数据副本。",
        ],
      },
      {
        h: "7. Cookie 与本地存储",
        p: [
          "我们使用浏览器本地存储来保持登录状态并记住您的偏好（如语言和城市）。Firebase 的 Google Analytics 仅为统计使用情况而使用 Cookie 和分析标识；我们不使用任何广告追踪工具，也不为广告目的共享数据。您可以在浏览器设置中阻止分析 Cookie，网站仍可正常使用。",
        ],
      },
      {
        h: "8. 政策变更与联系方式",
        p: [
          "我们可能会更新本政策，并在此发布更新后的版本。如有任何隐私问题，请通过「联系我们」页面与我们联系。",
        ],
      },
    ],
  },
};
