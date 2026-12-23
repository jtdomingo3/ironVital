# IronVital

Standalone, 100% offline Android dumbbell strength & men's health companion app (`com.ironvital.app`) designed to run directly before a **PelviFlow** (`com.pelviflow.app`) pelvic-floor relaxation cool-down.

## Key Features
- **Intensive Full-Body A/B Split (35–42 min, 3 non-consecutive days/week):** Week 1 `A-B-A`, Week 2 `B-A-B`, 3-minute dynamic warm-up, 60–75s compound / 45–60s accessory rest intervals, 3-phase 6-month progression curve, automatic Deload Week every 6th week (60% volume).
- **Pelvic-Floor & Post-Varicocelectomy Safe Lifting:** Live universal breathing cue (`Inhale on lower → Exhale smoothly on effort — No breath-holding (No Valsalva)`), `1–2 RIR` target, tall non-clenched hip hinge lockouts, and 1-tap **Launch PelviFlow Cool-Down** handoff.
- **Dynamic Equipment Engine:** Dumbbells-only by default; toggle **Weight Bench** and/or **Pull-Up Stand** anytime without losing historical logs (tracked by both `movementSlot` and `exerciseId`).
- **60 FPS `<ExerciseAnimator/>`:** `react-native-svg` + `react-native-reanimated` v3 vector animations with tracking dumbbells, mat/chair/bench/pull-up bar props, tempo-synced `INHALE / EXHALE` phase pills, unilateral mirroring, and 28 unique exercise poses.
- **Men's Health Nutrition Hub:** 6-pillar daily checklist (no calorie counting), sleep/hydration/BPA-free habits, 24 everyday whole-food meals, and the interactive **Improve My Meal** smart swapper.
- **Offline Privacy & Reliability:** `allowBackup=false`, serialized SQLite `PRAGMA user_version` migrations, wall-clock drift-free timers with `AppState` auto-pause & crash-recovery snapshot, Android Back `Save & Pause / Discard` guard, optional Biometric/PIN lock (60s background timeout + share-sheet suppression), and schema-validated JSON backup/restore.

## Commands
```powershell
npm run generate:assets   # Regenerate offline WAV chimes & SVG/PNG icons
npm run typecheck         # TypeScript strict check
npm run lint              # ESLint check
npm test                  # Run all 6 unit test suites
npx expo config --type introspect
```

## Build & Install Signed Release APK (PowerShell)
1. Create a local release keystore (never commit `keystore/`):
```powershell
New-Item -ItemType Directory -Force -Path keystore | Out-Null
keytool -genkeypair -v -storetype PKCS12 -keystore keystore\ironvital-release.keystore -alias ironvital -keyalg RSA -keysize 2048 -validity 10000
```
2. Create `keystore\keystore.properties`:
```properties
storeFile=ironvital-release.keystore
storePassword=YOUR_STORE_PASSWORD
keyAlias=ironvital
keyPassword=YOUR_KEY_PASSWORD
```
3. Build, zipalign, sign (v1/v2/v3), and verify:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-release-apk.ps1
```
Output: `dist-apk\IronVital-v1.0.0-release-signed.apk`

4. Install via ADB:
```powershell
adb install -r dist-apk\IronVital-v1.0.0-release-signed.apk
```
