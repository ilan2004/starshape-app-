# Starshape Team Manager

A React Native mobile application for team productivity management, built with TypeScript and Expo.

## Features

- Company rulebook management
- Work time tracking
- Task management (team, project, and personal tasks)
- Real-time team dashboard
- Notifications system
- Analytics and insights
- Offline support with automatic synchronization

## Tech Stack

- **React Native** with **Expo** - Cross-platform mobile development
- **TypeScript** - Type-safe development with strict mode enabled
- **Supabase** - Backend services (database, real-time, authentication)
- **Zustand** - State management
- **AsyncStorage** - Local data persistence
- **Jest** & **React Native Testing Library** - Unit testing
- **fast-check** - Property-based testing

## Project Structure

```
StarshapeTeamManager/
├── src/
│   ├── components/      # Reusable UI components
│   ├── screens/         # Screen components
│   ├── navigation/      # Navigation configuration
│   ├── services/        # Business logic and API services
│   ├── stores/          # Zustand state stores
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions
│   ├── hooks/           # Custom React hooks
│   └── constants/       # App constants and configuration
├── assets/              # Images, fonts, and other static assets
├── App.tsx              # Root component
└── index.ts             # Entry point
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (macOS) or Android Emulator

### Installation

1. Clone the repository
2. Navigate to the project directory:
   ```bash
   cd StarshapeTeamManager
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Development

Start the development server:

```bash
npm start
```

Run on specific platforms:

```bash
npm run android  # Run on Android
npm run ios      # Run on iOS (macOS only)
npm run web      # Run on web browser
```

### Code Quality

The project uses ESLint and Prettier for code quality and formatting:

```bash
npm run lint          # Check for linting errors
npm run lint:fix      # Fix linting errors automatically
npm run format        # Format code with Prettier
npm run format:check  # Check code formatting
npm run type-check    # Run TypeScript type checking
```

## TypeScript Configuration

The project uses TypeScript in strict mode with the following features:

- Strict null checks
- Strict function types
- No implicit any
- Path aliases for cleaner imports:
  - `@/*` - src directory
  - `@components/*` - components directory
  - `@services/*` - services directory
  - `@stores/*` - stores directory
  - `@types/*` - types directory
  - `@utils/*` - utils directory
  - `@screens/*` - screens directory
  - `@navigation/*` - navigation directory
  - `@hooks/*` - hooks directory
  - `@constants/*` - constants directory

## Testing

```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

## License

Private - All rights reserved
