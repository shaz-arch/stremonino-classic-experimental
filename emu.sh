P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 6; shot 01-code; sleep 16; shot 02-after-approved
adb shell pm clear $P; sleep 1; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 2; k 20 20 20 20 20 20 20 20 20 20; sleep 1; k 23; sleep 3; shot 04-box
adb shell input text me; sleep 1; k 20; sleep 1; shot 05-down; k 4; sleep 1; shot 06-kb-closed; k 20; sleep 1; shot 07-down-again; adb shell input text word; sleep 1; shot 08-typed; k 20 20; sleep 1; shot 09-lower; k 20; k 22; sleep 1; k 23; sleep 5; shot 10-signin
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
