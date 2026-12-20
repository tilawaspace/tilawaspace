import SwiftUI
import WidgetKit

struct TasbihView: View {
    @State private var snap = TasbihStoreIO.snapshot()

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)
    private let gold = Color(red: 0.89, green: 0.76, blue: 0.45)

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                if let step = snap.step { Text(step).font(.subheadline).foregroundColor(green).padding(.top) }

                Text(snap.text).font(.system(size: 22, weight: .bold, design: .serif))
                    .multilineTextAlignment(.center).padding(.horizontal).lineLimit(4)

                ZStack {
                    BeadRing(count: snap.count, target: snap.target).frame(width: 220, height: 220)
                    VStack(spacing: 2) {
                        Text(arabicNum(snap.count)).font(.system(size: 48, weight: .bold).monospacedDigit())
                        if snap.target > 0 { Text("/ \(arabicNum(snap.target))").font(.headline).foregroundColor(.secondary) }
                    }
                }
                .onTapGesture { TasbihStoreIO.tap(); reload() }

                HStack(spacing: 32) {
                    Button { TasbihStoreIO.undo(); reload() } label: {
                        VStack(spacing: 4) { Image(systemName: "arrow.uturn.backward.circle").font(.title2); Text("تراجع").font(.caption) }
                    }
                    Button { TasbihStoreIO.next(); reload() } label: {
                        VStack(spacing: 4) { Image(systemName: "forward.circle").font(.title2); Text("التالي").font(.caption) }
                    }
                }.foregroundColor(green)

                HStack(spacing: 24) {
                    VStack { Text(arabicNum(snap.today)).font(.headline); Text("اليوم").font(.caption).foregroundColor(.secondary) }
                    if snap.rounds > 0 {
                        VStack { Text(arabicNum(snap.rounds)).font(.headline); Text("الدورات").font(.caption).foregroundColor(.secondary) }
                    }
                }.padding(.top)

                Spacer()
            }.navigationTitle("السبحة")
        }
    }

    private func reload() {
        snap = TasbihStoreIO.snapshot()
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadTimelines(ofKind: "TasbihWidget") }
    }

    private func arabicNum(_ n: Int) -> String {
        if !snap.ar { return "\(n)" }
        let d = Array("٠١٢٣٤٥٦٧٨٩"); return String("\(n)".map { c in c.wholeNumberValue.map { d[$0] } ?? c })
    }
}
