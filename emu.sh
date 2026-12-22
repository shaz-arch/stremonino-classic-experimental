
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
k 20; sleep 1; shot 03-acts; k 23; sleep 1; shot 04-basket-panel; k 23; sleep 1; k 22; k 23; sleep 1; k 22; k 23; sleep 1; shot 05-lists; k 20; k 23; sleep 1; shot 06-tick; k 4
k 22; k 23; sleep 1; k 23; sleep 1; shot 07-after
k 22; k 23; sleep 1; shot 08-more; k 4
k 20; sleep 2; shot 09-episodes
k 22 22 22; sleep 2; shot 10-along
k 19; k 22; sleep 2; shot 11-season3
k 20; k 22 22 22; sleep 1; k 23; sleep 1; shot 12-not-out; k 21 21; k 23; sleep 1; shot 13-picked
k 23; sleep 4; shot 14-playbest; k 4; sleep 1
k 20; k 22 22 22 22; k 23; sleep 1; k 20 20; k 23; sleep 2; shot 15-marked
k 20; k 23; sleep 1; for x in 1 2 3 4 5 6 7 8 9; do k 20; done; k 19; k 23; sleep 2; shot 16-full-details; k 4; sleep 1; k 4; sleep 1; k 4; sleep 1
k 20; k 23; sleep 5; shot 17-film
adb shell dumpsys meminfo $P > shots/mem.txt
k 4; sleep 1; shot 18-home
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt
exit 0
