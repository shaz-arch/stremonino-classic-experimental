# Stremonino VIDAA playback probe 0.2

Target: Hisense 50A7100FTUK firmware P0220. Standalone HTML5/ES5 test, separated from Android. No account login, no add-on calls, no stream proxy, and no production repository changes. The original five clips remain synthetic 12-second 640×360 test patterns; WebVTT captions are same-origin. Additional performance fixtures are described below.

## Hisense device validation — 21 December 2026

- Device: 50A7100FTUK, firmware V0000.01.00F.P0220.
- Public hosted copy of this 0.1 probe tested on the actual TV.
- Browser user agent reports FreeBSD/Viera, Gecko/Firefox 68.0; this is the advertised identity, not conclusive proof of the underlying engine.
- Browser viewport: 1280×720. MediaSource API present. HLS native capability: "maybe" (not yet tested).
- All five clips report "Ended" and canPlayType "probably" in the photographed report. The manual check fields in the photo remain "?"; Sheraz separately confirmed all five played picture, sound and external subtitles successfully.

| Fixture | Picture | Audio | WebVTT |
|---|---|---|---|
| MP4 H.264 / AAC | Pass | Pass | Pass |
| MP4 H.265 / AAC | Pass | Pass | Pass |
| MP4 H.264 / E-AC-3 | Pass | Pass | Pass |
| MKV H.264 / AAC | Pass | Pass | Pass |
| MKV H.264 / AC-3 | Pass | Pass | Pass |

This establishes baseline native HTML5 playback with these synthetic 12-second 640×360 fixtures. It does not establish 1080p/4K, actual direct streams, long sessions, surround output, DTS/TrueHD, embedded subtitles, multiple audio tracks or HLS. Stage 3.1 below extends this baseline. Blaupunkt validation pending.

## Private LAN test
Download and extract the ZIP. From the extracted directory, run:
 
    python3 serve.py --bind 0.0.0.0 --port 8080

On the same trusted home network, find the computer's local IPv4 address with `hostname -I` or `ip -4 addr`. Open the TV Browser app and enter `http://YOUR-PC-IP:8080/`. Only the probe's public directory is served; do not expose the port to the internet. Stop the server with Ctrl+C.

Use arrow keys and OK; choose each test clip and cycle Picture, Sound and Captions from ? to Yes/No. Try pause, seek, restart and CC. Open View test report and photograph the screen. The claims from canPlayType are advisory, not verified playback; audio-track enumeration may not be exposed even if sound works.

Direct URL is optional for authorised HTTP(S) media. No URL is saved in the report. HTTPS-hosted versions may block insecure HTTP media and cross-origin restrictions can affect some streams. This is not a full Stremonino app, not an Android APK, and not a VIDAA Store install. Device compatibility must be verified on hardware.

## Build from source
Run `bash generate-media.sh` with FFmpeg including libx264/libx265; it creates the media files. The GitHub workflow packages only the standalone probe into a ZIP. No external dependencies at runtime.

## Stage 3.1 / 0.2 — Hisense hardware tests passed

Hosted lab: https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site (no login, synthetic assets only).

- Compatibility: original five fixtures, unchanged media.
- Performance: 1080p AVC/AAC and HEVC/AAC, 4K HEVC/AAC, 90-second 720p AVC/AAC, native HLS VOD of that same sustained clip, MKV with two distinct AAC tones (English 440 Hz, French 880 Hz) and embedded English SRT. Mark picture, sound, subtitles and audio switch manually. Missing browser track APIs are not proof the media lacks tracks. HLS tests native playback only, not adaptive bitrate. The 90-second run does not establish full-film stability.
- Modern UI: 48 locally generated synthetic JPEG posters, remote navigation, detail open/return, image load counts and approximate next-frame callback timing. This is not the Modern app, and does not test real catalogue fetching, artwork, search or account integration. Mark responsiveness manually.

Build: run `bash generate-media.sh`, `bash generate-stage31.sh` and `python3 generate-posters.py` in order. The release workflow packages the static files and generated media, not Android. No production code or credentials are included.


### Physical results — 21 December 2026

Hisense 50A7100FTUK / firmware P0220, same browser and 1280×720 CSS viewport. Owner confirmed all six performance fixtures played picture, sound and captions, and the catalogue felt responsive. The photographed reports show:

| Fixture | Video dimensions | Position / status | Audio tracks | Text tracks | Observed picture, sound, captions |
|---|---|---|---|---|---|
| AVC/AAC MP4 | 1920×1080 | 0:15 / ended | 1 | 1 | All pass |
| HEVC/AAC MP4 | 1920×1080 | 0:15 / ended | 1 | 1 | All pass |
| HEVC/AAC MP4 | 3840×2160 | 0:12 / ended | 1 | 1 | All pass |
| Sustained AVC/AAC MP4 | 1280×720 | 1:30 / ended | 1 | 1 | All pass |
| Native HLS VOD | 1280×720 | 1:30 / ended | 1 | 1 | All pass |
| Multi-track MKV with embedded SRT | 640×360 | 0:11 / playing | 2 | 1 | All pass |

The photographed performance report has some manual fields marked '?'; the owner explicitly confirmed picture, sound and captions separately. Two audio tracks are exposed, but audible switching between English 440 Hz and French 880 Hz has not been independently confirmed; the switching field is '?'. Frame counters were unavailable, so no numerical dropped-frame claim is made. The 4K result confirms the source dimensions and observed playback, not the browser rendering resolution.

Catalogue report: 48/48 posters loaded, zero errors, three detail screens opened, manual responsiveness Yes. Remote focus move samples = 0 and next-frame callback timing not measured. This is a positive subjective navigation result, not a quantitative latency benchmark.

### Decision and next stage

Proceed toward a standalone lightweight Modern-inspired web client, keeping production Android repositories and the working experimental Android build unchanged. Preserve the existing public lab as a regression tool. Prototype real catalogue/metadata and remote-friendly navigation, then authorised direct playback with native HTML5, subtitles, audio track selection, resume and error handling. Validate cross-origin requests and authentication architecture separately before introducing account or add-on credentials; never put secrets into the public lab. Test actual authorised files and longer sessions, seek, back/focus behavior, audio switching, and device-specific codecs before production. Other TVs, HDR, DTS/TrueHD, surround output, adaptive HLS, full-length playback and real-world streams remain unverified.
