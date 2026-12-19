import SwiftUI
import UIKit
import UserNotifications
import Shared
import FirebaseCore
import FirebaseMessaging
import FirebaseAuth
import GoogleSignIn
import WidgetKit
import AuthenticationServices

/// App delegate: push notifications (Firebase Cloud Messaging over APNs), Google sign-in through
/// Firebase Auth, and notification taps. Everything Firebase-related only switches on when
/// GoogleService-Info.plist is in the app — without it the app runs normally without them.
final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate, MessagingDelegate, IosServices {
    private var firebaseReady = false

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        if Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
            FirebaseApp.configure()
            firebaseReady = true
            Messaging.messaging().delegate = self
            IosBridge.shared.firebaseReady = true
        }
        // Widgets work without Firebase; push and Google sign-in check firebaseReady.
        IosBridge.shared.services = self
        return true
    }

    // MARK: Push

    // MARK: IosServices (called from the shared Kotlin code)

    func requestPush() { DispatchQueue.main.async { self.registerForPush() } }

    func googleSignIn() { DispatchQueue.main.async { self.startGoogleSignIn() } }

    func googleSignOut() {
        guard firebaseReady else { return }
        try? Auth.auth().signOut()
        GIDSignIn.sharedInstance.signOut()
    }

    func appleSignIn() { DispatchQueue.main.async { self.startAppleSignIn() } }

    func reloadWidgets() {
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadAllTimelines() }
    }

    private func registerForPush() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else { return }
            DispatchQueue.main.async { UIApplication.shared.registerForRemoteNotifications() }
        }
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        guard firebaseReady else { return }
        Messaging.messaging().apnsToken = deviceToken
    }

    func messaging(_ messaging: Messaging, didReceiveRegistrationToken fcmToken: String?) {
        guard let token = fcmToken else { return }
        DispatchQueue.main.async { IosBridge.shared.onPushToken(token: token) }
    }

    /// Banners with sound also while the app is open (prayer alerts and pushes).
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }

    /// A tapped notification opens its screen ("link" comes with every push from the API).
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        if let link = response.notification.request.content.userInfo["link"] as? String {
            DispatchQueue.main.async { IosBridge.shared.openLink(link: link) }
        }
        completionHandler()
    }

    // MARK: Google sign-in

    private func topController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        var vc = scene?.windows.first(where: { $0.isKeyWindow })?.rootViewController ?? scene?.windows.first?.rootViewController
        while let presented = vc?.presentedViewController { vc = presented }
        return vc
    }

    private func finish(_ token: String?, _ error: String?) {
        DispatchQueue.main.async { IosBridge.shared.googleResult(token: token, error: error) }
    }

    private func startGoogleSignIn() {
        guard let clientID = FirebaseApp.app()?.options.clientID, let presenter = topController() else {
            self.finish(nil, "Google sign-in is not set up yet")
            return
        }
        GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: clientID)
        GIDSignIn.sharedInstance.signIn(withPresenting: presenter) { result, error in
            if let error = error as NSError? {
                let cancelled = error.code == GIDSignInError.canceled.rawValue
                self.finish(nil, cancelled ? nil : error.localizedDescription)
                return
            }
            guard let user = result?.user, let idToken = user.idToken?.tokenString else {
                self.finish(nil, "Google sign-in failed")
                return
            }
            // The API accepts Firebase ID tokens: sign in to Firebase with the Google credential first.
            let credential = GoogleAuthProvider.credential(withIDToken: idToken, accessToken: user.accessToken.tokenString)
            Auth.auth().signIn(with: credential) { authResult, error in
                if let error = error {
                    self.finish(nil, error.localizedDescription)
                    return
                }
                authResult?.user.getIDTokenForcingRefresh(true) { token, error in
                    self.finish(token, token == nil ? (error?.localizedDescription ?? "Google sign-in failed") : nil)
                }
            }
        }
    }
}

// MARK: Sign in with Apple (no Firebase needed: the API checks Apple's identity token itself)

extension AppDelegate: ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    func startAppleSignIn() {
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName, .email]
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        controller.performRequests()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        return scene?.windows.first(where: { $0.isKeyWindow }) ?? scene?.windows.first ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken, let idToken = String(data: tokenData, encoding: .utf8) else {
            appleFinish(nil, nil, nil, "Sign in with Apple failed")
            return
        }
        let code = cred.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }
        // Apple shares the name only the first time.
        var name: String? = nil
        if let n = cred.fullName {
            let s = PersonNameComponentsFormatter().string(from: n).trimmingCharacters(in: .whitespaces)
            if !s.isEmpty { name = s }
        }
        appleFinish(idToken, code, name, nil)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let cancelled = (error as? ASAuthorizationError)?.code == .canceled
        appleFinish(nil, nil, nil, cancelled ? nil : error.localizedDescription)
    }

    private func appleFinish(_ token: String?, _ code: String?, _ name: String?, _ error: String?) {
        DispatchQueue.main.async {
            IosBridge.shared.appleResult(idToken: token, authorizationCode: code, fullName: name, error: error)
        }
    }
}

@main
struct iOSApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            ContentView()
                .onOpenURL { url in
                    // Widgets: tilawaspace://open?link=/prayer
                    if url.scheme == "tilawaspace" {
                        let link = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "link" })?.value
                        if let link = link { IosBridge.shared.openLink(link: link) }
                    } else {
                        _ = GIDSignIn.sharedInstance.handle(url)
                    }
                }
        }
    }
}
