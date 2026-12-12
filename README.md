# Notely

## Table of Contents

- [Project Overview](#project-overview)
- [Project Objectives](#project-objectives)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [System Architecture](#system-architecture)
- [Project Folder Structure](#project-folder-structure)
- [Firebase Integration](#firebase-integration)
- [Installation and Setup](#installation-and-setup)
- [Running the Application](#running-the-application)
- [Main Application Screens](#main-application-screens)
- [State Management](#state-management)
- [Navigation Structure](#navigation-structure)
- [Notifications and Device Features](#notifications-and-device-features)
- [Testing and Validation](#testing-and-validation)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Author and Academic Project Information](#author-and-academic-project-information)

## Project Overview

Notely is a cross-platform mobile note-taking application built with React Native, Expo, and TypeScript. It lets signed-in users create and organize notes, search their notes, mark notes as pinned, and choose note colors. Firebase Authentication and Cloud Firestore provide account and cloud data services. The app also includes local reminder notifications and optional note expiration.

The application uses the Firebase JavaScript SDK. Firebase behavior requires a developer-configured Firebase project, valid local environment variables, and deployed Firestore security rules.

## Project Objectives

- Provide a simple mobile interface for creating and managing personal notes.
- Organize notes with built-in and user-created categories.
- Keep each user's cloud data isolated through authenticated access and Firestore rules.
- Offer local preferences such as dark mode, note colors, reminders, and expiration.
- Use a typed, component-based React Native architecture.

## Key Features

- **Registration and login:** Email/password account creation and sign-in, with basic form validation.
- **Firebase Authentication:** Includes sign-out, password-reset email requests, and persistent native authentication through AsyncStorage.
- **Note management:** Create, read, update, and delete notes stored in Cloud Firestore.
- **Categories:** Built-in categories (`Personal`, `Work`, `Ideas`, `Study`, and `Other`), custom category creation, and category-based filtering.
- **Search:** Search note titles, content, and category names from the Home screen.
- **Pinning:** Pin and unpin notes for quick access on Home and the Pinned screen.
- **Themes:** Light and dark themes; the selected appearance is saved locally using AsyncStorage.
- **Note colours:** Choose from lavender, peach, mint, sky, and butter.
- **Reminder notifications:** Schedule a local notification for a selected date and time. The app requests notification permission and reconciles scheduled notifications with saved notes.
- **Note expiration:** Choose 5, 10, or 15 minutes, or no expiration. Expired notes are hidden and cleanup is attempted while the app is active or when it returns to the foreground. **Deletion is not guaranteed while the app remains closed** because no backend scheduled cleanup is configured.

Reminder delivery depends on device permissions and operating-system behavior. The implementation uses local notifications; it does not implement remote push notifications or a server-side reminder service.

## Technology Stack

| Area | Technology |
| --- | --- |
| Mobile framework | React Native 0.88, Expo SDK 58 |
| Language | TypeScript with strict compiler options |
| Authentication and data | Firebase JavaScript SDK 13 |
| Database | Cloud Firestore |
| Navigation | React Navigation 7 (native stack and bottom tabs) |
| App state | React Context API |
| Local persistence | AsyncStorage |
| Notifications | `expo-notifications` |
| Date/time selection | `@react-native-community/datetimepicker` |
| Icons | Ionicons via `@expo/vector-icons` |
| Linting | ESLint with Expo configuration |

## Application Architecture

The root component ([App.tsx](./App.tsx)) installs the gesture-handler and safe-area roots, sets the notification presentation handler, and nests the theme, authentication, and notes providers around the navigator.

Responsibilities are divided between:

- **Screens** for authentication, note browsing/editing, categories, pinned notes, and settings.
- **Reusable components** for buttons, inputs, note cards, status messages, and authentication layouts.
- **Contexts** for authentication state, notes/categories state, and theme preference.
- **Services** for Firebase setup, user profiles, notes, categories, reminder reconciliation, and expiration cleanup.
- **Types and constants** for typed note/profile/navigation data, theme palettes, note colors, and default categories.

## System Architecture

Notely is a client application with Firebase-hosted authentication and cloud data. The mobile app owns presentation, state coordination, local preferences, and local notification scheduling. Firebase Authentication and Cloud Firestore are remote backend services; AsyncStorage and Expo Notifications are device-side functionality.

### Overall Architecture and Data Flow

```mermaid
flowchart LR
  subgraph CLIENT["Client application · React Native + Expo + TypeScript"]
    UI["Screens and reusable components"]
    NAV["React Navigation"]
    AUTHCTX["AuthContext"]
    NOTESCTX["NotesContext"]
    THEMECTX["ThemeContext"]
    AUTHSDK["Firebase Auth SDK"]
    PROFILE["User profile service"]
    DATA["Note, category, and expiration services"]
    REMINDERS["Reminder service"]
    STORAGE[("AsyncStorage<br/>native auth persistence · theme preference<br/>reminder records")]
    NOTIFICATIONS["Expo Notifications<br/>local scheduling and cancellation"]
    OS["Android / iOS notification system"]

    UI -->|"user actions"| AUTHCTX
    UI --> NOTESCTX
    UI --> THEMECTX
    AUTHCTX -->|"authentication operations"| AUTHSDK
    AUTHSDK -->|"native persistence"| STORAGE
    AUTHCTX -->|"registration profile write"| PROFILE
    NOTESCTX --> DATA
    DATA -->|"note and category operations"| FIRESTORE
    FIRESTORE -->|"snapshot updates"| NOTESCTX
    DATA -->|"expiration cleanup request"| FIRESTORE
    NOTESCTX --> REMINDERS
    REMINDERS -->|"reminder mapping"| STORAGE
    THEMECTX -->|"theme preference"| STORAGE
    REMINDERS -->|"schedule or cancel"| NOTIFICATIONS
    NOTIFICATIONS --> OS
    AUTHCTX -->|"user state"| NAV
    THEMECTX -->|"theme state"| NAV
    NAV -->|"selects and presents screens"| UI
  end

  subgraph FIREBASE["Firebase backend"]
    AUTH["Firebase Authentication"]
    FIRESTORE[("Cloud Firestore")]
  end

  AUTHSDK -->|"email/password requests"| AUTH
  AUTH -->|"auth state and user identity"| AUTHCTX
  PROFILE -->|"profile document write"| FIRESTORE
```

### Frontend and Context State

The React Native frontend is composed of screens and shared components under `src/`. [App.tsx](./App.tsx) wraps the application in the gesture and safe-area roots, then provides `ThemeProvider`, `AuthProvider`, and `NotesProvider` before rendering [AppNavigator](./src/navigation/AppNavigator.tsx).

- [AuthContext](./src/context/AuthContext.tsx) exposes the Firebase user, loading/error state, and registration, login, logout, and password-reset actions.
- [NotesContext](./src/context/NotesContext.tsx) uses the signed-in user's UID to load notes and categories, provides note/category mutations, and coordinates expiration cleanup and reminder reconciliation.
- [ThemeContext](./src/context/ThemeContext.tsx) stores the selected light/dark theme locally.

Screens call context actions and render context state; the contexts coordinate with the service modules rather than having screens directly manage Firebase subscriptions.

### Authentication Flow

Registration and login screens call methods exposed by `AuthContext`. The context uses Firebase Authentication's email/password methods and listens for changes with `onAuthStateChanged`. On registration, it also writes a profile document to `users/{uid}` through the [user service](./src/services/userService.ts). The resulting Firebase user identity controls which navigation flow is displayed and which user-specific Firestore subscriptions are opened. Native Firebase Auth persistence is configured with AsyncStorage; web uses Firebase's default `getAuth` initialization.

### Firestore Storage and Synchronization

Firestore stores the profile, custom categories, and notes using this structure:

```text
users/{userId}
users/{userId}/categories/{categoryId}
notes/{noteId}                         # includes a userId ownership field
```

After authentication, `NotesContext` subscribes to notes filtered by `userId` and to categories under that user's document. The [note service](./src/services/noteService.ts) and [category service](./src/services/categoryService.ts) use Firestore snapshot listeners, so incoming changes update context state and are reflected by the screens. Create, update, pin/unpin, and delete actions flow from screens through `NotesContext` and the relevant service to Firestore. Firestore security rules must be deployed separately and enforce owner-based access; the app does not deploy rules itself.

### Local Reminder Workflow

Reminders are device-local, not a Firebase backend service. When a user enables a reminder, the editor requests notification permission and saves the reminder time with the note in Firestore. When the notes subscription supplies the current notes, `NotesContext` asks the [reminder service](./src/services/reminderService.ts) to reconcile them with notifications already scheduled on that device. The service schedules or cancels local notifications through Expo Notifications and stores a mapping of note IDs to notification IDs and reminder times in AsyncStorage. No remote push-token registration or server-side notification sender is implemented.

Expiration is also initiated by the running client: it filters expired notes and requests Firestore deletion when the app is active, returns to the foreground, or reaches an in-app expiration timer. There is no backend scheduled cleanup, so this does not guarantee deletion while the app remains closed.

### Navigation Flow

`AppNavigator` waits for authentication and theme initialization. It shows the loading screen while either is loading, the authentication stack when no Firebase user is signed in, and the authenticated stack otherwise. The authenticated stack contains the bottom tabs and a modal note editor.

```mermaid
flowchart TD
  START["App starts"] --> INIT["Initialize auth and theme providers"]
  INIT --> READY{"Auth and theme loading complete?"}
  READY -->|"No"| LOADING["AuthLoadingScreen"]
  LOADING --> READY
  READY -->|"Yes"| SIGNEDIN{"Firebase user signed in?"}

  SIGNEDIN -->|"No"| AUTHSTACK["Authentication stack"]
  AUTHSTACK --> LOGIN["Login"]
  AUTHSTACK --> REGISTER["Register"]
  LOGIN <-->|"navigate between auth screens"| REGISTER

  SIGNEDIN -->|"Yes"| APPSTACK["Authenticated stack"]
  APPSTACK --> TABS["Bottom tabs"]
  TABS --> HOME["Home"]
  TABS --> CATEGORIES["Categories"]
  TABS --> PINNED["Pinned"]
  TABS --> SETTINGS["Settings"]
  APPSTACK --> EDITOR["NoteEditor modal"]
  HOME -->|"create or edit"| EDITOR
  CATEGORIES -->|"edit a note"| EDITOR
  PINNED -->|"edit a note"| EDITOR
```

## Project Folder Structure

```text
.
├── App.tsx
├── index.ts
├── app.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── eslint.config.js
├── firestore.rules
├── .env.example
├── assets/
├── src/
│   ├── components/
│   ├── constants/
│   ├── context/
│   ├── hooks/             # Present; currently contains no files
│   ├── navigation/
│   ├── screens/
│   ├── services/
│   ├── types/
│   └── utils/
├── android/               # Ignored by Git; present in this working copy
├── ios/                   # Ignored by Git; present in this working copy
└── NOTELY_FULL_PROGRESS_AUDIT.md
```

The `android/` and `ios/` folders and native Firebase configuration files are ignored by Git. A fresh clone should not assume those local files are included; Expo can generate native projects when a local native build is run and the platform directory is absent.

## Firebase Integration

### Authentication

The app uses Firebase email/password authentication for registration, sign-in, sign-out, and password reset. Native authentication persistence is configured with AsyncStorage. During registration, the app also writes a profile document to Firestore.

### Cloud Firestore

The application reads and writes notes and categories using the Firebase JavaScript SDK. Notes are loaded with a real-time Firestore snapshot subscription.

The data structure implemented by the services is:

```text
users/{userId}
users/{userId}/categories/{categoryId}
notes/{noteId}
```

The `users/{userId}` document stores the user's profile. Custom categories are nested below that user. Notes are in the top-level `notes` collection and include a `userId` field used for query filtering and ownership checks.

### Security Rules

The repository includes [firestore.rules](./firestore.rules). The rules require authentication, restrict profile/category access to the matching user, validate allowed profile/category/note fields, and restrict note access to its owner. The rules file is source configuration; it is **not automatically deployed** when the application starts. Review and publish it to your own Firebase project before using the app.

### Configure a Firebase project

1. Create a Firebase project in the Firebase Console.
2. Enable **Email/Password** under Authentication sign-in providers.
3. Create a Cloud Firestore database.
4. Register a web app in the project and copy its Firebase web configuration values into the root `.env` file described below.
5. Register Android and iOS apps using the identifiers `com.notely.mobileapp`. Download the matching Android and iOS Firebase configuration files. Place them at the root paths referenced by [app.json](./app.json): `google-services.json` and `GoogleService-Info.plist`.
6. Publish the contents of [firestore.rules](./firestore.rules) using the Firebase Console's Firestore Rules editor, or configure the Firebase CLI for your project and deploy the rules.

The app's native Firebase configuration files are ignored by Git. Obtain configuration files from your own Firebase project; do not rely on files from another developer's machine.

## Installation and Setup

### Prerequisites

- Git
- Node.js and npm versions supported by the installed Expo SDK
- A Firebase project configured as described above
- **Expo Go** on a compatible mobile device for QR-based development, or an Android/iOS native development environment for local native builds
- Android Studio and Android SDK for local Android builds
- macOS with Xcode for local iOS builds

### Clone and install

The repository remote configured for this project is [https://github.com/Mayantha2003/Notely_Mobile_App](https://github.com/Mayantha2003/Notely_Mobile_App).

```bash
git clone https://github.com/Mayantha2003/Notely_Mobile_App.git
cd Notely_Mobile_App
npm install
```

### Configure environment variables

Create a root `.env` file from the supplied template:

```bash
cp .env.example .env
```

Add your own Firebase web app configuration values to these variable names:

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

The `EXPO_PUBLIC_` prefix means values are embedded in the client application. Do not put private keys, service-account credentials, passwords, or other server secrets in these variables. Firebase access must be protected by Authentication and Firestore security rules. The root `.env` file is ignored by Git.

Restart the Expo development server after changing environment configuration.

## Running the Application

### Expo Go development

Start the Metro development server:

```bash
npx expo start
```

Scan the displayed QR code with Expo Go on a compatible device, or use the Expo CLI prompts to open an available simulator. The Firebase JavaScript SDK is configured from the environment variables above. Expo Go supports local notifications; this project does not implement remote push notifications.

### Local Android and iOS builds

The package scripts invoke Expo's local native build commands:

```bash
npm run android
npm run ios
```

These commands require the corresponding native toolchain. Android builds require Android Studio/SDK; iOS builds require macOS and Xcode. The iOS command is not available on Windows or Linux. If a native project directory is absent, Expo may generate it from the app configuration before compiling. The native Firebase configuration files must be present for builds that use the configured native Firebase files.

These local run commands are for compiling and installing a development build. They do not prove that signed store-ready Android or iOS release artifacts exist. This repository does not include an `eas.json` build profile, and no APK or IPA is included.

## Main Application Screens

- **Login:** Sign in with email/password and request a password-reset email.
- **Register:** Create an account with a name, email, password, and password confirmation.
- **Home:** Search notes, view recent notes and pinned notes, and start a new note.
- **Categories:** Browse default and custom categories, create a custom category, and filter notes by category.
- **Pinned:** View notes marked as pinned and unpin them.
- **Note Editor:** Create or edit a note's title, content, category, colour, pin status, reminder, and expiration; delete an existing note.
- **Settings:** Change the light/dark theme, manage notification permission, sign out, and view app information.

## State Management

The application uses React Context API:

- `AuthContext` exposes the signed-in Firebase user, auth loading/error state, and auth operations.
- `NotesContext` subscribes to notes and user categories, exposes note/category mutations, and coordinates expiration cleanup and reminder reconciliation.
- `ThemeContext` stores and restores the local theme preference with AsyncStorage.

## Navigation Structure

Navigation uses React Navigation rather than Expo Router:

```text
Root
├── While signed out: Login ↔ Register
└── While signed in:
    ├── Bottom tabs: Home | Categories | Pinned | Settings
    └── NoteEditor (modal stack screen)
```

The navigator waits for authentication and theme initialization before showing the relevant app flow.

## Notifications and Device Features

Reminders are scheduled locally on the device with `expo-notifications` and are associated with a note ID. Android creates a default Notely notification channel. The app requests notification permission and attempts to reconcile scheduled notifications when note data changes.

Reminder delivery and cancellation have not been documented as device-tested. Operating-system settings, denied permissions, device state, and platform behavior can affect delivery. Notifications are not a cloud-synchronized push service. Expo documents local notifications as available in Expo Go; remote push notification functionality is not implemented here.

Note expiration offers 5-, 10-, and 15-minute options. The app filters expired notes and attempts Firestore deletion when it is running or returns to the foreground. There is no backend scheduler configured, so deletion is not guaranteed at the exact expiration time while the app is closed.

## Testing and Validation

There is no automated behavioral test suite or test script in the project. No manual device test report is included, so this README does not claim that authentication, Firestore, notifications, or expiration have passed manual end-to-end testing.

Available static validation commands:

```bash
npx expo install --check
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

These commands check SDK dependency compatibility, TypeScript, lint, and Expo configuration/dependencies. They do not replace runtime or Firebase integration testing. Most recently, during the configuration-fix work on 2026-12-12, all four checks passed; Expo Doctor reported 20/20 checks. Re-run them after future dependency or configuration changes.

## Screenshots

Add project screenshots here before coursework submission. The placeholders below intentionally do not link to image files yet.

| Screen | Screenshot placeholder |
| --- | --- |
| Login and registration | _Add login/register screenshots_ |
| Home and search | _Add Home screen screenshot_ |
| Categories | _Add Categories screen screenshot_ |
| Pinned notes | _Add Pinned screen screenshot_ |
| Note editor and reminder settings | _Add Note Editor screenshot_ |
| Settings and themes | _Add Settings screenshots in light and dark themes_ |

## Future Improvements

- Add automated unit and integration tests for auth, Firestore services, categories, expiration, and reminder reconciliation.
- Add documented Android and iOS manual test results.
- Consider a backend expiration mechanism if deletion must occur while the app is closed.
- Add reminder interaction handling and verify local notification behavior on physical Android and iOS devices.
- Define category editing/deletion behavior if required by the product or coursework.
- Add a release build configuration and signing setup if store distribution is planned.
- Add screenshots and complete the academic project information below.

## Author and Academic Project Information

The repository does not identify an author, student number, course, institution, instructor, or submission term. Complete the following details before coursework submission:

- **Author:** _Add name_
- **Student ID:** _Add if required_
- **Course / module:** _Add course or module_
- **Institution:** _Add institution_
- **Instructor / supervisor:** _Add if required_
- **Submission term / date:** _Add term or date_

