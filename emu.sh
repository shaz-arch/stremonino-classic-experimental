P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; shot 01-text-first
k 132; k 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20; sleep 1; shot 02-where; k 23; sleep 4; k 20; k 23; sleep 4; shot 03-text-title; k 4; sleep 2; k 126; sleep 16; shot 04-playing; k 4; sleep 1; k 4; sleep 4; shot 05-stopped-text; k 20 20 20 20; sleep 1; shot 06-moved
adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; k 19 19 19 19 19 19 19 19; sleep 1; shot 07-bottom; k 23; sleep 3; shot 08-opened
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
