
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 01-open
k 23; sleep 5; shot 02-show
k 20; k 22 22 22 22; k 23; sleep 1; for x in 1 2 3 4 5 6 7 8 9; do k 20; done; k 19; k 23; sleep 3; shot 03-full-details; k 4; sleep 2; shot 04-back; k 4; sleep 1
k 20; k 23; sleep 5; shot 05-film; k 20 22 22 22; k 23; sleep 1; shot 06-film-follow; k 4; k 22; k 23; sleep 1; shot 07-film-more; k 4; k 4; sleep 1
k 22; k 23; sleep 5; shot 08-collection; k 23; sleep 2; k 22; sleep 1; shot 09-parts; k 23; sleep 4; shot 10-part-open; k 4; k 4; k 4; sleep 1; shot 11-home
adb shell dumpsys meminfo $P > shots/mem.txt
for n in 1 2 3 4 5 6 7 8; do adb shell "input keyevent 22 23"; sleep 2; adb shell "input keyevent 23"; sleep 2; adb shell "input keyevent 4"; sleep 1; adb shell "input keyevent 4"; sleep 1; done; shot 12-after-many; adb shell dumpsys meminfo $P > shots/mem2.txt
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt
exit 0
