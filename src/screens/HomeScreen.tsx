import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Share, ActivityIndicator } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { getDashboardData, type DashboardData } from '../db/db-service';
import { Sun, Calendar, CheckSquare, Utensils, Lightbulb, Heart, Share2, RotateCw, Plus, AlertCircle } from 'lucide-react-native';

import { storage } from '../utils/storage';
import WelcomeModal from '../components/WelcomeModal';

export default function HomeScreen({ navigation }: any) {
  const db = useSQLiteContext();
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      // Only show full screen loader if we don't have data yet
      if (!data) setLoading(true);

      const dashboardData = await getDashboardData(db);
      setData(dashboardData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setError('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [db]);

  useEffect(() => {
    const checkWelcome = async () => {
      try {
        const hasSeen = await storage.getItem('hasSeenOnboarding');
        if (hasSeen !== 'true') {
          setShowWelcome(true);
        }
      } catch (e) {
        console.warn('Error checking welcome status', e);
      }
    };
    checkWelcome();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  if (loading && !data) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Preparing your day...</Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[styles.container, styles.center]}>
        <AlertCircle size={48} color={colors.secondary} />
        <Text style={styles.errorText}>{error || 'Something went wrong'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const progressPercent = data.todoStats.total > 0
    ? Math.round((data.todoStats.completed / data.todoStats.total) * 100)
    : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.dateContainer}>
            <Sun color={colors.primary} size={24} />
            <Text style={styles.dateText}>{today}</Text>
          </View>
          <Text style={styles.greeting}>Hello, Mom!</Text>
          <Text style={styles.subGreeting}>Let's make today wonderful.</Text>
        </View>

        {/* Daily Tip Card */}
        {data.tip && (
          <View style={styles.card}>
            <TouchableOpacity onPress={() => navigation.navigate('DailyTips')}>
              <View style={styles.cardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Lightbulb color={colors.accent} size={20} />
                  <Text style={styles.cardTitle}>Daily Tip: {data.tip.category}</Text>
                </View>
                <TouchableOpacity onPress={onRefresh} style={{ padding: 4 }}>
                  <RotateCw size={16} color={colors.secondary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.tipTitle}>{data.tip.title}</Text>
              <Text style={styles.tipContent}>{data.tip.content}</Text>
              <Text style={styles.tapPrompt}>Tap to browse 50+ tips</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Schedule Widget */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('Schedule')}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Calendar size={24} color={colors.primary} />
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('Schedule')}
            >
              <Plus size={20} color={colors.primary} />
              <Text style={styles.addBtnText}>Add Event</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.cardTitle}>Today's Schedule</Text>
          <Text style={styles.cardSubtitle}>{data.events.length} events planned</Text>
        </TouchableOpacity>

        {/* Quote Card */}
        {data.quote && (
          <TouchableOpacity
            style={[styles.card, styles.quoteCard]}
            onPress={() => navigation.navigate('Quotes')}
            activeOpacity={0.9}
          >
            <View style={styles.quoteHeader}>
              <Heart color="#fff" size={20} />
              <TouchableOpacity onPress={() => Share.share({ message: `"${data.quote!.text}" - ${data.quote!.author} ` })}>
                <Share2 color="#fff" size={18} />
              </TouchableOpacity>
            </View>
            <Text style={styles.quoteText}>"{data.quote.text}"</Text>
            <Text style={styles.quoteAuthor}>- {data.quote.author}</Text>
            <Text style={styles.tapPrompt}>Tap for more affirmation</Text>
          </TouchableOpacity>
        )}

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          {/* Todos Widget */}
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Tasks')}>
            <View style={styles.iconCircle}>
              <CheckSquare color={colors.primary} size={24} />
            </View>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={styles.statValue}>
                {progressPercent}%
              </Text>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${progressPercent}%` }
                  ]}
                />
              </View>
              <Text style={styles.statLabel}>Tasks Done</Text>
            </View>
          </TouchableOpacity>

          {/* Meals Widget */}
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Meals')}>
            <View style={[styles.iconCircle, { backgroundColor: '#e2e8f0' }]}>
              <Utensils color={colors.primary} size={24} />
            </View>
            <Text style={styles.statValue}>
              {data.meals.length > 0 ? data.meals.length : '0'}
            </Text>
            <Text style={styles.statLabel}>Meals Planned</Text>
          </TouchableOpacity>
        </View>

        {/* Schedule Summary */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Up Next</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Schedule')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {data.events.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No events scheduled for today.</Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => navigation.navigate('Schedule')}
              >
                <Text style={styles.addBtnText}>+ Add Event</Text>
              </TouchableOpacity>
            </View>
          ) : (
            data.events.map((event, index) => (
              <View key={index} style={styles.eventRow}>
                <View style={styles.timeTag}>
                  <Text style={styles.timeText}>{event.start_time}</Text>
                </View>
                <View style={styles.eventInfo}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  <Text style={styles.eventCategory}>{event.category}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Quick Actions FABs */}
      <View style={styles.fabContainer}>
        <TouchableOpacity style={[styles.fab, { backgroundColor: colors.secondary }]} onPress={() => navigation.navigate('Schedule')}>
          <Calendar color="#fff" size={24} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.fab, { backgroundColor: colors.accent }]} onPress={() => navigation.navigate('Tasks')}>
          <CheckSquare color="#fff" size={24} />
        </TouchableOpacity>
      </View>

      <WelcomeModal
        visible={showWelcome}
        onDismiss={() => {
          setShowWelcome(false);
          storage.setItem('hasSeenOnboarding', 'true').catch(console.warn);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  dateText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  greeting: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
  },
  subGreeting: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  quoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  cardTitle: {
    color: colors.accent,
    fontWeight: 'bold',
    fontSize: 14,
    textTransform: 'uppercase',
  },
  cardSubtitle: {
    color: '#666',
    fontSize: 14,
    marginTop: 2,
  },
  tipTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 8,
  },
  tipContent: {
    color: '#444',
    lineHeight: 22,
  },
  quoteCard: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteText: {
    color: '#fff',
    fontSize: 16,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 24,
  },
  quoteAuthor: {
    color: colors.secondary,
    marginTop: 12,
    fontWeight: '600',
  },
  tapPrompt: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    marginTop: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    color: '#666',
    fontSize: 12,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    marginVertical: 4,
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  seeAll: {
    color: colors.secondary,
    fontWeight: '600',
  },
  emptyState: {
    backgroundColor: colors.white,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    marginBottom: 16,
  },
  addBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  addBtnText: {
    color: colors.primary,
    fontWeight: '600',
  },
  eventRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  timeTag: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginRight: 16,
  },
  timeText: {
    fontWeight: '600',
    color: colors.primary,
    fontSize: 12,
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 4,
  },
  eventCategory: {
    fontSize: 12,
    color: '#888',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 30,
    right: 24,
    flexDirection: 'row',
    gap: 16,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: colors.primary,
    borderRadius: 30,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
