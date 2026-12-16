# Mongolain Games — Android WebView App

Native Kotlin Android Studio project (`com.mongolaingames.app`) wrapping the live Mongolain Games website (`https://mongolain-games.pages.dev/`) without modifying the original website source code, design, or branding.

## Requirements

- **JDK**: 17
- **Android SDK**: Compile/Target SDK 35 (Android 15), Minimum SDK 24 (Android 7.0)
- **Gradle / AGP**: Gradle 8.10.2 (wrapper included), Android Gradle Plugin 8.7.3, Kotlin 2.0.21

## Build Debug APK

```bash
cd android
./gradlew assembleDebug
```

Output:
`android/app/build/outputs/apk/debug/app-debug.apk`

## Run Unit Tests

```bash
cd android
./gradlew testDebugUnitTest
```

## Build Signed Release APK / AAB

1. Copy `keystore.properties.example` to `keystore.properties` (ignored by Git) and fill in `storeFile`, `storePassword`, `keyAlias`, and `keyPassword` — **or** export `RELEASE_STORE_FILE`, `RELEASE_STORE_PASSWORD`, `RELEASE_KEY_ALIAS`, and `RELEASE_KEY_PASSWORD` in CI.
2. Run:

```bash
./gradlew assembleRelease   # APK: app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease     # AAB: app/build/outputs/bundle/release/app-release.aab
```

## Optional: Automatic Google Sign-In Return (App Links)

Google blocks OAuth inside embedded Android WebViews, so Google Sign-In opens in **Chrome Custom Tabs**. Because Chrome Custom Tabs keeps a separate session store from WebView, publish the following file at `https://mongolain-games.pages.dev/.well-known/assetlinks.json` (Content-Type `application/json`) once you have your release keystore SHA-256 fingerprint so completed logins hand back straight into the app:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.mongolaingames.app",
      "sha256_cert_fingerprints": [
        "REPLACE_WITH_YOUR_SHA256_FINGERPRINT"
      ]
    }
  }
]
```

You can retrieve the SHA-256 fingerprint with:

```bash
keytool -list -v -keystore your-release-key.jks -alias your-key-alias
```
