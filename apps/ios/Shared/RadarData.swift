import Foundation
import UIKit

struct RadarFeed: Decodable {
    let capacity: Capacity
    let facts: [Fact]
    let gallery: [Photo]
    struct Capacity: Decodable { let league: Int; let uefa: Int }
    struct Fact: Decodable { let text: String; let source: String }
    struct Photo: Decodable { let path: String; let title: String }
}
struct RadarData: Decodable {
    let match: Match
    let estSold: Int?
    struct Match: Decodable {
        let home: String
        let away: String
        let comp: String?
        let venue: String?
        let kick: String?
        let postponed: Bool?
        var status: String {
            if postponed == true { return "Мачът е отложен. Датата предстои да бъде обявена." }
            if let kick = kick, let date = ISO8601DateFormatter().date(from: kick) {
                return date.formatted(date: .abbreviated, time: .shortened)
            }
            return comp ?? "Няма обявен час."
        }
        var homeUpcoming: Bool {
            guard postponed != true, home.contains("ЦСКА"), venue?.contains("Българска армия") == true,
                  let kick = kick, let date = ISO8601DateFormatter().date(from: kick) else { return false }
            return date > Date()
        }
    }
}
enum RadarAPI {
    static let site = URL(string: "https://todo7ov.github.io/armeyski-radar/")!
    static var day: Int { Int(Date().timeIntervalSince1970 / 86400) }
    static func bytes(_ path: String) async -> Data? {
        var request = URLRequest(url: site.appendingPathComponent(path), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        request.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else { return nil }
        return data
    }
    static func feed() async -> RadarFeed? {
        if let data = await bytes("widget-feed.json"), let feed = try? JSONDecoder().decode(RadarFeed.self, from: data) { return feed }
        guard let url = Bundle.main.url(forResource: "widget-feed", withExtension: "json"),
              let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(RadarFeed.self, from: data)
    }
    static func photo(_ path: String) async -> Data? {
        if let data = await bytes(path) { return data }
        let name = (path as NSString).lastPathComponent as NSString
        guard let url = Bundle.main.url(forResource: name.deletingPathExtension, withExtension: name.pathExtension, subdirectory: "WidgetPhotos") else { return nil }
        return try? Data(contentsOf: url)
    }
    static func match() async -> RadarData? {
        guard let data = await bytes("data.json") else { return nil }
        return try? JSONDecoder().decode(RadarData.self, from: data)
    }
}
