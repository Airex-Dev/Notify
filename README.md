# Notify

Your daily-life ecosystem for Android — **money tracker, notes, calendar & reminders, habits, and a dashboard**, offline-first.

- **UI:** Svelte 5 + TypeScript + Tailwind CSS
- **Native shell:** Capacitor (Android)
- **Data:** IndexedDB (Dexie) — lives on your phone, fully offline
- **Export:** Markdown (finance / habits / daily notes) for portability
- **CI:** GitHub Actions builds the signed APK on every push

## Modules

| Module   | What it does                                                        |
| -------- | ------------------------------------------------------------------- |
| 🏠 Home  | Today's check-ins (08:30 / 23:30), spend vs budget, habit ring, top priorities |
| 💰 Money | 10-second expense logging, categories, monthly summary, breakdown charts |
| 📝 Notes | Inbox quick-capture + daily notes, `#tags`, search, done-state       |
| 📅 Calendar | Month view, events, local notification reminders                  |
| ✅ Habits | Daily checkboxes, 7-day dots, streaks, weekly score                 |

## Development

```bash
npm install
npm run dev        # web dev server
npm run check      # svelte-check + tsc
npm run build      # production web build -> dist/

npx cap sync android   # copy web build into android/
```

Open the `android/` folder in Android Studio to run on a device, or use the CI below.

## CI / CD (GitHub Actions)

Every push to `main`:

1. type-check + web build
2. `cap sync` + Gradle `assembleRelease`
3. APK uploaded as the **notify-apk** artifact

Push a tag (`v1.1.0`) and the APK is also attached to a GitHub Release.

### Release signing secrets

The release build is signed with a keystore stored as repo secrets:

| Secret                     | Value                                        |
| -------------------------- | -------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`  | `base64 -w0 keystore.jks`                    |
| `ANDROID_KEYSTORE_PASSWORD`| keystore password                            |
| `ANDROID_KEY_ALIAS`        | key alias                                    |
| `ANDROID_KEY_PASSWORD`     | key password                                 |

Without the secrets, the workflow still builds (debug signing), but updates won't install over it — set the secrets before the first phone install.

```bash
gh secret set ANDROID_KEYSTORE_BASE64 < keystore.b64
gh secret set ANDROID_KEYSTORE_PASSWORD
gh secret set ANDROID_KEY_ALIAS
gh secret set ANDROID_KEY_PASSWORD
```

## Install on phone

Download the artifact/Release APK and install it (allow "install unknown apps" for your browser/file manager once).

```bash
gh run download --name notify-apk --dir /tmp/notify-apk
python3 "$OPENCODE_CONFIG_HOME/skills/android-device/android_device.py" file-save --path ... --destination downloads
```

## Versioning

Bump `versionCode` / `versionName` in `android/app/build.gradle` for each Play-style update.
