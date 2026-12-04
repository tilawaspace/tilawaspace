import WidgetKit
import SwiftUI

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

@main
struct TilawaWidgets: WidgetBundle {
    var body: some Widget {
        PrayerWidget()
        AzkarWidget()
    }
}
