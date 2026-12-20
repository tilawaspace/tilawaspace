import SwiftUI
import AuthenticationServices
import FirebaseCore
import FirebaseMessaging
import FirebaseAuth
import GoogleSignIn

@MainActor
final class AuthManager: ObservableObject {
    static let shared = AuthManager()

    @Published var currentUser: MeUser?
    @Published var isLoading = true

    private let api = APIClient.shared

    var isLoggedIn: Bool { api.isLoggedIn && currentUser != nil }

    func bootstrap() async {
        guard api.isLoggedIn else { isLoading = false; return }
        do {
            let me: MeResponse = try await api.get("/auth/me")
            currentUser = me.user
        } catch {
            api.clearToken()
        }
        isLoading = false
    }

    func login(email: String, password: String) async throws {
        let res: AuthResponse = try await api.post("/auth/login", body: ["email": email, "password": password])
        api.token = res.token
        let me: MeResponse = try await api.get("/auth/me")
        currentUser = me.user
        registerPushToken()
    }

    func register(name: String, email: String, password: String) async throws {
        let res: AuthResponse = try await api.post("/auth/register", body: ["name": name, "email": email, "password": password])
        api.token = res.token
        let me: MeResponse = try await api.get("/auth/me")
        currentUser = me.user
        registerPushToken()
    }

    func handleGoogleSignIn(from presenter: UIViewController) {
        guard let clientID = FirebaseApp.app()?.options.clientID else { return }
        GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: clientID)
        GIDSignIn.sharedInstance.signIn(withPresenting: presenter) { [weak self] result, error in
            guard let self else { return }
            if let _ = error { return }
            guard let user = result?.user, let idToken = user.idToken?.tokenString else { return }
            let credential = GoogleAuthProvider.credential(withIDToken: idToken, accessToken: user.accessToken.tokenString)
            Auth.auth().signIn(with: credential) { authResult, _ in
                authResult?.user.getIDTokenForcingRefresh(true) { token, _ in
                    guard let token else { return }
                    Task { @MainActor in
                        do {
                            let res: AuthResponse = try await self.api.post("/auth/google", body: ["idToken": token])
                            self.api.token = res.token
                            let me: MeResponse = try await self.api.get("/auth/me")
                            self.currentUser = me.user
                            self.registerPushToken()
                        } catch {}
                    }
                }
            }
        }
    }

    func handleAppleSignIn(_ authorization: ASAuthorization) async {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken, let idToken = String(data: tokenData, encoding: .utf8) else { return }
        let code = cred.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }
        var name: String?
        if let n = cred.fullName {
            let s = PersonNameComponentsFormatter().string(from: n).trimmingCharacters(in: .whitespaces)
            if !s.isEmpty { name = s }
        }
        var body: [String: Any] = ["idToken": idToken]
        if let code { body["authorizationCode"] = code }
        if let name { body["name"] = name }
        do {
            let res: AuthResponse = try await api.post("/auth/apple", body: body)
            api.token = res.token
            let me: MeResponse = try await api.get("/auth/me")
            currentUser = me.user
            registerPushToken()
        } catch {}
    }

    func logout() {
        try? Auth.auth().signOut()
        GIDSignIn.sharedInstance.signOut()
        api.clearToken()
        currentUser = nil
    }

    func registerPushToken() {
        Messaging.messaging().token { token, _ in
            guard let token else { return }
            Task { try? await APIClient.shared.postNoResponse("/push/devices", body: ["token": token, "platform": "IOS", "provider": "FCM"]) }
        }
    }
}
