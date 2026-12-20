import SwiftUI

struct FeedView: View {
    @State private var posts: [Post] = []
    @State private var cursor: String?
    @State private var loading = false
    @State private var showCompose = false

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottomTrailing) {
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(posts) { post in
                            PostCard(post: post, onLike: { toggleLike(post) })
                            Divider()
                        }
                        if cursor != nil { ProgressView().padding().onAppear { loadMore() } }
                    }
                }
                .refreshable { await refresh() }

                if APIClient.shared.isLoggedIn {
                    Button(action: { showCompose = true }) {
                        Image(systemName: "square.and.pencil").font(.title2).foregroundColor(.white)
                            .frame(width: 56, height: 56).background(green).clipShape(Circle()).shadow(radius: 4)
                    }.padding()
                }
            }
            .navigationTitle("مجتمع تلاوة")
            .sheet(isPresented: $showCompose) { ComposeView { await refresh() } }
            .task { if posts.isEmpty { await refresh() } }
        }
    }

    private func refresh() async {
        loading = true
        do {
            let res: FeedResponse = try await APIClient.shared.get("/posts", query: ["limit": "20"])
            posts = res.posts; cursor = res.nextCursor
        } catch {}
        loading = false
    }

    @Sendable private func loadMore() {
        guard let c = cursor, !loading else { return }
        loading = true
        Task {
            do {
                let res: FeedResponse = try await APIClient.shared.get("/posts", query: ["limit": "20", "cursor": c])
                posts.append(contentsOf: res.posts); cursor = res.nextCursor
            } catch {}
            loading = false
        }
    }

    private func toggleLike(_ post: Post) {
        guard let i = posts.firstIndex(where: { $0.id == post.id }) else { return }
        Task {
            do {
                let p = posts[i]
                if p.liked { try await APIClient.shared.delete("/posts/\(post.id)/like") }
                else { try await APIClient.shared.postNoResponse("/posts/\(post.id)/like") }
                posts[i] = Post(id: p.id, text: p.text, images: p.images, audio: p.audio, video: p.video, user: p.user,
                    likesCount: p.likesCount + (p.liked ? -1 : 1), commentsCount: p.commentsCount,
                    liked: !p.liked, bookmarked: p.bookmarked, createdAt: p.createdAt, evaluation: p.evaluation, type: p.type)
            } catch {}
        }
    }
}

struct PostCard: View {
    let post: Post
    var onLike: () -> Void = {}

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                AsyncImage(url: post.user.avatar.flatMap { URL(string: $0) }) { p in
                    if let img = p.image { img.resizable().scaledToFill() } else { Circle().fill(Color(.systemGray4)) }
                }.frame(width: 40, height: 40).clipShape(Circle())
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(post.user.name).font(.subheadline.bold())
                        if post.user.verified == true { Image(systemName: "checkmark.seal.fill").font(.caption).foregroundColor(.blue) }
                    }
                    Text(relativeTime(post.createdAt)).font(.caption).foregroundColor(.secondary)
                }
                Spacer()
            }
            if let text = post.text, !text.isEmpty { Text(text).font(.body) }
            if let images = post.images, !images.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(images.indices, id: \.self) { i in
                            AsyncImage(url: URL(string: images[i].url)) { p in
                                if let img = p.image { img.resizable().scaledToFill() } else { Rectangle().fill(Color(.systemGray5)) }
                            }.frame(width: images.count == 1 ? 300 : 200, height: 200).clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                    }
                }
            }
            HStack(spacing: 20) {
                Button(action: onLike) {
                    Label("\(post.likesCount)", systemImage: post.liked ? "heart.fill" : "heart")
                        .foregroundColor(post.liked ? .red : .secondary).font(.subheadline)
                }
                Label("\(post.commentsCount)", systemImage: "bubble.right").foregroundColor(.secondary).font(.subheadline)
                Spacer()
            }
        }.padding()
    }
}

struct ComposeView: View {
    let onPost: () async -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var text = ""
    @State private var posting = false
    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    var body: some View {
        NavigationStack {
            VStack {
                TextEditor(text: $text).padding(4).overlay(RoundedRectangle(cornerRadius: 8).stroke(Color(.systemGray4)))
                Spacer()
            }.padding()
            .navigationTitle("منشور جديد").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("إلغاء") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("نشر") {
                        posting = true
                        Task { try? await APIClient.shared.postNoResponse("/posts", body: ["text": text]); await onPost(); dismiss() }
                    }.disabled(text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || posting)
                }
            }
        }
    }
}

func relativeTime(_ iso: String) -> String {
    let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    guard let d = f.date(from: iso) ?? ISO8601DateFormatter().date(from: iso) else { return iso }
    let s = Date().timeIntervalSince(d)
    if s < 60 { return "الآن" } else if s < 3600 { return "\(Int(s/60))د" } else if s < 86400 { return "\(Int(s/3600))س" }
    return "\(Int(s/86400))ي"
}
