import WidgetKit
import SwiftUI
import AppIntents

// Data written by the app (shared Kotlin code → App Group "group.com.tilawaspace.app").
private let group = UserDefaults(suiteName: "group.com.tilawaspace.app")
private let green = Color(red: 0.08, green: 0.48, blue: 0.37)
private let deepGreen = Color(red: 0.04, green: 0.27, blue: 0.21)
private let gold = Color(red: 0.89, green: 0.76, blue: 0.45)
private let cream = Color(red: 0.97, green: 0.95, blue: 0.89)

struct PrayerTime: Codable { let n: String; let ar: String; let en: String; let at: Double; let local: String }
struct PrayerDay: Codable { let date: String; let hijri: String?; let times: [PrayerTime] }
struct PrayerData: Codable { let label: String; let lang: String; let days: [PrayerDay] }

private func loadPrayer() -> PrayerData? {
    guard let s = group?.string(forKey: "prayer"), let d = s.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(PrayerData.self, from: d)
}

// MARK: Prayer times widget

struct PrayerEntry: TimelineEntry {
    let date: Date
    let data: PrayerData?
}

struct PrayerProvider: TimelineProvider {
    func placeholder(in context: Context) -> PrayerEntry { PrayerEntry(date: Date(), data: nil) }
    func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) { completion(PrayerEntry(date: Date(), data: loadPrayer())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
        let data = loadPrayer()
        let now = Date()
        // A new entry at each prayer time so "next prayer" moves on; the countdown itself is live.
        var dates: [Date] = [now]
        if let data = data {
            let upcoming = data.days.flatMap { $0.times }.map { Date(timeIntervalSince1970: $0.at / 1000) }.filter { $0 > now }.sorted()
            dates += upcoming.prefix(12).map { $0.addingTimeInterval(1) }
        }
        completion(Timeline(entries: dates.map { PrayerEntry(date: $0, data: data) }, policy: .atEnd))
    }
}

