P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 20; k 19; k 21; k 20 20 20 20; sleep 1; shot 00-menu; k 23; sleep 4; shot 01-you; k 4; k 22; sleep 1
n=1; for f in 133 134 135 136 137 138 139 140 141 142; do k $f; sleep 6; n=$((n+1)); shot $(printf "%02d" $n)-f$((f-130)); k 20 20 20; sleep 2; shot $(printf "%02d" $n)-f$((f-130))-b; k 4; sleep 1; done
k 132; sleep 1; k 20 20 20; k 23; sleep 1; k 20; k 23; sleep 2; shot 20-show-on-home; k 4; k 20 20 20 20; k 23; sleep 2; shot 21-ratings; k 4 4 4; sleep 1
k 22; k 23; sleep 6; k 20; k 22 22 22 22 22; k 23; sleep 2; shot 22-more; k 20 20 20 20 20 20 20 20 20 20 20; k 19; k 23; sleep 4; shot 23-from-more; k 4; sleep 1; k 4; sleep 1
k 133; sleep 1; k 4; adb shell input keyevent 23; sleep 1
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
