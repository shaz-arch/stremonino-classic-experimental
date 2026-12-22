
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15
k 4; k 20 20 20; k 23; sleep 1; k 23 23; k 20 20 20; k 22 22; sleep 1; shot 01-ready; k 23; sleep 4; shot 02-results; k 22 22; k 20; sleep 2; shot 03-films
k 22 22 22 22 22 22 22 22 22 22; sleep 1; k 23; sleep 3; shot 04-see-all; k 23; sleep 4; shot 05-title; k 82; sleep 2; shot 06-menu-key
k 4; sleep 1; shot 07-back; k 4; sleep 1; shot 08-recents
k 20 20 20 20; sleep 1; shot 09-on-recent; k 23; sleep 4; shot 10-again
k 4; k 4; k 20 20; k 22 22 22 22 22; sleep 1; k 20; k 22 22; shot 11-phone; k 23; sleep 3; shot 12-dialog; k 4; k 4; sleep 1; shot 13-after
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
