import SwiftUI

private let group = UserDefaults(suiteName: "group.com.tilawaspace.app")

private let defaultProgram: [[String: Any]] = [
    ["id": "subhan", "ar": "سُبْحَانَ اللَّهِ", "en": "SubhanAllah — Glory be to Allah", "target": 33],
    ["id": "hamd", "ar": "الْحَمْدُ لِلَّهِ", "en": "Alhamdulillah — All praise is for Allah", "target": 33],
    ["id": "takbir", "ar": "اللَّهُ أَكْبَرُ", "en": "Allahu Akbar — Allah is the Greatest", "target": 33],
    ["id": "tahlil_full", "ar": "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ", "en": "La ilaha illa Allahu wahdahu la sharika lah…", "target": 1],
]

public struct TasbihSnapshot {
    public let ar: Bool
    public let text: String
    public let count: Int
    public let target: Int
    public let rounds: Int
    public let today: Int
    public let step: String?
}

public enum TasbihStoreIO {
    public static func load() -> [String: Any] {
        guard let s = group?.string(forKey: "tasbih"), let d = s.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }
    public static func save(_ o: [String: Any]) {
        if let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) { group?.set(s, forKey: "tasbih") }
    }
    public static func today() -> String {
        let f = DateFormatter(); f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }
    public static func program(_ o: [String: Any]) -> [[String: Any]] {
        let p = o["program"] as? [[String: Any]] ?? []
        return p.isEmpty ? defaultProgram : p
    }
    public static func items(_ o: [String: Any]) -> [[String: Any]] {
        let i = o["items"] as? [[String: Any]] ?? []
        return i.isEmpty ? Array(defaultProgram.dropLast()) + [["id": "free", "ar": "عدّاد حر", "en": "Free count", "target": 0]] : i
    }
    public static func current(_ o: [String: Any]) -> [String: Any] {
        let seq = o["seq"] as? Int ?? -1
        let prog = program(o)
        if seq >= 0 && seq < prog.count { return prog[seq] }
        let cur = o["cur"] as? String ?? "subhan"
        var d = items(o).first { ($0["id"] as? String) == cur } ?? items(o)[0]
        if let t = (o["targets"] as? [String: Any])?[cur] as? Int { d["target"] = t }
        return d
    }
    public static func add(_ o: inout [String: Any], _ n: Int) {
        let day = o["day"] as? String ?? today()
        let cur = o["cur"] as? String ?? "subhan"
        o["today"] = max(0, (o["today"] as? Int ?? 0) + n)
        o["total"] = max(0, (o["total"] as? Int ?? 0) + n)
        var per = o["per"] as? [String: Any] ?? [:]; per[cur] = max(0, (per[cur] as? Int ?? 0) + n); o["per"] = per
        var days = o["days"] as? [String: Any] ?? [:]; days[day] = max(0, (days[day] as? Int ?? 0) + n)
        if days.count > 60 { for k in days.keys.sorted().prefix(days.count - 60) { days.removeValue(forKey: k) } }
        o["days"] = days
    }
    public static func tap() {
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
    public static func undo() {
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
    public static func next() {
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
    public static func snapshot() -> TasbihSnapshot {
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

public struct BeadRing: View {
    public let count: Int
    public let target: Int

    private let beadGold = Color(red: 0.89, green: 0.76, blue: 0.45)

    public init(count: Int, target: Int) { self.count = count; self.target = target }

    public var body: some View {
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
                        .stroke(beadGold, style: StrokeStyle(lineWidth: 4, lineCap: .round)).rotationEffect(.degrees(-90))
                        .frame(width: side * 0.80, height: side * 0.80)
                }
                ForEach(0..<beads, id: \.self) { i in
                    let a = -Double.pi / 2 + 2 * Double.pi * Double(i) / Double(beads)
                    Circle().fill(i < lit ? beadGold : Color.white.opacity(0.25)).frame(width: beadR * 2, height: beadR * 2)
                        .offset(x: CGFloat(cos(a)) * (r - beadR - 1), y: CGFloat(sin(a)) * (r - beadR - 1))
                }
            }
            .frame(width: g.size.width, height: g.size.height)
        }
    }
}
