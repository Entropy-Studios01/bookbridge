# Android Emulator Setup Guide (BOOKBRIDGE)

BOOKBRIDGE's Flutter Android app (`apps/mobile`) runs on a live Android Virtual Device (`bookbridge_pixel_7`) or physical Android device—not a browser preview.

## Configured Environment (Verified)

- **Flutter SDK:** `3.44.8` (`C:\src\flutter\flutter`)
- **Android Studio & JDK:** `C:\Program Files\Android\Android Studio\jbr`
- **Android SDK & Emulator:** `C:\Users\sudhe\AppData\Local\Android\sdk` (Emulator `36.6.11.0`, Platform Tools `37.0.0`, all licenses accepted)
- **System Image:** `system-images;android-35;google_apis;x86_64` (Android 15, API 35)
- **Configured AVD:** `bookbridge_pixel_7` (Pixel 7 profile)

## Launching & Running BOOKBRIDGE on Android

1. Launch the Pixel 7 emulator:
   ```powershell
   flutter emulators --launch bookbridge_pixel_7
   ```
2. Verify the virtual Android phone is attached:
   ```powershell
   flutter devices
   ```
3. Run the Flutter app with hot reload enabled (in `apps/mobile`):
   ```powershell
   cd C:\Projects\bookbridge\apps\mobile
   flutter run -d emulator-5554
   ```
   Press `r` in the terminal for hot reload or `R` for hot restart.
4. Connecting to the local NestJS API (`PORT=4000`):
   Inside the Android emulator, `10.0.2.2` maps to the host machine's `localhost` (`http://10.0.2.2:4000/api/v1`), which is already configured as the default in `apps/mobile/lib/core/config/app_config.dart`.
