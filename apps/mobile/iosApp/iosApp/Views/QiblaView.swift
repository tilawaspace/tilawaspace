import SwiftUI
import CoreLocation

@MainActor
final class QiblaViewModel: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published var qiblaAngle: Double = 0
    @Published var heading: Double = 0
    @Published var hasLocation = false

    private let manager = CLLocationManager()

    override init() { super.init(); manager.delegate = self }

    func start() {
        manager.requestWhenInUseAuthorization()
        manager.requestLocation()
        if CLLocationManager.headingAvailable() { manager.startUpdatingHeading() }
    }

    func stop() { manager.stopUpdatingHeading() }

    func locationManager(_ m: CLLocationManager, didUpdateLocations ls: [CLLocation]) {
        guard let l = ls.last else { return }
        hasLocation = true
        let kaabaLat = 21.4225 * .pi / 180, kaabaLng = 39.8262 * .pi / 180
        let lat1 = l.coordinate.latitude * .pi / 180, dLng = kaabaLng - l.coordinate.longitude * .pi / 180
        let y = sin(dLng) * cos(kaabaLat)
        let x = cos(lat1) * sin(kaabaLat) - sin(lat1) * cos(kaabaLat) * cos(dLng)
        qiblaAngle = atan2(y, x) * 180 / .pi
    }

    func locationManager(_ m: CLLocationManager, didUpdateHeading h: CLHeading) { heading = h.trueHeading }
    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {}
}

struct QiblaView: View {
    @StateObject private var vm = QiblaViewModel()
    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    var body: some View {
        VStack(spacing: 24) {
            if vm.hasLocation {
                ZStack {
                    Circle().stroke(green.opacity(0.2), lineWidth: 3).frame(width: 260, height: 260)
                    Image(systemName: "arrow.up").font(.system(size: 80, weight: .bold)).foregroundColor(green)
                        .rotationEffect(.degrees(vm.qiblaAngle - vm.heading))
                    Text("🕋").font(.system(size: 32)).offset(y: -120).rotationEffect(.degrees(vm.qiblaAngle - vm.heading))
                }.animation(.easeInOut(duration: 0.3), value: vm.heading)

                Text("\(Int(vm.qiblaAngle))°").font(.system(size: 32, weight: .bold).monospacedDigit()).foregroundColor(green)
                Text("وجّه الهاتف نحو اتجاه السهم").font(.subheadline).foregroundColor(.secondary)
            } else {
                ProgressView()
                Text("جارٍ تحديد الموقع...").foregroundColor(.secondary)
            }
        }
        .navigationTitle("اتجاه القبلة")
        .onAppear { vm.start() }
        .onDisappear { vm.stop() }
    }
}
