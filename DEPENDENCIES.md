# Dependencies Configuration

This document describes the dependencies installed for the Starshape Team Manager application and their configuration.

## Installed Dependencies

### Production Dependencies

1. **@supabase/supabase-js** (v2.93.3)
   - Supabase client library for backend services
   - Provides database, authentication, and real-time functionality
   - Configuration: `src/config/supabase.ts`

2. **zustand** (v5.0.10)
   - Lightweight state management library
   - Used for managing application state across components
   - Stores will be created in `src/stores/`

3. **@react-navigation/native** (v7.1.28) & **@react-navigation/bottom-tabs** (v7.10.1)
   - Navigation libraries for React Native
   - Provides bottom tab navigation and screen routing
   - Required peer dependencies: `react-native-screens`, `react-native-safe-area-context`

4. **@react-native-async-storage/async-storage** (v2.2.0)
   - Local storage solution for React Native
   - Used for offline data persistence and caching
   - Configured with mocks in `jest.setup.js` for testing

5. **react-native-linear-gradient** (v2.8.3)
   - Gradient component for React Native
   - Used for the purple-to-blue gradient design system
   - Mocked in `jest.setup.js` for testing

6. **react-native-screens** (v4.16.0) & **react-native-safe-area-context** (v5.6.0)
   - Required peer dependencies for React Navigation
   - Provides native screen management and safe area handling

### Development Dependencies

1. **jest** (v30.2.0)
   - JavaScript testing framework
   - Configuration: `jest.config.js`
   - Setup: `jest.setup.js`

2. **@testing-library/react-native** (v13.3.3)
   - Testing utilities for React Native components
   - Provides queries and utilities for component testing
   - Includes built-in Jest matchers (v12.4+)

3. **fast-check** (v4.5.3)
   - Property-based testing library
   - Used for testing correctness properties with randomized inputs
   - Configured to run 100+ iterations per property test

4. **@types/jest** (v30.0.0)
   - TypeScript type definitions for Jest

5. **@react-native/babel-preset** & **@react-native/metro-config**
   - Babel preset and Metro bundler configuration for React Native
   - Required for Jest to work with React Native

6. **react-test-renderer** (v19.2.4)
   - React renderer for testing
   - Required by @testing-library/react-native

## Configuration Files

### Jest Configuration (`jest.config.js`)

```javascript
module.exports = {
  preset: 'react-native',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-linear-gradient|@react-native-async-storage|expo|@expo|zustand)/)',
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  testMatch: ['**/__tests__/**/*.(test|spec).(ts|tsx|js)', '**/*.(test|spec).(ts|tsx|js)'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.spec.{ts,tsx}',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  testEnvironment: 'node',
};
```

### Supabase Configuration (`src/config/supabase.ts`)

The Supabase client is configured with:
- AsyncStorage for session persistence
- Auto token refresh
- Real-time subscriptions
- Custom headers for application identification

Environment variables required:
- `EXPO_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key

### App Configuration (`src/config/index.ts`)

Centralized configuration for:
- API timeouts
- Work hour thresholds (daily/weekly)
- Environment settings
- Real-time sync intervals
- Offline queue settings
- Theme colors and spacing

## NPM Scripts

The following test scripts have been added to `package.json`:

- `npm test`: Run all tests
- `npm run test:watch`: Run tests in watch mode
- `npm run test:coverage`: Run tests with coverage report

## Installation Notes

### Peer Dependency Conflicts

Due to React version mismatches between React 19.1.0 (used by Expo) and some testing libraries expecting React 19.2.4, the following packages were installed with `--legacy-peer-deps`:

- @testing-library/react-native
- react-test-renderer
- react-native-screens
- react-native-safe-area-context

This is a temporary workaround and should not affect functionality. The packages are compatible despite the version mismatch.

### Deprecated Package

`@testing-library/jest-native` was initially installed but removed because:
1. It's deprecated and no longer maintained
2. @testing-library/react-native v12.4+ includes built-in Jest matchers
3. It was causing peer dependency conflicts

## Next Steps

1. **Configure Supabase**: Create a `.env` file based on `.env.example` and add your Supabase credentials
2. **Database Setup**: Run the database schema creation scripts in Supabase (Task 1.4)
3. **Start Development**: Begin implementing services and components using the installed dependencies

## Testing

To verify the installation:

```bash
# Run type checking
npm run type-check

# Run linting
npm run lint

# Run tests (once test files are created)
npm test
```

## Troubleshooting

### Issue: Module not found errors
**Solution**: Clear Metro bundler cache with `npx expo start -c`

### Issue: Jest tests failing with module resolution errors
**Solution**: Check `transformIgnorePatterns` in `jest.config.js` includes all necessary packages

### Issue: Supabase connection errors
**Solution**: Verify `.env` file exists and contains valid Supabase credentials

### Issue: AsyncStorage errors in tests
**Solution**: Ensure `jest.setup.js` is properly configured in `jest.config.js`

## Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Zustand Documentation](https://docs.pmnd.rs/zustand/getting-started/introduction)
- [React Navigation Documentation](https://reactnavigation.org/docs/getting-started)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [fast-check Documentation](https://fast-check.dev/)
