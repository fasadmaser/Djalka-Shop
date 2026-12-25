import fs from "node:fs";
const root = "android/app/src/main/";
fs.writeFileSync(
  root + "res/drawable/facade.xml",
  '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="64" android:viewportHeight="64"><path android:fillColor="#112235" android:pathData="M0,0H64V64H0Z"/><group android:translateX="12" android:translateY="13"><path android:fillColor="#48dfbe" android:pathData="M1 34V14L19 3V34H13V14L7 18V34Z M22 3L39 14V34H33V18L28 15V34H22Z"/></group></vector>',
);
const file = root + "AndroidManifest.xml";
fs.writeFileSync(
  file,
  fs
    .readFileSync(file, "utf8")
    .replace(/@mipmap\/ic_launcher(_round)?/g, "@drawable/facade")
    .replace('allowBackup="true"', 'allowBackup="false"'),
);
const gradle = "android/app/build.gradle";
fs.writeFileSync(
  gradle,
  fs
    .readFileSync(gradle, "utf8")
    .replace(/versionCode \d+/, "versionCode 2")
    .replace(/versionName "[^"]+"/, 'versionName "1.1"'),
);
