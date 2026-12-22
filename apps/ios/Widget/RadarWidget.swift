import SwiftUI
import WidgetKit
import UIKit

enum RadarMode { case auto, fact, photo }
struct RadarEntry: TimelineEntry {
    let date: Date
    let heading: String
    let body: String
    let image: UIImage?
    let link: URL
}
struct RadarProvider: TimelineProvider {
    let mode: RadarMode
    func placeholder(in context: Context) -> RadarEntry {
        RadarEntry(date: Date(), heading: "АРМЕЙСКИ РАДАР", body: "История от Армията", image: nil, link: RadarAPI.site)
    }
    func getSnapshot(in context: Context, completion: @escaping (RadarEntry) -> Void) {
        Task { completion(await makeEntry()) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<RadarEntry>) -> Void) {
        Task {
            let entry = await makeEntry()
            let next = Date().addingTimeInterval(1800)
            completion(Timeline(entries: [entry], policy: .after(next)))
        }
    }
    func makeEntry() async -> RadarEntry {
        async let feedRequest = RadarAPI.feed()
        async let matchRequest = RadarAPI.match()
        let feed = await feedRequest
        let data = await matchRequest
        let now = Date()
        guard let feed = feed, !feed.facts.isEmpty, !feed.gallery.isEmpty else { return RadarEntry(date: now, heading: "АРМЕЙСКИ РАДАР", body: "Няма заредени данни", image: nil, link: RadarAPI.site) }
        if mode == .photo {
            let p = feed.gallery[RadarAPI.day % feed.gallery.count]
            let imageData = await RadarAPI.photo(p.path)
            return RadarEntry(date: now, heading: "СНИМКА НА ДЕНЯ", body: p.title,
                image: imageData.flatMap { UIImage(data: $0) }, link: RadarAPI.site)
        }
        if mode == .auto, let data = data, data.match.homeUpcoming {
            let cap = data.match.comp?.contains("Лига на конференциите") == true ? feed.capacity.uefa : feed.capacity.league
            let sold = max(0, data.estSold ?? 0)
            let detail = sold > 0 ? "Оценка билети: \(min(100, Int((Double(sold) * 100 / Double(cap)).rounded())))%" : "Няма обявена бройка билети"
            return RadarEntry(date: now, heading: "ДОМАКИНСТВО", body: data.match.home + " – " + data.match.away + "\n" + detail, image: nil, link: RadarAPI.site)
        }
        let fact = feed.facts[RadarAPI.day % feed.facts.count]
        return RadarEntry(date: now, heading: "ФАКТ НА ДЕНЯ", body: fact.text, image: nil, link: URL(string: fact.source) ?? RadarAPI.site)
    }
}
struct RadarView: View {
    let entry: RadarEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(entry.heading).font(.caption2.bold()).foregroundColor(Color(red: 1, green: 0.55, blue: 0.63))
            if let image = entry.image {
                Image(uiImage: image).resizable().scaledToFill().frame(maxHeight: 100).clipped().cornerRadius(7)
            }
            Text(entry.body).font(.system(size: 14, weight: .semibold)).foregroundColor(.white).lineLimit(6)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(red: 0.20, green: 0.03, blue: 0.08))
        .widgetURL(entry.link)
    }
}
struct AutoWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ArmyAuto", provider: RadarProvider(mode: .auto)) { RadarView(entry: $0) }
            .configurationDisplayName("Армейски радар")
            .description("Запълване при домакинство или факт на деня.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
struct FactWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ArmyFact", provider: RadarProvider(mode: .fact)) { RadarView(entry: $0) }
            .configurationDisplayName("Факт за ЦСКА")
            .description("Всеки ден нов исторически факт.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
struct PhotoWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ArmyPhoto", provider: RadarProvider(mode: .photo)) { RadarView(entry: $0) }
            .configurationDisplayName("Снимка на Армията")
            .description("Ежедневна снимка от галерията.")
            .supportedFamilies([.systemMedium, .systemLarge])
    }
}
@main struct RadarWidgets: WidgetBundle {
    var body: some Widget { AutoWidget(); FactWidget(); PhotoWidget() }
}
