# Stremonino VIDAA playback probe 0.1

Target: Hisense 50A7100FTUK firmware P0220. Standalone HTML5/ES5 test, separated from Android. No account login, no add-on calls, no stream proxy, and no production repository changes. All clips are synthetic 12-second 640x360 test patterns with a 440 Hz tone; WebVTT captions are same-origin.

## Private LAN test
Download and extract the ZIP. From the extracted directory, run:
 
    python3 serve.py --bind 0.0.0.0 --port 8080

On the same trusted home network, find the computer's local IPv4 address with `hostname -I` or `ip -4 addr`. Open the TV Browser app and enter `http://YOUR-PC-IP:8080/`. Only the probe's public directory is served; do not expose the port to the internet. Stop the server with Ctrl+C.

Use arrow keys and OK; choose each test clip and cycle Picture, Sound and Captions from ? to Yes/No. Try pause, seek, restart and CC. Open View test report and photograph the screen. The claims from canPlayType are advisory, not verified playback; audio-track enumeration may not be exposed even if sound works.

Direct URL is optional for authorised HTTP(S) media. No URL is saved in the report. HTTPS-hosted versions may block insecure HTTP media and cross-origin restrictions can affect some streams. This is not a full Stremonino app, not an Android APK, and not a VIDAA Store install. Device compatibility must be verified on hardware.

## Build from source
Run `bash generate-media.sh` with FFmpeg including libx264/libx265; it creates the media files. The GitHub workflow packages only the standalone probe into a ZIP. No external dependencies at runtime.
