# Vertex Capture — ship publicly, test APK, and add Google ads

This guide assumes you already have the Expo project in this folder (`VertexCaptureApp`) and an Expo account.

---

## 1. One-time setup

1. **Install EAS CLI** (builds APK/AAB in the cloud; no Android Studio required on your machine):

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. **Link the project to Expo** (first time only):

   ```bash
   cd /path/to/VertexCaptureApp
   eas init
   ```

   If prompted, create a new Expo project or link an existing one. This writes `extra.eas.projectId` into `app.json` (or you can add it manually from the Expo dashboard).

3. **Replace placeholder store assets** — edit `assets/*.svg`, then run `npm run assets:png` to refresh `icon.png`, `adaptive-icon.png`, `splash.png`, `favicon.png` (Expo requires PNG for those paths; SVGs are the editable sources).

4. **Set your Android package name** in `app.json` under `expo.android.package` (e.g. `com.yourname.vertexcapture`). It must be unique on Google Play.

---

## 2. Build an APK for testers (Android)

This project already has a **`preview`** profile in `eas.json` with `"buildType": "apk"` so you get an installable APK (not only AAB).

```bash
cd VertexCaptureApp
eas build --platform android --profile preview
```

- Wait for the build on [expo.dev](https://expo.dev) → your project → **Builds**.
- Download the **APK** and share the link or file with testers (Oppo, Samsung, etc.).
- **Note:** Expo Go and a custom **development build** are different. For anything that uses **native** Google Ads, testers must install **your** APK/AAB, not Expo Go.

---

## 3. Google Play — make the app public

1. Create a **Google Play Console** developer account (one-time fee).
2. **Create app** → fill store listing (title, short/long description, screenshots, content rating, privacy policy URL).
3. **Privacy policy:** host a simple page stating: offline game, what data you collect (ads ID if you use AdMob), contact email. Required if you use ads or any analytics.
4. **Upload a release bundle:** for production, Play prefers **AAB** (Android App Bundle). Add a profile or adjust build:

   ```json
   // In eas.json under "production" → "android":
   "android": { "buildType": "app-bundle" }
   ```

   Then:

   ```bash
   eas build --platform android --profile production
   ```

5. **Internal testing** → **Closed testing** → **Production** rollout when ready.
6. **Signing:** EAS manages the upload key by default (`credentials.json` flow is automated in the cloud).

---

## 4. Google Mobile Ads (AdMob) — after each match

**Important:** The AdMob SDK is **native code**. It does **not** run inside the generic **Expo Go** app. You must use a **development build** or a **store/EAS build** that includes the native module.

### 4.1 AdMob console

1. Go to [Google AdMob](https://admob.google.com/) → **Apps** → Add app (Android / iOS).
2. Create an **Interstitial** or **Rewarded** ad unit for “after match” (interstitial is simplest: full-screen between Results and next action).
3. Note the **App ID** and **Ad unit ID**.

### 4.2 Install the React Native ads library

Use the community package that works with Expo config plugins:

```bash
npx expo install react-native-google-mobile-ads
```

Follow the official setup: [Expo + Google Mobile Ads](https://docs.page/invertase/react-native-google-mobile-ads) — add the **config plugin** to `app.json` with your Android and iOS AdMob **app IDs**:

```json
"plugins": [
  "expo-font",
  "expo-asset",
  [
    "react-native-google-mobile-ads",
    {
      "androidAppId": "ca-app-pub-xxxxxxxx~yyyyyyyyyy",
      "iosAppId": "ca-app-pub-xxxxxxxx~zzzzzzzzzz"
    }
  ]
]
```

Then run a **prebuild** once (or let EAS Build do it):

```bash
npx expo prebuild
```

For day-to-day dev with ads, use a **development build**:

```bash
eas build --profile development --platform android
```

Install that build on your device instead of Expo Go.

### 4.3 Where to show the ad (after match)

In [`src/screens/ResultsScreen.js`](src/screens/ResultsScreen.js), after the screen mounts (or when the user taps “Play again”), load and show an interstitial **once**, then navigate or reset UI.

Sketch (adapt to the library’s current API — check their docs):

```javascript
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-xxx/yyy';

// On mount or after results visible:
const interstitial = InterstitialAd.createForAdRequest(adUnitId);
interstitial.addAdEventListener(AdEventType.LOADED, () => interstitial.show());
interstitial.load();
```

- Use **Test IDs** while developing so you are not banned for invalid traffic.
- Only call `show()` after `LOADED`.
- Optionally delay “Play again / Home” until the ad is dismissed (`AdEventType.CLOSED`).

### 4.4 iOS

- Add **SKAdNetwork** and **App Tracking Transparency** entries if you target personalized ads (see AdMob + Apple docs).
- Repeat EAS build for iOS with the same plugin config.

---

## 5. Quick checklist before “public for everyone”

| Item | Done? |
|------|--------|
| Unique `android.package` + `ios.bundleIdentifier` | |
| Real icons / splash | |
| Privacy policy URL (required for ads) | |
| AdMob app + units created | |
| Test ads in dev; production IDs only in store build | |
| `eas build --platform android` (AAB) for Play | |
| Internal testers signed off (including low-end Android) | |

---

## 6. Useful commands

| Goal | Command |
|------|---------|
| Local dev (no ads in Expo Go unless you avoid native ads) | `npx expo start` |
| APK for friends | `eas build -p android --profile preview` |
| Store AAB | `eas build -p android --profile production` |
| Submit to Play (after configure) | `eas submit -p android` |
| Engine smoke tests | `node scripts/test-engine.js` |

---

## 7. Troubleshooting (Android touches / low-end phones)

Board taps use native `Pressable` overlays (not SVG `onPress`) so devices like Oppo A5 behave correctly. If anything still feels off, rebuild the APK after pulling the latest code.

If you want, the next step is to add the AdMob plugin + a small `ResultsScreen` interstitial wrapper in code — say the word and we can wire it in a follow-up change.
