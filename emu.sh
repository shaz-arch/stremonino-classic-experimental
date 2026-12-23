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
adb shell rm /sdcard/oldsubs
k 22; k 23; sleep 5; k 23; sleep 8; shot 01-says-which; k 22 22 22 22 22 22 22 22; sleep 5; k 4; k 4; sleep 1; k 4; sleep 3; k 4; sleep 2
k 23; sleep 12; k 20; sleep 1; k 20; sleep 1; for x in 1 2 3 4 5 6; do k 20; done; sleep 1; shot 02-at; k 20 20; k 22; sleep 1; shot 03-reminder
for x in 1 2 3 4 5; do k 20; done; k 21; sleep 1; shot 04-kept-all; k 4; sleep 2; shot 05-controls; sleep 5; shot 06-dimmed
k 20; k 20; sleep 1; for x in $(seq 1 14); do k 20; done; k 21 21 21 21; sleep 1; shot 07-brightness; k 4; sleep 7; shot 08-dimmer
k 20; k 20; k 20; k 20; k 20; k 23; sleep 2; shot 09-picked-second; k 4; k 4; k 4; sleep 1; k 4; sleep 3; k 4; sleep 2; k 23; sleep 9; shot 10-second-again
adb logcat -d | grep -i "ClassicPlayerAudio" -A8 | tail -40 > shots/report.txt
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
