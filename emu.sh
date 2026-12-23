P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 135
k 133; sleep 9; shot 01-1080; k 19 19 22 22 22 22; sleep 5; shot 02-1080-move; k 23; sleep 35; adb shell dumpsys meminfo $P > shots/mem2.txt; k 19 19 22 22 22 22; shot 03-1080-far; sleep 3; shot 04-far; k 4; sleep 1; k 4 4; sleep 2; shot 05-after; adb shell am start -n $P/app.stremiolite.MainActivity; sleep 3; adb shell ls -lR /data/data/$P/cache/previews > shots/kept.txt
k 4; sleep 1; adb shell am start -n $P/app.stremiolite.MainActivity; sleep 4; k 131; sleep 4; k 132; sleep 1; shot 06-text; sleep 6; shot 07-text-playing; k 4 4; sleep 2; shot 08-text-after; sleep 1; k 134; sleep 2; shot 09-dead; sleep 8; shot 10-dead
adb logcat -d > log.txt
grep -E "Stremonino" log.txt > shots/previews.txt; grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "OMX|MediaCodec|ACodec" log.txt | grep -iE "err|fail|0x8" | head -30 > shots/codec.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt; pwd
exit 0
