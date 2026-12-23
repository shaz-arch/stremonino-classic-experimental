P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 135; k 136; k 20; k 19; k 21; k 19 19 19 19 19 19; sleep 1; shot 01-menu-who; k 23; sleep 3; shot 02-chooser; k 4; sleep 2; k 21; k 22; sleep 1; shot 03-home
k 23; sleep 5; shot 04-title; k 4; sleep 1
k 132; sleep 1; shot 05-start; sleep 1; shot 06-count; sleep 3; shot 07-opening; sleep 4; shot 08-playing-nosubs; sleep 14; shot 09-late-subs; k 20; sleep 1; shot 10-panel; k 4; sleep 1; shot 11-bar; sleep 6; shot 12-faded; k 23; sleep 1; shot 13-paused; k 4 4 4; sleep 3; shot 14-back; k 4; sleep 1
k 133; sleep 2; k 20; sleep 1; shot 15-stopped; sleep 4; shot 16-still-stopped; k 4; sleep 2
k 133; sleep 2; k 23; sleep 5; shot 17-ok-now; k 4 4 4; sleep 2; k 4; sleep 1
k 133; sleep 2; k 4; sleep 5; shot 18-back-out
k 131; sleep 4; k 133; sleep 2; shot 19-text; sleep 6; shot 20-text-playing; k 4 4 4
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
