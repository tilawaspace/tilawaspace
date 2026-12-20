import SwiftUI

struct ProfileView: View {
    @StateObject private var vm = ProfileViewModel()

    var body: some View {
        NavigationStack {
            Group {
                if AuthManager.shared.token == nil {
                    AuthView()
                } else if vm.loading {
                    ProgressView()
                } else if let u = vm.user {
                    ScrollView {
                        VStack(spacing: 20) {
                            if let av = u.avatar, let url = URL(string: av) {
                                AsyncImage(url: url) { p in
                                    if let img = p.image { img.resizable().scaledToFill() }
                                    else { Circle().fill(Color(.systemGray4)) }
                                }.frame(width: 90, height: 90).clipShape(Circle())
                            } else {
                                Circle().fill(Color(hex: 0x147D60)).frame(width: 90, height: 90)
                                    .overlay(Text(String((u.name ?? "?").prefix(1))).font(.title).foregroundColor(.white))
                            }
                            Text(u.name ?? "").font(.title2.bold())
                            if let bio = u.bio, !bio.isEmpty { Text(bio).foregroundColor(.secondary).multilineTextAlignment(.center).padding(.horizontal) }
                            HStack(spacing: 32) {
                                statItem(value: u.followersCount ?? 0, label: "متابعون")
                                statItem(value: u.followingCount ?? 0, label: "متابَعون")
                                statItem(value: u.postsCount ?? 0, label: "منشورات")
                            }
                            Divider()
                            if vm.posts.isEmpty {
                                Text("لا توجد منشورات بعد").foregroundColor(.secondary).padding(.top, 40)
                            } else {
                                LazyVStack(spacing: 12) {
                                    ForEach(vm.posts) { post in PostCard(post: post) }
                                }
                            }
                        }.padding()
                    }
                    .refreshable { await vm.load() }
                    .navigationTitle("حسابي")
                    .toolbar {
                        ToolbarItem(placement: .topBarLeading) { NavigationLink(destination: NotificationsView()) { Image(systemName: "bell").foregroundColor(Color(hex: 0x147D60)) } }
                        ToolbarItem(placement: .topBarTrailing) { NavigationLink(destination: SettingsView()) { Image(systemName: "gearshape").foregroundColor(Color(hex: 0x147D60)) } }
                    }
                } else {
                    VStack(spacing: 16) {
                        Text("تعذر تحميل الملف الشخصي").foregroundColor(.secondary)
                        Button("إعادة المحاولة") { Task { await vm.load() } }.foregroundColor(Color(hex: 0x147D60))
                    }
                }
            }
            .task { await vm.load() }
        }
    }

    private func statItem(value: Int, label: String) -> some View {
        VStack(spacing: 4) { Text("\(value)").font(.headline); Text(label).font(.caption).foregroundColor(.secondary) }
    }
}

@MainActor
class ProfileViewModel: ObservableObject {
    @Published var user: MeUser?
    @Published var posts: [Post] = []
    @Published var loading = false

    func load() async {
        guard AuthManager.shared.token != nil else { return }
        loading = true
        defer { loading = false }
        do {
            let me: MeResponse = try await APIClient.shared.get("/auth/me")
            user = me.user
            let feed: FeedResponse = try await APIClient.shared.get("/posts?authorId=\(me.user.id)")
            posts = feed.posts
        } catch {}
    }
}
