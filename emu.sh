P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb shell touch /sdcard/oldsubs; adb shell chmod 777 /sdcard/oldsubs
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15
k 22; k 23; sleep 5; k 23; sleep 12; shot 01-old-start; sleep 1; shot 01b; k 4; k 4; sleep 3; k 4; sleep 2
k 23; sleep 12; shot 02-old-resumed; sleep 1; shot 02b; sleep 5; shot 02c; k 4; k 4; sleep 3; k 4; sleep 2
adb shell rm /sdcard/oldsubs
k 23; sleep 12; shot 03-new-resumed; sleep 1; shot 03b; sleep 5; shot 03c
k 22; sleep 4; shot 04-after-jump; sleep 1; shot 04b
k 20; sleep 1; k 20; sleep 1; k 20 20; sleep 1; k 23; sleep 3; shot 05-picked-again; k 4; sleep 6; shot 05b
adb logcat -d | grep -i "ClassicPlayerAudio" -A8 | tail -40 > shots/report.txt
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
