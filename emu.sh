P=app.stremiolite
adb root; sleep 3
adb install -r app/build/outputs/apk/release/app-release.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell pm grant $P android.permission.READ_EXTERNAL_STORAGE; adb shell pm grant $P android.permission.WRITE_EXTERNAL_STORAGE
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; k 135; sleep 1
k 133; sleep 7; shot 01-film; k 20; k 20; sleep 3; shot 02-film-about; k 22 22 22 22; sleep 2; shot 03-likes-along; k 23; sleep 5; shot 04-like-open; k 4; sleep 1; k 19; k 22 22; k 23; sleep 3; shot 05-lists-panel; k 20 20 20 20 20 20; sleep 1; shot 06-panel-low; k 23; sleep 2; shot 07-after; k 4; k 4; sleep 1
k 134; sleep 7; shot 08-show; k 20 20; sleep 2; shot 09-episodes; k 22 22; sleep 1; shot 10-hushed; k 20; sleep 3; shot 11-show-about; k 4; k 4; sleep 1
k 132; sleep 3; shot 12-lists; k 20 20 20 20 20 20; sleep 1; shot 13-lists-low; k 4
k 136; sleep 3; shot 14-list; k 20 20 20 20; sleep 1; shot 15-list-low; k 19; k 23; sleep 2; shot 16-list-next; k 4; k 4; sleep 1
k 137; sleep 3; shot 17-shared; k 23; sleep 2; shot 18-shared-item; k 20; k 23; sleep 2; shot 19-voted; k 4; sleep 2; shot 20-shared-again; k 20 20 20 20; sleep 1; shot 21-shared-low; k 4; sleep 1
k 21; k 20; k 23; sleep 5; k 20; sleep 2; shot 22-browse; k 138; sleep 3; shot 23-rated; k 21; k 21; k 19; k 23; sleep 2; k 20 20 20 20 20 20 20 20 20 20 20 20 20 20; sleep 2; shot 24-basket-low
k 131; sleep 4; k 132; sleep 2; shot 25-text-lists; k 23; sleep 2; shot 26-text-list; k 4; k 4; sleep 1; k 137; sleep 3; shot 27-text-shared
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; grep -iE "ExoPlaybackException|Caused by|ffmpeg" log.txt | head -20 > shots/player.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
