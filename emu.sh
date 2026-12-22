
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 01-open
k 20 20 22; sleep 2; k 3; sleep 3; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 3; shot 02-back-from-home
k 23; sleep 3; shot 03-title; k 4
for i in 1 2; do adb shell "input keyevent 20 20 20 20 20 20 20 20; input keyevent 22 22 22 22 22 22 22 22 22 22 22 22; input keyevent 19 19 19 19 19 19 19 19"; done
k 4; k 20 20 20; k 23; sleep 2; shot 04-you
for i in 1 2 3 4 5 6 7 8; do k 20; done; k 23; sleep 1; shot 05-speed
for i in 1 2 3; do k 20; done; k 23; sleep 1; shot 06-sliding
k 20 20; k 23; sleep 3; shot 07-text-home
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
