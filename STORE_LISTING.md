# MetroGo SA — Google Play & App Store Listing Pack

Use the ready-to-paste copy and assets below when creating your **Google Play Console** and **App Store Connect** store listings.

---

## 1. Graphics Included in `store-assets/`

- **App Icon (512 × 512 px PNG):** `store-assets/play-icon-512x512.png`
- **Google Play Feature Graphic (1024 × 500 px PNG):** `store-assets/feature-graphic-1024x500.png`
- **Privacy Policy Web Page (ready to upload):** `public/privacy-policy.html` *(update `support@metrogo-sa.example` with your real email before hosting)*

---

## 2. Google Play Store Copy

- **App Name (30 chars max):** `MetroGo SA: Adelaide Transit` *(28 chars)*
- **Short Description (80 chars max):**
  `Live Adelaide Metro buses, O-Bahn, trains & trams with hop-off alerts.` *(70 chars)*
- **Category:** Maps & Navigation
- **Content Rating:** Everyone / 3+

### Full Store Description (ready to paste)

```text
MetroGo SA helps you get around Adelaide across buses, the O-Bahn, trains, and trams with live vehicle tracking, clear route timetables, and reliable stop alerts.

Plan a trip from anywhere in greater Adelaide, check real-time departures at nearby stops, or lock your phone during a ride and let MetroGo SA let you know one stop before it is time to get off.

Key Features
• Live Vehicle Tracking & Countdowns: Watch Adelaide Metro buses, O-Bahn coaches, trains, and Glenelg trams move live on the street map with real-time delay status.
• Hop-Off & Bell Alerts: Pick your exit stop and get a notification with sound and vibration one stop before arrival, even when your screen is off or you are using another app.
• Quick Trip Planner: Compare fast and direct connections across Adelaide Metro services with MetroCARD Peak and Off-Peak fare estimates.
• Full Stop & Route Timetables: Switch directions cleanly with opposite-side stop flipping, browse all upcoming times for today or tomorrow, and keep schedules available offline.
• Service Disruptions & Detours: See active route notices filtered specifically for the lines you ride or across the wider network.
• Ask Mate Assistant & Station Guides: Quickly ask about Adelaide destinations, Park 'n' Ride bays, bike rules, and nearby stops.
• Built for Accessibility: Supports crisp Light Mode, Dark Mode, High-Contrast Mode, reduced motion, and Android Home Screen departure widgets.

Independent App & Data Attribution
MetroGo SA is an independent app built for South Australian commuters and is not affiliated with, sponsored by, or endorsed by Adelaide Metro or the Government of South Australia.

Public timetable and live vehicle data is sourced from the Government of South Australia (Department for Infrastructure and Transport) under the Creative Commons Attribution 4.0 International Licence (CC BY 4.0). Map tiles are provided by Esri and OpenStreetMap contributors.
```

---

## 3. Apple App Store Copy

- **App Name (30 chars max):** `MetroGo SA`
- **Subtitle (30 chars max):** `Adelaide Buses, Trains & Trams` *(30 chars)*
- **Promotional Text (170 chars max):**
  `Live Adelaide Metro departures, route planning, interactive transit maps, and reliable background hop-off alerts across Greater Adelaide.`
- **Keywords (100 chars max, comma-separated):**
  `adelaide,metro,bus,train,tram,obahn,timetable,transit,commute,south australia,stops,tracker,trip` *(94 chars)*

---

## 4. Data Safety (Google Play) & App Privacy (App Store)

When filling out the privacy questionnaire on both stores:
- **Does your app collect or share user data?** Yes — **Precise Location** (collected transiently on-device & only for app functionality).
- **Is location data shared with third parties?** **No** (location coordinates are not sold, shared with advertisers, or tied to a user account).
- **Is collection optional?** Yes (you can manually choose Adelaide stops or suburbs instead of GPS).
- **Stored locally on device:** Saved Home/Work stops, starred routes, and recent searches stay strictly on the user's phone.
- **No user accounts:** Choose *"App does not require account creation"*.

---

## 5. Google Play Background Location & Foreground Service Declaration

Because MetroGo SA includes live background trip tracking (`FOREGROUND_SERVICE_LOCATION` & `ACCESS_BACKGROUND_LOCATION`), Play Console asks for a **short unlisted YouTube video (20–40 seconds)** showing how a rider uses it. Record your phone screen doing these 4 steps:
1. Tap a live bus or trip and pick a **hop-off stop**, then start the ride.
2. Open the **Live Trip** details card and tap **Allow background** to show the in-app **Background Location for Live Trips** explanation dialog before the Android *"Allow all the time"* prompt.
3. Lock the screen / switch apps for 5 seconds and pull down the Android notification shade showing the live **progress bar + Next Stop / End Ride** notification.
4. Tap **End Ride** (or arrive) to show tracking stopping cleanly.

---

## 6. Automatic Nightly GTFS Updates & Privacy Policy Hosting (Connected)

The app is already pre-wired in `app.json` to use **GitHub account `Synduction`** via a **separate, source-code-free data repository** (`metrogo-sa-data`) so your app source code stays 100% private:

- **Configured GTFS Base URL:** `https://synduction.github.io/metrogo-sa-data/gtfs`
- **Configured Privacy Policy URL:** `https://synduction.github.io/metrogo-sa-data/privacy-policy.html`

To activate it (takes ~2 minutes):
1. On GitHub (`github.com/Synduction`), create a new **public** repository named **`metrogo-sa-data`**.
2. Push **only** the contents of `store-assets/metrogo-sa-data-repo/` (it contains just the timetable builder script, nightly workflow, and `privacy-policy.html` — zero app code).
3. In that GitHub repo, open **Settings → Pages**, set **Source** to **GitHub Actions**, and run **Actions → Update Adelaide Metro GTFS & Pages → Run workflow**. Once finished, nightly timetable updates and your Privacy Policy link go live automatically!
