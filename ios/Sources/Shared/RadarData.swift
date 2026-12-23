import Foundation
import UIKit

enum RadarFeed {
    static let base = URL(string: "https://todo7ov.github.io/armeyski-radar/")!
    static let seasonURL = base.appending(path: "season-cards.json")
    static let dataURL = base.appending(path: "data.json")
    static let galleryURL = base.appending(path: "widget-feed.json")
    static let appURL = URL(string: "https://todo7ov.github.io/armeyski-radar/")!
}

struct SeasonCards: Decodable {
    let season: String?
    let count: Int
    let capacity: Int
    let percentage: Double?
    let sourceUpdated: String?
    let isOfficial: Bool?
}

struct MatchFeed: Decodable {
    let fixtures: [Fixture]?
    let match: Fixture?
}

struct Fixture: Decodable {
    let d: String?
    let ha: String?
    let opp: String?
    let comp: String?
    let venue: String?
    let note: String?
    let postponed: Bool?
    let dateOnly: Bool?
}

struct GalleryFeed: Decodable {
    let gallery: [GalleryPhoto]?
}

struct GalleryPhoto: Decodable {
    let path: String
    let title: String?
}

enum RadarService {
    static func decode<T: Decodable>(_ type: T.Type, from url: URL) async throws -> T {
        var request = URLRequest(url: url)
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.timeoutInterval = 15
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(type, from: data)
    }

    static func nextMatch(from feed: MatchFeed, now: Date = .now) -> Fixture? {
        let formatter = ISO8601DateFormatter()
        return (feed.fixtures ?? [])
            .filter { $0.postponed != true }
            .compactMap { fixture -> (Fixture, Date)? in
                guard let raw = fixture.d,
                      let date = formatter.date(from: raw),
                      date >= Calendar.current.startOfDay(for: now) else { return nil }
                return (fixture, date)
            }
            .sorted { $0.1 < $1.1 }
            .first?.0
    }

    static func image(for photo: GalleryPhoto) async -> UIImage? {
        let url = RadarFeed.base.appending(path: photo.path)
        do {
            var request = URLRequest(url: url)
            request.cachePolicy = .returnCacheDataElseLoad
            request.timeoutInterval = 15
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
            return UIImage(data: data)
        } catch {
            return nil
        }
    }

    static func formatDate(_ raw: String?) -> String {
        guard let raw, let date = ISO8601DateFormatter().date(from: raw) else { return "Очаква се дата" }
        return date.formatted(.dateTime.locale(Locale(identifier: "bg_BG")).weekday(.wide).day().month(.wide))
    }

    static func formatTime(_ raw: String?) -> String? {
        guard let raw, let date = ISO8601DateFormatter().date(from: raw) else { return nil }
        return date.formatted(.dateTime.hour().minute())
    }

    static func number(_ value: Int) -> String {
        value.formatted(.number.locale(Locale(identifier: "bg_BG")))
    }
}
