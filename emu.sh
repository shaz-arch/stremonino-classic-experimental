P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 21; k 20; k 23; sleep 6; k 20; sleep 2; shot 01-browse; k 138; sleep 3; shot 02-rated; k 22 22 22; sleep 1; shot 03-along; k 21 21 21 21; k 19; k 23; sleep 2
k 135; k 137; sleep 3; k 23; sleep 2; k 23; sleep 2; shot 04-voted; k 4; sleep 2; k 4; sleep 2; for x in 1 2 3 4 5 6 7 8 9 10 11 12 13; do k 20; sleep 1; done; shot 05-basket; k 20; sleep 1; shot 06-lower; k 20; sleep 1; shot 07-lower; k 20; sleep 1; shot 08-lower; k 20; sleep 1; shot 09-doors
k 136; sleep 2; k 20; k 23; sleep 2; shot 10-edit; k 23; sleep 2; shot 11-place; k 20; k 23; sleep 1; shot 12-moved; k 4; k 4; k 20; k 23; sleep 3; shot 13-rename; k 4 4 4; sleep 1
k 131; sleep 4; k 137; sleep 3; shot 14-text-shared; k 4; k 133; sleep 5; shot 15-text-title
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
