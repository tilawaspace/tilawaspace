import Foundation

final class APIClient: ObservableObject {
    static let shared = APIClient()

    let baseURL: String
    @Published var token: String? { didSet { saveToken() } }

    private init() {
        baseURL = ProcessInfo.processInfo.environment["API_BASE_URL"] ?? "https://tilawaspace.com/api/v1"
        token = Self.loadToken()
    }

    var isLoggedIn: Bool { token != nil }

    private static let tokenKey = "com.tilawaspace.authToken"

    private static func loadToken() -> String? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: tokenKey, kSecReturnData as String: true]
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private func saveToken() {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: Self.tokenKey]
        SecItemDelete(q as CFDictionary)
        guard let token = token, let data = token.data(using: .utf8) else { return }
        var attrs = q; attrs[kSecValueData as String] = data
        SecItemAdd(attrs as CFDictionary, nil)
    }

    func clearToken() {
        token = nil
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrAccount as String: Self.tokenKey]
        SecItemDelete(q as CFDictionary)
    }

    private lazy var decoder: JSONDecoder = {
        let d = JSONDecoder(); d.keyDecodingStrategy = .convertFromSnakeCase; return d
    }()

    func request<T: Decodable>(_ method: String, _ path: String, body: [String: Any]? = nil, query: [String: String]? = nil) async throws -> T {
        var comps = URLComponents(string: "\(baseURL)\(path)")!
        if let q = query { comps.queryItems = q.map { URLQueryItem(name: $0.key, value: $0.value) } }
        var req = URLRequest(url: comps.url!)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let t = token { req.setValue("Bearer \(t)", forHTTPHeaderField: "Authorization") }
        if let body = body { req.httpBody = try JSONSerialization.data(withJSONObject: body) }
        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw APIError.network }
        guard (200..<300).contains(http.statusCode) else {
            if http.statusCode == 401 { await MainActor.run { self.clearToken() } }
            throw APIError.status(http.statusCode, String(data: data, encoding: .utf8))
        }
        return try decoder.decode(T.self, from: data)
    }

    func get<T: Decodable>(_ path: String, query: [String: String]? = nil) async throws -> T {
        try await request("GET", path, query: query)
    }

    func post<T: Decodable>(_ path: String, body: [String: Any]? = nil) async throws -> T {
        try await request("POST", path, body: body)
    }

    func delete(_ path: String) async throws {
        let _: EmptyResponse = try await request("DELETE", path)
    }

    func postNoResponse(_ path: String, body: [String: Any]? = nil) async throws {
        let _: EmptyResponse = try await request("POST", path, body: body)
    }
}

enum APIError: LocalizedError {
    case network, status(Int, String?)
    var errorDescription: String? {
        switch self {
        case .network: return "Network error"
        case .status(let code, let msg): return "Error \(code): \(msg ?? "")"
        }
    }
}
