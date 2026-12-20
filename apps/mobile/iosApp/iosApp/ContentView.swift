import SwiftUI

struct ContentView: View {
    @ObservedObject private var auth = AuthManager.shared
    @State private var selectedTab = 0

    private let green = Color(hex: 0x147D60)

    var body: some View {
        TabView(selection: $selectedTab) {
            FeedView()
                .tabItem { Label("المجتمع", systemImage: "house.fill") }
                .tag(0)

            QuranView()
                .tabItem { Label("القرآن", systemImage: "book.fill") }
                .tag(1)

            PrayerView()
                .tabItem { Label("الصلاة", systemImage: "moon.stars.fill") }
                .tag(2)

            TasbihView()
                .tabItem { Label("التسبيح", systemImage: "circle.grid.3x3.fill") }
                .tag(3)

            ProfileView()
                .tabItem { Label("حسابي", systemImage: "person.fill") }
                .tag(4)
        }
        .tint(green)
        .environment(\.layoutDirection, .rightToLeft)
    }
}
