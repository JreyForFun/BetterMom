import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Image, ImageErrorEventData, NativeSyntheticEvent } from 'react-native';
import { colors } from '../theme/colors';

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const [imageError, setImageError] = useState(false);
  const animationTimeout = useRef<NodeJS.Timeout | null>(null);

  const handleImageError = (error: NativeSyntheticEvent<ImageErrorEventData>) => {
    console.warn('Failed to load splash image:', error.nativeEvent.error);
    setImageError(true);
  };

  useEffect(() => {
    // Start animation (deterministic 2s total)
    const animation = Animated.sequence([
      // 1. Fade In (0-0.4s)
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      // 2. Scale Up (0.4-0.9s)
      Animated.timing(scaleAnim, {
        toValue: 1.1,
        duration: 500,
        useNativeDriver: true,
      }),
      // 3. Scale Back (0.9-1.4s)
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      // 4. Hold briefly (1.4-2.0s)
      Animated.delay(600),
    ]);

    // Start the animation (visual only)
    animation.start();

    // Enforce a fixed 2-second splash duration
    animationTimeout.current = setTimeout(() => {
      console.log('Splash screen timeout reached, proceeding to app');
      onFinish();
    }, 2000);

    // Cleanup
    return () => {
      animation.stop();
      if (animationTimeout.current) {
        clearTimeout(animationTimeout.current);
      }
    };
  }, [fadeAnim, scaleAnim, onFinish]);

  return (
    <View style={styles.container} testID="splash-screen">
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {!imageError ? (
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logo}
            resizeMode="contain"
            onError={handleImageError}
            testID="splash-logo"
          />
        ) : (
          <View style={styles.logoPlaceholder} testID="logo-placeholder">
            <Text style={styles.placeholderText}>BM</Text>
          </View>
        )}
        <Text style={styles.title} testID="app-title">Better Mom</Text>
        <Text style={styles.subtitle} testID="app-subtitle">Prioritize Yourself & Your Family</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  logoPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  placeholderText: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.secondary,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
