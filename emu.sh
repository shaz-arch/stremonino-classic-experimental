P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; shot 00-start; k 20; k 19
n=0; for f in 132 133 134 135 136 137 138 139 140 141 142; do k $f; sleep 5; n=$((n+1)); shot $(printf "%02d" $n)-f$((f-130)); k 20 20; sleep 2; shot $(printf "%02d" $n)-f$((f-130))-b; k 4; sleep 1; done
k 133; sleep 2; k 20 20 20 20 22; sleep 2; shot 20-deep; k 23; sleep 2; shot 21-entry; k 4; sleep 1; shot 22-back-same
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
