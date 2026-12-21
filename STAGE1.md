# Stage 1 handover (ChatGPT + Sheraz + Claude)

**Baseline:** original main `f0f3cc63e807956da4911413e433f76c6a78b445` (16 Dec 2026).
**Scope:** only the isolated private repository. Do not push to shaz-arch/stremio-lite-. Do not reuse its signing secrets or deploy its list service.
**Implementation:** app/build.gradle.kts, AndroidManifest, app label, ClassicPlayerActivity.kt, Player.kt, Settings.kt, SignIn.kt, MainActivity.kt, Updates.kt; private CI workflow.
**Initial decision:** start with platform codecs, no bundled FFmpeg, no Compose. Preserve VLC as default. The shared account model is unchanged.

## Stage 1.1 – audio compatibility
Honor Android phone test: the bundled clip played with sound; two other streams played video normally but without sound. Exact audio codecs are not yet confirmed. The experiment now includes the same FFmpeg audio dependency as Modern, with software-audio priority on phones and platform priority on TVs. Audio format, selection and extension availability are reported via a brief toast and Android log tag `ClassicPlayerAudio`; no stream URLs are logged. Keep minSdk 22 and external fallback. CI and physical-device retesting are required.
- [x] Initial bundled clip audio verified on Honor phone.
- [ ] Re-test the same silent streams and report audio-format toast if silence remains.
- [ ] Verify TV stereo/surround output and older API 22 devices, including APK size/ABI compatibility.

## Stage 1.2 – match Modern audio setup
Honor phone: Stage 1.1 restored sound on The Simpsons; Clarkson's Farm still showed None and no initial audio message. User confirmed that the same stream plays with sound in Modern's internal player and original Classic with VLC. Actual codec remains unknown. Match Modern's renderer order and pre-build track selector, keep Stage 1.1 software-first as a local-only Settings toggle. Report zero audio tracks at READY as well as selected/supported formats and FFmpeg availability; last report is available via Settings, without storing URLs or title/account details. Retest both streams in default mode and software-first if needed. No other playback behavior or decoder dependency changes.

## Stage 2 – external subtitle test
Honor phone: user confirmed the previously silent Clarkson's Farm now has audio on Stage 1.2. Default native/software mode and Simpsons regression not separately confirmed. Stage 2 uses existing shared SubtitleFile and SubtitleRelay validation, limits candidates to three, attaches cached subtitles to the current MediaItem, keeps user-picked Off and existing VLC behavior. No core, Modern, Linux or production repo writes. Temporary signing remains until user sets up a dedicated key.
- [ ] Bundled clip: sound, English test captions, CC off/on, pause/seek and Back.
- [ ] Selected stream: subtitles from addon, embedded tracks and alternate candidates in CC menu.
- [ ] Explicit Off: no automatic subtitles, no external download.
- [ ] Unavailable/broken addon subtitles: playback without external text; Back while downloading must not start later.
- [ ] Retest Simpsons and Clarkson's Farm audio after subtitle changes; older Fire TV stability and memory use.

## Device checks
- [ ] APK installs alongside production Classic and Modern; separate label and data directories.
- [ ] Test without sign-in: bundled clip loads, pause/resume and seek work, Back returns to sign-in.
- [ ] Test remote OK, D-pad navigation, media keys, touch and background/foreground.
- [ ] Check responsiveness, startup, storage usage and audio on Fire OS Android 5.1 and a recent Android device.
- [ ] Using a test Stremio account, check internal playback of an authorised stream, resume, natural completion and early cancel.
- [ ] Confirm failure handling, existing VLC/Just Player choice, sleep timer, parental limits, and no false watched mark after early cancel.
- [ ] Confirm previous apps are unchanged; experimental app must not advertise the production update.

## Next stage
Port Modern's validated local subtitle downloads (up to three candidates), using existing SubtitleFetch, SubtitleFile, SubtitleRelay and Languages. Respect manual choice and explicit Off; add audio/text track selection before synchronization and styling. Verify actual codec support and audio output before expanding the port. Keep portable playback request/result fields separate from Android UI for a future web implementation.

Known limitations: no new external subtitle preparation in Stage 1; embedded selection only; Media3, bundled audio extension and device capabilities determine supported media. CI API lint and APK signature checks are not physical device tests. Account settings/history may sync to the same account if signed in, so initial testing should use no-sign-in clip or a separate account.