struct PrayerWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: PrayerEntry

    var body: some View {
        let ar = (entry.data?.lang ?? "ar") == "ar"
        let all = entry.data?.days.flatMap { day in day.times.map { (day.date, $0) } } ?? []
        let next = all.filter { $0.1.n != "sunrise" && Date(timeIntervalSince1970: $0.1.at / 1000) > entry.date }.min { $0.1.at < $1.1.at }
        let shownDate = next?.0 ?? all.last?.0
        let shown = all.filter { $0.0 == shownDate && $0.1.n != "sunrise" }.map { $0.1 }
        VStack(alignment: .leading, spacing: 6) {
            if let data = entry.data, let n = next?.1 {
                Text(data.label).font(.caption2).foregroundColor(.white.opacity(0.8)).lineLimit(1)
                Text("\(ar ? "الصلاة القادمة" : "Next prayer"): \(ar ? n.ar : n.en) \(n.local)")
                    .font(.system(size: family == .systemSmall ? 13 : 16, weight: .bold)).foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                Text(Date(timeIntervalSince1970: n.at / 1000), style: .timer)
                    .font(.system(size: family == .systemSmall ? 26 : 30, weight: .bold).monospacedDigit()).foregroundColor(gold)
                if family != .systemSmall {
                    HStack(spacing: 4) {
                        ForEach(shown, id: \.n) { t in
                            let isNext = t.at == n.at
                            VStack(spacing: 1) {
                                Text(ar ? t.ar : t.en).font(.system(size: 10)).foregroundColor(isNext ? deepGreen : .white.opacity(0.8))
                                Text(t.local).font(.system(size: 12, weight: .bold)).foregroundColor(isNext ? deepGreen : .white)
                            }
                            .frame(maxWidth: .infinity).padding(.vertical, 4)
                            .background(RoundedRectangle(cornerRadius: 8).fill(isNext ? gold : Color.white.opacity(0.15)))
                        }
                    }
                }
            } else {
                Text(ar ? "مواقيت الصلاة" : "Prayer times").font(.headline).foregroundColor(.white)
                Text(ar ? "افتح التطبيق لتحديد مدينتك" : "Open the app to set your city").font(.caption).foregroundColor(.white.opacity(0.85))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .environment(\.layoutDirection, ar ? .rightToLeft : .leftToRight)
        .widgetURL(URL(string: "tilawaspace://open?link=/prayer"))
        .widgetBackground(LinearGradient(colors: [green, deepGreen], startPoint: .topLeading, endPoint: .bottomTrailing))
    }
}

struct PrayerWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PrayerWidget", provider: PrayerProvider()) { PrayerWidgetView(entry: $0) }
            .configurationDisplayName("مواقيت الصلاة · Prayer times")
            .description("المواقيت والوقت المتبقي على الصلاة القادمة")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: Remembrance widget

struct Zikr: Codable { let ar: String; let en: String; let count: Int }
struct AzkarData: Codable { let lang: String; let items: [Zikr] }

private let fallbackAzkar: [Zikr] = [
    Zikr(ar: "سُبْحَانَ اللهِ وَبِحَمْدِهِ، سُبْحَانَ اللهِ العَظِيمِ", en: "Glory be to Allah and praise be to Him, glory be to Allah the Almighty", count: 100),
    Zikr(ar: "أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ", en: "I seek Allah's forgiveness and repent to Him", count: 100),
    Zikr(ar: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", en: "O Allah, send blessings and peace upon our Prophet Muhammad", count: 10),
    Zikr(ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", en: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the Fire", count: 1),
    Zikr(ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ", en: "There is no power nor strength except through Allah", count: 10),
]

struct AzkarEntry: TimelineEntry { let date: Date; let zikr: Zikr; let ar: Bool }

struct AzkarProvider: TimelineProvider {
    private func load() -> AzkarData? {
        guard let s = group?.string(forKey: "azkar"), let d = s.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(AzkarData.self, from: d)
    }
    func placeholder(in context: Context) -> AzkarEntry { AzkarEntry(date: Date(), zikr: fallbackAzkar[0], ar: true) }
    func getSnapshot(in context: Context, completion: @escaping (AzkarEntry) -> Void) {
        let d = load(); completion(AzkarEntry(date: Date(), zikr: (d?.items.first) ?? fallbackAzkar[0], ar: (d?.lang ?? "ar") == "ar"))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<AzkarEntry>) -> Void) {
        let d = load()
        let items = (d?.items.isEmpty == false) ? d!.items : fallbackAzkar
        let ar = (d?.lang ?? "ar") == "ar"
        let start = Calendar.current.dateInterval(of: .hour, for: Date())?.start ?? Date()
        let hourIndex = Int(start.timeIntervalSince1970 / 3600)
        // A different remembrance every hour for the next 12 hours.
        let entries = (0..<12).map { i in
            AzkarEntry(date: start.addingTimeInterval(Double(i) * 3600), zikr: items[(hourIndex + i) % items.count], ar: ar)
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct AzkarWidgetView: View {
    let entry: AzkarEntry
    var body: some View {
        VStack(spacing: 6) {
            Spacer(minLength: 0)
            Text(entry.ar ? entry.zikr.ar : entry.zikr.en)
                .font(.system(size: 17, weight: .bold)).multilineTextAlignment(.center)
                .foregroundColor(deepGreen).minimumScaleFactor(0.6)
            Spacer(minLength: 0)
            if entry.zikr.count > 1 {
                Text(entry.ar ? "\(entry.zikr.count) مرات" : "\(entry.zikr.count) times").font(.caption2).foregroundColor(Color(red: 0.54, green: 0.35, blue: 0))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .environment(\.layoutDirection, entry.ar ? .rightToLeft : .leftToRight)
        .widgetURL(URL(string: "tilawaspace://open?link=/azkar"))
        .widgetBackground(cream)
    }
}

struct AzkarWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AzkarWidget", provider: AzkarProvider()) { AzkarWidgetView(entry: $0) }
            .configurationDisplayName("ذكر ودعاء · Remembrance")
            .description("ذكر أو دعاء يتجدد كل ساعة")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

extension View {
    /// iOS 17 needs the background declared with containerBackground; older systems use .background.
    @ViewBuilder func widgetBackground<B: View>(_ b: B) -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            self.containerBackground(for: .widget) { b }
        } else {
            self.padding().background(b)
        }
    }
}

// MARK: Tasbih widget
//
// The same stored tasbih as the app (App Group key "tasbih", JSON written by the shared Kotlin code).
// The rules below mirror TasbihEngine (shared/src/commonMain/.../data/Tasbih.kt): a round that reaches
// its target stays complete until the next tap, which starts the next round (or the next step of the
// after-prayer program). On iOS 17+ tapping the ring counts without opening the app.

private let defaultProgram: [[String: Any]] = [
    ["id": "subhan", "ar": "سُبْحَانَ اللَّهِ", "en": "SubhanAllah — Glory be to Allah", "target": 33],
    ["id": "hamd", "ar": "الْحَمْدُ لِلَّهِ", "en": "Alhamdulillah — All praise is for Allah", "target": 33],
    ["id": "takbir", "ar": "اللَّهُ أَكْبَرُ", "en": "Allahu Akbar — Allah is the Greatest", "target": 33],
    ["id": "tahlil_full", "ar": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", "en": "La ilaha illa Allahu wahdahu la sharika lah…", "target": 1],
]

struct TasbihSnapshot {
    let ar: Bool
    let text: String
    let count: Int
    let target: Int
    let rounds: Int
    let today: Int
    let step: String?
}

enum TasbihStoreIO {
    static func load() -> [String: Any] {
        guard let s = group?.string(forKey: "tasbih"), let d = s.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }
    static func save(_ o: [String: Any]) {
        if let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) { group?.set(s, forKey: "tasbih") }
    }
    static func today() -> String {
        let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }
    static func program(_ o: [String: Any]) -> [[String: Any]] {
        let p = o["program"] as? [[String: Any]] ?? []
        return p.isEmpty ? defaultProgram : p
    }
    static func items(_ o: [String: Any]) -> [[String: Any]] {
        let i = o["items"] as? [[String: Any]] ?? []
        return i.isEmpty ? Array(defaultProgram.dropLast()) + [["id": "free", "ar": "عدّاد حر", "en": "Free count", "target": 0]] : i
    }
    /** The remembrance being counted (the program step's own target in the program). */
    static func current(_ o: [String: Any]) -> [String: Any] {
        let seq = o["seq"] as? Int ?? -1
        let prog = program(o)
        if seq >= 0 && seq < prog.count { return prog[seq] }
        let cur = o["cur"] as? String ?? "subhan"
        var d = items(o).first { ($0["id"] as? String) == cur } ?? items(o)[0]
        if let t = (o["targets"] as? [String: Any])?[cur] as? Int { d["target"] = t }
        return d
    }
    static func add(_ o: inout [String: Any], _ n: Int) {
        let day = o["day"] as? String ?? today()
        let cur = o["cur"] as? String ?? "subhan"
        o["today"] = max(0, (o["today"] as? Int ?? 0) + n)
        o["total"] = max(0, (o["total"] as? Int ?? 0) + n)
        var per = o["per"] as? [String: Any] ?? [:]; per[cur] = max(0, (per[cur] as? Int ?? 0) + n); o["per"] = per
        var days = o["days"] as? [String: Any] ?? [:]; days[day] = max(0, (days[day] as? Int ?? 0) + n)
        if days.count > 60 { for k in days.keys.sorted().prefix(days.count - 60) { days.removeValue(forKey: k) } }
        o["days"] = days
    }
    static func tap() {
        var o = load()
        let t = today()
        if (o["day"] as? String) != t { o["day"] = t; o["today"] = 0 }
        let prog = program(o)
        var seq = o["seq"] as? Int ?? -1
        let target = current(o)["target"] as? Int ?? 0
        var count = o["count"] as? Int ?? 0
        if target > 0 && count >= target {
            if seq >= 0 { seq = seq + 1 < prog.count ? seq + 1 : 0; o["seq"] = seq; o["cur"] = prog[seq]["id"] }
            count = 0
        }
        count += 1; o["count"] = count
        add(&o, 1)
        let nt = current(o)["target"] as? Int ?? 0
        if nt > 0 && count == nt && (seq < 0 || seq == prog.count - 1) { o["rounds"] = (o["rounds"] as? Int ?? 0) + 1 }
        save(o)
    }
    static func undo() {
        var o = load()
        let count = o["count"] as? Int ?? 0
        guard count > 0 else { return }
        let seq = o["seq"] as? Int ?? -1
        let target = current(o)["target"] as? Int ?? 0
        if target > 0 && count == target && (seq < 0 || seq == program(o).count - 1) { o["rounds"] = max(0, (o["rounds"] as? Int ?? 0) - 1) }
        o["count"] = count - 1
        add(&o, -1)
        save(o)
    }
    static func next() {
        var o = load()
        let seq = o["seq"] as? Int ?? -1
        if seq >= 0 {
            let prog = program(o); let n = (seq + 1) % prog.count
            o["seq"] = n; o["cur"] = prog[n]["id"]; o["count"] = 0
        } else {
            let list = items(o); let cur = o["cur"] as? String ?? "subhan"
            let i = list.firstIndex { ($0["id"] as? String) == cur } ?? -1
            o["cur"] = list[(i + 1) % list.count]["id"]; o["count"] = 0; o["rounds"] = 0
        }
        save(o)
    }
    static func snapshot() -> TasbihSnapshot {
        let o = load()
        let ar = (o["lang"] as? String ?? "ar") != "en"
        let d = current(o)
        let seq = o["seq"] as? Int ?? -1
        let sameDay = (o["day"] as? String) == today()
        return TasbihSnapshot(
            ar: ar, text: (ar ? d["ar"] : d["en"]) as? String ?? "", count: o["count"] as? Int ?? 0, target: d["target"] as? Int ?? 0,
            rounds: o["rounds"] as? Int ?? 0, today: sameDay ? (o["today"] as? Int ?? 0) : 0,
            step: seq >= 0 ? (ar ? "بعد الصلاة \(seq + 1)/\(program(o).count)" : "After prayer \(seq + 1)/\(program(o).count)") : nil
        )
    }
}

@available(iOS 17.0, *)
struct TasbihTapIntent: AppIntent {
    static var title: LocalizedStringResource = "Tasbih +1"
    func perform() async throws -> some IntentResult { TasbihStoreIO.tap(); return .result() }
}

@available(iOS 17.0, *)
struct TasbihUndoIntent: AppIntent {
    static var title: LocalizedStringResource = "Tasbih undo"
    func perform() async throws -> some IntentResult { TasbihStoreIO.undo(); return .result() }
}

@available(iOS 17.0, *)
struct TasbihNextIntent: AppIntent {
    static var title: LocalizedStringResource = "Tasbih next"
    func perform() async throws -> some IntentResult { TasbihStoreIO.next(); return .result() }
}

struct TasbihEntry: TimelineEntry { let date: Date; let s: TasbihSnapshot }

struct TasbihProvider: TimelineProvider {
    func placeholder(in context: Context) -> TasbihEntry { TasbihEntry(date: Date(), s: TasbihStoreIO.snapshot()) }
    func getSnapshot(in context: Context, completion: @escaping (TasbihEntry) -> Void) { completion(TasbihEntry(date: Date(), s: TasbihStoreIO.snapshot())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<TasbihEntry>) -> Void) {
        // Redrawn after every tap; a new day (today's total back to zero) at midnight.
        let midnight = Calendar.current.startOfDay(for: Date()).addingTimeInterval(86_400 + 5)
        completion(Timeline(entries: [TasbihEntry(date: Date(), s: TasbihStoreIO.snapshot())], policy: .after(midnight)))
    }
}

/** The bead ring: a green disc, a gold arc to the target, 33 beads lighting up (like the app). */
struct BeadRing: View {
    let count: Int
    let target: Int
    var body: some View {
        GeometryReader { g in
            let side = min(g.size.width, g.size.height)
            let r = side / 2
            let beads = (1...33).contains(target) ? target : 33
            let lit = (1...33).contains(target) ? min(count, target) : (count == 0 ? 0 : ((count - 1) % beads) + 1)
            let beadR = max(3, min(7, side * 0.035))
            ZStack {
                Circle().fill(RadialGradient(colors: [Color(red: 0.10, green: 0.54, blue: 0.42), Color(red: 0.03, green: 0.20, blue: 0.15)], center: .top, startRadius: 0, endRadius: side))
                    .frame(width: side * 0.72, height: side * 0.72)
                Circle().stroke(Color.white.opacity(0.25), lineWidth: 4).frame(width: side * 0.80, height: side * 0.80)
                if target > 0 && count > 0 {
                    Circle().trim(from: 0, to: min(1, CGFloat(count) / CGFloat(target)))
                        .stroke(gold, style: StrokeStyle(lineWidth: 4, lineCap: .round)).rotationEffect(.degrees(-90))
                        .frame(width: side * 0.80, height: side * 0.80)
                }
                ForEach(0..<beads, id: \.self) { i in
                    let a = -Double.pi / 2 + 2 * Double.pi * Double(i) / Double(beads)
                    Circle().fill(i < lit ? gold : Color.white.opacity(0.25)).frame(width: beadR * 2, height: beadR * 2)
                        .offset(x: CGFloat(cos(a)) * (r - beadR - 1), y: CGFloat(sin(a)) * (r - beadR - 1))
                }
            }
            .frame(width: g.size.width, height: g.size.height)
        }
    }
}

struct TasbihWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: TasbihEntry

    private func num(_ n: Int) -> String {
        guard entry.s.ar else { return "\(n)" }
        let digits = Array("٠١٢٣٤٥٦٧٨٩")
        return String("\(n)".map { c in c.wholeNumberValue.map { digits[$0] } ?? c })
    }

    @ViewBuilder private var ring: some View {
        let s = entry.s
        let label = s.target > 0 ? (s.count >= s.target ? (s.ar ? "✓ اكتمل" : "✓ done") : (s.ar ? "من \(num(s.target))" : "of \(s.target)")) : (s.ar ? "عدّ حر" : "open")
        ZStack {
            BeadRing(count: s.count, target: s.target)
            VStack(spacing: 0) {
                Text(num(s.count)).font(.system(size: family == .systemSmall ? 28 : 30, weight: .bold).monospacedDigit()).foregroundColor(.white).minimumScaleFactor(0.5)
                Text(label).font(.system(size: 10)).foregroundColor(.white.opacity(0.85))
            }
        }
    }

    @ViewBuilder private func tapping<V: View>(_ v: V) -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            Button(intent: TasbihTapIntent()) { v }.buttonStyle(.plain)
        } else { v }
    }

    var body: some View {
        let s = entry.s
        Group {
            if family == .systemSmall {
                VStack(spacing: 2) {
                    Text(s.text).font(.system(size: 11, weight: .bold)).foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.6)
                    tapping(ring)
                }
            } else {
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 5) {
                        HStack {
                            Text(s.ar ? "📿 السبحة" : "📿 Tasbih").font(.system(size: 12, weight: .bold)).foregroundColor(gold)
                            Spacer()
                            if let step = s.step { Text(step).font(.system(size: 10)).foregroundColor(.white.opacity(0.8)) }
                        }
                        Text(s.text).font(.system(size: 17, weight: .bold)).foregroundColor(.white).lineLimit(3).minimumScaleFactor(0.55)
                        Spacer(minLength: 0)
                        ProgressView(value: s.target > 0 ? min(1, Double(s.count) / Double(s.target)) : 0).tint(gold)
                        Text((s.ar ? "اليوم \(num(s.today))" : "Today \(s.today)") + (s.rounds > 0 ? (s.ar ? " · الدورات \(num(s.rounds))" : " · Rounds \(s.rounds)") : ""))
                            .font(.system(size: 10)).foregroundColor(.white.opacity(0.8))
                        if #available(iOSApplicationExtension 17.0, *) {
                            HStack(spacing: 6) {
                                Button(intent: TasbihUndoIntent()) { Text("↶").font(.system(size: 13, weight: .bold)).lineLimit(1) }
                                    .accessibilityLabel(s.ar ? "تراجع" : "Undo")
                                Button(intent: TasbihNextIntent()) { Text(s.ar ? "التالي ›" : "Next ›").font(.system(size: 11, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8) }
                            }
                            .buttonStyle(.bordered).tint(.white)
                        }
                    }
                    tapping(ring).frame(maxWidth: 140)
                }
            }
        }
        .environment(\.layoutDirection, s.ar ? .rightToLeft : .leftToRight)
        .widgetURL(URL(string: "tilawaspace://open?link=/tasbih"))
        .widgetBackground(LinearGradient(colors: [green, deepGreen], startPoint: .topLeading, endPoint: .bottomTrailing))
    }
}

struct TasbihWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "TasbihWidget", provider: TasbihProvider()) { TasbihWidgetView(entry: $0) }
            .configurationDisplayName("السبحة · Tasbih")
            .description("اضغط على الدائرة للتسبيح من الشاشة الرئيسية")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@main
struct TilawaWidgets: WidgetBundle {
    var body: some Widget {
        PrayerWidget()
        AzkarWidget()
        TasbihWidget()
    }
}
