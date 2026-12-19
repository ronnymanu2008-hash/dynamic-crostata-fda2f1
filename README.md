# FocusFlow Planner

Offline-first personal task manager + full-year colour calendar.
Vite + React + TypeScript + Tailwind, wrapped for Android with Capacitor.

## Folder structure

```
focusflow/
├── index.html
├── package.json
├── vite.config.ts            # base './' so the build works on the web and in the APK
├── tailwind.config.js / postcss.config.js / tsconfig.json
├── capacitor.config.ts       # appId, appName, webDir: dist
├── public/
│   ├── manifest.webmanifest  # installable PWA
│   ├── sw.js                 # offline cache (web only)
│   └── icon.svg
└── src/
    ├── main.tsx · App.tsx · index.css
    ├── types/index.ts                 # Task, Settings, ReminderEvent, AnalysisResult, AnalysisProvider…
    ├── utils/
    │   ├── date.ts                    # local-time date helpers (no UTC off-by-one)
    │   ├── tasks.ts                   # sorting, spans, red/green/blue classification, calendar index
    │   ├── reminders.ts               # effort-aware reminder scheduler + in-app active alerts
    │   ├── analyzer.ts                # deterministic offline workload analyzer
    │   ├── progress.ts                # day/month completion + streak
    │   ├── storage.ts                 # localStorage persistence, JSON validate/import/export
    │   ├── notify.ts                  # browser Notification + Android LocalNotifications
    │   ├── constants.ts · id.ts
    ├── store/AppStore.tsx             # context + reducer, live clock, reminder firing
    ├── hooks/useAnalysis.ts           # live analysis (+ optional LLM provider hook)
    └── components/
        ├── YearCalendar · DayPanel · TaskList · TaskItem · AddTaskModal
        ├── TomorrowBanner · AlertBanners · CarryoverCard · ProjectBlocks
        ├── AnalysisPanel · DigestView · SettingsPanel
        └── BottomNav · Sheet · Icon · ProgressRing
```

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173 (also on your LAN)
npm run build        # type-check + production build into dist/
npm run preview      # serve dist/ to test the offline PWA
```

## Build the Android APK (Capacitor)

Requirements: Node 18+, **JDK 17**, Android Studio (or just the Android SDK with `ANDROID_HOME` set).

```bash
npm install
npm run build
npx cap add android          # first time only – creates the android/ project
npm run cap:sync             # = npm run build && npx cap sync android

# Option A – Android Studio
npx cap open android         # then Build ▸ Build Bundle(s)/APK(s) ▸ Build APK(s)

# Option B – command line
cd android
./gradlew assembleDebug      # Windows: gradlew.bat assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk   (install with: adb install -r app-debug.apk)
```

After any web change: `npm run cap:sync`, then rebuild.

Signed release APK (for sharing/Play Store): create a keystore, then use Android Studio
**Build ▸ Generate Signed Bundle / APK**, or configure signing in `android/app/build.gradle` and run `./gradlew assembleRelease`.

### Reminders on Android
- Tapping **Settings ▸ Enable notifications** asks for the Android 13+ notification permission.
  The app then schedules every upcoming reminder with the OS (`@capacitor/local-notifications`), so they fire even when the app is closed.
- Android may delay inexact alarms by a few minutes under battery optimisation. For exact timing add
  `<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />` to
  `android/app/src/main/AndroidManifest.xml` and allow "Alarms & reminders" for the app.
- In-app banners always work, with or without permission.

### Backups on Android
"Download backup" uses a browser file download, which some Android WebViews don't support. Use **Copy backup**
(paste into a note/message) and **Import pasted**, or add `@capacitor/filesystem` + `@capacitor/share` later.

## Plugging in an LLM later

`useAnalysis(provider)` accepts an `AnalysisProvider`:

```ts
const provider: AnalysisProvider = {
  name: 'my-llm',
  async enhance(result, tasks) {
    const res = await fetch('/api/advice', { method: 'POST', body: JSON.stringify({ result, tasks }) });
    return (await res.json()).notes as string[];
  },
};
// const { result, aiNotes } = useAnalysis(provider);   // keep `provider` stable (module scope)
```
The deterministic analysis in `utils/analyzer.ts` keeps working offline either way.

## Rules at a glance

| Calendar colour | Meaning |
|---|---|
| 🔴 Red | overdue · High/Critical importance · due within 2 days with 2h+ of work |
| 🔵 Blue | normal (Medium) tasks · multi-day project days |
| 🟢 Green | completed · low-stress Low-importance quick tasks |

| Reminder rule | Schedule |
|---|---|
| Quick task (Smart) | 6 PM the day before + a few hours before the due time |
| Multi-day (Smart) | start warning · halfway check-in (3+ days) · 6 PM the day before · urgent final-day alert |
| Day before only | 6 PM the day before |
