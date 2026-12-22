P=app.stremiolite.experimental
adb root; sleep 3
adb install -r app/build/outputs/apk/debug/app-debug.apk
mkdir -p shots
shot(){ adb exec-out screencap -p > shots/$1.png; }
k(){ for x in "$@"; do adb shell input keyevent $x; done; }
line(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml | tr '>' '\n' | grep 'selected="true"' | grep -o 'text="[^"]*"' | head -3 | tr '\n' ' '; adb exec-out cat /sdcard/u.xml | tr '>' '\n' | grep -A3 'selected="true"' | grep -o 'text="[^"]\+"' | head -2 | tr '\n' ' '; }
# Down the text list until the lit line says $1, then OK.
to(){ for i in $(seq 1 45); do L="$(line)"; echo "$L" >> shots/lines.txt; case "$L" in *"$1"*) k 23; sleep 2; return;; esac; k 20; done; echo "NOT FOUND $1" >> shots/lines.txt; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 15; shot 01-start
# The menu's last item is You, which opens the text screens.
k 4; sleep 1; k 20 20 20 20; sleep 1; shot 02-you; k 23; sleep 3; shot 03-you-open
to Settings; shot 04-settings; to Look; shot 05-look; to Home; sleep 4; shot 06-after-switch
k 20 20; sleep 1; shot 07-text-home; to Search; sleep 2; shot 08-text-search; k 4; sleep 2; k 4; sleep 2; shot 09-back-home
to "Index"; sleep 2; shot 10-text-index; k 23; sleep 2; k 23; sleep 5; shot 11-text-row; k 23; sleep 5; shot 12-text-title
to "Choose a stream"; sleep 6; shot 13-text-streams
adb shell am force-stop $P; adb shell am start -W -n $P/app.stremiolite.MainActivity; sleep 12; shot 14-restarted
to "Settings"; to Look; to Home; sleep 5; shot 15-posters-again
adb logcat -d > log.txt
grep -E "FATAL|E/AndroidRuntime|OutOfMemory" -A12 log.txt | head -60 > shots/crash.txt; adb shell dumpsys meminfo $P > shots/mem.txt
exit 0
