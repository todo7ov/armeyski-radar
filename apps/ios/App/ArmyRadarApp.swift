import SwiftUI
import UIKit

@main struct ArmyRadarApp: App {
    var body: some Scene { WindowGroup { RadarHome() } }
}
struct RadarHome: View {
    @State private var feed: RadarFeed?
    @State private var data: RadarData?
    @State private var photoIndex = RadarAPI.day
    @State private var image: UIImage?
    @State private var tab = 0
    var body: some View {
        TabView(selection: $tab) {
            NavigationView {
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        if let m = data?.match {
                            Text(m.home + " – " + m.away).font(.title.bold())
                            Text(m.status)
                            if m.homeUpcoming, let sold = data?.estSold, sold > 0, let cap = feed?.capacity {
                                let total = m.comp?.contains("Лига на конференциите") == true ? cap.uefa : cap.league
                                Text("Оценка билети: " + String(min(100, Int(Double(sold) * 100 / Double(total)))) + "%")
                            }
                        } else { Text("Няма актуални данни за мача.") }
                        if let f = feed, !f.facts.isEmpty {
                            let fact = f.facts[RadarAPI.day % f.facts.count]
                            Text("Факт на деня").font(.headline)
                            Text(fact.text)
                            if let url = URL(string: fact.source) { Link("Източник", destination: url) }
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding()
                }.navigationTitle("Армейски радар")
            }.tabItem { Label("Мач", systemImage: "sportscourt") }.tag(0)
            NavigationView {
                VStack(spacing: 16) {
                    if let image = image { Image(uiImage: image).resizable().scaledToFit() }
                    if let f = feed, !f.gallery.isEmpty {
                        Text(f.gallery[photoIndex % f.gallery.count].title)
                        Button("Следваща снимка") { photoIndex += 1 }
                    }
                }.padding().navigationTitle("Галерия")
            }.tabItem { Label("Галерия", systemImage: "photo") }.tag(1)
            NavigationView {
                List {
                    Text("Задръж върху началния екран, избери добавяне на джаджа и потърси „Армейски радар“, „Факт за ЦСКА“ или „Снимка на Армията“.")
                }.navigationTitle("Джаджи")
            }.tabItem { Label("Джаджи", systemImage: "square.grid.2x2") }.tag(2)
        }
        .task {
            async let f = RadarAPI.feed()
            async let d = RadarAPI.match()
            feed = await f; data = await d
        }
        .task(id: photoIndex) {
            if let f = await RadarAPI.feed(), !f.gallery.isEmpty {
                let p = f.gallery[photoIndex % f.gallery.count]
                if let bytes = await RadarAPI.photo(p.path) { image = UIImage(data: bytes) }
            }
        }
    }
}
