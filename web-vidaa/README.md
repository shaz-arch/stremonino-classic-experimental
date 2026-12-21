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

This establishes baseline native HTML5 playback with these synthetic 12-second 640×360 fixtures. It does not establish 1080p/4K, actual direct streams, long sessions, surround output, DTS/TrueHD, embedded subtitles, multiple audio tracks or HLS. Next: resolution/bitrate, sustained playback, seeking/remote navigation, direct authorised media and a separate Modern-style catalogue performance test. Blaupunkt validation pending.

## Private LAN test
Download and extract the ZIP. From the extracted directory, run:
 
    python3 serve.py --bind 0.0.0.0 --port 8080

On the same trusted home network, find the computer's local IPv4 address with `hostname -I` or `ip -4 addr`. Open the TV Browser app and enter `http://YOUR-PC-IP:8080/`. Only the probe's public directory is served; do not expose the port to the internet. Stop the server with Ctrl+C.

Use arrow keys and OK; choose each test clip and cycle Picture, Sound and Captions from ? to Yes/No. Try pause, seek, restart and CC. Open View test report and photograph the screen. The claims from canPlayType are advisory, not verified playback; audio-track enumeration may not be exposed even if sound works.

Direct URL is optional for authorised HTTP(S) media. No URL is saved in the report. HTTPS-hosted versions may block insecure HTTP media and cross-origin restrictions can affect some streams. This is not a full Stremonino app, not an Android APK, and not a VIDAA Store install. Device compatibility must be verified on hardware.

## Build from source
Run `bash generate-media.sh` with FFmpeg including libx264/libx265; it creates the media files. The GitHub workflow packages only the standalone probe into a ZIP. No external dependencies at runtime.

## Stage 3.1 / 0.2 — hardware tests pending

Hosted lab: https://stremonino-vidaa-lab.foxyhamster32.chatgpt.site (no login, synthetic assets only).

- Compatibility: original five fixtures, unchanged media.
- Performance: 1080p AVC/AAC and HEVC/AAC, 4K HEVC/AAC, 90-second 720p AVC/AAC, native HLS VOD of that same sustained clip, MKV with two distinct AAC tones (English 440 Hz, French 880 Hz) and embedded English SRT. Mark picture, sound, subtitles and audio switch manually. Missing browser track APIs are not proof the media lacks tracks. HLS tests native playback only, not adaptive bitrate. The 90-second run does not establish full-film stability.
- Modern UI: 48 locally generated synthetic JPEG posters, remote navigation, detail open/return, image load counts and approximate next-frame callback timing. This is not the Modern app, and does not test real catalogue fetching, artwork, search or account integration. Mark responsiveness manually.

Build: run `bash generate-media.sh`, `bash generate-stage31.sh` and `python3 generate-posters.py` in order. The release workflow packages the static files and generated media, not Android. No production code or credentials are included.
