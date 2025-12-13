import React, { Suspense, useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, View, Text, LogBox } from 'react-native';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { initDatabase, seedDatabase } from './src/db/db-service';
import OnboardingScreen from './src/screens/OnboardingScreen';
import RootNavigator from './src/navigation/RootNavigator';
import { storage } from './src/utils/storage';
import { colors } from './src/theme/colors';

// Ignore specific warnings
LogBox.ignoreLogs([
  'AsyncStorage has been extracted from react-native core',
  'Sending `onAnimatedValueUpdate` with no listeners registered',
]);

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync().catch(() => {
  // Handle error if splash screen cannot be shown
});

import AnimatedSplash from './src/components/AnimatedSplash';

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);
  const [splashAnimationFinished, setSplashAnimationFinished] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initDb = useCallback(async (db: SQLiteDatabase) => {
    try {
      console.log('Initializing database...');
      setInitializing(true);
      setError(null);

      await initDatabase(db);
      await seedDatabase(db);

      try {
        const hasSeen = await storage.getItem('hasSeenOnboarding');
        setShowOnboarding(hasSeen !== 'true');
      } catch (e) {
        console.warn('Error checking onboarding status:', e);
        setShowOnboarding(true);
      }

      // Initialize notifications in the background
      import('./src/utils/notifications')
        .then(({ registerForPushNotificationsAsync }) => {
          registerForPushNotificationsAsync().catch(console.warn);
        })
        .catch(console.warn);

    } catch (e) {
      console.error('Database initialization failed:', e);
      setError('Failed to initialize database. Please restart the app.');
      setShowOnboarding(true);
    } finally {
      setInitializing(false);
      setAppIsReady(true);
    }
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync().catch(console.warn);
    }
  }, [appIsReady]);

  const handleOnboardingComplete = useCallback(async () => {
    try {
      await storage.setItem('hasSeenOnboarding', 'true');
      setShowOnboarding(false);
    } catch (e) {
      console.warn('Error saving onboarding status:', e);
      // Still proceed even if storage fails
      setShowOnboarding(false);
    }
  }, []);

  if (!appIsReady || initializing) {
    return (
      <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <Suspense fallback={<View style={{ flex: 1, backgroundColor: '#fff' }} />}>
          <SQLiteProvider databaseName="bettermom.db" onInit={initDb} useSuspense>
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              {error ? (
                <Text style={{ color: 'red', textAlign: 'center', padding: 20 }}>{error}</Text>
              ) : (
                <ActivityIndicator size="large" color={colors.primary} />
              )}
            </View>
          </SQLiteProvider>
        </Suspense>
      </View>
    );
  }

  if (!splashAnimationFinished) {
    return <AnimatedSplash onFinish={() => setSplashAnimationFinished(true)} />;
  }

  return (
    <View style={styles.fullScreen} onLayout={onLayoutRootView}>
      <Suspense fallback={
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      }>
        <SQLiteProvider databaseName="bettermom.db" useSuspense>
          {showOnboarding === null ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
              {error && <Text style={{ color: 'red', marginTop: 10 }}>{error}</Text>}
            </View>
          ) : (
            <MainContent showOnboarding={showOnboarding} onComplete={handleOnboardingComplete} />
          )}
        </SQLiteProvider>
      </Suspense>
    </View>
  );
}

function MainContent({ showOnboarding, onComplete }: { showOnboarding: boolean; onComplete: () => void }) {
  if (showOnboarding) {
    return <OnboardingScreen onComplete={onComplete} />;
  }

  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
