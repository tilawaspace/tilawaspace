import SwiftUI
import CoreLocation

struct PrayerInfo: Identifiable {
    let id: String; let nameAr: String; let nameEn: String; let time: Date; let local: String
}

@MainActor
final class PrayerViewModel: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published var prayers: [PrayerInfo] = []
    @Published var nextPrayer: PrayerInfo?
    @Published var cityName = ""
    @Published var hijriDate = ""

    private let manager = CLLocationManager()

    override init() { super.init(); manager.delegate = self; manager.desiredAccuracy = kCLLocationAccuracyKilometer }

    func requestLocation() { manager.requestWhenInUseAuthorization(); manager.requestLocation() }

    func locationManager(_ m: CLLocationManager, didUpdateLocations ls: [CLLocation]) {
        guard let loc = ls.last else { return }
        Task { await fetchTimes(lat: loc.coordinate.latitude, lng: loc.coordinate.longitude) }
        CLGeocoder().reverseGeocodeLocation(loc) { p, _ in
            if let p = p?.first { self.cityName = [p.locality, p.country].compactMap { $0 }.joined(separator: ", ") }
        }
    }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {}

    private func fetchTimes(lat: Double, lng: Double) async {
        let f = DateFormatter(); f.dateFormat = "dd-MM-yyyy"; let today = f.string(from: Date())
        guard let url = URL(string: "https://api.aladhan.com/v1/timings/\(today)?latitude=\(lat)&longitude=\(lng)&method=5") else { return }
        do {
            let (data, _) = try await URLSession.shared.data(from: url)
            guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let d = json["data"] as? [String: Any], let timings = d["timings"] as? [String: String] else { return }

            if let hDate = d["date"] as? [String: Any], let hijri = hDate["hijri"] as? [String: Any],
               let hDay = hijri["day"] as? String, let hMonth = hijri["month"] as? [String: Any],
               let hMonthAr = hMonth["ar"] as? String, let hYear = hijri["year"] as? String {
                hijriDate = "\(hDay) \(hMonthAr) \(hYear)"
            }

            let names: [(String, String, String)] = [
                ("Fajr", "الفجر", "Fajr"), ("Sunrise", "الشروق", "Sunrise"), ("Dhuhr", "الظهر", "Dhuhr"),
                ("Asr", "العصر", "Asr"), ("Maghrib", "المغرب", "Maghrib"), ("Isha", "العشاء", "Isha")]
            let tf = DateFormatter(); tf.dateFormat = "HH:mm"
            let display = DateFormatter(); display.dateFormat = "h:mm a"
            var result: [PrayerInfo] = []
            for (key, ar, en) in names {
                guard let ts = timings[key], let parsed = tf.date(from: ts) else { continue }
                let cal = Calendar.current
                let full = cal.date(bySettingHour: cal.component(.hour, from: parsed), minute: cal.component(.minute, from: parsed), second: 0, of: Date())!
                result.append(PrayerInfo(id: key, nameAr: ar, nameEn: en, time: full, local: display.string(from: full)))
            }
            prayers = result
            nextPrayer = result.first(where: { $0.time > Date() && $0.id != "Sunrise" })
        } catch {}
    }
}

struct PrayerView: View {
    @StateObject private var vm = PrayerViewModel()

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)
    private let deepGreen = Color(red: 0.04, green: 0.27, blue: 0.21)
    private let gold = Color(red: 0.89, green: 0.76, blue: 0.45)

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    if let next = vm.nextPrayer {
                        VStack(spacing: 8) {
                            Text("الصلاة القادمة").font(.subheadline).foregroundColor(.white.opacity(0.8))
                            Text(next.nameAr).font(.title.bold()).foregroundColor(.white)
                            Text(next.local).font(.title2).foregroundColor(gold)
                            Text(next.time, style: .timer).font(.system(size: 32, weight: .bold).monospacedDigit()).foregroundColor(.white)
                        }
                        .frame(maxWidth: .infinity).padding(24)
                        .background(LinearGradient(colors: [green, deepGreen], startPoint: .topLeading, endPoint: .bottomTrailing))
                        .cornerRadius(20).padding(.horizontal)
                    }

                    if !vm.cityName.isEmpty {
                        HStack {
                            Image(systemName: "location.fill").font(.caption).foregroundColor(green)
                            Text(vm.cityName).font(.subheadline)
                            if !vm.hijriDate.isEmpty { Text("· \(vm.hijriDate)").font(.caption).foregroundColor(.secondary) }
                        }
                    }

                    VStack(spacing: 0) {
                        ForEach(vm.prayers) { p in
                            let isNext = p.id == vm.nextPrayer?.id
                            HStack {
                                Text(p.nameAr).font(.body.weight(isNext ? .bold : .regular))
                                Spacer()
                                Text(p.local).font(.body.weight(isNext ? .bold : .regular).monospacedDigit())
                            }
                            .foregroundColor(isNext ? green : .primary)
                            .padding(.horizontal).padding(.vertical, 14)
                            .background(isNext ? green.opacity(0.08) : Color.clear)
                            if p.id != vm.prayers.last?.id { Divider().padding(.horizontal) }
                        }
                    }
                    .background(Color(.systemBackground)).cornerRadius(16)
                    .shadow(color: .black.opacity(0.05), radius: 8).padding(.horizontal)

                    NavigationLink(destination: QiblaView()) {
                        HStack {
                            Image(systemName: "safari").font(.title2).foregroundColor(green)
                            VStack(alignment: .leading) { Text("اتجاه القبلة").font(.headline); Text("Qibla Direction").font(.caption).foregroundColor(.secondary) }
                            Spacer()
                            Image(systemName: "chevron.forward").foregroundColor(.secondary)
                        }.padding().background(Color(.systemBackground)).cornerRadius(16).shadow(color: .black.opacity(0.05), radius: 8)
                    }.buttonStyle(.plain).padding(.horizontal)
                }.padding(.vertical)
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("مواقيت الصلاة")
            .onAppear { vm.requestLocation() }
        }
    }
}
