import SwiftUI
import WidgetKit
struct RadarEntry: TimelineEntry {
    let date: Date
    let match: RadarMatch?
}
struct RadarProvider: TimelineProvider {
    func placeholder(in context: Context) -> RadarEntry { RadarEntry(date: Date(), match: nil) }
    func getSnapshot(in context: Context, completion: @escaping (RadarEntry) -> Void) {
        RadarAPI.fetch { completion(RadarEntry(date: Date(), match: $0)) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<RadarEntry>) -> Void) {
        RadarAPI.fetch { match in
            let now = Date()
            let next = Calendar.current.date(byAdding: .minute, value: 30, to: now) ?? now.addingTimeInterval(1800)
            completion(Timeline(entries: [RadarEntry(date: now, match: match)], policy: .after(next)))
        }
    }
}
struct RadarView: View {
    let entry: RadarEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("АРМЕЙСКИ РАДАР").font(.caption.bold()).foregroundColor(Color(red: 1, green: 0.55, blue: 0.63))
            if let m = entry.match {
                Text("\(m.home) – \(m.away)").font(.headline).foregroundColor(.white)
                Text(m.status).font(.caption).foregroundColor(.white)
                if let comp = m.comp { Text(comp).font(.caption2).foregroundColor(.white) }
            } else {
                Text("Няма заредени данни").font(.headline).foregroundColor(.white)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(red: 0.20, green: 0.03, blue: 0.08))
        .widgetURL(RadarAPI.site)
    }
}
@main struct RadarWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ArmyRadar", provider: RadarProvider()) { RadarView(entry: $0) }
            .configurationDisplayName("Армейски радар")
            .description("Статус на следващия мач на ЦСКА.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
