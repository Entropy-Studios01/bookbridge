# Android Emulator Setup Guide (BOOKBRIDGE)

BOOKBRIDGE's Flutter Android app (`apps/mobile`, Stage D) will be tested on a real Android Virtual Device (AVD) or physical Android phone—not a browser preview.

## Current Machine Check Summary

Verified on this Windows machine:
- **Flutter SDK:** Installed (`3.44.8` at `C:\src\flutter\flutter`)
- **Android Studio & JDK:** Installed (`C:\Program Files\Android\Android Studio\jbr\bin\java`)
- **Android SDK & Emulator:** Installed (`C:\Users\sudhe\AppData\Local\Android\sdk`, Emulator `36.6.11.0`, all Android licenses accepted)
- **Android Virtual Devices (AVDs):** **None created yet** (`system-images` directory not downloaded yet)

## Option A — Recommended: Create AVD in Android Studio

1. Open **Android Studio**.
2. Click **More Actions → Virtual Device Manager** (or open **Tools → Device Manager**).
3. Click **Create Virtual Device** (`+`).
4. Choose a phone profile (e.g., **Pixel 7** or **Medium Phone**), then click **Next**.
5. Download a system image (recommended: **API 35 (Android 15)** or **API 34**, `x86_64` with **Google APIs**).
6. Click **Next → Finish** to create the AVD (for example, `Pixel_7_API_35`).
7. Verify Flutter sees it:
   ```powershell
   flutter emulators
   ```

## Option B — Command Line (`sdkmanager` & `avdmanager`)

```powershell
$SDK_BIN = "$env:LOCALAPPDATA\Android\sdk\cmdline-tools\latest\bin"

# 1. Install a Google APIs x86_64 system image (example: API 35)
& "$SDK_BIN\sdkmanager.bat" "system-images;android-35;google_apis;x86_64"

# 2. Create the AVD
& "$SDK_BIN\avdmanager.bat" create avd -n bookbridge_pixel -k "system-images;android-35;google_apis;x86_64" -d "pixel_7"
```

## Launching & Running BOOKBRIDGE on Android (Stage D)

1. Start the emulator:
   ```powershell
   flutter emulators --launch <EMULATOR_ID>
   ```
2. Confirm the virtual Android device is online:
   ```powershell
   flutter devices
   ```
3. Run the Flutter app with hot reload enabled (inside `apps/mobile`, once Stage D starts):
   ```powershell
   cd C:\Projects\bookbridge\apps\mobile
   flutter run -d <ANDROID_DEVICE_ID>
   ```
   Press `r` in the terminal for hot reload or `R` for hot restart.
4. Note for connecting the Android emulator to the local NestJS API (`PORT=4000`):
   Inside the Android emulator, `localhost` refers to the emulator itself—use `http://10.0.2.2:4000/api/v1` (or pass `--dart-define=API_BASE_URL=http://10.0.2.2:4000/api/v1`).
