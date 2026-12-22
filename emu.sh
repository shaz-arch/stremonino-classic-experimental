
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 01-open
k 20 20 22 22; k 4; k 20 20 20; k 23; sleep 2
for i in 1 2 3 4 5 6 7 8; do k 20; done; k 23; sleep 1; shot 02-speed; k 23; sleep 1; shot 03-slide-off
k 4 4; k 22; k 20 22 22; sleep 1; shot 04-no-slide; k 4; k 20 20 20; k 23; sleep 1; for i in 1 2 3 4 5 6 7 8; do k 20; done; k 23; sleep 1; k 20 20; k 23; sleep 3; shot 05-text
for i in $(seq 1 60); do k 20; done; for i in 1 2 3 4 5; do k 19; done; shot 06-text-end; 
for i in 1 2 3 4 5 6 7; do k 19; done; shot 07-find-settings
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
