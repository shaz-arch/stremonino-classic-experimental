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
D=$(adb shell getevent -pl | tr -d '\r' | grep -B12 KEY_BACK | grep -o '/dev/input/event[0-9]*' | tail -1); echo "dev $D" > shots/dev.txt
hold(){ adb shell "sendevent $D 1 $1 1; sendevent $D 0 0 0; sleep 1; sendevent $D 1 $1 0; sendevent $D 0 0 0"; }
k 23; sleep 5; shot 01-title; k 134; sleep 1; shot 02-count; hold 158; sleep 2; shot 03-back
k 134; sleep 8; shot 04-playing; k 19 19; sleep 3; shot 05-choose; k 22 22 22 22 22 22; sleep 3; shot 06-move; k 23; sleep 3; adb shell media dispatch play-pause; sleep 1; shot 07-tap-pause; adb shell dumpsys media_session > shots/session.txt; sleep 2; adb shell media dispatch play; sleep 6; shot 08-tap-play; adb shell media dispatch next; sleep 2; shot 09-tap-next; sleep 25; k 19; sleep 1; shot 10-count; adb shell dumpsys meminfo $P > shots/mem1.txt
k 20 20; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14; do k 20; done; sleep 1; shot 11-panel; k 20 20 20; sleep 1; shot 12-panel; k 4; sleep 5; k 4; sleep 0.3; hold 158; sleep 3; shot 13-closed; adb shell ls -lR /data/data/$P/cache/previews > shots/kept.txt
adb logcat -d > log.txt
grep -E "Stremonino" log.txt > shots/previews.txt; grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "OMX|MediaCodec|ACodec" log.txt | grep -iE "err|fail|0x8" | head -30 > shots/codec.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt; pwd
exit 0
