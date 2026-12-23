import WidgetKit
import SwiftUI
import UIKit

struct SeasonEntry: TimelineEntry {
    let date: Date
    let count: Int
    let capacity: Int
    let season: String
    let updated: String
    let stale: Bool
}

struct MatchEntry: TimelineEntry {
    let date: Date
    let opponent: String
    let competition: String
    let matchDate: String
    let time: String
    let venue: String
    let home: Bool
    let confirmedTime: Bool
}

struct GalleryEntry: TimelineEntry {
    let date: Date
    let image: UIImage?
    let title: String
    let index: Int
}

struct SeasonProvider: TimelineProvider {
    func placeholder(in context: Context) -> SeasonEntry {
        SeasonEntry(date: .now, count: 15524, capacity: 16465, season: "2026/27", updated: "Обновяване", stale: false)
    }
    func getSnapshot(in context: Context, completion: @escaping (SeasonEntry) -> Void) {
        Task { completion(await load()) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<SeasonEntry>) -> Void) {
        Task {
            let entry = await load()
            completion(Timeline(entries: [entry], policy: .after(.now.addingTimeInterval(30 * 60))))
        }
    }
    private func load() async -> SeasonEntry {
        do {
            let data = try await RadarService.decode(SeasonCards.self, from: RadarFeed.seasonURL)
            return SeasonEntry(date: .now, count: data.count, capacity: data.capacity,
                               season: data.season ?? "Сезон", updated: data.sourceUpdated ?? "",
                               stale: false)
        } catch {
            return SeasonEntry(date: .now, count: 0, capacity: 0, season: "Сезонни карти",
                               updated: "Няма връзка с данните", stale: true)
        }
    }
}

struct MatchProvider: TimelineProvider {
    func placeholder(in context: Context) -> MatchEntry {
        MatchEntry(date: .now, opponent: "Следващ съперник", competition: "Програма на ЦСКА",
                   matchDate: "Проверка на програмата", time: "", venue: "", home: true, confirmedTime: false)
    }
    func getSnapshot(in context: Context, completion: @escaping (MatchEntry) -> Void) {
        Task { completion(await load()) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MatchEntry>) -> Void) {
        Task {
            let entry = await load()
            completion(Timeline(entries: [entry], policy: .after(.now.addingTimeInterval(30 * 60))))
        }
    }
    private func load() async -> MatchEntry {
        do {
            let feed = try await RadarService.decode(MatchFeed.self, from: RadarFeed.dataURL)
            guard let match = RadarService.nextMatch(from: feed) else {
                return MatchEntry(date: .now, opponent: "Няма потвърден следващ мач",
                                  competition: "Ще обновим програмата при нова информация",
                                  matchDate: "Очаква се", time: "", venue: "", home: true, confirmedTime: false)
            }
            let raw = match.d ?? ""
            let time = RadarService.formatTime(raw)
            return MatchEntry(date: .now, opponent: match.opp ?? "Съперникът предстои",
                              competition: match.comp ?? "Мач на ЦСКА",
                              matchDate: RadarService.formatDate(raw), time: time ?? "",
                              venue: match.venue ?? "", home: match.ha == "H",
                              confirmedTime: time != nil && match.dateOnly != true)
        } catch {
            return MatchEntry(date: .now, opponent: "Няма връзка с програмата",
                              competition: "Опитай отново по-късно", matchDate: "",
                              time: "", venue: "", home: true, confirmedTime: false)
        }
    }
}

struct GalleryProvider: TimelineProvider {
    func placeholder(in context: Context) -> GalleryEntry {
        GalleryEntry(date: .now, image: nil, title: "Българска армия", index: 0)
    }
    func getSnapshot(in context: Context, completion: @escaping (GalleryEntry) -> Void) {
        Task { completion(await load().first ?? placeholder(in: context)) }
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<GalleryEntry>) -> Void) {
        Task {
            let entries = await load()
            completion(Timeline(entries: entries.isEmpty ? [placeholder(in: context)] : entries,
                                policy: .after(.now.addingTimeInterval(3 * 60 * 60))))
        }
    }
    private func load() async -> [GalleryEntry] {
        do {
            let feed = try await RadarService.decode(GalleryFeed.self, from: RadarFeed.galleryURL)
            let photos = feed.gallery ?? []
            return await withTaskGroup(of: GalleryEntry?.self) { group in
                for (index, photo) in photos.enumerated() {
                    group.addTask {
                        guard let image = await RadarService.image(for: photo) else { return nil }
                        return GalleryEntry(date: .now.addingTimeInterval(Double(index) * 30 * 60),
                                            image: image, title: photo.title ?? "Българска армия", index: index)
                    }
                }
                var values: [GalleryEntry] = []
                for await entry in group { if let entry { values.append(entry) } }
                return values.sorted { $0.index < $1.index }
            }
        } catch {
            return []
        }
    }
}

