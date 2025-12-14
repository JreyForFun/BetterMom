import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Sparkles, ArrowRight } from 'lucide-react-native';
import { colors } from '../theme/colors';

const { width } = Dimensions.get('window');

interface WelcomeModalProps {
  visible: boolean;
  onDismiss: () => void;
}

export default function WelcomeModal({ visible, onDismiss }: WelcomeModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.cardContainer}>
          {/* Neumorphic Shadow Layers (Outer Glow) */}
          <View style={[styles.shadowLayer, styles.shadowDark]} />
          <View style={[styles.shadowLayer, styles.shadowLight]} />

          <LinearGradient
            colors={['#ffffff', '#f8f9fa']}
            style={styles.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.iconContainer}>
              <View style={styles.iconCircle}>
                <Sparkles size={32} color={colors.accent} />
              </View>
            </View>

            <Text style={styles.title}>Welcome Home</Text>
            <Text style={styles.subtitle}>
              Your calm, organized journey begins here.{'\n'}
              Plan meals, track tasks, and find daily inspiration.
            </Text>

            <TouchableOpacity onPress={onDismiss} activeOpacity={0.8}>
              <View style={styles.buttonContainer}>
                {/* Button Shadows */}
                <View style={[styles.btnShadow, styles.btnShadowDark]} />
                <View style={[styles.btnShadow, styles.btnShadowLight]} />

                <LinearGradient
                  colors={[colors.primary, '#9daaf2']} // Gradient primary
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.button}
                >
                  <Text style={styles.buttonText}>Let's Begin</Text>
                  <ArrowRight size={20} color="#fff" />
                </LinearGradient>
              </View>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.7)', // Light blurry overlay
    justifyContent: 'center',
    alignItems: 'center',
    // backdropFilter not supported on RN Android natively
  },
  cardContainer: {
    width: width * 0.85,
    height: 480,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    padding: 32,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  // "Neumorphic" Card Shadows
  shadowLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 30,
  },
  shadowDark: {
    top: 10,
    left: 10,
    backgroundColor: '#d1d9e6',
    opacity: 0.5,
    shadowColor: '#d1d9e6',
    shadowOffset: { width: 10, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10, // Android shadow
  },
  shadowLight: {
    top: -10,
    left: -10,
    backgroundColor: '#ffffff',
    shadowColor: '#ffffff',
    shadowOffset: { width: -10, height: -10 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 0, // No white shadow on Android, sadly
  },
  iconContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#eff3f9',
    justifyContent: 'center',
    alignItems: 'center',
    // Inner shadow effect via border/color
    borderWidth: 4,
    borderColor: '#fff',
    shadowColor: '#d1d9e6',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#3e4a59', // Soft dark blue/grey
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#8a96a3', // Soft grey
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
    height: 60,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    width: 200,
    gap: 8,
    zIndex: 2,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  btnShadow: {
    position: 'absolute',
    borderRadius: 30,
    width: 200,
    height: 60,
  },
  btnShadowDark: {
    top: 6,
    left: 6,
    backgroundColor: '#d1d9e6',
    opacity: 0.6,
  },
  btnShadowLight: {
    top: -6,
    left: -6,
    backgroundColor: '#ffffff',
    opacity: 0.8,
  },
});
