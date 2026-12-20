import SwiftUI

struct NotificationsView: View {
    @State private var notifications: [AppNotification] = []
    @State private var loading = true

    var body: some View {
        Group {
            if loading {
                ProgressView()
            } else if notifications.isEmpty {
                VStack(spacing: 12) {
                    Image(systemName: "bell.slash").font(.system(size: 44)).foregroundColor(.secondary)
                    Text("لا توجد إشعارات").foregroundColor(.secondary)
                }
            } else {
                List(notifications) { n in
                    HStack(spacing: 12) {
                        Image(systemName: iconFor(n.type ?? ""))
                            .foregroundColor(Color(hex: 0x147D60)).frame(width: 32)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(n.text ?? n.type ?? "").font(.subheadline)
                            Text(relativeTime(n.createdAt)).font(.caption).foregroundColor(.secondary)
                        }
                        Spacer()
                        if n.read != true { Circle().fill(Color(hex: 0x147D60)).frame(width: 8, height: 8) }
                    }.padding(.vertical, 4)
                }.listStyle(.plain)
            }
        }
        .navigationTitle("الإشعارات").navigationBarTitleDisplayMode(.inline)
        .task { await load() }
        .refreshable { await load() }
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            let res: NotificationsResponse = try await APIClient.shared.get("/notifications")
            notifications = res.notifications
        } catch {}
    }

    private func iconFor(_ type: String) -> String {
        switch type {
        case "like": return "heart.fill"
        case "comment": return "bubble.left.fill"
        case "follow": return "person.badge.plus"
        case "mention": return "at"
        default: return "bell.fill"
        }
    }
}
