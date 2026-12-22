import SwiftUI
@main struct ArmyRadarApp: App {
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 18) {
                Text("Армейски радар").font(.largeTitle.bold())
                Text("Добави джаджата от менюто на началния екран.")
                Link("Отвори сайта", destination: RadarAPI.site)
            }.padding()
        }
    }
}
