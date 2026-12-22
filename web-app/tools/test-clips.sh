# The TV's picture test: the same eight seconds in every kind of video. Run in an empty folder; $1 = dovi_tool.
set -e
DV=$1; F=/home/claude/stremonino-classic-experimental/app/src/main/assets/fonts/inter-regular.ttf; [ -f $F ] || F=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
scene(){ # width height label: a slow dive into a fractal (smooth, with fine detail), colour bars gliding across, and a clock
 echo "mandelbrot=s=$1x$2:r=24:start_scale=1.2:end_scale=0.02:end_pts=192:maxiter=600:start_x=-0.7436:start_y=-0.1319:inner=black[g];smptehdbars=s=$(($1/3/2*2))x$(($2/3/2*2)):r=24:d=8[t];[g][t]overlay=shortest=1:x='(W-w)/2+(W/4)*sin(t*1.6)':y=(H-h)/2,drawtext=fontfile=$F:text='$3':x=w/20:y=h/14:fontsize=h/18:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=h/60,drawtext=fontfile=$F:text='%{eif\\:t+1\\:d}':x=w*0.88:y=h/14:fontsize=h/12:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=h/60"; }
Q="-t 8 -an"; HDRF="zscale=tin=bt709:min=bt709:pin=bt709:rin=tv:t=linear:npl=203,format=gbrpf32le,zscale=p=bt2020:t=smpte2084:m=bt2020nc:r=tv:npl=203,format=yuv420p10le"
HP="hdr10=1:repeat-headers=1:colorprim=bt2020:transfer=smpte2084:colormatrix=bt2020nc:master-display=G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(10000000,50):max-cll=1000,400"
enc(){ # name w h label kind rate
 local s="$(scene $2 $3 "$4")" r=$6
 case $5 in
  avc) ffmpeg -y -v error -filter_complex "$s,format=yuv420p" $Q -c:v libx264 -preset medium -profile:v high -b:v ${r}k -maxrate $((r*3/2))k -bufsize $((r*2))k -g 48 $1.mkv;;
  hevc) ffmpeg -y -v error -filter_complex "$s,format=yuv420p" $Q -c:v libx265 -preset faster -b:v ${r}k -x265-params "log-level=error:vbv-maxrate=$((r*3/2)):vbv-bufsize=$((r*2)):keyint=48:open-gop=1" $1.mkv;;
  ten) ffmpeg -y -v error -filter_complex "$s,format=yuv420p10le" $Q -c:v libx265 -preset faster -b:v ${r}k -x265-params "log-level=error:vbv-maxrate=$((r*3/2)):vbv-bufsize=$((r*2)):keyint=48:open-gop=1" $1.mkv;;
  hdr|dv) ffmpeg -y -v error -filter_complex "$s,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,$HDRF" $Q -c:v libx265 -preset faster -b:v ${r}k -color_primaries bt2020 -color_trc smpte2084 -colorspace bt2020nc -x265-params "log-level=error:$HP:vbv-maxrate=$((r*3/2)):vbv-bufsize=$((r*2)):keyint=48:open-gop=1" -f hevc $1.hevc
     if [ $5 = dv ]; then echo '{"cm_version":"V29","profile":"8.1","length":192,"level6":{"max_display_mastering_luminance":1000,"min_display_mastering_luminance":50,"max_content_light_level":1000,"max_frame_average_light_level":400}}' > rpu.json; $DV generate -j rpu.json -o rpu.bin >/dev/null; $DV inject-rpu -i $1.hevc --rpu-in rpu.bin -o $1.dv.hevc >/dev/null; mv $1.dv.hevc $1.hevc; fi
     mkvmerge -q -o $1.mkv --default-duration 0:24fps $1.hevc;;
  av1) ffmpeg -y -v error -filter_complex "$s,format=yuv420p10le" $Q -c:v libsvtav1 -preset 8 -b:v ${r}k -g 48 -svtav1-params rc=1 $1.mkv 2>/dev/null;;
 esac; echo "$1 $(stat -c %s $1.mkv)"; }
enc avc 1920 1080 "H.264" avc 6000
enc hevc 1920 1080 "H.265" hevc 5000
enc ten 1920 1080 "H.265 10-bit" ten 5000
enc hdr 1920 1080 "HDR" hdr 5000
enc dv 1920 1080 "Dolby Vision" dv 5000
enc av1 1920 1080 "AV1" av1 4000
enc hevc-4k 3840 2160 "H.265 4K" hevc 11000
enc hdr-4k 3840 2160 "HDR 4K" hdr 11000
enc dv-4k 3840 2160 "Dolby Vision 4K" dv 11000
