# The illustration of every page (and the cover) of each story, for art.mjs, plus two questions to talk
# about after reading. Prophets, Maryam and the companions are always "light" (a robe and light for the
# head); other people are faceless; angels are never drawn (light and rays only).

def S(sky, ground="none", items=(), over=(), back=(), **kw):
    d = {"sky": sky, "ground": ground, "items": [list(i) for i in items], "over": list(over), "back": list(back)}
    d.update(kw)
    return d

L = "light"

ART = {
  "adam": {
    "cover": S("dawn", "garden", [("bigTree", 600, 640, 1.1), (L, 420, 700, 0.8), ("light", 760, 700, 0.72, "#f3e6ea")], back=["sparkles"]),
    "pages": [
      S("dawn", "hills", [("sun", 600, 330, 1.3), ("tree", 200, 640, 0.9), ("tree", 1000, 650, 1)], back=["sparkles", "rays"]),
      S("day", "none", [(L, 600, 700, 1)], back=["rays", "sparkles"]),
      S("day", "garden", [("bigTree", 600, 650, 1.2), (L, 330, 720, 0.75), (L, 870, 720, 0.7, "#f3e6ea")], back=["sparkles"]),
      S("sunset", "hills", [(L, 520, 720, 0.85), (L, 690, 720, 0.78, "#f3e6ea"), ("hands", 600, 420, 0.6)], back=["sparkles"]),
      S("dawn", "hills", [("sun", 900, 380, 1), (L, 480, 700, 0.7), (L, 610, 700, 0.64, "#f3e6ea"), ("tree", 1060, 640, 0.9), ("plant", 300, 700, 1)]),
    ],
    "q": [("لماذا رفض إبليس أن يسجد لآدم؟", "Why did Iblis refuse to bow to Adam?"), ("ماذا قال آدم وحواء بعد أن أخطآ؟", "What did Adam and Hawwa say after their mistake?")],
  },
  "nuh": {
    "cover": S("storm", "sea", [("ark", 600, 610, 1.15), ("dove", 930, 240, 0.8)], over=["rain"]),
    "pages": [
      S("day", "city", [(L, 600, 740, 0.9), ("crowd", 300, 770, 0.6), ("crowd", 920, 770, 0.6, "#5a6a7a")]),
      S("day", "hills", [(L, 420, 720, 0.8), ("tree", 900, 640, 1), ("tools", 640, 720, 1)]),
      S("sunset", "hills", [("ark", 680, 620, 0.9), (L, 260, 730, 0.7), ("crowd", 1020, 770, 0.5, "#7a4a4a")]),
      S("storm", "sea", [("ark", 600, 600, 1.1)], over=["rain"], back=["wind"]),
      S("day", "mountains", [("ark", 600, 330, 0.7), ("dove", 860, 200, 0.7)], back=["rainbow"]),
    ],
    "q": [("كم سنة دعا نوحٌ قومه؟", "For how many years did Nuh call his people?"), ("ماذا نتعلم من صبر نوح وهو يبني السفينة؟", "What does Nuh's patience while building the ark teach us?")],
  },
  "hud": {
    "cover": S("desertday", "desert", [("palace", 600, 600, 0.95), (L, 980, 720, 0.75)], back=["wind"]),
    "pages": [
      S("desertday", "desert", [("palace", 520, 600, 1), ("palm", 1030, 620, 1.1), ("palm", 120, 630, 0.9)]),
      S("desertday", "desert", [(L, 600, 730, 0.9), ("crowd", 300, 770, 0.55, "#7a5a3a"), ("crowd", 920, 770, 0.55)]),
      S("sunset", "desert", [("palace", 600, 600, 0.9), ("crowd", 600, 780, 0.7, "#6a3a3a")]),
      S("storm", "desert", [("palace", 700, 620, 0.8)], back=["wind"], over=["wind"]),
    ],
    "q": [("بماذا تكبّر قوم عاد؟", "What were the people of 'Ad proud of?"), ("كيف نشكر الله على النعم؟", "How do we thank Allah for His blessings?")],
  },
  "salih": {
    "cover": S("sunset", "valley", [("camel", 600, 690, 1.25), (L, 960, 710, 0.7)]),
    "pages": [
      S("desertday", "mountains", [("house", 300, 610, 0.7), ("house", 860, 620, 0.6), (L, 600, 720, 0.8)]),
      S("sunset", "valley", [("rock", 450, 650, 1), ("camel", 760, 700, 1.1)], back=["sparkles"]),
      S("desertday", "desert", [("well", 330, 690, 1), ("camel", 760, 700, 1), (L, 1040, 720, 0.6)]),
      S("storm", "valley", [("lightning", 300, 40, 1), ("lightning", 880, 60, 0.8), (L, 600, 740, 0.6)]),
    ],
    "q": [("ما الآية التي أخرجها الله لقوم صالح؟", "What sign did Allah bring out for the people of Salih?"), ("كيف نرفق بالحيوانات؟", "How can we be kind to animals?")],
  },
  "ibrahim-fire": {
    "cover": S("night", "desert", [("coolFire", 600, 690, 1.25), (L, 600, 700, 0.78)], back=["sparkles"]),
    "pages": [
      S("desertday", "city", [("idols", 600, 700, 1), (L, 1040, 740, 0.7)]),
      S("night", "desert", [("moon", 860, 170, 0.9), (L, 380, 720, 0.9)], back=["stars"]),
      S("indoor", "room", [("brokenIdols", 600, 720, 1)]),
      S("night", "desert", [("fire", 600, 700, 1.4), ("crowd", 200, 780, 0.5, "#4a3a3a"), ("crowd", 1000, 780, 0.5, "#4a3a3a")]),
      S("dawn", "desert", [("coolFire", 600, 690, 1.1), (L, 600, 710, 0.75), ("dove", 900, 240, 0.7)], back=["sparkles"]),
    ],
    "q": [("كيف عرف إبراهيم أن الأصنام لا تستحق العبادة؟", "How did Ibrahim know idols don't deserve worship?"), ("ماذا قال الله للنار؟", "What did Allah say to the fire?")],
  },
  "kaaba": {
    "cover": S("dawn", "valley", [("kaaba", 600, 640, 1.1), (L, 340, 700, 0.7), (L, 860, 700, 0.6)], back=["sparkles"]),
    "pages": [
      S("desertday", "valley", [(L, 540, 720, 0.75, "#f3e6ea"), ("basket", 700, 720, 0.6)]),
      S("sunset", "valley", [(L, 360, 720, 0.7, "#f3e6ea"), ("spring", 800, 700, 1)], back=["sparkles"]),
      S("day", "valley", [("bricks", 600, 700, 1.1), (L, 330, 720, 0.75), (L, 900, 720, 0.65)]),
      S("dawn", "valley", [("kaaba", 600, 650, 1), (L, 290, 720, 0.7), (L, 920, 720, 0.62)], back=["rays"]),
    ],
    "q": [("ماذا فعلت هاجر حين نفد الماء؟", "What did Hajar do when the water ran out?"), ("ماذا كان إبراهيم وإسماعيل يدعوان وهما يبنيان؟", "What did Ibrahim and Isma'il pray while building?")],
  },
  "yusuf": {
    "cover": S("night", "hills", [(L, 600, 740, 0.7)], star11=True),
    "pages": [
      S("night", "hills", [(L, 600, 740, 0.55)], star11=True),
      S("desertday", "desert", [("well", 600, 700, 1.3), ("crowd", 960, 770, 0.55, "#6a4a3a")]),
      S("night", "none", [("wall", 600, 800, 1.9), (L, 600, 720, 0.8), ("lamp", 900, 600, 0.8)]),
      S("day", "hills", [("palace", 600, 520, 0.5), ("wheat", 120, 720, 1.1), ("wheat", 1080, 720, 1.1), ("cow", 300, 690, 0.6), ("cow", 470, 700, 0.6), ("cow", 740, 700, 0.6, False), ("cow", 900, 690, 0.6, False)]),
      S("sunset", "city", [(L, 600, 740, 0.85), ("crowd", 330, 770, 0.55, "#5a6a4a"), ("crowd", 900, 770, 0.55, "#6a5a7a")], back=["sparkles"]),
    ],
    "q": [("لماذا ألقى إخوة يوسف أخاهم في البئر؟", "Why did Yusuf's brothers throw him into the well?"), ("ماذا قال يوسف لإخوته حين عفا عنهم؟", "What did Yusuf say when he forgave his brothers?")],
  },
  "ayyub": {
    "cover": S("dawn", "hills", [(L, 600, 720, 0.85), ("spring", 900, 720, 0.7), ("plant", 300, 720, 1.2)], back=["sparkles"]),
    "pages": [
      S("day", "hills", [("sheep", 180, 700, 0.9), ("sheep", 330, 720, 0.8), ("sheep", 1060, 710, 0.9), (L, 640, 720, 0.8), ("child", 800, 740, 0.75), ("child", 900, 740, 0.7, True), ("child", 480, 740, 0.7)]),
      S("storm", "hills", [(L, 600, 730, 0.75)], over=["rain"]),
      S("night", "hills", [(L, 600, 730, 0.8), ("hands", 600, 380, 0.5)], back=["stars"]),
      S("dawn", "hills", [("spring", 820, 720, 0.9), (L, 450, 720, 0.8), ("plant", 1050, 720, 1.1), ("plant", 160, 720, 1)], back=["rays", "sparkles"]),
    ],
    "q": [("هل كان أيوب يشكو إلى الناس؟", "Did Ayyub complain to people?"), ("ماذا قال أيوب في دعائه؟", "What did Ayyub say in his prayer?")],
  },
  "musa-sea": {
    "cover": S("dawn", "none", [("splitSea", 600, 800, 1), (L, 600, 740, 0.6)], back=["rays"]),
    "pages": [
      S("dawn", "none", [("basket", 600, 660, 0.8)], river=600, back=["sparkles"]),
      S("day", "none", [("palace", 600, 560, 0.7), ("basket", 600, 700, 0.6)], river=640),
      S("desertday", "desert", [("palace", 700, 600, 1), ("crown", 700, 300, 0.6), (L, 230, 740, 0.75)]),
      S("night", "sea", [(L, 330, 740, 0.75), ("crowd", 560, 780, 0.5), ("army", 1000, 700, 0.8)], back=["stars"]),
      S("dawn", "none", [("splitSea", 600, 800, 1), (L, 600, 740, 0.55), ("staff", 660, 740, 0.5)], back=["rays"]),
    ],
    "q": [("أين وضعت أم موسى ابنها؟", "Where did Musa's mother put her baby?"), ("ماذا قال موسى حين خاف قومه عند البحر؟", "What did Musa say when his people were afraid at the sea?")],
  },
  "musa-khidr": {
    "cover": S("sunset", "sea", [("boat", 600, 590, 1.1), (L, 560, 560, 0.35), (L, 640, 560, 0.33)]),
    "pages": [
      S("sunset", "sea", [(L, 400, 740, 0.75), ("rock", 900, 700, 0.8)]),
      S("day", "sea", [("boat", 600, 590, 1), (L, 560, 560, 0.32), (L, 640, 560, 0.3)]),
      S("day", "city", [("wall", 600, 760, 1), ("treasure", 600, 720, 0.7), (L, 220, 760, 0.6), (L, 980, 760, 0.6)], back=["sparkles"]),
    ],
    "q": [("ماذا كان تحت الجدار؟", "What was under the wall?"), ("لماذا نصبر حين لا نفهم الحكمة فورًا؟", "Why be patient when we don't see the wisdom at once?")],
  },
  "dawud": {
    "cover": S("day", "mountains", [(L, 600, 720, 0.85), ("birds", 600, 200, 1)], back=["sparkles"]),
    "pages": [
      S("desertday", "desert", [("giant", 850, 760, 0.9), (L, 330, 740, 0.6), ("sling", 430, 600, 0.6)]),
      S("dawn", "mountains", [(L, 600, 740, 0.8), ("birds", 500, 220, 1.1), ("birds", 900, 160, 0.8)], back=["sparkles"]),
      S("indoor", "room", [("shield", 760, 600, 1), (L, 400, 740, 0.85), ("tools", 620, 740, 0.8)]),
      S("night", "hills", [("moon", 600, 200, 1.1), (L, 600, 740, 0.6), ("prayerMat", 600, 760, 1)], back=["stars"]),
    ],
    "q": [("ماذا كان يصنع داود بيده؟", "What did Dawud make with his hands?"), ("ما أحب الصيام إلى الله؟", "Which fasting does Allah love most?")],
  },
  "sulayman": {
    "cover": S("day", "hills", [("ants", 600, 720, 1.5), ("crown", 600, 330, 0.7)], back=["sparkles"]),
    "pages": [
      S("day", "hills", [("palace", 600, 600, 0.8), (L, 600, 740, 0.7), ("birds", 300, 200, 1)], back=["wind"]),
      S("day", "valley", [("ants", 600, 720, 1.6), ("army", 600, 520, 0.5)]),
      S("day", "hills", [("ant", 600, 720, 1.8), (L, 950, 740, 0.7)], back=["sparkles"]),
      S("dawn", "desert", [("hoopoe", 600, 400, 1.6), ("sun", 980, 200, 0.7)]),
    ],
    "q": [("ماذا قالت النملة لقومها؟", "What did the ant tell the other ants?"), ("لماذا تبسّم سليمان؟", "Why did Sulayman smile?")],
  },
  "yunus": {
    "cover": S("night", "sea", [("whale", 600, 640, 1.1), ("moon", 980, 160, 0.8)], back=["stars"]),
    "pages": [
      S("day", "city", [(L, 600, 740, 0.85), ("crowd", 300, 770, 0.55), ("crowd", 920, 770, 0.55, "#7a5a3a")]),
      S("storm", "sea", [("boat", 600, 580, 1), ("whale", 600, 760, 0.8)], over=["rain"]),
      S("sea", "deepsea", [("whale", 600, 520, 1.3), ("light", 520, 560, 0.25), ("fish", 200, 300, 1), ("fish", 1000, 420, 0.8, "#5ab4a0")]),
      S("day", "none", [("gourd", 600, 620, 1.2), (L, 600, 640, 0.6)], river=640),
    ],
    "q": [("ماذا قال يونس في بطن الحوت؟", "What did Yunus say inside the whale?"), ("هل يسمع الله دعاءنا في كل مكان؟", "Does Allah hear our prayers everywhere?")],
  },
  "zakariya": {
    "cover": S("night", "none", [("mosque", 600, 720, 0.9), (L, 600, 760, 0.6), ("lamp", 900, 560, 0.7)], back=["stars"]),
    "pages": [
      S("indoor", "room", [(L, 400, 740, 0.9), (L, 820, 740, 0.75, "#f3e6ea")]),
      S("indoor", "room", [("bowl", 600, 640, 0.8), ("dates", 600, 590, 0.6), (L, 870, 740, 0.75, "#f3e6ea")], back=["sparkles"]),
      S("night", "none", [("mosque", 600, 720, 0.8), (L, 600, 760, 0.65), ("hands", 600, 300, 0.5)], back=["stars"]),
      S("dawn", "hills", [("cradle", 600, 720, 1), ("light", 600, 640, 0.25)], back=["sparkles", "rays"]),
    ],
    "q": [("ماذا كان زكريا يجد عند مريم؟", "What did Zakariya find with Maryam?"), ("ماذا طلب زكريا من ربه؟", "What did Zakariya ask his Lord for?")],
  },
  "isa": {
    "cover": S("night", "hills", [("palm", 820, 650, 1.2), (L, 560, 720, 0.75, "#eef1f7"), ("dove", 300, 240, 0.8)], back=["stars", "sparkles"]),
    "pages": [
      S("dawn", "hills", [(L, 600, 730, 0.85, "#eef1f7")], back=["rays", "sparkles"]),
      S("night", "hills", [("palm", 900, 650, 1.1), ("cradle", 560, 720, 0.9), ("light", 560, 640, 0.25)], back=["stars"]),
      S("day", "city", [(L, 600, 740, 0.85, "#eef1f7"), ("scroll", 900, 460, 0.6), ("crowd", 300, 780, 0.5)]),
      S("night", "hills", [("dove", 600, 300, 1.4)], back=["rays", "stars"]),
    ],
    "q": [("ماذا قال عيسى وهو رضيع في المهد؟", "What did 'Isa say as a baby in the cradle?"), ("هل عيسى ابنُ الله؟ ماذا يعلّمنا القرآن؟", "What does the Quran teach us about who 'Isa is?")],
  },
  # ---------------- the Prophet's life ﷺ ----------------
  "amin": {
    "cover": S("dawn", "valley", [("kaaba", 600, 650, 0.9), (L, 600, 760, 0.55)], back=["rays"]),
    "pages": [
      S("desertday", "city", [(L, 600, 750, 0.6), ("camel", 950, 720, 0.6)]),
      S("day", "city", [(L, 600, 750, 0.8), ("crowd", 300, 780, 0.55), ("crowd", 900, 780, 0.55, "#7a5a3a")]),
      S("dawn", "valley", [("kaaba", 600, 620, 0.85), ("cloth", 600, 740, 1), ("stone", 600, 720, 0.8), ("crowd", 300, 780, 0.5), ("crowd", 900, 780, 0.5, "#5a6a4a")]),
    ],
    "q": [("بماذا لقّب أهلُ مكة النبيَّ ﷺ؟", "What did the people of Makkah call the Prophet ﷺ?"), ("كيف حلّ النبي ﷺ خلاف القبائل؟", "How did the Prophet ﷺ settle the tribes' argument?")],
  },
  "hira": {
    "cover": S("night", "mountains", [("cave", 600, 600, 0.9), ("moon", 950, 160, 0.9)], back=["stars", "rays"]),
    "pages": [
      S("night", "mountains", [("cave", 600, 600, 1), (L, 600, 600, 0.5)], back=["stars"]),
      S("night", "mountains", [("book", 600, 460, 1.1), ("cave", 600, 640, 0.7)], back=["rays", "stars"]),
      S("indoor", "room", [("lamp", 900, 560, 0.8), (L, 470, 740, 0.85), (L, 720, 740, 0.75, "#f3e6ea")]),
    ],
    "q": [("ما أول كلمة نزلت من القرآن؟", "What was the first word of the Quran revealed?"), ("كيف طمأنت خديجة النبيَّ ﷺ؟", "How did Khadijah comfort the Prophet ﷺ?")],
  },
  "hijra": {
    "cover": S("night", "desert", [("camel", 460, 700, 0.9), ("camel", 760, 700, 0.85), ("moon", 1000, 150, 0.8)], back=["stars"]),
    "pages": [
      S("night", "city", [("moon", 950, 160, 0.9), (L, 600, 760, 0.6)], back=["stars"]),
      S("night", "mountains", [("cave", 600, 620, 0.9), (L, 560, 620, 0.45), (L, 650, 620, 0.42)], back=["stars"]),
      S("day", "city", [("mosque", 600, 600, 0.8), ("palm", 1060, 640, 1), ("palm", 140, 640, 0.9), ("crowd", 600, 780, 0.7, "#5a7a6a")], back=["sparkles"]),
    ],
    "q": [("ماذا قال النبي ﷺ لأبي بكر في الغار؟", "What did the Prophet ﷺ say to Abu Bakr in the cave?"), ("ماذا بنى النبي ﷺ أولًا في المدينة؟", "What did the Prophet ﷺ build first in Madinah?")],
  },
  "camel": {
    "cover": S("day", "garden", [("camel", 520, 700, 1.1), (L, 900, 730, 0.75)]),
    "pages": [
      S("day", "garden", [("camel", 560, 700, 1.1), ("palm", 1040, 650, 1)]),
      S("day", "garden", [("camel", 480, 700, 1), (L, 820, 730, 0.8)], back=["sparkles"]),
      S("day", "garden", [("wheat", 300, 720, 1), (L, 700, 730, 0.75), ("person", 980, 740, 0.7, "#5a7a8a")]),
    ],
    "q": [("لماذا بكى الجمل؟", "Why was the camel crying?"), ("ما حقّ الحيوان علينا؟", "What do we owe the animals we keep?")],
  },
  "anas": {
    "cover": S("day", "city", [(L, 520, 740, 0.8), (L, 760, 760, 0.55)]),
    "pages": [
      S("day", "city", [(L, 520, 740, 0.8), (L, 760, 760, 0.55)]),
      S("sunset", "city", [(L, 600, 740, 0.75), (L, 800, 760, 0.52), ("heart", 700, 300, 0.5)], back=["sparkles"]),
      S("day", "garden", [(L, 600, 740, 0.8), ("child", 360, 760, 0.85), ("child", 840, 760, 0.85, True), ("child", 980, 760, 0.75)]),
    ],
    "q": [("كم سنة خدم أنسٌ النبيَّ ﷺ؟", "How many years did Anas serve the Prophet ﷺ?"), ("كيف كان النبي ﷺ يعامل الأطفال؟", "How did the Prophet ﷺ treat children?")],
  },
  "trench": {
    "cover": S("day", "desert", [("trench", 600, 720, 1), (L, 600, 680, 0.6), ("tools", 760, 690, 0.6)]),
    "pages": [
      S("desertday", "desert", [("army", 600, 640, 0.9)]),
      S("day", "desert", [("trench", 600, 740, 1), (L, 600, 690, 0.65), (L, 300, 690, 0.55), (L, 900, 690, 0.55), ("tools", 700, 700, 0.6)]),
      S("sunset", "desert", [(L, 600, 740, 0.75), (L, 400, 750, 0.62), (L, 800, 750, 0.62), ("heart", 600, 300, 0.5)]),
    ],
    "q": [("مَن اقترح حفر الخندق؟", "Who suggested digging the trench?"), ("ماذا نتعلم من عمل النبي ﷺ مع أصحابه؟", "What do we learn from the Prophet ﷺ working with his companions?")],
  },
  # ---------------- hadith ----------------
  "dog": {
    "cover": S("desertday", "desert", [("well", 420, 700, 1), ("dog", 820, 700, 1)]),
    "pages": [
      S("desertday", "desert", [("person", 600, 740, 0.9, "#5a7a8a")], road=560),
      S("desertday", "desert", [("well", 380, 700, 0.9), ("dog", 760, 710, 1), ("person", 1020, 740, 0.75, "#5a7a8a")]),
      S("desertday", "desert", [("well", 600, 700, 1.1), ("water", 800, 600, 0.5)]),
      S("day", "desert", [("dog", 520, 710, 1), ("water", 690, 720, 0.4), ("person", 900, 740, 0.75, "#5a7a8a")], back=["sparkles"]),
    ],
    "q": [("ماذا فعل الرجل حين رأى الكلب العطشان؟", "What did the man do when he saw the thirsty dog?"), ("ماذا قال النبي ﷺ عن الرحمة بالحيوان؟", "What did the Prophet ﷺ say about mercy to animals?")],
  },
  "cave3": {
    "cover": S("cave", "none", [("rock", 600, 760, 1.2), ("person", 380, 780, 0.6), ("person", 600, 780, 0.6, "#8a6a4a"), ("person", 820, 780, 0.6, "#5a6a4a")]),
    "pages": [
      S("storm", "mountains", [("cave", 600, 620, 0.9), ("rock", 600, 620, 0.6)], over=["rain"]),
      S("cave", "none", [("person", 600, 780, 0.8), ("hands", 600, 380, 0.4)]),
      S("cave", "none", [("person", 420, 780, 0.7, "#8a6a4a"), ("person", 760, 780, 0.7, "#5a6a4a"), ("treasure", 600, 760, 0.6)]),
      S("dawn", "mountains", [("cave", 600, 620, 0.9), ("person", 400, 760, 0.55), ("person", 560, 760, 0.55, "#8a6a4a"), ("person", 720, 760, 0.55, "#5a6a4a")], back=["rays"]),
    ],
    "q": [("بأي عمل صالح دعا الرجل الأول؟", "What good deed did the first man pray by?"), ("ما العمل الصالح الذي تحب أن تدعو الله به؟", "Which good deed would you like to pray to Allah by?")],
  },
  "ibnabbas": {
    "cover": S("dawn", "desert", [("camel", 600, 720, 1.1), (L, 560, 520, 0.42), (L, 660, 530, 0.32)]),
    "pages": [
      S("dawn", "desert", [("camel", 600, 720, 1.1), (L, 560, 520, 0.42), (L, 660, 530, 0.32)]),
      S("day", "desert", [("scroll", 600, 380, 0.9)], back=["sparkles"]),
      S("night", "hills", [("hands", 600, 520, 0.8)], back=["stars", "rays"]),
    ],
    "q": [("ماذا يعني «احفظ الله يحفظك»؟", "What does “be mindful of Allah and He will protect you” mean?"), ("ممّن نطلب العون؟", "Whom do we ask for help?")],
  },
  "smile": {
    "cover": S("day", "city", [("child", 460, 760, 1.1), ("child", 760, 760, 1.05, True)], back=["sparkles"]),
    "pages": [
      S("day", "city", [("child", 460, 760, 1.1), ("child", 760, 760, 1.05, True), ("heart", 610, 360, 0.5)]),
      S("day", "desert", [("child", 760, 760, 1), ("rock", 420, 740, 0.35)], road=560),
      S("day", "garden", [("child", 300, 760, 0.95), ("child", 600, 760, 0.95, True), ("person", 900, 760, 0.8, "#5a7a8a")], back=["sparkles"]),
    ],
    "q": [("اذكر ثلاث صدقات لا تحتاج إلى مال.", "Name three kinds of charity that need no money."), ("بمن ستبتسم اليوم؟", "Whom will you smile at today?")],
  },
  "cat-woman": {
    "cover": S("indoor", "room", [("cat", 600, 720, 1.4), ("bowl", 860, 740, 0.6)]),
    "pages": [
      S("indoor", "room", [("door", 600, 740, 1.2), ("cat", 600, 740, 0.8)]),
      S("night", "none", [("door", 600, 740, 1.2)], back=["stars"]),
      S("day", "garden", [("cat", 500, 720, 1), ("bowl", 720, 740, 0.6), ("child", 900, 760, 0.9, True)], back=["sparkles"]),
    ],
    "q": [("لماذا عاقب الله المرأة؟", "Why did Allah punish the woman?"), ("كيف تعتني بقطة أو عصفور؟", "How would you look after a cat or a bird?")],
  },
  "mother": {
    "cover": S("dawn", "garden", [("person", 600, 740, 1, "#c26a8a", "scarf"), ("child", 800, 760, 0.9), ("heart", 700, 300, 0.6)], back=["sparkles"]),
    "pages": [
      S("day", "city", [(L, 600, 740, 0.8), ("person", 900, 750, 0.8, "#5a7a8a")]),
      S("day", "garden", [("heart", 360, 300, 0.5), ("heart", 600, 260, 0.6), ("heart", 840, 300, 0.5), ("person", 600, 740, 0.9, "#c26a8a", "scarf")]),
      S("indoor", "room", [("person", 520, 740, 1, "#c26a8a", "scarf"), ("child", 760, 760, 0.95), ("child", 900, 760, 0.85, True)], back=["sparkles"]),
    ],
    "q": [("كم مرة قال النبي ﷺ: «أمك»؟", "How many times did the Prophet ﷺ say “your mother”?"), ("ماذا ستفعل لتُسعد أمك اليوم؟", "What will you do to make your mother happy today?")],
  },
  # ---------------- manners (educational stories) ----------------
  "honest-omar": {
    "cover": S("indoor", "room", [("table", 600, 720, 1), ("apple", 600, 625, 0.8), ("child", 360, 760, 1.2)]),
    "pages": [
      S("indoor", "room", [("table", 650, 720, 1), ("apple", 650, 625, 0.7), ("child", 360, 760, 1.2)]),
      S("indoor", "room", [("apple", 600, 560, 1.1), ("child", 330, 760, 1.1)], back=["sparkles"]),
      S("indoor", "room", [("bed", 860, 740, 0.8), ("child", 420, 760, 1.1), ("child", 600, 760, 0.8, True), ("apple", 520, 600, 0.45)]),
      S("indoor", "room", [("person", 560, 740, 1.05, "#c26a8a", "scarf"), ("child", 720, 760, 1), ("heart", 640, 300, 0.5)]),
    ],
    "q": [("لماذا ترك عمر التفاحة؟", "Why did Omar leave the apple?"), ("ماذا يعني أن الله يرانا دائمًا؟", "What does it mean that Allah always sees us?")],
  },
  "sara-salah": {
    "cover": S("sunset", "city", [("mosque", 600, 600, 0.8), ("child", 600, 760, 1, True)]),
    "pages": [
      S("indoor", "room", [("child", 600, 760, 1.1, True), ("mosque", 1000, 520, 0.35)]),
      S("indoor", "room", [("child", 520, 760, 1.1, True), ("lamp", 900, 600, 0.7)], back=["sparkles"]),
      S("indoor", "room", [("prayerMat", 600, 760, 1.6), ("child", 600, 750, 1.05, True), ("tap", 1060, 740, 0.4, False)]),
      S("day", "garden", [("child", 600, 760, 1.05, True)], back=["rainbow", "sparkles"]),
    ],
    "q": [("ماذا فعلت سارة حين سمعت الأذان؟", "What did Sara do when she heard the adhan?"), ("لماذا نصلّي في أول الوقت؟", "Why do we pray at the start of its time?")],
  },
  "neighbour": {
    "cover": S("day", "city", [("house", 400, 660, 1), ("child", 700, 760, 1), ("person", 880, 750, 0.95, "#5a7a8a")]),
    "pages": [
      S("day", "city", [("house", 380, 660, 1), ("mosque", 900, 560, 0.5), ("child", 640, 760, 1)]),
      S("day", "city", [("door", 600, 740, 1.2), ("child", 380, 760, 0.95), ("person", 820, 750, 0.9, "#5a7a8a")]),
      S("indoor", "room", [("bed", 760, 740, 0.9), ("child", 380, 760, 1), ("bowl", 520, 640, 0.5), ("book", 400, 470, 0.4)]),
      S("dawn", "city", [("person", 520, 750, 0.95), ("child", 720, 760, 1)], back=["rays", "sparkles"]),
    ],
    "q": [("كيف عرف يوسف أن جاره مريض؟", "How did Yusuf know his neighbour was ill?"), ("ماذا تستطيع أن تقدّم لجارك؟", "What can you do for your neighbour?")],
  },
  "salam": {
    "cover": S("day", "city", [("school", 600, 620, 0.9), ("child", 480, 760, 1, True), ("child", 720, 760, 1, True, "#7a6ad0")]),
    "pages": [
      S("day", "city", [("school", 600, 620, 1), ("child", 600, 770, 1, True)]),
      S("indoor", "room", [("child", 460, 760, 1.1, True), ("child", 760, 760, 1.05, True, "#7a6ad0")], back=["sparkles"]),
      S("day", "garden", [("child", 480, 760, 1.05, True), ("child", 720, 760, 1.05, True, "#7a6ad0"), ("heart", 600, 330, 0.5)]),
    ],
    "q": [("ماذا قالت مريم لزميلتها؟", "What did Maryam say to her classmate?"), ("كيف يصنع السلامُ الأصدقاء؟", "How does saying salam make friends?")],
  },
  "water": {
    "cover": S("indoor", "room", [("tap", 760, 740, 1), ("child", 420, 760, 1.15)]),
    "pages": [
      S("indoor", "room", [("tap", 760, 740, 1), ("child", 420, 760, 1.1), ("child", 240, 760, 0.95)]),
      S("indoor", "room", [("person", 420, 750, 1, "#5a7a8a"), ("child", 680, 760, 1), ("water", 900, 520, 0.6)]),
      S("day", "hills", [("water", 600, 480, 1.1), ("child", 360, 760, 1), ("plant", 820, 720, 1.4)], back=["sparkles"]),
    ],
    "q": [("ماذا كان علي يفعل بالماء؟", "What was Ali doing with the water?"), ("كيف نحافظ على الماء في البيت؟", "How can we save water at home?")],
  },
  "bismillah": {
    "cover": S("indoor", "room", [("table", 600, 720, 1.1), ("bowl", 600, 640, 0.8), (L, 380, 740, 0.75), (L, 820, 750, 0.5)]),
    "pages": [
      S("indoor", "room", [("table", 600, 720, 1.1), ("bowl", 600, 640, 0.8), (L, 380, 740, 0.75), (L, 820, 750, 0.5)]),
      S("indoor", "room", [("bowl", 600, 640, 1.2), ("hands", 600, 420, 0.4)], back=["sparkles"]),
      S("indoor", "room", [("table", 600, 720, 1.1), ("dates", 600, 650, 0.7), (L, 600, 750, 0.55)], back=["sparkles"]),
    ],
    "q": [("ما آداب الطعام الثلاثة في القصة؟", "What are the three table manners in the story?"), ("بماذا نبدأ قبل الأكل؟", "What do we say before eating?")],
  },
}
