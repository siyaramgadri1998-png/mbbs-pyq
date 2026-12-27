#!/bin/bash
# Builds kharcha.apk without Gradle or the Android SDK.
#   KEYSTORE=/path/kharcha.jks KEYPASS=... ./build.sh OUT_DIR
# Needs: apt install aapt zipalign apksigner, and a JDK.
# Every update must be signed with the same key, or phones refuse it.
set -euo pipefail
cd "$(dirname "$0")"
out=$(realpath -m "${1:?output folder}"); : "${KEYSTORE:?}" "${KEYPASS:?}"
tc=$out/toolchain; w=$out/work
rm -rf "$w"; mkdir -p "$tc" "$w/classes"
get() { [ -s "$tc/$1" ] || { curl -fsSL -o "$tc/$1.part" "$2"; mv "$tc/$1.part" "$tc/$1"; }; }
get android.jar https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
get r8.jar https://storage.googleapis.com/r8-releases/raw/8.5.35/r8.jar

node test.js
# android.jar here has no java.* classes, so those come from the JDK
javac -nowarn --release 8 -encoding UTF-8 -cp "$tc/android.jar" -d "$w/classes" java/app/kharcha/*.java
java -cp "$tc/r8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib "$tc/android.jar" --lib "$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")" --output "$w" $(find "$w/classes" -name '*.class')
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$tc/android.jar" -F "$w/raw.apk"
(cd "$w" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 "$w/raw.apk" "$w/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$out/kharcha.apk" "$w/aligned.apk"
apksigner verify --verbose "$out/kharcha.apk"
