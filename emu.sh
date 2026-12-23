P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 135; k 136
k 132; sleep 9; shot 01-nosubs; sleep 12; shot 02-late; sleep 5; shot 03-later; k 20 20; sleep 1; shot 04-panel; k 4; k 4 4; sleep 3; shot 05-after; k 4; sleep 1
k 131; sleep 4; k 133; sleep 2; shot 06-text; sleep 7; shot 07-text-playing; k 4 4 4; sleep 2; shot 08-text-after
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
