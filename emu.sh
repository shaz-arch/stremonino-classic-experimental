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
k 132; k 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20; sleep 1; shot 02-where; k 23; sleep 4; k 20; k 23; sleep 4; k 23; sleep 12; shot 03-playing; k 4; sleep 1; k 4; sleep 4; shot 04-stopped; k 20 20; sleep 1; shot 05-moved; k 4; sleep 2; shot 06-title; k 20; k 23; sleep 5; shot 07-streams; k 23; sleep 12; shot 08-played-chosen
adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; k 21; k 22 22 22 22 22 22 22; sleep 1; shot 09-bottom
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
