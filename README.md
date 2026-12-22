# Stremonino Classic Experimental

Private experimental playback project, based on [Stremonino](https://github.com/shaz-arch/stremio-lite-) at `f0f3cc63e807956da4911413e433f76c6a78b445`. Original Modern, Classic and Linux remain read-only for this project. Claude's original architecture and shared core are preserved.

## Stage 2 – internal playback, audio and subtitles

- APK package `app.stremiolite.experimental` and label **Stremonino Experimental**.
- Minimum Android 5.1 (API 22); Media3 1.5.1 with plain Android PlayerView.
- Single player instance, play/pause, seek, Back, preferred English audio and embedded subtitle language selection.
- VLC remains the default; original external choices remain in place.
- Use **Test internal player (no sign-in)** on the sign-in page to play the bundled 20-second clip with a bundled English SRT subtitle test. The same test is available in Settings. It does not write watch history.
- For normal playback after signing in, it plays in this app by default (Settings → Player: **This app**; VLC and the others are still there). Existing shared account synchronization still applies: use a test account for regression testing.
- Manual external fallback is available from Settings; on an internal launch failure Classic tries VLC. Runtime errors use the existing retry path.
- Stage 1.1 adds Modern's Jellyfin FFmpeg audio extension (1.5.0+1). Stage 1.2 defaults to Modern's native-first renderer ordering and explicit track selector. Settings → Sound in this app's player switches locally to Stage 1.1's software-first mode if needed. Settings → Last thing played in this app reports detected/selected audio formats and extension availability, including no audio tracks detected. Video decoding is unchanged.
- Stage 2 downloads up to three same-language subtitle candidates (selected candidate first) using the existing shared validator, stores them temporarily in the app cache, and attaches validated SRT, WebVTT or ASS files to Media3. Use the CC button for text tracks and Off; embedded text remains available when no external candidate downloads. Explicit Off in the stream picker starts playback without subtitles. A failed sidecar before first playback triggers one embedded-only retry.
- Subtitle downloads may add startup time; subtitle offset, advanced styling, live format support, reconnection improvements and VIDAA are not included yet.

## Build / install

GitHub Actions runs compatibility checks and creates a signed debug APK. Successful main builds publish a private pre-release with the direct APK in Releases; the ZIP artifact remains available as a backup. Sign in to GitHub to download the private APK and sideload it.

Local build (JDK 17, Android SDK 35):
```sh
./gradlew :core:animalsnifferMain :app:lintDebug :app:assembleDebug
```
Output: `app/build/outputs/apk/debug/app-debug.apk`. Optional ADB: `adb install app/build/outputs/apk/debug/app-debug.apk`.

Test builds share one signing key (kept in the Actions cache), so they install over each other and the app updates itself (Settings → Check for updates). If the cache has lapsed, the next build needs the experimental app uninstalled first. Do not uninstall the original app. The updater only looks at this repo's test builds; production deep-link filters are disabled; original release/deployment workflows are not used. Drive OAuth callbacks are consequently out of scope in the experimental build.

## Handover / acceptance checks

See [STAGE1.md](STAGE1.md). Do not change original repo, Modern, Linux or core as part of this initial port. Stage 1 is not device-validated until tested on an old Fire TV Stick and a newer device.
