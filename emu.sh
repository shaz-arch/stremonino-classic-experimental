
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15
k 4; k 20 20; k 23; sleep 2; shot 01-index; k 20 22 22; sleep 1; shot 02-index-move; k 20 20; sleep 1; shot 03-index-low; k 19 19; k 23; sleep 2; shot 04-folder; k 22; k 23; sleep 4; shot 05-list
k 20 20 20 20 20 20 20 20; sleep 2; shot 06-list-down; k 126; sleep 1; for x in 1 2 3 4 5 6 7 8 9 10; do k 19; done; k 23; k 23; sleep 2; shot 07-sorted; k 20; k 23; sleep 4; shot 08-title; k 4; sleep 2; shot 09-list-back; k 4; sleep 1; shot 10-folder-back; k 4; sleep 1; shot 11-root
k 4; k 20; k 23; sleep 2; shot 12-search; k 20; k 22; k 23; k 20; k 22 22 22; k 23; sleep 1; shot 13-typing
k 20 20 20; sleep 1; shot 14-wide-keys
k 21 21 21 21 21; k 22 22; k 23; k 19 19; k 22 22 22 22 22; k 23; k 19; k 22 22; k 23; sleep 1; shot 15-word; for x in 1 2 3; do k 20; done; sleep 1; shot 16-near-search
k 22 22 22 22; k 21; k 23; sleep 4; shot 17-pressed
k 82; sleep 2; shot 18-menu-key
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
