# ZiyoFlix Mobile — Google Login va Build qo'llanmasi (Expo'siz / bare React Native)

Bu loyiha endi **Expo'dan butunlay ajratilgan**. Hech qanday `expo`/`expo-*` paket
ishlatilmaydi. Ilova **bare React Native CLI** orqali ishlaydi va build qilinadi.
Google login **native `@react-native-google-signin`** orqali qilingan.

---

## 1. Eng muhimi: SHA-1 fingerprint'ni Google Console'ga qo'shish

Google login/ro'yxatdan o'tish **faqat** ilovangiz imzosi (SHA-1) Google Cloud
Console'da ro'yxatdan o'tgan bo'lsa ishlaydi. Aks holda `idToken` qaytmaydi va
"ro'yxatdan o'tishda muammo" yuzaga keladi.

### Debug (test) SHA-1 — telefonda sinash uchun

```powershell
keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" `
  -alias androiddebugkey -storepass android -keypass android
```

> Eslatma: loyihada `android/app/debug.keystore` ham bor. APK qaysi keystore bilan
> imzolansa, o'sha keystore SHA-1 si Console'da bo'lishi shart.

### Google Cloud Console qadamlari

1. https://console.cloud.google.com/apis/credentials (loyiha `668847332722`).
2. **Credentials → Create Credentials → OAuth client ID → Android** (yoki mavjud
   Android client'ni oching):
   - **Package name:** `uz.ziyoflix.app`
   - **SHA-1:** yuqoridagi debug SHA-1.
3. **Web client** (`...1n8eb8tegp5r5ntdh1v368alb4kkkjmo`) — o'zgartirilmaydi. U
   `webClientId` (kodda) va backend tekshiruvi uchun ishlatiladi.
4. Saqlang. O'zgarish 5 daqiqagacha kuchga kiradi.

> **MUHIM:** `src/config/index.ts -> GOOGLE_WEB_CLIENT_ID` aynan **Web** turidagi
> OAuth client ID bo'lishi shart (Android emas). Native kutubxona `idToken`'ni shu
> Web audience bilan oladi, backend (`GOOGLE_OAUTH_CLIENT_ID`) ham shuni tekshiradi.

### Release (Google Play) SHA-1

Play Store'ga AAB yuklasangiz, Google **App Signing** o'z kalitini ishlatadi. SHA-1
ni **Play Console → Setup → App signing** dan oling va uni ham Android client'ga
**qo'shimcha** qilib qo'shing.

---

## 2. Talablar

- **Node 18+**, **JDK 17** (`C:\Program Files\Android\Android Studio\jbr`).
- **Android SDK** (`C:\Users\user\AppData\Local\Android\Sdk`).
- `android/gradle.properties` da `org.gradle.java.home` JBR'ga yo'naltirilgan.

Paketlarni o'rnatish:

```powershell
npm install
```

react-native-vector-icons fontlari `android/app/build.gradle` ichida
`apply from: ".../react-native-vector-icons/fonts.gradle"` orqali avtomatik
bog'lanadi (qo'shimcha qadam shart emas).

---

## 3. Ishga tushirish (development)

Ikki terminal:

```powershell
# 1-terminal: Metro bundler
npm start

# 2-terminal: telefon/emulyatorga o'rnatib ishga tushirish (USB orqali)
npm run android
```

`npm run android` = `react-native run-android`.

---

## 4. Build qilish

```powershell
# Debug APK
cd android; .\gradlew.bat app:assembleDebug
#  -> android\app\build\outputs\apk\debug\app-debug.apk

# Release APK
cd android; .\gradlew.bat app:assembleRelease
#  -> android\app\build\outputs\apk\release\app-release.apk

# Release AAB (Play Store)
cd android; .\gradlew.bat app:bundleRelease
#  -> android\app\build\outputs\bundle\release\app-release.aab
```

`package.json` da qisqartmalar ham bor: `npm run build:android`, `npm run bundle:android`.

---

## 5. Expo'dan nimalar olib tashlandi

| Eski (Expo) | Yangi (bare RN) |
|---|---|
| `expo`, `registerRootComponent` | `index.js` + `AppRegistry.registerComponent` |
| `@expo/vector-icons` | `react-native-vector-icons/<Family>` |
| `expo-linear-gradient` | `react-native-linear-gradient` |
| `expo-av` / `expo-video` | `react-native-video` |
| `expo-image-picker` | `react-native-image-picker` |
| `expo-document-picker` | `react-native-document-picker` |
| `expo-file-system` | `react-native-fs` |
| `expo-sharing` / `expo-intent-launcher` | `react-native-share` / `react-native-file-viewer` |
| `expo-screen-orientation` | `react-native-orientation-locker` |
| `expo-device` / `expo-application` / `expo-constants` | `react-native-device-info` + `src/config` |
| `expo-location` | `@react-native-community/geolocation` |
| `expo-crypto` (randomUUID) | `react-native-uuid` |
| `expo-status-bar` / `expo-web-browser` | RN `StatusBar` / `Linking` |
| `babel-preset-expo` | `@react-native/babel-preset` |
| `.expo/.virtual-metro-entry` | `metro.config.js` (@react-native/metro-config) |

Native tomonda: `MainApplication.kt`/`MainActivity.kt` dan `expo.modules.*`
wrapper'lar, `settings.gradle`/`build.gradle` dan expo autolinking va
`expo-root-project` plagini olib tashlandi.
