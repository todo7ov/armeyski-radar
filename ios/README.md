# Армейски радар за iOS

Native iOS app + WidgetKit extension with three widgets:
- Season-card counter
- Rotating stadium gallery
- Next CSKA Sofia match

## Data
The extension reads the existing public JSON feeds from GitHub Pages:
- https://todo7ov.github.io/armeyski-radar/season-cards.json
- https://todo7ov.github.io/armeyski-radar/data.json
- https://todo7ov.github.io/armeyski-radar/widget-feed.json

Gallery images use the existing `assets/stadium/` files listed in `widget-feed.json`. No third-party app or service is required by the user.

## Build
Requires macOS, Xcode 16+, iOS 17 SDK and XcodeGen.

```sh
brew install xcodegen
cd ios
xcodegen generate
open ArmeyskiRadar.xcodeproj
```

Select the `ArmeyskiRadar` scheme, set the Apple Developer Team in Signing & Capabilities, then build to an iPhone or archive for App Store Connect.

## Widget refresh limits
WidgetKit controls refresh scheduling. The extension requests a refresh about every 30 minutes, but iOS may defer it. It is not a live/second-by-second feed. All three widgets can open the Armeyski Radar app when tapped.

## Publishing
An Apple Developer account, signing team, App Store Connect app record, privacy details and review are required to distribute it. This repository change does not itself publish or install the app.
