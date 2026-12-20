import SwiftUI
import AuthenticationServices

struct AuthView: View {
    @ObservedObject private var auth = AuthManager.shared
    @State private var isRegister = false
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var error: String?
    @State private var loading = false

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                Image(systemName: "book.fill").font(.system(size: 60)).foregroundColor(green).padding(.top, 40)
                Text("مجتمع تلاوة").font(.system(size: 28, weight: .bold)).foregroundColor(green)
                Text("TilawaSpace").font(.headline).foregroundColor(.secondary)

                VStack(spacing: 14) {
                    if isRegister {
                        TextField("الاسم · Name", text: $name).textFieldStyle(.roundedBorder).textContentType(.name)
                    }
                    TextField("البريد · Email", text: $email)
                        .textFieldStyle(.roundedBorder).textContentType(.emailAddress).keyboardType(.emailAddress)
                        .autocorrectionDisabled().textInputAutocapitalization(.never)
                    SecureField("كلمة المرور · Password", text: $password)
                        .textFieldStyle(.roundedBorder).textContentType(isRegister ? .newPassword : .password)

                    if let error { Text(error).foregroundColor(.red).font(.caption).multilineTextAlignment(.center) }

                    Button(action: submit) {
                        Group {
                            if loading { ProgressView().tint(.white) }
                            else { Text(isRegister ? "إنشاء حساب · Register" : "تسجيل الدخول · Login") }
                        }
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(green).foregroundColor(.white).cornerRadius(12)
                    }.disabled(loading)
                }.padding(.horizontal, 24)

                divider

                VStack(spacing: 12) {
                    SignInWithAppleButton(.signIn) { $0.requestedScopes = [.fullName, .email] } onCompletion: {
                        if case .success(let auth) = $0 { Task { await AuthManager.shared.handleAppleSignIn(auth) } }
                    }
                    .signInWithAppleButtonStyle(.black).frame(height: 50).cornerRadius(12).padding(.horizontal, 24)

                    Button(action: googleSignIn) {
                        HStack { Image(systemName: "g.circle.fill").font(.title2); Text("Google تسجيل بحساب") }
                            .frame(maxWidth: .infinity).padding(.vertical, 12)
                            .background(Color(.systemGray6)).cornerRadius(12)
                    }.padding(.horizontal, 24)
                }

                Button(isRegister ? "لديك حساب؟ سجل الدخول" : "حساب جديد؟ سجل الآن") { isRegister.toggle(); error = nil }
                    .font(.footnote).padding(.bottom, 40)
            }
        }
    }

    private var divider: some View {
        HStack { Rectangle().fill(Color.secondary.opacity(0.3)).frame(height: 1); Text("أو").foregroundColor(.secondary).font(.caption); Rectangle().fill(Color.secondary.opacity(0.3)).frame(height: 1) }.padding(.horizontal, 24)
    }

    private func submit() {
        loading = true; error = nil
        Task {
            do {
                if isRegister { try await auth.register(name: name, email: email, password: password) }
                else { try await auth.login(email: email, password: password) }
            } catch { self.error = error.localizedDescription }
            loading = false
        }
    }

    private func googleSignIn() {
        guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene, let vc = scene.windows.first?.rootViewController else { return }
        auth.handleGoogleSignIn(from: vc)
    }
}
