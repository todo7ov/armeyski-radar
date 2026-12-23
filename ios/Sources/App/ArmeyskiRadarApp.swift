import SwiftUI
import WebKit

@main
struct ArmeyskiRadarApp: App {
    var body: some Scene {
        WindowGroup {
            RadarHomeView()
                .tint(Color(red: 0.78, green: 0.04, blue: 0.15))
        }
    }
}

struct RadarHomeView: View {
    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                Image(systemName: "shield.fill")
                    .font(.title2.bold())
                    .foregroundStyle(.red)
                Text("АРМЕЙСКИ РАДАР")
                    .font(.headline.weight(.black))
                Spacer()
            }
            .padding()
            RadarWebView(url: RadarFeed.appURL)
                .ignoresSafeArea(edges: .bottom)
        }
        .background(Color(.systemBackground))
    }
}

struct RadarWebView: UIViewRepresentable {
    let url: URL

    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView()
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.load(URLRequest(url: url))
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
