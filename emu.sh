
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 25; shot 01-open
k 20; sleep 2; shot 02; k 20; sleep 2; shot 03; k 20; sleep 2; shot 04; k 20; sleep 2; shot 05; k 20; sleep 2; shot 06; k 23; sleep 2; shot 07-ok; k 4; k 4; k 22; sleep 1
k 20; sleep 2; shot 08; k 20; sleep 2; shot 09; k 20; sleep 2; shot 10; k 20; sleep 2; shot 11; k 20; sleep 2; shot 12
k 20 20 20 20 20 20; sleep 2; shot 13-end; k 22 22 22 22; k 23; sleep 2; shot 14-text; k 4
k 4; k 20; k 23; sleep 4; shot 15-browse; k 20 20; k 4; k 19; k 23; sleep 2; shot 16-basket-again
adb shell dumpsys meminfo $P > shots/mem.txt
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt
exit 0
