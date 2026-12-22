import Foundation
struct RadarResponse: Decodable {
    let match: RadarMatch
}
struct RadarMatch: Decodable {
    let home: String
    let away: String
    let kick: String?
    let postponed: Bool?
    let comp: String?
    var status: String { postponed == true ? "Отложен · дата предстои" : (kick ?? "Дата предстои") }
}
enum RadarAPI {
    static let site = URL(string: "https://todo7ov.github.io/armeyski-radar/")!
    static func fetch(_ completion: @escaping (RadarMatch?) -> Void) {
        var request = URLRequest(url: site.appendingPathComponent("data.json"), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        URLSession.shared.dataTask(with: request) { data, _, _ in
            completion(data.flatMap { try? JSONDecoder().decode(RadarResponse.self, from: $0).match })
        }.resume()
    }
}
