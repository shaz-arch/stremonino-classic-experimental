P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; shot 01-text-first
k 132; sleep 2; shot 02-settings; k 23; sleep 2; shot 03-logins; k 4; k 20; k 23; sleep 2; k 23 23 23 23 23; sleep 1; shot 04-watching; k 4; sleep 1; k 20; k 23; sleep 2; k 20 20 20 20; k 23; k 20; k 23 23; sleep 1; shot 05-streams; k 4; sleep 1; k 20; k 23; sleep 2; shot 06-catalogue
k 4; sleep 1; k 20; k 23; sleep 2; shot 07-app; k 4; sleep 1; k 20; k 23; sleep 2; shot 08-checks; k 4; sleep 1; shot 09-back
k 4; sleep 1; k 131; sleep 7; k 132; sleep 2; shot 10-poster-settings; k 20 20 20 20; k 23; sleep 2; shot 11-poster-app; k 20 20; k 23; sleep 7; shot 12-to-text
k 132; sleep 1; k 20 20 20 20; k 23; sleep 2; k 20 20 20; k 23; sleep 2; shot 13-textsize; k 22; sleep 1; shot 14-app-end
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