struct SeasonWidgetView: View {
    let entry: SeasonEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Label("АБОНАМЕНТНИ КАРТИ", systemImage: "ticket.fill")
                .font(.system(size: 9, weight: .heavy))
                .lineLimit(1)
            Spacer(minLength: 0)
            Text(entry.count > 0 ? RadarService.number(entry.count) : "—")
                .font(.system(size: 29, weight: .black, design: .rounded))
                .minimumScaleFactor(0.65)
                .lineLimit(1)
            HStack(spacing: 3) {
                Text(entry.season)
                Spacer(minLength: 0)
                if entry.capacity > 0 { Text("\(Int((Double(entry.count) / Double(entry.capacity) * 100).rounded()))%") }
            }
            .font(.system(size: 10, weight: .semibold))
            .foregroundStyle(.secondary)
            if entry.capacity > 0 {
                ProgressView(value: min(1, Double(entry.count) / Double(entry.capacity)))
                    .tint(.red)
            }
            if !entry.updated.isEmpty {
                Text("Източник: " + entry.updated)
                    .font(.system(size: 7))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            if entry.stale { Text("Данните не са обновени").font(.system(size: 8)).foregroundStyle(.secondary) }
        }
        .padding()
        .containerBackground(Color(.secondarySystemBackground), for: .widget)
        .widgetURL(RadarFeed.appURL)
    }
}

struct MatchWidgetView: View {
    let entry: MatchEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Label("СЛЕДВАЩ МАЧ", systemImage: "calendar")
                    .font(.system(size: 9, weight: .heavy))
                Spacer()
                Text(entry.home ? "ДОМАКИН" : "ГОСТ")
                    .font(.system(size: 8, weight: .bold))
                    .foregroundStyle(.red)
            }
            Spacer(minLength: 0)
            Text("ЦСКА")
                .font(.system(size: 13, weight: .black))
                .foregroundStyle(.red)
            Text(entry.opponent)
                .font(.system(size: 19, weight: .black))
                .lineLimit(1)
                .minimumScaleFactor(0.65)
            Text(entry.competition)
                .font(.system(size: 10, weight: .medium))
                .foregroundStyle(.secondary)
                .lineLimit(1)
            Spacer(minLength: 0)
            Text(entry.matchDate + (entry.confirmedTime ? " · " + entry.time : ""))
                .font(.system(size: 11, weight: .bold))
                .lineLimit(1)
            if !entry.confirmedTime { Text("Часът не е потвърден").font(.system(size: 8)).foregroundStyle(.secondary) }
        }
        .padding()
        .containerBackground(Color(.secondarySystemBackground), for: .widget)
        .widgetURL(RadarFeed.appURL)
    }
}

struct GalleryWidgetView: View {
    let entry: GalleryEntry
    var body: some View {
        ZStack(alignment: .bottomLeading) {
            if let image = entry.image {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                LinearGradient(colors: [.black, .red.opacity(0.8)], startPoint: .top, endPoint: .bottom)
                Image(systemName: "sportscourt.fill").font(.system(size: 42)).foregroundStyle(.white.opacity(0.25))
            }
            LinearGradient(colors: [.clear, .black.opacity(0.8)], startPoint: .center, endPoint: .bottom)
            Text(entry.title.uppercased())
                .font(.system(size: 10, weight: .black))
                .foregroundStyle(.white)
                .padding(10)
                .lineLimit(1)
        }
        .clipped()
        .containerBackground(.black, for: .widget)
        .widgetURL(RadarFeed.appURL)
    }
}

struct SeasonCardsWidget: Widget {
    let kind = "SeasonCardsWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SeasonProvider()) { SeasonWidgetView(entry: $0) }
            .configurationDisplayName("Абонаментни карти")
            .description("Брояч на абонаментните карти на ЦСКА.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
struct NextMatchWidget: Widget {
    let kind = "NextMatchWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: MatchProvider()) { MatchWidgetView(entry: $0) }
            .configurationDisplayName("Следващ мач")
            .description("Дата, час и съперник на следващия мач.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
struct ArmyGalleryWidget: Widget {
    let kind = "ArmyGalleryWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: GalleryProvider()) { GalleryWidgetView(entry: $0) }
            .configurationDisplayName("Снимки от Армията")
            .description("Автоматично сменяща се галерия от стадиона и публиката.")
            .supportedFamilies([.systemMedium, .systemLarge])
    }
}

@main
struct RadarWidgetBundle: WidgetBundle {
    var body: some Widget {
        SeasonCardsWidget()
        ArmyGalleryWidget()
        NextMatchWidget()
    }
}
