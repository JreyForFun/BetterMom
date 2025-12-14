# BetterMom

**BetterMom** is a comprehensive productivity and wellness application designed specifically for moms. It helps users manage their daily tasks, plan meals, keep track of schedules, and receive daily wellness tips to maintain a balanced lifestyle.

## 📱 Features

-   **Daily Tips**: Receive daily wellness and productivity tips to start your day right.
-   **Task Management**: Organize your to-dos with categories, priorities, and reminders.
-   **Schedule & Calendar**: Keep track of appointments, events, and important dates.
-   **Meal Planning**: Plan meals effectively and view details to manage nutrition.
-   **Local Storage**: Your data is stored securely on your device using SQLite and Async Storage.
-   **Notifications**: Get timely reminders for your tasks and schedule events.

## 🛠 Tech Stack

-   **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **Database**: [SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) (via `expo-sqlite`)
-   **Navigation**: [React Navigation](https://reactnavigation.org/)
-   **Styling**: `react-native-svg`, `lucide-react-native`, `expo-linear-gradient`
-   **Notifications**: `expo-notifications`

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
-   [Node.js](https://nodejs.org/) (LTS version recommended)
-   [Expo Go](https://expo.dev/client) app on your mobile device (iOS/Android) or an Emulator/Simulator.

### Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/yourusername/BetterMom.git
    cd BetterMom
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

### Running the App

Start the development server:

```bash
npx expo start
```

This will display a QR code in your terminal.
-   **Physical Device**: Scan the QR code with the Expo Go app (Android) or Camera app (iOS).
-   **Emulator**: Press `a` for Android Emulator or `i` for iOS Simulator.

## 📜 Scripts

-   `npm start`: Starts the Expo development server.
-   `npm run android`: Starts the app on an Android emulator/device.
-   `npm run ios`: Starts the app on an iOS simulator/device.
-   `npm run web`: Runs the app in a web browser.

## 📂 Project Structure

```
BetterMom/
├── assets/          # Images, fonts, and other static assets
├── src/
│   ├── components/  # Reusable UI components
│   ├── navigation/  # Navigation configuration
│   ├── screens/     # Application screens (Todos, Schedule, Meals, etc.)
│   ├── utils/       # Helper functions and utilities
│   └── ...
├── App.tsx          # Main entry point
├── app.json         # Expo configuration
├── package.json     # Dependencies and scripts
└── tsconfig.json    # TypeScript configuration
```

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1.  Fork the project.
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`).
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4.  Push to the branch (`git push origin feature/AmazingFeature`).
5.  Open a Pull Request.

## 📄 License

This project is licensed under the MIT License.
