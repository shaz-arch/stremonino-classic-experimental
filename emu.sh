P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; shot 01-posters
k 22; k 23; sleep 5; shot 02-poster-title; k 131; sleep 4; shot 03-switched-from-title
k 82; sleep 2; shot 04-text-search; k 4; sleep 1; shot 05-text-home
for i in 1 2 3 4 5 6 7 8; do k 20; done; sleep 1; shot 06-text-home-down; k 23; sleep 4; shot 07-text-open; k 23; sleep 5; shot 08-text-open2; k 23; sleep 6; shot 09-text-open3; k 4; k 4; k 4; sleep 2; shot 10-text-back
adb shell am force-stop $P; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 11-text-after-restart
k 131; sleep 5; shot 12-posters-again; k 82; sleep 2; shot 13-poster-search; k 4; sleep 1; for i in 1 2 3 4 5 6 7 8 9 10; do k 131; sleep 1; done; sleep 4; shot 14-after-ten-switches
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
