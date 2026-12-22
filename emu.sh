
P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15
k 4; k 20 20 20; k 23; sleep 1; k 23 23; k 20 20 20; k 22 22; sleep 1; k 23; sleep 4; k 23; sleep 4; shot 01-title
k 23; shot 02-finding; sleep 1; shot 03-playing; sleep 8; shot 04-player; k 4; sleep 4; shot 05-back; k 4; sleep 2; shot 05b-back
k 20; k 22 22 22 22; k 23; sleep 1; k 23; sleep 6; shot 08-list; k 20 20 20 20; sleep 1; shot 09-list-down; k 19 19 19 19 19 19; sleep 1; shot 10-list-top; k 23; sleep 2; shot 11-subs; k 4; sleep 1; k 4; sleep 2; shot 12-back
k 23; sleep 1; k 20; k 23; sleep 5; shot 13-check; k 20 20; sleep 1; shot 14-check-down; k 23; sleep 2; shot 15-why; k 20 20 20 20 20 20; sleep 1; shot 16-why-down
adb logcat -d > log.txt
grep -iE "ExoPlayer|MediaCodec|SkipHTTP|HttpData|ClassicPlayer" log.txt | tail -40 > shots/player.txt; grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
