import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Share } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { colors } from '../theme/colors';
import { getQuotes, toggleQuoteFavorite, Quote } from '../db/db-service';
import { Heart, Share2, Quote as QuoteIcon, Search, X } from 'lucide-react-native';
import { TextInput } from 'react-native';

const TABS = ['All', 'Favorites'];

export default function QuotesScreen() {
  const db = useSQLiteContext();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [selectedTab, setSelectedTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchQuotes = useCallback(async () => {
    const allQuotes = await getQuotes(db, searchQuery);
    if (selectedTab === 'Favorites') {
      setQuotes(allQuotes.filter(q => q.is_favorite === 1));
    } else {
      setQuotes(allQuotes);
    }
  }, [db, selectedTab, searchQuery]);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const handleToggleFavorite = async (id: number, currentStatus: number) => {
    await toggleQuoteFavorite(db, id, currentStatus);
    fetchQuotes();
  };

  const handleShare = (text: string, author: string) => {
    Share.share({ message: `"${text}" - ${author} #BetterMomApp` });
  };

  const renderItem = ({ item }: { item: Quote }) => (
    <View style={styles.card}>
      <QuoteIcon size={24} color={colors.accent} style={{ marginBottom: 8 }} />
      <Text style={styles.text}>"{item.text}"</Text>
      <Text style={styles.author}>— {item.author}</Text>

      <View style={styles.actions}>
        <TouchableOpacity onPress={() => handleToggleFavorite(item.id, item.is_favorite)} style={styles.actionBtn}>
          <Heart
            size={20}
            color={item.is_favorite ? colors.primary : '#ccc'}
            fill={item.is_favorite ? colors.primary : 'none'}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleShare(item.text, item.author)} style={styles.actionBtn}>
          <Share2 size={20} color={colors.secondary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search quotes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <X size={18} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, selectedTab === tab && styles.activeTab]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.activeTabText]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={quotes}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 8,
    margin: 16,
    borderRadius: 12,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#fff',
  },
  list: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  text: {
    fontSize: 18,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 8,
    lineHeight: 26,
  },
  author: {
    fontSize: 14,
    color: '#888',
    marginBottom: 20,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 24,
    width: '100%',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
  },
  actionBtn: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 50,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
});
