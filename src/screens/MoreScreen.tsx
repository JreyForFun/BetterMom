import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { colors } from '../theme/colors';
import { ChevronRight, Lightbulb, BookOpen, Quote, Settings, Bell, Info } from 'lucide-react-native';

const MENU_ITEMS = [
  { title: 'Daily Tips', icon: Lightbulb, screen: 'DailyTips' },
  { title: 'Parenting Library', icon: BookOpen, screen: 'ParentingLibrary' },
  { title: 'Quotes & Affirmations', icon: Quote, screen: 'Quotes' },
  { title: 'Settings', icon: Settings, screen: 'Settings' },
  { title: 'About', icon: Info, screen: 'About' },
];

export default function MoreScreen({ navigation }: any) {
  const renderItem = ({ item }: { item: typeof MENU_ITEMS[0] }) => {
    const Icon = item.icon;
    return (
      <TouchableOpacity
        style={styles.item}
        onPress={() => item.screen ? navigation.navigate(item.screen) : null}
      >
        <View style={styles.itemLeft}>
          <View style={styles.iconContainer}>
            <Icon size={20} color={colors.primary} />
          </View>
          <Text style={styles.itemTitle}>{item.title}</Text>
        </View>
        <ChevronRight size={20} color="#ccc" />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>More</Text>
      <FlatList
        data={MENU_ITEMS}
        renderItem={renderItem}
        keyExtractor={item => item.title}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  list: {
    paddingHorizontal: 20,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  itemTitle: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  }
});
