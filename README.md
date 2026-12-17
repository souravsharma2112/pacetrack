# PaceTrack

**PaceTrack** is an offline-first React Native fitness & run-tracking Android application built with **Redux Toolkit**, **TanStack Query**, **SQLite (`@op-engineering/op-sqlite`)**, **Google Maps**, and **React Native Vision Camera**. Track runs in real time with native Android GPS, inspect routes & period stats offline, and capture post-workout photo moments overlaid with your GPS polyline and workout metrics.

---

## App UI Screenshots

| Home Dashboard | Live GPS Tracking | Workout Saved Modal | Stats & Activity History |
| :---: | :---: | :---: | :---: |
| ![Home Dashboard](./src/assets/image/home.png) | ![Live GPS Tracking](./src/assets/image/52667.png) | ![Workout Saved Modal](./src/assets/image/52668.png) | ![Stats & Activity History](./src/assets/image/52673.png) |

| Location Permission | Camera Permission | Moment Overlay Studio | Saved to Gallery |
| :---: | :---: | :---: | :---: |
| ![Location Permission](./src/assets/image/52666.png) | ![Camera Permission](./src/assets/image/52669.png) | ![Moment Overlay Studio](./src/assets/image/52670.png) | ![Saved to Gallery](./src/assets/image/52672.png) |

---

## Key Features

- **Offline-First SQLite Architecture**: Local persistence for `workouts`, `route_points`, `user_profile`, and `sync_queue` using `@op-engineering/op-sqlite` with WAL mode, foreign keys, transactional writes, and mid-run crash recovery.
- **Redux Toolkit & TanStack Query**: Centralized global state (`workout`, `stats`, `user`, `sync`, `ui` slices) hydrated on launch via TanStack Query (`useAppInitialization`) alongside custom hooks (`useWorkoutTracker`, `useWorkouts`, `useStats`, `useUserProfile`, `useModal`).
- **Real-Time Native Android GPS Tracking**: Custom Kotlin `GPSLocation` native module + anti-drift stationary filtering, EMA speed smoothing, automatic stationary speed decay (`0.0 km/h`), moving-time calorie calculation, and live elevation gain.
- **Interactive Route Map**: Google Maps (`react-native-maps`) with two-layer high-contrast live polylines, directional bearing arrows, live runner marker, auto-follow camera with pan-recenter button, and a dark glassmorphic `WorkoutDashboard`.
- **Moment Capture & Share Studio**: Powered by `react-native-vision-camera` v5 and `react-native-view-shot` — snap a post-run photo, toggle **Glass**, **Minimal**, or **Poster** overlay templates with your GPS polyline & stats, save directly to device Gallery (`Pictures/PaceTrack`) + SQLite, or share image + caption via native Android `FileProvider` (`MediaShareModule`).
- **Animated Splash & Custom Modals**: Branded animated `SplashScreen` during offline storage initialization and a unified Redux-driven `CustomModal` replacing native alerts.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.1` (New Architecture enabled), React `19.3.0`, TypeScript |
| State & Async Initialization | `@reduxjs/toolkit`, `react-redux`, `@tanstack/react-query` |
| Offline Database | `@op-engineering/op-sqlite` |
| Maps & Native GPS | `react-native-maps`, `react-native-svg`, Custom Kotlin `GPSLocationModule` |
| Camera & Image Sharing | `react-native-vision-camera` v5 (`react-native-nitro-modules`, `react-native-nitro-image`), `react-native-view-shot`, Custom Kotlin `MediaShareModule` + `FileProvider` |
| Navigation & UI | `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-reanimated`, `react-native-linear-gradient`, `react-native-vector-icons` |

---

## Project Structure

```text
src/
├── assets/
│   ├── fonts/                  # Montserrat font family
│   ├── icons/                  # App icons & map assets
│   └── image/                  # UI screenshots & avatar/banner assets
├── components/
│   ├── card/                   # ActivityCard, StatsCard, ActivitySlideCard
│   ├── carousel/               # Animated ActivityCarousel
│   ├── common/                 # GlobalModal, StatsSection, ActivityRoute, SectionWrapper
│   ├── header/                 # HomeHeader (with offline sync queue indicator)
│   └── ui/                     # CustomModal, Logo, IconBadge, RoundedButton, SquareBlob
├── database/
│   ├── sqlite.ts               # Database initialization, WAL, schema & migrations
│   └── repositories/           # workoutRepository, userRepository, syncQueueRepository
├── hooks/                      # useAppInitialization, useWorkoutTracker, useWorkouts, useStats, useUserProfile, useModal
├── lib/                        # queryClient.ts
├── navigation/                 # RootStack, TabNavigator
├── screens/
│   ├── splash/                 # Animated SplashScreen
│   ├── home/                   # HomeScreen, SquareBlobCard, ShareYourActivitySection
│   ├── stats/                  # StatsScreen, ActivitySection
│   ├── activity/               # ActivityScreen, MapSection, WorkoutDashboard
│   └── moment/                 # CaptureMomentScreen, MomentOverlay
├── services/                   # gpsTrackerService, modalService, shareService
├── store/                      # Redux store & slices (workout, stats, user, sync, ui)
├── theme/                      # Colors & typography
├── types/                      # TypeScript domain models
└── utils/                      # Distance & metric formatters
```

---

## Getting Started

### Prerequisites

- Node.js `>= 22.11.0`
- Android Studio / Android SDK configured (see [React Native Environment Setup](https://reactnative.dev/docs/set-up-your-environment))

### 1. Install Dependencies

```sh
npm install
```

### 2. Start Metro Bundler

```sh
npm start
```

### 3. Build & Run on Android

```sh
npx react-native run-android
```

---

## Verification & Scripts

```sh
# Run unit tests
npm test

# TypeScript type check
npx tsc --noEmit

# ESLint
npm run lint
```
