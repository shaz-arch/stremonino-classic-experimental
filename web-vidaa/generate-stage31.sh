#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p media/advanced media/advanced/hls posters
out=media/advanced
# Small synthetic test media: 15 seconds 1080p, 12 seconds 4K, and a 90s HLS VOD.
base=(-hide_banner -loglevel error -y -f lavfi)
ffmpeg "${base[@]}" -i 'testsrc2=size=1920x1080:rate=25:duration=15' -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=15' -t 15 -c:v libx264 -profile:v high -level 4.1 -pix_fmt yuv420p -preset ultrafast -b:v 5M -maxrate 6M -bufsize 6M -threads 3 -c:a aac -b:a 128k -movflags +faststart "$out/1080-avc.mp4"
ffmpeg "${base[@]}" -i 'testsrc2=size=1920x1080:rate=25:duration=15' -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=15' -t 15 -c:v libx265 -x265-params 'pools=2:frame-threads=2:log-level=error' -tag:v hvc1 -pix_fmt yuv420p -preset ultrafast -b:v 3M -maxrate 4M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart "$out/1080-hevc.mp4"
ffmpeg "${base[@]}" -i 'testsrc2=size=3840x2160:rate=25:duration=12' -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=12' -t 12 -c:v libx265 -x265-params 'pools=2:frame-threads=2:log-level=error' -tag:v hvc1 -pix_fmt yuv420p -preset ultrafast -b:v 10M -maxrate 12M -bufsize 12M -c:a aac -b:a 128k -movflags +faststart "$out/4k-hevc.mp4"
ffmpeg "${base[@]}" -i 'testsrc2=size=1280x720:rate=25:duration=90' -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=90' -t 90 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -b:v 900k -maxrate 1200k -bufsize 1800k -threads 3 -g 100 -keyint_min 100 -sc_threshold 0 -c:a aac -b:a 96k -movflags +faststart "$out/long-avc.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$out/long-avc.mp4" -c copy -hls_time 4 -hls_playlist_type vod -hls_segment_filename "$out/hls/seg%03d.ts" "$out/hls/index.m3u8"
tmp=$(mktemp --suffix=.srt)
trap 'rm -f "$tmp"' EXIT
cat > "$tmp" <<'SRT'
1
00:00:01,000 --> 00:00:05,000
Embedded English subtitle track

2
00:00:06,000 --> 00:00:11,500
Audio track one: low tone. Track two: high tone.
SRT
ffmpeg -hide_banner -loglevel error -y -i media/avc-aac.mp4 -f lavfi -i 'sine=frequency=880:sample_rate=48000:duration=12' -i "$tmp" -map 0:v -map 0:a -map 1:a -map 2:s -c:v copy -c:a aac -b:a 96k -c:s srt -metadata:s:a:0 language=eng -metadata:s:a:0 title='English low tone (440 Hz)' -metadata:s:a:1 language=fra -metadata:s:a:1 title='French high tone (880 Hz)' -metadata:s:s:0 language=eng -metadata:s:s:0 title='English embedded' -disposition:a:0 default -disposition:a:1 0 -disposition:s:0 default "$out/multi.mkv"
cat > "$out/long.vtt" <<'VTT'
WEBVTT

00:00:01.000 --> 00:00:05.000
Stremonino playback capacity test

00:00:30.000 --> 00:00:35.000
Thirty seconds — playback stability

00:01:00.000 --> 00:01:05.000
One minute — playback stability

00:01:25.000 --> 00:01:29.000
Test completing
VTT
for f in "$out"/*.mp4 "$out"/*.mkv; do
  echo "$f"
  ffprobe -v error -show_entries stream=codec_name,codec_type,width,height:format=duration,bit_rate,size -of compact=p=0 "$f"
done
