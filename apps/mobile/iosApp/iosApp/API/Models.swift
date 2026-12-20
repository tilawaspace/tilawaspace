import Foundation

struct AuthResponse: Codable { let token: String; let user: PublicUser }

struct PublicUser: Codable, Identifiable {
    let id: String; let name: String; let username: String?; let avatar: String?
    let bio: String?; let verified: Bool?
    let followersCount: Int?; let followingCount: Int?; let postsCount: Int?
}

struct MeResponse: Codable { let user: MeUser }

struct MeUser: Codable, Identifiable {
    let id: String; let name: String; let username: String?; let avatar: String?
    let bio: String?; let verified: Bool?; let email: String?
    let followersCount: Int?; let followingCount: Int?; let postsCount: Int?
    let notificationPrefs: NotificationPrefs?
}

struct NotificationPrefs: Codable {
    let likes: Bool?; let comments: Bool?; let follows: Bool?; let mentions: Bool?
}

struct FeedResponse: Codable { let posts: [Post]; let nextCursor: String? }

struct Post: Codable, Identifiable {
    let id: String; let text: String?; let images: [PostImage]?; let audio: PostAudio?
    let video: PostVideo?; let user: PostUser; let likesCount: Int; let commentsCount: Int
    let liked: Bool; let bookmarked: Bool; let createdAt: String
    let evaluation: PostEvaluation?; let type: String?
}

struct PostImage: Codable { let url: String; let width: Int?; let height: Int? }
struct PostAudio: Codable { let url: String; let duration: Double? }
struct PostVideo: Codable { let url: String; let thumbnail: String? }

struct PostUser: Codable, Identifiable {
    let id: String; let name: String; let username: String?; let avatar: String?; let verified: Bool?
}

struct PostEvaluation: Codable { let rating: Int?; let text: String? }

struct CommentsResponse: Codable { let comments: [Comment] }

struct Comment: Codable, Identifiable {
    let id: String; let text: String; let user: PostUser; let createdAt: String
    let likesCount: Int; let liked: Bool
}

struct SurahsResponse: Codable { let surahs: [Surah] }

struct Surah: Codable, Identifiable {
    var id: Int { number }
    let number: Int; let nameAr: String; let nameTranslit: String; let nameEn: String?
    let ayahs: Int; let type: String
}

struct SurahTextData: Decodable {
    let n: Int; let name: String; let type: String; let ayahs: [String]
}

struct NotificationsResponse: Codable { let notifications: [AppNotification]; let unread: Int }

struct AppNotification: Codable, Identifiable {
    let id: String; let type: String; let text: String?; let link: String?
    let actor: PostUser?; let read: Bool; let createdAt: String
}

struct KidsStoriesResponse: Codable { let stories: [KidsStory] }

struct KidsStory: Codable, Identifiable {
    let id: String; let title: String; let titleEn: String?; let cover: String?
    let category: String?; let pages: [StoryPage]?
}

struct StoryPage: Codable { let text: String; let image: String? }

struct SiteSettings: Codable { let links: SiteLinks?; let limits: SiteLimits? }
struct SiteLinks: Codable { let apps: AppLinks? }
struct AppLinks: Codable { let ios: String?; let android: String?; let apk: String?; let huawei: String? }
struct SiteLimits: Codable { let postMaxLength: Int?; let postMaxImages: Int? }

struct SearchResponse: Codable { let users: [PublicUser]?; let posts: [Post]? }

struct EmptyResponse: Decodable {}
