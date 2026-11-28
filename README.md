# SyncCycle

**SyncCycle** is a free, private menstrual cycle & wellness companion with optional partner care. Google sign-in. Installable as a PWA. Not a medical device and not medical advice.

**Live:** [sync-cycle.vercel.app](https://sync-cycle.vercel.app)  
**Support:** In-app Live Chat (when chat access is granted) or **amaaralisyed2011@gmail.com**  
**Pricing:** Free plan ($0) — no paid subscriptions currently.

Public pages: [/pricing](https://sync-cycle.vercel.app/pricing) · [/support](https://sync-cycle.vercel.app/support) · [/faq](https://sync-cycle.vercel.app/faq) · [/privacy](https://sync-cycle.vercel.app/privacy) · [/terms](https://sync-cycle.vercel.app/terms)

## Screenshots

Mobile UI (390×844) from the live product and app shell:

| Login | Home | Calendar |
| :---: | :---: | :---: |
| ![Login](docs/screenshots/01-login.png) | ![Home](docs/screenshots/02-home.png) | ![Calendar](docs/screenshots/03-calendar.png) |

| Log | Insights | Relief |
| :---: | :---: | :---: |
| ![Log](docs/screenshots/04-log.png) | ![Insights](docs/screenshots/05-insights.png) | ![Relief](docs/screenshots/06-relief-ideas.png) |

Also in `docs/screenshots/`: [Profile](docs/screenshots/06-profile.png).

## Features

- **Period tracking** — Calendar map, cycle phases, and predictions from your history
- **Daily log** — Flow, symptoms, mood, notes, and first-day-of-cycle anchors
- **Home & New Here** — Today view with phase guidance; New Here mode for gentler onboarding
- **Insights** — Cycle length, regularity, My Cycles, and shareable summaries
- **Relief ideas** — Practical self-care suggestions grounded in logged symptoms
- **Profile** — Identity, appearance, app lock, data/privacy export, reminders
- **Partner / admin care** — Optional sharing and partner console for trusted care
- **Chat access** — In-app Live Chat when `chatAccess` (or admin) is granted
- **OneSignal push** — Free-tier web push (no Firebase Blaze); tags for reminder prefs
- **PWA** — Installable shell with Workbox precache; OneSignal SW under `/onesignal/`

## Stack

React · TypeScript · Vite · Tailwind · shadcn/ui · Firebase (Auth, Firestore, RTDB, Storage) · OneSignal · Cloudinary (chat media) · `vite-plugin-pwa`

## Setup

```bash
npm install
cp .env.example .env.local   # fill values
npm run dev
```

Create `.env.local` from [`.env.example`](./.env.example). Do **not** commit real `.env` / `.env.local`.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPPORT_EMAIL` | Public support address |
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Auth domain |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project id |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender id (config) |
| `VITE_FIREBASE_APP_ID` | Firebase web app id |
| `VITE_ONESIGNAL_APP_ID` | OneSignal App ID |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud for chat media |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Unsigned upload preset |

Code can fall back to built-in defaults if env vars are missing so local runs keep working until you migrate fully to `.env.local`.

## Firebase rules

```bash
firebase deploy --only firestore:rules,storage,database
firebase deploy --only firestore:indexes
```

Repo includes `firestore.rules`, `database.rules.json`, `storage.rules`, `firestore.indexes.json`, and `firebase.json`.

## OneSignal / PWA

1. Create a OneSignal app → Web platform → site URL (+ localhost for dev).
2. Set `VITE_ONESIGNAL_APP_ID` in `.env.local`.
3. App links **External User Id** = Firebase `uid` after auth.
4. Reminder prefs sync as tags: `water_reminders`, `log_reminders`, `selfcare_reminders`, `cycle_reminders`, `notifications_enabled`.
5. Service worker: `public/onesignal/OneSignalSDKWorker.js` (scope `/onesignal/`), separate from the Workbox PWA SW.

```bash
npm run build
npm run preview
npm run test:smoke
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). By participating you agree to the [Code of Conduct](./CODE_OF_CONDUCT.md). Security reports: [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © Amaar Ali
