#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p media
# Original synthetic test pattern with a 440 Hz tone. Short, small and reproducible.
base=(-hide_banner -loglevel error -y -f lavfi -i 'testsrc2=size=640x360:rate=25:duration=12' -f lavfi -i 'sine=frequency=440:sample_rate=48000:duration=12' -t 12 -threads 2)
ffmpeg "${base[@]}" -c:v libx264 -profile:v baseline -level 3.0 -pix_fmt yuv420p -preset fast -crf 23 -c:a aac -b:a 96k -movflags +faststart media/avc-aac.mp4
ffmpeg "${base[@]}" -c:v libx265 -x265-params 'pools=2:frame-threads=2:log-level=error' -tag:v hvc1 -pix_fmt yuv420p -preset fast -crf 26 -c:a aac -b:a 96k -movflags +faststart media/hevc-aac.mp4
ffmpeg -hide_banner -loglevel error -y -i media/avc-aac.mp4 -c:v copy -c:a eac3 -b:a 192k -movflags +faststart media/avc-eac3.mp4
ffmpeg -hide_banner -loglevel error -y -i media/avc-aac.mp4 -c copy media/mkv-aac.mkv
ffmpeg -hide_banner -loglevel error -y -i media/avc-aac.mp4 -c:v copy -c:a ac3 -b:a 192k media/mkv-ac3.mkv
cat > media/test.vtt <<'VTT'
WEBVTT

00:00:01.000 --> 00:00:05.000
Stremonino: English subtitles are visible.

00:00:06.000 --> 00:00:11.500
Picture, sound and captions test.
VTT
for f in media/*.mp4 media/*.mkv; do
  echo "$f"
  ffprobe -v error -show_entries stream=codec_name,codec_type -of csv=p=0 "$f"
done
