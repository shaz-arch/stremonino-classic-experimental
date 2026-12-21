# Stremonino Classic Experimental

Private experimental playback project, based on [Stremonino](https://github.com/shaz-arch/stremio-lite-) at `f0f3cc63e807956da4911413e433f76c6a78b445`. Original Modern, Classic and Linux remain read-only for this project. Claude's original architecture and shared core are preserved.

## Stage 1 – basic internal playback

- APK package `app.stremiolite.experimental` and label **Stremonino Experimental**.
- Minimum Android 5.1 (API 22); Media3 1.5.1 with plain Android PlayerView.
- Single player instance, play/pause, seek, Back, preferred English audio and embedded subtitle language selection.
- VLC remains the default; original external choices remain in place.
- Use **Test internal player (no sign-in)** on the sign-in page to play the bundled 20-second clip. The same test is available in Settings. It does not write watch history.
- For normal playback after signing in, select **Internal (experimental)** in Settings → Player. Existing shared account synchronization still applies: use a test account for regression testing.
- Manual external fallback is available from Settings; on an internal launch failure Classic tries VLC. Runtime errors use the existing retry path.
- Stage 2 will add Modern's downloaded external subtitle preparation and alternatives. Manual audio/subtitle menus, timing, FFmpeg decoder, live format support, reconnection improvements and VIDAA are not included in Stage 1.

## Build / install

GitHub Actions runs compatibility checks and creates a signed debug APK as a private downloadable artifact. Open the latest successful **Build Classic Experimental APK** action, download the artifact, unzip it, and sideload the APK.

Local build (JDK 17, Android SDK 35):
```sh
./gradlew :core:animalsnifferMain :app:lintDebug :app:assembleDebug
```
Output: `app/build/outputs/apk/debug/app-debug.apk`. Optional ADB: `adb install app/build/outputs/apk/debug/app-debug.apk`.

Debug signing keys may differ between CI runs, so a later experimental APK may require uninstalling the experimental app first. Do not uninstall the original app. The production updater and production deep-link filters are disabled; original release/deployment workflows are not used. Drive OAuth callbacks are consequently out of scope in the experimental build.

## Handover / acceptance checks

See [STAGE1.md](STAGE1.md). Do not change original repo, Modern, Linux or core as part of this initial port. Stage 1 is not device-validated until tested on an old Fire TV Stick and a newer device.
