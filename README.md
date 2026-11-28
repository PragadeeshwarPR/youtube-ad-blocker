# YouTube Ad Blocker

Blocks and skips YouTube ads in the mobile browser on **Android** and **iOS** (and on desktop).

It works in three layers:

1. **Strips ad data** (`adPlacements`, `playerAds`, `adSlots`) from YouTube's player responses before the player sees it.
2. **Hides ad containers** (banners, feed ads, promoted videos, overlays) with CSS.
3. **Skips any ad that slips through** by muting it, jumping to its end and clicking skip. It also dismisses the "ad blockers are not allowed" popup.

## Important limitation

No app or script can block ads inside the **official YouTube app** on Android or iOS, because the app is closed and cannot be modified. This project works for **YouTube in a browser** (`youtube.com`, `m.youtube.com`, `music.youtube.com`). Open YouTube in the browser, and add it to your home screen if you want an app-like icon.

## Install on Android

Pick a browser that supports extensions:

1. Install **Firefox for Android** (or Kiwi Browser / Microsoft Edge).
2. Install the **Violentmonkey** or **Tampermonkey** add-on.
3. Open the raw script and confirm the install prompt:
   <https://raw.githubusercontent.com/PragadeeshwarPR/youtube-ad-blocker/main/youtube-ad-blocker.user.js>
4. Open `m.youtube.com` and enable "Desktop site" if videos open the app instead.

*Alternative:* in Firefox, install **uBlock Origin** and add `filters/youtube-ad-blocker.txt` under *Settings → Filter lists → Import*.

## Install on iOS / iPadOS

1. Install the free **Userscripts** app from the App Store (or **Stay**).
2. Enable it in *Settings → Apps → Safari → Extensions → Userscripts* and allow `youtube.com`.
3. In the Userscripts app, set the scripts folder, then save `youtube-ad-blocker.user.js` into it.
4. Open `youtube.com` in Safari and tap the **aA** icon → **Userscripts** to confirm it is running.

*Alternative:* install **AdGuard** or **Wipr** for Safari and add the filter list.

## Files

| File | Purpose |
| --- | --- |
| `youtube-ad-blocker.user.js` | The userscript (Tampermonkey, Violentmonkey, Userscripts, Stay) |
| `filters/youtube-ad-blocker.txt` | uBlock Origin / AdGuard filter list |

## Notes

- YouTube changes its page often, so selectors and response fields may need updating over time. Issues and pull requests are welcome.
- Use of this project may conflict with YouTube's Terms of Service. You are responsible for how you use it. Consider YouTube Premium to support creators.

## License

MIT
