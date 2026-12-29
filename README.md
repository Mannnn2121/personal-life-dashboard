# Personal Life Dashboard

![Platform](https://img.shields.io/badge/platform-Android%20%7C%20Web-285B59?style=flat)
![React](https://img.shields.io/badge/React-19.3-20232A?style=flat)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6?style=flat)
![Release](https://img.shields.io/badge/APK-v1.0.0-16A34A?style=flat)

An offline-first personal organizer for Android and web. It keeps daily schedules, university timetables (with PDF/OCR import and local alarms), gym logs, personal finances, health habits, PIN-locked documents, and QR utilities in one app—with all data stored locally on your device.

> [!TIP]
> **Download Android APK:** Get `Personal-Life-Dashboard-v1.0.0.apk` (4.65 MB) from the [latest GitHub Release](https://github.com/Mannnn2121/personal-life-dashboard/releases/latest).

## Modules

- **Home** (`HomePage`): Daily overview, greeting, active class alarm banner, and quick shortcuts.
- **Agenda** (`AgendaPage`): Day-to-day schedule, tasks, and recurring reminders.
- **Gym** (`GymPage`): Workout logging with exercise machine illustrations (`MachineIllustration`) and progress charts (`gymAnalytics`).
- **Study** (`StudyPage`): Course management with automatic PDF/image timetable parsing (`pdfjs-dist` + `tesseract.js` OCR) and local class alarms via Capacitor notifications.
- **Finance** (`FinancePage`): Income/expense tracker with category summaries and cashflow charts.
- **Health** (`HealthPage`): Daily water intake goal and personal health logs.
- **Productivity** (`ProductivityPage`): To-dos, habits, and daily focus tracking.
- **Files** (`FilesPage`): Local vault for important documents protected by an optional PIN lock.
- **Tools** (`ToolsPage`): Built-in QR code generator (`qrcode`) and QR scanner (`jsqr`).
- **Profile** (`ProfilePage`): App settings, security PIN, backups, and data exports.

## Settings and Data Controls

All configuration lives in **Profile** (`ProfilePage`):

| Setting | Options / Behavior |
| --- | --- |
| Identity and Water Goal | Set your display name for the home greeting and a daily water intake target in `ml` (minimum `500 ml`). |
| Gym Weight Unit | Switch workout weights between `kg` and `lb`. |
| Security PIN | Optional PIN lock (minimum 4 characters, hashed locally) to guard sensitive entries in the Files vault. |
| Full Backup / Restore | Export and import the entire app state as a single `.json` file with no cloud account required. |
| Data Exports | Export separate `.csv` files for Finance, Gym, and Health, or generate a printable summary report. |
| Reset Data | Restore sample seed data or wipe everything to start blank. |
| Navigation Shortcuts | Android hardware back button closes modals/returns to Home (double-back exits); `Ctrl+K` opens global search on desktop/web. |

<details>
<summary><strong>Project Structure</strong></summary>

```text
personal-life-dashboard/
├── android/               # Capacitor 7 Android project (com.personallife.dashboard)
├── public/                # Static assets
├── src/
│   ├── components/        # Charts, modals, gym illustrations, schedule upload, alarm banner
│   ├── context/           # AppContext global state
│   ├── db/                # Local storage wrapper, PIN hashing, seed data
│   ├── pages/             # 10 module pages
│   ├── types/             # TypeScript models
│   └── utils/             # Alarms, CSV/JSON/print exports, gym analytics, schedule parser
├── capacitor.config.json
├── package.json
└── vite.config.ts
```

</details>

<details>
<summary><strong>Build from Source</strong></summary>

```bash
npm install

# Run local dev server
npm run dev

# Build production web bundle
npm run build

# Sync and open Android project in Android Studio
npx cap sync android
npx cap open android
```

</details>
