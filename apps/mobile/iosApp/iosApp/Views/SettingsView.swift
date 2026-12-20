import SwiftUI

struct SettingsView: View {
    @State private var showDeleteAlert = false

    var body: some View {
        List {
            Section(header: Text("الحساب")) {
                if let name = AuthManager.shared.currentUser?.name {
                    HStack { Text("الاسم"); Spacer(); Text(name).foregroundColor(.secondary) }
                }
                Button(role: .destructive) { AuthManager.shared.logout() } label: {
                    Label("تسجيل الخروج", systemImage: "rectangle.portrait.and.arrow.right")
                }
            }

            Section(header: Text("التطبيق")) {
                HStack { Text("الإصدار"); Spacer(); Text(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "").foregroundColor(.secondary) }
                HStack { Text("رقم البناء"); Spacer(); Text(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "").foregroundColor(.secondary) }
            }

            Section(header: Text("الخصوصية")) {
                Link(destination: URL(string: "https://tilawaspace.com/privacy")!) {
                    Label("سياسة الخصوصية", systemImage: "hand.raised")
                }
                Link(destination: URL(string: "https://tilawaspace.com/terms")!) {
                    Label("شروط الاستخدام", systemImage: "doc.text")
                }
            }

            Section {
                Button(role: .destructive) { showDeleteAlert = true } label: {
                    Label("حذف الحساب", systemImage: "trash").foregroundColor(.red)
                }
            }
        }
        .navigationTitle("الإعدادات").navigationBarTitleDisplayMode(.inline)
        .alert("حذف الحساب", isPresented: $showDeleteAlert) {
            Button("إلغاء", role: .cancel) {}
            Button("حذف", role: .destructive) { Task { await deleteAccount() } }
        } message: { Text("هل أنت متأكد؟ سيتم حذف حسابك وجميع بياناتك نهائيًا.") }
    }

    private func deleteAccount() async {
        do {
            try await APIClient.shared.postNoResponse("/auth/delete-account", body: [:])
            AuthManager.shared.logout()
        } catch {}
    }
}
