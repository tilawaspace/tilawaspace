import Foundation

struct Reciter: Identifiable {
    let id: String; let ar: String; let en: String; let everyayah: String; let islamic: String?
    let basmalaInFirst: Bool; let server: String?; let missing: [Int]?

    init(_ id: String, _ ar: String, _ en: String, _ everyayah: String,
         islamic: String? = nil, basmalaInFirst: Bool = false, server: String? = nil, missing: [Int]? = nil) {
        self.id = id; self.ar = ar; self.en = en; self.everyayah = everyayah
        self.islamic = islamic; self.basmalaInFirst = basmalaInFirst; self.server = server; self.missing = missing
    }

    static let all: [Reciter] = [
        Reciter("alafasy", "مشاري راشد العفاسي", "Mishary Rashid Alafasy", "Alafasy_128kbps", islamic: "128/ar.alafasy"),
        Reciter("husary", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "Husary_128kbps", islamic: "128/ar.husary"),
        Reciter("husary_muallim", "الحصري (المصحف المعلّم)", "Al-Husary (teaching)", "Husary_Muallim_128kbps"),
        Reciter("minshawi", "محمد صديق المنشاوي", "Mohamed Siddiq Al-Minshawi", "Minshawy_Murattal_128kbps", islamic: "128/ar.minshawi"),
        Reciter("abdulbasit", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "Abdul_Basit_Murattal_192kbps", islamic: "192/ar.abdulbasitmurattal"),
        Reciter("maher", "ماهر المعيقلي", "Maher Al-Muaiqly", "MaherAlMuaiqly128kbps", islamic: "128/ar.mahermuaiqly"),
        Reciter("sudais", "عبد الرحمن السديس", "Abdul Rahman Al-Sudais", "Abdurrahmaan_As-Sudais_192kbps", islamic: "192/ar.abdurrahmaansudais"),
        Reciter("shuraim", "سعود الشريم", "Saud Al-Shuraim", "Saood_ash-Shuraym_128kbps"),
        Reciter("ghamdi", "سعد الغامدي", "Saad Al-Ghamdi", "Ghamadi_40kbps"),
        Reciter("shatri", "أبو بكر الشاطري", "Abu Bakr Al-Shatri", "Abu_Bakr_Ash-Shaatree_128kbps"),
        Reciter("ajamy", "أحمد بن علي العجمي", "Ahmed Al-Ajmy", "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net", basmalaInFirst: true),
        Reciter("hudhaify", "علي الحذيفي", "Ali Al-Hudhaify", "Hudhaify_128kbps"),
        Reciter("dussary", "ياسر الدوسري", "Yasser Al-Dosari", "Yasser_Ad-Dussary_128kbps"),
        Reciter("qatami", "ناصر القطامي", "Nasser Al-Qatami", "Nasser_Alqatami_128kbps"),
        Reciter("budair", "صلاح البدير", "Salah Al-Budair", "Salah_Al_Budair_128kbps"),
        Reciter("basfar", "عبد الله بصفر", "Abdullah Basfar", "Abdullah_Basfar_192kbps"),
        Reciter("juhany", "عبد الله عواد الجهني", "Abdullah Al-Juhany", "Abdullaah_3awwaad_Al-Juhaynee_128kbps"),
        Reciter("ayyoub", "محمد أيوب", "Muhammad Ayyub", "Muhammad_Ayyoub_128kbps"),
        Reciter("jibreel", "محمد جبريل", "Muhammad Jibreel", "Muhammad_Jibreel_128kbps"),
    ]

    func audioURLs(surahs: [Surah], surah: Int, ayah: Int) -> [URL] {
        if let server {
            if let m = missing, m.contains(surah) { return Self.all[0].audioURLs(surahs: surahs, surah: surah, ayah: ayah) }
            return [URL(string: "\(APIClient.shared.baseURL)/quran/audio/\(server)/\(surah)/\(ayah).mp3")!]
        }
        let pad = { (n: Int) in String(format: "%03d", n) }
        var urls = [URL(string: "https://everyayah.com/data/\(everyayah)/\(pad(surah))\(pad(ayah)).mp3")!]
        if let islamic {
            let g = Self.globalAyah(surahs: surahs, surah: surah, ayah: ayah)
            urls.append(URL(string: "https://cdn.islamic.network/quran/audio/\(islamic)/\(g).mp3")!)
        }
        return urls
    }

    private static var cumulative: [Int]?
    static func globalAyah(surahs: [Surah], surah: Int, ayah: Int) -> Int {
        if cumulative == nil {
            var c = [0]; for s in surahs { c.append(c.last! + s.ayahs) }; cumulative = c
        }
        return cumulative![surah - 1] + ayah
    }
}
