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
k 22; k 23; sleep 5; k 23; sleep 14; shot 01-old-way; k 4; k 4; sleep 3; k 4; sleep 2
adb shell rm /sdcard/oldsubs
k 23; sleep 11; shot 02-new-way-start; sleep 6; shot 03-new-way; k 20; sleep 1; shot 04-controls; k 20; sleep 1; shot 05-panel
# up past the top wraps nowhere: go down to On screen
for i in $(seq 1 13); do k 20; done; sleep 1; shot 06-panel-down
for i in $(seq 1 6); do k 20; done; sleep 1; shot 07-panel-down2
adb logcat -d | grep -i "ClassicPlayerAudio" -A8 | tail -40 > shots/report.txt
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
