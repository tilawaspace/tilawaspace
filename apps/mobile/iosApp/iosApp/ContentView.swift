import SwiftUI

struct ContentView: View {
    @ObservedObject private var auth = AuthManager.shared
    @State private var selectedTab = 0
    @State private var showCompose = false

    private let green = Color(hex: 0x147D60)

    var body: some View {
        TabView(selection: $selectedTab) {
            FeedView()
                .tabItem { Label("الرئيسية", systemImage: "house.fill") }
                .tag(0)

            QuranView()
                .tabItem { Label("المصحف", systemImage: "book.fill") }
                .tag(1)

            Text("")
                .tabItem { Label("نشر", systemImage: "plus.circle.fill") }
                .tag(2)

            PrayerView()
                .tabItem { Label("الصلاة", systemImage: "moon.stars.fill") }
                .tag(3)

            ProfileView()
                .tabItem { Label("حسابي", systemImage: "person.fill") }
                .tag(4)
        }
        .tint(green)
        .environment(\.layoutDirection, .rightToLeft)
        .onChange(of: selectedTab) { tab in
            if tab == 2 {
                selectedTab = 0
                if APIClient.shared.isLoggedIn {
                    showCompose = true
                }
            }
        }
        .sheet(isPresented: $showCompose) {
            ComposeView { }
        }
    }
}
