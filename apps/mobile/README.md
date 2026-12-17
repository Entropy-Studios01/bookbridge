# BOOKBRIDGE Mobile (`apps/mobile`)

Flutter Android application using **Riverpod** (`flutter_riverpod`) and **GoRouter** (`go_router`), built to connect to the shared NestJS REST API (`apps/api`).

## Live Android Emulator Preview

```powershell
cd C:\Projects\bookbridge\apps\mobile

# Check available emulators / devices
flutter emulators
flutter devices

# Launch the Pixel 7 AVD
flutter emulators --launch bookbridge_pixel_7

# Run with hot reload enabled (10.0.2.2 maps to host localhost:4000)
flutter run -d emulator-5554
```
