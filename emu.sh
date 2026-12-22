
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 25; shot 01-open
k 4; k 22; k 20 20 20 20; sleep 2; shot 02; k 23; sleep 1; shot 03-ok; k 23; sleep 2; shot 04-after
k 23; sleep 1; k 20 20; shot 05-second; k 23; sleep 2; shot 06-taken-out
k 20 20 20 20 20 20 20 20; sleep 2; shot 07-waiting
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt
exit 0
