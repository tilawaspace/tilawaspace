import SwiftUI
import UIKit
import UserNotifications
import FirebaseCore
import FirebaseMessaging
import FirebaseAuth
import GoogleSignIn
import WidgetKit
import AuthenticationServices
import Shared

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate, MessagingDelegate {
    private var firebaseReady = false

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        if Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
            FirebaseApp.configure()
            firebaseReady = true
            Messaging.messaging().delegate = self
        }
        IosBridge.shared.services = SwiftIosServices()
        IosBridge.shared.firebaseReady = firebaseReady
        registerForPush()
        return true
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
        IosBridge.shared.onPushToken(token: token)
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        if let link = response.notification.request.content.userInfo["link"] as? String {
            IosBridge.shared.openLink(link: link)
        }
        completionHandler()
    }
}

final class SwiftIosServices: NSObject, IosServices {
    func requestPush() {
        Messaging.messaging().token { token, _ in
            guard let token else { return }
            IosBridge.shared.onPushToken(token: token)
        }
    }

    func googleSignIn() {
        guard let clientID = FirebaseApp.app()?.options.clientID else {
            IosBridge.shared.googleResult(token: nil, error: "No client ID")
            return
        }
        GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: clientID)
        guard let vc = topViewController() else {
            IosBridge.shared.googleResult(token: nil, error: "No presenting view controller")
            return
        }
        GIDSignIn.sharedInstance.signIn(withPresenting: vc) { result, error in
            if let error {
                IosBridge.shared.googleResult(token: nil, error: error.localizedDescription)
                return
            }
            guard let user = result?.user, let idToken = user.idToken?.tokenString else {
                IosBridge.shared.googleResult(token: nil, error: nil)
                return
            }
            let credential = GoogleAuthProvider.credential(withIDToken: idToken, accessToken: user.accessToken.tokenString)
            Auth.auth().signIn(with: credential) { authResult, authError in
                if let authError {
                    IosBridge.shared.googleResult(token: nil, error: authError.localizedDescription)
                    return
                }
                authResult?.user.getIDTokenForcingRefresh(true) { token, tokenError in
                    IosBridge.shared.googleResult(token: token, error: tokenError?.localizedDescription)
                }
            }
        }
    }

    func googleSignOut() {
        try? Auth.auth().signOut()
        GIDSignIn.sharedInstance.signOut()
    }

    func appleSignIn() {
        let provider = ASAuthorizationAppleIDProvider()
        let request = provider.createRequest()
        request.requestedScopes = [.fullName, .email]
        let controller = ASAuthorizationController(authorizationRequests: [request])
        let delegate = AppleSignInDelegate()
        controller.delegate = delegate
        controller.presentationContextProvider = delegate
        AppleSignInDelegate.current = delegate
        controller.performRequests()
    }

    func reloadWidgets() {
        WidgetCenter.shared.reloadAllTimelines()
    }

    private func topViewController() -> UIViewController? {
        var vc = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow }?.rootViewController
        while let presented = vc?.presentedViewController { vc = presented }
        return vc
    }
}

final class AppleSignInDelegate: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    static var current: AppleSignInDelegate?

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? UIWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { Self.current = nil }
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken,
              let idToken = String(data: tokenData, encoding: .utf8) else {
            IosBridge.shared.appleResult(idToken: nil, authorizationCode: nil, fullName: nil, error: "No identity token")
            return
        }
        let code = cred.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }
        var name: String?
        if let n = cred.fullName {
            let s = PersonNameComponentsFormatter().string(from: n).trimmingCharacters(in: .whitespaces)
            if !s.isEmpty { name = s }
        }
        IosBridge.shared.appleResult(idToken: idToken, authorizationCode: code, fullName: name, error: nil)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { Self.current = nil }
        IosBridge.shared.appleResult(idToken: nil, authorizationCode: nil, fullName: nil, error: error.localizedDescription)
    }
}

@main
struct iOSApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            ContentView()
                .ignoresSafeArea(.all)
                .onOpenURL { url in
                    if url.scheme == "tilawaspace" {
                        if let link = URLComponents(url: url, resolvingAgainstBaseURL: false)?
                            .queryItems?.first(where: { $0.name == "link" })?.value {
                            IosBridge.shared.openLink(link: link)
                        }
                    } else {
                        _ = GIDSignIn.sharedInstance.handle(url)
                    }
                }
        }
    }
}
