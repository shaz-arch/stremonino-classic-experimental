
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 01-open
k 20; sleep 3; shot 02-row
k 22 22 22 22 22 22 22 22 22; sleep 3; shot 03-along
k 20 20 20; sleep 4; shot 04-down
k 126; sleep 1; shot 05-basket
k 23; sleep 3; shot 06-title; k 4; sleep 1; shot 07-back
k 4; sleep 1; shot 08-menu
k 19; k 23; sleep 2; shot 09-basket; k 4
k 20 20; k 23; sleep 2; shot 10-index; k 4
k 20 20; k 23; sleep 2; shot 11-you; k 4; k 22; sleep 1
for i in 1 2 3; do adb shell "input keyevent 20 20 20 20 20 20 20 20; input keyevent 22 22 22 22 22 22 22 22 22 22 22 22; input keyevent 19 19 19 19 19 19 19 19"; done; sleep 3; shot 12-after-running
adb shell dumpsys meminfo $P > shots/mem.txt
k 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22; sleep 2; shot 13-see-all; k 23; sleep 3; shot 14-whole-row; k 4; k 4; sleep 1; k 20 20 20 20; k 23; sleep 2; k 19; k 19;
for i in $(seq 1 30); do adb shell input keyevent 20; done; sleep 1; k 23; sleep 1; shot 15-speed
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt
exit 0
