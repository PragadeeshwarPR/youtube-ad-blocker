import SwiftUI

@main
struct YouTubeAdBlockerApp: App {
    var body: some Scene {
        WindowGroup {
            YouTubeWebView()
                .ignoresSafeArea()
        }
    }
}
