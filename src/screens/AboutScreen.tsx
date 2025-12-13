import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { colors } from '../theme/colors';
import { Heart } from 'lucide-react-native';

export default function AboutScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Heart size={80} color={colors.primary} strokeWidth={1.5} />
        </View>
        <Text style={styles.appName}>Better Mom</Text>
        <Text style={styles.version}>Version 1.0.0</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About This App</Text>
        <Text style={styles.description}>
          Better Mom is your comprehensive productivity and wellness companion designed specifically for modern mothers.
          Our mission is to help you balance family life, personal growth, and self-care with ease and confidence.
        </Text>
        <Text style={styles.description}>
          From meal planning and scheduling to daily tips and parenting strategies, Better Mom provides the tools
          and support you need to thrive in your journey as a mother.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Features</Text>
        <View style={styles.featureList}>
          <Text style={styles.feature}>• Daily Tips & Parenting Strategies</Text>
          <Text style={styles.feature}>• Smart Meal Planning & Filipino Recipes</Text>
          <Text style={styles.feature}>• Advanced Recipe Management (Edit/Favorite)</Text>
          <Text style={styles.feature}>• Search & Filter Resources</Text>
          <Text style={styles.feature}>• Task Management & Scheduling</Text>
          <Text style={styles.feature}>• Inspirational Quotes & Affirmations</Text>
          <Text style={styles.feature}>• Comprehensive Parenting Library</Text>
          <Text style={styles.feature}>• Offline Access & Data Backup</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Developer</Text>
        <Text style={styles.credits}>Jrey - InnovaREV</Text>
        <Text style={styles.description}>
          Crafted with care to support mothers everywhere in their journey to prioritize themselves and their families.
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>© 2025 Better Mom</Text>
        <Text style={styles.footerText}>Made with ❤️ for amazing moms</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  iconContainer: {
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 8,
  },
  version: {
    fontSize: 14,
    color: '#999',
    letterSpacing: 1,
  },
  section: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 16,
  },
  description: {
    fontSize: 15,
    color: '#666',
    lineHeight: 24,
    marginBottom: 12,
    textAlign: 'left',
  },
  featureList: {
    marginTop: 8,
  },
  feature: {
    fontSize: 15,
    color: '#555',
    marginBottom: 10,
    lineHeight: 22,
  },
  credits: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  footer: {
    padding: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#999',
    marginBottom: 4,
    textAlign: 'center',
  },
});
