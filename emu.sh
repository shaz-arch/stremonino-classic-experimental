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
k 131; sleep 8; shot 02-posters; k 22; k 23; sleep 5; shot 03-title; k 23; sleep 8; shot 04-default-player
adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 05-restart-posters
k 132; k 22; k 23; sleep 5; k 23; sleep 9; shot 06-own-player; k 20; sleep 1; k 20; sleep 1; shot 07-panel; k 4; sleep 1; k 4; k 4; sleep 4; shot 08-stopped
adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; k 131; sleep 7; shot 09-text-again; k 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20; sleep 1; shot 10-where; k 23; sleep 4; shot 11-list; k 126; sleep 16; shot 12-played-from-text; k 4; k 4; sleep 4; shot 13-stopped-text
adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 14-restart-text
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
