# Stage 1 handover (ChatGPT + Sheraz + Claude)

**Baseline:** original main `f0f3cc63e807956da4911413e433f76c6a78b445` (16 Dec 2026).
**Scope:** only the isolated private repository. Do not push to shaz-arch/stremio-lite-. Do not reuse its signing secrets or deploy its list service.
**Implementation:** app/build.gradle.kts, AndroidManifest, app label, ClassicPlayerActivity.kt, Player.kt, Settings.kt, SignIn.kt, MainActivity.kt, Updates.kt; private CI workflow.
**Decision:** start with platform codecs, no bundled FFmpeg, no Compose. Preserve VLC as default. The shared account model is unchanged.

## Device checks
- [ ] APK installs alongside production Classic and Modern; separate label and data directories.
- [ ] Test without sign-in: bundled clip loads, pause/resume and seek work, Back returns to sign-in.
- [ ] Test remote OK, D-pad navigation, media keys, touch and background/foreground.
- [ ] Check responsiveness, startup, storage usage and audio on Fire OS Android 5.1 and a recent Android device.
- [ ] Using a test Stremio account, check internal playback of an authorised stream, resume, natural completion and early cancel.
- [ ] Confirm failure handling, existing VLC/Just Player choice, sleep timer, parental limits, and no false watched mark after early cancel.
- [ ] Confirm previous apps are unchanged; experimental app must not advertise the production update.

## Next stage
Port Modern's validated local subtitle downloads (up to three candidates), using existing SubtitleFetch, SubtitleFile, SubtitleRelay and Languages. Respect manual choice and explicit Off; add audio/text track selection before synchronization and styling. Verify actual codec support before deciding whether FFmpeg is needed. Keep portable playback request/result fields separate from Android UI for a future web implementation.

Known limitations: no new external subtitle preparation in Stage 1; embedded selection only; Android device decoding capabilities determine supported media. CI API lint and APK signature checks are not physical device tests. Account settings/history may sync to the same account if signed in, so initial testing should use no-sign-in clip or a separate account.
