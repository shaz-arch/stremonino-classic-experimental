P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 10; shot 01-code; touch linkdown; sleep 6; shot 02-cant-ask; rm linkdown
adb shell am force-stop $P; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 7; shot 03-new-code-after-restart; echo CODE1 > approve; sleep 8; shot 04-old-code-approved; rm approve
adb shell pm clear $P; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 5; k 20 20 20 20 20 20 20 20 20 20; k 23; sleep 2; shot 05-email; adb shell input text me@home.uk; sleep 1; k 66; sleep 2; shot 06-password; adb shell input text wrong; k 66; sleep 4; shot 07-refused; k 22 22; k 23; sleep 2; shot 08-again; k 66; sleep 2; adb shell input text word; sleep 1; k 4; sleep 1; k 20 20 20; sleep 1; shot 09-buttons; k 22 22; sleep 1; k 23; sleep 6; shot 10-in
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
