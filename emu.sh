
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 01-open
sleep 10
adb shell am force-stop $P; adb shell svc data disable; adb shell svc wifi disable; sleep 2
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 5; shot 02-offline-restart
k 20 20 20 20 20 22; sleep 2; shot 03-offline-lower
adb shell svc data enable; sleep 3
k 4; k 20 20 20; k 23; sleep 2; k 20 20 20 20 20 20 20 20; k 23; sleep 1; shot 04-speed; for x in 1 2 3 4 5 6 7 8 9 10 11 12 13; do k 19; done; shot 05-speed-top
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" log.txt > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
