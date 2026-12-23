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
k 132; sleep 1; shot 01-count; sleep 1; shot 02-count; sleep 5; shot 03-playing; k 19 19 22 22 22 22; sleep 4; shot 04-move; k 22 22 22 22 22 22 22; sleep 3; shot 05-move; k 23; sleep 30; adb shell dumpsys meminfo $P > shots/mem1.txt; k 19 19 21 21 21 21 21 21 21; shot 06-fast; k 4; k 20 20; sleep 1; shot 07-panel; k 4; k 4 4; sleep 3; shot 08-after; k 4; sleep 1
k 134; sleep 5; shot 09-slow; sleep 14; shot 10-slow-playing; k 4 4; sleep 2; k 4; sleep 1
k 134; sleep 1; k 4; sleep 2; shot 11-back; k 134; sleep 1; k 20; sleep 2; shot 12-choose; k 4; sleep 1
k 133; sleep 9; shot 13-1080; k 19 19 22 22 22 22; sleep 5; shot 14-1080-move; k 23; sleep 35; adb shell dumpsys meminfo $P > shots/mem2.txt; k 19 19 22 22 22 22; shot 15-1080-far; k 4; sleep 1; k 4 4; sleep 2; shot 16-after; adb shell ls -lR /data/data/$P/cache/previews > shots/kept.txt
k 4 4; k 131; sleep 4; k 132; sleep 1; shot 17-text; sleep 6; shot 18-text-playing; k 4 4; sleep 2; shot 19-text-after
adb logcat -d > log.txt
grep -E "Stremonino" log.txt > shots/previews.txt; grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt; pwd
exit 0
